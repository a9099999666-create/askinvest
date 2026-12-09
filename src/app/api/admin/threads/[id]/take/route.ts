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
      mode: "human",
      operatorId: user.id,
      actorUserId: user.id,
      note: `${user.name} взял(а) диалог. Автоответы отключены.`,
      requireBot: true,
    });
    if (!result.ok) {
      return NextResponse.json(
        {
          error: result.reason === "conflict" ? "Диалог уже занят" : "Не найдено",
          operatorId: result.reason === "conflict" ? result.thread.operatorId : null,
        },
        { status: result.reason === "conflict" ? 409 : 404 },
      );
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
