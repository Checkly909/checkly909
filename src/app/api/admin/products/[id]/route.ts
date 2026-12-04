import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminUser } from "@/lib/supabase/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { normalizeQuantityOptions } from "@/lib/catalog/quantity";

const fieldSchema = z.object({
  id: z.string().uuid().optional(),
  field_key: z
    .string()
    .trim()
    .min(1)
    .max(60)
    .regex(/^[a-z0-9_]+$/),
  label: z.string().trim().min(1).max(120),
  field_type: z.enum([
    "text",
    "textarea",
    "select",
    "date",
    "currency",
    "number",
    "address",
  ]),
  section: z.string().trim().min(1).max(80).default("General Details"),
  placeholder: z.string().max(160).optional().default(""),
  helper_text: z.string().max(240).optional().default(""),
  options: z.array(z.string()).optional().default([]),
  is_required: z.boolean().default(false),
  preview_slot: z.string().max(60).optional().default(""),
  sort_order: z.number().int().default(0),
  is_active: z.boolean().default(true),
});

const patchProductSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  short_description: z.string().trim().max(240).optional(),
  description: z.string().trim().max(2000).optional(),
  instructions: z.string().trim().max(500).optional(),
  price_usd: z.number().min(0).optional(),
  preview_layout: z
    .enum(["personal-single", "business-voucher", "cashiers-check", "bill-pay"])
    .optional(),
  quantity_options: z.array(z.number().int().positive()).min(1).optional(),
  is_active: z.boolean().optional(),
  fields: z.array(fieldSchema).optional(),
});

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

  const parsed = patchProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid product update payload.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { data: existing } = await admin
    .from("products")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const { fields, ...productFields } = parsed.data;
  const updatePayload: Record<string, unknown> = { ...productFields };

  // Whatever the admin saved is the rule for every check type, and the storefront
  // (quantity chips, cart, order API) all read this same list.
  if (productFields.quantity_options) {
    const quantityOptions = normalizeQuantityOptions(productFields.quantity_options);
    if (quantityOptions.length === 0) {
      return NextResponse.json(
        { error: "Choose at least one quantity between 1 and 99." },
        { status: 400 }
      );
    }
    updatePayload.quantity_options = quantityOptions;
    updatePayload.quantity_locked = false;
  }

  if (Object.keys(updatePayload).length > 0) {
    const { error: updErr } = await admin
      .from("products")
      .update(updatePayload)
      .eq("id", id);

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }
  }

  if (fields) {
    const incomingKeys = new Set(fields.map((f) => f.field_key));
    const { data: currentFields } = await admin
      .from("product_form_fields")
      .select("id, field_key")
      .eq("product_id", id);

    const toDelete = (currentFields ?? [])
      .filter((f) => !incomingKeys.has(f.field_key))
      .map((f) => f.id);

    if (toDelete.length > 0) {
      await admin.from("product_form_fields").delete().in("id", toDelete);
    }

    if (fields.length > 0) {
      const upsertRows = fields.map((f, index) => ({
        product_id: id,
        field_key: f.field_key,
        label: f.label,
        field_type: f.field_type,
        section: f.section,
        placeholder: f.placeholder,
        helper_text: f.helper_text,
        options: f.options ?? [],
        is_required: f.is_required,
        preview_slot: f.preview_slot,
        sort_order: f.sort_order || index + 1,
        is_active: f.is_active,
      }));

      const { error: fieldErr } = await admin
        .from("product_form_fields")
        .upsert(upsertRows, { onConflict: "product_id,field_key" });

      if (fieldErr) {
        return NextResponse.json({ error: fieldErr.message }, { status: 500 });
      }
    }
  }

  const { data: updated } = await admin
    .from("products")
    .select("*, product_form_fields(*)")
    .eq("id", id)
    .single();

  return NextResponse.json({ product: updated });
}

export async function DELETE(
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
  const { error } = await admin.from("products").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
