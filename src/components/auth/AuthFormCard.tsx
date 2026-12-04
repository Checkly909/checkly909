import React from "react";
import Link from "next/link";
import { AlertCircle, ShieldAlert } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";

export function AuthFormCard({
  title,
  subtitle,
  supabaseConfigured,
  children,
}: {
  title: string;
  subtitle: string;
  supabaseConfigured: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-md w-full px-4 py-12 sm:py-16">
      <div className="panel bg-white p-6 sm:p-8 space-y-6">
        <div className="space-y-4">
          <Link href="/" className="inline-block">
            <BrandLogo size="sm" />
          </Link>
          <div className="space-y-1">
            <h1 className="display text-3xl leading-tight text-ink sm:text-4xl">
              {title}
            </h1>
            <p className="text-sm text-ink-soft">{subtitle}</p>
          </div>
        </div>

        {!supabaseConfigured && (
          <div
            data-testid="supabase-unconfigured-notice"
            className="rounded-xl border border-gold-line bg-gold-soft p-4 space-y-1.5 text-xs text-gold-ink"
          >
            <div className="flex items-center gap-2 font-semibold">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>Supabase Authentication Not Configured</span>
            </div>
            <p className="leading-relaxed">
              Add <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
              and{" "}
              <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
              in <code className="font-mono">.env.local</code> to enable live
              account sign-in and registration.
            </p>
          </div>
        )}

        {children}
      </div>
    </div>
  );
}

export function ProtectedGuardNotice({
  title,
  description,
  missingKeys,
  actionHref = "/auth/login",
  actionLabel = "Go to Sign In",
}: {
  title: string;
  description: string;
  missingKeys?: string[];
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="mx-auto max-w-xl w-full px-4 py-16 sm:py-24">
      <div className="panel bg-white p-8 space-y-5">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gold-soft text-gold-ink">
          <ShieldAlert className="h-5 w-5" />
        </span>
        <div className="space-y-2">
          <h1 className="display text-2xl leading-tight text-ink">{title}</h1>
          <p className="text-sm text-ink-soft leading-relaxed">{description}</p>
        </div>
        {missingKeys && missingKeys.length > 0 && (
          <div className="rounded-xl border border-line bg-canvas p-4 space-y-1.5">
            <p className="text-xs font-semibold text-ink">
              Required environment variables:
            </p>
            <ul className="list-disc pl-4 space-y-0.5 text-xs font-mono text-ink-soft">
              {missingKeys.map((k) => (
                <li key={k}>{k}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex items-center gap-3 pt-1">
          <Link
            href={actionHref}
            className="btn btn-primary"
          >
            {actionLabel}
          </Link>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-xl border border-line px-5 py-2.5 text-sm font-medium text-ink hover:bg-canvas"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
