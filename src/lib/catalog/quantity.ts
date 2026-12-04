/**
 * Quantity rules, shared by the storefront, cart, checkout, admin and tests.
 *
 * `products.quantity_options` is the single source of truth: whatever list the
 * admin saves is what customers can choose, and what the order API accepts.
 */

export const MIN_QUANTITY = 1;
/** The default rule for Personal Single and Business checks. */
export const DEFAULT_QUANTITY_OPTIONS: readonly number[] = [1, 2, 3, 4, 5, 6];
/** Upper bound for a single line, so a mistyped admin range cannot create thousands of options. */
export const MAX_QUANTITY = 99;
/** Above this many options the storefront shows a dropdown instead of chips. */
export const MAX_QUANTITY_CHIPS = 8;

/** Keeps whole numbers inside the allowed bounds, removes duplicates and sorts ascending. */
export function normalizeQuantityOptions(input: readonly unknown[] | null | undefined): number[] {
  const unique = new Set<number>();
  for (const value of input ?? []) {
    const num = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : Number.NaN;
    if (Number.isInteger(num) && num >= MIN_QUANTITY && num <= MAX_QUANTITY) {
      unique.add(num);
    }
  }
  return Array.from(unique).sort((a, b) => a - b);
}

/** Parses "1, 2, 3" / "2 4 6" style input from the admin dashboard. */
export function parseQuantityList(raw: string): number[] {
  return normalizeQuantityOptions(raw.split(/[\s,;]+/));
}

/** True when the list runs 1, 2, 3… without gaps. */
export function isContiguousRange(options: readonly number[]): boolean {
  const list = normalizeQuantityOptions(options);
  for (let index = 1; index < list.length; index += 1) {
    if (list[index] !== list[index - 1] + 1) return false;
  }
  return true;
}

/** Every quantity from `min` to `max`, clamped to the allowed bounds. */
export function rangeToOptions(min: number, max: number): number[] {
  const low = Math.max(MIN_QUANTITY, Math.min(min, max));
  const high = Math.min(MAX_QUANTITY, Math.max(min, max));
  if (!Number.isFinite(low) || !Number.isFinite(high) || high < low) return [];
  return Array.from({ length: high - low + 1 }, (_, index) => low + index);
}

/** How the admin editor should open for an existing list: a run of numbers, or specific values. */
export function detectQuantityMode(options: readonly number[]): "range" | "custom" {
  return isContiguousRange(options) ? "range" : "custom";
}

/**
 * The customer-facing label. A run of numbers reads as a range, e.g.
 * "Quantity (1–6 checks)"; any other list keeps the plain "Quantity".
 */
export function quantityLabel(options: readonly number[]): string {
  const list = normalizeQuantityOptions(options);
  if (list.length === 0 || !isContiguousRange(list)) return "Quantity";
  if (list.length === 1) return `Quantity (${list[0]} check)`;
  return `Quantity (${list[0]}–${list[list.length - 1]} checks)`;
}

/** The first allowed quantity — the one a new order starts with. */
export function defaultQuantity(options: readonly number[]): number {
  return normalizeQuantityOptions(options)[0] ?? MIN_QUANTITY;
}

/** Validation used wherever a quantity arrives from the browser. */
export function isQuantityAllowed(options: readonly number[], quantity: unknown): boolean {
  return (
    typeof quantity === "number" &&
    Number.isInteger(quantity) &&
    normalizeQuantityOptions(options).includes(quantity)
  );
}
