import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminUser } from "@/lib/supabase/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { MAX_DELIVERY_DESCRIPTION_LENGTH } from "@/lib/catalog/limits";
import { getDeliveryOptions } from "@/lib/data/store";

const deliveryOptionSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(MAX_DELIVERY_DESCRIPTION_LENGTH).optional().default(""),
  price_usd: z.number().min(0),
  estimated_timeframe: z.string().trim().min(2).max(120),
  countries: z.array(z.enum(["US", "CA", "GB"])).min(1),
  is_active: z.boolean().optional().default(true),
  sort_order: z.number().int().optional().default(0),
});

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { options, source } = await getDeliveryOptions({ includeInactive: true });
  return NextResponse.json({ options, source });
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

  const parsed = deliveryOptionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid delivery option.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { data, error } = await admin
    .from("delivery_options")
    .insert(parsed.data)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ option: data }, { status: 201 });
}
