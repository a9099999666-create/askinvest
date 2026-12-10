import Link from "next/link";
import { BrandMark } from "@/components/brand/BrandMark";
import { BRAND_NAME, BRAND_SLOGAN, BRAND_SLOGAN_LINES } from "@/lib/brand";
import { cn } from "@/lib/utils";

export function Logo({
  className = "",
  compact = false,
  href = "/",
  showSlogan = true,
}: {
  className?: string;
  compact?: boolean;
  href?: string;
  showSlogan?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn("logo-link inline-flex items-center gap-3", className)}
      aria-label={`${BRAND_NAME}. ${BRAND_SLOGAN}`}
    >
      <BrandMark className="brand-mark h-11 w-11 shrink-0 sm:h-12 sm:w-12" />
      {compact ? null : (
        <span className="logo-lockup">
          <span className="logo-word">{BRAND_NAME}</span>
          {showSlogan ? (
            <span className="logo-slogan">
              {BRAND_SLOGAN_LINES[0]}
              <br />
              {BRAND_SLOGAN_LINES[1]}
            </span>
          ) : null}
        </span>
      )}
    </Link>
  );
}
