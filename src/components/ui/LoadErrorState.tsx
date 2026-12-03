"use client";

import React from "react";
import { AlertCircle, RotateCcw } from "lucide-react";

/**
 * Shown when a server lookup failed. Kept visually distinct from a genuine
 * "nothing here yet" empty state so a customer is never told they have no orders
 * when the truth is that the lookup did not complete.
 */
export function LoadErrorState({
  message = "We couldn't load this right now.",
}: {
  message?: string;
}) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center space-y-3"
    >
      <AlertCircle className="h-6 w-6 mx-auto text-red-700" />
      <p className="text-sm font-medium text-red-900">{message}</p>
      <p className="text-xs text-red-800/80">
        Your data is safe. Please try again in a moment.
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-medium text-red-900 hover:bg-red-50 cursor-pointer"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Retry
      </button>
    </div>
  );
}
