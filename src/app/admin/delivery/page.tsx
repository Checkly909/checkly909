"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Plus, Trash2 } from "lucide-react";
import { formatUsd } from "@/lib/currency/converter";
import type { DeliveryOption, SupportedCountry } from "@/types/checkly";

const ALL_COUNTRIES: SupportedCountry[] = ["US", "CA", "GB"];

export default function AdminDeliveryPage() {
  const [options, setOptions] = useState<DeliveryOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [priceUsd, setPriceUsd] = useState("10");
  const [timeframe, setTimeframe] = useState("3–5 business days");
  const [countries, setCountries] = useState<SupportedCountry[]>([
    "US",
    "CA",
    "GB",
  ]);

  const reload = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/delivery-options");
      const json = await res.json();
      setOptions(json.options ?? []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/admin/delivery-options")
      .then((res) => res.json())
      .then((json) => {
        if (active) setOptions(json.options ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleCountry = (code: SupportedCountry) => {
    setCountries((prev) =>
      prev.includes(code)
        ? prev.length > 1
          ? prev.filter((c) => c !== code)
          : prev
        : [...prev, code]
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/delivery-options", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          price_usd: Number.parseFloat(priceUsd) || 0,
          estimated_timeframe: timeframe.trim(),
          countries,
          is_active: true,
        }),
      });
      if (res.ok) {
        setName("");
        setDescription("");
        setMessage("Delivery option created.");
        await reload();
      }
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (opt: DeliveryOption) => {
    await fetch(`/api/admin/delivery-options/${opt.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !opt.is_active }),
    });
    await reload();
  };

  const deleteOption = async (id: string) => {
    await fetch(`/api/admin/delivery-options/${id}`, { method: "DELETE" });
    await reload();
  };

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#EEEEEE]">
        <h1 className="text-2xl font-semibold tracking-tight text-[#171717]">
          Delivery Options
        </h1>
        <p className="text-sm text-[#737373] mt-1">
          Configure USD shipping prices, estimated timeframes, and availability
          for USA, Canada, and the UK.
        </p>
      </div>

      {/* Add new delivery option */}
      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-[#EEEEEE] bg-white p-5 space-y-4"
      >
        <h2 className="text-sm font-semibold text-[#171717]">
          Create Delivery Option
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            placeholder="Delivery service name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-11 rounded-xl border border-[#EEEEEE] px-3.5 text-sm"
          />
          <input
            type="number"
            step="0.01"
            min="0"
            required
            placeholder="Price in USD"
            value={priceUsd}
            onChange={(e) => setPriceUsd(e.target.value)}
            className="h-11 rounded-xl border border-[#EEEEEE] px-3.5 text-sm tabular-nums"
          />
          <input
            type="text"
            required
            placeholder="Estimated timeframe (e.g. 3–5 business days)"
            value={timeframe}
            onChange={(e) => setTimeframe(e.target.value)}
            className="h-11 rounded-xl border border-[#EEEEEE] px-3.5 text-sm"
          />
          <input
            type="text"
            placeholder="Short description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="h-11 rounded-xl border border-[#EEEEEE] px-3.5 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#737373]">Available countries:</span>
          {ALL_COUNTRIES.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => toggleCountry(code)}
              className={`rounded-lg border px-3 py-1 text-xs font-medium cursor-pointer ${
                countries.includes(code)
                  ? "border-[#171717] bg-[#171717] text-white"
                  : "border-[#EEEEEE] bg-white text-[#737373]"
              }`}
            >
              {code}
            </button>
          ))}
        </div>

        {message && (
          <p className="text-xs text-[#14533D] flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4" />
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#171717] px-5 py-2.5 text-xs font-medium text-white hover:bg-neutral-800 cursor-pointer"
        >
          {saving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Plus className="h-3.5 w-3.5" />
          )}
          Add Delivery Option
        </button>
      </form>

      {/* Existing options */}
      {loading ? (
        <div className="skeleton h-40 w-full" />
      ) : (
        <div className="space-y-3">
          {options.map((opt) => (
            <div
              key={opt.id}
              className="rounded-2xl border border-[#EEEEEE] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-semibold text-[#171717]">
                    {opt.name}
                  </p>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      opt.is_active
                        ? "bg-[#DCEFE8] text-[#14533D]"
                        : "bg-neutral-100 text-[#737373]"
                    }`}
                  >
                    {opt.is_active ? "Active" : "Inactive"}
                  </span>
                </div>
                <p className="text-xs text-[#737373]">
                  {opt.estimated_timeframe} · Countries:{" "}
                  {opt.countries.join(", ")}
                </p>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="text-sm font-semibold text-[#171717] tabular-nums">
                  {formatUsd(opt.price_usd)}
                </span>
                <button
                  type="button"
                  onClick={() => toggleActive(opt)}
                  className="rounded-lg border border-[#EEEEEE] px-3 py-1.5 text-xs font-medium text-[#171717] hover:bg-neutral-50 cursor-pointer"
                >
                  {opt.is_active ? "Deactivate" : "Activate"}
                </button>
                <button
                  type="button"
                  onClick={() => deleteOption(opt.id)}
                  aria-label="Delete delivery option"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#EEEEEE] text-red-700 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
