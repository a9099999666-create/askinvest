import { Suspense } from "react";
import { CardLink } from "@/components/public/CardLink";
import { DEMO_SERVICES } from "@/lib/content/demo-catalog";
import { getServiceCards } from "@/lib/public/cache";

export const revalidate = 60;

export default function ServicesPage() {
  return (
    <div className="pt-1">
      <div className="reveal">
        <h1 className="font-display text-5xl font-semibold leading-[0.95] tracking-tight text-ink md:text-6xl">
          Услуги
        </h1>
        <div className="accent-line mt-6" />
        <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-ink/70 md:text-base">
          Направления поддержки бизнеса — от проверки документов до сопровождения сделки.
        </p>
      </div>
      <Suspense
        fallback={
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="skel h-28 rounded-2xl" />
            ))}
          </div>
        }
      >
        <ServiceList />
      </Suspense>
    </div>
  );
}

async function ServiceList() {
  const published = await getServiceCards();
  const items =
    published.length > 0
      ? published
      : DEMO_SERVICES.map((item) => ({
          id: item.slug,
          slug: item.slug,
          title: item.title,
          shortDescription: item.shortDescription,
          imageId: null as string | null,
        }));
  return (
    <div className="stagger-in mt-10 grid gap-4 md:grid-cols-2">
      {items.map((item) => (
        <CardLink
          key={item.id}
          href={`/services/${item.slug}`}
          title={item.title}
          description={item.shortDescription || undefined}
          className="min-h-[108px] md:px-6"
        />
      ))}
      {items.length === 0 && (
        <p className="text-ink/60">Пока нет опубликованных услуг.</p>
      )}
    </div>
  );
}
