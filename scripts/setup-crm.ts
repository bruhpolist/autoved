import { loadEnvConfig } from "@next/env";
import { readFile, readdir } from "node:fs/promises";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { hashPassword } from "../lib/server/crm/password";
import { demoVehicles } from "../lib/data/vehicles";
import { stockCars, deliveredCars, blogPosts } from "../lib/cars";
loadEnvConfig(process.cwd());

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
  const client = await pool.connect();
  try {
    await client.query(
      "SELECT pg_advisory_lock(hashtext('autoved_migrations'))",
    );
    await client.query(
      "CREATE TABLE IF NOT EXISTS schema_migrations(name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())",
    );
    for (const file of (await readdir("db/migrations"))
      .filter((n) => n.endsWith(".sql"))
      .sort()) {
      if (
        (
          await client.query("SELECT 1 FROM schema_migrations WHERE name=$1", [
            file,
          ])
        ).rowCount
      )
        continue;
      await client.query("BEGIN");
      try {
        await client.query(await readFile(`db/migrations/${file}`, "utf8"));
        await client.query("INSERT INTO schema_migrations(name) VALUES($1)", [
          file,
        ]);
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
      console.log("Applied", file);
    }
    if (process.argv.includes("--seed-existing")) {
      await client.query("BEGIN");
      for (const vehicle of demoVehicles) {
        const legacy = stockCars.find((c) => c.id === vehicle.id);
        const data = {
          ...vehicle,
          specification: {
            ...vehicle.specification,
            ...(legacy?.owners ? { owners: legacy.owners } : {}),
          },
        };
        await client.query(
          "INSERT INTO crm_vehicles(id,slug,draft,published,visible,published_at) VALUES($1,$2,$3,$3,true,now()) ON CONFLICT(id) DO NOTHING",
          [data.id, data.slug, JSON.stringify(data)],
        );
      }
      for (const [kind, entries] of [
        ["delivery", deliveredCars],
        ["article", blogPosts],
      ] as const)
        for (const entry of entries) {
          await client.query(
            "INSERT INTO crm_content(id,kind,draft,published,visible) VALUES($1,$2,$3,$3,true) ON CONFLICT(id) DO NOTHING",
            [entry.id, kind, JSON.stringify(entry)],
          );
        }
      await client.query("COMMIT");
      console.log(
        "Imported existing layout vehicles and home content without overwriting saved records",
      );
    }
    if (process.argv.includes("--test-admin")) {
      const host = new URL(process.env.DATABASE_URL).hostname;
      if (!["localhost", "127.0.0.1", "[::1]"].includes(host))
        throw new Error("Test admin is restricted to a local database");
      await client.query(
        "INSERT INTO crm_users(id,username,password_hash) VALUES($1,$2,$3) ON CONFLICT(username) DO NOTHING",
        [randomUUID(), "admin", await hashPassword("admin")],
      );
      console.log(
        "Local test account ready; existing password was not overwritten",
      );
    }
    if (process.argv.includes("--create-user")) {
      const username = process.env.CRM_ADMIN_USERNAME?.trim();
      const password = process.env.CRM_ADMIN_PASSWORD;
      if (
        !username ||
        !/^[a-zA-Z0-9_.-]{3,80}$/.test(username) ||
        !password ||
        password.length < 8 ||
        password.length > 256
      )
        throw new Error(
          "Set CRM_ADMIN_USERNAME and CRM_ADMIN_PASSWORD (8+ characters) for bootstrap",
        );
      await client.query(
        "INSERT INTO crm_users(id,username,password_hash) VALUES($1,$2,$3) ON CONFLICT(username) DO NOTHING",
        [randomUUID(), username, await hashPassword(password)],
      );
      console.log(
        "Staff account ready; existing credentials were not overwritten",
      );
    }
    await client.query(
      "SELECT pg_advisory_unlock(hashtext('autoved_migrations'))",
    );
  } finally {
    client.release();
    await pool.end();
  }
}
main().catch((error) => {
  console.error(
    "CRM setup failed:",
    error instanceof Error ? error.message : "unknown",
  );
  process.exitCode = 1;
});
