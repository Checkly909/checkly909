"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  LayoutDashboard,
  LogOut,
  Package,
  PackageSearch,
  Settings,
  User,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { UserProfile } from "@/types/checkly";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/orders", label: "My Orders", icon: Package },
  { href: "/dashboard/track", label: "Track Order", icon: PackageSearch },
  { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
  { href: "/dashboard/profile", label: "My Profile", icon: User },
  { href: "/dashboard/settings", label: "Account Settings", icon: Settings },
];

export function CustomerShell({
  user,
  unreadCount,
  children,
}: {
  user: UserProfile;
  unreadCount: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/");
    router.refresh();
  };

  return (
    <div className="mx-auto max-w-6xl w-full px-4 sm:px-6 py-8 sm:py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar / mobile horizontal tabs */}
        <aside className="lg:col-span-3 space-y-4">
          <div className="rounded-2xl border border-[#EEEEEE] bg-white p-4">
            <p className="text-xs text-[#737373]">Signed in as</p>
            <p className="text-sm font-semibold text-[#171717] truncate mt-0.5">
              {user.full_name || user.email}
            </p>
            <p className="text-xs text-[#737373] truncate">{user.email}</p>
          </div>

          <nav
            aria-label="Customer dashboard"
            className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center justify-between gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm transition-colors ${
                    active
                      ? "bg-[#171717] text-white font-medium"
                      : "text-[#737373] hover:bg-neutral-50 hover:text-[#171717]"
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </span>
                  {item.href === "/dashboard/notifications" &&
                    unreadCount > 0 && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                          active
                            ? "bg-white text-[#171717]"
                            : "bg-[#DCEFE8] text-[#14533D]"
                        }`}
                      >
                        {unreadCount}
                      </span>
                    )}
                </Link>
              );
            })}

            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm text-[#737373] hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              Sign Out
            </button>
          </nav>
        </aside>

        <section className="lg:col-span-9 min-w-0">{children}</section>
      </div>
    </div>
  );
}
