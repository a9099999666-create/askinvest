import { Suspense } from "react";
import { CardLink } from "@/components/public/CardLink";
import { DiscussForm } from "@/components/forms/DiscussForm";
import { DEMO_SERVICES } from "@/lib/content/demo-catalog";
import { isPublicServiceTitle } from "@/lib/content/kinds";
import { BRAND_NAME, BRAND_SLOGAN } from "@/lib/brand";
import { listPublicChannelStatus } from "@/lib/channels";
import { getHomeServices } from "@/lib/public/cache";

export const revalidate = 60;

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ lead?: string }>;
}) {
  const channelStatus = listPublicChannelStatus();
  const params = await searchParams;
  const notice = params.lead === "ok" || params.lead === "error" ? params.lead : undefined;
  const [lead, rest] = splitSlogan(BRAND_SLOGAN);

  return (
    <div>
      <section className="grid min-h-[56vh] items-end gap-10 pb-2 pt-2 lg:min-h-[62vh] lg:grid-cols-2 lg:items-center lg:gap-x-16">
        <div className="max-w-xl">
          <p className="hero-kicker text-[11px] font-semibold uppercase tracking-[0.42em] text-gold sm:text-xs">
            {BRAND_NAME}
          </p>
          <h1 className="hero-title mt-5 font-display text-[42px] font-semibold leading-[1.02] text-cream md:text-[60px] lg:text-[68px]">
            <span className="hero-title-line">{lead}</span>
            <span className="hero-title-line">{rest}</span>
          </h1>
          <div className="accent-line mt-6" />
          <p className="hero-copy mt-6 max-w-md text-[15px] leading-relaxed text-cream/65 md:text-[17px] md:leading-7">
            Услуги для бизнеса и коммерческая недвижимость.
          </p>
        </div>
        <DiscussForm
          className="hero-panel"
          sourcePage="/"
          variant="compact"
          channelStatus={channelStatus}
          notice={notice}
          actionLabel="Обсудить задачу"
        />
      </section>

      <section className="mt-8 md:mt-10">
        <h2 className="sr-only">Направления услуг</h2>
        <Suspense fallback={<CardSkeleton />}>
          <HomeServices />
        </Suspense>
      </section>
    </div>
  );
}

function splitSlogan(slogan: string): [string, string] {
  const parts = slogan.split(" ");
  if (parts.length < 3) return [slogan, ""];
  return [parts.slice(0, 2).join(" "), parts.slice(2).join(" ")];
}

async function HomeServices() {
  const published = (await getHomeServices()).filter((item) =>
    isPublicServiceTitle(item.title),
  );
  const items =
    published.length > 0
      ? published.slice(0, 2)
      : DEMO_SERVICES.slice(0, 2).map((item) => ({
          id: item.slug,
          slug: item.slug,
          title: item.title,
        }));

  return (
    <div className="stagger-in grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <CardLink
          key={item.id}
          href={`/services/${item.slug}`}
          title={item.title}
          className="md:min-h-[104px] md:px-6"
        />
      ))}
      <CardLink
        href="/services"
        title="Другие услуги"
        className="md:min-h-[104px] md:px-6"
      />
    </div>
  );
}

function CardSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((item) => (
        <div key={item} className="skel h-[104px] rounded-2xl" />
      ))}
    </div>
  );
}
