import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/config/env";
import type { AppRole, SupportedCountry, UserProfile } from "@/types/checkly";

export interface AuthContext {
  configured: boolean;
  user: UserProfile | null;
  isAdmin: boolean;
}

/**
 * Resolves the signed-in customer and their roles on the server.
 * `cache()` memoises the Supabase lookups per request (a layout and its page often both need this).
 */
export const getAuthContext = cache(async (): Promise<AuthContext> => {
  if (!isSupabaseConfigured()) {
    return { configured: false, user: null, isAdmin: false };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { configured: false, user: null, isAdmin: false };
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { configured: true, user: null, isAdmin: false };
  }

  const clientForRoles = createSupabaseAdminClient() ?? supabase;

  const [{ data: profileRow }, { data: roleRows }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, email, full_name, phone, default_country")
      .eq("id", user.id)
      .maybeSingle(),
    clientForRoles
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id),
  ]);

  const roles: AppRole[] =
    roleRows && roleRows.length > 0
      ? (roleRows.map((r) => r.role) as AppRole[])
      : ["customer"];

  const profile: UserProfile = {
    id: user.id,
    email: profileRow?.email || user.email || "",
    full_name:
      profileRow?.full_name ||
      (typeof user.user_metadata?.full_name === "string"
        ? user.user_metadata.full_name
        : ""),
    phone: profileRow?.phone || "",
    default_country: (profileRow?.default_country as SupportedCountry | null) || null,
    roles,
  };

  return {
    configured: true,
    user: profile,
    isAdmin: roles.includes("admin"),
  };
});

export async function requireAuthenticatedUser(): Promise<
  | { ok: true; user: UserProfile; isAdmin: boolean }
  | { ok: false; status: number; error: string }
> {
  const ctx = await getAuthContext();
  if (!ctx.configured) {
    return {
      ok: false,
      status: 503,
      error: "Supabase is not configured. Configure environment credentials first.",
    };
  }
  if (!ctx.user) {
    return { ok: false, status: 401, error: "Authentication required." };
  }
  return { ok: true, user: ctx.user, isAdmin: ctx.isAdmin };
}

export async function requireAdminUser(): Promise<
  | { ok: true; user: UserProfile }
  | { ok: false; status: number; error: string }
> {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) return auth;
  if (!auth.isAdmin) {
    return {
      ok: false,
      status: 403,
      error: "Administrator privileges are required for this action.",
    };
  }
  return { ok: true, user: auth.user };
}
