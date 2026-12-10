import { NextResponse } from "next/server";
import { unpublishProperty } from "@/lib/crm/content";
import { requireUser } from "@/lib/auth/session";

export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser(req, "publish");
    const { id } = await ctx.params;
    await unpublishProperty(user, id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Ошибка" },
      { status: 403 },
    );
  }
}
