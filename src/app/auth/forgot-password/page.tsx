"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { AuthFormCard } from "@/components/auth/AuthFormCard";
import {
  createSupabaseBrowserClient,
  isBrowserSupabaseConfigured,
} from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const configured = isBrowserSupabaseConfigured();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!configured) return;

    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setLoading(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      {
        redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset-password`,
      }
    );

    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }

    setSent(true);
    setLoading(false);
  };

  return (
    <AuthFormCard
      title="Reset your password"
      subtitle="Enter your Checkly email and we will send you a password reset link."
      supabaseConfigured={configured}
    >
      {sent ? (
        <div className="rounded-xl border border-[#DCEFE8] bg-[#DCEFE8]/45 p-5 space-y-2 text-sm text-[#14533D]">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-4 w-4" />
            <span>Reset link sent</span>
          </div>
          <p className="text-xs leading-relaxed">
            If an account exists for <strong>{email}</strong>, check your inbox
            to reset your password.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="forgot-email"
              className="text-sm font-medium text-[#171717]"
            >
              Email address
            </label>
            <input
              id="forgot-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-11 rounded-xl border border-[#EEEEEE] px-3.5 text-sm"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !configured}
            className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-[#171717] text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-45 cursor-pointer"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Send Reset Link
          </button>

          <p className="text-center text-xs text-[#737373]">
            <Link href="/auth/login" className="text-[#171717] hover:underline">
              Back to Sign In
            </Link>
          </p>
        </form>
      )}
    </AuthFormCard>
  );
}
