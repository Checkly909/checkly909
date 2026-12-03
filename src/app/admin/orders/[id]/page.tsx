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
      <div className="rounded-2xl border border-[#EEEEEE] p-8 text-sm text-[#737373]">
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
        className="inline-flex items-center gap-1.5 text-sm text-[#737373] hover:text-[#171717]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Orders
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#EEEEEE]">
        <div>
          <h1 className="text-2xl font-semibold font-mono text-[#171717]">
            {order.order_number}
          </h1>
          <p className="text-xs text-[#737373] mt-1">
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
        className="rounded-2xl border border-[#EEEEEE] bg-white p-6 space-y-6"
      >
        <h2 className="text-base font-semibold text-[#171717]">
          Fulfilment, Status &amp; Tracking
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#171717]">
              Processing Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as OrderStatus)}
              className="w-full h-11 rounded-xl border border-[#EEEEEE] bg-white px-3.5 text-sm"
            >
              {ALL_ORDER_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {ORDER_STATUS_META[st].label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#171717]">
              Customer Status Note (optional)
            </label>
            <input
              type="text"
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              placeholder="Visible on customer's order timeline"
              className="w-full h-11 rounded-xl border border-[#EEEEEE] px-3.5 text-sm"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[#171717]">
            Internal Notes (private to admin)
          </label>
          <textarea
            rows={3}
            value={internalNotes}
            onChange={(e) => setInternalNotes(e.target.value)}
            placeholder="Operational notes — never shown to customers"
            className="w-full rounded-xl border border-[#EEEEEE] px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="pt-4 border-t border-[#EEEEEE] space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#171717]">
            <Truck className="h-4 w-4" />
            Shipment Tracking
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              value={carrier}
              onChange={(e) => setCarrier(e.target.value)}
              placeholder="Carrier (e.g. DHL Express, USPS, Royal Mail)"
              className="h-11 rounded-xl border border-[#EEEEEE] px-3.5 text-sm"
            />
            <input
              type="text"
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
              placeholder="Tracking number"
              className="h-11 rounded-xl border border-[#EEEEEE] px-3.5 text-sm font-mono"
            />
            <input
              type="url"
              value={trackingUrl}
              onChange={(e) => setTrackingUrl(e.target.value)}
              placeholder="Tracking link URL (optional)"
              className="h-11 rounded-xl border border-[#EEEEEE] px-3.5 text-sm"
            />
            <input
              type="text"
              value={estimatedDelivery}
              onChange={(e) => setEstimatedDelivery(e.target.value)}
              placeholder="Estimated delivery date or window"
              className="h-11 rounded-xl border border-[#EEEEEE] px-3.5 text-sm"
            />
          </div>
        </div>

        {feedback && (
          <div
            className={`rounded-xl px-4 py-3 text-xs flex items-center gap-2 ${
              feedback.type === "ok"
                ? "bg-[#DCEFE8]/60 text-[#14533D]"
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
          className="inline-flex items-center gap-2 rounded-xl bg-[#171717] px-5 py-3 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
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
        <div className="rounded-2xl border border-[#EEEEEE] p-5 space-y-1.5 text-xs">
          <h3 className="text-sm font-semibold text-[#171717] pb-1">
            Delivery Information
          </h3>
          <p className="font-medium text-[#171717]">{addr?.recipient_name}</p>
          <p className="text-[#737373]">
            {addr?.street_address}
            {addr?.apartment_suite ? `, ${addr.apartment_suite}` : ""}
          </p>
          <p className="text-[#737373]">
            {addr?.city}, {addr?.state_region} {addr?.postal_code} (
            {addr?.country})
          </p>
          <p className="text-[#737373]">
            {addr?.email} · {addr?.phone}
          </p>
          <p className="pt-2 border-t border-[#EEEEEE] font-medium text-[#171717]">
            Service: {order.delivery_option_snapshot?.name} (
            {formatUsd(Number(order.delivery_usd))})
          </p>
        </div>

        <div className="rounded-2xl border border-[#EEEEEE] p-5 space-y-1.5 text-xs">
          <h3 className="text-sm font-semibold text-[#171717] pb-1">
            Payment Breakdown
          </h3>
          <div className="flex justify-between">
            <span className="text-[#737373]">Subtotal</span>
            <span className="tabular-nums">
              {formatUsd(Number(order.subtotal_usd))}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#737373]">Delivery</span>
            <span className="tabular-nums">
              {formatUsd(Number(order.delivery_usd))}
            </span>
          </div>
          <div className="flex justify-between font-semibold text-[#171717] pt-1 border-t border-[#EEEEEE]">
            <span>Total USD</span>
            <span className="tabular-nums">
              {formatUsd(Number(order.total_usd))}
            </span>
          </div>
          <div className="flex justify-between text-[#737373]">
            <span>Exchange Rate Snapshot</span>
            <span className="tabular-nums">
              $1 = {formatNgn(Number(order.exchange_rate_snapshot))}
            </span>
          </div>
          <div className="flex justify-between font-semibold text-[#14533D]">
            <span>Total NGN</span>
            <span className="tabular-nums">
              {formatNgn(Number(order.total_ngn))}
            </span>
          </div>
        </div>
      </div>

      {/* Submitted Product Data */}
      <div className="space-y-4">
        <h2 className="text-base font-semibold text-[#171717]">
          Submitted Product Information ({items.length})
        </h2>
        {items.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl border border-[#EEEEEE] p-5 space-y-4"
          >
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-[#171717]">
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-neutral-50 rounded-xl p-3.5 border border-[#EEEEEE]">
              {Object.entries(item.form_data || {}).map(([k, v]) => (
                <div key={k}>
                  <span className="text-[#737373]">{k}: </span>
                  <span className="font-medium text-[#171717]">{v || "—"}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Full Status History */}
      <div className="rounded-2xl border border-[#EEEEEE] p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#171717]">
          Status History
        </h2>
        <ol className="relative border-l border-[#EEEEEE] ml-2 space-y-4 pl-6">
          {history.map((h) => (
            <li key={h.id} className="relative">
              <span className="absolute -left-[29px] top-1 h-2.5 w-2.5 rounded-full bg-[#171717] ring-4 ring-white" />
              <p className="text-sm font-medium text-[#171717]">
                {ORDER_STATUS_META[h.status]?.label || h.status}
              </p>
              {h.note && (
                <p className="text-xs text-[#737373] mt-0.5">{h.note}</p>
              )}
              <p className="text-[11px] text-neutral-400 mt-0.5">
                {formatDateTime(h.created_at)}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
