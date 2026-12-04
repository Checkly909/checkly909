"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import { PaymentStatusBadge } from "@/components/ui/StatusBadge";
import { formatNgn, formatUsd } from "@/lib/currency/converter";
import { formatDateTime } from "@/lib/utils";
import type { PaymentStatus } from "@/types/checkly";

interface AdminPaymentRow {
  id: string;
  order_id: string;
  tx_ref: string;
  provider_transaction_id: string | null;
  amount_usd: number;
  exchange_rate: number;
  amount_ngn: number;
  status: PaymentStatus;
  paid_at: string | null;
  created_at: string;
  orders?: {
    order_number: string;
    customer_email: string;
    customer_name: string;
  };
}

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<AdminPaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [reconcilingId, setReconcilingId] = useState<string | null>(null);
  const [targetStatus, setTargetStatus] = useState<
    "reconciled" | "failed" | "refunded"
  >("reconciled");
  const [providerTxId, setProviderTxId] = useState("");
  const [auditNote, setAuditNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const reload = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/payments");
      const json = await res.json();
      setPayments(json.payments ?? []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/admin/payments")
      .then((res) => res.json())
      .then((json) => {
        if (active) setPayments(json.payments ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleReconcile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reconcilingId) return;
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch(
        `/api/admin/payments/${reconcilingId}/reconcile`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: targetStatus,
            provider_transaction_id: providerTxId.trim() || undefined,
            note: auditNote.trim(),
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json.error || "Reconciliation failed.",
        });
      } else {
        setFeedback({
          type: "ok",
          text: "Payment reconciled and logged in payment_audit_logs.",
        });
        setReconcilingId(null);
        setAuditNote("");
        setProviderTxId("");
        await reload();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-line">
        <h1 className="display text-3xl leading-[1.05] text-ink sm:text-4xl">
          Payment Management
        </h1>
        <p className="text-sm text-ink-soft mt-1">
          Review Flutterwave NGN transactions and perform audited manual
          reconciliation when needed.
        </p>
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

      {reconcilingId && (
        <form
          onSubmit={handleReconcile}
          className="rounded-2xl border border-ink bg-white p-5 space-y-4"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <ShieldCheck className="h-4 w-4" />
            Authorized Manual Payment Reconciliation
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={targetStatus}
              onChange={(e) =>
                setTargetStatus(
                  e.target.value as "reconciled" | "failed" | "refunded"
                )
              }
              className="field"
            >
              <option value="reconciled">Mark as Reconciled (Paid)</option>
              <option value="failed">Mark as Failed</option>
              <option value="refunded">Mark as Refunded</option>
            </select>
            <input
              type="text"
              value={providerTxId}
              onChange={(e) => setProviderTxId(e.target.value)}
              placeholder="Flutterwave Transaction ID (optional)"
              className="field font-mono"
            />
          </div>
          <textarea
            required
            minLength={5}
            rows={2}
            value={auditNote}
            onChange={(e) => setAuditNote(e.target.value)}
            placeholder="Mandatory audit reason (e.g. Verified settlement in Flutterwave dashboard #...)"
            className="w-full rounded-xl border border-line px-3 py-2 text-sm"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Commit Audited Reconciliation
            </button>
            <button
              type="button"
              onClick={() => setReconcilingId(null)}
              className="rounded-xl border border-line px-4 py-2 text-xs font-medium text-ink-soft"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="skeleton h-48 w-full" />
      ) : payments.length === 0 ? (
        <div className="panel p-10 text-center text-sm text-ink-soft">
          No payment transactions recorded yet.
        </div>
      ) : (
        <div className="space-y-3">
          {payments.map((p) => (
            <div
              key={p.id}
              className="panel bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold font-mono text-ink">
                    {p.orders?.order_number || p.order_id}
                  </span>
                  <PaymentStatusBadge status={p.status} />
                </div>
                <p className="text-xs font-mono text-ink-soft truncate">
                  Ref: {p.tx_ref}
                </p>
                <p className="text-xs text-ink-soft">
                  {formatDateTime(p.paid_at || p.created_at)}
                </p>
              </div>
              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                <div className="text-left sm:text-right">
                  <p className="text-sm font-semibold text-ink tabular-nums">
                    {formatNgn(Number(p.amount_ngn))}
                  </p>
                  <p className="text-xs text-ink-soft tabular-nums">
                    {formatUsd(Number(p.amount_usd))} @{" "}
                    {formatNgn(Number(p.exchange_rate))}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setReconcilingId(p.id)}
                  className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-ink hover:bg-canvas cursor-pointer"
                >
                  Reconcile
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
