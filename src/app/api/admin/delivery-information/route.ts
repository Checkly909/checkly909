import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminUser } from "@/lib/supabase/auth";
import { MAX_DELIVERY_INFORMATION_LENGTH } from "@/lib/catalog/limits";
import {
  getDeliveryInformation,
  sanitizeDeliveryInformation,
  saveDeliveryInformation,
} from "@/lib/catalog/settings";

const deliveryInformationSchema = z.object({
  note: z.string().max(MAX_DELIVERY_INFORMATION_LENGTH).optional().default(""),
});

/** Admin: the additional delivery information shown to customers at checkout. */
export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const information = await getDeliveryInformation();
  return NextResponse.json({ information });
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = deliveryInformationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: `Delivery information must be plain text of at most ${MAX_DELIVERY_INFORMATION_LENGTH} characters.`,
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const note = sanitizeDeliveryInformation(parsed.data.note);
  const saved = await saveDeliveryInformation(note, auth.user);
  if (!saved) {
    return NextResponse.json({ error: "Could not save delivery information." }, { status: 503 });
  }

  const information = await getDeliveryInformation();
  return NextResponse.json({ information });
}
