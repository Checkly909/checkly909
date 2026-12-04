import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Truck,
} from "lucide-react";
import { getAuthContext } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isFlutterwaveConfigured } from "@/lib/config/env";
import { RetryPaymentButton } from "@/components/dashboard/RetryPaymentButton";
import { LoadErrorState } from "@/components/ui/LoadErrorState";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/ui/StatusBadge";
import { CheckLivePreview } from "@/components/preview/CheckLivePreview";
import { formatNgn, formatUsd } from "@/lib/currency/converter";
import { formatDateTime } from "@/lib/utils";
import {
  ORDER_STATUS_META,
  PAYMENT_RECEIVED_MESSAGE,
  type OrderStatus,
  type PaymentStatus,
  type PreviewLayout,
} from "@/types/checkly";

export const dynamic = "force-dynamic";

export default async function CustomerOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const auth = await getAuthContext();
  const supabase = await createSupabaseServerClient();

  if (!auth.user || !supabase) return null;

  const { data: order, error: orderLoadError } = await supabase
    .from("orders")
    .select(
      "*, order_items(*), order_status_history(*), shipping_tracking(*), payments(id, tx_ref, amount_ngn, status, paid_at, created_at)"
    )
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (orderLoadError) {
    return (
      <div className="space-y-6">
        <Link
          href="/dashboard/orders"
          className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Orders
        </Link>
        <LoadErrorState message="We couldn't load this order." />
      </div>
    );
  }

  if (!order) notFound();

  const items = Array.isArray(order.order_items) ? order.order_items : [];
  const history = Array.isArray(order.order_status_history)
    ? order.order_status_history
        .filter((h: { is_customer_visible: boolean }) => h.is_customer_visible)
        .sort(
          (a: { created_at: string }, b: { created_at: string }) =>
            Date.parse(a.created_at) - Date.parse(b.created_at)
        )
    : [];

  const tracking = Array.isArray(order.shipping_tracking)
    ? order.shipping_tracking[0] ?? null
    : order.shipping_tracking ?? null;

  const addr = order.delivery_address_snapshot;
  const delOpt = order.delivery_option_snapshot;
  const isPaid =
    order.payment_status === "successful" ||
    order.payment_status === "reconciled";
  const flutterwaveConfigured = isFlutterwaveConfigured();

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/orders"
        className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to My Orders
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-line">
        <div className="space-y-1">
          <h1 className="font-mono text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            {order.order_number}
          </h1>
          <p className="text-xs text-ink-soft">
            Placed on {formatDateTime(order.created_at)}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <PaymentStatusBadge status={order.payment_status as PaymentStatus} />
          <OrderStatusBadge status={order.status as OrderStatus} />
        </div>
      </div>

      {!isPaid && order.status !== "cancelled" && order.status !== "refunded" && (
        <div className="rounded-2xl border border-gold-line bg-gold-soft p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 text-xs text-gold-ink">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">
                {order.payment_status === "failed"
                  ? "Payment failed for this order"
                  : "Payment pending for this order"}
              </p>
              <p className="leading-relaxed">
                {flutterwaveConfigured
                  ? "Complete the NGN payment to confirm your order. Retrying is safe — an order can never be paid twice."
                  : "Online payment is not available yet. Please check back shortly or contact support."}
              </p>
            </div>
          </div>
          {flutterwaveConfigured && (
            <RetryPaymentButton
              orderId={order.id}
              amountNgn={Number(order.total_ngn)}
            />
          )}
        </div>
      )}

      {isPaid && order.status !== "delivered" && (
        <div className="rounded-2xl border border-mint bg-mint/45 p-4 flex items-start gap-3 text-xs text-mint-ink">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <p className="leading-relaxed">{PAYMENT_RECEIVED_MESSAGE}</p>
        </div>
      )}

      {/* Shipping Tracking */}
      {tracking && tracking.tracking_number && (
        <div className="rounded-2xl border border-sky bg-sky/35 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Truck className="h-5 w-5 text-sky-ink shrink-0 mt-0.5" />
            <div className="space-y-0.5 text-xs">
              <p className="font-semibold text-sky-ink">
                Shipment Tracking · {tracking.carrier || "Courier"}
              </p>
              <p className="font-mono text-sm text-ink">
                {tracking.tracking_number}
              </p>
              {tracking.estimated_delivery && (
                <p className="text-sky-ink/80">
                  Estimated Delivery: {tracking.estimated_delivery}
                </p>
              )}
            </div>
          </div>
          {tracking.tracking_url && (
            <a
              href={tracking.tracking_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-sky px-4 py-2 text-xs font-medium text-sky-ink"
            >
              Track Shipment
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      )}

      {/* Status Timeline */}
      <div className="panel bg-white p-6 space-y-4">
        <h2 className="text-sm font-semibold text-ink">Order Timeline</h2>
        <ol className="relative border-l border-line ml-2 space-y-5 pl-6">
          {history.map(
            (entry: {
              id: string;
              status: OrderStatus;
              note: string;
              created_at: string;
            }) => (
              <li key={entry.id} className="relative">
                <span className="absolute -left-[29px] top-1 h-2.5 w-2.5 rounded-full bg-ink ring-4 ring-white" />
                <p className="text-sm font-medium text-ink">
                  {ORDER_STATUS_META[entry.status]?.label || entry.status}
                </p>
                {entry.note && (
                  <p className="text-xs text-ink-soft mt-0.5">{entry.note}</p>
                )}
                <p className="text-[11px] text-ink-faint mt-1">
                  {formatDateTime(entry.created_at)}
                </p>
              </li>
            )
          )}
        </ol>
      </div>

      {/* Pricing & Delivery */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="panel p-5 space-y-2 text-xs">
          <h2 className="text-sm font-semibold text-ink">
            Delivery Details
          </h2>
          <p className="font-medium text-ink">{addr?.recipient_name}</p>
          <p className="text-ink-soft">
            {addr?.street_address}
            {addr?.apartment_suite ? `, ${addr.apartment_suite}` : ""}
          </p>
          <p className="text-ink-soft">
            {addr?.city}, {addr?.state_region} {addr?.postal_code} (
            {addr?.country})
          </p>
          <p className="text-ink-soft">
            {addr?.email} · {addr?.phone}
          </p>
          <p className="pt-2 border-t border-line text-ink font-medium">
            {delOpt?.name} ({delOpt?.estimated_timeframe})
          </p>
        </div>

        <div className="panel p-5 space-y-2 text-xs">
          <h2 className="text-sm font-semibold text-ink">
            Payment Summary
          </h2>
          <div className="flex justify-between">
            <span className="text-ink-soft">Subtotal (USD)</span>
            <span className="tabular-nums font-medium">
              {formatUsd(Number(order.subtotal_usd))}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-soft">Delivery (USD)</span>
            <span className="tabular-nums font-medium">
              {formatUsd(Number(order.delivery_usd))}
            </span>
          </div>
          <div className="flex justify-between pt-2 border-t border-line font-semibold text-ink">
            <span>Total (USD)</span>
            <span className="tabular-nums">
              {formatUsd(Number(order.total_usd))}
            </span>
          </div>
          <div className="flex justify-between text-ink-soft">
            <span>Rate Snapshot</span>
            <span className="tabular-nums">
              $1 = {formatNgn(Number(order.exchange_rate_snapshot))}
            </span>
          </div>
          <div className="flex justify-between font-semibold text-mint-ink">
            <span>Total Paid / Due (NGN)</span>
            <span className="tabular-nums">
              {formatNgn(Number(order.total_ngn))}
            </span>
          </div>
        </div>
      </div>

      {/* Submitted Product Items */}
      <div className="space-y-4">
        <h2 className="text-sm font-semibold text-ink">
          Submitted Check Information
        </h2>
        {items.map(
          (item: {
            id: string;
            product_name: string;
            preview_layout: PreviewLayout;
            quantity: number;
            line_total_usd: number;
            form_data: Record<string, string>;
          }) => (
            <div key={item.id} className="space-y-3">
              <CheckLivePreview
                layout={item.preview_layout}
                productName={item.product_name}
                quantity={item.quantity}
                formData={item.form_data || {}}
                compact
              />
            </div>
          )
        )}
      </div>
    </div>
  );
}
