import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";

export function Footer() {
  return (
    <footer className="border-t border-[#EEEEEE] bg-white mt-auto">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-4">
          <div className="space-y-3">
            <BrandLogo size="sm" />
            <p className="text-sm text-[#737373] leading-relaxed max-w-xs">
              Simple, reliable check ordering and tracked delivery to the USA,
              Canada, and the United Kingdom.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#171717]">
              Products
            </h3>
            <ul className="space-y-2 text-sm text-[#737373]">
              <li>
                <Link
                  href="/products/personal-single"
                  className="hover:text-[#171717] transition-colors"
                >
                  Personal Single Checks
                </Link>
              </li>
              <li>
                <Link
                  href="/products/business-checks"
                  className="hover:text-[#171717] transition-colors"
                >
                  Business Checks
                </Link>
              </li>
              <li>
                <Link
                  href="/products/cashiers-checks"
                  className="hover:text-[#171717] transition-colors"
                >
                  Cashier&apos;s Checks
                </Link>
              </li>
              <li>
                <Link
                  href="/products/bill-pay-checks"
                  className="hover:text-[#171717] transition-colors"
                >
                  Bill Pay Checks
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#171717]">
              Orders & Account
            </h3>
            <ul className="space-y-2 text-sm text-[#737373]">
              <li>
                <Link
                  href="/track"
                  className="hover:text-[#171717] transition-colors"
                >
                  Track Order
                </Link>
              </li>
              <li>
                <Link
                  href="/cart"
                  className="hover:text-[#171717] transition-colors"
                >
                  Shopping Cart
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard"
                  className="hover:text-[#171717] transition-colors"
                >
                  Customer Dashboard
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="hover:text-[#171717] transition-colors"
                >
                  Contact Support
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#171717]">
              Policies
            </h3>
            <ul className="space-y-2 text-sm text-[#737373]">
              <li>
                <Link
                  href="/policies/privacy"
                  className="hover:text-[#171717] transition-colors"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/policies/terms"
                  className="hover:text-[#171717] transition-colors"
                >
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link
                  href="/policies/refund"
                  className="hover:text-[#171717] transition-colors"
                >
                  Refund & Cancellation
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#EEEEEE] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#737373]">
          <p>&copy; {new Date().getFullYear()} Checkly. All rights reserved.</p>
          <p>Serving deliveries to USA, Canada &amp; United Kingdom · Payments settled in NGN via Flutterwave.</p>
        </div>
      </div>
    </footer>
  );
}
