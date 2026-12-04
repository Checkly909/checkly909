import { describe, expect, it } from "vitest";
import {
  DEFAULT_QUANTITY_OPTIONS,
  MAX_QUANTITY,
  MIN_QUANTITY,
  defaultQuantity,
  detectQuantityMode,
  isContiguousRange,
  isQuantityAllowed,
  normalizeQuantityOptions,
  parseQuantityList,
  quantityLabel,
  rangeToOptions,
} from "@/lib/catalog/quantity";
import { sanitizeDeliveryInformation } from "@/lib/catalog/settings";
import { MAX_DELIVERY_INFORMATION_LENGTH } from "@/lib/catalog/limits";
import {
  CHECK_LAYOUTS,
  CHECK_SAMPLE_DATA,
  CHECK_THUMB_DATA,
  formatCheckAmount,
  formatCheckDate,
} from "@/lib/catalog/checkLayouts";
import { validateProductForm } from "@/lib/validation/forms";
import { DEFAULT_PRODUCTS } from "@/lib/catalog/defaults";
import type { PreviewLayout, Product } from "@/types/checkly";

const bySlug = (slug: string): Product => DEFAULT_PRODUCTS.find((p) => p.slug === slug)!;

const PERSONAL_DETAILS = {
  account_holder_name: "Jordan Taylor",
  street_address: "420 Maple Avenue",
  city_state_postal: "Austin, TX 78701",
};

describe("Quantity rule helpers", () => {
  it("defaults Personal Single and Business checks to 1–6", () => {
    expect([...DEFAULT_QUANTITY_OPTIONS]).toEqual([1, 2, 3, 4, 5, 6]);
    expect(bySlug("personal-single").quantity_options).toEqual([1, 2, 3, 4, 5, 6]);
    expect(bySlug("business-checks").quantity_options).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("cleans whatever the admin or the browser sends", () => {
    expect(normalizeQuantityOptions([3, 1, 1, 2])).toEqual([1, 2, 3]);
    expect(normalizeQuantityOptions(["2", "1", "x", "", null, undefined])).toEqual([1, 2]);
    expect(normalizeQuantityOptions([0, -4, 2.5, 100])).toEqual([]);
    expect(normalizeQuantityOptions(null)).toEqual([]);
    expect(normalizeQuantityOptions([MIN_QUANTITY, MAX_QUANTITY])).toEqual([1, 99]);
  });

  it("parses comma or space separated lists from the admin editor", () => {
    expect(parseQuantityList("1, 2, 3, 5")).toEqual([1, 2, 3, 5]);
    expect(parseQuantityList("2 4 6")).toEqual([2, 4, 6]);
    expect(parseQuantityList("10;5;1")).toEqual([1, 5, 10]);
    expect(parseQuantityList("")).toEqual([]);
  });

  it("builds a range from min and max in either order, inside the allowed bounds", () => {
    expect(rangeToOptions(1, 6)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(rangeToOptions(6, 1)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(rangeToOptions(0, 500)).toHaveLength(MAX_QUANTITY);
    expect(rangeToOptions(3, 3)).toEqual([3]);
  });

  it("labels a run of quantities as a range and anything else plainly", () => {
    expect(quantityLabel([1, 2, 3, 4, 5, 6])).toBe("Quantity (1–6 checks)");
    expect(quantityLabel([2, 3, 4])).toBe("Quantity (2–4 checks)");
    expect(quantityLabel([1, 2, 3, 5])).toBe("Quantity");
    expect(quantityLabel([1, 2, 3, 5, 10])).toBe("Quantity");
    expect(quantityLabel([4])).toBe("Quantity (4 check)");
    expect(quantityLabel([])).toBe("Quantity");
  });

  it("detects how the admin editor should open and picks the first allowed quantity", () => {
    expect(detectQuantityMode([1, 2, 3, 4, 5, 6])).toBe("range");
    expect(detectQuantityMode([1, 2, 3, 5])).toBe("custom");
    expect(isContiguousRange([5, 6, 7])).toBe(true);
    expect(isContiguousRange([5, 7])).toBe(false);
    expect(defaultQuantity([2, 4, 6])).toBe(2);
    expect(defaultQuantity([])).toBe(MIN_QUANTITY);
  });
});

describe("Quantity validation follows the admin-saved rule", () => {
  it("accepts 1 and 6, and rejects 7, for Personal Single and Business checks", () => {
    for (const slug of ["personal-single", "business-checks"]) {
      const product = bySlug(slug);
      expect(quantityLabel(product.quantity_options)).toBe("Quantity (1–6 checks)");
      expect(validateProductForm(product, 1, PERSONAL_DETAILS).errors.quantity).toBeUndefined();
      expect(validateProductForm(product, 6, PERSONAL_DETAILS).errors.quantity).toBeUndefined();
      expect(validateProductForm(product, 7, PERSONAL_DETAILS).errors.quantity).toBeDefined();
      expect(validateProductForm(product, 0, PERSONAL_DETAILS).errors.quantity).toBeDefined();
      expect(validateProductForm(product, 2.5, PERSONAL_DETAILS).errors.quantity).toBeDefined();
    }
  });

  it("keeps Cashier's and Bill Pay rules separate from the 1–6 products", () => {
    const cashiers = bySlug("cashiers-checks");
    const billPay = bySlug("bill-pay-checks");
    const cashiersDetails = {
      remitter_name: "Avery Mensah",
      remitter_address: "14 Kensington High St, London",
      payee_name: "Crestview Escrow Services",
      amount_usd: "2500.00",
    };
    // 4 is not offered for cashier's checks even though it is valid for personal checks
    expect(validateProductForm(cashiers, 4, cashiersDetails).errors.quantity).toBeDefined();
    expect(validateProductForm(cashiers, 5, cashiersDetails).errors.quantity).toBeUndefined();
    expect(isQuantityAllowed(billPay.quantity_options, 10)).toBe(true);
    expect(isQuantityAllowed(cashiers.quantity_options, 10)).toBe(false);
    expect(quantityLabel(cashiers.quantity_options)).toBe("Quantity");
  });

  it("reflects a range the admin changes, on the label and in validation", () => {
    const product: Product = {
      ...bySlug("personal-single"),
      quantity_options: rangeToOptions(2, 4),
    };
    expect(quantityLabel(product.quantity_options)).toBe("Quantity (2–4 checks)");
    expect(validateProductForm(product, 1, PERSONAL_DETAILS).errors.quantity).toBeDefined();
    expect(validateProductForm(product, 2, PERSONAL_DETAILS).errors.quantity).toBeUndefined();
    expect(validateProductForm(product, 4, PERSONAL_DETAILS).errors.quantity).toBeUndefined();
    expect(validateProductForm(product, 5, PERSONAL_DETAILS).errors.quantity).toBeDefined();
    expect(validateProductForm(product, 5, PERSONAL_DETAILS).errors.quantity).toContain("2, 3, 4");
  });

  it("blocks ordering when a product somehow has no allowed quantity", () => {
    const product: Product = { ...bySlug("personal-single"), quantity_options: [] };
    const result = validateProductForm(product, 1, PERSONAL_DETAILS);
    expect(result.valid).toBe(false);
    expect(result.errors.quantity).toContain("cannot be ordered");
  });
});

describe("Delivery information from the admin dashboard", () => {
  it("keeps plain text and line breaks, trimmed to the allowed length", () => {
    expect(sanitizeDeliveryInformation("  Printed in one business day. ")).toBe(
      "Printed in one business day."
    );
    expect(sanitizeDeliveryInformation("First line.\r\nSecond line.")).toBe(
      "First line.\nSecond line."
    );
    expect(sanitizeDeliveryInformation("x".repeat(MAX_DELIVERY_INFORMATION_LENGTH + 25))).toHaveLength(
      MAX_DELIVERY_INFORMATION_LENGTH
    );
  });

  it("treats anything that is not a string as empty", () => {
    expect(sanitizeDeliveryInformation(undefined)).toBe("");
    expect(sanitizeDeliveryInformation(null)).toBe("");
    expect(sanitizeDeliveryInformation({ note: "nope" })).toBe("");
    expect(sanitizeDeliveryInformation(42)).toBe("");
  });
});

describe("Check preview layouts", () => {
  const layouts: PreviewLayout[] = [
    "personal-single",
    "business-voucher",
    "cashiers-check",
    "bill-pay",
  ];

  it("gives every check type its own labels and sample details", () => {
    for (const layout of layouts) {
      const meta = CHECK_LAYOUTS[layout];
      expect(meta.label.length).toBeGreaterThan(0);
      expect(meta.payeeLabel.length).toBeGreaterThan(0);
      expect(meta.payeePlaceholder.length).toBeGreaterThan(0);
      expect(Object.keys(CHECK_SAMPLE_DATA[layout]).length).toBeGreaterThan(0);
      // Thumbnail samples are short so a whole check fits on a small tile
      for (const value of Object.values(CHECK_THUMB_DATA[layout])) {
        expect(value.length).toBeLessThanOrEqual(28);
      }
      if (meta.hasStub) {
        expect(meta.stub.columns.length).toBeGreaterThan(0);
      }
    }
    // Cashier's checks and bill pay checks are worded differently from personal checks
    expect(CHECK_LAYOUTS["cashiers-check"].dateLabel).toBe("Issue date");
    expect(CHECK_LAYOUTS["bill-pay"].dateLabel).toBe("Due date");
    expect(CHECK_LAYOUTS["personal-single"].hasStub).toBe(false);
    expect(CHECK_LAYOUTS["business-voucher"].hasStub).toBe(true);
  });

  it("formats the date and amount the way they are printed on a check", () => {
    expect(formatCheckDate("2026-12-04")).toBe("Dec 4, 2026");
    expect(formatCheckDate("not a date")).toBe("not a date");
    expect(formatCheckAmount("1250.5")).toBe("1,250.50");
    expect(formatCheckAmount("$1,450.00")).toBe("1,450.00");
    expect(formatCheckAmount("abc")).toBe("");
    expect(formatCheckAmount("-5")).toBe("");
  });
});
