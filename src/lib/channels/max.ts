import { timingSafeEqual } from "crypto";
import { getEnv } from "@/lib/env";
import type { ChannelAdapter, NormalizedInbound } from "./types";

const MAX_API = "https://platform-api2.max.ru";

function maxHeaders(token: string) {
  return {
    "Content-Type": "application/json",
    Authorization: token,
  };
}

export const maxAdapter: ChannelAdapter = {
  kind: "max",
  isConfigured() {
    try {
      return Boolean(getEnv().max.botToken && getEnv().max.webhookSecret);
    } catch {
      return false;
    }
  },
  verifyWebhook(req) {
    const secret = getEnv().max.webhookSecret;
    if (!secret) return false;
    const header =
      req.headers.get("x-max-bot-api-secret") ||
      req.headers.get("x-max-signature") ||
      "";
    try {
      const a = Buffer.from(header);
      const b = Buffer.from(secret);
      return a.length === b.length && timingSafeEqual(a, b);
    } catch {
      return false;
    }
  },
  parseInbound(payload) {
    const body = payload as {
      update_type?: string;
      timestamp?: number;
      chat_id?: number | string;
      payload?: string;
      user?: { user_id?: number | string; name?: string };
      message?: {
        body?: { mid?: string; text?: string };
        sender?: { user_id?: number | string; name?: string };
        recipient?: { chat_id?: number | string; user_id?: number | string };
        id?: string;
        text?: string;
        chat_id?: string;
        user?: { id?: string; name?: string };
        start_payload?: string;
      };
    };
    const results: NormalizedInbound[] = [];

    if (body.update_type === "bot_started" && body.user?.user_id) {
      const chatId = String(body.chat_id || body.user.user_id);
      results.push({
        externalEventId: `max-start:${chatId}:${body.timestamp || Date.now()}`,
        externalThreadId: chatId,
        externalUserId: String(body.user.user_id),
        externalMessageId: `start:${body.timestamp || Date.now()}`,
        text: "",
        displayName: body.user.name,
        markerCode: body.payload || undefined,
        kind: "start",
        raw: payload,
      });
      return results;
    }

    const msg = body.message;
    if (!msg) return results;

    const officialId = msg.body?.mid || msg.id;
    const chatId = String(
      msg.recipient?.chat_id || msg.chat_id || body.chat_id || "",
    );
    const userId = String(
      msg.sender?.user_id || msg.user?.id || body.user?.user_id || "",
    );
    if (!officialId || !chatId || !userId) return results;

    const text = msg.body?.text || msg.text || "";
    results.push({
      externalEventId: String(officialId),
      externalThreadId: chatId,
      externalUserId: userId,
      externalMessageId: String(officialId),
      text,
      displayName: msg.sender?.name || msg.user?.name || body.user?.name,
      markerCode: msg.start_payload || body.payload || undefined,
      kind: "message",
      raw: payload,
    });
    return results;
  },
  buildDeepLink(markerCode) {
    try {
      const link = getEnv().max.botLink;
      if (!link) return "";
      const base = link.replace(/\?.*$/, "");
      return `${base}?start=${encodeURIComponent(markerCode)}`;
    } catch {
      return "";
    }
  },
  async sendText({ externalThreadId, externalUserId, text }) {
    const token = getEnv().max.botToken;
    if (!token) {
      return {
        externalMessageId: "",
        status: "failed",
        error: "MAX_BOT_TOKEN отсутствует",
      };
    }
    const params = new URLSearchParams();
    if (externalUserId) params.set("user_id", externalUserId);
    if (externalThreadId) params.set("chat_id", externalThreadId);
    const res = await fetch(`${MAX_API}/messages?${params.toString()}`, {
      method: "POST",
      headers: maxHeaders(token),
      body: JSON.stringify({ text }),
    });
    if (!res.ok) {
      const err = await res.text().catch(() => "");
      return {
        externalMessageId: "",
        status: "failed",
        error: `MAX HTTP ${res.status}${err ? `: ${err.slice(0, 180)}` : ""}`,
      };
    }
    const data = (await res.json().catch(() => ({}))) as {
      message?: { body?: { mid?: string } };
      id?: string;
    };
    return {
      externalMessageId: String(data.message?.body?.mid || data.id || Date.now()),
      status: "accepted",
    };
  },
};

export async function subscribeMaxWebhook(url: string) {
  const token = getEnv().max.botToken;
  const secret = getEnv().max.webhookSecret;
  if (!token) {
    return { ok: false as const, error: "MAX_BOT_TOKEN отсутствует" };
  }
  const res = await fetch(`${MAX_API}/subscriptions`, {
    method: "POST",
    headers: maxHeaders(token),
    body: JSON.stringify({
      url,
      update_types: ["message_created", "bot_started", "message_callback"],
      secret,
    }),
  });
  const body = await res.text().catch(() => "");
  if (!res.ok) {
    return {
      ok: false as const,
      error: `MAX subscriptions HTTP ${res.status}: ${body.slice(0, 240)}`,
    };
  }
  return { ok: true as const };
}
