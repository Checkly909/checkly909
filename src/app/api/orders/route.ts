import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getActiveExchangeRate, getProducts } from "@/lib/data/store";
import { calculateOrderTotals, roundUsd } from "@/lib/currency/converter";
import {
  deliveryAddressSchema,
  validateProductForm,
} from "@/lib/validation/forms";
import { generateOrderNumber } from "@/lib/utils";
import { dispatchNotification } from "@/lib/notifications/service";
import { serverError } from "@/lib/api/response";

const createOrderSchema = z.object({
  idempotency_key: z.string().min(8).max(128).optional(),
  items: z
    .array(
      z.object({
        product_slug: z.string().min(1),
        quantity: z.number().int().positive(),
        form_data: z.record(z.string(), z.string()),
      })
    )
    .min(1, "Your cart is empty."),
  delivery_address: deliveryAddressSchema,
  delivery_option_id: z.string().min(1, "Select a delivery option."),
});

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
    .from("orders")
    .select(
      "*, order_items(*), shipping_tracking(*), order_status_history(*), payments(id, tx_ref, amount_usd, exchange_rate, amount_ngn, status, paid_at, created_at)"
    )
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return serverError(error, "Failed to list customer orders");
  }

  return NextResponse.json({ orders: data ?? [] });
}

export async function POST(request: NextRequest) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const admin = createSupabaseAdminClient();
  const supabase = await createSupabaseServerClient();
  const db = admin ?? supabase;

  if (!db) {
    return NextResponse.json(
      { error: "Supabase database is not configured." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Please review your order details.",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const { idempotency_key, items, delivery_address, delivery_option_id } =
    parsed.data;

  // Duplicate order protection via idempotency key
  if (idempotency_key) {
    const { data: existing } = await db
      .from("orders")
      .select("*, order_items(*)")
      .eq("idempotency_key", idempotency_key)
      .eq("user_id", auth.user.id)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ order: existing, deduplicated: true });
    }
  }

  // Authoritative product validation from database
  const { products } = await getProducts({ includeInactive: false });
  const productBySlug = new Map(products.map((p) => [p.slug, p]));

  const validatedItems: Array<{
    product_id: string | null;
    product_slug: string;
    product_name: string;
    product_category: string;
    preview_layout: string;
    quantity: number;
    unit_price_usd: number;
    line_total_usd: number;
    form_data: Record<string, string>;
  }> = [];

  for (const item of items) {
    const product = productBySlug.get(item.product_slug);
    if (!product || !product.is_active) {
      return NextResponse.json(
        { error: `Product "${item.product_slug}" is currently unavailable.` },
        { status: 400 }
      );
    }

    const check = validateProductForm(product, item.quantity, item.form_data);
    if (!check.valid) {
      return NextResponse.json(
        {
          error: `Incomplete information for ${product.name}.`,
          fieldErrors: check.errors,
        },
        { status: 400 }
      );
    }

    const unitUsd = roundUsd(product.price_usd);
    validatedItems.push({
      product_id: product.id,
      product_slug: product.slug,
      product_name: product.name,
      product_category: product.category,
      preview_layout: product.preview_layout,
      quantity: item.quantity,
      unit_price_usd: unitUsd,
      line_total_usd: roundUsd(unitUsd * item.quantity),
      form_data: item.form_data,
    });
  }

  // Authoritative delivery option verification
  const { data: deliveryOption, error: delErr } = await db
    .from("delivery_options")
    .select("*")
    .eq("id", delivery_option_id)
    .eq("is_active", true)
    .maybeSingle();

  if (delErr || !deliveryOption) {
    return NextResponse.json(
      { error: "Selected delivery option is no longer available." },
      { status: 400 }
    );
  }

  if (
    !Array.isArray(deliveryOption.countries) ||
    !deliveryOption.countries.includes(delivery_address.country)
  ) {
    return NextResponse.json(
      {
        error: `Selected delivery option is not available for ${delivery_address.country}.`,
      },
      { status: 400 }
    );
  }

  // Fetch authoritative active USD->NGN exchange rate from database
  const { rate: activeRate, error: rateError } = await getActiveExchangeRate();

  // Refuse to create an order when the admin-managed rate is unavailable rather than guessing a rate.
  if (!activeRate) {
    return NextResponse.json(
      {
        error: `Checkout is temporarily unavailable: ${
          rateError || "no active USD to NGN exchange rate is configured."
        }`,
        code: "EXCHANGE_RATE_UNAVAILABLE",
      },
      { status: 503 }
    );
  }

  const totals = calculateOrderTotals(
    validatedItems.map((i) => ({
      unit_price_usd: i.unit_price_usd,
      quantity: i.quantity,
    })),
    Number(deliveryOption.price_usd),
    activeRate.rate
  );

  // Persist customer delivery address
  const { data: savedAddress, error: addressError } = await db
    .from("delivery_addresses")
    .insert({
      user_id: auth.user.id,
      recipient_name: delivery_address.recipient_name,
      email: delivery_address.email,
      phone: delivery_address.phone,
      country: delivery_address.country,
      street_address: delivery_address.street_address,
      apartment_suite: delivery_address.apartment_suite || "",
      city: delivery_address.city,
      state_region: delivery_address.state_region,
      postal_code: delivery_address.postal_code,
    })
    .select("id")
    .maybeSingle();

  if (addressError) {
    console.error("[Checkly] delivery address save failed:", addressError.message);
  }

  const orderNumber = generateOrderNumber();

  const { data: createdOrder, error: orderError } = await db
    .from("orders")
    .insert({
      order_number: orderNumber,
      user_id: auth.user.id,
      customer_email: delivery_address.email,
      customer_name: delivery_address.recipient_name,
      delivery_address_id: savedAddress?.id ?? null,
      delivery_address_snapshot: delivery_address,
      delivery_option_id: deliveryOption.id,
      delivery_option_snapshot: {
        id: deliveryOption.id,
        name: deliveryOption.name,
        price_usd: Number(deliveryOption.price_usd),
        estimated_timeframe: deliveryOption.estimated_timeframe,
      },
      subtotal_usd: totals.subtotalUsd,
      delivery_usd: totals.deliveryUsd,
      total_usd: totals.totalUsd,
      exchange_rate_id: activeRate.id.startsWith("default-")
        ? null
        : activeRate.id,
      exchange_rate_snapshot: totals.exchangeRate,
      total_ngn: totals.totalNgn,
      payment_status: "pending",
      status: "awaiting_payment",
      idempotency_key: idempotency_key ?? null,
    })
    .select("*")
    .single();

  if (orderError && orderError.code === "23505") {
    // Two requests raced with the same idempotency key — hand back the order that won.
    const { data: existing } = await db
      .from("orders")
      .select("*, order_items(*)")
      .eq("idempotency_key", idempotency_key ?? "")
      .eq("user_id", auth.user.id)
      .maybeSingle();
    if (existing) {
      return NextResponse.json({ order: existing, deduplicated: true });
    }
  }

  if (orderError || !createdOrder) {
    return serverError(orderError ?? new Error("Order insert returned no row"), "Failed to create order");
  }

  const orderItemsRows = validatedItems.map((item) => ({
    order_id: createdOrder.id,
    ...item,
  }));

  const { error: itemsError } = await db.from("order_items").insert(orderItemsRows);
  if (itemsError) {
    // Never leave an order behind without its items — undo the partial write.
    await db.from("orders").delete().eq("id", createdOrder.id);
    return serverError(itemsError, "Failed to store order items");
  }

  const { error: historyError } = await db.from("order_status_history").insert({
    order_id: createdOrder.id,
    status: "awaiting_payment",
    note: "Order created and awaiting Flutterwave NGN payment verification.",
    is_customer_visible: true,
    changed_by: auth.user.id,
  });
  if (historyError) {
    console.error("[Checkly] order status history insert failed:", historyError.message);
  }

  // Clear persisted cart items for this customer
  const { error: clearCartError } = await db
    .from("cart_items")
    .delete()
    .eq("user_id", auth.user.id);
  if (clearCartError) {
    console.error("[Checkly] cart clear after checkout failed:", clearCartError.message);
  }

  await dispatchNotification({
    userId: auth.user.id,
    orderId: createdOrder.id,
    type: "order_confirmation",
    title: `Order ${orderNumber} Created`,
    message: `Your Checkly order ${orderNumber} has been created and is awaiting payment confirmation.`,
    recipientEmail: delivery_address.email,
  });

  return NextResponse.json(
    {
      order: {
        ...createdOrder,
        items: orderItemsRows,
      },
    },
    { status: 201 }
  );
}
