import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { getProducts } from "@/lib/data/store";
import { ButtonLink } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/Section";
import { Reveal } from "@/components/ui/Reveal";
import { CategoryCard } from "@/components/products/CategoryCard";
import { CheckDocument } from "@/components/preview/CheckLivePreview";
import { HeroCheckScene } from "@/components/home/HeroCheckScene";
import { FaqAccordion } from "@/components/home/FaqAccordion";
import {
  Blob,
  EnvelopeIllustration,
  FxIllustration,
  ShieldIllustration,
  SpotIcon,
  Wave,
  type SpotIconKind,
  type Tone,
} from "@/components/illustrations/shapes";
import { CHECK_SAMPLE_DATA } from "@/lib/catalog/checkLayouts";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const PROMISES = [
  "Live preview before you order",
  "Tracked international delivery",
  "Secure payment via Flutterwave",
];

const STEPS: { icon: SpotIconKind; tone: Tone; title: string; desc: string }[] = [
  {
    icon: "pick",
    tone: "mint",
    title: "Pick your check",
    desc: "Start with Personal, Business, Cashier's or Bill Pay checks. Each type has its own short form.",
  },
  {
    icon: "details",
    tone: "sky",
    title: "Tell us what to print",
    desc: "Enter the details for your check. Your preview updates with every keystroke.",
  },
  {
    icon: "preview",
    tone: "gold",
    title: "Choose quantity & delivery",
    desc: "Decide how many checks you need and pick a delivery option for your address in the US, Canada or UK.",
  },
  {
    icon: "deliver",
    tone: "lavender",
    title: "Pay and follow it home",
    desc: "See the total in USD and Naira, pay securely, then track your order until it arrives.",
  },
];

const DESTINATIONS = [
  { code: "USA", name: "United States", detail: "All 50 states · ZIP code validation" },
  { code: "CAN", name: "Canada", detail: "All provinces & territories · Postal code support" },
  { code: "UK", name: "United Kingdom", detail: "England, Scotland, Wales & NI · Postcode support" },
];

export default async function HomePage() {
  const { products } = await getProducts({ includeInactive: false });

  return (
    <div className="clip-x">
      {/* ---------------------------------------------------------------- Hero */}
      <section className="relative">
        <Blob tone="mint" shape={2} className="-left-48 -top-24 h-[36rem] w-[36rem] opacity-70 blur-3xl" />
        <Blob tone="lavender" shape={0} className="-right-40 top-32 h-[30rem] w-[30rem] opacity-60 blur-3xl" />

        <div className="container-page relative grid gap-10 pb-14 pt-10 sm:pt-16 lg:grid-cols-12 lg:items-center lg:gap-6 lg:pb-20">
          <div className="space-y-6 lg:col-span-6">
            <p className="eyebrow">International check ordering</p>
            <h1 className="display text-balance text-[2.9rem] leading-[1.02] text-ink sm:text-6xl lg:text-[4.4rem]">
              Order checks online, <em className="text-mint-ink">from anywhere</em>.
            </h1>
            <p className="max-w-lg text-pretty text-lg leading-relaxed text-ink-soft">
              Customize a personal, business, cashier&rsquo;s or bill pay check, check every
              detail on a live preview, then pay in Naira. We print and deliver to the United
              States, Canada and the United Kingdom, tracked all the way.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/products" size="lg" className="btn-arrow">
                Customize Your Check
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </ButtonLink>
              <ButtonLink href="/track" variant="secondary" size="lg">
                Track an order
              </ButtonLink>
            </div>
            <ul className="flex flex-wrap gap-x-6 gap-y-2.5 pt-1 text-sm text-ink-soft">
              {PROMISES.map((promise) => (
                <li key={promise} className="inline-flex items-center gap-2">
                  <span
                    className="grid h-5 w-5 place-items-center rounded-full bg-mint text-mint-ink"
                    aria-hidden="true"
                  >
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                  {promise}
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6">
            <HeroCheckScene />
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------- Check types */}
      <section id="products" className="relative pb-6 pt-4 sm:pb-12 sm:pt-8">
        <div className="container-page flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            eyebrow="Check types"
            title={
              <>
                Pick the check
                <br className="hidden sm:block" /> that fits the task
              </>
            }
            lede="Each check type has its own short form and its own live preview, so what you see is what gets printed."
          />
          <ButtonLink href="/products" variant="ghost" className="btn-arrow shrink-0 self-start sm:self-auto">
            All checks
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </ButtonLink>
        </div>

        {products.length === 0 ? (
          <div className="container-page mt-10">
            <div className="panel p-10 text-center">
              <p className="text-sm font-medium text-ink">Checks are temporarily unavailable</p>
              <p className="mt-1 text-sm text-ink-soft">Please check back shortly.</p>
            </div>
          </div>
        ) : (
          <div className="no-scrollbar -mx-5 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-6 pt-2 sm:mx-0 sm:mt-10 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
            {products.map((product, index) => (
              <Reveal
                key={product.slug}
                delay={index * 70}
                className="w-[82%] shrink-0 snap-center sm:w-auto"
              >
                <CategoryCard product={product} index={index} className="h-full" />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* ---------------------------------------------------------- How it works */}
      <Wave />
      <section className="relative overflow-hidden bg-canvas pb-20 pt-6 sm:pb-24 sm:pt-10">
        <Blob tone="white" shape={1} className="-right-24 top-10 h-72 w-72 opacity-60 blur-3xl" />
        <div className="container-page relative">
          <SectionHeading
            align="center"
            eyebrow="How it works"
            title="From details to doorstep"
            lede="Four short steps, no paperwork and no guesswork."
          />

          <ol className="mt-14 grid gap-10 space-y-0 sm:mt-16 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
            {STEPS.map((step, index) => (
              <li
                key={step.title}
                className={cn(
                  "relative",
                  // Alternate the baseline so the row reads as a journey rather than a grid.
                  index % 2 === 1 && "lg:mt-14"
                )}
              >
                <Reveal delay={index * 80}>
                  <div className="flex items-start gap-4">
                    <SpotIcon kind={step.icon} tone={step.tone} shape={(index % 3) as 0 | 1 | 2} />
                    <span
                      className="display mt-1.5 text-[2.75rem] leading-none text-ink/20"
                      aria-hidden="true"
                    >
                      0{index + 1}
                    </span>
                  </div>
                  <h3 className="mt-5 text-xl font-semibold tracking-tight text-ink">{step.title}</h3>
                  <p className="mt-2 max-w-xs text-pretty text-sm leading-relaxed text-ink-soft">
                    {step.desc}
                  </p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
        <Wave className="absolute inset-x-0 bottom-0 text-white" />
      </section>

      {/* --------------------------------------------------------------- Features */}
      <section className="container-page pt-16 sm:pt-20">
        <SectionHeading
          eyebrow="Why Checkly"
          title={
            <>
              Thoughtful
              <br className="hidden sm:block" /> at every step
            </>
          }
          lede="The small details make ordering checks from abroad feel close to home."
        />

        <div className="mt-12 grid gap-5 lg:mt-14 lg:grid-cols-12">
          <Reveal className="lg:col-span-7">
            <article className="panel panel-sheet h-full overflow-hidden p-6 sm:p-8">
              <div className="grid h-full gap-6 sm:grid-cols-2 sm:gap-4">
                <div className="self-center">
                  <p className="eyebrow">Live preview</p>
                  <h3 className="display mt-3 text-3xl text-ink">See it before you print it</h3>
                  <p className="mt-3 text-sm leading-relaxed text-ink-soft sm:text-[15px]">
                    Type your details and watch a realistic check update as you go: name, payee,
                    amount in figures and words, date and memo, exactly where they will be printed.
                  </p>
                </div>
                <div className="preview-mat -mr-10 flex items-center p-4 sm:-mr-12 sm:p-5">
                  <div className="check-scaler w-full min-w-[17rem] rotate-[2deg] [--check-shadow:var(--shadow-paper)]">
                    <CheckDocument
                      layout="personal-single"
                      formData={CHECK_SAMPLE_DATA["personal-single"]}
                      decorative
                    />
                  </div>
                </div>
              </div>
            </article>
          </Reveal>

          <Reveal delay={80} className="lg:col-span-5">
            <article className="panel h-full overflow-hidden bg-canvas">
              <FxIllustration className="mx-auto h-52 w-full max-w-sm px-4 pt-6" />
              <div className="p-6 pt-4 sm:p-8 sm:pt-4">
                <p className="eyebrow">Pricing</p>
                <h3 className="display mt-3 text-3xl text-ink">Priced in USD, paid in Naira</h3>
                <p className="mt-3 text-sm leading-relaxed text-ink-soft sm:text-[15px]">
                  Every price is shown in US dollars and converted to Naira at the current rate.
                  You see both figures before you pay.
                </p>
              </div>
            </article>
          </Reveal>

          <Reveal className="lg:col-span-5">
            <article className="panel h-full overflow-hidden bg-sky/40">
              <EnvelopeIllustration className="mx-auto h-52 w-full max-w-sm px-4 pt-6" />
              <div className="p-6 pt-4 sm:p-8 sm:pt-4">
                <p className="eyebrow">Delivery</p>
                <h3 className="display mt-3 text-3xl text-ink">Delivered, then tracked</h3>
                <p className="mt-3 text-sm leading-relaxed text-ink-soft sm:text-[15px]">
                  Choose the delivery option that suits you and follow your order from printing to
                  your doorstep in the US, Canada or the UK.
                </p>
              </div>
            </article>
          </Reveal>

          <Reveal delay={80} className="lg:col-span-7">
            <article className="panel h-full overflow-hidden bg-mint/40 p-6 sm:p-8">
              <div className="grid h-full items-center gap-6 sm:grid-cols-2">
                <ShieldIllustration className="mx-auto h-56 w-full max-w-xs" />
                <div className="self-center">
                  <p className="eyebrow">Payments</p>
                  <h3 className="display mt-3 text-3xl text-ink">Confirmed, never assumed</h3>
                  <p className="mt-3 text-sm leading-relaxed text-ink-soft sm:text-[15px]">
                    Payments are handled by Flutterwave and verified by our servers before an
                    order is marked as paid. Your card details never touch Checkly.
                  </p>
                </div>
              </div>
            </article>
          </Reveal>
        </div>
      </section>

      {/* ----------------------------------------------------------- Destinations */}
      <section className="container-page py-16 sm:py-24">
        <div className="panel relative overflow-hidden bg-canvas p-6 sm:p-10 lg:p-14">
          <Blob tone="gold" shape={2} className="-right-16 -top-20 h-72 w-72 opacity-70 blur-3xl" />
          <div className="relative grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-8">
            <div className="lg:col-span-5">
              <SectionHeading
                eyebrow="Where we deliver"
                title="Three countries, one checkout"
                lede="Address fields, postal validation and delivery options adapt to your destination automatically."
              />
            </div>
            <ul className="grid gap-4 sm:grid-cols-3 lg:col-span-7">
              {DESTINATIONS.map((destination) => (
                <li
                  key={destination.code}
                  className="rounded-[2rem_0.75rem_2rem_0.75rem] border-[1.5px] border-dashed border-ink/25 bg-white p-5 transition-transform duration-300 hover:-translate-y-1"
                >
                  <span className="check-mono text-xs font-semibold tracking-[0.22em] text-ink-soft">
                    {destination.code}
                  </span>
                  <p className="display mt-2 text-2xl text-ink">{destination.name}</p>
                  <p className="mt-2 text-xs leading-relaxed text-ink-soft">{destination.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------- FAQ */}
      <section className="container-page pb-20 sm:pb-28">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="space-y-5 lg:col-span-5">
            <SectionHeading
              eyebrow="FAQ"
              title="Questions, answered"
              lede="Everything about delivery, pricing and what arrives in the box."
            />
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
