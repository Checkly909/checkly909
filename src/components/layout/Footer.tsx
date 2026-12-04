import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Wave } from "@/components/illustrations/shapes";
import { ButtonLink } from "@/components/ui/Button";

const COLUMNS = [
  {
    title: "Checks",
    links: [
      { href: "/products/personal-single", label: "Personal Single Checks" },
      { href: "/products/business-checks", label: "Business Checks" },
      { href: "/products/cashiers-checks", label: "Cashier's Checks" },
      { href: "/products/bill-pay-checks", label: "Bill Pay Checks" },
    ],
  },
  {
    title: "Orders & Account",
    links: [
      { href: "/track", label: "Track Order" },
      { href: "/cart", label: "Shopping Cart" },
      { href: "/dashboard", label: "Customer Dashboard" },
      { href: "/contact", label: "Contact Support" },
    ],
  },
  {
    title: "Policies",
    links: [
      { href: "/policies/privacy", label: "Privacy Policy" },
      { href: "/policies/terms", label: "Terms of Service" },
      { href: "/policies/refund", label: "Refund & Cancellation" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-auto text-white">
      <Wave className="text-ink" />
      <div className="grain bg-ink">
        <div className="container-page py-12 sm:py-16">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <BrandLogo size="sm" inverse />
              <p className="max-w-sm text-sm leading-relaxed text-white/65">
                Order personal and business checks online, with tracked delivery to the
                USA, Canada and the United Kingdom.
              </p>
              <div className="pt-2">
                <ButtonLink href="/products" variant="accent" className="btn-arrow">
                  Customize Your Check
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </ButtonLink>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:col-span-7">
              {COLUMNS.map((column) => (
                <div key={column.title} className="space-y-3.5">
                  <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-white">
                    {column.title}
                  </h3>
                  <ul className="space-y-2.5 text-sm">
                    {column.links.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          className="text-white/65 transition-colors hover:text-white"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} Checkly. All rights reserved.</p>
            <p className="inline-flex items-start gap-1.5 sm:items-center">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Serving deliveries to USA, Canada &amp; United Kingdom · Payments settled in
                NGN via Flutterwave.
              </span>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
