import Link from "next/link";
import {
  ArrowRight,
  Building2,
  FileText,
  Globe2,
  Landmark,
  Receipt,
  CheckCircle2,
} from "lucide-react";
import { getProducts } from "@/lib/data/store";
import { formatUsd } from "@/lib/currency/converter";
import { FaqAccordion } from "@/components/home/FaqAccordion";
import type { ProductCategory } from "@/types/checkly";

const CATEGORY_ICON: Record<
  ProductCategory,
  { icon: React.ComponentType<{ className?: string }>; accent: string }
> = {
  personal_single: {
    icon: FileText,
    accent: "bg-[#DCEFE8] text-[#14533D]",
  },
  business_checks: {
    icon: Building2,
    accent: "bg-[#D9E7FA] text-[#1D437A]",
  },
  cashiers_checks: {
    icon: Landmark,
    accent: "bg-[#FBF5E6] text-[#7A5B1A]",
  },
  bill_pay_checks: {
    icon: Receipt,
    accent: "bg-[#E9DFF5] text-[#4C2D73]",
  },
};

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { products } = await getProducts({ includeInactive: false });

  return (
    <div className="bg-white">
      {/* Hero section */}
      <section className="border-b border-[#EEEEEE]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
          <div className="max-w-2xl space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#DCEFE8]/70 px-3 py-1 text-xs font-medium text-[#14533D]">
              <Globe2 className="h-3.5 w-3.5" />
              International delivery to USA, Canada &amp; UK
            </span>
            <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[#171717] leading-[1.15]">
              Check ordering made simple, transparent, and trackable.
            </h1>
            <p className="text-base sm:text-lg text-[#737373] leading-relaxed max-w-xl">
              Choose your check format, verify your details with an instant live
              preview, and arrange tracked delivery to the USA, Canada, or the
              United Kingdom.
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
              <Link
                href="#products"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#171717] px-6 py-3.5 text-sm font-medium text-white hover:bg-neutral-800 transition-colors"
              >
                Explore Products
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/track"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#EEEEEE] bg-white px-6 py-3.5 text-sm font-medium text-[#171717] hover:bg-neutral-50 transition-colors"
              >
                Track Order
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Product Selection */}
      <section id="products" className="py-16 sm:py-20 border-b border-[#EEEEEE]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#737373]">
                Our Services
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#171717]">
                Select a check product
              </h2>
            </div>
            <p className="text-sm text-[#737373] max-w-md">
              Each product includes its own guided information form and live
              informational preview.
            </p>
          </div>

          {products.length === 0 ? (
            <div className="rounded-2xl border border-[#EEEEEE] bg-white p-10 text-center space-y-2">
              <p className="text-sm font-medium text-[#171717]">
                Products are temporarily unavailable
              </p>
              <p className="text-sm text-[#737373]">
                Please check back shortly.
              </p>
            </div>
          ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {products.map((product) => {
              const style =
                CATEGORY_ICON[product.category] ?? CATEGORY_ICON.personal_single;
              const Icon = style.icon;
              return (
                <div
                  key={product.slug}
                  className="group flex flex-col justify-between rounded-2xl border border-[#EEEEEE] bg-white p-6 transition-all hover:border-neutral-300 hover:shadow-sm"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${style.accent}`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="text-xs font-medium text-[#737373] tabular-nums">
                        From {formatUsd(product.price_usd)}
                      </span>
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-base font-semibold text-[#171717]">
                        {product.name}
                      </h3>
                      <p className="text-sm text-[#737373] leading-relaxed">
                        {product.short_description}
                      </p>
                    </div>
                  </div>

                  <div className="pt-6 mt-6 border-t border-[#EEEEEE]">
                    <Link
                      href={`/products/${product.slug}`}
                      className="inline-flex w-full items-center justify-between rounded-xl border border-[#EEEEEE] bg-white px-4 py-2.5 text-sm font-medium text-[#171717] group-hover:bg-[#171717] group-hover:text-white group-hover:border-[#171717] transition-colors"
                    >
                      Select Product
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 sm:py-20 border-b border-[#EEEEEE]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="space-y-2 mb-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#737373]">
              How It Works
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#171717]">
              From details to doorstep in three steps
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                step: "01",
                badge: "bg-[#DCEFE8] text-[#14533D]",
                title: "Enter details & preview live",
                desc: "Select a check category, fill in the structured fields, and verify your layout immediately with the live informational preview.",
              },
              {
                step: "02",
                badge: "bg-[#D9E7FA] text-[#1D437A]",
                title: "Choose delivery & review NGN total",
                desc: "Enter a USA, Canada, or UK delivery address, pick your preferred delivery timeframe, and review the transparent USD-to-NGN total.",
              },
              {
                step: "03",
                badge: "bg-[#E9DFF5] text-[#4C2D73]",
                title: "Pay via Flutterwave & track progress",
                desc: "Complete payment securely, receive your Checkly order reference, and monitor every preparation and dispatch update from your dashboard.",
              },
            ].map((item) => (
              <div key={item.step} className="space-y-3">
                <span
                  className={`inline-flex items-center justify-center rounded-lg px-2.5 py-1 text-xs font-semibold tabular-nums ${item.badge}`}
                >
                  {item.step}
                </span>
                <h3 className="text-base font-semibold text-[#171717]">
                  {item.title}
                </h3>
                <p className="text-sm text-[#737373] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Supported Destinations */}
      <section className="py-16 sm:py-20 border-b border-[#EEEEEE]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#737373]">
                Destinations
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#171717]">
                Supported delivery countries
              </h2>
              <p className="text-sm text-[#737373] leading-relaxed pt-1">
                Address fields, postal validation, and delivery timeframes
                automatically adapt to your destination country at checkout.
              </p>
            </div>
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                {
                  code: "USA",
                  name: "United States",
                  detail: "All 50 states · ZIP code validation",
                },
                {
                  code: "CAN",
                  name: "Canada",
                  detail: "All provinces & territories · Postal code support",
                },
                {
                  code: "UK",
                  name: "United Kingdom",
                  detail: "England, Scotland, Wales & NI · Postcode support",
                },
              ].map((dest) => (
                <div
                  key={dest.code}
                  className="rounded-2xl border border-[#EEEEEE] bg-white p-5 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold tracking-wider text-[#171717] bg-neutral-100 px-2 py-0.5 rounded-md">
                      {dest.code}
                    </span>
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  </div>
                  <h3 className="text-sm font-semibold text-[#171717]">
                    {dest.name}
                  </h3>
                  <p className="text-xs text-[#737373] leading-relaxed">
                    {dest.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="space-y-2 mb-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#737373]">
              FAQ
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#171717]">
              Common questions
            </h2>
          </div>
          <FaqAccordion />
        </div>
      </section>
    </div>
  );
}
