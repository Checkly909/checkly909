"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  Plus,
  Save,
  Trash2,
  AlertCircle,
} from "lucide-react";
import { formatUsd } from "@/lib/currency/converter";
import type {
  FieldType,
  PreviewLayout,
  Product,
  ProductCategory,
  ProductFormField,
} from "@/types/checkly";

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
  const [quantityCsv, setQuantityCsv] = useState("2,3,4,5,6");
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
    setQuantityCsv(p.quantity_options.join(", "));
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

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;

    setSaving(true);
    setFeedback(null);

    const parsedQty = quantityCsv
      .split(",")
      .map((s) => Number.parseInt(s.trim(), 10))
      .filter((n) => Number.isFinite(n) && n > 0);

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
          quantity_options:
            parsedQty.length > 0 ? parsedQty : selectedProduct.quantity_options,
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
          text: "Product details and form fields saved.",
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
          quantity_options:
            newCategory === "personal_single" ||
            newCategory === "business_checks"
              ? [2, 3, 4, 5, 6]
              : [1, 2, 3, 5],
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#EEEEEE]">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#171717]">
            Product Management
          </h1>
          <p className="text-sm text-[#737373] mt-1">
            Configure USD prices, availability, quantity rules, preview layouts,
            and dynamic form fields.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreatingNew((p) => !p)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#171717] px-4 py-2.5 text-xs font-medium text-white hover:bg-neutral-800 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </button>
      </div>

      {creatingNew && (
        <form
          onSubmit={handleCreateProduct}
          className="rounded-2xl border border-[#EEEEEE] bg-neutral-50/70 p-5 space-y-4"
        >
          <h2 className="text-sm font-semibold text-[#171717]">
            Create New Product
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Product Name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="h-10 rounded-xl border border-[#EEEEEE] bg-white px-3 text-sm"
            />
            <input
              type="text"
              required
              placeholder="slug-name (lowercase, hyphens)"
              value={newSlug}
              onChange={(e) => setNewSlug(e.target.value)}
              className="h-10 rounded-xl border border-[#EEEEEE] bg-white px-3 text-sm font-mono"
            />
            <select
              value={newCategory}
              onChange={(e) =>
                setNewCategory(e.target.value as ProductCategory)
              }
              className="h-10 rounded-xl border border-[#EEEEEE] bg-white px-3 text-sm"
            >
              <option value="personal_single">Personal Single Checks</option>
              <option value="business_checks">Business Checks</option>
              <option value="cashiers_checks">Cashier&apos;s Checks</option>
              <option value="bill_pay_checks">Bill Pay Checks</option>
            </select>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              placeholder="Unit Price (USD)"
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              className="h-10 rounded-xl border border-[#EEEEEE] bg-white px-3 text-sm"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#171717] px-4 py-2 text-xs font-medium text-white cursor-pointer"
            >
              Create Product
            </button>
            <button
              type="button"
              onClick={() => setCreatingNew(false)}
              className="rounded-xl border border-[#EEEEEE] bg-white px-4 py-2 text-xs font-medium text-[#737373]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="skeleton h-64 w-full" />
      ) : (
        <div className="space-y-6">
          {/* Product selector pills */}
          <div className="flex flex-wrap gap-2">
            {products.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => selectProduct(p)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  p.id === selectedId
                    ? "border-[#171717] bg-[#171717] text-white"
                    : "border-[#EEEEEE] bg-white text-[#171717] hover:bg-neutral-50"
                }`}
              >
                {p.name} · {formatUsd(p.price_usd)}
                {!p.is_active ? " (Inactive)" : ""}
              </button>
            ))}
          </div>

          {selectedProduct && (
            <form
              onSubmit={handleSaveProduct}
              className="rounded-2xl border border-[#EEEEEE] bg-white p-6 space-y-6"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#171717]">
                    Product Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-11 rounded-xl border border-[#EEEEEE] px-3.5 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#171717]">
                    Unit Price (USD)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={priceUsd}
                    onChange={(e) => setPriceUsd(e.target.value)}
                    className="w-full h-11 rounded-xl border border-[#EEEEEE] px-3.5 text-sm tabular-nums"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#171717]">
                    Preview Layout
                  </label>
                  <select
                    value={previewLayout}
                    onChange={(e) =>
                      setPreviewLayout(e.target.value as PreviewLayout)
                    }
                    className="w-full h-11 rounded-xl border border-[#EEEEEE] bg-white px-3.5 text-sm"
                  >
                    <option value="personal-single">Personal Single</option>
                    <option value="business-voucher">Business Voucher</option>
                    <option value="cashiers-check">Cashier&apos;s Check</option>
                    <option value="bill-pay">Bill Pay</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#171717]">
                    Quantity Options{" "}
                    {selectedProduct.quantity_locked && (
                      <span className="text-[#737373]">(Fixed 2–6)</span>
                    )}
                  </label>
                  <input
                    type="text"
                    disabled={selectedProduct.quantity_locked}
                    value={quantityCsv}
                    onChange={(e) => setQuantityCsv(e.target.value)}
                    placeholder="e.g. 1, 2, 3, 5"
                    className="w-full h-11 rounded-xl border border-[#EEEEEE] px-3.5 text-sm disabled:bg-neutral-50 disabled:text-[#737373]"
                  />
                </div>

                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-medium text-[#171717]">
                    Short Description
                  </label>
                  <input
                    type="text"
                    value={shortDesc}
                    onChange={(e) => setShortDesc(e.target.value)}
                    className="w-full h-11 rounded-xl border border-[#EEEEEE] px-3.5 text-sm"
                  />
                </div>

                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-medium text-[#171717]">
                    Form Instructions
                  </label>
                  <input
                    type="text"
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    className="w-full h-11 rounded-xl border border-[#EEEEEE] px-3.5 text-sm"
                  />
                </div>

                <div className="sm:col-span-2 flex items-center gap-2">
                  <input
                    id="prod-active"
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 accent-[#171717]"
                  />
                  <label
                    htmlFor="prod-active"
                    className="text-sm text-[#171717]"
                  >
                    Product active and visible to customers
                  </label>
                </div>
              </div>

              {/* Dynamic Form Fields Editor */}
              <div className="pt-5 border-t border-[#EEEEEE] space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#171717]">
                    Configurable Form Fields ({fields.length})
                  </h2>
                  <button
                    type="button"
                    onClick={addFormField}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#EEEEEE] px-3 py-1.5 text-xs font-medium text-[#171717] hover:bg-neutral-50 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Field
                  </button>
                </div>

                <div className="space-y-3">
                  {fields.map((field, idx) => (
                    <div
                      key={`${field.id}-${idx}`}
                      className="rounded-xl border border-[#EEEEEE] bg-neutral-50/50 p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                    >
                      <input
                        type="text"
                        value={field.label}
                        onChange={(e) =>
                          setFields((prev) =>
                            prev.map((f, i) =>
                              i === idx ? { ...f, label: e.target.value } : f
                            )
                          )
                        }
                        placeholder="Field Label"
                        className="sm:col-span-3 h-9 rounded-lg border border-[#EEEEEE] bg-white px-2.5 text-xs"
                      />
                      <input
                        type="text"
                        value={field.field_key}
                        onChange={(e) =>
                          setFields((prev) =>
                            prev.map((f, i) =>
                              i === idx
                                ? { ...f, field_key: e.target.value }
                                : f
                            )
                          )
                        }
                        placeholder="field_key"
                        className="sm:col-span-2 h-9 rounded-lg border border-[#EEEEEE] bg-white px-2.5 text-xs font-mono"
                      />
                      <select
                        value={field.field_type}
                        onChange={(e) =>
                          setFields((prev) =>
                            prev.map((f, i) =>
                              i === idx
                                ? {
                                    ...f,
                                    field_type: e.target.value as FieldType,
                                  }
                                : f
                            )
                          )
                        }
                        className="sm:col-span-2 h-9 rounded-lg border border-[#EEEEEE] bg-white px-2 text-xs"
                      >
                        <option value="text">Text</option>
                        <option value="currency">Currency</option>
                        <option value="date">Date</option>
                        <option value="number">Number</option>
                        <option value="select">Dropdown</option>
                        <option value="textarea">Textarea</option>
                        <option value="address">Address</option>
                      </select>
                      <input
                        type="text"
                        value={field.section}
                        onChange={(e) =>
                          setFields((prev) =>
                            prev.map((f, i) =>
                              i === idx ? { ...f, section: e.target.value } : f
                            )
                          )
                        }
                        placeholder="Section"
                        className="sm:col-span-2 h-9 rounded-lg border border-[#EEEEEE] bg-white px-2.5 text-xs"
                      />
                      <label className="sm:col-span-2 flex items-center gap-1.5 text-xs text-[#171717]">
                        <input
                          type="checkbox"
                          checked={field.is_required}
                          onChange={(e) =>
                            setFields((prev) =>
                              prev.map((f, i) =>
                                i === idx
                                  ? { ...f, is_required: e.target.checked }
                                  : f
                              )
                            )
                          }
                          className="accent-[#171717]"
                        />
                        Required
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setFields((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="Remove field"
                        className="sm:col-span-1 inline-flex items-center justify-center h-9 rounded-lg text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {feedback && (
                <div
                  className={`rounded-xl px-4 py-3 text-xs flex items-center gap-2 ${
                    feedback.type === "ok"
                      ? "bg-[#DCEFE8]/60 text-[#14533D]"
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

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#171717] px-5 py-3 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Product Configuration
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
