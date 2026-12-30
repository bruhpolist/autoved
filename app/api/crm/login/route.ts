import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/server/db";
import { verifyPassword, tokenHash } from "@/lib/server/crm/password";
import { crmRequestOrigin, sameOrigin, SESSION_COOKIE } from "@/lib/server/crm/auth";
import { checkRateLimit } from "@/lib/server/security/rate-limit";
import { readJsonBody, readTextBody } from "@/lib/server/security/body";
export async function POST(request: Request) {
  const isForm = request.headers.get("content-type")?.split(";")[0].trim() === "application/x-www-form-urlencoded";
  function failure(error: string, status: number, code: string, headers?: HeadersInit) {
    if (isForm) {
      const response = NextResponse.redirect(new URL(`/crm/login?error=${code}`, crmRequestOrigin(request)), 303);
      if (headers) new Headers(headers).forEach((value, key) => response.headers.set(key, value));
      return response;
    }
    return NextResponse.json({ error }, { status, headers });
  }
  if (!sameOrigin(request))
    return failure("Недопустимый источник запроса", 403, "invalid");
  const limit = checkRateLimit(request, {
    name: "crm_login",
    windowMs: 15 * 60 * 1000,
    max: 12,
  });
  if (!limit.ok)
    return failure("Слишком много попыток. Повторите позже.", 429, "rate-limit", {
      "Retry-After": String(limit.retryAfterSeconds),
    });
  const body = isForm
    ? await readTextBody(request, 4096)
    : await readJsonBody(request, 4096);
  if (!body.ok)
    return failure(body.error, body.status, "invalid");
  const input = (isForm
    ? Object.fromEntries(new URLSearchParams(body.value as string))
    : body.value) as { username?: unknown; password?: unknown };
  if (
    !input ||
    typeof input.username !== "string" ||
    typeof input.password !== "string" ||
    input.username.length > 80 ||
    input.password.length > 256
  )
    return failure("Укажите логин и пароль", 400, "invalid");
  try {
    const r = await db().query<{ id: string; password_hash: string }>(
      "SELECT id,password_hash FROM crm_users WHERE username=$1 AND active",
      [input.username.trim()],
    );
    const user = r.rows[0];
    const valid = await verifyPassword(
      input.password,
      user?.password_hash ?? `${"0".repeat(32)}:${"0".repeat(128)}`,
    );
    if (!user || !valid)
      return failure("Неверный логин или пароль", 401, "credentials");
    const token = randomBytes(32).toString("hex");
    await db().query(
      "INSERT INTO crm_sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '8 hours')",
      [tokenHash(token), user.id],
    );
    const response = isForm
      ? NextResponse.redirect(new URL("/crm", crmRequestOrigin(request)), 303)
      : NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure:
        process.env.NODE_ENV === "production" ||
        new URL(request.url).protocol === "https:",
      sameSite: "lax",
      path: "/",
      maxAge: 8 * 60 * 60,
    });
    return response;
  } catch {
    return failure("Не удалось войти. Проверьте подключение к базе.", 503, "unavailable");
  }
}
