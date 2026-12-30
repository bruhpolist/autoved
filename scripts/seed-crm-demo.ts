import { loadEnvConfig } from "@next/env";
import { Pool } from "pg";
import { demoVehicles } from "../lib/data/vehicles";
import type { ServerLead } from "../lib/domain/leads/types";
loadEnvConfig(process.cwd());
const stableId = (index: number) => `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`;
async function main() {
    if (process.env.NODE_ENV === "production")
        throw new Error("Demo seed is only available in development");
    const url = process.env.DATABASE_URL;
    if (!url || !["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname))
        throw new Error("Demo seed requires a local PostgreSQL database");
    const pool = new Pool({ connectionString: url, max: 1 });
    const db = await pool.connect();
    try {
        await db.query("BEGIN");
        await db.query("SELECT pg_advisory_xact_lock(hashtext('autoved_demo_seed'))");
        for (let i = 0; i < 20; i++) {
            const vehicle = structuredClone(demoVehicles[i % demoVehicles.length]);
            vehicle.id = `demo-crm-${String(i + 1).padStart(2, "0")}`;
            vehicle.slug = vehicle.id;
            vehicle.identity.vin = undefined;
            vehicle.specification.mileage += (i + 1) * 1700;
            vehicle.pricing.amount += (i % 5) * 450;
            vehicle.availability.status = (["available", "reserved", "sold", "incoming"] as const)[i % 4];
            vehicle.content.summary = `[ДЕМО] Синтетическая карточка для проверки CRM. Данные и фотографии взяты из примеров сайта; это не реальное предложение. ${vehicle.content.summary ?? ""}`;
            const published = i % 3 === 0 ? JSON.stringify(vehicle) : null;
            await db.query("INSERT INTO crm_vehicles(id,slug,draft,published,visible,published_at) VALUES($1,$2,$3,$4,false,CASE WHEN $4::jsonb IS NULL THEN NULL ELSE now() END) ON CONFLICT(id) DO NOTHING", [vehicle.id, vehicle.slug, JSON.stringify(vehicle), published]);
        }
        const names = ["Александр", "Мария", "Дмитрий", "Анна", "Сергей", "Елена", "Андрей", "Ольга"];
        for (let i = 0; i < names.length; i++)
            await db.query("INSERT INTO crm_clients(id,name,phone,notes) VALUES($1,$2,$3,$4) ON CONFLICT(id) DO NOTHING", [stableId(i + 1), `[ДЕМО] ${names[i]}`, `+3750000000${String(i + 1).padStart(2, "0")}`, "Синтетический клиент для тестирования интерфейса. Номер не предназначен для связи."]);
        const actor = (await db.query("SELECT id FROM crm_users ORDER BY created_at LIMIT 1")).rows[0]?.id;
        for (let i = 0; i < 12; i++) {
            const vehicle = demoVehicles[i % demoVehicles.length];
            const received = new Date(Date.now() - i * 19 * 3600000).toISOString();
            const id = stableId(101 + i);
            const lead: ServerLead = {
                leadId: id, receivedAt: received, source: i % 3 === 0 ? "general" : "vehicle_detail", leadIntent: i % 3 === 0 ? "consultation" : "buy",
                contact: { name: `[ДЕМО] ${names[i % names.length]}`, phone: `+3750000000${String(i % 8 + 1).padStart(2, "0")}` },
                comment: "ДЕМО: создано скриптом для проверки CRM, без отправки в Telegram. Не является принятой заявкой клиента.",
                snapshot: i % 3 === 0 ? { source: "general", leadIntent: "consultation", capturedAt: received, topic: "[ДЕМО] Консультация по подбору автомобиля" } : { source: "vehicle_detail", leadIntent: "buy", capturedAt: received, vehicle: { vehicleId: vehicle.id, slug: vehicle.slug, title: `${vehicle.identity.make} ${vehicle.identity.model}`, year: vehicle.identity.year, price: vehicle.pricing.amount, currency: "USD" } },
            };
            await db.query("INSERT INTO crm_leads(id,request_key,data,status,assignee_id,client_id,received_at) VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(id) DO NOTHING", [id, `demo-crm-lead-${i + 1}`, JSON.stringify(lead), ["new", "in_progress", "waiting_client", "processed"][i % 4], i % 2 === 0 ? actor : null, stableId(i % 8 + 1), received]);
        }
        await db.query("COMMIT");
        console.log("Demo data ready: 20 hidden vehicles, 8 clients, 12 clearly marked leads. Existing records were not overwritten. No Telegram messages sent.");
    }
    catch (error) {
        await db.query("ROLLBACK");
        throw error;
    }
    finally {
        db.release();
        await pool.end();
    }
}
main().catch(error => { console.error(error instanceof Error ? error.message : "Demo seed failed"); process.exitCode = 1; });
