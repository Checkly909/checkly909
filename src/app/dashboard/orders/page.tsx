import Link from "next/link";
import { ArrowRight, Package } from "lucide-react";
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

export default async function CustomerOrdersPage() {
  const auth = await getAuthContext();
  const supabase = await createSupabaseServerClient();

  if (!auth.user || !supabase) return null;

  const { data: orders, error: ordersError } = await supabase
    .from("orders")
    .select(
      "id, order_number, total_usd, total_ngn, payment_status, status, created_at, order_items(product_name, quantity)"
    )
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false });

  const list = orders ?? [];

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-line">
        <h1 className="display text-3xl leading-[1.05] text-ink sm:text-4xl">
          My Orders
        </h1>
        <p className="text-sm text-ink-soft mt-1">
          Track payment status, processing milestones, and shipping details.
        </p>
      </div>

      {ordersError ? (
        <LoadErrorState message="We couldn't load your orders." />
      ) : list.length === 0 ? (
        <div className="panel p-10 text-center space-y-3">
          <Package className="h-6 w-6 mx-auto text-ink-soft" />
          <p className="text-sm font-medium text-ink">
            You haven&apos;t placed an order yet
          </p>
          <Link
            href="/products"
            className="btn btn-primary"
          >
            Select a Check Product
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {list.map((order) => {
            const items = Array.isArray(order.order_items)
              ? order.order_items
              : [];
            const summary = items
              .map(
                (i: { product_name: string; quantity: number }) =>
                  `${i.product_name} × ${i.quantity}`
              )
              .join(", ");

            return (
              <div
                key={order.id}
                className="panel bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-sm font-semibold font-mono text-ink">
                      {order.order_number}
                    </span>
                    <span className="text-xs text-ink-soft">
                      {formatDateShort(order.created_at)}
                    </span>
                  </div>
                  <p className="text-xs text-ink-soft truncate">{summary}</p>
                  <div className="flex items-center gap-2 flex-wrap pt-1">
                    <PaymentStatusBadge
                      status={order.payment_status as PaymentStatus}
                    />
                    <OrderStatusBadge status={order.status as OrderStatus} />
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                  <div className="text-left sm:text-right">
                    <p className="text-sm font-semibold text-ink tabular-nums">
                      {formatUsd(Number(order.total_usd))}
                    </p>
                    <p className="text-xs text-ink-soft tabular-nums">
                      {formatNgn(Number(order.total_ngn))}
                    </p>
                  </div>
                  <Link
                    href={`/dashboard/orders/${order.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-ink hover:bg-canvas"
                  >
                    View Details
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
