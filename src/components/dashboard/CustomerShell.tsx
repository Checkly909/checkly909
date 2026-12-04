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
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/orders", label: "My Orders", icon: Package },
  { href: "/dashboard/track", label: "Track Order", icon: PackageSearch },
  { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
  { href: "/dashboard/profile", label: "My Profile", icon: User },
  { href: "/dashboard/settings", label: "Account Settings", icon: Settings },
];

/** Customer account area: identity and section navigation on the left, the section on the right. */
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
  const displayName = user.full_name || user.email;
  const initial = displayName.trim()[0]?.toUpperCase() ?? "C";

  const handleLogout = async () => {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/");
    router.refresh();
  };

  return (
    <div className="container-page py-8 sm:py-10">
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
        <aside className="lg:sticky lg:top-24 lg:col-span-3">
          <div className="panel flex items-center gap-3 p-4">
            <span
              aria-hidden="true"
              className="display grid h-11 w-11 shrink-0 place-items-center rounded-[54%_46%_44%_56%/47%_56%_44%_53%] bg-mint text-2xl leading-none text-mint-ink"
            >
              {initial}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">{displayName}</p>
              <p className="truncate text-xs text-ink-soft">
                {user.full_name ? user.email : "Signed in"}
              </p>
            </div>
          </div>

          <nav
            aria-label="Customer dashboard"
            className="no-scrollbar -mx-5 mt-3 flex gap-1.5 overflow-x-auto px-5 pb-1 lg:mx-0 lg:flex-col lg:px-0 lg:pb-0"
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
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex shrink-0 items-center justify-between gap-2.5 whitespace-nowrap rounded-full px-4 py-2.5 text-sm transition-colors",
                    active
                      ? "bg-ink font-medium text-white"
                      : "text-ink-soft hover:bg-canvas hover:text-ink"
                  )}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {item.label}
                  </span>
                  {item.href === "/dashboard/notifications" && unreadCount > 0 && (
                    <span
                      className={cn(
                        "tabular rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                        active ? "bg-white text-ink" : "bg-mint text-mint-ink"
                      )}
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
              className="flex shrink-0 cursor-pointer items-center gap-2.5 whitespace-nowrap rounded-full px-4 py-2.5 text-sm text-ink-soft transition-colors hover:bg-red-50 hover:text-red-700"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              Sign Out
            </button>
          </nav>
        </aside>

        <section className="min-w-0 lg:col-span-9">{children}</section>
      </div>
    </div>
  );
}
