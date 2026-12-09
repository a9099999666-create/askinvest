export function PrivacyNote({
  privacyUrl,
  consentUrl,
}: {
  privacyUrl?: string | null;
  consentUrl?: string | null;
}) {
  return (
    <p className="text-[11px] leading-relaxed text-ink/45">
      Контакты используем только чтобы ответить на эту заявку.
      {privacyUrl ? (
        <>
          {" "}
          <a href={privacyUrl} className="underline decoration-white/20 hover:text-ink/70" target="_blank" rel="noreferrer">
            Политика обработки данных
          </a>
        </>
      ) : (
        <> Ссылка на утверждённый текст политики появится здесь, когда его добавят в кабинете.</>
      )}
      {consentUrl ? (
        <>
          {" "}
          <a href={consentUrl} className="underline decoration-white/20 hover:text-ink/70" target="_blank" rel="noreferrer">
            Согласие
          </a>
        </>
      ) : null}
    </p>
  );
}
