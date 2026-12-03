import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  getMissingFlutterwaveKeys,
  isFlutterwaveConfigured,
} from "@/lib/config/env";
import { initializeFlutterwavePayment } from "@/lib/payments/flutterwave";
import { generateTransactionRef } from "@/lib/utils";

const initSchema = z.object({
  order_id: z.string().uuid("Valid order_id is required."),
});

export async function POST(request: NextRequest) {
  if (!isFlutterwaveConfigured()) {
    return NextResponse.json(
      {
        error:
          "Flutterwave payment credentials are not configured yet. No payment session was initialized.",
        code: "FLUTTERWAVE_NOT_CONFIGURED",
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

  const parsed = initSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Provide a valid order_id." },
      { status: 400 }
    );
  }

  const { data: order, error: orderError } = await admin
    .from("orders")
    .select("id, user_id, order_number, payment_status, status, total_usd, total_ngn, exchange_rate_snapshot, customer_email, customer_name, delivery_address_snapshot")
    .eq("id", parsed.data.order_id)
    .maybeSingle();

  if (orderError || !order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  if (order.user_id !== auth.user.id && !auth.isAdmin) {
    return NextResponse.json(
      { error: "Not authorized to pay for this order." },
      { status: 403 }
    );
  }

  // Duplicate payment protection: a paid or closed order can never be charged again.
  if (order.payment_status === "successful" || order.payment_status === "reconciled") {
    return NextResponse.json(
      {
        error: "This order has already been paid.",
        code: "ALREADY_PAID",
        orderNumber: order.order_number,
      },
      { status: 409 }
    );
  }

  if (order.status === "cancelled" || order.status === "refunded") {
    return NextResponse.json(
      {
        error: "This order has been cancelled and can no longer be paid.",
        code: "ORDER_CLOSED",
        orderNumber: order.order_number,
      },
      { status: 409 }
    );
  }

  // Void any earlier abandoned attempt so that only one live payment link exists per order.
  const { data: staleAttempts } = await admin
    .from("payments")
    .select("id, tx_ref")
    .eq("order_id", order.id)
    .eq("status", "pending");

  if (staleAttempts && staleAttempts.length > 0) {
    const staleIds = staleAttempts.map((attempt) => attempt.id);
    await admin.from("payments").update({ status: "cancelled" }).in("id", staleIds);
    await admin.from("payment_audit_logs").insert(
      staleAttempts.map((attempt) => ({
        payment_id: attempt.id,
        order_id: order.id,
        actor_id: auth.user.id,
        action: "attempt_superseded",
        previous_status: "pending",
        new_status: "cancelled",
        note: `Attempt ${attempt.tx_ref} was abandoned and superseded by a new payment attempt.`,
      }))
    );
  }

  const txRef = generateTransactionRef(order.order_number);
  const amountNgn = Math.round(Number(order.total_ngn));

  const { data: paymentRow, error: payError } = await admin
    .from("payments")
    .insert({
      order_id: order.id,
      user_id: order.user_id,
      provider: "flutterwave",
      tx_ref: txRef,
      amount_usd: Number(order.total_usd),
      exchange_rate: Number(order.exchange_rate_snapshot),
      amount_ngn: amountNgn,
      currency: "NGN",
      status: "pending",
    })
    .select("id")
    .single();

  if (payError || !paymentRow) {
    return NextResponse.json(
      { error: payError?.message || "Could not create payment record." },
      { status: 500 }
    );
  }

  const flwResult = await initializeFlutterwavePayment({
    txRef,
    amountNgn,
    customerEmail: order.customer_email,
    customerName: order.customer_name,
    customerPhone: order.delivery_address_snapshot?.phone,
    orderNumber: order.order_number,
    orderId: order.id,
  });

  if (!flwResult.ok) {
    await admin
      .from("payments")
      .update({
        status: "failed",
        provider_response: { error: flwResult.message },
      })
      .eq("id", paymentRow.id);

    await admin.from("payment_audit_logs").insert({
      payment_id: paymentRow.id,
      order_id: order.id,
      actor_id: auth.user.id,
      action: "flutterwave_initialize_failed",
      previous_status: "pending",
      new_status: "failed",
      note: flwResult.message,
    });

    return NextResponse.json(
      {
        error: flwResult.message,
        code: flwResult.code,
        missingKeys: flwResult.missingKeys,
      },
      { status: flwResult.code === "MISSING_CREDENTIALS" ? 503 : 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    paymentLink: flwResult.paymentLink,
    txRef: flwResult.txRef,
    orderNumber: order.order_number,
    amountNgn,
  });
}
