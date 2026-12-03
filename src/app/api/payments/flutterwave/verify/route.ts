import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  getMissingFlutterwaveKeys,
  isFlutterwaveConfigured,
} from "@/lib/config/env";
import { confirmFlutterwavePayment } from "@/lib/payments/confirmation";
import {
  PAYMENT_RECEIVED_MESSAGE,
  UNAPPLIED_PAYMENT_MESSAGE,
} from "@/types/checkly";

const verifySchema = z.object({
  transaction_id: z.string().min(1),
  tx_ref: z.string().min(1),
});

/**
 * Called by the browser after Flutterwave redirects the customer back.
 * The URL parameters are only used to *locate* the payment — the decision to mark
 * an order as paid is made by re-verifying the transaction with Flutterwave server-side.
 */
export async function POST(request: NextRequest) {
  if (!isFlutterwaveConfigured()) {
    return NextResponse.json(
      {
        verified: false,
        error: "Flutterwave credentials are not configured on the server.",
        missingKeys: getMissingFlutterwaveKeys(),
      },
      { status: 503 }
    );
  }

  const auth = await requireAuthenticatedUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Supabase service role is not configured." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "transaction_id and tx_ref are required." },
      { status: 400 }
    );
  }

  const { transaction_id, tx_ref } = parsed.data;

  const { data: payment, error: paymentErr } = await admin
    .from("payments")
    .select("id, user_id")
    .eq("tx_ref", tx_ref)
    .maybeSingle();

  if (paymentErr || !payment) {
    return NextResponse.json(
      { verified: false, error: "Payment record not found." },
      { status: 404 }
    );
  }

  if (payment.user_id !== auth.user.id && !auth.isAdmin) {
    return NextResponse.json(
      { verified: false, error: "Forbidden." },
      { status: 403 }
    );
  }

  const result = await confirmFlutterwavePayment({
    paymentId: payment.id,
    transactionId: transaction_id,
    source: "callback",
    actorUserId: auth.user.id,
  });

  if (!result.ok) {
    return NextResponse.json(
      { verified: false, error: result.error },
      { status: result.status }
    );
  }

  return NextResponse.json({
    verified: true,
    alreadyVerified: result.alreadyVerified,
    unapplied: result.unapplied,
    orderNumber: result.orderNumber,
    orderId: result.orderId,
    message: result.unapplied ? UNAPPLIED_PAYMENT_MESSAGE : PAYMENT_RECEIVED_MESSAGE,
  });
}
