import crypto from "node:crypto";
import {
  getAppUrl,
  getMissingFlutterwaveKeys,
  isFlutterwaveConfigured,
} from "@/lib/config/env";

const FLW_API_BASE = "https://api.flutterwave.com/v3";

export interface InitializeFlutterwaveInput {
  txRef: string;
  amountNgn: number;
  customerEmail: string;
  customerName: string;
  customerPhone?: string;
  orderNumber: string;
  orderId: string;
}

export type InitializeFlutterwaveResult =
  | { ok: true; paymentLink: string; txRef: string }
  | {
      ok: false;
      code: "MISSING_CREDENTIALS" | "GATEWAY_ERROR";
      message: string;
      missingKeys?: string[];
    };

/** Minimal, card-free description of a Flutterwave transaction that is safe to persist. */
export interface FlutterwaveTransactionSummary {
  id: string | number | null;
  tx_ref: string | null;
  status: string | null;
  currency: string | null;
  amount: number | null;
  charged_amount: number | null;
  flw_ref: string | null;
  charged_at: string | null;
  created_at: string | null;
  payment_type: string | null;
}

export interface VerifyFlutterwaveResult {
  /**
   * true  = Flutterwave answered definitively (see `verified`).
   * false = the transaction could not be verified right now (network, gateway or config problem).
   */
  ok: boolean;
  outcome: "verified" | "rejected" | "error";
  verified: boolean;
  status: string;
  transactionId?: string;
  txRef?: string;
  chargedAmount?: number;
  currency?: string;
  summary?: FlutterwaveTransactionSummary;
  reason?: string;
}

/**
 * Initializes a Flutterwave v3 Standard hosted NGN payment session.
 * Server-side only — relies on FLW_SECRET_KEY. The returned link is the only
 * thing the browser needs, so no secret ever reaches the client.
 */
export async function initializeFlutterwavePayment(
  input: InitializeFlutterwaveInput
): Promise<InitializeFlutterwaveResult> {
  if (!isFlutterwaveConfigured()) {
    return {
      ok: false,
      code: "MISSING_CREDENTIALS",
      message:
        "Flutterwave API credentials are not configured. Set FLW_PUBLIC_KEY, FLW_SECRET_KEY, and FLW_SECRET_HASH on the server to enable live or test NGN checkout.",
      missingKeys: getMissingFlutterwaveKeys(),
    };
  }

  const secretKey = process.env.FLW_SECRET_KEY!;
  const redirectUrl = `${getAppUrl()}/checkout/callback?order=${encodeURIComponent(
    input.orderNumber
  )}`;

  const payload = {
    tx_ref: input.txRef,
    amount: Math.round(input.amountNgn),
    currency: "NGN",
    redirect_url: redirectUrl,
    customer: {
      email: input.customerEmail,
      name: input.customerName,
      phonenumber: input.customerPhone || undefined,
    },
    meta: {
      order_id: input.orderId,
      order_number: input.orderNumber,
      platform: "Checkly",
    },
    customizations: {
      title: "Checkly Order Payment",
      description: `Payment for Checkly order ${input.orderNumber}`,
    },
  };

  try {
    const response = await fetch(`${FLW_API_BASE}/payments`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => null);

    if (!response.ok || data?.status !== "success" || !data?.data?.link) {
      return {
        ok: false,
        code: "GATEWAY_ERROR",
        message:
          data?.message ||
          "Flutterwave did not return a payment checkout link.",
      };
    }

    return {
      ok: true,
      paymentLink: String(data.data.link),
      txRef: input.txRef,
    };
  } catch (err) {
    return {
      ok: false,
      code: "GATEWAY_ERROR",
      message:
        err instanceof Error
          ? err.message
          : "Network error while contacting Flutterwave.",
    };
  }
}

export function summarizeFlutterwaveTransaction(
  tx: unknown
): FlutterwaveTransactionSummary {
  const row = (tx ?? {}) as Record<string, unknown>;
  const str = (value: unknown) =>
    typeof value === "string" && value.length > 0 ? value : null;
  const num = (value: unknown) =>
    typeof value === "number" && Number.isFinite(value) ? value : null;

  return {
    id:
      typeof row.id === "number" || typeof row.id === "string" ? row.id : null,
    tx_ref: str(row.tx_ref),
    status: str(row.status),
    currency: str(row.currency),
    amount: num(row.amount),
    charged_amount: num(row.charged_amount),
    flw_ref: str(row.flw_ref),
    charged_at: str(row.charged_at),
    created_at: str(row.created_at),
    payment_type: str(row.payment_type),
  };
}

/**
 * Verifies a Flutterwave transaction directly against Flutterwave's v3 API.
 * Never trusts client-supplied redirect query parameters or webhook payloads alone.
 */
export async function verifyFlutterwaveTransaction(params: {
  transactionId: string;
  expectedTxRef: string;
  expectedAmountNgn: number;
}): Promise<VerifyFlutterwaveResult> {
  if (!isFlutterwaveConfigured()) {
    return {
      ok: false,
      outcome: "error",
      verified: false,
      status: "unconfigured",
      reason: "Flutterwave secret key is not configured.",
    };
  }

  const secretKey = process.env.FLW_SECRET_KEY!;

  try {
    const response = await fetch(
      `${FLW_API_BASE}/transactions/${encodeURIComponent(
        params.transactionId
      )}/verify`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/json",
        },
        cache: "no-store",
      }
    );

    const json = await response.json().catch(() => null);
    const tx = json?.data;

    if (!response.ok || json?.status !== "success" || !tx) {
      // Not a definitive answer about the money: callers must leave the payment pending.
      return {
        ok: false,
        outcome: "error",
        verified: false,
        status: "unverified",
        reason:
          json?.message || "Flutterwave could not return this transaction.",
      };
    }

    const evaluation = evaluateFlutterwaveVerification({
      txStatus: String(tx.status ?? ""),
      txRef: String(tx.tx_ref ?? ""),
      currency: String(tx.currency ?? ""),
      chargedAmount: Number(tx.charged_amount ?? tx.amount ?? 0),
      expectedTxRef: params.expectedTxRef,
      expectedAmountNgn: params.expectedAmountNgn,
    });

    return {
      ok: true,
      outcome: evaluation.verified ? "verified" : "rejected",
      verified: evaluation.verified,
      status: String(tx.status ?? "unknown"),
      transactionId:
        tx.id !== undefined && tx.id !== null ? String(tx.id) : params.transactionId,
      txRef: String(tx.tx_ref ?? ""),
      chargedAmount: Number(tx.charged_amount ?? tx.amount ?? 0),
      currency: String(tx.currency ?? ""),
      summary: summarizeFlutterwaveTransaction(tx),
      reason: evaluation.reason,
    };
  } catch (err) {
    return {
      ok: false,
      outcome: "error",
      verified: false,
      status: "error",
      reason:
        err instanceof Error
          ? err.message
          : "Network error during Flutterwave verification.",
    };
  }
}

/**
 * Pure verification rule check so both production verification and unit tests share
 * the exact same validation contract.
 */
export function evaluateFlutterwaveVerification(input: {
  txStatus: string;
  txRef: string;
  currency: string;
  chargedAmount: number;
  expectedTxRef: string;
  expectedAmountNgn: number;
}): { verified: boolean; reason?: string } {
  if (input.txStatus.toLowerCase() !== "successful") {
    return {
      verified: false,
      reason: `Transaction status is "${input.txStatus}", not "successful".`,
    };
  }
  if (input.txRef !== input.expectedTxRef) {
    return {
      verified: false,
      reason: "Transaction reference does not match the order payment record.",
    };
  }
  if (input.currency.toUpperCase() !== "NGN") {
    return {
      verified: false,
      reason: `Unexpected currency "${input.currency}". Expected NGN.`,
    };
  }
  if (input.chargedAmount < Math.round(input.expectedAmountNgn)) {
    return {
      verified: false,
      reason: `Paid amount (${input.chargedAmount} NGN) is less than expected (${Math.round(
        input.expectedAmountNgn
      )} NGN).`,
    };
  }
  return { verified: true };
}

/**
 * Timing-safe verification of Flutterwave webhook `verif-hash` header against FLW_SECRET_HASH.
 */
export function verifyFlutterwaveWebhookSignature(
  receivedHash: string | null,
  expectedSecretHash = process.env.FLW_SECRET_HASH
): boolean {
  if (!receivedHash || !expectedSecretHash) {
    return false;
  }
  const a = Buffer.from(receivedHash.trim());
  const b = Buffer.from(expectedSecretHash.trim());
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}
