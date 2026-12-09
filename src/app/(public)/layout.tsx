import { GoldStage } from "@/components/public/GoldStage";
import { SiteFooter } from "@/components/public/SiteFooter";
import { SiteHeader } from "@/components/public/SiteHeader";

export const revalidate = 60;

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="site-public relative min-h-screen overflow-x-hidden bg-void">
      <GoldStage />
      <div className="relative z-10">
        <SiteHeader />
        <main className="mx-auto w-full max-w-6xl px-4 pb-10 pt-4 md:px-6 md:pt-6">{children}</main>
        <SiteFooter />
      </div>
    </div>
  );
}
