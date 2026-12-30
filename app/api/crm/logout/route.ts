import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { sameOrigin, SESSION_COOKIE } from "@/lib/server/crm/auth";
import { tokenHash } from "@/lib/server/crm/password";
export async function POST(request: Request) {
  if (!sameOrigin(request))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (token)
    await db().query("DELETE FROM crm_sessions WHERE token_hash=$1", [
      tokenHash(token),
    ]);
  const r = NextResponse.json({ ok: true });
  r.cookies.set(SESSION_COOKIE, "", {
    path: "/",
    maxAge: 0,
    httpOnly: true,
    sameSite: "lax",
  });
  return r;
}
