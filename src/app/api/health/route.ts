import { NextResponse } from "next/server";
import { getIntegrationStatus } from "@/lib/config/env";
import { getDatabaseStatus } from "@/lib/supabase/status";

export const dynamic = "force-dynamic";

export async function GET() {
  const [integrations, database] = await Promise.all([
    Promise.resolve(getIntegrationStatus()),
    getDatabaseStatus(),
  ]);
  return NextResponse.json({
    ok: true,
    platform: "Checkly",
    integrations,
    database,
  });
}
