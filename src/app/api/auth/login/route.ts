import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db, hasDatabase } from "@/db/client";
import { ensureSchema } from "@/db/ensure-schema";
import { users } from "@/db/schema";
import {
  loginAttemptKey,
  loginRateLimited,
  resetRateLimit,
} from "@/lib/auth/rateLimit";
import { createSession, verifyPassword } from "@/lib/auth/session";
import { assertSameOriginMutation } from "@/lib/http/sameOrigin";

const DUMMY_HASH =
  "$2b$12$EoArXtSjoEefRYTQ2jgdh.kTG/7OyIC5XfZPsAADp82E1BNIhkAaG";

export async function POST(req: Request) {
  try {
    assertSameOriginMutation(req);
  } catch (e) {
    if (e instanceof Response) return e;
    throw e;
  }
  if (!hasDatabase()) {
    return NextResponse.json(
      { error: "База данных ещё не подключена" },
      { status: 503 },
    );
  }
  await ensureSchema();
  let body: { email?: string; password?: string };
  try {
    body = (await req.json()) as { email?: string; password?: string };
  } catch {
    return NextResponse.json({ error: "Укажите email и пароль" }, { status: 400 });
  }
  const email = body.email?.trim().toLowerCase() || "";
  const password = body.password || "";
  if (!email || !password) {
    return NextResponse.json({ error: "Укажите email и пароль" }, { status: 400 });
  }
  if (password.length > 128) {
    return NextResponse.json({ error: "Неверный логин или пароль" }, { status: 401 });
  }
  const key = loginAttemptKey(req, email);
  if (loginRateLimited(key)) {
    return NextResponse.json(
      { error: "Слишком много попыток. Подождите несколько минут." },
      { status: 429 },
    );
  }
  const user = await db.query.users.findFirst({
    where: eq(users.email, email),
  });
  const ok =
    Boolean(user?.isActive) &&
    (await verifyPassword(password, user?.passwordHash || DUMMY_HASH));
  if (!ok || !user) {
    return NextResponse.json({ error: "Неверный логин или пароль" }, { status: 401 });
  }
  resetRateLimit(key);
  await createSession(user.id);
  return NextResponse.json({ ok: true });
}
