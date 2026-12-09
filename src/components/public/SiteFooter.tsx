import { Logo } from "@/components/public/Logo";
import { BRAND_DOMAIN, BRAND_SLOGAN } from "@/lib/brand";
import { getPublicContacts } from "@/lib/public/cache";

export async function SiteFooter() {
  const contacts = await getPublicContacts();
  const hours = contacts.hours || "Ответим в рабочие часы по Москве";

  return (
    <footer className="mx-auto flex w-full max-w-6xl flex-col items-center gap-2 px-4 pb-10 pt-8 md:px-6">
      <Logo className="opacity-95" />
      <p className="text-center font-display text-sm italic text-gold/80">
        {BRAND_SLOGAN}
      </p>
      <a
        href={`https://${BRAND_DOMAIN}`}
        className="text-xs tracking-[0.18em] text-cream/45 hover:text-gold"
      >
        {BRAND_DOMAIN}
      </a>
      <p className="text-center text-xs text-cream/35">{hours}</p>
    </footer>
  );
}
