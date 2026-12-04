import { afterEach, describe, expect, it, vi } from "vitest";
import {
  calculateOrderTotals,
  calculateUsdTotals,
  convertUsdToNgn,
  formatAmountInWords,
  formatNgn,
  formatUsd,
} from "@/lib/currency/converter";
import {
  validateDeliveryAddress,
  validateProductForm,
} from "@/lib/validation/forms";
import {
  DEFAULT_DELIVERY_OPTIONS,
  DEFAULT_PRODUCTS,
} from "@/lib/catalog/defaults";
import {
  evaluateFlutterwaveVerification,
  initializeFlutterwavePayment,
  summarizeFlutterwaveTransaction,
  verifyFlutterwaveWebhookSignature,
} from "@/lib/payments/flutterwave";
import {
  generateOrderNumber,
  generateTransactionRef,
} from "@/lib/utils";
import { getIntegrationStatus } from "@/lib/config/env";

describe("Currency & Exchange Rate Engine", () => {
  it("calculates USD subtotal, delivery, total, and NGN conversion accurately", () => {
    const totals = calculateOrderTotals(
      [{ unit_price_usd: 10, quantity: 2 }],
      5,
      1500
    );
    expect(totals.subtotalUsd).toBe(20);
    expect(totals.deliveryUsd).toBe(5);
    expect(totals.totalUsd).toBe(25);
    expect(totals.exchangeRate).toBe(1500);
    expect(totals.totalNgn).toBe(37500);
    expect(formatUsd(totals.totalUsd)).toBe("$25.00");
    expect(formatNgn(totals.totalNgn)).toBe("₦37,500");
  });

  it("reflects admin exchange rate updates for new checkouts while preserving prior snapshots", () => {
    const orderBefore = calculateOrderTotals(
      [{ unit_price_usd: 18, quantity: 2 }],
      6,
      1500
    );
    const orderAfter = calculateOrderTotals(
      [{ unit_price_usd: 18, quantity: 2 }],
      6,
      1650
    );
    expect(orderBefore.totalUsd).toBe(42);
    expect(orderBefore.totalNgn).toBe(63000);
    expect(orderAfter.totalNgn).toBe(69300);
    expect(orderBefore.exchangeRate).toBe(1500);
  });

  it("rounds fractional NGN amounts appropriately", () => {
    expect(convertUsdToNgn(19.99, 1525.5)).toBe(30495);
  });

  it("computes USD totals without needing an exchange rate (rate-less display)", () => {
    const usd = calculateUsdTotals(
      [
        { unit_price_usd: 18, quantity: 3 },
        { unit_price_usd: 28, quantity: 2 },
      ],
      6
    );
    expect(usd).toEqual({ subtotalUsd: 110, deliveryUsd: 6, totalUsd: 116 });

    // Same USD figures as the full calculation, so the rate-less preview never disagrees with checkout.
    const full = calculateOrderTotals(
      [
        { unit_price_usd: 18, quantity: 3 },
        { unit_price_usd: 28, quantity: 2 },
      ],
      6,
      1500
    );
    expect(full.subtotalUsd).toBe(usd.subtotalUsd);
    expect(full.deliveryUsd).toBe(usd.deliveryUsd);
    expect(full.totalUsd).toBe(usd.totalUsd);
    expect(full.totalNgn).toBe(174000);
  });

  it("formats amount in words cleanly for live preview", () => {
    expect(formatAmountInWords("1250.75")).toBe(
      "One Thousand Two Hundred Fifty and 75/100 Dollars"
    );
    expect(formatAmountInWords("")).toBe("");
  });
});

describe("Product Categories & Form Validation", () => {
  it("defines all four required product categories with proper quantity rules", () => {
    const slugs = DEFAULT_PRODUCTS.map((p) => p.slug);
    expect(slugs).toEqual([
      "personal-single",
      "business-checks",
      "cashiers-checks",
      "bill-pay-checks",
    ]);

    const personal = DEFAULT_PRODUCTS.find((p) => p.slug === "personal-single")!;
    const business = DEFAULT_PRODUCTS.find((p) => p.slug === "business-checks")!;
    const cashiers = DEFAULT_PRODUCTS.find((p) => p.slug === "cashiers-checks")!;
    const billPay = DEFAULT_PRODUCTS.find((p) => p.slug === "bill-pay-checks")!;

    expect(personal.quantity_options).toEqual([1, 2, 3, 4, 5, 6]);
    expect(business.quantity_options).toEqual([1, 2, 3, 4, 5, 6]);
    // Cashier's and Bill Pay keep their own, independent rules.
    expect(cashiers.quantity_options).toEqual([1, 2, 3, 5]);
    expect(billPay.quantity_options).toEqual([1, 2, 3, 5, 10]);
  });

  it("validates Personal Single Checks required fields and enforces the quantity 1-6 rule", () => {
    const personal = DEFAULT_PRODUCTS.find((p) => p.slug === "personal-single")!;

    const badQty = validateProductForm(personal, 7, {
      account_holder_name: "Jordan Taylor",
      street_address: "420 Maple Ave",
      city_state_postal: "Austin, TX 78701",
    });
    expect(badQty.valid).toBe(false);
    expect(badQty.errors.quantity).toBeDefined();

    const missingReq = validateProductForm(personal, 3, {});
    expect(missingReq.valid).toBe(false);
    expect(missingReq.errors.account_holder_name).toBeDefined();
    expect(missingReq.errors.street_address).toBeDefined();
    expect(missingReq.errors.city_state_postal).toBeDefined();

    const valid = validateProductForm(personal, 4, {
      account_holder_name: "Jordan Taylor",
      street_address: "420 Maple Ave",
      city_state_postal: "Austin, TX 78701",
      amount_usd: "250.00",
    });
    expect(valid.valid).toBe(true);
  });

  it("validates Cashier's Checks and Bill Pay Checks dedicated fields", () => {
    const cashiers = DEFAULT_PRODUCTS.find((p) => p.slug === "cashiers-checks")!;
    const invalidCashier = validateProductForm(cashiers, 1, {
      remitter_name: "Avery Mensah",
    });
    expect(invalidCashier.valid).toBe(false);
    expect(invalidCashier.errors.payee_name).toBeDefined();
    expect(invalidCashier.errors.amount_usd).toBeDefined();

    const billPay = DEFAULT_PRODUCTS.find((p) => p.slug === "bill-pay-checks")!;
    const validBillPay = validateProductForm(billPay, 2, {
      payer_name: "Cameron Brooks",
      payer_address: "77 Cedar Lane, Chicago, IL 60611",
      biller_name: "Metro Utility Services",
      biller_account_ref: "ACCT-994821",
      amount_usd: "185.50",
      due_date: "2026-12-20",
    });
    expect(validBillPay.valid).toBe(true);
  });
});

describe("Delivery Address & Options Validation (USA, Canada, UK)", () => {
  it("validates US ZIP, Canadian Postal Code, and UK Postcode accurately", () => {
    const usValid = validateDeliveryAddress({
      recipient_name: "Jordan Taylor",
      email: "jordan@example.com",
      phone: "+1 512 555 0194",
      country: "US",
      street_address: "420 Maple Avenue",
      city: "Austin",
      state_region: "TX",
      postal_code: "78701",
    });
    expect(usValid.valid).toBe(true);

    const usInvalidZip = validateDeliveryAddress({
      recipient_name: "Jordan Taylor",
      email: "jordan@example.com",
      phone: "+1 512 555 0194",
      country: "US",
      street_address: "420 Maple Avenue",
      city: "Austin",
      state_region: "TX",
      postal_code: "SW1A 1AA",
    });
    expect(usInvalidZip.valid).toBe(false);
    expect(usInvalidZip.errors.postal_code).toBeDefined();

    const caValid = validateDeliveryAddress({
      recipient_name: "Morgan Ellis",
      email: "morgan@example.ca",
      phone: "+1 416 555 0148",
      country: "CA",
      street_address: "850 Commerce Blvd",
      city: "Toronto",
      state_region: "ON",
      postal_code: "M5V 2T6",
    });
    expect(caValid.valid).toBe(true);

    const ukValid = validateDeliveryAddress({
      recipient_name: "Avery Mensah",
      email: "avery@example.co.uk",
      phone: "+44 20 7946 0958",
      country: "GB",
      street_address: "14 Kensington High St",
      city: "London",
      state_region: "Greater London",
      postal_code: "W8 4PT",
    });
    expect(ukValid.valid).toBe(true);
  });

  it("provides delivery options covering US, CA, and GB", () => {
    expect(DEFAULT_DELIVERY_OPTIONS.length).toBeGreaterThanOrEqual(3);
    for (const country of ["US", "CA", "GB"] as const) {
      const available = DEFAULT_DELIVERY_OPTIONS.filter((o) =>
        o.countries.includes(country)
      );
      expect(available.length).toBeGreaterThan(0);
    }
  });
});

describe("Flutterwave Payment Verification & Missing Credentials Safety", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("reports missing credentials clearly and never simulates payment success", async () => {
    // Pin the environment so this contract holds even when a developer has real keys in .env.local.
    vi.stubEnv("FLW_PUBLIC_KEY", "");
    vi.stubEnv("FLW_SECRET_KEY", "");
    vi.stubEnv("FLW_SECRET_HASH", "");

    const status = getIntegrationStatus();
    expect(status.flutterwave.configured).toBe(false);
    expect(status.flutterwave.missingKeys).toContain("FLW_PUBLIC_KEY");
    expect(status.flutterwave.missingKeys).toContain("FLW_SECRET_KEY");
    expect(status.flutterwave.missingKeys).toContain("FLW_SECRET_HASH");

    const initResult = await initializeFlutterwavePayment({
      txRef: "FLW-TEST-123",
      amountNgn: 37500,
      customerEmail: "buyer@example.com",
      customerName: "Buyer Name",
      orderNumber: "CHK-20261203-ABC123",
      orderId: "00000000-0000-0000-0000-000000000000",
    });
    expect(initResult.ok).toBe(false);
    if (!initResult.ok) {
      expect(initResult.code).toBe("MISSING_CREDENTIALS");
    }
  });

  it("enforces strict server-side verification checks on Flutterwave responses", () => {
    expect(
      evaluateFlutterwaveVerification({
        txStatus: "successful",
        txRef: "FLW-CHK-1",
        currency: "NGN",
        chargedAmount: 37500,
        expectedTxRef: "FLW-CHK-1",
        expectedAmountNgn: 37500,
      }).verified
    ).toBe(true);

    // Reject underpayment
    expect(
      evaluateFlutterwaveVerification({
        txStatus: "successful",
        txRef: "FLW-CHK-1",
        currency: "NGN",
        chargedAmount: 37000,
        expectedTxRef: "FLW-CHK-1",
        expectedAmountNgn: 37500,
      }).verified
    ).toBe(false);

    // Reject non-NGN currency
    expect(
      evaluateFlutterwaveVerification({
        txStatus: "successful",
        txRef: "FLW-CHK-1",
        currency: "USD",
        chargedAmount: 37500,
        expectedTxRef: "FLW-CHK-1",
        expectedAmountNgn: 37500,
      }).verified
    ).toBe(false);

    // Reject mismatched tx_ref
    expect(
      evaluateFlutterwaveVerification({
        txStatus: "successful",
        txRef: "FLW-OTHER",
        currency: "NGN",
        chargedAmount: 37500,
        expectedTxRef: "FLW-CHK-1",
        expectedAmountNgn: 37500,
      }).verified
    ).toBe(false);

    // Reject non-successful status
    expect(
      evaluateFlutterwaveVerification({
        txStatus: "pending",
        txRef: "FLW-CHK-1",
        currency: "NGN",
        chargedAmount: 37500,
        expectedTxRef: "FLW-CHK-1",
        expectedAmountNgn: 37500,
      }).verified
    ).toBe(false);
  });

  it("stores only a card-free summary of a Flutterwave transaction", () => {
    const summary = summarizeFlutterwaveTransaction({
      id: 495123456,
      tx_ref: "FLW-CHK1-ABC",
      status: "successful",
      currency: "NGN",
      amount: 37500,
      charged_amount: 37500,
      flw_ref: "NIN/FLW/123",
      charged_at: "2026-12-03T10:00:00.000Z",
      created_at: "2026-12-03T09:59:00.000Z",
      payment_type: "card",
      card: { first_6digits: "553188", last_4digits: "6215", issuer: "MASTERCARD" },
      customer: { email: "buyer@example.com", phone_number: "08012345678" },
      account: { account_number: "0011223344" },
    });

    expect(summary.id).toBe(495123456);
    expect(summary.tx_ref).toBe("FLW-CHK1-ABC");
    expect(summary.status).toBe("successful");
    expect(summary.charged_amount).toBe(37500);
    expect(summary.flw_ref).toBe("NIN/FLW/123");
    expect(summary).not.toHaveProperty("card");
    expect(summary).not.toHaveProperty("customer");
    expect(summary).not.toHaveProperty("account");
    expect(JSON.stringify(summary)).not.toContain("553188");
    expect(JSON.stringify(summary)).not.toContain("buyer@example.com");
  });

  it("validates webhook verif-hash with timing-safe comparison", () => {
    expect(verifyFlutterwaveWebhookSignature("my-secret-hash", "my-secret-hash")).toBe(
      true
    );
    expect(verifyFlutterwaveWebhookSignature("wrong-hash", "my-secret-hash")).toBe(
      false
    );
    expect(verifyFlutterwaveWebhookSignature(null, "my-secret-hash")).toBe(false);
  });

  it("generates unique Checkly order numbers and transaction refs", () => {
    const o1 = generateOrderNumber();
    const o2 = generateOrderNumber();
    expect(o1).toMatch(/^CHK-\d{8}-[A-Z0-9]{6}$/);
    expect(o1).not.toBe(o2);

    const tx = generateTransactionRef(o1);
    expect(tx).toMatch(/^FLW-CHK\d{8}[A-Z0-9]{6}-[A-Z0-9]{6}$/);
  });
});
