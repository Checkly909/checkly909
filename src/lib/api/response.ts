import { NextResponse } from "next/server";

/**
 * Error response for customer-facing API routes.
 * The browser only ever receives a plain retry message; the real database/gateway
 * detail goes to the server log so Postgres internals never leak to customers.
 */
export function serverError(error: unknown, context: string, status = 500) {
  const detail =
    error instanceof Error
      ? error.message
      : typeof error === "string"
      ? error
      : JSON.stringify(error ?? "unknown error");
  console.error(`[Checkly] ${context}: ${detail}`);
  return NextResponse.json(
    { error: "We couldn't complete that right now. Please try again." },
    { status }
  );
}
