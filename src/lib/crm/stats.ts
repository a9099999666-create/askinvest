import { and, count, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { leadEvents, leads, messages, threads } from "@/db/schema";

export async function loadCrmStats(days = 30) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const [totalRow] = await db.select({ value: count() }).from(leads);
  const total = Number(totalRow?.value || 0);

  const byChannel = await db
    .select({ channel: leads.channel, value: count() })
    .from(leads)
    .groupBy(leads.channel);

  const bySource = await db
    .select({ source: leads.sourcePage, value: count() })
    .from(leads)
    .groupBy(leads.sourcePage);

  const byStage = await db
    .select({ stage: leads.stage, value: count() })
    .from(leads)
    .groupBy(leads.stage);

  const daily = await db
    .select({
      day: sql<string>`to_char(${leads.createdAt}, 'YYYY-MM-DD')`,
      value: count(),
    })
    .from(leads)
    .where(gte(leads.createdAt, since))
    .groupBy(sql`to_char(${leads.createdAt}, 'YYYY-MM-DD')`)
    .orderBy(sql`to_char(${leads.createdAt}, 'YYYY-MM-DD')`);

  const handed = await db
    .select({ value: count() })
    .from(leadEvents)
    .where(and(eq(leadEvents.kind, "mode"), eq(leadEvents.toValue, "human")));

  const threadCount = await db.select({ value: count() }).from(threads);

  const firstReply = await db.execute(sql`
    select avg(extract(epoch from (first_staff.created_at - first_client.created_at))) as avg_seconds
    from (
      select thread_id, min(created_at) as created_at
      from messages
      where author_type = 'client'
      group by thread_id
    ) first_client
    join (
      select thread_id, min(created_at) as created_at
      from messages
      where author_type in ('staff', 'bot')
      group by thread_id
    ) first_staff on first_staff.thread_id = first_client.thread_id
    where first_staff.created_at >= first_client.created_at
  `);
  const firstReplyRows = Array.isArray(firstReply)
    ? firstReply
    : ((firstReply as { rows?: Array<{ avg_seconds?: string | null }> }).rows || []);
  const avgFirstReply = firstReplyRows[0]?.avg_seconds
    ? Number(firstReplyRows[0].avg_seconds)
    : null;

  return {
    total,
    byChannel,
    bySource: bySource.map((row) => ({
      source: row.source || "не указан",
      value: Number(row.value),
    })),
    byStage,
    daily: daily.map((row) => ({ day: row.day, value: Number(row.value) })),
    handedToOperator: Number(handed[0]?.value || 0),
    threads: Number(threadCount[0]?.value || 0),
    avgFirstReplySeconds: avgFirstReply,
    days,
  };
}