export interface IntegrationStatus {
  supabase: {
    configured: boolean;
    adminConfigured: boolean;
    missingKeys: string[];
  };
  flutterwave: {
    configured: boolean;
    webhookConfigured: boolean;
    missingKeys: string[];
  };
  email: {
    configured: boolean;
    missingKeys: string[];
  };
  appUrl: string;
}

function hasValue(value: string | undefined): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

export function isSupabaseConfigured(): boolean {
  return (
    hasValue(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    hasValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );
}

export function isSupabaseAdminConfigured(): boolean {
  return (
    isSupabaseConfigured() && hasValue(process.env.SUPABASE_SERVICE_ROLE_KEY)
  );
}

export function isFlutterwaveConfigured(): boolean {
  return (
    hasValue(process.env.FLW_PUBLIC_KEY) && hasValue(process.env.FLW_SECRET_KEY)
  );
}

export function isFlutterwaveWebhookConfigured(): boolean {
  return hasValue(process.env.FLW_SECRET_HASH);
}

export function isEmailConfigured(): boolean {
  return hasValue(process.env.RESEND_API_KEY) && hasValue(process.env.EMAIL_FROM);
}

export function getMissingSupabaseKeys(): string[] {
  const missing: string[] = [];
  if (!hasValue(process.env.NEXT_PUBLIC_SUPABASE_URL)) {
    missing.push("NEXT_PUBLIC_SUPABASE_URL");
  }
  if (!hasValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)) {
    missing.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }
  if (!hasValue(process.env.SUPABASE_SERVICE_ROLE_KEY)) {
    missing.push("SUPABASE_SERVICE_ROLE_KEY");
  }
  return missing;
}

export function getMissingFlutterwaveKeys(): string[] {
  const missing: string[] = [];
  if (!hasValue(process.env.FLW_PUBLIC_KEY)) {
    missing.push("FLW_PUBLIC_KEY");
  }
  if (!hasValue(process.env.FLW_SECRET_KEY)) {
    missing.push("FLW_SECRET_KEY");
  }
  if (!hasValue(process.env.FLW_SECRET_HASH)) {
    missing.push("FLW_SECRET_HASH");
  }
  return missing;
}

export function getMissingEmailKeys(): string[] {
  const missing: string[] = [];
  if (!hasValue(process.env.RESEND_API_KEY)) {
    missing.push("RESEND_API_KEY");
  }
  if (!hasValue(process.env.EMAIL_FROM)) {
    missing.push("EMAIL_FROM");
  }
  return missing;
}

const LOCAL_URL_PATTERN = /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(?:\/|$)/i;
const SITE_URL_PATTERN = /^https?:\/\/[^\s/]+/i;

/**
 * Public base URL of this deployment. Used for redirect URLs built on the server
 * (the Flutterwave payment return link).
 *
 * Precedence: NEXT_PUBLIC_APP_URL → Netlify's site URL (`URL`) → local default.
 * A localhost NEXT_PUBLIC_APP_URL is ignored when Netlify reports a site URL, so
 * copying the local `.env.local` values to Netlify cannot send payers to localhost.
 * The site URL (not the per-deploy URL) is used deliberately: the customer returns
 * to the same origin their sign-in session cookie was set on.
 */
export function getAppUrl(): string {
  const netlifySiteUrl =
    hasValue(process.env.URL) && SITE_URL_PATTERN.test(process.env.URL!.trim())
      ? process.env.URL!.trim()
      : "";
  const explicit = (process.env.NEXT_PUBLIC_APP_URL ?? "").trim();

  const chosen =
    hasValue(explicit) && !(netlifySiteUrl && LOCAL_URL_PATTERN.test(explicit))
      ? explicit
      : netlifySiteUrl;

  return (chosen || "http://localhost:3000").replace(/\/+$/, "");
}

export function getIntegrationStatus(): IntegrationStatus {
  return {
    supabase: {
      configured: isSupabaseConfigured(),
      adminConfigured: isSupabaseAdminConfigured(),
      missingKeys: getMissingSupabaseKeys(),
    },
    flutterwave: {
      configured: isFlutterwaveConfigured(),
      webhookConfigured: isFlutterwaveWebhookConfigured(),
      missingKeys: getMissingFlutterwaveKeys(),
    },
    email: {
      configured: isEmailConfigured(),
      missingKeys: getMissingEmailKeys(),
    },
    appUrl: getAppUrl(),
  };
}
