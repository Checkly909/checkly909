import Link from "next/link";
import {
  ArrowRight,
  Building2,
  FileText,
  Landmark,
  Receipt,
} from "lucide-react";
import { getProducts } from "@/lib/data/store";
import { formatUsd } from "@/lib/currency/converter";
import type { ProductCategory } from "@/types/checkly";

export const dynamic = "force-dynamic";

const CATEGORY_ICON: Record<
  ProductCategory,
  { icon: React.ComponentType<{ className?: string }>; accent: string }
> = {
  personal_single: { icon: FileText, accent: "bg-[#DCEFE8] text-[#14533D]" },
  business_checks: { icon: Building2, accent: "bg-[#D9E7FA] text-[#1D437A]" },
  cashiers_checks: { icon: Landmark, accent: "bg-[#FBF5E6] text-[#7A5B1A]" },
  bill_pay_checks: { icon: Receipt, accent: "bg-[#E9DFF5] text-[#4C2D73]" },
};

export default async function ProductsIndexPage() {
  const { products } = await getProducts({ includeInactive: false });

  return (
    <div className="mx-auto max-w-6xl w-full px-4 sm:px-6 py-12 sm:py-16">
      <div className="max-w-2xl space-y-2 mb-10">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#737373]">
          Checkly Products
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#171717]">
          Choose a check format
        </h1>
        <p className="text-sm text-[#737373] leading-relaxed">
          Select the category that matches your payment need. Each product opens
          a simple guided form with an instant informational preview.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {products.map((product) => {
          const style =
            CATEGORY_ICON[product.category] ?? CATEGORY_ICON.personal_single;
          const Icon = style.icon;
          return (
            <div
              key={product.slug}
              className="flex flex-col justify-between rounded-2xl border border-[#EEEEEE] bg-white p-6 sm:p-7 hover:border-neutral-300 transition-all"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <span
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${style.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="text-right">
                    <p className="text-xs text-[#737373]">Unit price</p>
                    <p className="text-base font-semibold text-[#171717] tabular-nums">
                      {formatUsd(product.price_usd)}
                    </p>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-lg font-semibold text-[#171717]">
                    {product.name}
                  </h2>
                  <p className="text-sm text-[#737373] leading-relaxed">
                    {product.description || product.short_description}
                  </p>
                </div>
                <p className="text-xs text-[#737373]">
                  Quantity options: {product.quantity_options.join(", ")}
                </p>
              </div>

              <div className="pt-6 mt-6 border-t border-[#EEEEEE]">
                <Link
                  href={`/products/${product.slug}`}
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#171717] px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 transition-colors"
                >
                  Start Order
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
