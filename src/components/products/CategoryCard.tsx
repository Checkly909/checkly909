import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CheckDocument } from "@/components/preview/CheckLivePreview";
import { Blob, Sparkle, type Tone } from "@/components/illustrations/shapes";
import { CHECK_LAYOUTS, CHECK_THUMB_DATA } from "@/lib/catalog/checkLayouts";
import { formatUsd } from "@/lib/currency/converter";
import type { PreviewLayout, Product } from "@/types/checkly";
import { cn } from "@/lib/utils";

/** The soft accent that belongs to each check type, used site-wide. */
export const CATEGORY_TONE: Record<PreviewLayout, Tone> = {
  "personal-single": "mint",
  "business-voucher": "sky",
  "cashiers-check": "gold",
  "bill-pay": "lavender",
};

/* Cards alternate which corner is tucked, so a row reads as a set, not a grid of boxes. */
const CORNERS = [
  "rounded-[2.75rem_2.75rem_2.75rem_1.25rem]",
  "rounded-[2.75rem_1.25rem_2.75rem_2.75rem]",
];

/** A sample check of this type laid on its own pebble of colour. */
export function CategoryArt({ layout, className }: { layout: PreviewLayout; className?: string }) {
  const tone = CATEGORY_TONE[layout] ?? "mint";

  return (
    <div aria-hidden="true" className={cn("relative h-48 overflow-hidden", className)}>
      <Blob tone={tone} shape={1} className="left-1/2 top-10 h-60 w-[135%] -translate-x-1/2" />
      <Sparkle className="absolute right-6 top-6 h-4 w-4 text-ink" />
      <div className="check-scaler check-thumb absolute inset-x-5 top-11 -rotate-2 [--check-shadow:var(--shadow-paper)]">
        <CheckDocument layout={layout} formData={CHECK_THUMB_DATA[layout]} decorative />
      </div>
    </div>
  );
}

/** A check type on the homepage and the products page. */
export function CategoryCard({
  product,
  index = 0,
  className,
}: {
  product: Product;
  index?: number;
  className?: string;
}) {
  const layout = product.preview_layout;
  const meta = CHECK_LAYOUTS[layout] ?? CHECK_LAYOUTS["personal-single"];

  return (
    <Link
      href={`/products/${product.slug}`}
      data-testid={`category-${product.slug}`}
      className={cn(
        "group panel block h-full overflow-hidden transition duration-300 ease-soft hover:-translate-y-1 hover:shadow-float focus-visible:-translate-y-1",
        CORNERS[index % CORNERS.length],
        className
      )}
    >
      <CategoryArt layout={layout} />
      <div className="space-y-3 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <span className="pill border border-line bg-white text-ink-soft">{meta.label}</span>
          <span className="tabular text-sm font-medium text-ink">From {formatUsd(product.price_usd)}</span>
        </div>
        <h3 className="display text-balance text-[1.7rem] leading-[1.08] text-ink">{product.name}</h3>
        <p className="text-pretty text-sm leading-relaxed text-ink-soft">{product.short_description}</p>
        <span className="inline-flex items-center gap-2 pt-1 text-sm font-semibold text-ink">
          Customize Your Check
          <ArrowRight
            className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
            aria-hidden="true"
          />
        </span>
      </div>
    </Link>
  );
}
