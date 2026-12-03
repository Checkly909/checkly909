import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

const POLICIES: Record<
  string,
  { title: string; updated: string; sections: Array<{ heading: string; body: string }> }
> = {
  privacy: {
    title: "Privacy Policy",
    updated: "Effective 2026",
    sections: [
      {
        heading: "Information We Collect",
        body: "Checkly collects only the account, product order, and delivery information you submit to prepare and deliver your check order and provide order status updates.",
      },
      {
        heading: "Data Isolation & Protection",
        body: "Account and order records are stored in PostgreSQL with Row Level Security so customers can access only their own orders, delivery addresses, and payment records.",
      },
      {
        heading: "Payment Processing",
        body: "Payments in NGN are processed securely via Flutterwave. Checkly does not store card numbers or sensitive banking credentials on its servers.",
      },
    ],
  },
  terms: {
    title: "Terms of Service",
    updated: "Effective 2026",
    sections: [
      {
        heading: "Informational Previews",
        body: "Live visual previews shown during ordering are informational representations of your submitted data and are not printable or negotiable financial instruments.",
      },
      {
        heading: "Pricing & Currency Conversion",
        body: "Products and delivery services are listed in USD and converted to Nigerian Naira (NGN) at checkout using Checkly's active exchange rate. Each order records the rate applied at checkout.",
      },
      {
        heading: "Order Fulfilment & Delivery",
        body: "Checkly delivers to verified addresses in the United States, Canada, and the United Kingdom. Estimated timeframes apply once payment is verified and order preparation completes.",
      },
    ],
  },
  refund: {
    title: "Refund & Cancellation Policy",
    updated: "Effective 2026",
    sections: [
      {
        heading: "Before Processing",
        body: "Orders that have not entered active preparation may be cancelled or amended by contacting Checkly support with your order reference.",
      },
      {
        heading: "Refund Processing",
        body: "Approved refunds are issued back via the original Flutterwave NGN payment channel and recorded in your Checkly order timeline.",
      },
    ],
  },
};

export default async function PolicyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const policy = POLICIES[slug];
  if (!policy) notFound();

  return (
    <div className="mx-auto max-w-3xl w-full px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-[#737373] hover:text-[#171717]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </Link>

      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#737373]">
          Checkly Policy · {policy.updated}
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#171717]">
          {policy.title}
        </h1>
      </div>

      <div className="space-y-6 border-t border-[#EEEEEE] pt-6">
        {policy.sections.map((section) => (
          <section key={section.heading} className="space-y-2">
            <h2 className="text-base font-semibold text-[#171717]">
              {section.heading}
            </h2>
            <p className="text-sm text-[#737373] leading-relaxed">
              {section.body}
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}
