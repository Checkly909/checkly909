import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/config/env";
import {
  DEFAULT_QUANTITY_OPTIONS,
  normalizeQuantityOptions,
} from "@/lib/catalog/quantity";
import {
  DEFAULT_DELIVERY_OPTIONS,
  DEFAULT_EXCHANGE_RATE,
  DEFAULT_PRODUCTS,
} from "@/lib/catalog/defaults";
import type {
  DeliveryOption,
  ExchangeRateRecord,
  Product,
  ProductFormField,
  SupportedCountry,
} from "@/types/checkly";

export type DataSource = "supabase" | "default_catalog";

export async function getProducts(options?: {
  includeInactive?: boolean;
}): Promise<{ products: Product[]; source: DataSource }> {
  if (!isSupabaseConfigured()) {
    const list = options?.includeInactive
      ? DEFAULT_PRODUCTS
      : DEFAULT_PRODUCTS.filter((p) => p.is_active);
    return { products: list, source: "default_catalog" };
  }

  const supabase = options?.includeInactive
    ? (createSupabaseAdminClient() ?? (await createSupabaseServerClient()))
    : await createSupabaseServerClient();

  if (!supabase) {
    return { products: DEFAULT_PRODUCTS, source: "default_catalog" };
  }

  let query = supabase
    .from("products")
    .select("*, product_form_fields(*)")
    .order("sort_order", { ascending: true });

  if (!options?.includeInactive) {
    query = query.eq("is_active", true);
  }

  const { data, error } = await query;

  if (error || !data) {
    console.error("[Checkly] Failed to load products from Supabase:", error?.message);
    return { products: [], source: "supabase" };
  }

  const products: Product[] = data.map((row) => {
    const rawFields = Array.isArray(row.product_form_fields)
      ? (row.product_form_fields as ProductFormField[])
      : [];
    const sortedFields = [...rawFields]
      .filter((f) => (options?.includeInactive ? true : f.is_active))
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((f) => ({
        ...f,
        options: Array.isArray(f.options) ? f.options : [],
      }));

    return {
      id: row.id,
      slug: row.slug,
      category: row.category,
      name: row.name,
      short_description: row.short_description ?? "",
      description: row.description ?? "",
      instructions: row.instructions ?? "",
      price_usd: Number(row.price_usd),
      preview_layout: row.preview_layout,
      quantity_options: normalizeQuantityOptions(row.quantity_options).length
        ? normalizeQuantityOptions(row.quantity_options)
        : [...DEFAULT_QUANTITY_OPTIONS],
      quantity_locked: Boolean(row.quantity_locked),
      is_active: Boolean(row.is_active),
      sort_order: Number(row.sort_order ?? 0),
      fields: sortedFields,
    };
  });

  return { products, source: "supabase" };
}

export async function getProductBySlug(
  slug: string
): Promise<{ product: Product | null; source: DataSource }> {
  const { products, source } = await getProducts({ includeInactive: false });
  const found = products.find((p) => p.slug === slug) ?? null;
  return { product: found, source };
}

export async function getDeliveryOptions(options?: {
  country?: SupportedCountry;
  includeInactive?: boolean;
}): Promise<{ options: DeliveryOption[]; source: DataSource }> {
  if (!isSupabaseConfigured()) {
    let list = options?.includeInactive
      ? DEFAULT_DELIVERY_OPTIONS
      : DEFAULT_DELIVERY_OPTIONS.filter((o) => o.is_active);
    if (options?.country) {
      list = list.filter((o) => o.countries.includes(options.country!));
    }
    return { options: list, source: "default_catalog" };
  }

  const supabase = options?.includeInactive
    ? (createSupabaseAdminClient() ?? (await createSupabaseServerClient()))
    : await createSupabaseServerClient();

  if (!supabase) {
    return { options: DEFAULT_DELIVERY_OPTIONS, source: "default_catalog" };
  }

  let query = supabase
    .from("delivery_options")
    .select("*")
    .order("sort_order", { ascending: true });

  if (!options?.includeInactive) {
    query = query.eq("is_active", true);
  }

  const { data, error } = await query;

  if (error || !data) {
    console.error("[Checkly] Failed to load delivery options:", error?.message);
    return { options: [], source: "supabase" };
  }

  let mapped: DeliveryOption[] = data.map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description ?? "",
    price_usd: Number(row.price_usd),
    estimated_timeframe: row.estimated_timeframe,
    countries: Array.isArray(row.countries)
      ? (row.countries as SupportedCountry[])
      : ["US", "CA", "GB"],
    is_active: Boolean(row.is_active),
    sort_order: Number(row.sort_order ?? 0),
  }));

  if (options?.country) {
    mapped = mapped.filter((o) => o.countries.includes(options.country!));
  }

  return { options: mapped, source: "supabase" };
}

export interface ActiveExchangeRateResult {
  /**
   * Null when Supabase is connected but no active rate exists (or the lookup failed).
   * The built-in sample rate is only ever used while Supabase is not configured at all.
   */
  rate: ExchangeRateRecord | null;
  source: DataSource;
  error?: string;
}

export const getActiveExchangeRate = cache(async (): Promise<ActiveExchangeRateResult> => {
  if (!isSupabaseConfigured()) {
    return { rate: DEFAULT_EXCHANGE_RATE, source: "default_catalog" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { rate: DEFAULT_EXCHANGE_RATE, source: "default_catalog" };
  }

  const { data, error } = await supabase
    .from("exchange_rates")
    .select("*")
    .eq("base_currency", "USD")
    .eq("target_currency", "NGN")
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("[Checkly] Failed to load active exchange rate:", error.message);
    return {
      rate: null,
      source: "supabase",
      error: "The active exchange rate could not be loaded.",
    };
  }

  if (!data) {
    return {
      rate: null,
      source: "supabase",
      error: "No active USD to NGN exchange rate has been set by an administrator.",
    };
  }

  return {
    rate: {
      id: data.id,
      base_currency: "USD",
      target_currency: "NGN",
      rate: Number(data.rate),
      is_active: Boolean(data.is_active),
      note: data.note ?? "",
      updated_by: data.updated_by ?? null,
      created_at: data.created_at,
    },
    source: "supabase",
  };
});
