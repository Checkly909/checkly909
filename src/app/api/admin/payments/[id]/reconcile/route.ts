import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminUser } from "@/lib/supabase/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { dispatchNotification } from "@/lib/notifications/service";
import { PAYMENT_RECEIVED_MESSAGE } from "@/types/checkly";

const reconcileSchema = z.object({
  status: z.enum(["reconciled", "failed", "refunded"]),
  provider_transaction_id: z.string().trim().max(120).optional(),
  note: z
    .string()
    .trim()
    .min(5, "Provide an audit note explaining this reconciliation (min 5 characters).")
    .max(500),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminUser();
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

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = reconcileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid reconciliation payload.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { data: payment, error: payErr } = await admin
    .from("payments")
    .select("*, orders(*)")
    .eq("id", id)
    .maybeSingle();

  if (payErr || !payment || !payment.orders) {
    return NextResponse.json({ error: "Payment record not found." }, { status: 404 });
  }

  const order = Array.isArray(payment.orders) ? payment.orders[0] : payment.orders;
  const nowIso = new Date().toISOString();

  await admin
    .from("payments")
    .update({
      status: parsed.data.status,
      provider_transaction_id:
        parsed.data.provider_transaction_id || payment.provider_transaction_id,
      verified_at: nowIso,
      paid_at: parsed.data.status === "reconciled" ? nowIso : payment.paid_at,
    })
    .eq("id", id);

  await admin.from("payment_audit_logs").insert({
    payment_id: id,
    order_id: order.id,
    actor_id: auth.user.id,
    action: "admin_manual_reconciliation",
    previous_status: payment.status,
    new_status: parsed.data.status,
    note: parsed.data.note,
    metadata: {
      admin_email: auth.user.email,
      provider_transaction_id: parsed.data.provider_transaction_id || null,
    },
  });

  if (parsed.data.status === "reconciled") {
    await admin
      .from("orders")
      .update({
        payment_status: "reconciled",
        status:
          order.status === "awaiting_payment" ? "payment_received" : order.status,
      })
      .eq("id", order.id);

    await admin.from("order_status_history").insert({
      order_id: order.id,
      status:
        order.status === "awaiting_payment" ? "payment_received" : order.status,
      note: "Payment reconciled by Checkly administrator.",
      is_customer_visible: true,
      changed_by: auth.user.id,
    });

    await dispatchNotification({
      userId: order.user_id,
      orderId: order.id,
      type: "payment_confirmation",
      title: `Payment Confirmed — ${order.order_number}`,
      message: PAYMENT_RECEIVED_MESSAGE,
      recipientEmail: order.customer_email,
    });
  } else if (parsed.data.status === "refunded") {
    await admin
      .from("orders")
      .update({ payment_status: "refunded", status: "refunded" })
      .eq("id", order.id);

    await admin.from("order_status_history").insert({
      order_id: order.id,
      status: "refunded",
      note: "Payment marked as refunded by administrator.",
      is_customer_visible: true,
      changed_by: auth.user.id,
    });
  }

  return NextResponse.json({ ok: true, status: parsed.data.status });
}
