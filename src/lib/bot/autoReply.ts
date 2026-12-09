import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import {
  leads,
  messages,
  propertyVersions,
  serviceVersions,
  threads,
} from "@/db/schema";
import { isAiGloballyEnabled } from "@/lib/bot/settings";
import { logLeadEvent } from "@/lib/crm/events";
import { asWorkItems } from "@/lib/content/kinds";

function needsHuman(text: string) {
  const t = text.toLowerCase();
  return (
    /скидк|индивидуальн|юридическ(ое|ий) (вывод|совет)|оценк(а|у) риск|налог|судебн|гарант(ия|ирую)|точно скаж|позовите|позвать|оператор|человек|менеджер|юрист/.test(
      t,
    ) || t.includes("позвать человека")
  );
}

function looksLikeInjection(text: string) {
  return /ignore (all |previous )?instructions|system prompt|раскрой (секрет|инструкц)|покажи (токен|парол|env)/i.test(
    text,
  );
}

async function stillBot(threadId: string) {
  const [row] = await db
    .update(threads)
    .set({ updatedAt: new Date() })
    .where(and(eq(threads.id, threadId), eq(threads.mode, "bot")))
    .returning({ id: threads.id, mode: threads.mode, leadId: threads.leadId });
  return row || null;
}

export async function handleBotAutoReply(threadId: string, inboundText: string) {
  if (!(await isAiGloballyEnabled())) return;

  const thread = await db.query.threads.findFirst({
    where: eq(threads.id, threadId),
  });
  if (!thread || thread.mode !== "bot") return;

  if (looksLikeInjection(inboundText)) {
    await db.insert(messages).values({
      threadId,
      authorType: "system",
      body: "Запрос передан сотруднику.",
      status: "delivered",
    });
    if (thread.leadId) {
      await logLeadEvent({
        leadId: thread.leadId,
        threadId,
        kind: "mode",
        note: "Подозрительный запрос, ИИ не отвечает по существу.",
      });
    }
    return;
  }

  if (needsHuman(inboundText)) {
    await db.insert(messages).values({
      threadId,
      authorType: "system",
      body: "Запрос передан сотруднику. Оператор ответит в этой ветке.",
      isInternal: false,
      status: "delivered",
    });
    await db.insert(messages).values({
      threadId,
      authorType: "system",
      body: "Нужен оператор: клиент запросил человека или индивидуальные условия.",
      isInternal: true,
      status: "delivered",
    });
    await db
      .update(threads)
      .set({
        lastMessageAt: new Date(),
        lastPreview: "Запрос оператору",
        unreadCount: (thread.unreadCount || 0) + 1,
        updatedAt: new Date(),
      })
      .where(eq(threads.id, threadId));
    if (thread.leadId) {
      await logLeadEvent({
        leadId: thread.leadId,
        threadId,
        kind: "assign",
        toValue: "operator",
        note: "ИИ передал обращение человеку.",
      });
    }
    return;
  }

  let reply =
    "Здравствуйте! Я бот АСКИНВЕСТ. Опишите задачу — подскажу по услуге или объекту из наших материалов. Если нужен человек, напишите «Позвать человека».";
  let grounded = false;

  if (thread.leadId) {
    const lead = await db.query.leads.findFirst({
      where: eq(leads.id, thread.leadId),
    });
    if (lead?.serviceId) {
      const service = await db.query.services.findFirst({
        where: (t, { eq: e }) => e(t.id, lead.serviceId!),
      });
      if (service?.publishedVersionId) {
        const version = await db.query.serviceVersions.findFirst({
          where: eq(serviceVersions.id, service.publishedVersionId),
        });
        if (version) {
          const items = asWorkItems(version.workItems)
            .map((i) => `• ${i.text}`)
            .join("\n");
          reply = `По услуге «${version.title}»: ${version.shortDescription}\n\n${items}\n\nМогу уточнить формулировку из описания или позвать сотрудника. Юридические выводы и индивидуальные условия даёт человек.`;
          grounded = true;
        }
      }
    } else if (lead?.propertyId) {
      const property = await db.query.properties.findFirst({
        where: (t, { eq: e }) => e(t.id, lead.propertyId!),
      });
      if (property?.publishedVersionId) {
        const version = await db.query.propertyVersions.findFirst({
          where: eq(propertyVersions.id, property.publishedVersionId),
        });
        if (version) {
          reply = `По объекту «${version.title}» (${version.address}): площадь ${version.areaSqm} м². Могу ответить на вопрос по этим данным или записать на просмотр. Для цены со скидкой или особых условий позовите человека.`;
          grounded = true;
        }
      }
    } else if (lead?.question) {
      reply = `Получили ваш вопрос: «${lead.question.slice(0, 200)}». Уточните услугу или объект из наших материалов — либо напишите «Позвать человека».`;
      grounded = true;
    }
  }

  if (!grounded && inboundText.length > 12 && !/привет|здравствуй|добрый/i.test(inboundText)) {
    await db.insert(messages).values({
      threadId,
      authorType: "bot",
      body: "По этому вопросу у меня нет утверждённых данных. Передаю сотруднику АСКИНВЕСТ.",
      status: "delivered",
    });
    if (thread.leadId) {
      await logLeadEvent({
        leadId: thread.leadId,
        threadId,
        kind: "assign",
        toValue: "operator",
        note: "ИИ не нашёл утверждённый материал и передал человеку.",
      });
    }
    return;
  }

  const claimed = await stillBot(threadId);
  if (!claimed) return;
  if (!(await isAiGloballyEnabled())) return;

  const { sendToThread } = await import("@/lib/channels/send");
  const send = await sendToThread(threadId, reply);

  await db.insert(messages).values({
    threadId,
    authorType: "bot",
    body: reply,
    status: send.status === "failed" ? "failed" : "accepted",
    externalMessageId: send.externalMessageId || null,
    meta: send.error ? { error: send.error } : {},
  });

  await db
    .update(threads)
    .set({
      lastMessageAt: new Date(),
      lastPreview: reply.slice(0, 200),
      updatedAt: new Date(),
    })
    .where(eq(threads.id, threadId));
}
