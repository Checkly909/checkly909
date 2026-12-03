"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  X,
  ShoppingBag,
  User,
  ShieldCheck,
  PackageSearch,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useCart } from "@/components/providers/CartProvider";
import type { UserProfile } from "@/types/checkly";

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

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/products", label: "Products" },
    { href: "/track", label: "Track Order" },
  ];

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur border-b border-[#EEEEEE]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="shrink-0 focus:outline-none"
          aria-label="Checkly Home"
        >
          <BrandLogo />
        </Link>

        {/* Desktop navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7"
        >
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`text-sm transition-colors ${
                isActive(link.href)
                  ? "font-medium text-[#171717]"
                  : "text-[#737373] hover:text-[#171717]"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Right action cluster */}
        <div className="flex items-center gap-2 sm:gap-3">
          {isAdmin && (
            <Link
              href="/admin"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#EEEEEE] px-3 py-1.5 text-xs font-medium text-[#171717] hover:bg-neutral-50 transition-colors"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin
            </Link>
          )}

          {activeUser ? (
            <Link
              href="/dashboard"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#EEEEEE] px-3 py-1.5 text-sm font-medium text-[#171717] hover:bg-neutral-50 transition-colors"
            >
              <User className="h-4 w-4 text-[#737373]" />
              Dashboard
            </Link>
          ) : (
            <Link
              href="/auth/login"
              className="hidden sm:inline-flex items-center rounded-lg px-3 py-1.5 text-sm font-medium text-[#171717] hover:bg-neutral-50 transition-colors"
            >
              Sign In
            </Link>
          )}

          <Link
            href="/cart"
            aria-label={`Shopping cart with ${hydrated ? itemCount : 0} ${
              itemCount === 1 ? "item" : "items"
            }`}
            className="relative inline-flex items-center justify-center h-10 w-10 rounded-lg border border-[#EEEEEE] text-[#171717] hover:bg-neutral-50 transition-colors"
          >
            <ShoppingBag className="h-4 w-4" />
            {hydrated && itemCount > 0 && (
              <span
                data-testid="cart-badge"
                className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#171717] text-white text-[11px] font-medium flex items-center justify-center tabular-nums"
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
            className="md:hidden inline-flex items-center justify-center h-10 w-10 rounded-lg border border-[#EEEEEE] text-[#171717] hover:bg-neutral-50 transition-colors"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile collapsible navigation menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#EEEEEE] bg-white px-4 py-4 space-y-1">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between rounded-lg px-3 py-3 text-sm ${
                isActive(link.href)
                  ? "bg-neutral-50 font-medium text-[#171717]"
                  : "text-[#737373] hover:bg-neutral-50 hover:text-[#171717]"
              }`}
            >
              {link.label}
              {link.href === "/track" && (
                <PackageSearch className="h-4 w-4 text-[#737373]" />
              )}
            </Link>
          ))}
          <div className="pt-2 mt-2 border-t border-[#EEEEEE] space-y-1">
            {activeUser ? (
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-3 text-sm font-medium text-[#171717] hover:bg-neutral-50"
              >
                <User className="h-4 w-4 text-[#737373]" />
                Customer Dashboard
              </Link>
            ) : (
              <Link
                href="/auth/login"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center rounded-lg bg-[#171717] px-4 py-3 text-sm font-medium text-white"
              >
                Sign In
              </Link>
            )}
            {isAdmin && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-3 text-sm font-medium text-[#171717] hover:bg-neutral-50"
              >
                <ShieldCheck className="h-4 w-4 text-[#737373]" />
                Admin Dashboard
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
