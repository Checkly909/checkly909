import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { dispatchNotification } from "@/lib/notifications/service";
import {
  verifyFlutterwaveTransaction,
  type FlutterwaveTransactionSummary,
} from "@/lib/payments/flutterwave";
import {
  PAYMENT_RECEIVED_MESSAGE,
  type OrderStatus,
  type PaymentStatus,
} from "@/types/checkly";

export interface ConfirmPaymentInput {
  paymentId: string;
  transactionId: string;
  /** `callback` = the customer returned from the hosted checkout; `webhook` = Flutterwave notified us. */
  source: "callback" | "webhook";
  actorUserId?: string | null;
}

export type ConfirmPaymentResult =
  | {
      ok: true;
      /** The payment had already been confirmed by an earlier callback or webhook. */
      alreadyVerified: boolean;
      /** Money arrived but was deliberately not applied to the order (needs admin review/refund). */
      unapplied: boolean;
      orderId: string;
      orderNumber: string;
    }
  | {
      ok: false;
      /**
       * 503 = verification could not be completed (transient; payment left pending, safe to retry later),
       * 400 = Flutterwave definitively rejected the transaction,
       * 404 = unknown payment or order.
       */
      status: 503 | 400 | 404;
      error: string;
    };

interface PaymentRow {
  id: string;
  order_id: string;
  user_id: string;
  tx_ref: string;
  amount_ngn: number | string;
  status: PaymentStatus;
}

interface OrderRow {
  id: string;
  order_number: string;
  user_id: string;
  customer_email: string;
  payment_status: PaymentStatus;
  status: OrderStatus;
  internal_notes: string | null;
  total_usd: number | string;
}

const CLOSED_ORDER_STATUSES: OrderStatus[] = ["cancelled", "refunded"];

function isPaid(status: PaymentStatus | null | undefined): boolean {
  return status === "successful" || status === "reconciled";
}

function isOrderClosed(status: OrderStatus): boolean {
  return CLOSED_ORDER_STATUSES.includes(status);
}

function emptySummary(
  txRef: string,
  transactionId: string,
  status: string
): FlutterwaveTransactionSummary {
  return {
    id: transactionId,
    tx_ref: txRef,
    status,
    currency: null,
    amount: null,
    charged_amount: null,
    flw_ref: null,
    charged_at: null,
    created_at: null,
    payment_type: null,
  };
}

async function recordAudit(
  admin: SupabaseClient,
  row: {
    payment_id: string;
    order_id: string;
    actor_id: string | null;
    action: string;
    previous_status: PaymentStatus | null;
    new_status: PaymentStatus;
    note: string;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  await admin.from("payment_audit_logs").insert(row);
}

/**
 * Marks the order as paid, records the timeline entry + audit trail, cancels any
 * other live payment attempts for it (so it cannot be paid twice) and notifies the customer.
 */
async function applyPaymentToOrder(params: {
  admin: SupabaseClient;
  order: OrderRow;
  payment: PaymentRow;
  transactionId: string;
  summary: FlutterwaveTransactionSummary;
  source: "callback" | "webhook";
  actorUserId: string | null;
}): Promise<void> {
  const { admin, order, payment, transactionId, summary, source, actorUserId } = params;

  const { error: orderError } = await admin
    .from("orders")
    .update({ payment_status: "successful", status: "payment_received" })
    .eq("id", order.id);
  if (orderError) {
    throw new Error(orderError.message);
  }

  await admin.from("order_status_history").insert({
    order_id: order.id,
    status: "payment_received",
    note: `Flutterwave payment verified server-side (Ref: ${payment.tx_ref}).`,
    is_customer_visible: true,
    changed_by: actorUserId,
  });

  await recordAudit(admin, {
    payment_id: payment.id,
    order_id: order.id,
    actor_id: actorUserId,
    action: `${source}_verified`,
    previous_status: payment.status,
    new_status: "successful",
    note: `Verified transaction ${transactionId} for NGN ${payment.amount_ngn} via ${source}.`,
    metadata: { source, transaction: summary },
  });

  // Any other attempt that is still live for this order is now void.
  await admin
    .from("payments")
    .update({ status: "cancelled" })
    .eq("order_id", order.id)
    .eq("status", "pending")
    .neq("id", payment.id);

  await dispatchNotification({
    userId: order.user_id,
    orderId: order.id,
    type: "payment_confirmation",
    title: `Payment Confirmed — ${order.order_number}`,
    message: PAYMENT_RECEIVED_MESSAGE,
    recipientEmail: order.customer_email,
  });
}

/**
 * The single place a Flutterwave transaction is turned into a paid order.
 * Used by both the customer return-callback and the signed webhook so that the
 * two paths always behave identically and are safe to replay.
 *
 * Guarantees:
 *  - the order is never marked paid unless Flutterwave's API confirms the transaction;
 *  - replaying the same callback/webhook is a no-op (compare-and-set on the payment row);
 *  - an order can only ever be paid once; a second real payment is recorded and flagged
 *    for an admin refund instead of being silently accepted.
 */
export async function confirmFlutterwavePayment(
  input: ConfirmPaymentInput
): Promise<ConfirmPaymentResult> {
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return {
      ok: false,
      status: 503,
      error: "Payment verification is not configured on the server.",
    };
  }

  const { data: paymentData, error: paymentError } = await admin
    .from("payments")
    .select("id, order_id, user_id, tx_ref, amount_ngn, status")
    .eq("id", input.paymentId)
    .maybeSingle();
  const payment = paymentData as PaymentRow | null;
  if (paymentError || !payment) {
    return { ok: false, status: 404, error: "Payment record not found." };
  }

  const { data: orderData, error: orderError } = await admin
    .from("orders")
    .select(
      "id, order_number, user_id, customer_email, payment_status, status, internal_notes, total_usd"
    )
    .eq("id", payment.order_id)
    .maybeSingle();
  const order = orderData as OrderRow | null;
  if (orderError || !order) {
    return { ok: false, status: 404, error: "Order not found for this payment." };
  }

  const settled = {
    ok: true as const,
    alreadyVerified: true,
    orderId: order.id,
    orderNumber: order.order_number,
  };

  // This exact attempt was already confirmed (repeat callback, replayed webhook).
  if (isPaid(payment.status)) {
    const orderIsSettled =
      isPaid(order.payment_status) || isOrderClosed(order.status);
    if (orderIsSettled) {
      return { ...settled, unapplied: !isPaid(order.payment_status) };
    }

    // The payment succeeded earlier but the order update did not land — repair it now.
    try {
      await applyPaymentToOrder({
        admin,
        order,
        payment,
        transactionId: "(previously verified)",
        summary: emptySummary(payment.tx_ref, "(previously verified)", "successful"),
        source: input.source,
        actorUserId: input.actorUserId ?? null,
      });
      return { ...settled, unapplied: false };
    } catch {
      return {
        ok: false,
        status: 503,
        error: "Your payment is confirmed but the order could not be updated yet. Please try again in a moment.",
      };
    }
  }

  // Server-side verification directly against Flutterwave — the only source of truth for "paid".
  const verification = await verifyFlutterwaveTransaction({
    transactionId: input.transactionId,
    expectedTxRef: payment.tx_ref,
    expectedAmountNgn: Number(payment.amount_ngn),
  });

  if (!verification.ok) {
    // Transient: the payment stays pending so a later webhook or callback can still confirm it.
    return {
      ok: false,
      status: 503,
      error:
        "We could not confirm this transaction with Flutterwave right now. " +
        "The order has not been marked as paid — please check again in a few minutes and do not pay again.",
    };
  }

  const transactionId = verification.transactionId ?? input.transactionId;
  const summary: FlutterwaveTransactionSummary =
    verification.summary ??
    emptySummary(payment.tx_ref, transactionId, verification.status);
  const nowIso = new Date().toISOString();
  const auditBase = {
    payment_id: payment.id,
    order_id: order.id,
    actor_id: input.actorUserId ?? null,
  };

  if (!verification.verified) {
    await admin
      .from("payments")
      .update({
        status: "failed",
        provider_transaction_id: transactionId,
        provider_response: { reason: verification.reason, source: input.source },
      })
      .eq("id", payment.id)
      .eq("status", "pending");

    await recordAudit(admin, {
      ...auditBase,
      action: `${input.source}_verification_rejected`,
      previous_status: payment.status,
      new_status: "failed",
      note:
        verification.reason ||
        "Flutterwave did not confirm this transaction as successful.",
    });

    return {
      ok: false,
      status: 400,
      error:
        verification.reason ||
        "Payment could not be verified with Flutterwave.",
    };
  }

  // Compare-and-set: if a webhook and a callback race, exactly one of them gets past here.
  const { data: appliedRows, error: applyError } = await admin
    .from("payments")
    .update({
      status: "successful",
      provider_transaction_id: transactionId,
      provider_response: { source: input.source, transaction: summary },
      verified_at: nowIso,
      paid_at: nowIso,
    })
    .eq("id", payment.id)
    .in("status", ["pending", "failed", "cancelled"])
    .select("id");

  if (applyError) {
    return {
      ok: false,
      status: 503,
      error: "Your payment is confirmed but could not be recorded yet. Please try again in a moment.",
    };
  }
  if (!appliedRows || appliedRows.length === 0) {
    return {
      ...settled,
      unapplied: !isPaid(order.payment_status) && !isOrderClosed(order.status),
    };
  }

  const paidThroughAnotherAttempt = isPaid(order.payment_status);
  if (paidThroughAnotherAttempt || isOrderClosed(order.status)) {
    // Real money arrived for an order that must not be paid again / is closed.
    // Keep the transaction record truthful and make the refund obligation impossible to miss.
    const why = paidThroughAnotherAttempt
      ? `Order ${order.order_number} was already paid through another payment attempt.`
      : `Order ${order.order_number} is ${order.status} and no longer awaits payment.`;
    await recordAudit(admin, {
      ...auditBase,
      action: "payment_received_not_applied",
      previous_status: payment.status,
      new_status: "successful",
      note: `${why} This transaction (${transactionId}) was received but not applied and requires a refund.`,
      metadata: { source: input.source, transaction_id: transactionId, transaction: summary },
    });

    await admin
      .from("orders")
      .update({
        internal_notes: [
          order.internal_notes,
          `[${nowIso}] ACTION REQUIRED: unapplied payment of NGN ${payment.amount_ngn} received (Flutterwave tx ${transactionId}, ref ${payment.tx_ref}). Refund the customer.`,
        ]
          .filter(Boolean)
          .join("\n"),
      })
      .eq("id", order.id);

    return { ...settled, alreadyVerified: false, unapplied: true };
  }

  try {
    await applyPaymentToOrder({
      admin,
      order,
      payment,
      transactionId,
      summary,
      source: input.source,
      actorUserId: input.actorUserId ?? null,
    });
  } catch {
    return {
      ok: false,
      status: 503,
      error:
        "Your payment is confirmed but the order could not be updated yet. Please try again in a moment — do not pay again.",
    };
  }

  return { ...settled, alreadyVerified: false, unapplied: false };
}
