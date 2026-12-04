import { Eye, MapPin } from "lucide-react";
import { CheckDocument } from "@/components/preview/CheckLivePreview";
import { Blob, FlightPath, PaperPlane, Postmark, Sparkle } from "@/components/illustrations/shapes";
import { CHECK_SAMPLE_DATA } from "@/lib/catalog/checkLayouts";

/**
 * The hero illustration: two sample checks layered on a desk, a dotted flight
 * path with a paper plane, a postmark and two floating notes. Everything is
 * drawn with the same check renderer customers see while ordering.
 */
export function HeroCheckScene() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto aspect-[10/9] w-full max-w-[34rem] sm:aspect-square lg:max-w-[38rem]"
    >
      {/* desk and ambient colour */}
      <Blob tone="canvas" shape={0} className="inset-x-0 bottom-[4%] top-[15%]" />
      <Blob tone="gold" shape={2} className="-right-4 -top-3 h-32 w-32 opacity-70 blur-2xl" />
      <Blob tone="lavender" shape={1} className="-left-10 bottom-8 h-40 w-40 opacity-70 blur-2xl" />

      <FlightPath className="absolute inset-x-[4%] top-0 w-[92%]" />
      <PaperPlane className="absolute right-[9%] top-[13%] w-11 motion-safe:animate-drift sm:w-12" />

      {/* back: a business check with its voucher stub */}
      <div className="check-scaler check-thumb absolute left-[1%] top-[15%] w-[86%] -rotate-[6deg] [--check-shadow:var(--shadow-paper)]">
        <CheckDocument
          layout="business-voucher"
          formData={CHECK_SAMPLE_DATA["business-voucher"]}
          decorative
        />
      </div>

      {/* front: a personal check */}
      <div className="check-scaler check-thumb absolute inset-x-[3%] bottom-[9%] w-[94%] rotate-[3deg] motion-safe:animate-floaty [--check-shadow:var(--shadow-float)]">
        <CheckDocument
          layout="personal-single"
          formData={CHECK_SAMPLE_DATA["personal-single"]}
          decorative
        />
      </div>

      <Postmark className="absolute -right-2 top-[34%] hidden w-28 text-sky-ink opacity-90 sm:block" />
      <Sparkle className="absolute left-[4%] top-[6%] h-5 w-5 text-gold" />
      <Sparkle className="absolute right-[32%] top-[4%] h-3 w-3 text-ink-faint" />

      {/* floating notes */}
      <div className="panel-sheet absolute -left-1 top-[3%] z-10 flex items-center gap-3 bg-white px-3.5 py-2.5 shadow-float sm:-left-6 sm:px-4 sm:py-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-mint text-mint-ink">
          <Eye className="h-4 w-4" />
        </span>
        <div className="leading-tight">
          <p className="text-xs font-semibold text-ink">Live preview</p>
          <p className="text-[11px] text-ink-soft">Updates as you type</p>
        </div>
      </div>

      <div className="panel-sheet absolute -right-1 bottom-0 z-10 flex items-center gap-3 rounded-[2rem_2rem_0.75rem_2rem] bg-white px-3.5 py-2.5 shadow-float sm:-right-5 sm:px-4 sm:py-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sky text-sky-ink">
          <MapPin className="h-4 w-4" />
        </span>
        <div className="leading-tight">
          <p className="text-xs font-semibold text-ink">Tracked delivery</p>
          <p className="text-[11px] text-ink-soft">To the US, Canada &amp; UK</p>
        </div>
      </div>
    </div>
  );
}
