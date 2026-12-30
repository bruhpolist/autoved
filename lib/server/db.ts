import "server-only";
import { Pool, type PoolClient } from "pg";

const globalDb = globalThis as typeof globalThis & { autovedDb?: Pool };
export function db() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
  return (globalDb.autovedDb ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 8,
    connectionTimeoutMillis: 5000,
    statement_timeout: 30000,
  }));
}
export async function transaction<T>(run: (client: PoolClient) => Promise<T>) {
  const client = await db().connect();
  try {
    await client.query("BEGIN");
    const value = await run(client);
    await client.query("COMMIT");
    return value;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function audit(
  client: PoolClient,
  actor: string,
  type: string,
  id: string,
  action: string,
  details: unknown = {},
) {
  await client.query(
    "INSERT INTO crm_audit(actor_id,entity_type,entity_id,action,details) VALUES($1,$2,$3,$4,$5)",
    [actor, type, id, action, JSON.stringify(details)],
  );
}
