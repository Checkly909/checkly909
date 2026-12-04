import type { PreviewLayout } from "@/types/checkly";

export interface CheckLayoutMeta {
  /** Short name shown on the preview chip and in labels. */
  label: string;
  /** One check, as a countable noun phrase. */
  unit: string;
  /** Field wording that differs per check type. */
  payeeLabel: string[];
  dateLabel: string;
  memoLabel: string;
  holderCaption: string;
  payeePlaceholder: string;
  holderPlaceholder: string;
  /** Whether a detachable voucher / remittance stub is printed below. */
  hasStub: boolean;
  stub: { label: string; columns: { caption: string; slot: string; fallbackKey: string }[] };
}

const NO_STUB = {
  label: "",
  columns: [],
};

export const CHECK_LAYOUTS: Record<PreviewLayout, CheckLayoutMeta> = {
  "personal-single": {
    label: "Personal check",
    unit: "Personal Single Check",
    payeeLabel: ["Pay to the", "order of"],
    dateLabel: "Date",
    memoLabel: "Memo",
    holderCaption: "Account holder",
    payeePlaceholder: "Payee name",
    holderPlaceholder: "Your name",
    hasStub: false,
    stub: NO_STUB,
  },
  "business-voucher": {
    label: "Business check",
    unit: "Business Check",
    payeeLabel: ["Pay to the", "order of"],
    dateLabel: "Date",
    memoLabel: "Memo",
    holderCaption: "Business",
    payeePlaceholder: "Vendor or payee",
    holderPlaceholder: "Business or company name",
    hasStub: true,
    stub: {
      label: "Voucher record",
      columns: [
        { caption: "Voucher #", slot: "voucher_ref", fallbackKey: "invoice_reference" },
        { caption: "Date", slot: "date", fallbackKey: "check_date" },
        { caption: "Contact", slot: "contact_name", fallbackKey: "authorized_contact" },
        { caption: "Amount", slot: "amount", fallbackKey: "amount_usd" },
      ],
    },
  },
  "cashiers-check": {
    label: "Cashier's check",
    unit: "Cashier's Check",
    payeeLabel: ["Pay to the", "order of"],
    dateLabel: "Issue date",
    memoLabel: "Purpose",
    holderCaption: "Remitter",
    payeePlaceholder: "Payee or organization",
    holderPlaceholder: "Remitter name",
    hasStub: false,
    stub: NO_STUB,
  },
  "bill-pay": {
    label: "Bill pay check",
    unit: "Bill Pay Check",
    payeeLabel: ["Pay to"],
    dateLabel: "Due date",
    memoLabel: "Memo",
    holderCaption: "Payer",
    payeePlaceholder: "Biller or company",
    holderPlaceholder: "Your name",
    hasStub: true,
    stub: {
      label: "Remittance stub",
      columns: [
        { caption: "Account #", slot: "voucher_ref", fallbackKey: "biller_account_ref" },
        { caption: "Biller", slot: "payee", fallbackKey: "biller_name" },
        { caption: "Due date", slot: "date", fallbackKey: "due_date" },
        { caption: "Amount", slot: "amount", fallbackKey: "amount_usd" },
      ],
    },
  },
};

/** Short, locale-stable date for the check (e.g. 2026-12-04 -> "Dec 4, 2026"). */
export function formatCheckDate(raw: string): string {
  const match = raw.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return raw.trim();
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const month = months[Number(match[2]) - 1];
  return month ? `${month} ${Number(match[3])}, ${match[1]}` : raw.trim();
}

/** Formats the amount box (e.g. 1250.5 -> "1,250.50", "$1,450.00" -> "1,450.00").
 *  Anything that is not a positive amount — negative, zero, half-typed text — prints blank. */
export function formatCheckAmount(raw: string): string {
  const text = raw.trim();
  if (!/^\$?\s*\d[\d,]*(\.\d*)?$/.test(text)) return "";
  const num = Number(text.replace(/[^0-9.]/g, ""));
  if (!Number.isFinite(num) || num <= 0) return "";
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

/** Sample details used when a check is shown as an illustration (hero, category tiles). */
export const CHECK_SAMPLE_DATA: Record<PreviewLayout, Record<string, string>> = {
  "personal-single": {
    account_holder_name: "Jordan Taylor",
    street_address: "420 Maple Avenue",
    city_state_postal: "Austin, TX 78701",
    institution_name: "First Horizon Credit Union",
    starting_check_number: "1001",
    payee_name: "Riverside Property Management",
    amount_usd: "1450.00",
    check_date: "2026-12-04",
    memo: "December rent",
  },
  "business-voucher": {
    company_name: "Northstar Logistics LLC",
    department_dba: "Accounts Payable",
    business_address: "850 Commerce Blvd, Suite 400",
    business_city_region: "Toronto, ON M5V 2T6",
    authorized_contact: "Morgan Ellis",
    starting_check_number: "5001",
    payee_name: "Apex Office Supply Co.",
    invoice_reference: "INV-2026-0419",
    amount_usd: "1250.00",
    check_date: "2026-12-04",
    memo: "Q4 supply retainer",
  },
  "cashiers-check": {
    remitter_name: "Avery Mensah",
    remitter_address: "14 Kensington High St, London W8 4PT",
    payee_name: "Crestview Escrow Services",
    amount_usd: "2500.00",
    issue_date: "2026-12-04",
    purpose_memo: "Security deposit",
    branch_label: "Main Operations Desk",
  },
  "bill-pay": {
    payer_name: "Cameron Brooks",
    payer_address: "77 Cedar Lane, Chicago, IL 60611",
    biller_name: "Metro Utility Services",
    biller_account_ref: "ACCT-994821",
    amount_usd: "185.50",
    due_date: "2026-12-20",
    memo: "November statement",
  },
};

/** Shorter sample details, so a whole check stays legible at the size of a category tile. */
export const CHECK_THUMB_DATA: Record<PreviewLayout, Record<string, string>> = {
  "personal-single": {
    account_holder_name: "Ava Brooks",
    street_address: "12 Elm Street",
    city_state_postal: "Austin, TX 78701",
    starting_check_number: "1042",
    payee_name: "City Rentals",
    amount_usd: "450.00",
    check_date: "2026-12-04",
    memo: "December rent",
  },
  "business-voucher": {
    company_name: "Northstar LLC",
    business_address: "800 Commerce Blvd",
    business_city_region: "Toronto, ON M5V 2T6",
    authorized_contact: "M. Ellis",
    starting_check_number: "5001",
    payee_name: "Apex Supply",
    invoice_reference: "INV-2041",
    amount_usd: "1250.00",
    check_date: "2026-12-04",
    memo: "Supplies",
  },
  "cashiers-check": {
    remitter_name: "Avery Kim",
    remitter_address: "14 High Street, London",
    payee_name: "Crestview",
    amount_usd: "2500.00",
    issue_date: "2026-12-04",
    purpose_memo: "Deposit",
  },
  "bill-pay": {
    payer_name: "Cameron Lee",
    payer_address: "77 Cedar Lane",
    biller_name: "Metro Utilities",
    biller_account_ref: "ACCT-9948",
    amount_usd: "185.50",
    due_date: "2026-12-20",
    memo: "November",
  },
};
