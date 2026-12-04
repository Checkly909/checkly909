"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ExternalLink,
  Loader2,
  PackageSearch,
  Truck,
} from "lucide-react";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/ui/StatusBadge";
import { formatNgn, formatUsd } from "@/lib/currency/converter";
import { formatDateTime } from "@/lib/utils";
import {
  ORDER_STATUS_META,
  type OrderStatus,
  type PaymentStatus,
} from "@/types/checkly";

interface TrackingResponse {
  order_number: string;
  status: OrderStatus;
  payment_status: PaymentStatus;
  total_usd: number;
  total_ngn: number;
  delivery_option: { name: string; estimated_timeframe: string };
  items: Array<{ product_name: string; quantity: number }>;
  history: Array<{ status: OrderStatus; note: string; created_at: string }>;
  shipping_tracking: {
    carrier: string;
    tracking_number: string;
    tracking_url: string;
    estimated_delivery: string;
  } | null;
  created_at: string;
}

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackingResponse | null>(null);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);

    if (!orderNumber.trim() || !email.trim()) {
      setError("Enter both your Checkly order reference and email address.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_number: orderNumber.trim(),
          email: email.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.tracking) {
        setError(json.error || "Unable to find that order.");
      } else {
        setResult(json.tracking);
      }
    } catch {
      setError("Network error while looking up your order.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl w-full px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      <div className="space-y-2">
        <p className="eyebrow">
          Order Tracking
        </p>
        <h1 className="display text-4xl leading-[1.05] text-ink sm:text-5xl">
          Track your Checkly order
        </h1>
        <p className="text-sm text-ink-soft">
          Enter your order reference and email address below, or{" "}
          <Link href="/dashboard" className="text-ink underline">
            sign in to your dashboard
          </Link>{" "}
          to view all orders automatically.
        </p>
      </div>

      <form
        onSubmit={handleLookup}
        className="panel bg-white p-6 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="order_number"
              className="text-sm font-medium text-ink"
            >
              Order Reference
            </label>
            <input
              id="order_number"
              type="text"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="e.g. CHK-20261203-ABC123"
              className="field w-full font-mono"
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="track_email"
              className="text-sm font-medium text-ink"
            >
              Email Address
            </label>
            <input
              id="track_email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="field w-full"
            />
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 flex items-center gap-2"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="btn btn-primary w-full disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <PackageSearch className="h-4 w-4" />
          )}
          Track Order
        </button>
      </form>

      {result && (
        <div className="panel bg-white p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-line">
            <div className="space-y-1">
              <p className="text-xs text-ink-soft">Order Reference</p>
              <h2 className="text-lg font-semibold font-mono text-ink">
                {result.order_number}
              </h2>
              <p className="text-xs text-ink-soft">
                Placed {formatDateTime(result.created_at)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <PaymentStatusBadge status={result.payment_status} />
              <OrderStatusBadge status={result.status} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="rounded-xl border border-line p-4 space-y-1">
              <p className="text-xs text-ink-soft">Products</p>
              {result.items.map((item, idx) => (
                <p key={idx} className="font-medium text-ink">
                  {item.product_name} × {item.quantity}
                </p>
              ))}
            </div>
            <div className="rounded-xl border border-line p-4 space-y-1">
              <p className="text-xs text-ink-soft">Total</p>
              <p className="font-semibold text-ink tabular-nums">
                {formatUsd(result.total_usd)} ({formatNgn(result.total_ngn)})
              </p>
              <p className="text-xs text-ink-soft">
                {result.delivery_option?.name}
              </p>
            </div>
          </div>

          {result.shipping_tracking &&
            result.shipping_tracking.tracking_number && (
              <div className="rounded-xl bg-sky/45 border border-sky p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <Truck className="h-5 w-5 text-sky-ink shrink-0 mt-0.5" />
                  <div className="text-xs space-y-0.5">
                    <p className="font-semibold text-sky-ink">
                      Shipment Tracking ·{" "}
                      {result.shipping_tracking.carrier || "Courier"}
                    </p>
                    <p className="font-mono text-ink">
                      {result.shipping_tracking.tracking_number}
                    </p>
                    {result.shipping_tracking.estimated_delivery && (
                      <p className="text-sky-ink/80">
                        Est. Delivery:{" "}
                        {result.shipping_tracking.estimated_delivery}
                      </p>
                    )}
                  </div>
                </div>
                {result.shipping_tracking.tracking_url && (
                  <a
                    href={result.shipping_tracking.tracking_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-sky px-3 py-2 text-xs font-medium text-sky-ink"
                  >
                    Open Tracking
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            )}

          <div className="space-y-3">
            <h3 className="eyebrow">
              Status Timeline
            </h3>
            <ol className="relative border-l border-line ml-2 space-y-5 pl-6">
              {result.history.map((entry, idx) => (
                <li key={idx} className="relative">
                  <span className="absolute -left-[29px] top-1 h-2.5 w-2.5 rounded-full bg-ink ring-4 ring-white" />
                  <p className="text-sm font-medium text-ink">
                    {ORDER_STATUS_META[entry.status]?.label || entry.status}
                  </p>
                  {entry.note && (
                    <p className="text-xs text-ink-soft mt-0.5">
                      {entry.note}
                    </p>
                  )}
                  <p className="text-[11px] text-ink-faint mt-1">
                    {formatDateTime(entry.created_at)}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
