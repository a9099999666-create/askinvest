import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { setThreadMode } from "@/lib/crm/thread-mode";

export async function POST(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser("leads");
    const { id } = await ctx.params;
    const result = await setThreadMode({
      threadId: id,
      mode: "bot",
      actorUserId: user.id,
      note: `${user.name} вернул(а) диалог боту. ИИ ответит на следующее сообщение клиента.`,
    });
    if (!result.ok) {
      return NextResponse.json({ error: "Не найдено" }, { status: 404 });
    }
    return NextResponse.json({ thread: result.thread });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Ошибка" },
      { status: 400 },
    );
  }
}
