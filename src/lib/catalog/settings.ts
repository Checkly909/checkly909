import { cache } from "react";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { MAX_DELIVERY_INFORMATION_LENGTH } from "@/lib/catalog/limits";
import type { UserProfile } from "@/types/checkly";

/**
 * Storefront text that is not tied to one delivery option — handling notes, customs
 * information, holiday delays — edited in the admin dashboard and stored in the
 * `admin_settings` table so it changes on the live site without a deployment.
 *
 * Server-only: this module reads with the service role. NEVER import it into a client component.
 */
export interface DeliveryInformation {
  note: string;
  updated_at: string | null;
}

export const DELIVERY_INFORMATION_KEY = "delivery_information";

const EMPTY: DeliveryInformation = { note: "", updated_at: null };

/** Keeps only plain text, with normalised line breaks, within the allowed length. */
export function sanitizeDeliveryInformation(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/\r\n/g, "\n").trim().slice(0, MAX_DELIVERY_INFORMATION_LENGTH);
}

export const getDeliveryInformation = cache(async (): Promise<DeliveryInformation> => {
  const admin = createSupabaseAdminClient();
  if (!admin) return EMPTY;

  const { data, error } = await admin
    .from("admin_settings")
    .select("value, updated_at")
    .eq("key", DELIVERY_INFORMATION_KEY)
    .maybeSingle();

  if (error) {
    console.error("[Checkly] Failed to load delivery information:", error.message);
    return EMPTY;
  }

  return {
    note: sanitizeDeliveryInformation((data?.value as { note?: unknown } | null)?.note),
    updated_at: data?.updated_at ?? null,
  };
});

/** Creates or replaces the note. Returns false when it could not be saved. */
export async function saveDeliveryInformation(note: string, by: UserProfile): Promise<boolean> {
  const admin = createSupabaseAdminClient();
  if (!admin) return false;

  const { error } = await admin.from("admin_settings").upsert(
    {
      key: DELIVERY_INFORMATION_KEY,
      value: { note: sanitizeDeliveryInformation(note) },
      description: "Additional delivery information shown to customers during checkout.",
      updated_by: by.id,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" }
  );

  if (error) {
    console.error("[Checkly] Failed to save delivery information:", error.message);
    return false;
  }
  return true;
}
