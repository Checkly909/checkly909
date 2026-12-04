import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminUser } from "@/lib/supabase/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getProducts } from "@/lib/data/store";
import { DEFAULT_QUANTITY_OPTIONS, normalizeQuantityOptions } from "@/lib/catalog/quantity";

const createProductSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens."),
  category: z.enum([
    "personal_single",
    "business_checks",
    "cashiers_checks",
    "bill_pay_checks",
  ]),
  name: z.string().trim().min(2).max(120),
  short_description: z.string().trim().max(240).optional().default(""),
  description: z.string().trim().max(2000).optional().default(""),
  instructions: z.string().trim().max(500).optional().default(""),
  price_usd: z.number().min(0),
  preview_layout: z
    .enum(["personal-single", "business-voucher", "cashiers-check", "bill-pay"])
    .default("personal-single"),
  quantity_options: z.array(z.number().int().positive()).min(1).default([...DEFAULT_QUANTITY_OPTIONS]),
  is_active: z.boolean().optional().default(true),
});

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { products, source } = await getProducts({ includeInactive: true });
  return NextResponse.json({ products, source });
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

  const parsed = createProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid product details.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  // The admin decides the quantities for every check type; the API only cleans the list.
  const quantityOptions = normalizeQuantityOptions(parsed.data.quantity_options);
  if (quantityOptions.length === 0) {
    return NextResponse.json(
      { error: "Choose at least one quantity between 1 and 99." },
      { status: 400 }
    );
  }

  const { data, error } = await admin
    .from("products")
    .insert({
      ...parsed.data,
      quantity_options: quantityOptions,
      quantity_locked: false,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ product: { ...data, fields: [] } }, { status: 201 });
}
