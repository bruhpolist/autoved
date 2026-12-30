import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { currentStaff, sameOrigin } from "@/lib/server/crm/auth";
import { transaction, audit } from "@/lib/server/db";
import {
  CrmError,
  saveVehicle,
  listVehicles,
  getVehicleRecord,
} from "@/lib/server/crm/vehicles";
import { readJsonBody } from "@/lib/server/security/body";
import {
  defaultSiteSettings,
  validateSiteSettings,
  type SiteSettings,
} from "@/lib/domain/crm/settings";
import { hashPassword } from "@/lib/server/crm/password";
const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
type Context = { params: Promise<{ path: string[] }> };
export async function GET(_request: Request, { params }: Context) {
  if (!(await currentStaff())) return json({ error: "Требуется вход" }, 401);
  const { path } = await params;
  if (path[0] === "vehicles") {
    if (path[1]) {
      const record = await getVehicleRecord(path[1]);
      return record ? json(record) : json({ error: "Не найдено" }, 404);
    }
    return json(await listVehicles());
  }
  return json({ error: "Не найдено" }, 404);
}
export async function POST(request: Request, { params }: Context) {
  if (!sameOrigin(request))
    return json({ error: "Недопустимый источник запроса" }, 403);
  const staff = await currentStaff();
  if (!staff) return json({ error: "Требуется вход" }, 401);
  const body = await readJsonBody(request, 256000);
  if (!body.ok) return json({ error: body.error }, body.status);
  const p = body.value as Record<string, unknown>;
  if (!p || typeof p !== "object" || Array.isArray(p))
    return json({ error: "Некорректные данные" }, 400);
  const { path } = await params;
  const section = path[0];
  const id = path[1];
  try {
    if (section === "vehicles") {
      if (typeof p.version !== "number" || !Number.isInteger(p.version))
        throw new CrmError("Укажите версию записи");
      const vehicleId = id ?? randomUUID();
      await saveVehicle(
        staff.id,
        vehicleId,
        p.vehicle,
        p.version,
        String(p.action ?? "save"),
      );
      return json(await getVehicleRecord(vehicleId));
    }
    if (section === "leads" && id) {
      await transaction(async (client) => {
        const lead = await client.query(
          "SELECT * FROM crm_leads WHERE id=$1 FOR UPDATE",
          [id],
        );
        if (!lead.rows[0]) throw new CrmError("Заявка не найдена", 404);
        if (p.status !== undefined) {
          if (
            !["new", "in_progress", "waiting_client", "processed"].includes(
              String(p.status),
            )
          )
            throw new CrmError("Некорректный статус");
          await client.query(
            "UPDATE crm_leads SET status=$2,updated_at=now() WHERE id=$1",
            [id, p.status],
          );
        }
        if (p.assigneeId !== undefined) {
          if (
            p.assigneeId &&
            !(
              await client.query(
                "SELECT id FROM crm_users WHERE id=$1 AND active",
                [p.assigneeId],
              )
            ).rowCount
          )
            throw new CrmError("Сотрудник не найден");
          await client.query(
            "UPDATE crm_leads SET assignee_id=$2,updated_at=now() WHERE id=$1",
            [id, p.assigneeId || null],
          );
        }
        if (p.comment !== undefined) {
          if (
            typeof p.comment !== "string" ||
            !p.comment.trim() ||
            p.comment.length > 4000
          )
            throw new CrmError("Комментарий: от 1 до 4000 символов");
          await client.query(
            "INSERT INTO crm_lead_comments(lead_id,actor_id,text) VALUES($1,$2,$3)",
            [id, staff.id, p.comment.trim()],
          );
        }
        if (p.clientId !== undefined) {
          let clientId = p.clientId || null;
          if (clientId === "new") {
            const data = lead.rows[0].data;
            clientId = randomUUID();
            await client.query(
              "INSERT INTO crm_clients(id,name,phone,telegram) VALUES($1,$2,$3,$4)",
              [
                clientId,
                data.contact.name,
                data.contact.phone,
                data.contact.telegram ?? null,
              ],
            );
          }
          if (
            clientId !== null &&
            !(
              await client.query("SELECT id FROM crm_clients WHERE id=$1", [
                clientId,
              ])
            ).rowCount
          )
            throw new CrmError("Клиент не найден");
          await client.query(
            "UPDATE crm_leads SET client_id=$2,updated_at=now() WHERE id=$1",
            [id, clientId],
          );
        }
        await audit(client, staff.id, "lead", id, "update", {
          status: p.status,
          assigneeId: p.assigneeId,
          commentAdded: p.comment !== undefined,
          clientId: p.clientId,
        });
      });
      return json({ ok: true });
    }
    if (section === "clients") {
      if (
        typeof p.name !== "string" ||
        !p.name.trim() ||
        p.name.length > 100 ||
        typeof p.phone !== "string" ||
        p.phone.length < 5 ||
        p.phone.length > 40 ||
        typeof p.notes !== "string" ||
        p.notes.length > 4000
      )
        throw new CrmError("Проверьте имя, телефон и заметку");
      const clientId = id ?? randomUUID();
      await transaction(async (client) => {
        if (id)
          await client.query(
            "UPDATE crm_clients SET name=$2,phone=$3,notes=$4,telegram=$5 WHERE id=$1",
            [
              id,
              p.name,
              p.phone,
              p.notes,
              String(p.telegram ?? "").slice(0, 80),
            ],
          );
        else
          await client.query(
            "INSERT INTO crm_clients(id,name,phone,notes,telegram) VALUES($1,$2,$3,$4,$5)",
            [
              clientId,
              p.name,
              p.phone,
              p.notes,
              String(p.telegram ?? "").slice(0, 80),
            ],
          );
        await audit(
          client,
          staff.id,
          "client",
          clientId,
          id ? "update" : "create",
        );
      });
      return json({ ok: true, id: clientId });
    }
    if (section === "content") {
      if (
        !["delivery", "article"].includes(String(p.kind)) ||
        !p.data ||
        typeof p.data !== "object" ||
        Array.isArray(p.data) ||
        typeof p.version !== "number" ||
        !["save", "publish", "hide"].includes(String(p.action))
      )
        throw new CrmError("Некорректный материал");
      const entry = p.data as Record<string, unknown>;
      const strings =
        p.kind === "delivery"
          ? ["make", "model", "country", "source", "image", "story"]
          : ["title", "category", "readTime", "image", "excerpt"];
      for (const key of strings)
        if (typeof entry[key] !== "string" || String(entry[key]).length > 10000)
          throw new CrmError(`Проверьте поле ${key}`);
      const allowed = new Set([
        ...strings,
        "id",
        ...(p.kind === "delivery" ? ["year", "price", "deliveryDays"] : []),
      ]);
      if (Object.keys(entry).some((key) => !allowed.has(key)))
        throw new CrmError("Неизвестное поле материала");
      if (
        entry.image &&
        !/^(https:\/\/images\.unsplash\.com\/|\/api\/media\/[a-f0-9-]{36}$)/.test(
          String(entry.image),
        )
      )
        throw new CrmError(
          "Загрузите обложку или используйте существующее фото",
        );
      if (p.kind === "delivery")
        for (const key of ["year", "price", "deliveryDays"])
          if (
            typeof entry[key] !== "number" ||
            !Number.isFinite(entry[key]) ||
            Number(entry[key]) < 0
          )
            throw new CrmError(`Проверьте поле ${key}`);
      if (
        p.action === "publish" &&
        strings.some((key) => !String(entry[key]).trim())
      )
        throw new CrmError("Заполните поля материала перед публикацией", 422);
      if (
        p.action === "publish" &&
        p.kind === "delivery" &&
        (Number(entry.year) < 1900 ||
          Number(entry.year) > new Date().getFullYear() + 1 ||
          Number(entry.price) <= 0 ||
          Number(entry.deliveryDays) < 1)
      )
        throw new CrmError("Проверьте год, стоимость и срок доставки", 422);
      const contentId = id ?? randomUUID();
      await transaction(async (client) => {
        if (
          String(entry.image).startsWith("/api/media/") &&
          !(
            await client.query("SELECT id FROM crm_media WHERE id=$1", [
              String(entry.image).split("/").pop(),
            ])
          ).rowCount
        )
          throw new CrmError("Обложка не найдена", 422);
        const r = await client.query(
          "SELECT * FROM crm_content WHERE id=$1 FOR UPDATE",
          [contentId],
        );
        const old = r.rows[0];
        if ((old?.version ?? 0) !== p.version)
          throw new CrmError(
            "Материал изменён. Откройте актуальную версию.",
            409,
          );
        const data = { ...old?.draft, ...entry, id: contentId };
        if (old && old.kind !== p.kind)
          throw new CrmError("Тип материала менять нельзя");
        const published =
          p.action === "publish" ? data : (old?.published ?? null);
        const visible =
          p.action === "hide"
            ? false
            : p.action === "publish"
              ? true
              : (old?.visible ?? false);
        await client.query(
          "INSERT INTO crm_content(id,kind,draft,published,visible) VALUES($1,$2,$3,$4,$5) ON CONFLICT(id) DO UPDATE SET draft=EXCLUDED.draft,published=EXCLUDED.published,visible=EXCLUDED.visible,version=crm_content.version+1,updated_at=now()",
          [
            contentId,
            p.kind,
            JSON.stringify(data),
            published ? JSON.stringify(published) : null,
            visible,
          ],
        );
        await audit(client, staff.id, "content", contentId, String(p.action));
      });
      return json({ ok: true, id: contentId });
    }
    if (section === "settings") {
      if (
        typeof p.phone !== "string" ||
        !/^\+?[\d\s()-]{5,40}$/.test(p.phone) ||
        typeof p.telegramUrl !== "string" ||
        !/^https:\/\/t\.me\/[a-zA-Z0-9_]{3,80}$/.test(p.telegramUrl) ||
        typeof p.location !== "string" ||
        !p.location.trim() ||
        p.location.length > 300
      )
        throw new CrmError("Проверьте телефон, Telegram и место осмотра");
      await transaction(async (client) => {
        await client.query(
          "SELECT pg_advisory_xact_lock(hashtext('crm_settings'))",
        );
        const r = await client.query(
          "SELECT version,data FROM crm_settings WHERE id='site'",
        );
        if ((r.rows[0]?.version ?? 0) !== p.version)
          throw new CrmError("Настройки изменены другим сотрудником", 409);
        const old = {
          ...defaultSiteSettings,
          ...r.rows[0]?.data,
        } as SiteSettings;
        const next = { ...old } as SiteSettings;
        for (const key of Object.keys(defaultSiteSettings) as Array<
          keyof SiteSettings
        >)
          if (key in p) Object.assign(next, { [key]: p[key] });
        next.exchangeRatesEffectiveAt = old.exchangeRatesEffectiveAt;
        validateSiteSettings(next);
        if (next.eurToUsd !== old.eurToUsd || next.usdToByn !== old.usdToByn)
          next.exchangeRatesEffectiveAt = new Date().toISOString();
        await client.query(
          "INSERT INTO crm_settings(id,data) VALUES('site',$1) ON CONFLICT(id) DO UPDATE SET data=EXCLUDED.data,version=crm_settings.version+1,updated_at=now()",
          [JSON.stringify(next)],
        );
        await audit(client, staff.id, "settings", "site", "update");
      });
      return json({ ok: true });
    }
    if (section === "users") {
      if (
        typeof p.username !== "string" ||
        !/^[a-zA-Z0-9_.-]{3,80}$/.test(p.username) ||
        typeof p.password !== "string" ||
        p.password.length < 8 ||
        p.password.length > 256
      )
        throw new CrmError("Логин: от 3 символов. Пароль: от 8 символов.");
      const hashed = await hashPassword(p.password);
      await transaction(async (client) => {
        if (id) {
          await client.query(
            "UPDATE crm_users SET username=$2,password_hash=$3 WHERE id=$1",
            [id, p.username, hashed],
          );
          await client.query("DELETE FROM crm_sessions WHERE user_id=$1", [id]);
        } else
          await client.query(
            "INSERT INTO crm_users(id,username,password_hash) VALUES($1,$2,$3)",
            [randomUUID(), p.username, hashed],
          );
        await audit(
          client,
          staff.id,
          "staff",
          id ?? p.username,
          id ? "password_changed" : "created",
        );
      });
      return json({ ok: true });
    }
    return json({ error: "Не найдено" }, 404);
  } catch (error) {
    if (error instanceof CrmError)
      return json({ error: error.message }, error.status);
    if (error instanceof Error && "code" in error && error.code === "23505")
      return json({ error: "Такой slug или логин уже существует" }, 409);
    return json(
      {
        error:
          error instanceof Error && !("code" in error)
            ? error.message
            : "Не удалось сохранить. Повторите запрос.",
      },
      400,
    );
  }
}
