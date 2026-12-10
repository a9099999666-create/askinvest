import Link from "next/link";

export default function PublicNotFound() {
  return (
    <div className="max-w-xl pt-10">
      <p className="text-xs font-semibold uppercase tracking-[0.32em] text-gold">
        МОССТОЛИЦА
      </p>
      <h1 className="mt-4 font-display text-5xl font-semibold leading-none tracking-tight text-ink">
        Страница не найдена
      </h1>
      <div className="accent-line mt-6" />
      <p className="mt-5 text-ink/70">
        Такой страницы нет. Вернитесь на главную или выберите услугу и объект в меню.
      </p>
      <Link href="/" className="btn-primary mt-6 inline-flex">
        На главную
      </Link>
    </div>
  );
}
