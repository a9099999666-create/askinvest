"use client";

import { useState, useTransition } from "react";

export function IntegrationActions({
  aiEnabled,
}: {
  aiEnabled: boolean;
}) {
  const [ai, setAi] = useState(aiEnabled);
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();

  function toggleAi() {
    start(async () => {
      const next = !ai;
      const res = await fetch("/api/admin/site-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aiEnabled: next }),
      });
      if (res.ok) {
        setAi(next);
        setNote(next ? "ИИ включён глобально" : "ИИ выключен глобально");
      } else {
        setNote("Не удалось сохранить настройку ИИ");
      }
    });
  }

  function setup(channel: "telegram" | "max") {
    start(async () => {
      const res = await fetch("/api/admin/integrations/webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; url?: string };
      setNote(
        data.ok
          ? `Webhook ${channel} подписан: ${data.url}`
          : data.error || "Не удалось настроить webhook",
      );
    });
  }

  return (
    <div className="mt-6 space-y-3 rounded-2xl bg-white/80 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn-ghost" disabled={pending} onClick={toggleAi} type="button">
          {ai ? "Выключить ИИ глобально" : "Включить ИИ глобально"}
        </button>
        <button className="btn-ghost" disabled={pending} onClick={() => setup("telegram")} type="button">
          Подписать webhook Telegram
        </button>
        <button className="btn-ghost" disabled={pending} onClick={() => setup("max")} type="button">
          Подписать webhook MAX
        </button>
      </div>
      {note ? <p className="text-sm text-ink/60">{note}</p> : null}
    </div>
  );
}
