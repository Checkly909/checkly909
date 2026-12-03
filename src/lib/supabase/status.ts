import { cache } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from "@/lib/config/env";

export interface DatabaseProbe {
  ok: boolean;
  error: string | null;
}

export interface DatabaseStatus {
  configured: boolean;
  /** Can the public `anon` role read catalog tables? (What storefront visitors use.) */
  anonRead: DatabaseProbe | null;
  /** Can the server's `service_role` read tables? (What order/payment/admin operations use.) */
  serviceRead: DatabaseProbe | null;
}

async function probe(
  client: SupabaseClient,
  table: string
): Promise<DatabaseProbe> {
  const { error } = await client.from(table).select("id").limit(1);
  return error ? { ok: false, error: error.message } : { ok: true, error: null };
}

/**
 * Answers "is the database actually reachable through each API role?".
 * Catches the common wiring fault where tables exist but a role lacks table
 * privileges ("permission denied for table ..."), which RLS checks alone cannot reveal.
 */
export const getDatabaseStatus = cache(async (): Promise<DatabaseStatus> => {
  const unconfigured: DatabaseStatus = {
    configured: false,
    anonRead: null,
    serviceRead: null,
  };
  if (!isSupabaseConfigured()) return unconfigured;

  // A cookie-less client so the probe reflects the true `anon` role, not the current visitor's session.
  const anon = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
  const service = isSupabaseAdminConfigured() ? createSupabaseAdminClient() : null;

  const [anonRead, serviceRead] = await Promise.all([
    probe(anon, "products"),
    service ? probe(service, "exchange_rates") : Promise.resolve(null),
  ]);

  return { configured: true, anonRead, serviceRead };
});
