"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Eye,
  RotateCcw,
  ShoppingBag,
  AlertCircle,
} from "lucide-react";
import { CheckLivePreview } from "@/components/preview/CheckLivePreview";
import { useCart } from "@/components/providers/CartProvider";
import { formatUsd, roundUsd } from "@/lib/currency/converter";
import { validateProductForm } from "@/lib/validation/forms";
import type { Product, ProductFormField } from "@/types/checkly";

interface ProductOrderExperienceProps {
  product: Product;
  allProducts: Product[];
}

export function ProductOrderExperience({
  product,
  allProducts,
}: ProductOrderExperienceProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editCartId = searchParams.get("edit");
  const { items, addItem, updateItem, notify } = useCart();

  const draftKey = `checkly_draft_${product.slug}`;

  const [quantity, setQuantity] = useState<number>(() => {
    if (editCartId) {
      const existing = items.find((i) => i.id === editCartId);
      if (existing && existing.product_slug === product.slug) {
        return existing.quantity;
      }
    }
    if (typeof window !== "undefined") {
      try {
        const raw = window.sessionStorage.getItem(draftKey);
        if (raw) {
          const parsed = JSON.parse(raw) as { quantity?: number };
          if (
            typeof parsed.quantity === "number" &&
            product.quantity_options.includes(parsed.quantity)
          ) {
            return parsed.quantity;
          }
        }
      } catch {
        // ignore
      }
    }
    return product.quantity_options[0] ?? 2;
  });

  const [formData, setFormData] = useState<Record<string, string>>(() => {
    if (editCartId) {
      const existing = items.find((i) => i.id === editCartId);
      if (existing && existing.product_slug === product.slug) {
        return existing.form_data;
      }
    }
    if (typeof window !== "undefined") {
      try {
        const raw = window.sessionStorage.getItem(draftKey);
        if (raw) {
          const parsed = JSON.parse(raw) as {
            formData?: Record<string, string>;
          };
          if (parsed.formData && typeof parsed.formData === "object") {
            return parsed.formData;
          }
        }
      } catch {
        // ignore
      }
    }
    return {};
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(true);

  // Persist draft in sessionStorage on every edit so Back navigation never loses input
  useEffect(() => {
    if (editCartId || typeof window === "undefined") return;
    try {
      window.sessionStorage.setItem(
        draftKey,
        JSON.stringify({ quantity, formData })
      );
    } catch {
      // Ignore quota issues
    }
  }, [draftKey, editCartId, formData, quantity]);

  const sections = useMemo(() => {
    const map = new Map<string, ProductFormField[]>();
    const active = product.fields
      .filter((f) => f.is_active)
      .sort((a, b) => a.sort_order - b.sort_order);

    for (const field of active) {
      const list = map.get(field.section) ?? [];
      list.push(field);
      map.set(field.section, list);
    }
    return Array.from(map.entries());
  }, [product.fields]);

  const lineTotalUsd = useMemo(
    () => roundUsd(product.price_usd * quantity),
    [product.price_usd, quantity]
  );

  const handleFieldChange = (fieldKey: string, value: string) => {
    setFormData((prev) => ({ ...prev, [fieldKey]: value }));
    if (errors[fieldKey]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[fieldKey];
        return next;
      });
    }
  };

  const handleReset = () => {
    setFormData({});
    setQuantity(product.quantity_options[0] ?? 2);
    setErrors({});
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(draftKey);
    }
    notify("info", "Form cleared.");
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const validation = validateProductForm(product, quantity, formData);
    if (!validation.valid) {
      setErrors(validation.errors);
      notify("error", "Please complete the highlighted required fields.");
      // Scroll first error into view cleanly
      const firstKey = Object.keys(validation.errors)[0];
      if (firstKey) {
        const el = document.getElementById(`field-${firstKey}`);
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }

    if (editCartId) {
      updateItem(editCartId, { quantity, form_data: formData });
      router.push("/cart");
      return;
    }

    addItem({
      product_id: product.id,
      product_slug: product.slug,
      product_name: product.name,
      product_category: product.category,
      preview_layout: product.preview_layout,
      unit_price_usd: product.price_usd,
      quantity,
      quantity_options: product.quantity_options,
      form_data: formData,
    });

    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(draftKey);
    }
    router.push("/cart");
  };

  return (
    <div className="bg-white pb-28 lg:pb-16">
      {/* Top category tab bar (checkethical-inspired quick format switcher) */}
      <div className="border-b border-[#EEEEEE] bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 text-sm text-[#737373] hover:text-[#171717] shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">All Products</span>
            <span className="sm:hidden">Back</span>
          </Link>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {allProducts.map((p) => {
              const active = p.slug === product.slug;
              return (
                <Link
                  key={p.slug}
                  href={`/products/${p.slug}`}
                  className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "bg-[#171717] text-white"
                      : "text-[#737373] hover:bg-neutral-100 hover:text-[#171717]"
                  }`}
                >
                  {p.name}
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-8">
        {/* Heading & Instructions */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#EEEEEE]">
          <div className="space-y-1.5 max-w-2xl">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#171717]">
              {product.name}
            </h1>
            <p className="text-sm text-[#737373] leading-relaxed">
              {product.instructions || product.short_description}
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#EEEEEE] px-3 py-2 text-xs font-medium text-[#737373] hover:text-[#171717] hover:bg-neutral-50 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>

        {/* Mobile collapsible live preview */}
        <div className="lg:hidden mt-6">
          <button
            type="button"
            onClick={() => setMobilePreviewOpen((prev) => !prev)}
            className="w-full flex items-center justify-between rounded-xl border border-[#EEEEEE] bg-neutral-50/70 px-4 py-3 text-sm font-medium text-[#171717]"
            aria-expanded={mobilePreviewOpen}
          >
            <span className="inline-flex items-center gap-2">
              <Eye className="h-4 w-4 text-[#737373]" />
              Live Informational Preview
            </span>
            {mobilePreviewOpen ? (
              <ChevronUp className="h-4 w-4 text-[#737373]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#737373]" />
            )}
          </button>
          {mobilePreviewOpen && (
            <div className="mt-3">
              <CheckLivePreview
                layout={product.preview_layout}
                productName={product.name}
                quantity={quantity}
                formData={formData}
                fields={product.fields}
                compact
              />
            </div>
          )}
        </div>

        {/* Desktop split layout: Form left, sticky Live Preview right */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="lg:col-span-6 space-y-8"
          >
            {/* Quantity Selector */}
            <div className="rounded-2xl border border-[#EEEEEE] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="field-quantity"
                  className="text-sm font-semibold text-[#171717]"
                >
                  Quantity
                </label>
                <span className="text-xs text-[#737373] tabular-nums">
                  {formatUsd(product.price_usd)} per unit
                </span>
              </div>
              <select
                id="field-quantity"
                name="quantity"
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="w-full h-11 rounded-xl border border-[#EEEEEE] bg-white px-3.5 text-sm text-[#171717] focus:border-[#171717]"
              >
                {product.quantity_options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt} {opt === 1 ? "Check" : "Checks"} —{" "}
                    {formatUsd(roundUsd(product.price_usd * opt))}
                  </option>
                ))}
              </select>
              {errors.quantity && (
                <p className="text-xs text-red-600 flex items-center gap-1">
                  <AlertCircle className="h-3.5 w-3.5" />
                  {errors.quantity}
                </p>
              )}
            </div>

            {/* Dynamic field sections */}
            {sections.map(([sectionName, sectionFields]) => (
              <fieldset key={sectionName} className="space-y-4">
                <legend className="text-xs font-semibold uppercase tracking-wider text-[#737373] pb-2 border-b border-[#EEEEEE] w-full">
                  {sectionName}
                </legend>
                <div className="space-y-4">
                  {sectionFields.map((field) => {
                    const value = formData[field.field_key] ?? "";
                    const errorMsg = errors[field.field_key];
                    const inputId = `field-${field.field_key}`;

                    return (
                      <div key={field.field_key} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor={inputId}
                            className="text-sm font-medium text-[#171717]"
                          >
                            {field.label}
                          </label>
                          <span className="text-[11px] text-[#737373]">
                            {field.is_required ? "Required" : "Optional"}
                          </span>
                        </div>

                        {field.field_type === "select" ? (
                          <select
                            id={inputId}
                            name={field.field_key}
                            value={value}
                            onChange={(e) =>
                              handleFieldChange(field.field_key, e.target.value)
                            }
                            aria-invalid={Boolean(errorMsg)}
                            className={`w-full h-11 rounded-xl border px-3.5 text-sm bg-white text-[#171717] ${
                              errorMsg
                                ? "border-red-400"
                                : "border-[#EEEEEE] focus:border-[#171717]"
                            }`}
                          >
                            <option value="">Select an option</option>
                            {(field.options ?? []).map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : field.field_type === "textarea" ? (
                          <textarea
                            id={inputId}
                            name={field.field_key}
                            rows={3}
                            value={value}
                            placeholder={field.placeholder}
                            onChange={(e) =>
                              handleFieldChange(field.field_key, e.target.value)
                            }
                            aria-invalid={Boolean(errorMsg)}
                            className={`w-full rounded-xl border px-3.5 py-2.5 text-sm bg-white text-[#171717] placeholder:text-neutral-400 ${
                              errorMsg
                                ? "border-red-400"
                                : "border-[#EEEEEE] focus:border-[#171717]"
                            }`}
                          />
                        ) : (
                          <div className="relative">
                            {field.field_type === "currency" && (
                              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#737373]">
                                $
                              </span>
                            )}
                            <input
                              id={inputId}
                              name={field.field_key}
                              type={
                                field.field_type === "date"
                                  ? "date"
                                  : "text"
                              }
                              inputMode={
                                field.field_type === "currency"
                                  ? "decimal"
                                  : field.field_type === "number"
                                  ? "numeric"
                                  : "text"
                              }
                              value={value}
                              placeholder={field.placeholder}
                              onChange={(e) =>
                                handleFieldChange(
                                  field.field_key,
                                  e.target.value
                                )
                              }
                              aria-invalid={Boolean(errorMsg)}
                              className={`w-full h-11 rounded-xl border text-sm bg-white text-[#171717] placeholder:text-neutral-400 ${
                                field.field_type === "currency"
                                  ? "pl-8 pr-3.5 tabular-nums"
                                  : "px-3.5"
                              } ${
                                errorMsg
                                  ? "border-red-400"
                                  : "border-[#EEEEEE] focus:border-[#171717]"
                              }`}
                            />
                          </div>
                        )}

                        {errorMsg ? (
                          <p
                            role="alert"
                            className="text-xs text-red-600 flex items-center gap-1"
                          >
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                            {errorMsg}
                          </p>
                        ) : (
                          field.helper_text && (
                            <p className="text-xs text-[#737373]">
                              {field.helper_text}
                            </p>
                          )
                        )}
                      </div>
                    );
                  })}
                </div>
              </fieldset>
            ))}

            {/* Desktop Back / Continue buttons */}
            <div className="hidden lg:flex items-center justify-between pt-4 border-t border-[#EEEEEE]">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 rounded-xl border border-[#EEEEEE] px-5 py-3 text-sm font-medium text-[#171717] hover:bg-neutral-50 transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </Link>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-[#171717] px-6 py-3 text-sm font-medium text-white hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <ShoppingBag className="h-4 w-4" />
                {editCartId ? "Update Cart Item" : "Continue to Cart"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>

          {/* Desktop sticky Live Preview + Summary */}
          <aside className="hidden lg:block lg:col-span-6 lg:sticky lg:top-24 space-y-4">
            <CheckLivePreview
              layout={product.preview_layout}
              productName={product.name}
              quantity={quantity}
              formData={formData}
              fields={product.fields}
            />

            <div className="rounded-2xl border border-[#EEEEEE] bg-white p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-[#737373]">Item Subtotal (USD)</p>
                <p className="text-xl font-semibold text-[#171717] tabular-nums">
                  {formatUsd(lineTotalUsd)}
                </p>
                <p className="text-xs text-[#737373] mt-0.5">
                  Converted to NGN transparently at checkout
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleSubmit()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#171717] px-5 py-3 text-sm font-medium text-white hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                {editCartId ? "Save Changes" : "Add to Cart"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </aside>
        </div>
      </div>

      {/* Mobile sticky bottom Continue bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#EEEEEE] bg-white/95 backdrop-blur px-4 py-3">
        <div className="mx-auto max-w-6xl flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] text-[#737373]">Subtotal (USD)</p>
            <p className="text-base font-semibold text-[#171717] tabular-nums">
              {formatUsd(lineTotalUsd)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleSubmit()}
            className="flex-1 max-w-[220px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#171717] px-5 py-3 text-sm font-medium text-white active:bg-neutral-800"
          >
            {editCartId ? "Save Item" : "Continue"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
