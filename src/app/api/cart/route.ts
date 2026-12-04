import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { serverError } from "@/lib/api/response";
import { DEFAULT_QUANTITY_OPTIONS, normalizeQuantityOptions } from "@/lib/catalog/quantity";

const cartItemSchema = z.object({
  product_id: z.string().min(1),
  quantity: z.number().int().positive(),
  form_data: z.record(z.string(), z.string()),
  preview_config: z.record(z.string(), z.unknown()).optional().default({}),
});

const syncCartSchema = z.object({
  mode: z.enum(["merge", "replace"]).default("merge"),
  items: z.array(cartItemSchema),
});

/** Stable identity of a cart line: product + quantity + the submitted form values (key order and blanks ignored). */
function cartItemKey(
  productId: string,
  quantity: number,
  formData: Record<string, string>
): string {
  const normalized = JSON.stringify(
    Object.keys(formData ?? {})
      .sort()
      .map((key) => [key, String(formData[key] ?? "").trim()])
      .filter(([, value]) => value !== "")
  );
  return `${productId}|${quantity}|${normalized}`;
}

export async function GET() {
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

  const { data, error } = await supabase
    .from("cart_items")
    .select(
      "id, product_id, quantity, form_data, preview_config, created_at, products(id, slug, name, category, preview_layout, price_usd, quantity_options)"
    )
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: true });

  if (error) {
    return serverError(error, "Failed to load cart");
  }

  const items = (data ?? [])
    .filter((row) => row.products)
    .map((row) => {
      const prod = Array.isArray(row.products) ? row.products[0] : row.products;
      return {
        id: row.id,
        product_id: row.product_id,
        product_slug: prod.slug,
        product_name: prod.name,
        product_category: prod.category,
        preview_layout: prod.preview_layout,
        unit_price_usd: Number(prod.price_usd),
        quantity: Number(row.quantity),
        quantity_options: Array.isArray(prod.quantity_options)
          ? prod.quantity_options.map(Number)
          : [...DEFAULT_QUANTITY_OPTIONS],
        form_data: (row.form_data as Record<string, string>) ?? {},
        created_at: row.created_at,
      };
    });

  return NextResponse.json({ items });
}

export async function POST(request: NextRequest) {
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = syncCartSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid cart payload.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  if (parsed.data.mode === "replace") {
    await supabase.from("cart_items").delete().eq("user_id", auth.user.id);
  }

  // On merge (sign-in), never duplicate an item the server cart already holds.
  const existingKeys = new Set<string>();
  if (parsed.data.mode === "merge") {
    const { data: existingRows } = await supabase
      .from("cart_items")
      .select("product_id, quantity, form_data")
      .eq("user_id", auth.user.id);
    for (const row of existingRows ?? []) {
      existingKeys.add(
        cartItemKey(
          row.product_id,
          Number(row.quantity),
          (row.form_data as Record<string, string>) ?? {}
        )
      );
    }
  }

  // Only persist items whose product_id exists in Supabase products table
  const validProductsRes = await supabase
    .from("products")
    .select("id, slug, quantity_options")
    .eq("is_active", true);

  const validById = new Map(
    (validProductsRes.data ?? []).map((p) => [p.id, p])
  );
  const validBySlug = new Map(
    (validProductsRes.data ?? []).map((p) => [p.slug, p])
  );

  const rowsToInsert = parsed.data.items
    .map((item) => {
      const matched =
        validById.get(item.product_id) ??
        validBySlug.get(item.product_id.replace(/^default-/, ""));
      if (!matched) return null;
      const savedQty = normalizeQuantityOptions(matched.quantity_options);
      const allowedQty = savedQty.length > 0 ? savedQty : [...DEFAULT_QUANTITY_OPTIONS];
      const safeQty = allowedQty.includes(item.quantity) ? item.quantity : allowedQty[0];
      if (existingKeys.has(cartItemKey(matched.id, safeQty, item.form_data))) {
        return null;
      }
      return {
        user_id: auth.user.id,
        product_id: matched.id,
        quantity: safeQty,
        form_data: item.form_data,
        preview_config: item.preview_config,
      };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null);

  if (rowsToInsert.length > 0) {
    const { error } = await supabase.from("cart_items").insert(rowsToInsert);
    if (error) {
      return serverError(error, "Failed to save cart");
    }
  }

  return NextResponse.json({ ok: true, syncedCount: rowsToInsert.length });
}

export async function DELETE(request: NextRequest) {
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

  const itemId = request.nextUrl.searchParams.get("id");
  if (itemId) {
    await supabase
      .from("cart_items")
      .delete()
      .eq("id", itemId)
      .eq("user_id", auth.user.id);
  } else {
    await supabase.from("cart_items").delete().eq("user_id", auth.user.id);
  }

  return NextResponse.json({ ok: true });
}
