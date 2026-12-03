import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminUser } from "@/lib/supabase/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const setRateSchema = z.object({
  rate: z.number().positive("Exchange rate must be greater than zero."),
  note: z.string().trim().max(300).optional().default(""),
});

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

  const { data, error } = await admin
    .from("exchange_rates")
    .select("*")
    .eq("base_currency", "USD")
    .eq("target_currency", "NGN")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const rates = (data ?? []).map((r) => ({
    ...r,
    rate: Number(r.rate),
  }));

  // Only a row flagged active is the current rate; older rows are kept purely as history.
  const active = rates.find((r) => r.is_active) ?? null;

  return NextResponse.json({ active, history: rates });
}

export async function POST(request: NextRequest) {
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = setRateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Provide a valid positive USD-to-NGN exchange rate." },
      { status: 400 }
    );
  }

  // Deactivate previous active rates while preserving full rate history
  await admin
    .from("exchange_rates")
    .update({ is_active: false })
    .eq("base_currency", "USD")
    .eq("target_currency", "NGN")
    .eq("is_active", true);

  const { data: created, error } = await admin
    .from("exchange_rates")
    .insert({
      base_currency: "USD",
      target_currency: "NGN",
      rate: parsed.data.rate,
      is_active: true,
      note: parsed.data.note || "Updated by administrator",
      updated_by: auth.user.id,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(
    { rate: { ...created, rate: Number(created.rate) } },
    { status: 201 }
  );
}
