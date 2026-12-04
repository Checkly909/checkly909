"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Save,
  Truck,
} from "lucide-react";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/ui/StatusBadge";
import { CheckLivePreview } from "@/components/preview/CheckLivePreview";
import { formatNgn, formatUsd } from "@/lib/currency/converter";
import { formatDateTime } from "@/lib/utils";
import {
  ALL_ORDER_STATUSES,
  ORDER_STATUS_META,
  type OrderRecord,
  type OrderStatus,
  type PaymentStatus,
} from "@/types/checkly";

export default function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const [status, setStatus] = useState<OrderStatus>("awaiting_payment");
  const [statusNote, setStatusNote] = useState("");
  const [internalNotes, setInternalNotes] = useState("");
  const [carrier, setCarrier] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");
  const [estimatedDelivery, setEstimatedDelivery] = useState("");

  useEffect(() => {
    fetch(`/api/admin/orders/${id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.order) {
          const o = d.order;
          setOrder(o);
          setStatus(o.status);
          setInternalNotes(o.internal_notes || "");
          const tr = Array.isArray(o.shipping_tracking)
            ? o.shipping_tracking[0]
            : o.shipping_tracking;
          if (tr) {
            setCarrier(tr.carrier || "");
            setTrackingNumber(tr.tracking_number || "");
            setTrackingUrl(tr.tracking_url || "");
            setEstimatedDelivery(tr.estimated_delivery || "");
          }
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          status_note: statusNote.trim() || undefined,
          internal_notes: internalNotes,
          tracking:
            carrier.trim() || trackingNumber.trim()
              ? {
                  carrier: carrier.trim(),
                  tracking_number: trackingNumber.trim(),
                  tracking_url: trackingUrl.trim(),
                  estimated_delivery: estimatedDelivery.trim(),
                }
              : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json.error || "Failed to save order updates.",
        });
      } else {
        setOrder(json.order);
        setStatusNote("");
        setFeedback({
          type: "ok",
          text: "Order updated and customer timeline synced.",
        });
      }
    } catch {
      setFeedback({ type: "err", text: "Network error while saving." });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-10 w-64" />
        <div className="skeleton h-64 w-full" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="panel p-8 text-sm text-ink-soft">
        Order not found.
      </div>
    );
  }

  const rawOrder = order as OrderRecord & {
    order_items?: OrderRecord["items"];
    order_status_history?: OrderRecord["status_history"];
  };
  const items = rawOrder.order_items ?? rawOrder.items ?? [];
  const history = [...(rawOrder.order_status_history ?? rawOrder.status_history ?? [])].sort(
    (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at)
  );
  const addr = order.delivery_address_snapshot;

  return (
    <div className="space-y-6">
      <Link
        href="/admin/orders"
        className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Orders
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-line">
        <div>
          <h1 className="font-mono text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            {order.order_number}
          </h1>
          <p className="text-xs text-ink-soft mt-1">
            {order.customer_name} · {order.customer_email} · Placed{" "}
            {formatDateTime(order.created_at)}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <PaymentStatusBadge status={order.payment_status as PaymentStatus} />
          <OrderStatusBadge status={order.status as OrderStatus} />
        </div>
      </div>

      {/* Fulfilment Controls Form */}
      <form
        onSubmit={handleSave}
        className="panel bg-white p-6 space-y-6"
      >
        <h2 className="text-base font-semibold text-ink">
          Fulfilment, Status &amp; Tracking
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-ink">
              Processing Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as OrderStatus)}
              className="field w-full"
            >
              {ALL_ORDER_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {ORDER_STATUS_META[st].label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-ink">
              Customer Status Note (optional)
            </label>
            <input
              type="text"
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              placeholder="Visible on customer's order timeline"
              className="field w-full"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-ink">
            Internal Notes (private to admin)
          </label>
          <textarea
            rows={3}
            value={internalNotes}
            onChange={(e) => setInternalNotes(e.target.value)}
            placeholder="Operational notes — never shown to customers"
            className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="pt-4 border-t border-line space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Truck className="h-4 w-4" />
            Shipment Tracking
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              value={carrier}
              onChange={(e) => setCarrier(e.target.value)}
              placeholder="Carrier (e.g. DHL Express, USPS, Royal Mail)"
              className="field"
            />
            <input
              type="text"
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
              placeholder="Tracking number"
              className="field font-mono"
            />
            <input
              type="url"
              value={trackingUrl}
              onChange={(e) => setTrackingUrl(e.target.value)}
              placeholder="Tracking link URL (optional)"
              className="field"
            />
            <input
              type="text"
              value={estimatedDelivery}
              onChange={(e) => setEstimatedDelivery(e.target.value)}
              placeholder="Estimated delivery date or window"
              className="field"
            />
          </div>
        </div>

        {feedback && (
          <div
            className={`rounded-xl px-4 py-3 text-xs flex items-center gap-2 ${
              feedback.type === "ok"
                ? "bg-mint/60 text-mint-ink"
                : "bg-red-50 text-red-800"
            }`}
          >
            {feedback.type === "ok" ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="btn btn-primary disabled:opacity-50"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Save Order Changes
        </button>
      </form>

      {/* Delivery & Payment Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="panel p-5 space-y-1.5 text-xs">
          <h3 className="text-sm font-semibold text-ink pb-1">
            Delivery Information
          </h3>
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
          <p className="pt-2 border-t border-line font-medium text-ink">
            Service: {order.delivery_option_snapshot?.name} (
            {formatUsd(Number(order.delivery_usd))})
          </p>
        </div>

        <div className="panel p-5 space-y-1.5 text-xs">
          <h3 className="text-sm font-semibold text-ink pb-1">
            Payment Breakdown
          </h3>
          <div className="flex justify-between">
            <span className="text-ink-soft">Subtotal</span>
            <span className="tabular-nums">
              {formatUsd(Number(order.subtotal_usd))}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-soft">Delivery</span>
            <span className="tabular-nums">
              {formatUsd(Number(order.delivery_usd))}
            </span>
          </div>
          <div className="flex justify-between font-semibold text-ink pt-1 border-t border-line">
            <span>Total USD</span>
            <span className="tabular-nums">
              {formatUsd(Number(order.total_usd))}
            </span>
          </div>
          <div className="flex justify-between text-ink-soft">
            <span>Exchange Rate Snapshot</span>
            <span className="tabular-nums">
              $1 = {formatNgn(Number(order.exchange_rate_snapshot))}
            </span>
          </div>
          <div className="flex justify-between font-semibold text-mint-ink">
            <span>Total NGN</span>
            <span className="tabular-nums">
              {formatNgn(Number(order.total_ngn))}
            </span>
          </div>
        </div>
      </div>

      {/* Submitted Product Data */}
      <div className="space-y-4">
        <h2 className="text-base font-semibold text-ink">
          Submitted Product Information ({items.length})
        </h2>
        {items.map((item) => (
          <div
            key={item.id}
            className="panel p-5 space-y-4"
          >
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-ink">
                {item.product_name} × {item.quantity}
              </span>
              <span className="font-semibold tabular-nums">
                {formatUsd(Number(item.line_total_usd))}
              </span>
            </div>
            <CheckLivePreview
              layout={item.preview_layout}
              productName={item.product_name}
              quantity={item.quantity}
              formData={item.form_data || {}}
              compact
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-canvas rounded-xl p-3.5 border border-line">
              {Object.entries(item.form_data || {}).map(([k, v]) => (
                <div key={k}>
                  <span className="text-ink-soft">{k}: </span>
                  <span className="font-medium text-ink">{v || "—"}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Full Status History */}
      <div className="panel p-6 space-y-4">
        <h2 className="text-base font-semibold text-ink">
          Status History
        </h2>
        <ol className="relative border-l border-line ml-2 space-y-4 pl-6">
          {history.map((h) => (
            <li key={h.id} className="relative">
              <span className="absolute -left-[29px] top-1 h-2.5 w-2.5 rounded-full bg-ink ring-4 ring-white" />
              <p className="text-sm font-medium text-ink">
                {ORDER_STATUS_META[h.status]?.label || h.status}
              </p>
              {h.note && (
                <p className="text-xs text-ink-soft mt-0.5">{h.note}</p>
              )}
              <p className="text-[11px] text-ink-faint mt-0.5">
                {formatDateTime(h.created_at)}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
