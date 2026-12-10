import { Logo } from "./Logo";
import { PublicNav } from "./PublicNav";

export function SiteHeader() {
  return (
    <header className="site-header sticky top-0 z-20 border-b border-gold/15">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4 md:px-6 md:py-5">
        <Logo className="shrink-0" />
        <PublicNav />
      </div>
    </header>
  );
}
