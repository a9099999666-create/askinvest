import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { campaigns } from "@/db/schema";
import { requireUser } from "@/lib/auth/session";

export async function POST(req: Request) {
  try {
    const user = await requireUser(req, "campaigns");
    const body = await req.json();
    if (!body.topicId) {
      return NextResponse.json({ error: "Укажите тему рассылки" }, { status: 400 });
    }
    const [row] = await db
      .insert(campaigns)
      .values({
        title: String(body.title || "").slice(0, 200),
        body: String(body.body || "").slice(0, 4000),
        topicId: body.topicId,
        channel: body.channel || "test",
        status: "draft",
        createdById: user.id,
      })
      .returning();
    return NextResponse.json({ campaign: row });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Ошибка" },
      { status: 400 },
    );
  }
}
