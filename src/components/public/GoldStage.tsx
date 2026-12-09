import { BRAND_MARK_SRC } from "@/lib/brand";

export function GoldStage() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-void"
      aria-hidden
    >
      <div className="gold-wash" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={BRAND_MARK_SRC} alt="" className="gold-mark-watermark" />
    </div>
  );
}
