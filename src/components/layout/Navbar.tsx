"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, ShieldCheck, ShoppingBag, User, X } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useCart } from "@/components/providers/CartProvider";
import type { UserProfile } from "@/types/checkly";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Order Checks" },
  { href: "/track", label: "Track Order" },
];

/** Floating pill navigation: it stays clear of the page instead of sitting on a full-width bar. */
export function Navbar({
  initialUser,
  isAdmin,
}: {
  initialUser: UserProfile | null;
  isAdmin: boolean;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { itemCount, hydrated, user } = useCart();
  const activeUser = user ?? initialUser;

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const cartLabel = `Shopping cart with ${hydrated ? itemCount : 0} ${
    itemCount === 1 ? "item" : "items"
  }`;

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4">
      <div className="mx-auto flex h-14 max-w-[76rem] items-center justify-between gap-2 rounded-full border border-line bg-white/90 py-2 pl-3 pr-2 shadow-panel backdrop-blur-md sm:h-16 sm:gap-3 sm:pl-4 sm:pr-2.5">
        <Link href="/" className="shrink-0 rounded-full" aria-label="Checkly Home">
          <BrandLogo size="sm" />
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 rounded-full border border-line bg-canvas/80 p-1 md:flex"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={cn(
                "rounded-full px-4 py-2 text-sm transition-colors",
                isActive(link.href)
                  ? "bg-white font-medium text-ink shadow-sm ring-1 ring-line"
                  : "text-ink-soft hover:text-ink"
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {isAdmin && (
            <Link
              href="/admin"
              className="hidden items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-ink-soft transition-colors hover:bg-canvas hover:text-ink sm:inline-flex"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Admin
            </Link>
          )}

          {activeUser ? (
            <Link
              href="/dashboard"
              className="hidden items-center gap-1.5 rounded-full border border-line px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:bg-canvas sm:inline-flex"
            >
              <User className="h-4 w-4 text-ink-soft" aria-hidden="true" />
              <span className="max-w-[9rem] truncate">{activeUser.full_name || activeUser.email}</span>
            </Link>
          ) : (
            <Link
              href="/auth/login"
              className="hidden rounded-full px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:bg-canvas sm:inline-flex"
            >
              Sign In
            </Link>
          )}

          <Link
            href="/cart"
            aria-label={cartLabel}
            data-testid="cart-link"
            className="relative grid h-11 w-11 place-items-center rounded-full bg-ink text-white transition hover:bg-ink-strong"
          >
            <ShoppingBag className="h-[18px] w-[18px]" aria-hidden="true" />
            {hydrated && itemCount > 0 && (
              <span
                data-testid="cart-badge"
                className="tabular absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-gold px-1 text-[11px] font-semibold text-gold-ink ring-2 ring-white"
              >
                {itemCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            className="grid h-11 w-11 place-items-center rounded-full border border-line text-ink transition-colors hover:bg-canvas md:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div id="mobile-menu" data-testid="mobile-menu" className="panel mt-2 p-3 md:hidden">
          <nav aria-label="Mobile navigation" className="space-y-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                aria-current={isActive(link.href) ? "page" : undefined}
                className={cn(
                  "flex items-center justify-between rounded-2xl px-4 py-3.5 text-base font-medium transition-colors",
                  isActive(link.href) ? "bg-canvas text-ink" : "text-ink-soft hover:bg-canvas hover:text-ink"
                )}
              >
                {link.label}
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ))}
          </nav>
          <div className="mt-2 grid gap-2 border-t border-line pt-3">
            {activeUser ? (
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="btn btn-primary w-full"
              >
                <User className="h-4 w-4" aria-hidden="true" />
                Customer Dashboard
              </Link>
            ) : (
              <Link
                href="/auth/login"
                onClick={() => setMobileOpen(false)}
                className="btn btn-primary w-full"
              >
                Sign In
              </Link>
            )}
            {isAdmin && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="btn btn-secondary w-full"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Admin Dashboard
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
