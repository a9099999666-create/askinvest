import { timingSafeEqual } from "crypto";
import { getEnv } from "@/lib/env";
import type { ChannelAdapter, NormalizedInbound } from "./types";

export const telegramAdapter: ChannelAdapter = {
  kind: "telegram",
  isConfigured() {
    try {
      return Boolean(getEnv().telegram.botToken && getEnv().telegram.webhookSecret);
    } catch {
      return false;
    }
  },
  verifyWebhook(req) {
    const secret = getEnv().telegram.webhookSecret;
    if (!secret) return false;
    const header = req.headers.get("x-telegram-bot-api-secret-token") || "";
    try {
      const a = Buffer.from(header);
      const b = Buffer.from(secret);
      return a.length === b.length && timingSafeEqual(a, b);
    } catch {
      return false;
    }
  },
  parseInbound(payload) {
    const update = payload as {
      update_id?: number;
      message?: {
        message_id?: number;
        text?: string;
        chat?: { id?: number };
        from?: { id?: number; first_name?: string; last_name?: string };
      };
      callback_query?: {
        id?: string;
        data?: string;
        from?: { id?: number; first_name?: string; last_name?: string };
        message?: { chat?: { id?: number }; message_id?: number };
      };
    };
    const cb = update.callback_query;
    if (cb?.id && cb.from?.id) {
      const inbound: NormalizedInbound = {
        externalEventId: `cb:${update.update_id ?? cb.id}`,
        externalThreadId: String(cb.message?.chat?.id || cb.from.id),
        externalUserId: String(cb.from.id),
        externalMessageId: String(cb.message?.message_id || cb.id),
        text: "",
        displayName: [cb.from.first_name, cb.from.last_name].filter(Boolean).join(" "),
        kind: "callback",
        callbackData: cb.data,
        callbackQueryId: cb.id,
        raw: payload,
      };
      return [inbound];
    }
    const msg = update.message;
    if (!msg?.message_id || !msg.chat?.id || !msg.from?.id) return [];
    const text = msg.text || "";
    let markerCode: string | undefined;
    const start = text.match(/^\/start(?:\s+(.+))?$/i);
    if (start?.[1]) markerCode = start[1].trim();
    const inbound: NormalizedInbound = {
      externalEventId: String(update.update_id ?? msg.message_id),
      externalThreadId: String(msg.chat.id),
      externalUserId: String(msg.from.id),
      externalMessageId: String(msg.message_id),
      text,
      displayName: [msg.from.first_name, msg.from.last_name]
        .filter(Boolean)
        .join(" "),
      markerCode,
      kind: start ? "start" : "message",
      raw: payload,
    };
    return [inbound];
  },
  buildDeepLink(markerCode) {
    try {
      const username = getEnv().telegram.botUsername;
      if (!username) return "";
      return `https://t.me/${username.replace(/^@/, "")}?start=${encodeURIComponent(markerCode)}`;
    } catch {
      return "";
    }
  },
  async sendText({ externalThreadId, text }) {
    const token = getEnv().telegram.botToken;
    if (!token) {
      return {
        externalMessageId: "",
        status: "failed",
        error: "TELEGRAM_BOT_TOKEN отсутствует",
      };
    }
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: externalThreadId, text }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      result?: { message_id?: number };
      description?: string;
    };
    if (!data.ok) {
      return {
        externalMessageId: "",
        status: "failed",
        error: data.description || `HTTP ${res.status}`,
      };
    }
    return {
      externalMessageId: String(data.result?.message_id || Date.now()),
      status: "accepted",
    };
  },
};
