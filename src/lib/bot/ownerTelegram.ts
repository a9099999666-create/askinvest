import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import {
  leads,
  messages,
  operatorSessions,
  providerEvents,
  threads,
  users,
} from "@/db/schema";
import { isOperatorTelegramId, operatorTelegramIds } from "@/lib/bot/operators";
import { type ChannelKind, type NormalizedInbound } from "@/lib/channels";
import { logLeadEvent } from "@/lib/crm/events";
import { leadStageLabel } from "@/lib/crm/stages";
import { setThreadMode } from "@/lib/crm/thread-mode";
import { getEnv } from "@/lib/env";

const channelLabel: Record<string, string> = {
  telegram: "Telegram",
  max: "MAX",
  whatsapp: "WhatsApp",
  test: "Тест",
};

async function tg(method: string, body: Record<string, unknown>) {
  const token = getEnv().telegram.botToken;
  if (!token) {
    return { ok: false as const, error: "TELEGRAM_BOT_TOKEN отсутствует" };
  }
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    description?: string;
  };
  if (!data.ok) {
    return { ok: false as const, error: data.description || `HTTP ${res.status}` };
  }
  return { ok: true as const };
}

function crmUrl(leadId: string) {
  return `${getEnv().appUrl.replace(/\/$/, "")}/cabinet/leads/${leadId}`;
}

function leadKeyboard(leadId: string, threadId: string) {
  return {
    inline_keyboard: [
      [
        { text: "Открыть диалог", callback_data: `op:open:${threadId}` },
        { text: "Забрать диалог", callback_data: `op:take:${threadId}` },
      ],
      [
        { text: "Пауза ИИ", callback_data: `op:pause:${threadId}` },
        { text: "Вернуть ИИ", callback_data: `op:ai:${threadId}` },
      ],
      [{ text: "Завершить", callback_data: `op:done:${leadId}` }],
    ],
  };
}

export async function notifyOperatorsAboutLead(leadId: string) {
  const ids = [...operatorTelegramIds()];
  if (ids.length === 0) return { sent: 0 };

  const lead = await db.query.leads.findFirst({ where: eq(leads.id, leadId) });
  if (!lead) return { sent: 0 };

  let thread = await db.query.threads.findFirst({
    where: eq(threads.leadId, leadId),
  });
  if (!thread) {
    const [created] = await db
      .insert(threads)
      .values({
        channel: lead.channel,
        leadId,
        mode: "bot",
        lastPreview: lead.question.slice(0, 200),
        lastMessageAt: new Date(),
      })
      .returning();
    thread = created;
  }

  const subject =
    lead.serviceTitleSnapshot || lead.propertyTitleSnapshot || "Обращение с сайта";
  const text = [
    "Новая заявка АСКИНВЕСТ",
    `Канал: ${channelLabel[lead.channel] || lead.channel}`,
    `Источник: ${lead.sourcePage || "сайт"}`,
    `Тема: ${subject}`,
    `Клиент: ${lead.visitorName || "не указан"}`,
    `Контакт: ${lead.visitorPhone || lead.visitorEmail || "нет"}`,
    `Вопрос: ${lead.question.slice(0, 400)}`,
    `CRM: ${crmUrl(lead.id)}`,
  ].join("\n");

  let sent = 0;
  for (const chatId of ids) {
    const result = await tg("sendMessage", {
      chat_id: chatId,
      text,
      reply_markup: leadKeyboard(lead.id, thread.id),
      disable_web_page_preview: true,
    });
    if (result.ok) sent += 1;
  }
  await logLeadEvent({
    leadId,
    threadId: thread.id,
    kind: "notify",
    toValue: String(sent),
    note: `Уведомление операторам: ${sent} из ${ids.length}`,
  });
  return { sent };
}

async function answerCallback(id: string | undefined, text: string) {
  if (!id) return;
  await tg("answerCallbackQuery", { callback_query_id: id, text, show_alert: false });
}

async function replyOperator(chatId: string, text: string) {
  await tg("sendMessage", { chat_id: chatId, text });
}

async function setActiveThread(telegramUserId: string, threadId: string | null) {
  await db
    .insert(operatorSessions)
    .values({
      telegramUserId,
      activeThreadId: threadId,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: operatorSessions.telegramUserId,
      set: { activeThreadId: threadId, updatedAt: new Date() },
    });
}

async function ownerUser() {
  return db.query.users.findFirst({ where: eq(users.isOwner, true) });
}

async function handleCallback(inbound: NormalizedInbound) {
  const data = inbound.callbackData || "";
  const parts = data.split(":");
  if (parts[0] !== "op" || parts.length < 3) {
    await answerCallback(inbound.callbackQueryId, "Неизвестная команда");
    return { ok: false as const };
  }
  const action = parts[1];
  const targetId = parts.slice(2).join(":");
  const owner = await ownerUser();

  if (action === "done") {
    const lead = await db.query.leads.findFirst({ where: eq(leads.id, targetId) });
    if (!lead) {
      await answerCallback(inbound.callbackQueryId, "Заявка не найдена");
      return { ok: false as const };
    }
    await db
      .update(leads)
      .set({ stage: "done", updatedAt: new Date() })
      .where(eq(leads.id, lead.id));
    await logLeadEvent({
      leadId: lead.id,
      kind: "stage",
      fromValue: lead.stage,
      toValue: "done",
      actorTelegramId: inbound.externalUserId,
      note: "Завершено из Telegram",
    });
    await answerCallback(inbound.callbackQueryId, "Заявка завершена");
    await replyOperator(inbound.externalThreadId, "Заявка отмечена как завершённая.");
    return { ok: true as const };
  }

  const thread = await db.query.threads.findFirst({
    where: eq(threads.id, targetId),
  });
  if (!thread) {
    await answerCallback(inbound.callbackQueryId, "Диалог не найден");
    return { ok: false as const };
  }

  if (action === "open") {
    await setActiveThread(inbound.externalUserId, thread.id);
    await answerCallback(inbound.callbackQueryId, "Диалог открыт");
    await replyOperator(
      inbound.externalThreadId,
      "Пишите сюда — сообщение уйдёт клиенту в исходный канал. ИИ пока может отвечать, пока не заберёте диалог.",
    );
    return { ok: true as const };
  }

  if (action === "take" || action === "pause") {
    const result = await setThreadMode({
      threadId: thread.id,
      mode: "human",
      operatorId: owner?.id || null,
      actorTelegramId: inbound.externalUserId,
      note:
        action === "take"
          ? "Оператор забрал диалог. Автоответы отключены."
          : "ИИ поставлен на паузу.",
      requireBot: action === "take",
    });
    await setActiveThread(inbound.externalUserId, thread.id);
    if (!result.ok && result.reason === "conflict") {
      await answerCallback(inbound.callbackQueryId, "Диалог уже у оператора");
      return { ok: true as const };
    }
    await answerCallback(
      inbound.callbackQueryId,
      action === "take" ? "Диалог у вас" : "ИИ на паузе",
    );
    await replyOperator(
      inbound.externalThreadId,
      action === "take"
        ? "Диалог у вас. ИИ не отвечает, пока не вернёте его кнопкой."
        : "ИИ на паузе. Следующие сообщения клиента ждут оператора.",
    );
    return { ok: true as const };
  }

  if (action === "ai") {
    await setThreadMode({
      threadId: thread.id,
      mode: "bot",
      actorTelegramId: inbound.externalUserId,
      note: "Оператор вернул диалог ИИ. Бот ответит на следующее сообщение клиента.",
    });
    await setActiveThread(inbound.externalUserId, null);
    await answerCallback(inbound.callbackQueryId, "ИИ снова отвечает");
    await replyOperator(
      inbound.externalThreadId,
      "ИИ вернётся к диалогу после следующего сообщения клиента.",
    );
    return { ok: true as const };
  }

  await answerCallback(inbound.callbackQueryId, "Неизвестная команда");
  return { ok: false as const };
}

async function handleOperatorText(inbound: NormalizedInbound) {
  const text = inbound.text.trim();
  if (text === "/start" || text.startsWith("/help")) {
    await replyOperator(
      inbound.externalThreadId,
      [
        "Бот владельца АСКИНВЕСТ.",
        "Новые заявки приходят карточкой. Кнопками можно открыть диалог, забрать его, поставить ИИ на паузу, вернуть ИИ или завершить.",
        "После «Открыть диалог» или «Забрать диалог» пишите сюда — backend доставит текст клиенту в исходный канал.",
      ].join("\n"),
    );
    return { ok: true as const };
  }

  const session = await db.query.operatorSessions.findFirst({
    where: eq(operatorSessions.telegramUserId, inbound.externalUserId),
  });
  if (!session?.activeThreadId) {
    await replyOperator(
      inbound.externalThreadId,
      "Сначала нажмите «Открыть диалог» или «Забрать диалог» на карточке заявки.",
    );
    return { ok: true as const };
  }

  const thread = await db.query.threads.findFirst({
    where: eq(threads.id, session.activeThreadId),
  });
  if (!thread) {
    await setActiveThread(inbound.externalUserId, null);
    await replyOperator(inbound.externalThreadId, "Активный диалог больше не существует.");
    return { ok: false as const };
  }

  if (thread.mode === "bot") {
    await setThreadMode({
      threadId: thread.id,
      mode: "human",
      actorTelegramId: inbound.externalUserId,
      note: "Оператор начал отвечать. Автоответы отключены.",
      requireBot: true,
    });
  }

  const { sendToThread } = await import("@/lib/channels/send");
  const send = await sendToThread(thread.id, text);
  const failed = send.status === "failed";
  await db.insert(messages).values({
    threadId: thread.id,
    authorType: "staff",
    body: text,
    status: failed ? "failed" : "accepted",
    externalMessageId: send.externalMessageId || null,
    meta: send.error ? { error: send.error } : {},
  });
  await db
    .update(threads)
    .set({
      lastMessageAt: new Date(),
      lastPreview: text.slice(0, 200),
      updatedAt: new Date(),
    })
    .where(eq(threads.id, thread.id));

  if (failed) {
    await replyOperator(
      inbound.externalThreadId,
      `Не доставлено клиенту: ${send.error || "ошибка канала"}. Сообщение не отмечено как доставленное.`,
    );
  } else {
    await replyOperator(
      inbound.externalThreadId,
      `Отправлено в ${channelLabel[thread.channel] || thread.channel}.`,
    );
  }
  return { ok: !failed };
}

export function isOwnerInbound(channel: ChannelKind, inbound: NormalizedInbound) {
  return channel === "telegram" && isOperatorTelegramId(inbound.externalUserId);
}

export async function handleOwnerInbound(inbound: NormalizedInbound) {
  const inserted = await db
    .insert(providerEvents)
    .values({
      channel: "telegram",
      externalEventId: `op:${inbound.externalEventId}`,
      payload: inbound.raw,
      processedAt: new Date(),
    })
    .onConflictDoNothing()
    .returning({ id: providerEvents.id });
  if (inserted.length === 0) {
    return { duplicated: true as const };
  }
  if (inbound.kind === "callback") {
    return handleCallback(inbound);
  }
  return handleOperatorText(inbound);
}
