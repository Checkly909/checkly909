import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/supabase/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getIntegrationStatus } from "@/lib/config/env";
import { getActiveExchangeRate } from "@/lib/data/store";

export async function GET() {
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

  const [{ data: orders }, { rate }] = await Promise.all([
    admin
      .from("orders")
      .select(
        "id, order_number, customer_name, customer_email, total_usd, total_ngn, payment_status, status, created_at"
      )
      .order("created_at", { ascending: false }),
    getActiveExchangeRate(),
  ]);

  const list = orders ?? [];

  const totalOrders = list.length;
  const pendingOrders = list.filter((o) =>
    ["awaiting_payment", "payment_received", "under_review", "on_hold"].includes(
      o.status
    )
  ).length;
  const processingOrders = list.filter((o) =>
    ["processing", "ready_for_dispatch", "dispatched", "in_transit"].includes(
      o.status
    )
  ).length;
  const completedOrders = list.filter((o) => o.status === "delivered").length;

  const paidOrders = list.filter((o) =>
    ["successful", "reconciled"].includes(o.payment_status)
  );
  const totalRevenueUsd = paidOrders.reduce(
    (sum, o) => sum + Number(o.total_usd || 0),
    0
  );
  const totalRevenueNgn = paidOrders.reduce(
    (sum, o) => sum + Number(o.total_ngn || 0),
    0
  );

  return NextResponse.json({
    metrics: {
      totalOrders,
      pendingOrders,
      processingOrders,
      completedOrders,
      totalRevenueUsd,
      totalRevenueNgn,
    },
    activeExchangeRate: rate,
    recentOrders: list.slice(0, 8),
    integrations: getIntegrationStatus(),
  });
}
