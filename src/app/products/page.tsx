import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getProducts } from "@/lib/data/store";
import { formatUsd } from "@/lib/currency/converter";
import { PageHeader, SectionHeading } from "@/components/ui/Section";
import { Reveal } from "@/components/ui/Reveal";
import { CategoryCard } from "@/components/products/CategoryCard";
import { FaqAccordion } from "@/components/home/FaqAccordion";
import { ButtonLink } from "@/components/ui/Button";

export const dynamic = "force-dynamic";

export default async function ProductsIndexPage() {
  const { products } = await getProducts({ includeInactive: false });

  return (
    <div>
      <div className="container-page pb-10 pt-10 sm:pt-14">
        <PageHeader
          eyebrow="Customize Your Check"
          title={
            <>
              Which check
              <br className="hidden sm:block" /> do you need today?
            </>
          }
          description="Pick the check type that matches your payment. Each one opens a short form with its own live preview, so what you see is what gets printed."
          actions={
            <ButtonLink href="/cart" variant="secondary">
              View cart
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </ButtonLink>
          }
        />
      </div>

      {products.length === 0 ? (
        <div className="container-page pb-20">
          <div className="panel p-10 text-center">
            <p className="text-sm font-medium text-ink">Checks are temporarily unavailable</p>
            <p className="mt-1 text-sm text-ink-soft">Please check back shortly.</p>
          </div>
        </div>
      ) : (
        <div className="container-page pb-16 sm:pb-20">
          <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-6 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0">
            {products.map((product, index) => (
              <Reveal
                key={product.slug}
                delay={index * 70}
                className="w-[82%] shrink-0 snap-center sm:w-auto"
              >
                <div className="h-full">
                  <CategoryCard product={product} index={index} className="h-full" />
                  <p className="mt-3 px-1 text-sm text-ink-soft">
                    From <span className="tabular font-medium text-ink">{formatUsd(product.price_usd)}</span> per
                    check · {product.description || product.short_description}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      )}

      <section className="bg-canvas py-16 sm:py-20">
        <div className="container-page grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <SectionHeading
              eyebrow="Not sure which one?"
              title="A quick guide to check types"
              lede="Every order is previewed live before you pay, and delivered with tracking."
            />
          </div>
          <dl className="space-y-4 lg:col-span-7">
            {[
              ["Personal checks", "Everyday payments from your own account: rent, bills and personal payments."],
              ["Business checks", "Company payments with an accounts-payable voucher record attached."],
              ["Cashier's checks", "Bank-issued and paid in advance, for deposits and payments that need guaranteed funds."],
              ["Bill pay checks", "Checks made out to a biller, with a remittance stub that carries your account reference."],
            ].map(([term, detail]) => (
              <div key={term} className="panel flex flex-col gap-1 p-5 sm:flex-row sm:items-baseline sm:gap-6">
                <dt className="display shrink-0 text-xl text-ink sm:w-44">{term}</dt>
                <dd className="text-sm leading-relaxed text-ink-soft">{detail}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="container-page py-16 sm:py-20">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="space-y-5 lg:col-span-5">
            <SectionHeading eyebrow="FAQ" title="Questions, answered" />
            <Link href="/contact" className="link-underline inline-flex items-center gap-2 text-sm font-semibold text-ink">
              Contact support
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="lg:col-span-7">
            <FaqAccordion />
          </div>
        </div>
      </section>
    </div>
  );
}
