"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Pencil,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { useCart } from "@/components/providers/CartProvider";
import { CheckLivePreview } from "@/components/preview/CheckLivePreview";
import { formatUsd, roundUsd } from "@/lib/currency/converter";

export default function CartPage() {
  const { items, hydrated, subtotalUsd, updateQuantity, removeItem } = useCart();
  const [expandedPreviewId, setExpandedPreviewId] = useState<string | null>(
    null
  );

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-5xl w-full px-4 sm:px-6 py-12 space-y-4">
        <div className="skeleton h-8 w-44" />
        <div className="skeleton h-32 w-full" />
        <div className="skeleton h-32 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl w-full px-4 sm:px-6 py-10 sm:py-14 pb-28 sm:pb-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#EEEEEE]">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#171717]">
            Shopping Cart
          </h1>
          <p className="text-sm text-[#737373]">
            {items.length === 0
              ? "Your Checkly cart is currently empty."
              : `${items.length} ${items.length === 1 ? "item" : "items"} ready for checkout.`}
          </p>
        </div>
        <Link
          href="/products"
          className="text-sm font-medium text-[#171717] hover:underline"
        >
          Continue Shopping
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="py-16 text-center space-y-5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-neutral-100 text-[#737373]">
            <ShoppingBag className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-[#171717]">
              No check orders in your cart yet
            </h2>
            <p className="text-sm text-[#737373] max-w-sm mx-auto">
              Select a check product, enter your information, and preview it
              live before adding it here.
            </p>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 rounded-xl bg-[#171717] px-5 py-3 text-sm font-medium text-white hover:bg-neutral-800 transition-colors"
          >
            Explore Products
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Cart items list */}
          <div className="lg:col-span-8 space-y-4">
            {items.map((item) => {
              const lineTotal = roundUsd(item.unit_price_usd * item.quantity);
              const previewOpen = expandedPreviewId === item.id;
              const filledEntries = Object.entries(item.form_data).filter(
                ([, val]) => val.trim().length > 0
              );

              return (
                <div
                  key={item.id}
                  data-testid="cart-item"
                  className="rounded-2xl border border-[#EEEEEE] bg-white p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <h2 className="text-base font-semibold text-[#171717]">
                        {item.product_name}
                      </h2>
                      <p className="text-xs text-[#737373] tabular-nums">
                        {formatUsd(item.unit_price_usd)} per check ·{" "}
                        {filledEntries.length} detail fields captured
                      </p>
                    </div>
                    <p className="text-base font-semibold text-[#171717] tabular-nums">
                      {formatUsd(lineTotal)}
                    </p>
                  </div>

                  {/* Submitted key details summary */}
                  {filledEntries.length > 0 && (
                    <div className="rounded-xl bg-neutral-50/80 border border-[#EEEEEE] px-3.5 py-2.5 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                      {filledEntries.slice(0, 6).map(([key, val]) => (
                        <div key={key} className="truncate">
                          <span className="text-[#737373] capitalize">
                            {key.replace(/_/g, " ")}:{" "}
                          </span>
                          <span className="font-medium text-[#171717]">
                            {val}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Actions row */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EEEEEE]">
                    <div className="flex items-center gap-2">
                      <label
                        htmlFor={`qty-${item.id}`}
                        className="text-xs text-[#737373]"
                      >
                        Qty
                      </label>
                      <select
                        id={`qty-${item.id}`}
                        value={item.quantity}
                        onChange={(e) =>
                          updateQuantity(item.id, Number(e.target.value))
                        }
                        className="h-9 rounded-lg border border-[#EEEEEE] bg-white px-2.5 text-xs font-medium text-[#171717]"
                      >
                        {item.quantity_options.map((q) => (
                          <option key={q} value={q}>
                            {q}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedPreviewId(previewOpen ? null : item.id)
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-[#EEEEEE] px-2.5 h-9 text-xs font-medium text-[#171717] hover:bg-neutral-50"
                      >
                        {previewOpen ? "Hide Preview" : "View Preview"}
                        {previewOpen ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/products/${item.product_slug}?edit=${encodeURIComponent(
                          item.id
                        )}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#EEEEEE] px-2.5 h-9 text-xs font-medium text-[#171717] hover:bg-neutral-50"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#EEEEEE] px-2.5 h-9 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>

                  {previewOpen && (
                    <div className="pt-2">
                      <CheckLivePreview
                        layout={item.preview_layout}
                        productName={item.product_name}
                        quantity={item.quantity}
                        formData={item.form_data}
                        compact
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Summary panel */}
          <aside className="lg:col-span-4 rounded-2xl border border-[#EEEEEE] bg-white p-6 space-y-5 lg:sticky lg:top-24">
            <h2 className="text-base font-semibold text-[#171717]">
              Order Summary
            </h2>
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#737373]">Subtotal (USD)</span>
                <span className="font-semibold text-[#171717] tabular-nums">
                  {formatUsd(subtotalUsd)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#737373]">Delivery</span>
                <span className="text-xs text-[#737373]">
                  Calculated at next step
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-[#D9E7FA]/40 border border-[#D9E7FA] p-3.5 text-xs text-[#1D437A] leading-relaxed">
              Your USD total is converted to NGN at Checkly&apos;s current rate
              before Flutterwave checkout.
            </div>

            <Link
              href="/checkout"
              className="hidden sm:inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#171717] px-5 py-3 text-sm font-medium text-white hover:bg-neutral-800 transition-colors"
            >
              Proceed to Checkout
              <ArrowRight className="h-4 w-4" />
            </Link>
          </aside>
        </div>
      )}

      {/* Mobile sticky Proceed button */}
      {items.length > 0 && (
        <div className="sm:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#EEEEEE] bg-white/95 backdrop-blur px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] text-[#737373]">Subtotal</p>
              <p className="text-base font-semibold text-[#171717] tabular-nums">
                {formatUsd(subtotalUsd)}
              </p>
            </div>
            <Link
              href="/checkout"
              className="flex-1 max-w-[220px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#171717] px-5 py-3 text-sm font-medium text-white"
            >
              Checkout
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
