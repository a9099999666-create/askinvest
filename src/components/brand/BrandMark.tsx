import { BRAND_MARK_SRC } from "@/lib/brand";
import { cn } from "@/lib/utils";

export function BrandMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={BRAND_MARK_SRC}
      alt=""
      className={cn("rounded-[18%] object-cover", className)}
      width={256}
      height={256}
    />
  );
}
