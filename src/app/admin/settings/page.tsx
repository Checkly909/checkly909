import { AlertCircle, CheckCircle2 } from "lucide-react";
import { getIntegrationStatus } from "@/lib/config/env";
import { getDatabaseStatus, type DatabaseProbe } from "@/lib/supabase/status";

export const dynamic = "force-dynamic";

function ProbeRow({
  label,
  result,
}: {
  label: string;
  result: DatabaseProbe | null;
}) {
  return (
    <li className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 py-1.5">
      <span className="text-xs text-ink-soft">{label}</span>
      {result === null ? (
        <span className="text-xs text-ink-soft">Not configured</span>
      ) : result.ok ? (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-mint-ink">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Connected
        </span>
      ) : (
        <span className="inline-flex items-start gap-1.5 text-xs font-medium text-red-800 sm:max-w-[60%]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <span className="font-mono break-all">{result.error}</span>
        </span>
      )}
    </li>
  );
}

export default async function AdminSettingsPage() {
  const status = getIntegrationStatus();
  const database = await getDatabaseStatus();
  const databaseOk =
    database.anonRead?.ok === true && database.serviceRead?.ok === true;

  const cards = [
    {
      name: "Supabase Auth & PostgreSQL",
      ready: status.supabase.configured && status.supabase.adminConfigured,
      missing: status.supabase.missingKeys,
      detail:
        "Powers customer accounts, Row Level Security, persistent carts, orders, exchange rates, and admin operations.",
    },
    {
      name: "Flutterwave NGN Payments",
      ready:
        status.flutterwave.configured && status.flutterwave.webhookConfigured,
      missing: status.flutterwave.missingKeys,
      detail:
        "Handles NGN payment initialization, server-side transaction verification, and signed webhook confirmations.",
    },
    {
      name: "Transactional Email (Resend — Optional)",
      ready: status.email.configured,
      missing: status.email.missingKeys,
      detail:
        "Sends email alerts in addition to built-in Checkly in-app notifications. In-app notifications work even without this.",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-line">
        <h1 className="display text-3xl leading-[1.05] text-ink sm:text-4xl">
          Integration Status
        </h1>
        <p className="text-sm text-ink-soft mt-1">
          Live server environment readiness. Secret key values are never
          displayed in the browser.
        </p>
      </div>

      {/* Database access: credentials can be valid while a role still lacks table privileges */}
      <div
        data-testid="database-access-card"
        className="panel bg-white p-5 space-y-3"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-ink">
            Database Table Access
          </h2>
          {!database.configured ? (
            <span className="rounded-full bg-gold-soft px-2.5 py-0.5 text-xs font-medium text-gold-ink">
              Not configured
            </span>
          ) : databaseOk ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-mint px-2.5 py-0.5 text-xs font-medium text-mint-ink">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Connected
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-800">
              <AlertCircle className="h-3.5 w-3.5" />
              Permission missing
            </span>
          )}
        </div>

        {database.configured && (
          <ul className="divide-y divide-line">
            <ProbeRow
              label="Storefront (anon role) reading catalog tables"
              result={database.anonRead}
            />
            <ProbeRow
              label="Server (service_role) reading order tables"
              result={database.serviceRead}
            />
          </ul>
        )}

        {database.configured && !databaseOk && (
          <div className="rounded-xl border border-gold-line bg-gold-soft p-4 text-xs text-gold-ink space-y-2">
            <p className="font-semibold">Fix</p>
            <p className="leading-relaxed">
              The tables exist but an API role has no table privileges on them.
              Run{" "}
              <code className="font-mono bg-white/70 px-1 py-0.5 rounded">
                supabase/migrations/0003_table_grants.sql
              </code>{" "}
              in the Supabase SQL Editor (with the same role you used for the
              other migrations), then refresh this page.
            </p>
          </div>
        )}
      </div>

      <div className="space-y-4">
        {cards.map((card) => (
          <div
            key={card.name}
            className="panel bg-white p-5 space-y-3"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-ink">
                {card.name}
              </h2>
              {card.ready ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-mint px-2.5 py-0.5 text-xs font-medium text-mint-ink">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Configured
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-soft px-2.5 py-0.5 text-xs font-medium text-gold-ink">
                  <AlertCircle className="h-3.5 w-3.5" />
                  Needs Credentials
                </span>
              )}
            </div>
            <p className="text-xs text-ink-soft leading-relaxed">
              {card.detail}
            </p>
            {card.missing.length > 0 && (
              <div className="rounded-xl bg-canvas border border-line p-3 text-xs">
                <p className="font-medium text-ink mb-1">
                  Missing environment variables:
                </p>
                <p className="font-mono text-ink-soft">
                  {card.missing.join(", ")}
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
