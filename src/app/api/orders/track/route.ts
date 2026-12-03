import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/config/env";

const trackSchema = z.object({
  order_number: z.string().trim().min(4, "Enter a valid order reference."),
  email: z.string().trim().email("Enter the email used on the order."),
});

export async function POST(request: NextRequest) {
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      {
        error:
          "Order tracking requires Supabase credentials to be configured on the server.",
        configured: false,
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const parsed = trackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Provide a valid order reference and email address." },
      { status: 400 }
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Database service unavailable." },
      { status: 503 }
    );
  }

  const { order_number, email } = parsed.data;

  const { data: order, error } = await admin
    .from("orders")
    .select(
      "order_number, customer_email, status, payment_status, subtotal_usd, delivery_usd, total_usd, total_ngn, exchange_rate_snapshot, delivery_option_snapshot, created_at, updated_at, order_items(product_name, quantity), order_status_history(status, note, is_customer_visible, created_at), shipping_tracking(carrier, tracking_number, tracking_url, dispatched_at, estimated_delivery, updated_at)"
    )
    .ilike("order_number", order_number.trim())
    .ilike("customer_email", email.trim())
    .maybeSingle();

  if (error || !order) {
    return NextResponse.json(
      { error: "No matching Checkly order was found for that reference and email." },
      { status: 404 }
    );
  }

  const visibleHistory = Array.isArray(order.order_status_history)
    ? order.order_status_history
        .filter((h: { is_customer_visible: boolean }) => h.is_customer_visible)
        .sort(
          (a: { created_at: string }, b: { created_at: string }) =>
            Date.parse(a.created_at) - Date.parse(b.created_at)
        )
    : [];

  return NextResponse.json({
    tracking: {
      order_number: order.order_number,
      status: order.status,
      payment_status: order.payment_status,
      total_usd: Number(order.total_usd),
      total_ngn: Number(order.total_ngn),
      delivery_option: order.delivery_option_snapshot,
      items: order.order_items ?? [],
      history: visibleHistory,
      shipping_tracking: Array.isArray(order.shipping_tracking)
        ? order.shipping_tracking[0] ?? null
        : order.shipping_tracking ?? null,
      created_at: order.created_at,
      updated_at: order.updated_at,
    },
  });
}
