import { NextResponse } from "next/server";
import { getProducts } from "@/lib/data/store";

export async function GET() {
  const { products, source } = await getProducts({ includeInactive: false });
  return NextResponse.json({ products, source });
}
