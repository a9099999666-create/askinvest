import { subscribeMaxWebhook } from "@/lib/channels/max";
import { getEnv } from "@/lib/env";

export function publicWebhookUrl(channel: "telegram" | "max" | "whatsapp") {
  const base = getEnv().appUrl.replace(/\/$/, "");
  return `${base}/api/channels/${channel}/webhook`;
}

export async function setupTelegramWebhook() {
  const env = getEnv().telegram;
  if (!env.botToken) {
    return { ok: false as const, error: "TELEGRAM_BOT_TOKEN отсутствует" };
  }
  const url = publicWebhookUrl("telegram");
  const res = await fetch(`https://api.telegram.org/bot${env.botToken}/setWebhook`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      url,
      secret_token: env.webhookSecret || undefined,
      allowed_updates: ["message", "callback_query"],
    }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    description?: string;
  };
  if (!data.ok) {
    return { ok: false as const, error: data.description || `HTTP ${res.status}` };
  }
  return { ok: true as const, url };
}

export async function setupMaxWebhook() {
  const url = publicWebhookUrl("max");
  const result = await subscribeMaxWebhook(url);
  if (!result.ok) return result;
  return { ok: true as const, url };
}
