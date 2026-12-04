import { NextRequest, NextResponse } from "next/server";
import { getDeliveryOptions } from "@/lib/data/store";
import { getDeliveryInformation } from "@/lib/catalog/settings";
import type { SupportedCountry } from "@/types/checkly";

export const dynamic = "force-dynamic";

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

  // Both are read from the database on every request, so admin edits appear without a deploy.
  const information = await getDeliveryInformation();

  // Never cached by a browser or CDN.
  return NextResponse.json(
    { options, source, information },
    { headers: { "Cache-Control": "no-store" } }
  );
}
