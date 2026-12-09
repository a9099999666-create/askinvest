import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { setupMaxWebhook, setupTelegramWebhook } from "@/lib/channels/setup";

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    if (!user.isOwner) {
      return NextResponse.json({ error: "Только владелец" }, { status: 403 });
    }
    const body = (await req.json()) as { channel?: string };
    if (body.channel === "telegram") {
      const result = await setupTelegramWebhook();
      return NextResponse.json(result, { status: result.ok ? 200 : 400 });
    }
    if (body.channel === "max") {
      const result = await setupMaxWebhook();
      return NextResponse.json(result, { status: result.ok ? 200 : 400 });
    }
    return NextResponse.json({ error: "Неизвестный канал" }, { status: 400 });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Ошибка" },
      { status: 400 },
    );
  }
}
