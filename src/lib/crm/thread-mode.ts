import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { messages, threads } from "@/db/schema";
import { logLeadEvent } from "@/lib/crm/events";
import { cancelPendingJobsForThread } from "@/lib/jobs";

export async function setThreadMode(opts: {
  threadId: string;
  mode: "bot" | "human";
  operatorId?: string | null;
  actorUserId?: string | null;
  actorTelegramId?: string | null;
  note: string;
  requireBot?: boolean;
}) {
  const current = await db.query.threads.findFirst({
    where: eq(threads.id, opts.threadId),
  });
  if (!current) return { ok: false as const, reason: "not_found" as const };

  const where = opts.requireBot
    ? and(eq(threads.id, opts.threadId), eq(threads.mode, "bot"))
    : eq(threads.id, opts.threadId);

  const [updated] = await db
    .update(threads)
    .set({
      mode: opts.mode,
      operatorId:
        opts.mode === "human"
          ? opts.operatorId ?? current.operatorId
          : null,
      updatedAt: new Date(),
    })
    .where(where)
    .returning();

  if (!updated) {
    return { ok: false as const, reason: "conflict" as const, thread: current };
  }

  if (opts.mode === "human") {
    await cancelPendingJobsForThread(opts.threadId);
  }

  if (current.mode !== updated.mode) {
    await db.insert(messages).values({
      threadId: opts.threadId,
      authorType: "system",
      body: opts.note,
      status: "delivered",
    });
    if (current.leadId) {
      await logLeadEvent({
        leadId: current.leadId,
        threadId: opts.threadId,
        kind: "mode",
        fromValue: current.mode,
        toValue: updated.mode,
        actorUserId: opts.actorUserId,
        actorTelegramId: opts.actorTelegramId,
        note: opts.note,
      });
    }
  }

  return { ok: true as const, thread: updated };
}
