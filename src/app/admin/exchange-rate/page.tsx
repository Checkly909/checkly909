"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Save } from "lucide-react";
import { convertUsdToNgn, formatNgn, formatUsd } from "@/lib/currency/converter";
import { formatDateTime } from "@/lib/utils";
import type { ExchangeRateRecord } from "@/types/checkly";

export default function AdminExchangeRatePage() {
  const [active, setActive] = useState<ExchangeRateRecord | null>(null);
  const [history, setHistory] = useState<ExchangeRateRecord[]>([]);
  const [rateInput, setRateInput] = useState("");
  const [noteInput, setNoteInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const reload = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/exchange-rates");
      const json = await res.json();
      setActive(json.active ?? null);
      setHistory(json.history ?? []);
      if (json.active) {
        setRateInput(String(json.active.rate));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    fetch("/api/admin/exchange-rates")
      .then((res) => res.json())
      .then((json) => {
        if (!mounted) return;
        setActive(json.active ?? null);
        setHistory(json.history ?? []);
        if (json.active) {
          setRateInput(String(json.active.rate));
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const parsedRate = Number.parseFloat(rateInput);
  const sampleValid = Number.isFinite(parsedRate) && parsedRate > 0;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!sampleValid) {
      setFeedback({ type: "err", text: "Enter a valid positive NGN rate." });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/exchange-rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rate: parsedRate,
          note: noteInput.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error || "Could not update rate." });
      } else {
        setNoteInput("");
        setFeedback({
          type: "ok",
          text: `Active rate updated to $1 = ${formatNgn(parsedRate)}. New checkouts will immediately use this rate while past orders keep their original snapshot.`,
        });
        await reload();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-line">
        <h1 className="display text-3xl leading-[1.05] text-ink sm:text-4xl">
          USD-to-NGN Exchange Rate
        </h1>
        <p className="text-sm text-ink-soft mt-1">
          Control the platform conversion rate applied at checkout. Every order
          stores a permanent snapshot of the rate active at purchase time.
        </p>
      </div>

      {loading ? (
        <div className="skeleton h-48 w-full" />
      ) : (
        <>
          <div className="rounded-2xl border border-mint bg-mint/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-mint-ink">
                Current Active Rate
              </p>
              <p className="text-2xl font-semibold text-ink tabular-nums mt-1">
                $1.00 USD = {active ? formatNgn(active.rate) : "Not set"}
              </p>
            </div>
            {active && (
              <p className="text-xs text-mint-ink">
                Effective since {formatDateTime(active.created_at)}
              </p>
            )}
          </div>

          <form
            onSubmit={handleSave}
            className="panel bg-white p-6 space-y-4"
          >
            <h2 className="text-sm font-semibold text-ink">
              Set New Exchange Rate
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink">
                  1 USD in NGN (₦)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={rateInput}
                  onChange={(e) => setRateInput(e.target.value)}
                  placeholder="e.g. 1550"
                  className="field w-full tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink">
                  Update Note (optional)
                </label>
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="e.g. Weekly FX adjustment"
                  className="field w-full"
                />
              </div>
            </div>

            {sampleValid && (
              <div className="rounded-xl bg-canvas border border-line px-4 py-3 text-xs text-ink-soft">
                Preview: A {formatUsd(25)} order ($20 subtotal + $5 delivery)
                will charge{" "}
                <strong className="text-ink tabular-nums">
                  {formatNgn(convertUsdToNgn(25, parsedRate))}
                </strong>{" "}
                at Flutterwave checkout.
              </div>
            )}

            {feedback && (
              <div
                className={`rounded-xl px-4 py-3 text-xs flex items-center gap-2 ${
                  feedback.type === "ok"
                    ? "bg-mint/60 text-mint-ink"
                    : "bg-red-50 text-red-800"
                }`}
              >
                {feedback.type === "ok" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="btn btn-primary"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Exchange Rate
            </button>
          </form>

          {/* Historical Rate Log */}
          <div className="panel bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-line">
              <h2 className="text-sm font-semibold text-ink">
                Rate History
              </h2>
            </div>
            <div className="divide-y divide-line">
              {history.map((r) => (
                <div
                  key={r.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-semibold text-ink tabular-nums">
                      $1 = {formatNgn(r.rate)}
                    </span>
                    {r.is_active && (
                      <span className="rounded-full bg-mint text-mint-ink px-2 py-0.5 text-[10px] font-semibold">
                        Active
                      </span>
                    )}
                    {r.note && (
                      <span className="text-ink-soft">· {r.note}</span>
                    )}
                  </div>
                  <span className="text-ink-soft">
                    {formatDateTime(r.created_at)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
