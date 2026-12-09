import { db } from "@/db/client";
import { leadEvents } from "@/db/schema";

export async function logLeadEvent(input: {
  leadId: string;
  threadId?: string | null;
  kind: "stage" | "mode" | "assign" | "note" | "notify";
  fromValue?: string | null;
  toValue?: string | null;
  actorUserId?: string | null;
  actorTelegramId?: string | null;
  note?: string;
}) {
  await db.insert(leadEvents).values({
    leadId: input.leadId,
    threadId: input.threadId || null,
    kind: input.kind,
    fromValue: input.fromValue || null,
    toValue: input.toValue || null,
    actorUserId: input.actorUserId || null,
    actorTelegramId: input.actorTelegramId || null,
    note: input.note || "",
  });
}
