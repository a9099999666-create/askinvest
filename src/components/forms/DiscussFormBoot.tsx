"use client";

import { useEffect } from "react";

export function DiscussFormBoot({
  storageKey,
  compact,
  askReply = false,
}: {
  storageKey: string;
  compact: boolean;
  askReply?: boolean;
}) {
  useEffect(() => {
    const form = document.querySelector<HTMLFormElement>(
      `form[data-storage-key="${storageKey}"]`,
    );
    if (!form) return;

    let publicKey = sessionStorage.getItem(storageKey);
    if (!publicKey) {
      publicKey = Math.random().toString(36).slice(2) + Date.now().toString(36);
      sessionStorage.setItem(storageKey, publicKey);
    }
    const publicKeyInput = form.querySelector<HTMLInputElement>('input[name="publicKey"]');
    if (publicKeyInput) publicKeyInput.value = publicKey;

    const fieldNames = compact
      ? ["question", "replyTo"]
      : ["visitorName", "visitorPhone", "visitorEmail", "question"];
    const cleanups: Array<() => void> = [];
    fieldNames.forEach((name) => {
      const el = form.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[name="${name}"]`);
      if (!el) return;
      const key = `${storageKey}_${name}`;
      const saved = sessionStorage.getItem(key);
      if (saved && !el.value) el.value = saved;
      const onInput = () => sessionStorage.setItem(key, el.value);
      el.addEventListener("input", onInput);
      cleanups.push(() => el.removeEventListener("input", onInput));
    });

    const replyWrap = form.querySelector<HTMLLabelElement>("[data-reply-wrap]");
    const replyInput = form.querySelector<HTMLInputElement>('input[name="replyTo"]');
    const notice = form.querySelector<HTMLElement>(".lead-notice");
    const result = form.querySelector<HTMLElement>("[data-result]");
    const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');

    const revealReply = () => {
      replyWrap?.classList.remove("hidden");
      replyWrap?.classList.add("block");
      if (replyInput) replyInput.required = true;
      if (notice) {
        notice.textContent = "Укажите телефон или email, чтобы мы ответили.";
        notice.classList.remove("hidden");
        notice.classList.add("text-brand-red");
      }
    };

    if (askReply && replyInput) {
      replyInput.required = true;
    }

    const showResult = (html: string, ok: boolean) => {
      if (!result) return;
      result.classList.remove("hidden");
      result.className = `text-sm ${ok ? "text-emerald-300" : "text-brand-red"}`;
      result.innerHTML = html;
    };

    const onSubmit = (event: SubmitEvent) => {
      const checked = form.querySelector<HTMLInputElement>('input[name="channel"]:checked');
      const needsCallback = checked?.getAttribute("data-configured") !== "1";
      if (compact && needsCallback && !replyInput?.value.trim()) {
        event.preventDefault();
        revealReply();
        replyInput?.focus();
        return;
      }
      event.preventDefault();
      const fd = new FormData(form);
      const payload: Record<string, string> = {};
      fd.forEach((value, key) => {
        if (typeof value === "string") payload[key] = value;
      });
      if (!payload.serviceId) delete payload.serviceId;
      if (!payload.propertyId) delete payload.propertyId;
      if (submit) submit.disabled = true;
      void fetch("/api/leads", {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      })
        .then(async (res) => {
          const data = (await res.json().catch(() => ({}))) as {
            error?: string;
            nextStep?: string;
            deepLink?: string;
            channelLabel?: string;
          };
          if (!res.ok) {
            showResult(data.error || "Не удалось сохранить заявку. Попробуйте ещё раз.", false);
            return;
          }
          if (data.nextStep === "open_messenger" && data.deepLink) {
            showResult(
              `Заявка принята. Откройте ${data.channelLabel || "мессенджер"} и отправьте первое сообщение боту, чтобы связать диалог.<br/><a class="mt-2 inline-flex text-brand-cyan underline" href="${data.deepLink}">Открыть ${data.channelLabel || "чат"}</a>`,
              true,
            );
            return;
          }
          showResult("Заявка принята. Ответим в рабочие часы.", true);
        })
        .catch(() => {
          showResult("Не удалось сохранить заявку. Попробуйте ещё раз.", false);
        })
        .finally(() => {
          if (submit) submit.disabled = false;
        });
    };

    form.addEventListener("submit", onSubmit);
    cleanups.push(() => form.removeEventListener("submit", onSubmit));
    return () => cleanups.forEach((fn) => fn());
  }, [storageKey, compact, askReply]);

  return null;
}
