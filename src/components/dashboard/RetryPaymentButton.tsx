"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Loader2, ShieldCheck } from "lucide-react";
import { formatNgn } from "@/lib/currency/converter";

/**
 * Lets a customer (re)open the Flutterwave hosted checkout for an unpaid order.
 * The server voids any earlier abandoned attempt first, so an order never has
 * two live payment links and cannot be paid twice.
 */
export function RetryPaymentButton({
  orderId,
  amountNgn,
}: {
  orderId: string;
  amountNgn: number;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePay = async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/payments/flutterwave/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_id: orderId }),
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json.paymentLink) {
        setError(json.error || "Payment could not be started. Please try again.");
        // The order may have been paid or closed in the meantime — refresh the page data.
        if (res.status === 409) router.refresh();
        setLoading(false);
        return;
      }

      // Redirect to Flutterwave hosted NGN checkout
      window.location.href = json.paymentLink;
    } catch {
      setError("Network error while starting payment. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-start sm:items-end gap-2">
      <button
        type="button"
        onClick={handlePay}
        disabled={loading}
        data-testid="retry-payment-btn"
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#171717] px-5 py-3 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-60 cursor-pointer"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <ShieldCheck className="h-4 w-4" />
        )}
        {loading ? "Connecting to Flutterwave..." : `Pay ${formatNgn(amountNgn)}`}
        {!loading && <ArrowRight className="h-4 w-4" />}
      </button>
      {error && (
        <p
          role="alert"
          className="text-xs text-red-700 flex items-start gap-1.5 max-w-xs"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
