"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

export function LeadThreadControls({
  threadId,
  mode,
}: {
  threadId: string;
  mode: string;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function run(path: string) {
    start(async () => {
      setError("");
      const res = await fetch(path, { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Не получилось");
        return;
      }
      router.refresh();
    });
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {mode === "bot" ? (
        <button
          type="button"
          className="text-brand-blue"
          disabled={pending}
          onClick={() => run(`/api/admin/threads/${threadId}/take`)}
        >
          Забрать диалог
        </button>
      ) : (
        <button
          type="button"
          className="text-brand-blue"
          disabled={pending}
          onClick={() => run(`/api/admin/threads/${threadId}/release`)}
        >
          Вернуть ИИ
        </button>
      )}
      {error ? <span className="text-xs text-brand-red">{error}</span> : null}
    </span>
  );
}
