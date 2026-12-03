import { NextResponse } from "next/server";
import { getActiveExchangeRate } from "@/lib/data/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const { rate, source, error } = await getActiveExchangeRate();

  // With Supabase connected the database rate is authoritative — never fall back to a sample rate.
  if (!rate) {
    return NextResponse.json(
      {
        error:
          error ||
          "No active USD to NGN exchange rate has been set by an administrator.",
        configured: false,
      },
      { status: 503 }
    );
  }

  return NextResponse.json({ rate, source });
}
