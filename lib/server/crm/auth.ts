import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "../db";
import { tokenHash } from "./password";
export const SESSION_COOKIE = "autoved_crm_session";
export interface Staff {
  id: string;
  username: string;
}
export async function currentStaff(): Promise<Staff | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const result = await db().query<Staff>(
    "SELECT u.id,u.username FROM crm_sessions s JOIN crm_users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>now() AND u.active",
    [tokenHash(token)],
  );
  return result.rows[0] ?? null;
}
export async function requireStaff() {
  const user = await currentStaff();
  if (!user) redirect("/crm/login");
  return user;
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return Boolean(origin && origin === new URL(request.url).origin);
}
