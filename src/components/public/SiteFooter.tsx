import { Logo } from "@/components/public/Logo";
import { BRAND_DOMAIN } from "@/lib/brand";
import { getPublicContacts } from "@/lib/public/cache";

export async function SiteFooter() {
  const contacts = await getPublicContacts();
  const hours = contacts.hours || "Ответим в рабочие часы по Москве";

  return (
    <footer className="mx-auto flex w-full max-w-6xl flex-col items-center gap-3 border-t border-gold/10 px-4 pb-12 pt-10 md:px-6">
      <Logo className="opacity-95" />
      <a
        href={`https://${BRAND_DOMAIN}`}
        className="text-xs tracking-[0.22em] text-cream/45 transition duration-200 hover:text-gold"
      >
        {BRAND_DOMAIN}
      </a>
      <p className="text-center text-xs tracking-wide text-cream/35">{hours}</p>
    </footer>
  );
}
