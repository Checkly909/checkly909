import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { serverError } from "@/lib/api/response";

const updateProfileSchema = z.object({
  full_name: z.string().trim().min(1, "Full name is required.").max(120),
  phone: z.string().trim().max(30).optional().default(""),
  default_country: z.enum(["US", "CA", "GB"]).nullable().optional(),
});

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  return NextResponse.json({ profile: auth.user });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase unavailable." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid profile fields.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.full_name,
      phone: parsed.data.phone,
      default_country: parsed.data.default_country ?? null,
    })
    .eq("id", auth.user.id)
    .select("*")
    .single();

  if (error) {
    return serverError(error, "Failed to update profile");
  }

  return NextResponse.json({ profile: data });
}
