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
      <div className="pb-5 border-b border-[#EEEEEE]">
        <h1 className="text-2xl font-semibold tracking-tight text-[#171717]">
          My Orders
        </h1>
        <p className="text-sm text-[#737373] mt-1">
          Track payment status, processing milestones, and shipping details.
        </p>
      </div>

      {ordersError ? (
        <LoadErrorState message="We couldn't load your orders." />
      ) : list.length === 0 ? (
        <div className="rounded-2xl border border-[#EEEEEE] p-10 text-center space-y-3">
          <Package className="h-6 w-6 mx-auto text-[#737373]" />
          <p className="text-sm font-medium text-[#171717]">
            You haven&apos;t placed an order yet
          </p>
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#171717] px-4 py-2.5 text-xs font-medium text-white"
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
                className="rounded-2xl border border-[#EEEEEE] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-sm font-semibold font-mono text-[#171717]">
                      {order.order_number}
                    </span>
                    <span className="text-xs text-[#737373]">
                      {formatDateShort(order.created_at)}
                    </span>
                  </div>
                  <p className="text-xs text-[#737373] truncate">{summary}</p>
                  <div className="flex items-center gap-2 flex-wrap pt-1">
                    <PaymentStatusBadge
                      status={order.payment_status as PaymentStatus}
                    />
                    <OrderStatusBadge status={order.status as OrderStatus} />
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                  <div className="text-left sm:text-right">
                    <p className="text-sm font-semibold text-[#171717] tabular-nums">
                      {formatUsd(Number(order.total_usd))}
                    </p>
                    <p className="text-xs text-[#737373] tabular-nums">
                      {formatNgn(Number(order.total_ngn))}
                    </p>
                  </div>
                  <Link
                    href={`/dashboard/orders/${order.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#EEEEEE] px-3 py-1.5 text-xs font-medium text-[#171717] hover:bg-neutral-50"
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
