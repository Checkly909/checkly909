import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminUser } from "@/lib/supabase/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { dispatchNotification } from "@/lib/notifications/service";
import {
  ALL_ORDER_STATUSES,
  ORDER_STATUS_META,
  type NotificationType,
  type OrderStatus,
} from "@/types/checkly";

const patchOrderSchema = z.object({
  status: z.enum(ALL_ORDER_STATUSES as [OrderStatus, ...OrderStatus[]]).optional(),
  status_note: z.string().trim().max(500).optional(),
  is_customer_visible: z.boolean().optional().default(true),
  internal_notes: z.string().max(4000).optional(),
  tracking: z
    .object({
      carrier: z.string().trim().max(120),
      tracking_number: z.string().trim().max(120),
      tracking_url: z.string().trim().max(500).optional().default(""),
      estimated_delivery: z.string().trim().max(120).optional().default(""),
      notes: z.string().trim().max(500).optional().default(""),
    })
    .optional(),
});

function notificationTypeForStatus(status: OrderStatus): NotificationType {
  if (status === "dispatched") return "dispatch_notification";
  if (status === "delivered" || status === "in_transit") return "delivery_update";
  if (status === "payment_received") return "payment_confirmation";
  return "processing_update";
}

export async function GET(
  _request: Request,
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
  const { data: order, error } = await admin
    .from("orders")
    .select(
      "*, order_items(*), order_status_history(*), shipping_tracking(*), payments(*)"
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  return NextResponse.json({ order });
}

export async function PATCH(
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

  const parsed = patchOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid update payload.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { data: existing, error: fetchErr } = await admin
    .from("orders")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (fetchErr || !existing) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.status) updates.status = parsed.data.status;
  if (typeof parsed.data.internal_notes === "string") {
    updates.internal_notes = parsed.data.internal_notes;
  }

  if (Object.keys(updates).length > 0) {
    const { error: updErr } = await admin
      .from("orders")
      .update(updates)
      .eq("id", id);

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }
  }

  if (parsed.data.status && parsed.data.status !== existing.status) {
    const meta = ORDER_STATUS_META[parsed.data.status];
    const note = parsed.data.status_note || meta.description;

    await admin.from("order_status_history").insert({
      order_id: id,
      status: parsed.data.status,
      note,
      is_customer_visible: parsed.data.is_customer_visible,
      changed_by: auth.user.id,
    });

    if (parsed.data.is_customer_visible) {
      await dispatchNotification({
        userId: existing.user_id,
        orderId: existing.id,
        type: notificationTypeForStatus(parsed.data.status),
        title: `Order ${existing.order_number}: ${meta.label}`,
        message: note,
        recipientEmail: existing.customer_email,
      });
    }
  }

  if (parsed.data.tracking) {
    const { carrier, tracking_number, tracking_url, estimated_delivery, notes } =
      parsed.data.tracking;

    await admin.from("shipping_tracking").upsert(
      {
        order_id: id,
        carrier,
        tracking_number,
        tracking_url,
        estimated_delivery,
        notes,
        dispatched_at: tracking_number ? new Date().toISOString() : null,
        updated_by: auth.user.id,
      },
      { onConflict: "order_id" }
    );

    if (tracking_number) {
      await dispatchNotification({
        userId: existing.user_id,
        orderId: existing.id,
        type: "dispatch_notification",
        title: `Tracking Added — ${existing.order_number}`,
        message: `Carrier: ${carrier || "Courier"} · Tracking #: ${tracking_number}${
          estimated_delivery ? ` · Estimated delivery: ${estimated_delivery}` : ""
        }`,
        recipientEmail: existing.customer_email,
      });
    }
  }

  const { data: refreshed } = await admin
    .from("orders")
    .select(
      "*, order_items(*), order_status_history(*), shipping_tracking(*), payments(*)"
    )
    .eq("id", id)
    .single();

  return NextResponse.json({ order: refreshed });
}
