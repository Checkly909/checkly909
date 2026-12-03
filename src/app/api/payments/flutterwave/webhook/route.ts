import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  isFlutterwaveConfigured,
  isFlutterwaveWebhookConfigured,
} from "@/lib/config/env";
import { confirmFlutterwavePayment } from "@/lib/payments/confirmation";
import { verifyFlutterwaveWebhookSignature } from "@/lib/payments/flutterwave";

/**
 * Flutterwave → Checkly. The payload only tells us *which* transaction to look at;
 * the signature is checked with a timing-safe compare and the transaction is then
 * re-verified against Flutterwave's API before anything is marked as paid.
 */
export async function POST(request: NextRequest) {
  if (!isFlutterwaveConfigured() || !isFlutterwaveWebhookConfigured()) {
    return NextResponse.json(
      { error: "Flutterwave webhook is not configured." },
      { status: 503 }
    );
  }

  const receivedHash = request.headers.get("verif-hash");
  if (!verifyFlutterwaveWebhookSignature(receivedHash)) {
    return NextResponse.json(
      { error: "Invalid webhook signature." },
      { status: 401 }
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Supabase service role unavailable." },
      { status: 503 }
    );
  }

  let payload: {
    event?: string;
    data?: { id?: number | string; tx_ref?: string; status?: string };
  };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const txRef = payload.data?.tx_ref;
  const txId = payload.data?.id ? String(payload.data.id) : null;

  if (!txRef || !txId) {
    return NextResponse.json({ received: true, ignored: true });
  }

  const { data: payment } = await admin
    .from("payments")
    .select("id")
    .eq("tx_ref", txRef)
    .maybeSingle();

  if (!payment) {
    return NextResponse.json({ received: true, unmatched: true });
  }

  const result = await confirmFlutterwavePayment({
    paymentId: payment.id,
    transactionId: txId,
    source: "webhook",
  });

  if (!result.ok) {
    // Ask Flutterwave to retry only when verification was transiently impossible.
    const retryable = result.status === 503;
    return NextResponse.json(
      { received: true, verified: false, retry: retryable, error: result.error },
      { status: retryable ? 503 : 200 }
    );
  }

  return NextResponse.json({
    received: true,
    verified: true,
    alreadyVerified: result.alreadyVerified,
    unapplied: result.unapplied,
  });
}
