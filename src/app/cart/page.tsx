"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, Eye, Pencil, ShoppingBag, Trash2 } from "lucide-react";
import { OrderSteps } from "@/components/orders/OrderSteps";
import { useCart } from "@/components/providers/CartProvider";
import { CheckDocument, CheckLivePreview } from "@/components/preview/CheckLivePreview";
import { Button, ButtonLink } from "@/components/ui/Button";
import { formatUsd, roundUsd } from "@/lib/currency/converter";

export default function CartPage() {
  const { items, hydrated, subtotalUsd, updateQuantity, removeItem } = useCart();
  const [expandedPreviewId, setExpandedPreviewId] = useState<string | null>(null);

  if (!hydrated) {
    return (
      <div className="container-page space-y-4 py-12">
        <div className="skeleton h-10 w-48" />
        <div className="skeleton h-40 w-full" />
        <div className="skeleton h-40 w-full" />
      </div>
    );
  }

  const itemCountLabel = `${items.length} ${items.length === 1 ? "check line" : "check lines"} ready for checkout`;

  return (
    <div className="container-page pb-28 py-10 sm:pb-16 sm:py-14">
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="eyebrow">Step 5 of 8</p>
            <h1 className="display text-4xl leading-[1.05] text-ink sm:text-5xl">Your cart</h1>
            <p className="text-sm text-ink-soft">
              {items.length === 0 ? "Your Checkly cart is currently empty." : itemCountLabel}
            </p>
          </div>
          <Link href="/products" className="link-underline text-sm font-semibold text-ink">
            Customize another check
          </Link>
        </div>
        <OrderSteps current={["cart"]} />
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-[54%_46%_44%_56%/47%_56%_44%_53%] bg-canvas text-ink-soft">
            <ShoppingBag className="h-7 w-7" aria-hidden="true" />
          </span>
          <h2 className="display mt-6 text-3xl text-ink">No checks in your cart yet</h2>
          <p className="mt-3 max-w-sm text-pretty text-sm leading-relaxed text-ink-soft">
            Pick a check type, enter your details and preview it live before adding it here.
          </p>
          <ButtonLink href="/products" className="btn-arrow mt-8">
            Customize Your Check
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </ButtonLink>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {items.map((item) => {
              const lineTotal = roundUsd(item.unit_price_usd * item.quantity);
              const previewOpen = expandedPreviewId === item.id;
              const filledEntries = Object.entries(item.form_data).filter(
                ([, val]) => val.trim().length > 0
              );
              const quantityId = `qty-${item.id}`;

              return (
                <article key={item.id} data-testid="cart-item" className="panel overflow-hidden">
                  <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-[12.5rem_1fr] sm:gap-6 sm:p-6 lg:grid-cols-[15rem_1fr]">
                    {/* The customer's own check as a thumbnail */}
                    <div
                      aria-hidden="true"
                      className="check-scaler check-thumb w-full [--check-shadow:var(--shadow-paper)]"
                    >
                      <CheckDocument
                        layout={item.preview_layout}
                        formData={item.form_data}
                        decorative
                      />
                    </div>

                    <div className="min-w-0 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h2 className="text-lg font-semibold tracking-tight text-ink">
                            {item.product_name}
                          </h2>
                          <p className="tabular mt-0.5 text-xs text-ink-soft">
                            {formatUsd(item.unit_price_usd)} per check ·{" "}
                            {filledEntries.length}{" "}
                            {filledEntries.length === 1 ? "detail" : "details"} captured
                          </p>
                        </div>
                        <p
                          data-testid={`cart-line-total-${item.id}`}
                          className="display text-2xl leading-none text-ink"
                        >
                          {formatUsd(lineTotal)}
                        </p>
                      </div>

                      {filledEntries.length > 0 && (
                        <dl className="grid grid-cols-1 gap-x-4 gap-y-1.5 rounded-2xl border border-line bg-canvas/70 px-4 py-3 text-xs sm:grid-cols-2">
                          {filledEntries.slice(0, 6).map(([key, val]) => (
                            <div key={key} className="truncate">
                              <dt className="inline capitalize text-ink-soft">
                                {key.replace(/_/g, " ")}:{" "}
                              </dt>
                              <dd className="inline font-medium text-ink">{val}</dd>
                            </div>
                          ))}
                        </dl>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <label htmlFor={quantityId} className="text-xs font-medium text-ink-soft">
                            Quantity
                          </label>
                          <select
                            id={quantityId}
                            value={item.quantity}
                            aria-label={`Quantity for ${item.product_name}`}
                            onChange={(e) => updateQuantity(item.id, Number(e.target.value))}
                            className="field w-auto min-w-[5.5rem] py-2"
                          >
                            {item.quantity_options.map((q) => (
                              <option key={q} value={q}>
                                {q}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            aria-expanded={previewOpen}
                            onClick={() => setExpandedPreviewId(previewOpen ? null : item.id)}
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            {previewOpen ? "Hide preview" : "Preview"}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeItem(item.id)}
                            aria-label={`Remove ${item.product_name} from cart`}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Remove
                          </Button>
                          <ButtonLink
                            href={`/products/${item.product_slug}?edit=${encodeURIComponent(item.id)}`}
                            variant="ghost"
                            size="sm"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </ButtonLink>
                        </div>
                      </div>
                    </div>
                  </div>

                  {previewOpen && (
                    <div className="border-t border-line p-4 sm:p-5" data-testid="cart-item-preview">
                      <CheckLivePreview
                        layout={item.preview_layout}
                        productName={item.product_name}
                        quantity={item.quantity}
                        formData={item.form_data}
                        compact
                        zoomable
                      />
                      <p className="flex items-center gap-1.5 px-1 pt-3 text-xs text-ink-soft">
                        <ChevronDown className="h-3.5 w-3.5 rotate-180" aria-hidden="true" />
                        Preview only. To change the printed details, use Edit.
                      </p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <aside className="panel space-y-5 p-5 sm:p-6 lg:sticky lg:top-24 lg:col-span-4">
            <h2 className="display text-2xl text-ink">Order summary</h2>
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-ink-soft">Subtotal (USD)</span>
                <span className="tabular font-semibold text-ink">{formatUsd(subtotalUsd)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-soft">Delivery</span>
                <span className="text-xs text-ink-soft">Calculated at the next step</span>
              </div>
            </div>

            <div className="rounded-2xl border border-sky-line bg-sky/50 p-4 text-xs leading-relaxed text-sky-ink">
              Your USD total is converted to Naira at Checkly&apos;s current rate before you pay
              with Flutterwave.
            </div>

            <ButtonLink href="/checkout" size="lg" className="btn-arrow hidden w-full sm:inline-flex">
              Continue to checkout
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </ButtonLink>
          </aside>
        </div>
      )}

      {/* Phone: checkout stays within reach of the thumb */}
      {items.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 py-3 backdrop-blur sm:hidden">
          <div className="mx-auto flex max-w-[76rem] items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-ink-soft">
                Subtotal
              </p>
              <p className="tabular text-base font-semibold text-ink">{formatUsd(subtotalUsd)}</p>
            </div>
            <ButtonLink href="/checkout" className="max-w-[230px] flex-1">
              Checkout
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </ButtonLink>
          </div>
        </div>
      )}
    </div>
  );
}
