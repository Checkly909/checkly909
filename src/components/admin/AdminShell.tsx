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
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/orders", label: "Orders", icon: Package },
  { href: "/admin/products", label: "Products", icon: SlidersHorizontal },
  { href: "/admin/delivery", label: "Delivery", icon: Truck },
  { href: "/admin/exchange-rate", label: "Exchange Rate", icon: ArrowLeftRight },
  { href: "/admin/payments", label: "Payments", icon: CreditCard },
  { href: "/admin/settings", label: "Integrations", icon: Settings },
];

/** Admin workspace: identity and section navigation on the left, the section on the right. */
export function AdminShell({
  user,
  children,
}: {
  user: UserProfile;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const displayName = user.full_name || "Administrator";
  const initial = displayName.trim()[0]?.toUpperCase() ?? "A";

  return (
    <div className="container-page py-8 sm:py-10">
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
        <aside className="lg:sticky lg:top-24 lg:col-span-3">
          <div className="panel space-y-4 p-4">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="display grid h-11 w-11 shrink-0 place-items-center rounded-[46%_54%_52%_48%/55%_46%_54%_45%] bg-lavender text-2xl leading-none text-lavender-ink"
              >
                {initial}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">{displayName}</p>
                <p className="truncate text-xs text-ink-soft">{user.email}</p>
              </div>
            </div>
            <span className="pill bg-lavender text-lavender-ink">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Admin portal
            </span>
          </div>

          <nav
            aria-label="Admin dashboard"
            className="no-scrollbar -mx-5 mt-3 flex gap-1.5 overflow-x-auto px-5 pb-1 lg:mx-0 lg:flex-col lg:px-0 lg:pb-0"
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
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-full px-4 py-2.5 text-sm transition-colors",
                    active
                      ? "bg-ink font-medium text-white"
                      : "text-ink-soft hover:bg-canvas hover:text-ink"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>

        <section className="min-w-0 lg:col-span-9">{children}</section>
      </div>
    </div>
  );
}
