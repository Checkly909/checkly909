import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getActiveExchangeRate } from "@/lib/data/store";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/ui/StatusBadge";
import { formatNgn, formatUsd } from "@/lib/currency/converter";
import { formatDateShort } from "@/lib/utils";
import type { OrderStatus, PaymentStatus } from "@/types/checkly";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const admin = createSupabaseAdminClient();
  const { rate } = await getActiveExchangeRate();

  const { data: orders } = admin
    ? await admin
        .from("orders")
        .select(
          "id, order_number, customer_name, customer_email, total_usd, total_ngn, payment_status, status, created_at"
        )
        .order("created_at", { ascending: false })
    : { data: [] };

  const list = orders ?? [];
  const totalOrders = list.length;
  const pendingOrders = list.filter((o) =>
    ["awaiting_payment", "payment_received", "under_review", "on_hold"].includes(
      o.status
    )
  ).length;
  const processingOrders = list.filter((o) =>
    ["processing", "ready_for_dispatch", "dispatched", "in_transit"].includes(
      o.status
    )
  ).length;
  const completedOrders = list.filter((o) => o.status === "delivered").length;

  const paidOrders = list.filter((o) =>
    ["successful", "reconciled"].includes(o.payment_status)
  );
  const totalRevenueUsd = paidOrders.reduce(
    (s, o) => s + Number(o.total_usd || 0),
    0
  );
  const totalRevenueNgn = paidOrders.reduce(
    (s, o) => s + Number(o.total_ngn || 0),
    0
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line">
        <div>
          <h1 className="display text-3xl leading-[1.05] text-ink sm:text-4xl">
            Admin Overview
          </h1>
          <p className="text-sm text-ink-soft mt-1">
            Operational summary for Checkly orders, pricing, and currency rates.
          </p>
        </div>
        <Link
          href="/admin/exchange-rate"
          className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold ${
            rate
              ? "border-line text-ink hover:bg-canvas"
              : "border-gold-line bg-gold-soft text-gold-ink"
          }`}
        >
          {rate
            ? `Active Rate: $1 = ${formatNgn(rate.rate)}`
            : "Exchange rate not set — checkout is blocked until you set one"}
        </Link>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: "Total Orders", value: String(totalOrders), tone: "bg-white" },
          {
            label: "Pending",
            value: String(pendingOrders),
            tone: "bg-gold-soft/60",
          },
          {
            label: "Processing",
            value: String(processingOrders),
            tone: "bg-sky/45",
          },
          {
            label: "Completed",
            value: String(completedOrders),
            tone: "bg-mint/55",
          },
          {
            label: "Total Revenue",
            value: formatUsd(totalRevenueUsd),
            sub: formatNgn(totalRevenueNgn),
            tone: "bg-white",
          },
        ].map((metric) => (
          <div
            key={metric.label}
            className={`panel p-5 space-y-1.5 ${metric.tone}`}
          >
            <p className="text-xs text-ink-soft">{metric.label}</p>
            <p className="display text-[2rem] leading-none text-ink tabular-nums">
              {metric.value}
            </p>
            {metric.sub && (
              <p className="text-[11px] text-ink-soft tabular-nums">
                {metric.sub}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Recent Orders */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-ink">
            Recent Orders
          </h2>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1 text-xs font-medium text-ink hover:underline"
          >
            Manage all orders
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {list.length === 0 ? (
          <div className="panel p-8 text-center text-sm text-ink-soft">
            No orders have been submitted yet.
          </div>
        ) : (
          <div className="panel divide-y divide-line bg-white">
            {list.slice(0, 8).map((order) => (
              <Link
                key={order.id}
                href={`/admin/orders/${order.id}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-canvas/70 transition-colors"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold font-mono text-ink">
                      {order.order_number}
                    </span>
                    <span className="text-xs text-ink-soft">
                      {formatDateShort(order.created_at)}
                    </span>
                  </div>
                  <p className="text-xs text-ink-soft truncate">
                    {order.customer_name} · {order.customer_email}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap shrink-0">
                  <span className="text-xs font-semibold text-ink tabular-nums">
                    {formatUsd(Number(order.total_usd))}
                  </span>
                  <PaymentStatusBadge
                    status={order.payment_status as PaymentStatus}
                  />
                  <OrderStatusBadge status={order.status as OrderStatus} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
