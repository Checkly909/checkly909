"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, ChevronDown, Eye, RotateCcw, ShoppingBag } from "lucide-react";
import { CheckLivePreview } from "@/components/preview/CheckLivePreview";
import { OrderSteps } from "@/components/orders/OrderSteps";
import { useCart } from "@/components/providers/CartProvider";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Fieldset, FormField, fieldClass } from "@/components/ui/Field";
import { formatUsd, roundUsd } from "@/lib/currency/converter";
import { MAX_QUANTITY_CHIPS, defaultQuantity, quantityLabel } from "@/lib/catalog/quantity";
import { validateProductForm } from "@/lib/validation/forms";
import type { Product, ProductFormField } from "@/types/checkly";
import { cn } from "@/lib/utils";

interface ProductOrderExperienceProps {
  product: Product;
  allProducts: Product[];
}

const FORM_ID = "check-order-form";
const WIDE_FIELD_KEYS = ["address", "city", "region", "street"];

/** Quantity as chips (or a dropdown when the admin allows many values). */
function QuantityPicker({
  options,
  value,
  unitPrice,
  error,
  onChange,
}: {
  options: number[];
  value: number;
  unitPrice: number;
  error?: string;
  onChange: (quantity: number) => void;
}) {
  const label = quantityLabel(options);
  const describe = (quantity: number) =>
    `${quantity} ${quantity === 1 ? "check" : "checks"} — ${formatUsd(roundUsd(unitPrice * quantity))}`;

  if (options.length > MAX_QUANTITY_CHIPS) {
    return (
      <FormField id="field-quantity" label={label} error={error} required>
        <select
          id="field-quantity"
          name="quantity"
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
          className={fieldClass()}
        >
          {options.map((option) => (
            <option key={option} value={option}>
              {describe(option)}
            </option>
          ))}
        </select>
      </FormField>
    );
  }

  return (
    <div data-invalid={error ? "true" : undefined}>
      <p id="field-quantity-label" className="text-sm font-medium text-ink">
        {label}
        <span className="ml-0.5 text-ink-faint" aria-hidden="true">
          {" "}
          *
        </span>
      </p>
      <div
        id="field-quantity"
        role="radiogroup"
        aria-labelledby="field-quantity-label"
        aria-describedby={error ? "field-quantity-error" : "field-quantity-hint"}
        className="mt-2 flex flex-wrap gap-2"
      >
        {options.map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={option === value}
            data-testid={`quantity-${option}`}
            onClick={() => onChange(option)}
            className="choice tabular min-w-[3.25rem] px-4"
          >
            {option}
          </button>
        ))}
      </div>
      {error ? (
        <p id="field-quantity-error" role="alert" className="mt-2 text-xs font-medium text-red-600">
          {error}
        </p>
      ) : (
        <p id="field-quantity-hint" className="mt-2 text-xs leading-relaxed text-ink-soft">
          {formatUsd(unitPrice)} per check
        </p>
      )}
    </div>
  );
}

/** One question from the admin-defined form, wired to the live preview. */
function DetailField({
  field,
  value,
  error,
  wide,
  onChange,
  onFocus,
}: {
  field: ProductFormField;
  value: string;
  error?: string;
  wide: boolean;
  onChange: (value: string) => void;
  onFocus: () => void;
}) {
  const inputId = `field-${field.field_key}`;
  const invalid = Boolean(error);

  return (
    <FormField
      id={inputId}
      label={field.label}
      hint={field.helper_text ?? undefined}
      error={error}
      required={field.is_required}
      optional={!field.is_required}
      className={cn(wide && "sm:col-span-2")}
    >
      {field.field_type === "select" ? (
        <select
          id={inputId}
          name={field.field_key}
          value={value}
          onFocus={onFocus}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={invalid}
          className={fieldClass()}
        >
          <option value="">Select an option</option>
          {(field.options ?? []).map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      ) : field.field_type === "textarea" ? (
        <textarea
          id={inputId}
          name={field.field_key}
          rows={3}
          value={value}
          placeholder={field.placeholder ?? undefined}
          onFocus={onFocus}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={invalid}
          className={fieldClass()}
        />
      ) : (
        <div className="relative">
          {field.field_type === "currency" && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-ink-soft"
            >
              $
            </span>
          )}
          <input
            id={inputId}
            name={field.field_key}
            type={field.field_type === "date" ? "date" : "text"}
            inputMode={
              field.field_type === "currency" || field.field_type === "number" ? "decimal" : "text"
            }
            value={value}
            placeholder={field.placeholder ?? undefined}
            onFocus={onFocus}
            onChange={(event) => onChange(event.target.value)}
            aria-invalid={invalid}
            className={fieldClass(
              cn(
                field.field_type === "currency" && "pl-8 tabular-nums",
                field.field_type === "number" && "tabular-nums"
              )
            )}
          />
        </div>
      )}
    </FormField>
  );
}

export function ProductOrderExperience({ product, allProducts }: ProductOrderExperienceProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editCartId = searchParams.get("edit");
  const { items, addItem, updateItem, notify } = useCart();
  const previewRef = useRef<HTMLDivElement>(null);

  const draftKey = `checkly_draft_${product.slug}`;
  const quantityOptions = product.quantity_options;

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
            quantityOptions.includes(parsed.quantity)
          ) {
            return parsed.quantity;
          }
        }
      } catch {
        // ignore
      }
    }
    return defaultQuantity(quantityOptions);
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
          const parsed = JSON.parse(raw) as { formData?: Record<string, string> };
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
  /** The printable area the customer is typing into, lit up on the check. */
  const [activeSlot, setActiveSlot] = useState<string | null>(null);

  // Persist draft in sessionStorage on every edit so Back navigation never loses input
  useEffect(() => {
    if (editCartId || typeof window === "undefined") return;
    try {
      window.sessionStorage.setItem(draftKey, JSON.stringify({ quantity, formData }));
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
  const quantityText = quantityLabel(quantityOptions);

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
    setQuantity(defaultQuantity(quantityOptions));
    setErrors({});
    setActiveSlot(null);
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
      quantity_options: quantityOptions,
      form_data: formData,
    });

    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(draftKey);
    }
    router.push("/cart");
  };

  const showMobilePreview = () => {
    setMobilePreviewOpen(true);
    requestAnimationFrame(() => {
      previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const actionLabel = editCartId ? "Save Changes" : "Add to Cart";

  return (
    <div className="pb-28 lg:pb-16">
      {/* Step 1: switch between check types without leaving the page */}
      <div className="border-b border-line bg-white/80">
        <div className="container-page flex items-center justify-between gap-4 py-3">
          <Link
            href="/products"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-1 py-1 text-sm text-ink-soft transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">All checks</span>
            <span className="sr-only sm:hidden">Back to all checks</span>
          </Link>

          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            {allProducts.map((candidate) => {
              const active = candidate.slug === product.slug;
              return (
                <Link
                  key={candidate.slug}
                  href={`/products/${candidate.slug}`}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "choice whitespace-nowrap px-3.5 text-xs sm:px-4 sm:text-sm",
                    !active && "border-transparent text-ink-soft hover:border-line"
                  )}
                >
                  {candidate.name}
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      <div className="container-page pt-7 sm:pt-9">
        <OrderSteps current={["details", "preview", "quantity"]} />

        <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2.5">
            <p className="eyebrow">Customize Your Check</p>
            <h1 className="display text-balance text-4xl leading-[1.05] text-ink sm:text-5xl">
              {product.name}
            </h1>
            <p className="max-w-2xl text-pretty text-sm leading-relaxed text-ink-soft sm:text-base">
              {product.instructions || product.short_description}
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={handleReset} className="shrink-0 self-start sm:self-auto">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </Button>
        </div>

        {/* Phone: the check folds away while typing, one tap brings it back */}
        <div ref={previewRef} className="mt-6 scroll-mt-24 lg:hidden">
          <button
            type="button"
            onClick={() => setMobilePreviewOpen((prev) => !prev)}
            aria-expanded={mobilePreviewOpen}
            aria-controls="mobile-live-preview"
            className="flex w-full items-center justify-between rounded-2xl border border-line bg-canvas px-4 py-3 text-sm font-semibold text-ink"
          >
            <span className="inline-flex items-center gap-2">
              <Eye className="h-4 w-4 text-ink-soft" aria-hidden="true" />
              Live preview
            </span>
            <ChevronDown
              className={cn("h-4 w-4 text-ink-soft transition-transform", mobilePreviewOpen && "rotate-180")}
              aria-hidden="true"
            />
          </button>
          {mobilePreviewOpen && (
            <div id="mobile-live-preview" className="mt-3">
              <CheckLivePreview
                layout={product.preview_layout}
                productName={product.name}
                quantity={quantity}
                formData={formData}
                fields={product.fields}
                activeSlot={activeSlot}
                compact
                zoomable
              />
            </div>
          )}
        </div>

        {/* Desktop: the form on the left, the check pinned on the right */}
        <div className="mt-8 grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
          <form id={FORM_ID} onSubmit={handleSubmit} noValidate className="space-y-5 lg:col-span-6">
            {sections.map(([sectionName, sectionFields], index) => (
              <Fieldset
                key={sectionName}
                title={sectionName}
                step={`0${index + 1}`}
                description="These details are printed on your check."
              >
                <div className="grid gap-5 sm:grid-cols-2">
                  {sectionFields.map((field) => (
                    <DetailField
                      key={field.field_key}
                      field={field}
                      value={formData[field.field_key] ?? ""}
                      error={errors[field.field_key]}
                      wide={
                        field.field_type === "textarea" ||
                        field.field_type === "address" ||
                        WIDE_FIELD_KEYS.some((part) => field.field_key.includes(part))
                      }
                      onChange={(value) => handleFieldChange(field.field_key, value)}
                      onFocus={() => setActiveSlot(field.preview_slot || null)}
                    />
                  ))}
                </div>
              </Fieldset>
            ))}

            <Fieldset
              title={quantityText}
              step={`0${sections.length + 1}`}
              description="Choose how many checks to order."
            >
              <QuantityPicker
                options={quantityOptions}
                value={quantity}
                unitPrice={product.price_usd}
                error={errors.quantity}
                onChange={setQuantity}
              />
            </Fieldset>

            <div className="hidden items-center justify-between gap-4 pt-2 lg:flex">
              <ButtonLink href="/products" variant="ghost">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back
              </ButtonLink>
              <Button type="submit" size="lg">
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                {editCartId ? "Save Changes" : "Add to Cart"}
              </Button>
            </div>
          </form>

          <aside className="hidden space-y-4 lg:col-span-6 lg:sticky lg:top-24 lg:block">
            <CheckLivePreview
              layout={product.preview_layout}
              productName={product.name}
              quantity={quantity}
              formData={formData}
              fields={product.fields}
              activeSlot={activeSlot}
              zoomable
            />

            <div className="panel flex items-center justify-between gap-4 p-5">
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wider text-ink-soft">
                  Item subtotal (USD)
                </p>
                <p
                  data-testid="item-subtotal"
                  className="tabular mt-1 text-2xl font-semibold tracking-tight text-ink"
                >
                  {formatUsd(lineTotalUsd)}
                </p>
                <p className="mt-0.5 text-xs text-ink-soft">
                  Converted to NGN transparently at checkout
                </p>
              </div>
              <Button type="submit" form={FORM_ID} className="btn-arrow">
                {actionLabel}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </aside>
        </div>
      </div>

      {/* Phone: subtotal and the next action stay within reach of the thumb */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-[76rem] items-center gap-3">
          <button
            type="button"
            onClick={showMobilePreview}
            aria-label="Show live preview"
            className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-line-strong bg-white text-ink transition-colors hover:bg-canvas"
          >
            <Eye className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-soft">Subtotal (USD)</p>
            <p data-testid="item-subtotal-mobile" className="tabular text-lg font-semibold text-ink">
              {formatUsd(lineTotalUsd)}
            </p>
          </div>
          <Button type="submit" form={FORM_ID} className="max-w-[230px] flex-1">
            {editCartId ? "Save Item" : "Add to Cart"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
