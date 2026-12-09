import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { leads } from "@/db/schema";
import { requireUser } from "@/lib/auth/session";
import { logLeadEvent } from "@/lib/crm/events";
import { leadStages } from "@/lib/crm/stages";

const stageIds = new Set(leadStages.map((item) => item.id));

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser("leads");
    const { id } = await ctx.params;
    const body = await req.json();
    const current = await db.query.leads.findFirst({ where: eq(leads.id, id) });
    if (!current) {
      return NextResponse.json({ error: "Не найдено" }, { status: 404 });
    }
    const nextStage =
      typeof body.stage === "string" && stageIds.has(body.stage)
        ? body.stage
        : current.stage;
    const [updated] = await db
      .update(leads)
      .set({
        stage: nextStage,
        note: body.note,
        nextAction: body.nextAction,
        updatedAt: new Date(),
      })
      .where(eq(leads.id, id))
      .returning();
    if (updated && current.stage !== updated.stage) {
      await logLeadEvent({
        leadId: id,
        kind: "stage",
        fromValue: current.stage,
        toValue: updated.stage,
        actorUserId: user.id,
        note: "Статус изменён в CRM",
      });
    }
    return NextResponse.json({ lead: updated });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Ошибка" },
      { status: 400 },
    );
  }
}
