export interface PricedLineItem {
  unit_price_usd: number;
  quantity: number;
}

export interface OrderCurrencyTotals {
  subtotalUsd: number;
  deliveryUsd: number;
  totalUsd: number;
  exchangeRate: number;
  totalNgn: number;
}

export function roundUsd(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

/**
 * Rounds NGN payable amounts to the nearest whole Naira (standard for NGN checkouts).
 */
export function roundNgn(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round(amount);
}

export function convertUsdToNgn(usdAmount: number, exchangeRate: number): number {
  if (!Number.isFinite(usdAmount) || !Number.isFinite(exchangeRate)) {
    return 0;
  }
  if (usdAmount < 0 || exchangeRate <= 0) {
    throw new Error("Invalid amount or exchange rate for currency conversion.");
  }
  return roundNgn(roundUsd(usdAmount) * exchangeRate);
}

export interface UsdOrderTotals {
  subtotalUsd: number;
  deliveryUsd: number;
  totalUsd: number;
}

/** USD-only totals, independent of any exchange rate. */
export function calculateUsdTotals(
  items: PricedLineItem[],
  deliveryUsd: number
): UsdOrderTotals {
  const rawSubtotal = items.reduce((sum, item) => {
    const line = roundUsd(item.unit_price_usd) * Math.max(0, item.quantity);
    return sum + line;
  }, 0);

  const subtotalUsd = roundUsd(rawSubtotal);
  const safeDeliveryUsd = roundUsd(Math.max(0, deliveryUsd));
  return {
    subtotalUsd,
    deliveryUsd: safeDeliveryUsd,
    totalUsd: roundUsd(subtotalUsd + safeDeliveryUsd),
  };
}

export function calculateOrderTotals(
  items: PricedLineItem[],
  deliveryUsd: number,
  exchangeRate: number
): OrderCurrencyTotals {
  if (exchangeRate <= 0 || !Number.isFinite(exchangeRate)) {
    throw new Error("Exchange rate must be a positive number.");
  }

  const usd = calculateUsdTotals(items, deliveryUsd);
  return {
    ...usd,
    exchangeRate,
    totalNgn: convertUsdToNgn(usd.totalUsd, exchangeRate),
  };
}

export function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(roundUsd(amount));
}

export function formatNgn(amount: number): string {
  const rounded = roundNgn(amount);
  return `₦${new Intl.NumberFormat("en-NG", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(rounded)}`;
}

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];
const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

function convertHundreds(num: number): string {
  let words = "";
  if (num >= 100) {
    words += `${ONES[Math.floor(num / 100)]} Hundred`;
    num %= 100;
    if (num > 0) words += " ";
  }
  if (num >= 20) {
    words += TENS[Math.floor(num / 10)];
    if (num % 10 > 0) words += `-${ONES[num % 10]}`;
  } else if (num > 0) {
    words += ONES[num];
  }
  return words;
}

/**
 * Formats an entered currency value into readable English amount words for the
 * live informational preview.
 */
export function formatAmountInWords(rawValue: string): string {
  const cleaned = rawValue.replace(/[^0-9.]/g, "");
  const parsed = Number.parseFloat(cleaned);
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed >= 1_000_000_000) {
    return "";
  }

  const dollars = Math.floor(parsed);
  const cents = Math.round((parsed - dollars) * 100);

  const parts: string[] = [];
  const millions = Math.floor(dollars / 1_000_000);
  const thousands = Math.floor((dollars % 1_000_000) / 1000);
  const remainder = dollars % 1000;

  if (millions > 0) parts.push(`${convertHundreds(millions)} Million`);
  if (thousands > 0) parts.push(`${convertHundreds(thousands)} Thousand`);
  if (remainder > 0) parts.push(convertHundreds(remainder));
  if (parts.length === 0) parts.push("Zero");

  const centsStr = String(cents).padStart(2, "0");
  return `${parts.join(" ")} and ${centsStr}/100 Dollars`;
}
