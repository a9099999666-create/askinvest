import { GoldStage } from "@/components/public/GoldStage";
import { PageEnter } from "@/components/public/PageEnter";
import { SiteFooter } from "@/components/public/SiteFooter";
import { SiteHeader } from "@/components/public/SiteHeader";

export const revalidate = 60;

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="site-public relative min-h-screen bg-void">
      <GoldStage />
      <div className="relative z-10">
        <SiteHeader />
        <main className="mx-auto w-full max-w-6xl px-4 pb-14 pt-6 md:px-6 md:pb-16 md:pt-10">
          <PageEnter>{children}</PageEnter>
        </main>
        <SiteFooter />
      </div>
    </div>
  );
}
