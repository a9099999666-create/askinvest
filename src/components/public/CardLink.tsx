import Link from "next/link";
import { cn } from "@/lib/utils";

export function CardLink({
  href,
  title,
  description,
  className,
  children,
}: {
  href: string;
  title?: string;
  description?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <Link href={href} prefetch={false} className={cn("card-link", className)}>
      {children ?? (
        <>
          <span className="min-w-0">
            <span className="card-link-title">{title}</span>
            {description ? (
              <span className="card-link-desc">{description}</span>
            ) : null}
          </span>
          <span className="card-arrow" aria-hidden>
            →
          </span>
        </>
      )}
    </Link>
  );
}
