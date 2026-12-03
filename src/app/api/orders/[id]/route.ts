import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { serverError } from "@/lib/api/response";

/** Accepts a UUID or a Checkly order number (CHK-YYYYMMDD-XXXXXX) — never raw filter syntax. */
const ORDER_REF_PATTERN = /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|CHK-\d{8}-[A-Z0-9]{6})$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase client unavailable." },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  if (!ORDER_REF_PATTERN.test(id)) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const { data: order, error } = await supabase
    .from("orders")
    .select(
      "*, order_items(*), order_status_history(*), shipping_tracking(*), payments(id, tx_ref, provider, amount_usd, exchange_rate, amount_ngn, currency, status, verified_at, paid_at, created_at)"
    )
    .or(`id.eq.${id},order_number.eq.${id}`)
    .maybeSingle();

  if (error) {
    return serverError(error, "Failed to load order");
  }
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  // Strict customer isolation check (in addition to Supabase RLS)
  if (!auth.isAdmin && order.user_id !== auth.user.id) {
    return NextResponse.json(
      { error: "You do not have permission to view this order." },
      { status: 403 }
    );
  }

  // Never expose internal admin notes to customers
  const sanitizedOrder = auth.isAdmin
    ? order
    : {
        ...order,
        internal_notes: undefined,
        order_status_history: Array.isArray(order.order_status_history)
          ? order.order_status_history.filter(
              (h: { is_customer_visible: boolean }) => h.is_customer_visible
            )
          : [],
      };

  return NextResponse.json({ order: sanitizedOrder });
}
