"use client";

import React, { useMemo, useState } from "react";
import { Maximize2, Minimize2, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatAmountInWords } from "@/lib/currency/converter";
import {
  CHECK_LAYOUTS,
  formatCheckAmount,
  formatCheckDate,
  type CheckLayoutMeta,
} from "@/lib/catalog/checkLayouts";
import type { PreviewLayout, ProductFormField } from "@/types/checkly";

/** Values for every printable area of a check, keyed by preview slot. */
export type CheckSlots = Record<string, string>;

function readSlot(
  formData: Record<string, string>,
  fields: ProductFormField[] | undefined,
  slot: string,
  fallbackKeys: string[]
): string {
  if (fields) {
    const matched = fields.find((f) => f.preview_slot === slot && f.is_active);
    if (matched) return (formData[matched.field_key] ?? "").trim();
  }
  for (const key of fallbackKeys) {
    if (formData[key]?.trim()) return formData[key].trim();
  }
  return "";
}

/** Resolves the submitted form values into the printable areas of the check. */
export function collectCheckSlots(
  formData: Record<string, string>,
  fields?: ProductFormField[]
): CheckSlots {
  return {
    holder_name: readSlot(formData, fields, "holder_name", [
      "account_holder_name",
      "company_name",
      "payer_name",
    ]),
    holder_subline: readSlot(formData, fields, "holder_subline", ["department_dba"]),
    holder_address: readSlot(formData, fields, "holder_address", [
      "street_address",
      "business_address",
      "payer_address",
    ]),
    holder_city_region: readSlot(formData, fields, "holder_city_region", [
      "city_state_postal",
      "business_city_region",
    ]),
    remitter_name: readSlot(formData, fields, "remitter_name", ["remitter_name"]),
    remitter_address: readSlot(formData, fields, "remitter_address", ["remitter_address"]),
    institution: readSlot(formData, fields, "institution", ["institution_name", "branch_label"]),
    check_number: readSlot(formData, fields, "check_number", ["starting_check_number"]),
    payee: readSlot(formData, fields, "payee", ["payee_name", "biller_name"]),
    amount: readSlot(formData, fields, "amount", ["amount_usd"]),
    date: readSlot(formData, fields, "date", ["check_date", "issue_date", "due_date"]),
    memo: readSlot(formData, fields, "memo", ["memo", "purpose_memo"]),
    voucher_ref: readSlot(formData, fields, "voucher_ref", [
      "invoice_reference",
      "biller_account_ref",
    ]),
    contact_name: readSlot(formData, fields, "contact_name", ["authorized_contact"]),
  };
}

/** Printable areas a field can be attached to; anything else is an "additional detail". */
const STANDARD_SLOTS = new Set([
  "holder_name",
  "holder_subline",
  "holder_address",
  "holder_city_region",
  "remitter_name",
  "remitter_address",
  "institution",
  "check_number",
  "payee",
  "amount",
  "date",
  "memo",
  "voucher_ref",
  "contact_name",
]);

const ACTIVE_LINE = "rounded-[0.25em] bg-[color-mix(in_srgb,var(--check-accent)_55%,transparent)]";

function Ghost({ children }: { children: React.ReactNode }) {
  return <span className="check-ghost">{children}</span>;
}

function Slot({
  slot,
  value,
  placeholder,
  activeSlot,
  className,
}: {
  slot: string;
  value: string;
  placeholder: string;
  activeSlot?: string | null;
  className?: string;
}) {
  return (
    <span
      data-slot={slot}
      className={cn("check-slot", activeSlot === slot && "is-active", className)}
    >
      {value ? <span>{value}</span> : <Ghost>{placeholder}</Ghost>}
    </span>
  );
}

function AmountBox({
  value,
  activeSlot,
}: {
  value: string;
  activeSlot?: string | null;
}) {
  return (
    <span
      data-slot="amount"
      className={cn("check-amount", activeSlot === "amount" && "is-active")}
    >
      <span aria-hidden="true">$</span>
      {value ? <span>{value}</span> : <Ghost>0.00</Ghost>}
    </span>
  );
}

/**
 * A landscape paper check. It scales with its container: place it inside an
 * element with `container-type: inline-size` (`.check-scaler`).
 * Informational only — no routing or account numbers, MICR line or signature.
 */
export function CheckDocument({
  layout,
  formData,
  fields,
  activeSlot,
  className,
  decorative = false,
}: {
  layout: PreviewLayout;
  formData: Record<string, string>;
  fields?: ProductFormField[];
  activeSlot?: string | null;
  className?: string;
  /** Illustration only (hero, category tiles): hides the details from assistive technology. */
  decorative?: boolean;
}) {
  const meta: CheckLayoutMeta = CHECK_LAYOUTS[layout] ?? CHECK_LAYOUTS["personal-single"];
  const slots = useMemo(() => collectCheckSlots(formData, fields), [formData, fields]);

  const amount = formatCheckAmount(slots.amount ?? "");
  const words = formatAmountInWords(slots.amount ?? "").replace(/\s+Dollars$/, "");
  const date = formatCheckDate(slots.date ?? "");
  const isCashiers = layout === "cashiers-check";

  const holderName = isCashiers ? slots.remitter_name : slots.holder_name;
  const holderAddress = isCashiers ? slots.remitter_address : slots.holder_address;
  const nameSlot = isCashiers ? "remitter_name" : "holder_name";
  const addressSlot = isCashiers ? "remitter_address" : "holder_address";

  // A line is only printed when the product asks for that detail (or a value exists).
  const hasCityLine =
    Boolean(slots.holder_city_region) ||
    Boolean(fields?.some((f) => f.is_active && f.preview_slot === "holder_city_region"));
  const hasSubline = Boolean(slots.holder_subline);
  const hasInstitution = Boolean(slots.institution);
  const checkNumber = slots.check_number ? `№ ${slots.check_number}` : "";

  return (
    <div
      data-layout={layout}
      data-testid="check-document"
      className={cn("check", className)}
      role={decorative ? undefined : "img"}
      aria-hidden={decorative ? "true" : undefined}
      aria-label={
        decorative ? undefined : `${meta.label} preview showing the details you have entered`
      }
    >
      <span className="check-watermark" aria-hidden="true">
        Specimen
      </span>

      <div className="check-body" aria-hidden="true">
        {isCashiers && (
          <div className="flex items-center justify-between gap-[1em]">
            <span className="check-caps hidden @md:inline">{meta.holderCaption}</span>
            <p className="border-b-[3px] border-double border-b-ink pb-[0.15em] text-center text-[1.08em] font-semibold uppercase tracking-[0.22em]">
              Cashier&apos;s Check
            </p>
            <span className="check-mono text-[1.02em] font-semibold">
              {checkNumber || <Ghost>№ —</Ghost>}
            </span>
          </div>
        )}

        {/* Who the check belongs to; check number and date on the right */}
        <div className="flex items-start justify-between gap-[1.4em]">
          <div className="min-w-0">
            <p
              data-slot={nameSlot}
              className={cn(
                "truncate text-[1.42em] font-semibold leading-[1.2] tracking-[-0.01em]",
                activeSlot === nameSlot && ACTIVE_LINE
              )}
            >
              {holderName || <Ghost>{meta.holderPlaceholder}</Ghost>}
            </p>
            {hasSubline && (
              <p className="truncate text-[0.95em] font-medium leading-[1.35] text-ink-soft">
                {slots.holder_subline}
              </p>
            )}
            <p
              data-slot={addressSlot}
              className={cn(
                "truncate text-[0.95em] leading-[1.35] text-ink-soft",
                activeSlot === addressSlot && ACTIVE_LINE
              )}
            >
              {holderAddress || <Ghost>Street address</Ghost>}
            </p>
            {hasCityLine && (
              <p
                data-slot="holder_city_region"
                className={cn(
                  "truncate text-[0.95em] leading-[1.35] text-ink-soft",
                  activeSlot === "holder_city_region" && ACTIVE_LINE
                )}
              >
                {slots.holder_city_region || <Ghost>City, State / Province, Postal code</Ghost>}
              </p>
            )}
          </div>

          <div className="shrink-0 text-right">
            {!isCashiers && (
              <p className="check-mono text-[1.04em] font-semibold">
                {checkNumber || <Ghost>№ —</Ghost>}
              </p>
            )}
            <p className="mt-[0.45em] flex items-baseline justify-end gap-[0.5em]">
              <span className="check-caps">{meta.dateLabel}</span>
              <Slot
                slot="date"
                value={date}
                placeholder="—"
                activeSlot={activeSlot}
                className="w-[8.5em] text-right"
              />
            </p>
          </div>
        </div>

        {!isCashiers && hasInstitution && (
          <p
            data-slot="institution"
            className={cn(
              "check-caps text-center tracking-[0.2em]",
              activeSlot === "institution" && ACTIVE_LINE
            )}
          >
            {slots.institution}
          </p>
        )}

        {/* Payee line with the framed amount box */}
        <div className="flex items-end gap-[0.7em]">
          <span className="check-caps w-[6.4em] shrink-0 leading-[1.3]">
            {meta.payeeLabel.map((line, index) => (
              <React.Fragment key={line}>
                {index > 0 && <br />}
                {line}
              </React.Fragment>
            ))}
          </span>
          <Slot
            slot="payee"
            value={slots.payee ?? ""}
            placeholder={meta.payeePlaceholder}
            activeSlot={activeSlot}
            className="text-[1.12em] font-semibold"
          />
          <AmountBox value={amount} activeSlot={activeSlot} />
        </div>

        {/* Written amount */}
        <div className="flex items-baseline gap-[0.6em]">
          <span className={cn("check-slot check-words", activeSlot === "amount" && "is-active")}>
            {words ? <span>{words}</span> : <Ghost>Amount in words appears as you type</Ghost>}
          </span>
          <span className="check-caps shrink-0">Dollars</span>
        </div>

        {/* Memo and (for cashier's checks) the issuing reference */}
        <div className="flex items-baseline justify-between gap-[1.4em]">
          <p className="flex w-[58%] items-baseline gap-[0.5em]">
            <span className="check-caps shrink-0">{meta.memoLabel}</span>
            <Slot
              slot="memo"
              value={slots.memo ?? ""}
              placeholder="Optional"
              activeSlot={activeSlot}
            />
          </p>
          {isCashiers && (
            <p className="flex min-w-0 items-baseline gap-[0.5em]">
              <span className="check-caps shrink-0">Issued by</span>
              <Slot
                slot="institution"
                value={slots.institution ?? ""}
                placeholder="Reference"
                activeSlot={activeSlot}
              />
            </p>
          )}
        </div>
      </div>

      {meta.hasStub && (
        <div className="check-stub" aria-hidden="true">
          <p className="check-caps tracking-[0.16em]">{meta.stub.label}</p>
          <div className="mt-[0.55em] grid grid-cols-2 gap-x-[1.2em] gap-y-[0.55em] @md:grid-cols-4">
            {meta.stub.columns.map((column) => {
              const raw = readSlot(formData, fields, column.slot, [column.fallbackKey]);
              const value = column.slot === "amount" ? formatCheckAmount(raw) : formatCheckDate(raw);
              return (
                <div key={column.caption} className="min-w-0">
                  <p className="check-caps truncate">{column.caption}</p>
                  <p className="check-mono truncate text-[0.95em] font-medium">
                    {value || <Ghost>—</Ghost>}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * The check laid on a desk mat, with a live indicator, quantity, optional zoom
 * and the informational-preview notice.
 */
export function CheckLivePreview({
  layout,
  productName,
  quantity,
  formData,
  fields,
  activeSlot,
  compact = false,
  zoomable = false,
  className,
}: {
  layout: PreviewLayout;
  productName: string;
  quantity?: number;
  formData: Record<string, string>;
  fields?: ProductFormField[];
  activeSlot?: string | null;
  /** Tighter padding (cart, small panels). */
  compact?: boolean;
  /** Offer a zoomed-in, horizontally scrollable view for reading on phones. */
  zoomable?: boolean;
  className?: string;
}) {
  const [zoomed, setZoomed] = useState(false);
  const meta = CHECK_LAYOUTS[layout] ?? CHECK_LAYOUTS["personal-single"];

  const extraFields = useMemo(
    () =>
      (fields ?? []).filter(
        (f) =>
          f.is_active &&
          !STANDARD_SLOTS.has(f.preview_slot) &&
          (formData[f.field_key] ?? "").trim()
      ),
    [fields, formData]
  );

  return (
    <div
      data-testid="live-check-preview"
      data-zoomed={zoomed ? "true" : undefined}
      className={cn("preview-mat overflow-hidden", className)}
    >
      <div
        className={cn(
          "relative z-[1] flex flex-wrap items-center justify-between gap-2 px-5 sm:px-6",
          compact ? "pt-3.5" : "pt-5"
        )}
      >
        <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full rounded-full bg-mint-ink motion-safe:animate-pulse-ring" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-mint-ink" />
            </span>
          Live preview
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="pill border border-line bg-white/90 text-ink-soft">{meta.label}</span>
          {typeof quantity === "number" && (
            <span className="pill tabular border border-line bg-white/90 text-ink-soft">
              Qty {quantity}
            </span>
          )}
          {zoomable && (
            <button
              type="button"
              onClick={() => setZoomed((prev) => !prev)}
              aria-pressed={zoomed}
              className="choice gap-1 border-line bg-white/90 px-2.5 py-1 text-xs"
            >
              {zoomed ? (
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {zoomed ? "Fit" : "Zoom"}
            </button>
          )}
        </div>
      </div>

      <div
        className={cn(
          "relative z-[1] px-4 sm:px-6",
          compact ? "py-4" : "py-5 sm:py-7",
          zoomed && "no-scrollbar overflow-x-auto"
        )}
      >
        <div
          className="check-scaler [--check-shadow:var(--shadow-paper)]"
          style={zoomed ? { minWidth: "165%" } : undefined}
        >
          <CheckDocument
            layout={layout}
            formData={formData}
            fields={fields}
            activeSlot={activeSlot}
          />
        </div>
      </div>

      {extraFields.length > 0 && (
        <dl className="relative z-[1] mx-4 mb-3 grid grid-cols-1 gap-x-4 gap-y-1 rounded-2xl border border-line bg-white/80 px-4 py-3 text-xs sm:mx-6 sm:grid-cols-2">
          {extraFields.map((f) => (
            <div key={f.field_key} className="min-w-0">
              <dt className="text-ink-soft">{f.label}</dt>
              <dd className="truncate font-medium text-ink">{formData[f.field_key]}</dd>
            </div>
          ))}
        </dl>
      )}

      <p
        className={cn(
          "relative z-[1] flex items-start gap-1.5 px-5 text-[11px] leading-relaxed text-ink-soft sm:px-6",
          compact ? "pb-3.5" : "pb-5"
        )}
      >
        <ShieldAlert className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          Informational preview of your {productName}. Not a printable or negotiable financial
          instrument.
        </span>
      </p>
    </div>
  );
}
