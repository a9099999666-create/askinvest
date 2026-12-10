"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/services", label: "Услуги" },
  { href: "/properties", label: "Недвижимость" },
  { href: "/contacts", label: "Контакты" },
];

export function PublicNav() {
  const pathname = usePathname();
  return (
    <nav className="flex w-full flex-nowrap items-center justify-between gap-x-3 text-[11px] font-semibold tracking-[0.12em] uppercase text-cream sm:w-auto sm:justify-end sm:gap-7 sm:text-[14px] md:gap-10">
      {links.map((link) => {
        const active =
          pathname === link.href ||
          pathname.startsWith(`${link.href}/`) ||
          (pathname === "/" && link.href === "/services");
        return (
          <Link
            key={link.href}
            href={link.href}
            prefetch={false}
            className={`site-nav-link ${
              active ? "is-active text-gold-bright" : "text-cream/55 hover:text-cream"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
