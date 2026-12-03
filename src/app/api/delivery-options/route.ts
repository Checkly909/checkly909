import { NextRequest, NextResponse } from "next/server";
import { getDeliveryOptions } from "@/lib/data/store";
import type { SupportedCountry } from "@/types/checkly";

const VALID_COUNTRIES: SupportedCountry[] = ["US", "CA", "GB"];

export async function GET(request: NextRequest) {
  const countryParam = request.nextUrl.searchParams.get("country")?.toUpperCase();
  const country = VALID_COUNTRIES.includes(countryParam as SupportedCountry)
    ? (countryParam as SupportedCountry)
    : undefined;

  const { options, source } = await getDeliveryOptions({
    country,
    includeInactive: false,
  });

  return NextResponse.json({ options, source });
}
