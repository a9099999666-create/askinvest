import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth/session";
import { assertSameOriginMutation } from "@/lib/http/sameOrigin";

export async function POST(req: Request) {
  try {
    assertSameOriginMutation(req);
  } catch (e) {
    if (e instanceof Response) return e;
    throw e;
  }
  await destroySession();
  return NextResponse.redirect(new URL("/cabinet/login", req.url), 303);
}
