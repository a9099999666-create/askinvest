import Link from "next/link";
import { BrandMark } from "@/components/brand/BrandMark";
import { BRAND_NAME } from "@/lib/brand";
import { cn } from "@/lib/utils";

export function Logo({
  className = "",
  compact = false,
  href = "/",
}: {
  className?: string;
  compact?: boolean;
  href?: string;
}) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-3", className)}
      aria-label={BRAND_NAME}
    >
      <BrandMark className="h-11 w-11 shrink-0 sm:h-12 sm:w-12" />
      {compact ? null : (
        <span className="font-sans text-[13px] font-semibold tracking-[0.22em] text-cream sm:text-[15px]">
          {BRAND_NAME}
        </span>
      )}
    </Link>
  );
}
