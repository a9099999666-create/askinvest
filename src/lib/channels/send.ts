import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { channelIdentities, threads } from "@/db/schema";
import { getAdapter, type ChannelKind, type OutboundResult } from "@/lib/channels";

export async function sendToThread(
  threadId: string,
  text: string,
): Promise<OutboundResult> {
  const thread = await db.query.threads.findFirst({
    where: eq(threads.id, threadId),
  });
  if (!thread) {
    return { externalMessageId: "", status: "failed", error: "Диалог не найден" };
  }
  if (!thread.externalThreadId) {
    return {
      externalMessageId: "",
      status: "failed",
      error: "Клиент ещё не написал в канал — отправлять некуда",
    };
  }
  let externalUserId = "";
  if (thread.contactId) {
    const identity = await db.query.channelIdentities.findFirst({
      where: and(
        eq(channelIdentities.channel, thread.channel),
        eq(channelIdentities.contactId, thread.contactId),
      ),
    });
    externalUserId = identity?.externalId || "";
  }
  const adapter = getAdapter(thread.channel as ChannelKind);
  return adapter.sendText({
    externalThreadId: thread.externalThreadId,
    externalUserId,
    text,
  });
}
