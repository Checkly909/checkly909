"use client";

import React from "react";
import { ShieldAlert } from "lucide-react";
import { formatAmountInWords } from "@/lib/currency/converter";
import type { PreviewLayout, ProductFormField } from "@/types/checkly";

interface CheckLivePreviewProps {
  layout: PreviewLayout;
  productName: string;
  quantity: number;
  formData: Record<string, string>;
  fields?: ProductFormField[];
  compact?: boolean;
}

const LAYOUT_STYLES: Record<
  PreviewLayout,
  {
    headerBg: string;
    headerText: string;
    borderAccent: string;
    tag: string;
  }
> = {
  "personal-single": {
    headerBg: "bg-[#DCEFE8]/55",
    headerText: "text-[#14533D]",
    borderAccent: "border-[#DCEFE8]",
    tag: "Personal Single",
  },
  "business-voucher": {
    headerBg: "bg-[#D9E7FA]/55",
    headerText: "text-[#1D437A]",
    borderAccent: "border-[#D9E7FA]",
    tag: "Business Voucher",
  },
  "cashiers-check": {
    headerBg: "bg-[#FBF5E6]",
    headerText: "text-[#7A5B1A]",
    borderAccent: "border-[#EED9A7]",
    tag: "Cashier's Check",
  },
  "bill-pay": {
    headerBg: "bg-[#E9DFF5]/60",
    headerText: "text-[#4C2D73]",
    borderAccent: "border-[#E9DFF5]",
    tag: "Bill Pay",
  },
};

function readSlot(
  formData: Record<string, string>,
  fields: ProductFormField[] | undefined,
  slot: string,
  fallbackKeys: string[]
): string {
  if (fields) {
    const matched = fields.find((f) => f.preview_slot === slot);
    if (matched && formData[matched.field_key]?.trim()) {
      return formData[matched.field_key].trim();
    }
  }
  for (const key of fallbackKeys) {
    if (formData[key]?.trim()) return formData[key].trim();
  }
  return "";
}

function formatNumericAmount(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, "");
  const num = Number.parseFloat(cleaned);
  if (!Number.isFinite(num) || num <= 0) return "";
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function CheckLivePreview({
  layout,
  productName,
  quantity,
  formData,
  fields,
  compact = false,
}: CheckLivePreviewProps) {
  const style = LAYOUT_STYLES[layout] ?? LAYOUT_STYLES["personal-single"];

  const holderName = readSlot(formData, fields, "holder_name", [
    "account_holder_name",
    "company_name",
    "payer_name",
  ]);
  const holderSubline = readSlot(formData, fields, "holder_subline", [
    "department_dba",
  ]);
  const holderAddress = readSlot(formData, fields, "holder_address", [
    "street_address",
    "business_address",
    "payer_address",
  ]);
  const holderCityRegion = readSlot(formData, fields, "holder_city_region", [
    "city_state_postal",
    "business_city_region",
  ]);
  const remitterName = readSlot(formData, fields, "remitter_name", [
    "remitter_name",
  ]);
  const remitterAddress = readSlot(formData, fields, "remitter_address", [
    "remitter_address",
  ]);
  const institution = readSlot(formData, fields, "institution", [
    "institution_name",
    "branch_label",
  ]);
  const checkNumber = readSlot(formData, fields, "check_number", [
    "starting_check_number",
  ]);
  const payee = readSlot(formData, fields, "payee", [
    "payee_name",
    "biller_name",
  ]);
  const rawAmount = readSlot(formData, fields, "amount", ["amount_usd"]);
  const formattedAmount = formatNumericAmount(rawAmount);
  const amountWords = formatAmountInWords(rawAmount);
  const dateVal = readSlot(formData, fields, "date", [
    "check_date",
    "issue_date",
    "due_date",
  ]);
  const memo = readSlot(formData, fields, "memo", ["memo", "purpose_memo"]);
  const voucherRef = readSlot(formData, fields, "voucher_ref", [
    "invoice_reference",
    "biller_account_ref",
  ]);
  const contactName = readSlot(formData, fields, "contact_name", [
    "authorized_contact",
  ]);

  // Any custom admin-configured fields without a standard slot still show cleanly
  const standardSlots = new Set([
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

  const extraFields = (fields ?? []).filter(
    (f) =>
      f.is_active &&
      !standardSlots.has(f.preview_slot) &&
      (formData[f.field_key] ?? "").trim().length > 0
  );

  return (
    <div
      data-testid="live-check-preview"
      className="rounded-2xl border border-[#EEEEEE] bg-white overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.03)]"
    >
      {/* Top informational banner */}
      <div
        className={`flex items-center justify-between gap-2 px-4 py-2.5 border-b border-[#EEEEEE] ${style.headerBg}`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`text-[11px] font-semibold uppercase tracking-wider ${style.headerText}`}
          >
            {style.tag} · Live Preview
          </span>
        </div>
        <span className="text-[11px] font-medium text-[#171717] bg-white/85 border border-[#EEEEEE] rounded-md px-2 py-0.5 tabular-nums shrink-0">
          Qty: {quantity}
        </span>
      </div>

      {/* Main informational check sheet */}
      <div className={compact ? "p-4 space-y-4" : "p-5 sm:p-6 space-y-5"}>
        {/* Top row: Header block + Date / Ref */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-0.5 min-w-0">
            {layout === "cashiers-check" ? (
              <>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-[#7A5B1A]">
                  Remitter
                </p>
                <p className="text-sm font-semibold text-[#171717] break-words">
                  {remitterName || "Remitter Full Name"}
                </p>
                <p className="text-xs text-[#737373] break-words">
                  {remitterAddress || "Remitter Mailing Address"}
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-[#171717] break-words">
                  {holderName ||
                    (layout === "business-voucher"
                      ? "Business / Company Name"
                      : layout === "bill-pay"
                      ? "Payer Full Name"
                      : "Account Holder Full Name")}
                </p>
                {holderSubline && (
                  <p className="text-xs font-medium text-[#404040] break-words">
                    {holderSubline}
                  </p>
                )}
                <p className="text-xs text-[#737373] break-words">
                  {holderAddress || "Street Address"}
                </p>
                {holderCityRegion && (
                  <p className="text-xs text-[#737373] break-words">
                    {holderCityRegion}
                  </p>
                )}
              </>
            )}
          </div>

          <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
            {checkNumber && (
              <span className="text-xs font-semibold text-[#171717] tabular-nums">
                No. {checkNumber}
              </span>
            )}
            <div className="text-left sm:text-right">
              <span className="block text-[10px] uppercase tracking-wider text-[#737373]">
                {layout === "bill-pay" ? "Due Date" : "Date"}
              </span>
              <span className="text-xs font-medium text-[#171717] tabular-nums border-b border-[#EEEEEE] pb-0.5 inline-block min-w-[92px]">
                {dateVal || "YYYY-MM-DD"}
              </span>
            </div>
          </div>
        </div>

        {/* Payee + Amount row */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end pt-1">
          <div className="sm:col-span-8 space-y-1">
            <span className="block text-[10px] font-medium uppercase tracking-wider text-[#737373]">
              {layout === "bill-pay"
                ? "Pay to Biller"
                : "Pay to the Order of"}
            </span>
            <div className="border-b border-neutral-300 pb-1.5 min-h-[26px]">
              <p className="text-sm font-medium text-[#171717] break-words">
                {payee || (
                  <span className="text-neutral-400 font-normal">
                    {layout === "bill-pay"
                      ? "Biller / Payee Company Name"
                      : "Payee Name"}
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="sm:col-span-4">
            <span className="block text-[10px] font-medium uppercase tracking-wider text-[#737373] mb-1">
              Amount (USD)
            </span>
            <div className="flex items-center justify-between rounded-lg border border-[#EEEEEE] bg-neutral-50/70 px-3 py-1.5">
              <span className="text-xs font-medium text-[#737373]">$</span>
              <span className="text-sm font-semibold text-[#171717] tabular-nums">
                {formattedAmount || "0.00"}
              </span>
            </div>
          </div>
        </div>

        {/* Amount in words line */}
        <div className="border-b border-[#EEEEEE] pb-1.5">
          <span className="block text-[10px] uppercase tracking-wider text-[#737373] mb-0.5">
            Amount Description
          </span>
          <p className="text-xs text-[#404040] min-h-[18px]">
            {amountWords || (
              <span className="text-neutral-400">
                Appears automatically when an amount is entered
              </span>
            )}
          </p>
        </div>

        {/* Bottom line: Memo + Institution / Reference (NO MICR, NO routing, NO signature) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-[#737373]">
              Memo / Reference
            </span>
            <p className="text-xs text-[#171717] border-b border-[#EEEEEE] pb-1 min-h-[22px] break-words">
              {memo || <span className="text-neutral-400">Optional note</span>}
            </p>
          </div>
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-[#737373]">
              {institution ? "Reference Label" : "Format"}
            </span>
            <p className="text-xs text-[#171717] border-b border-[#EEEEEE] pb-1 min-h-[22px] break-words">
              {institution || productName}
            </p>
          </div>
        </div>

        {/* Detachable voucher / remittance summary for Business & Bill Pay */}
        {(layout === "business-voucher" || layout === "bill-pay") && (
          <div className="rounded-xl border border-dashed border-neutral-300 bg-neutral-50/60 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#737373]">
              <span>
                {layout === "bill-pay"
                  ? "Remittance Stub Summary"
                  : "Voucher Record Summary"}
              </span>
              {dateVal && <span className="tabular-nums">{dateVal}</span>}
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[#737373] block text-[11px]">
                  {layout === "bill-pay"
                    ? "Biller Account Ref"
                    : "Invoice / Voucher #"}
                </span>
                <span className="font-medium text-[#171717] break-words">
                  {voucherRef || "—"}
                </span>
              </div>
              <div>
                <span className="text-[#737373] block text-[11px]">
                  {layout === "bill-pay" ? "Biller" : "Authorized Contact"}
                </span>
                <span className="font-medium text-[#171717] break-words">
                  {layout === "bill-pay"
                    ? payee || "—"
                    : contactName || "—"}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Custom admin-defined fields */}
        {extraFields.length > 0 && (
          <div className="rounded-xl border border-[#EEEEEE] p-3 space-y-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#737373]">
              Additional Submitted Details
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {extraFields.map((f) => (
                <div key={f.field_key}>
                  <span className="text-[#737373]">{f.label}: </span>
                  <span className="font-medium text-[#171717]">
                    {formData[f.field_key]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Explicit non-negotiable informational disclaimer */}
      <div className="flex items-start gap-2 border-t border-[#EEEEEE] bg-neutral-50/80 px-4 py-2.5">
        <ShieldAlert className="h-3.5 w-3.5 text-[#737373] shrink-0 mt-0.5" />
        <p className="text-[11px] text-[#737373] leading-relaxed">
          Informational Preview Only — Displays your submitted order details for
          verification. Not a printable or negotiable financial instrument.
        </p>
      </div>
    </div>
  );
}
