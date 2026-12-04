"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, Check, CheckCircle2, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/Section";
import { formatUsd } from "@/lib/currency/converter";
import {
  DEFAULT_QUANTITY_OPTIONS,
  MAX_QUANTITY,
  MIN_QUANTITY,
  detectQuantityMode,
  parseQuantityList,
  quantityLabel,
  rangeToOptions,
} from "@/lib/catalog/quantity";
import type {
  FieldType,
  PreviewLayout,
  Product,
  ProductCategory,
  ProductFormField,
} from "@/types/checkly";
import { cn } from "@/lib/utils";

type QuantityMode = "range" | "custom";

function toInt(raw: string): number {
  const value = Number.parseInt(raw, 10);
  return Number.isFinite(value) ? value : Number.NaN;
}

/** Min / max inputs, or a list of specific quantities — whatever suits the check type. */
function QuantityRuleEditor({
  mode,
  onModeChange,
  min,
  max,
  onMinChange,
  onMaxChange,
  list,
  onListChange,
}: {
  mode: QuantityMode;
  onModeChange: (mode: QuantityMode) => void;
  min: string;
  max: string;
  onMinChange: (value: string) => void;
  onMaxChange: (value: string) => void;
  list: string;
  onListChange: (value: string) => void;
}) {
  const options =
    mode === "range" ? rangeToOptions(toInt(min), toInt(max)) : parseQuantityList(list);
  const rangeError =
    mode === "range" &&
    (toInt(min) < MIN_QUANTITY || toInt(max) > MAX_QUANTITY || toInt(max) < toInt(min));

  return (
    <div className="sheet p-5" data-testid="quantity-rule-editor">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold text-ink">Quantity rule</h3>
          <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
            Set per check type. Customers choose from exactly these quantities, and orders with
            any other quantity are rejected.
          </p>
        </div>
        <div role="radiogroup" aria-label="Quantity rule type" className="flex shrink-0 gap-1.5">
          {(
            [
              ["range", "Range (min–max)"],
              ["custom", "Specific quantities"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={mode === value}
              onClick={() => onModeChange(value)}
              className="choice px-3.5 py-1.5 text-xs"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {mode === "range" ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-[10rem_10rem]">
          <label className="block space-y-1.5 text-xs font-medium text-ink">
            Minimum quantity
            <input
              type="number"
              inputMode="numeric"
              min={MIN_QUANTITY}
              max={MAX_QUANTITY}
              value={min}
              onChange={(event) => onMinChange(event.target.value)}
              className="field tabular-nums"
            />
          </label>
          <label className="block space-y-1.5 text-xs font-medium text-ink">
            Maximum quantity
            <input
              type="number"
              inputMode="numeric"
              min={MIN_QUANTITY}
              max={MAX_QUANTITY}
              value={max}
              onChange={(event) => onMaxChange(event.target.value)}
              className="field tabular-nums"
            />
          </label>
        </div>
      ) : (
        <label className="mt-4 block space-y-1.5 text-xs font-medium text-ink">
          Allowed quantities (comma separated)
          <input
            type="text"
            value={list}
            onChange={(event) => onListChange(event.target.value)}
            placeholder="e.g. 1, 2, 3, 5"
            className="field"
          />
        </label>
      )}

      <div
        className={cn(
          "mt-4 rounded-2xl px-4 py-3 text-xs",
          options.length > 0 && !rangeError ? "bg-mint/60 text-mint-ink" : "bg-red-50 text-red-700"
        )}
      >
        {options.length > 0 && !rangeError ? (
          <>
            <span className="font-semibold">Customers will see:</span> {quantityLabel(options)}{" "}
            — {options.join(", ")}
          </>
        ) : (
          <>
            Enter a minimum and maximum between {MIN_QUANTITY} and {MAX_QUANTITY} (minimum first).
          </>
        )}
      </div>
    </div>
  );
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Editable state for selected product
  const [name, setName] = useState("");
  const [shortDesc, setShortDesc] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");
  const [priceUsd, setPriceUsd] = useState("20");
  const [previewLayout, setPreviewLayout] =
    useState<PreviewLayout>("personal-single");
  const [quantityMode, setQuantityMode] = useState<QuantityMode>("range");
  const [quantityMin, setQuantityMin] = useState("1");
  const [quantityMax, setQuantityMax] = useState("6");
  const [quantityList, setQuantityList] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [fields, setFields] = useState<ProductFormField[]>([]);

  // New product creation toggle
  const [creatingNew, setCreatingNew] = useState(false);
  const [newSlug, setNewSlug] = useState("");
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] =
    useState<ProductCategory>("cashiers_checks");
  const [newPrice, setNewPrice] = useState("25");

  const loadProducts = async (preferId?: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/products");
      const json = await res.json();
      const list: Product[] = json.products ?? [];
      setProducts(list);
      const target =
        list.find((p) => p.id === (preferId ?? selectedId)) ?? list[0] ?? null;
      if (target) {
        selectProduct(target);
      }
    } finally {
      setLoading(false);
    }
  };

  const selectProduct = (p: Product) => {
    setSelectedId(p.id);
    setName(p.name);
    setShortDesc(p.short_description);
    setDescription(p.description);
    setInstructions(p.instructions);
    setPriceUsd(String(p.price_usd));
    setPreviewLayout(p.preview_layout);
    setQuantityMode(detectQuantityMode(p.quantity_options));
    setQuantityMin(String(p.quantity_options[0] ?? MIN_QUANTITY));
    setQuantityMax(String(p.quantity_options[p.quantity_options.length - 1] ?? MIN_QUANTITY));
    setQuantityList(p.quantity_options.join(", "));
    setIsActive(p.is_active);
    setFields(p.fields ?? []);
    setFeedback(null);
  };

  useEffect(() => {
    let active = true;
    fetch("/api/admin/products")
      .then((res) => res.json())
      .then((json) => {
        if (!active) return;
        const list: Product[] = json.products ?? [];
        setProducts(list);
        if (list[0]) {
          selectProduct(list[0]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedProduct = products.find((p) => p.id === selectedId) ?? null;

  /** The list that will be saved for the product, per the admin's current inputs. */
  const resolveQuantityOptions = (): number[] =>
    quantityMode === "range"
      ? rangeToOptions(toInt(quantityMin), toInt(quantityMax))
      : parseQuantityList(quantityList);

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;

    const parsedQty = resolveQuantityOptions();
    if (parsedQty.length === 0) {
      setFeedback({
        type: "err",
        text: "Set a valid quantity rule before saving (between 1 and 99).",
      });
      return;
    }

    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/products/${selectedProduct.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          short_description: shortDesc.trim(),
          description: description.trim(),
          instructions: instructions.trim(),
          price_usd: Number.parseFloat(priceUsd) || 0,
          preview_layout: previewLayout,
          quantity_options: parsedQty,
          is_active: isActive,
          fields: fields.map((f, idx) => ({
            field_key: f.field_key.trim().toLowerCase().replace(/[^a-z0-9_]/g, "_"),
            label: f.label.trim(),
            field_type: f.field_type,
            section: f.section.trim() || "General Details",
            placeholder: f.placeholder || "",
            helper_text: f.helper_text || "",
            options: f.options ?? [],
            is_required: Boolean(f.is_required),
            preview_slot: f.preview_slot || "",
            sort_order: idx + 1,
            is_active: Boolean(f.is_active),
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error || "Update failed." });
      } else {
        setFeedback({
          type: "ok",
          text: "Saved. The storefront now uses these prices, quantities and form fields.",
        });
        await loadProducts(selectedProduct.id);
      }
    } catch {
      setFeedback({ type: "err", text: "Network error while saving." });
    } finally {
      setSaving(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: newSlug.trim().toLowerCase(),
          name: newName.trim(),
          category: newCategory,
          price_usd: Number.parseFloat(newPrice) || 20,
          preview_layout:
            newCategory === "business_checks"
              ? "business-voucher"
              : newCategory === "cashiers_checks"
              ? "cashiers-check"
              : newCategory === "bill_pay_checks"
              ? "bill-pay"
              : "personal-single",
          // New checks start at 1–6; the rule can be changed on its own afterwards.
          quantity_options: [...DEFAULT_QUANTITY_OPTIONS],
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json.error || "Could not create product.",
        });
      } else {
        setCreatingNew(false);
        setNewSlug("");
        setNewName("");
        setFeedback({ type: "ok", text: "Product created." });
        await loadProducts(json.product?.id);
      }
    } finally {
      setSaving(false);
    }
  };

  const addFormField = () => {
    if (!selectedProduct) return;
    setFields((prev) => [
      ...prev,
      {
        id: `temp-${Date.now()}`,
        product_id: selectedProduct.id,
        field_key: `custom_field_${prev.length + 1}`,
        label: "New Field",
        field_type: "text",
        section: "Additional Details",
        placeholder: "",
        helper_text: "",
        options: [],
        is_required: false,
        preview_slot: "",
        sort_order: prev.length + 1,
        is_active: true,
      },
    ]);
  };

  const updateField = (index: number, patch: Partial<ProductFormField>) =>
    setFields((prev) => prev.map((f, i) => (i === index ? { ...f, ...patch } : f)));

  const smallLabel = "block space-y-1.5 text-xs font-medium text-ink";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalog"
        title="Products"
        description="Set USD prices, availability, the quantity rule, the preview layout and the form fields for each check type."
        actions={
          <Button onClick={() => setCreatingNew((p) => !p)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Product
          </Button>
        }
      />

      {creatingNew && (
        <form onSubmit={handleCreateProduct} className="panel-soft space-y-4 p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-ink">Create a new check type</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className={smallLabel}>
              Product name
              <input
                type="text"
                required
                placeholder="Product Name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="field"
              />
            </label>
            <label className={smallLabel}>
              URL slug (lowercase, hyphens)
              <input
                type="text"
                required
                placeholder="slug-name"
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value)}
                className="field font-mono"
              />
            </label>
            <label className={smallLabel}>
              Category
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as ProductCategory)}
                className="field"
              >
                <option value="personal_single">Personal Single Checks</option>
                <option value="business_checks">Business Checks</option>
                <option value="cashiers_checks">Cashier&apos;s Checks</option>
                <option value="bill_pay_checks">Bill Pay Checks</option>
              </select>
            </label>
            <label className={smallLabel}>
              Unit price (USD)
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                className="field tabular-nums"
              />
            </label>
          </div>
          <p className="text-xs text-ink-soft">
            New checks start with a quantity rule of 1 to 6. Change it on the product page
            straight after creating.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Create Product
            </Button>
            <Button variant="ghost" onClick={() => setCreatingNew(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="skeleton h-64 w-full" />
      ) : (
        <div className="space-y-6">
          {/* Product selector */}
          <div className="no-scrollbar -mx-px flex gap-2 overflow-x-auto px-px pb-1">
            {products.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => selectProduct(p)}
                aria-pressed={p.id === selectedId}
                className="choice shrink-0 whitespace-nowrap text-xs"
              >
                {p.name} · {formatUsd(p.price_usd)}
                {!p.is_active ? " (Inactive)" : ""}
              </button>
            ))}
          </div>

          {selectedProduct && (
            <form onSubmit={handleSaveProduct} className="panel space-y-6 p-5 sm:p-7">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className={smallLabel}>
                  Product name
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="field"
                  />
                </label>
                <label className={smallLabel}>
                  Unit price (USD)
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={priceUsd}
                    onChange={(e) => setPriceUsd(e.target.value)}
                    className="field tabular-nums"
                  />
                </label>

                <label className={smallLabel}>
                  Preview layout
                  <select
                    value={previewLayout}
                    onChange={(e) => setPreviewLayout(e.target.value as PreviewLayout)}
                    className="field"
                  >
                    <option value="personal-single">Personal Single</option>
                    <option value="business-voucher">Business Voucher</option>
                    <option value="cashiers-check">Cashier&apos;s Check</option>
                    <option value="bill-pay">Bill Pay</option>
                  </select>
                </label>

                <div className="flex items-end pb-2.5">
                  <label className="flex items-center gap-2.5 text-sm text-ink">
                    <input
                      id="prod-active"
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="h-4 w-4 accent-[#171717]"
                    />
                    Product active and visible to customers
                  </label>
                </div>

                <label className={cn(smallLabel, "sm:col-span-2")}>
                  Short description
                  <input
                    type="text"
                    value={shortDesc}
                    onChange={(e) => setShortDesc(e.target.value)}
                    className="field"
                  />
                </label>

                <label className={cn(smallLabel, "sm:col-span-2")}>
                  Full description
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="field"
                  />
                </label>

                <label className={cn(smallLabel, "sm:col-span-2")}>
                  Form instructions (shown above the order form)
                  <input
                    type="text"
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    className="field"
                  />
                </label>
              </div>

              <QuantityRuleEditor
                mode={quantityMode}
                onModeChange={setQuantityMode}
                min={quantityMin}
                max={quantityMax}
                onMinChange={setQuantityMin}
                onMaxChange={setQuantityMax}
                list={quantityList}
                onListChange={setQuantityList}
              />

              {/* Dynamic form fields */}
              <div className="space-y-4 border-t border-line pt-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-ink">
                      Form fields ({fields.length})
                    </h2>
                    <p className="mt-0.5 text-xs text-ink-soft">
                      The questions customers answer for this check, in this order.
                    </p>
                  </div>
                  <Button type="button" variant="secondary" size="sm" onClick={addFormField}>
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add Field
                  </Button>
                </div>

                <div className="space-y-3">
                  {fields.map((field, idx) => (
                    <div
                      key={`${field.id}-${idx}`}
                      className="sheet grid grid-cols-1 items-end gap-3 bg-canvas/60 p-4 sm:grid-cols-12"
                    >
                      <label className={cn(smallLabel, "sm:col-span-3")}>
                        Label
                        <input
                          type="text"
                          value={field.label}
                          onChange={(e) => updateField(idx, { label: e.target.value })}
                          placeholder="Field Label"
                          className="field"
                        />
                      </label>
                      <label className={cn(smallLabel, "sm:col-span-3")}>
                        Field key
                        <input
                          type="text"
                          value={field.field_key}
                          onChange={(e) => updateField(idx, { field_key: e.target.value })}
                          placeholder="field_key"
                          className="field font-mono"
                        />
                      </label>
                      <label className={cn(smallLabel, "sm:col-span-2")}>
                        Type
                        <select
                          value={field.field_type}
                          onChange={(e) =>
                            updateField(idx, { field_type: e.target.value as FieldType })
                          }
                          className="field"
                        >
                          <option value="text">Text</option>
                          <option value="currency">Currency</option>
                          <option value="date">Date</option>
                          <option value="number">Number</option>
                          <option value="select">Dropdown</option>
                          <option value="textarea">Textarea</option>
                          <option value="address">Address</option>
                        </select>
                      </label>
                      <label className={cn(smallLabel, "sm:col-span-2")}>
                        Section
                        <input
                          type="text"
                          value={field.section}
                          onChange={(e) => updateField(idx, { section: e.target.value })}
                          placeholder="Section"
                          className="field"
                        />
                      </label>
                      <label className="flex items-center gap-2 pb-3 text-xs font-medium text-ink sm:col-span-1 sm:justify-center">
                        <input
                          type="checkbox"
                          checked={field.is_required}
                          onChange={(e) => updateField(idx, { is_required: e.target.checked })}
                          className="accent-[#171717]"
                        />
                        Required
                      </label>
                      <button
                        type="button"
                        onClick={() => setFields((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Remove field"
                        className="inline-flex h-11 items-center justify-center rounded-full px-3 text-red-700 transition-colors hover:bg-red-50 sm:col-span-1"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
                {feedback ? (
                  <div
                    role={feedback.type === "ok" ? "status" : "alert"}
                    className={cn(
                      "flex items-start gap-2 rounded-2xl px-4 py-3 text-sm",
                      feedback.type === "ok" ? "bg-mint text-mint-ink" : "bg-red-50 text-red-700"
                    )}
                  >
                    {feedback.type === "ok" ? (
                      <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>{feedback.text}</span>
                  </div>
                ) : (
                  <p className="inline-flex items-center gap-2 text-xs text-ink-soft">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Changes go live as soon as you save.
                  </p>
                )}
                <Button type="submit" disabled={saving} size="lg">
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="h-4 w-4" aria-hidden="true" />
                  )}
                  Save Product
                </Button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
