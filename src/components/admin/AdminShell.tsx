"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  CreditCard,
  LayoutDashboard,
  Package,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Truck,
} from "lucide-react";
import type { UserProfile } from "@/types/checkly";

const ADMIN_NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/orders", label: "Orders", icon: Package },
  { href: "/admin/products", label: "Products", icon: SlidersHorizontal },
  { href: "/admin/delivery", label: "Delivery", icon: Truck },
  { href: "/admin/exchange-rate", label: "Exchange Rate", icon: ArrowLeftRight },
  { href: "/admin/payments", label: "Payments", icon: CreditCard },
  { href: "/admin/settings", label: "Integrations", icon: Settings },
];

export function AdminShell({
  user,
  children,
}: {
  user: UserProfile;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="mx-auto max-w-6xl w-full px-4 sm:px-6 py-8 sm:py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="lg:col-span-3 space-y-4">
          <div className="rounded-2xl border border-[#EEEEEE] bg-white p-4 space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E9DFF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#4C2D73]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin Portal
            </div>
            <p className="text-sm font-semibold text-[#171717] truncate pt-1">
              {user.full_name || "Administrator"}
            </p>
            <p className="text-xs text-[#737373] truncate">{user.email}</p>
          </div>

          <nav
            aria-label="Admin dashboard"
            className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0"
          >
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              const active = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm transition-colors ${
                    active
                      ? "bg-[#171717] text-white font-medium"
                      : "text-[#737373] hover:bg-neutral-50 hover:text-[#171717]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>

        <section className="lg:col-span-9 min-w-0">{children}</section>
      </div>
    </div>
  );
}
