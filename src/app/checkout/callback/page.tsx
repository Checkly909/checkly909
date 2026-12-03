"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Loader2,
  Lock,
  XCircle,
} from "lucide-react";
import { PAYMENT_RECEIVED_MESSAGE } from "@/types/checkly";

type CallbackState =
  | "verifying"
  | "verified"
  | "pending"
  | "cancelled"
  | "failed"
  | "unapplied"
  | "auth";

function CallbackContent() {
  const searchParams = useSearchParams();
  const statusParam = searchParams.get("status");
  const txRef = searchParams.get("tx_ref");
  const transactionId = searchParams.get("transaction_id");
  const orderParam = searchParams.get("order");

  const hasVerificationParams = Boolean(txRef && transactionId);
  const wasCancelled = statusParam === "cancelled";
  const failedUpfront = statusParam === "failed" || !hasVerificationParams;

  const [state, setState] = useState<CallbackState>(() =>
    wasCancelled ? "cancelled" : failedUpfront ? "failed" : "verifying"
  );
  const [message, setMessage] = useState<string>(() => {
    if (wasCancelled) {
      return "You left the Flutterwave payment window before completing payment. Nothing was charged.";
    }
    if (statusParam === "failed") {
      return "Flutterwave reported that the payment did not complete. Nothing was charged — you can retry from your order.";
    }
    if (!hasVerificationParams) {
      return "The payment reference is missing from this link, so nothing has been marked as paid.";
    }
    return "";
  });
  const [orderNumber, setOrderNumber] = useState<string>(orderParam || "");
  const [signInHref, setSignInHref] = useState("/auth/login");

  useEffect(() => {
    if (wasCancelled || !hasVerificationParams) return;
    let active = true;
    const returnUrl = `${window.location.pathname}${window.location.search}`;

    // Server-side verification — never mark paid based on URL params alone
    fetch("/api/payments/flutterwave/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tx_ref: txRef, transaction_id: transactionId }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!active) return;

        if (res.status === 401) {
          setSignInHref(`/auth/login?next=${encodeURIComponent(returnUrl)}`);
          setState("auth");
          return;
        }

        if (res.ok && data.verified) {
          setOrderNumber(data.orderNumber || orderParam || "");
          setMessage(data.message || PAYMENT_RECEIVED_MESSAGE);
          setState(data.unapplied ? "unapplied" : "verified");
          return;
        }

        if (res.status === 503 || res.status === 502) {
          setState("pending");
          setMessage(
            data.error ||
              "We could not confirm this transaction with Flutterwave yet. If you completed the payment, do not pay again — check your order status in a few minutes."
          );
          return;
        }

        setState("failed");
        setMessage(
          data.error ||
            "We could not verify this payment with Flutterwave. Nothing has been marked as paid."
        );
      })
      .catch(() => {
        if (!active) return;
        setState("pending");
        setMessage(
          "Network error while confirming your payment. If you completed the payment, do not pay again — check your order status in a few minutes."
        );
      });

    return () => {
      active = false;
    };
  }, [hasVerificationParams, orderParam, transactionId, txRef, wasCancelled]);

  const buttonBase =
    "w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-medium transition-colors";
  const primary = `${buttonBase} bg-[#171717] text-white hover:bg-neutral-800`;
  const secondary = `${buttonBase} border border-[#EEEEEE] bg-white text-[#171717] hover:bg-neutral-50`;

  return (
    <div className="mx-auto max-w-xl w-full px-4 sm:px-6 py-16 sm:py-24">
      <div
        data-testid={`payment-callback-${state}`}
        className="rounded-2xl border border-[#EEEEEE] bg-white p-8 text-center space-y-5"
      >
        {state === "verifying" && (
          <>
            <Loader2 className="h-10 w-10 mx-auto animate-spin text-[#171717]" />
            <h1 className="text-xl font-semibold text-[#171717]">
              Verifying your payment...
            </h1>
            <p className="text-sm text-[#737373]">
              Checkly is confirming your transaction directly with Flutterwave.
            </p>
          </>
        )}

        {state === "verified" && (
          <>
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DCEFE8] text-[#14533D]">
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <h1 className="text-2xl font-semibold text-[#171717]">
              Order Confirmed
            </h1>
            {orderNumber && (
              <p className="inline-block rounded-lg bg-neutral-100 px-3 py-1 text-xs font-mono font-semibold text-[#171717]">
                Reference: {orderNumber}
              </p>
            )}
            <p className="text-sm text-[#737373] leading-relaxed">{message}</p>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link href="/dashboard/orders" className={primary}>
                Go to Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/products" className={secondary}>
                Order More Checks
              </Link>
            </div>
          </>
        )}

        {state === "auth" && (
          <>
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FBF5E6] text-[#7A5B1A]">
              <Lock className="h-6 w-6" />
            </span>
            <h1 className="text-xl font-semibold text-[#171717]">
              Sign in to confirm your payment
            </h1>
            <p className="text-sm text-[#737373] leading-relaxed">
              Your session expired while you were paying. Sign in with the
              account that placed the order and we will confirm the payment
              with Flutterwave. You will not be charged again.
            </p>
            <Link href={signInHref} className={primary}>
              Sign In
              <ArrowRight className="h-4 w-4" />
            </Link>
          </>
        )}

        {state === "pending" && (
          <>
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FBF5E6] text-[#7A5B1A]">
              <Clock3 className="h-6 w-6" />
            </span>
            <h1 className="text-xl font-semibold text-[#171717]">
              Payment confirmation pending
            </h1>
            <p className="text-sm text-[#737373] leading-relaxed">{message}</p>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link href="/dashboard/orders" className={primary}>
                Check My Orders
              </Link>
              <Link href="/contact" className={secondary}>
                Contact Support
              </Link>
            </div>
          </>
        )}

        {state === "unapplied" && (
          <>
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FBF5E6] text-[#7A5B1A]">
              <AlertCircle className="h-6 w-6" />
            </span>
            <h1 className="text-xl font-semibold text-[#171717]">
              Payment needs review
            </h1>
            <p className="text-sm text-[#737373] leading-relaxed">{message}</p>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link href="/contact" className={primary}>
                Contact Support
              </Link>
              <Link href="/dashboard/orders" className={secondary}>
                View Order
              </Link>
            </div>
          </>
        )}

        {state === "cancelled" && (
          <>
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FBF5E6] text-[#7A5B1A]">
              <AlertCircle className="h-6 w-6" />
            </span>
            <h1 className="text-xl font-semibold text-[#171717]">
              Payment Cancelled
            </h1>
            <p className="text-sm text-[#737373] leading-relaxed">{message}</p>
            <p className="text-xs text-[#737373]">
              Your order is saved. You can complete payment any time from your
              orders page.
            </p>
            <Link href="/dashboard/orders" className={primary}>
              Return to My Orders
            </Link>
          </>
        )}

        {state === "failed" && (
          <>
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-700">
              <XCircle className="h-6 w-6" />
            </span>
            <h1 className="text-xl font-semibold text-[#171717]">
              Payment Verification Unsuccessful
            </h1>
            <p className="text-sm text-[#737373] leading-relaxed">{message}</p>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link href="/dashboard/orders" className={primary}>
                Check My Orders
              </Link>
              <Link href="/contact" className={secondary}>
                Contact Support
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function CheckoutCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-xl px-4 py-20 text-center">
          <div className="skeleton h-48 w-full" />
        </div>
      }
    >
      <CallbackContent />
    </Suspense>
  );
}
