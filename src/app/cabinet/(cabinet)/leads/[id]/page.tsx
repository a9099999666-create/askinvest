import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { LeadActions } from "@/components/admin/LeadActions";
import { LeadThreadControls } from "@/components/admin/LeadThreadControls";
import { PageTitle } from "@/components/admin/PageTitle";
import { db } from "@/db/client";
import { leadEvents, leads, messages, threads, users } from "@/db/schema";
import { requirePageAccess } from "@/lib/auth/guard";
import { leadStageLabel } from "@/lib/crm/stages";

export const dynamic = "force-dynamic";

const channelLabel: Record<string, string> = {
  telegram: "Telegram",
  max: "MAX",
  whatsapp: "WhatsApp",
  test: "Тест",
};

const authorLabel: Record<string, string> = {
  client: "Клиент",
  bot: "ИИ",
  staff: "Оператор",
  system: "Система",
};

export default async function LeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePageAccess("leads");
  const { id } = await params;
  const lead = await db.query.leads.findFirst({ where: eq(leads.id, id) });
  if (!lead) notFound();
  const thread = await db.query.threads.findFirst({
    where: eq(threads.leadId, id),
  });
  const assignee = lead.assigneeId
    ? await db.query.users.findFirst({ where: eq(users.id, lead.assigneeId) })
    : thread?.operatorId
      ? await db.query.users.findFirst({ where: eq(users.id, thread.operatorId) })
      : null;
  const timeline = thread
    ? await db
        .select()
        .from(messages)
        .where(eq(messages.threadId, thread.id))
        .orderBy(messages.createdAt)
    : [];
  const history = await db
    .select()
    .from(leadEvents)
    .where(eq(leadEvents.leadId, id))
    .orderBy(desc(leadEvents.createdAt));

  const modeLabel =
    thread?.mode === "human" ? "Оператор отвечает" : "ИИ отвечает";

  return (
    <div className="max-w-3xl">
      <PageTitle title="Заявка" />
      <div className="mt-4 space-y-2 rounded-2xl bg-white/80 p-5 text-sm">
        <p>
          <strong>Клиент:</strong> {lead.visitorName || "не указан"}
        </p>
        <p>
          <strong>Контакты:</strong>{" "}
          {[lead.visitorPhone, lead.visitorEmail].filter(Boolean).join(" · ") || "—"}
        </p>
        <p>
          <strong>Канал:</strong> {channelLabel[lead.channel] || lead.channel}
        </p>
        <p>
          <strong>Источник:</strong> {lead.sourcePage || "—"}
        </p>
        <p>
          <strong>Услуга / объект:</strong>{" "}
          {lead.serviceTitleSnapshot || lead.propertyTitleSnapshot || "—"}
        </p>
        <p>
          <strong>Задача:</strong> {lead.question}
        </p>
        <p>
          <strong>Статус:</strong> {leadStageLabel(lead.stage)}
        </p>
        <p>
          <strong>Режим:</strong> {thread ? modeLabel : "диалог ещё не начат"}
        </p>
        <p>
          <strong>Ответственный:</strong> {assignee?.name || "не назначен"}
        </p>
        <p>
          <strong>Последняя активность:</strong>{" "}
          {(thread?.lastMessageAt || lead.updatedAt).toLocaleString("ru-RU", {
            timeZone: "Europe/Moscow",
          })}{" "}
          (Москва)
        </p>
        <p>
          <strong>Связь с чатом:</strong> {lead.chatLinkStatus}
        </p>
        {thread ? (
          <p className="flex flex-wrap gap-3">
            <Link className="text-brand-blue" href={`/cabinet/inbox?thread=${thread.id}`}>
              Открыть диалог
            </Link>
            <LeadThreadControls threadId={thread.id} mode={thread.mode} />
          </p>
        ) : null}
      </div>

      <section className="mt-5 rounded-2xl bg-white/80 p-5">
        <h2 className="font-semibold text-ink">Переписка</h2>
        {timeline.length === 0 ? (
          <p className="mt-3 text-sm text-ink/50">Сообщений пока нет.</p>
        ) : (
          <ol className="mt-3 space-y-3">
            {timeline.map((message) => (
              <li key={message.id} className="rounded-xl border border-slate-100 p-3 text-sm">
                <div className="flex justify-between gap-3 text-xs text-ink/45">
                  <span>
                    {authorLabel[message.authorType] || message.authorType}
                    {message.isInternal ? " · внутр." : ""}
                    {message.status === "failed" ? " · не доставлено" : ""}
                  </span>
                  <span>
                    {message.createdAt.toLocaleString("ru-RU", { timeZone: "Europe/Moscow" })}
                  </span>
                </div>
                <p className="mt-1 whitespace-pre-wrap text-ink">{message.body}</p>
                {message.status === "failed" && message.meta && "error" in message.meta ? (
                  <p className="mt-1 text-xs text-brand-red">
                    {String((message.meta as { error?: string }).error)}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="mt-5 rounded-2xl bg-white/80 p-5">
        <h2 className="font-semibold text-ink">История статусов и режима</h2>
        {history.length === 0 ? (
          <p className="mt-3 text-sm text-ink/50">Изменений ещё не было.</p>
        ) : (
          <ol className="mt-3 space-y-2 text-sm">
            {history.map((event) => (
              <li key={event.id} className="flex justify-between gap-3">
                <span>
                  {event.kind}: {event.fromValue || "—"} → {event.toValue || "—"}
                  {event.note ? ` · ${event.note}` : ""}
                </span>
                <span className="shrink-0 text-xs text-ink/45">
                  {event.createdAt.toLocaleString("ru-RU", { timeZone: "Europe/Moscow" })}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <LeadActions
        leadId={lead.id}
        stage={lead.stage}
        note={lead.note || ""}
        nextAction={lead.nextAction || ""}
      />
    </div>
  );
}

