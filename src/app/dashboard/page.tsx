import Link from "next/link";
import { ArrowRight, Bell, Package, Plus } from "lucide-react";
import { getAuthContext } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/ui/StatusBadge";
import { LoadErrorState } from "@/components/ui/LoadErrorState";
import { formatNgn, formatUsd } from "@/lib/currency/converter";
import { formatDateShort } from "@/lib/utils";
import type { OrderStatus, PaymentStatus } from "@/types/checkly";

export const dynamic = "force-dynamic";

export default async function DashboardOverviewPage() {
  const auth = await getAuthContext();
  const supabase = await createSupabaseServerClient();

  if (!auth.user || !supabase) return null;

  const [{ data: orders, error: ordersError }, { data: notifications }] =
    await Promise.all([
      supabase
        .from("orders")
        .select(
          "id, order_number, total_usd, total_ngn, payment_status, status, created_at, order_items(product_name, quantity)"
        )
        .eq("user_id", auth.user.id)
        .order("created_at", { ascending: false })
        .limit(5),
      supabase
        .from("notifications")
        .select("id, title, message, is_read, created_at")
        .eq("user_id", auth.user.id)
        .order("created_at", { ascending: false })
        .limit(3),
    ]);

  if (ordersError) {
    console.error("[Checkly] dashboard orders lookup failed:", ordersError.message);
  }

  const recentOrders = orders ?? [];
  const recentNotifs = notifications ?? [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-line">
        <div>
          <h1 className="display text-3xl leading-[1.05] text-ink sm:text-4xl">
            Welcome{auth.user.full_name ? `, ${auth.user.full_name}` : ""}
          </h1>
          <p className="text-sm text-ink-soft mt-1">
            View your recent Checkly orders and status updates.
          </p>
        </div>
        <Link
          href="/products"
          className="btn btn-primary"
        >
          <Plus className="h-4 w-4" />
          New Order
        </Link>
      </div>

      {/* Recent Orders */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-ink">
            Recent Orders
          </h2>
          <Link
            href="/dashboard/orders"
            className="text-xs font-medium text-ink-soft hover:text-ink"
          >
            View all
          </Link>
        </div>

        {ordersError ? (
          <LoadErrorState message="We couldn't load your recent orders." />
        ) : recentOrders.length === 0 ? (
          <div className="panel p-8 text-center space-y-3">
            <Package className="h-6 w-6 mx-auto text-ink-soft" />
            <p className="text-sm font-medium text-ink">No orders yet</p>
            <p className="mx-auto max-w-xs text-xs leading-relaxed text-ink-soft">
              Pick a check type, enter your details and preview it live before you order.
            </p>
            <Link
              href="/products"
              className="btn btn-primary"
            >
              Customize Your Check
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <div className="panel divide-y divide-line bg-white">
            {recentOrders.map((order) => {
              const items = Array.isArray(order.order_items)
                ? order.order_items
                : [];
              const summary = items
                .map(
                  (i: { product_name: string; quantity: number }) =>
                    `${i.product_name} (×${i.quantity})`
                )
                .join(", ");

              return (
                <Link
                  key={order.id}
                  href={`/dashboard/orders/${order.id}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-canvas/70 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold font-mono text-ink">
                        {order.order_number}
                      </span>
                      <span className="text-xs text-ink-soft">
                        {formatDateShort(order.created_at)}
                      </span>
                    </div>
                    <p className="text-xs text-ink-soft truncate">
                      {summary || "Check order"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 flex-wrap shrink-0">
                    <span className="text-xs font-semibold text-ink tabular-nums">
                      {formatUsd(Number(order.total_usd))} ·{" "}
                      {formatNgn(Number(order.total_ngn))}
                    </span>
                    <PaymentStatusBadge
                      status={order.payment_status as PaymentStatus}
                    />
                    <OrderStatusBadge status={order.status as OrderStatus} />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Latest Notifications */}
      {recentNotifs.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">
              Recent Updates
            </h2>
            <Link
              href="/dashboard/notifications"
              className="text-xs font-medium text-ink-soft hover:text-ink"
            >
              View all
            </Link>
          </div>
          <div className="space-y-2">
            {recentNotifs.map((n) => (
              <div
                key={n.id}
                className={`rounded-xl border p-4 flex items-start gap-3 ${
                  n.is_read
                    ? "border-line bg-white"
                    : "border-mint bg-mint/25"
                }`}
              >
                <Bell className="h-4 w-4 text-ink shrink-0 mt-0.5" />
                <div className="space-y-0.5 text-xs">
                  <p className="font-semibold text-ink">{n.title}</p>
                  <p className="text-ink-soft leading-relaxed">{n.message}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
