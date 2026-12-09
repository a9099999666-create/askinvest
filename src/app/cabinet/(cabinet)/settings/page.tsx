import { eq } from "drizzle-orm";
import { CompanyContacts } from "@/components/admin/CompanyContacts";
import { IntegrationActions } from "@/components/admin/IntegrationActions";
import { PageTitle } from "@/components/admin/PageTitle";
import { db } from "@/db/client";
import { siteSettings } from "@/db/schema";
import { operatorsConfigured } from "@/lib/bot/operators";
import { listChannelStatus } from "@/lib/channels";
import { publicWebhookUrl } from "@/lib/channels/setup";
import { requirePageAccess } from "@/lib/auth/guard";
import { getEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

const envHints: Record<string, string[]> = {
  telegram: [
    "TELEGRAM_BOT_TOKEN",
    "TELEGRAM_BOT_USERNAME",
    "TELEGRAM_WEBHOOK_SECRET",
    "OPERATOR_TELEGRAM_IDS",
  ],
  max: ["MAX_BOT_TOKEN", "MAX_BOT_LINK", "MAX_WEBHOOK_SECRET"],
  whatsapp: [
    "WHATSAPP_ACCESS_TOKEN",
    "WHATSAPP_PHONE_NUMBER_ID",
    "WHATSAPP_BUSINESS_NUMBER",
    "WHATSAPP_VERIFY_TOKEN",
    "WHATSAPP_APP_SECRET",
  ],
  test: ["ENABLE_TEST_CHANNEL", "TEST_CHANNEL_SECRET"],
};

export default async function SettingsPage() {
  const user = await requirePageAccess();
  const channels = listChannelStatus();
  const settings = await db.query.siteSettings.findFirst({
    where: eq(siteSettings.id, 1),
  });
  const env = getEnv();
  const appUrl = env.appUrl.replace(/\/$/, "");

  return (
    <div>
      <PageTitle title="Каналы и контакты" />
      <p className="mt-2 text-ink/70">
        Обращения обрабатывает backend АСКИНВЕСТ. Telegram-бот — интерфейс владельца,
        не хранилище истории. Без токенов адаптер остаётся выключенным, сайт при этом
        продолжает принимать заявки.
      </p>
      <div className="mt-6 grid gap-3 md:grid-cols-2">
        {channels.map((c) => (
          <div key={c.kind} className="rounded-2xl bg-white/80 p-4">
            <div className="font-semibold uppercase">{c.kind}</div>
            <div className="mt-1 text-sm text-ink/70">
              {c.configured ? "Настроен" : "Нет credentials"} · режим {c.mode}
            </div>
            {c.kind !== "test" ? (
              <p className="mt-2 break-all text-xs text-ink/45">
                Webhook: {appUrl}
                {`/api/channels/${c.kind}/webhook`}
              </p>
            ) : null}
            <p className="mt-2 text-xs text-ink/45">
              Переменные: {(envHints[c.kind] || []).join(", ")}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-4 rounded-2xl bg-white/80 p-4 text-sm text-ink/70">
        <p>
          Операторы Telegram:{" "}
          {operatorsConfigured()
            ? "список ID задан, посторонние не получат управление"
            : "OPERATOR_TELEGRAM_IDS не задан — карточки владельцу не уходят"}
        </p>
        <p className="mt-2">
          ИИ глобально: {settings?.aiEnabled === false ? "выключен" : "включён"}
        </p>
        <p className="mt-2">
          WhatsApp Cloud API отвечает только внутри 24-часового окна после сообщения
          клиента. Вне окна нужна шаблонная отправка — в MVP она не включена.
        </p>
        <p className="mt-2">
          MAX: POST {publicWebhookUrl("max")} после создания бота на{" "}
          platform-api2.max.ru/subscriptions. Telegram не начинает личный диалог первым —
          клиент должен нажать Start.
        </p>
      </div>
      {user.isOwner ? (
        <IntegrationActions aiEnabled={settings?.aiEnabled !== false} />
      ) : null}
      {user.isOwner ? (
        <CompanyContacts
          initial={{
            contactPhone: settings?.contactPhone || "",
            contactAddress: settings?.contactAddress || "",
            contactHours: settings?.contactHours || "",
            contactsHtml: settings?.contactsHtml || "",
            privacyUrl: settings?.privacyUrl || "",
            consentUrl: settings?.consentUrl || "",
          }}
        />
      ) : null}
    </div>
  );
}
