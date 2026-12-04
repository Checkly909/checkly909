"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, Check, Info, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/Section";
import { formatUsd } from "@/lib/currency/converter";
import { MAX_DELIVERY_DESCRIPTION_LENGTH, MAX_DELIVERY_INFORMATION_LENGTH } from "@/lib/catalog/limits";
import type { DeliveryOption, SupportedCountry } from "@/types/checkly";
import { cn } from "@/lib/utils";

const ALL_COUNTRIES: SupportedCountry[] = ["US", "CA", "GB"];
const COUNTRY_LABEL: Record<SupportedCountry, string> = {
  US: "United States",
  CA: "Canada",
  GB: "United Kingdom",
};

interface DeliveryInformation {
  note: string;
  updated_at: string | null;
}

/** What the admin is typing for one delivery option. */
interface Draft {
  name: string;
  description: string;
  price_usd: string;
  estimated_timeframe: string;
  countries: SupportedCountry[];
  is_active: boolean;
}

const EMPTY_DRAFT: Draft = {
  name: "",
  description: "",
  price_usd: "10",
  estimated_timeframe: "3–5 business days",
  countries: ["US", "CA", "GB"],
  is_active: true,
};

const toDraft = (option: DeliveryOption): Draft => ({
  name: option.name,
  description: option.description ?? "",
  price_usd: String(option.price_usd),
  estimated_timeframe: option.estimated_timeframe,
  countries: option.countries,
  is_active: option.is_active,
});

const toPayload = (draft: Draft) => ({
  name: draft.name.trim(),
  description: draft.description.trim(),
  price_usd: Number.parseFloat(draft.price_usd) || 0,
  estimated_timeframe: draft.estimated_timeframe.trim(),
  countries: draft.countries,
  is_active: draft.is_active,
});

const labelClass = "block space-y-1.5 text-xs font-medium text-ink";

function CountryPicker({ value, onChange }: { value: SupportedCountry[]; onChange: (next: SupportedCountry[]) => void }) {
  const toggle = (code: SupportedCountry) =>
    onChange(
      value.includes(code)
        ? value.length > 1
          ? value.filter((c) => c !== code)
          : value
        : [...value, code]
    );

  return (
    <div>
      <p className="text-xs font-medium text-ink">Available for</p>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {ALL_COUNTRIES.map((code) => (
          <button
            key={code}
            type="button"
            aria-pressed={value.includes(code)}
            onClick={() => toggle(code)}
            className="choice px-3.5 py-1.5 text-xs"
          >
            {COUNTRY_LABEL[code]}
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-xs text-ink-soft">
        Customers only see this option when their delivery address is in one of these countries.
      </p>
    </div>
  );
}

/** The fields shared by "create" and "edit". */
function OptionFields({
  draft,
  onChange,
}: {
  draft: Draft;
  onChange: (patch: Partial<Draft>) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <label className={labelClass}>
        Option name
        <input
          type="text"
          required
          maxLength={120}
          placeholder="e.g. Standard Delivery"
          value={draft.name}
          onChange={(e) => onChange({ name: e.target.value })}
          className="field"
        />
      </label>
      <label className={labelClass}>
        Estimated delivery time
        <input
          type="text"
          required
          maxLength={120}
          placeholder="e.g. 1–4 business days"
          value={draft.estimated_timeframe}
          onChange={(e) => onChange({ estimated_timeframe: e.target.value })}
          className="field"
        />
      </label>
      <label className={labelClass}>
        Price (USD)
        <input
          type="number"
          step="0.01"
          min="0"
          required
          value={draft.price_usd}
          onChange={(e) => onChange({ price_usd: e.target.value })}
          className="field tabular-nums"
        />
      </label>
      <label className={labelClass}>
        Available
        <select
          value={draft.is_active ? "active" : "inactive"}
          onChange={(e) => onChange({ is_active: e.target.value === "active" })}
          className="field"
        >
          <option value="active">Visible to customers</option>
          <option value="inactive">Hidden from customers</option>
        </select>
      </label>
      <label className={cn(labelClass, "sm:col-span-2")}>
        Supporting description
        <textarea
          rows={3}
          maxLength={MAX_DELIVERY_DESCRIPTION_LENGTH}
          placeholder="e.g. Tracked postal delivery with a tracking number once dispatched."
          value={draft.description}
          onChange={(e) => onChange({ description: e.target.value })}
          className="field"
        />
      </label>
      <div className="sm:col-span-2">
        <CountryPicker
          value={draft.countries}
          onChange={(countries) => onChange({ countries })}
        />
      </div>
    </div>
  );
}

export default function AdminDeliveryPage() {
  const [options, setOptions] = useState<DeliveryOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [creating, setCreating] = useState(false);
  const [newDraft, setNewDraft] = useState<Draft>(EMPTY_DRAFT);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  /** Which request is in flight: "new", "info" or a delivery option id. */
  const [busy, setBusy] = useState<string | null>(null);

  const [info, setInfo] = useState<DeliveryInformation>({ note: "", updated_at: null });
  const [infoDraft, setInfoDraft] = useState("");

  const fetchOptions = async () => {
    const res = await fetch("/api/admin/delivery-options");
    const json = await res.json();
    const list: DeliveryOption[] = json.options ?? [];
    setOptions(list);
    setDrafts(Object.fromEntries(list.map((option) => [option.id, toDraft(option)])));
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/admin/delivery-options").then((res) => res.json()),
      fetch("/api/admin/delivery-information").then((res) => res.json()),
    ])
      .then(([optionsJson, infoJson]) => {
        if (!active) return;
        const list: DeliveryOption[] = optionsJson.options ?? [];
        const information: DeliveryInformation = infoJson.information ?? { note: "", updated_at: null };
        setOptions(list);
        setDrafts(Object.fromEntries(list.map((option) => [option.id, toDraft(option)])));
        setInfo(information);
        setInfoDraft(information.note);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const readError = async (res: Response, fallback: string) => {
    try {
      const json = await res.json();
      return typeof json.error === "string" ? json.error : fallback;
    } catch {
      return fallback;
    }
  };

  const saveOption = async (id: string, draft: Draft) => {
    if (!draft.name.trim() || !draft.estimated_timeframe.trim()) {
      setFeedback({ type: "err", text: "An option needs a name and an estimated delivery time." });
      return;
    }
    setBusy(id);
    setFeedback(null);
    const res = await fetch(`/api/admin/delivery-options/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toPayload(draft)),
    });
    if (!res.ok) {
      setFeedback({ type: "err", text: await readError(res, "Could not save the delivery option.") });
    } else {
      setFeedback({ type: "ok", text: "Saved. Customers now see this on the checkout." });
      setEditingId(null);
      await fetchOptions();
    }
    setBusy(null);
  };

  const createOption = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDraft.name.trim() || !newDraft.estimated_timeframe.trim()) {
      setFeedback({ type: "err", text: "An option needs a name and an estimated delivery time." });
      return;
    }
    setBusy("new");
    setFeedback(null);
    const res = await fetch("/api/admin/delivery-options", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toPayload(newDraft)),
    });
    if (!res.ok) {
      setFeedback({ type: "err", text: await readError(res, "Could not create the delivery option.") });
    } else {
      setNewDraft(EMPTY_DRAFT);
      setCreating(false);
      setFeedback({ type: "ok", text: "Delivery option created and visible on the checkout." });
      await fetchOptions();
    }
    setBusy(null);
  };

  const toggleActive = async (option: DeliveryOption) => {
    setBusy(option.id);
    setFeedback(null);
    const res = await fetch(`/api/admin/delivery-options/${option.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !option.is_active }),
    });
    if (!res.ok) {
      setFeedback({ type: "err", text: await readError(res, "Could not update the delivery option.") });
    }
    await fetchOptions();
    setBusy(null);
  };

  const deleteOption = async (option: DeliveryOption) => {
    if (!window.confirm(`Delete "${option.name}"? Customers will no longer be offered it.`)) return;
    setBusy(option.id);
    setFeedback(null);
    const res = await fetch(`/api/admin/delivery-options/${option.id}`, { method: "DELETE" });
    if (!res.ok) {
      setFeedback({ type: "err", text: await readError(res, "Could not delete the delivery option.") });
    } else {
      setFeedback({ type: "ok", text: "Delivery option deleted." });
      setEditingId(null);
      await fetchOptions();
    }
    setBusy(null);
  };

  const saveInformation = async () => {
    setBusy("info");
    setFeedback(null);
    const res = await fetch("/api/admin/delivery-information", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note: infoDraft }),
    });
    if (!res.ok) {
      setFeedback({ type: "err", text: await readError(res, "Could not save the delivery information.") });
    } else {
      const json = await res.json();
      const information: DeliveryInformation = json.information ?? { note: infoDraft, updated_at: null };
      setInfo(information);
      setInfoDraft(information.note);
      setFeedback({ type: "ok", text: "Delivery information saved." });
    }
    setBusy(null);
  };

  const isEditing = (option: DeliveryOption) => editingId === option.id;
  const draftOf = (option: DeliveryOption) => drafts[option.id] ?? toDraft(option);
  const infoDirty = infoDraft.trim() !== info.note;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Storefront"
        title="Delivery"
        description="Names, estimated times, prices and descriptions are shown to customers at checkout exactly as written here. Changes go live as soon as you save."
        actions={
          <Button onClick={() => setCreating((prev) => !prev)} aria-expanded={creating}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            {creating ? "Close" : "Add Delivery Option"}
          </Button>
        }
      />

      {/* Additional delivery information */}
      <section className="panel space-y-4 p-5 sm:p-6" data-testid="delivery-information-editor">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sky text-sky-ink">
            <Info className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-ink">Additional delivery information</h2>
            <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
              Shown under the delivery options at checkout. Use it for handling notes, customs or
              holiday delays, or anything customers should know before they pay.
            </p>
          </div>
        </div>

        <label className="block space-y-1.5 text-xs font-medium text-ink">
          Information shown to customers
          <textarea
            rows={4}
            value={infoDraft}
            maxLength={MAX_DELIVERY_INFORMATION_LENGTH}
            onChange={(e) => setInfoDraft(e.target.value)}
            placeholder="e.g. Orders are printed within one business day. Delivery estimates start from dispatch and exclude public holidays."
            className="field"
          />
        </label>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-ink-soft">
            {info.note.length}/{MAX_DELIVERY_INFORMATION_LENGTH} characters
            {info.updated_at && !infoDirty
              ? ` · Last saved ${new Date(info.updated_at).toLocaleString()}`
              : infoDirty
              ? " · Not saved yet"
              : ""}
          </p>
          <Button onClick={saveInformation} disabled={busy === "info" || !infoDirty}>
            {busy === "info" ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Check className="h-4 w-4" aria-hidden="true" />
            )}
            Save Information
          </Button>
        </div>
      </section>

      {feedback && (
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
      )}

      {creating && (
        <form onSubmit={createOption} className="panel-soft space-y-4 p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-ink">New delivery option</h2>
          <OptionFields draft={newDraft} onChange={(patch) => setNewDraft((prev) => ({ ...prev, ...patch }))} />
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" disabled={busy === "new"}>
              {busy === "new" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Create Delivery Option
            </Button>
            <Button type="button" variant="ghost" onClick={() => setCreating(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="skeleton h-40 w-full" />
      ) : options.length === 0 ? (
        <div className="panel p-8 text-center">
          <p className="text-sm font-medium text-ink">No delivery options yet</p>
          <p className="mt-1 text-sm text-ink-soft">
            Customers cannot check out until at least one option is available. Add one above.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {options.map((option) => {
            const draft = draftOf(option);
            const editing = isEditing(option);
            return (
              <li key={option.id} className="panel overflow-hidden" data-testid={`delivery-option-${option.id}`}>
                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-ink">{option.name}</h3>
                      <span
                        className={cn(
                          "pill",
                          option.is_active ? "bg-mint text-mint-ink" : "bg-canvas text-ink-soft"
                        )}
                      >
                        {option.is_active ? "Active" : "Hidden"}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-ink-soft">
                      Estimated {option.estimated_timeframe} ·{" "}
                      {option.countries.map((code) => COUNTRY_LABEL[code]).join(", ")}
                    </p>
                    {option.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-ink-soft">{option.description}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <span className="display mr-1 text-2xl text-ink">{formatUsd(option.price_usd)}</span>
                    <Button
                      variant="secondary"
                      size="sm"
                      aria-expanded={editing}
                      onClick={() => setEditingId(editing ? null : option.id)}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      {editing ? "Close" : "Edit"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busy === option.id}
                      onClick={() => toggleActive(option)}
                    >
                      {option.is_active ? "Hide" : "Show"}
                    </Button>
                    <button
                      type="button"
                      onClick={() => deleteOption(option)}
                      aria-label={`Delete ${option.name}`}
                      className="grid h-9 w-9 place-items-center rounded-full text-red-700 transition-colors hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {editing && (
                  <div className="space-y-4 border-t border-line bg-canvas/60 p-5">
                    <OptionFields
                      draft={draft}
                      onChange={(patch) =>
                        setDrafts((prev) => ({ ...prev, [option.id]: { ...draft, ...patch } }))
                      }
                    />
                    <div className="rounded-2xl bg-mint/60 px-4 py-3 text-xs text-mint-ink">
                      <span className="font-semibold">Customers will see:</span> {draft.name || "Option name"}{" "}
                      · Estimated {draft.estimated_timeframe || "delivery time"}
                      {draft.description ? ` · ${draft.description}` : ""}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button onClick={() => saveOption(option.id, draft)} disabled={busy === option.id}>
                        {busy === option.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <Check className="h-4 w-4" aria-hidden="true" />
                        )}
                        Save Option
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setDrafts((prev) => ({ ...prev, [option.id]: toDraft(option) }));
                          setEditingId(null);
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
