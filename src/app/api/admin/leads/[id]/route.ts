import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { leads } from "@/db/schema";
import { requireUser } from "@/lib/auth/session";
import { leadStages } from "@/lib/crm/stages";

const STAGE_IDS = new Set(leadStages.map((item) => item.id));

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    await requireUser(req, "leads");
    const { id } = await ctx.params;
    const body = await req.json();
    if (body.stage && !STAGE_IDS.has(body.stage)) {
      return NextResponse.json({ error: "Неизвестная стадия" }, { status: 400 });
    }
    const [updated] = await db
      .update(leads)
      .set({
        stage: body.stage,
        note: typeof body.note === "string" ? body.note.slice(0, 2000) : body.note,
        nextAction:
          typeof body.nextAction === "string"
            ? body.nextAction.slice(0, 500)
            : body.nextAction,
        updatedAt: new Date(),
      })
      .where(eq(leads.id, id))
      .returning();
    return NextResponse.json({ lead: updated });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Ошибка" },
      { status: 400 },
    );
  }
}
