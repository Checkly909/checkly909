"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { AuthFormCard } from "@/components/auth/AuthFormCard";
import {
  createSupabaseBrowserClient,
  isBrowserSupabaseConfigured,
} from "@/lib/supabase/client";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next") || "/dashboard";
  const safeNext = nextParam.startsWith("/") ? nextParam : "/dashboard";
  const configured = isBrowserSupabaseConfigured();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!configured) {
      setError("Supabase credentials are required to register accounts.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setLoading(true);
    const { data, error: signUpErr } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: fullName.trim() },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
          safeNext
        )}`,
      },
    });

    if (signUpErr) {
      setError(signUpErr.message);
      setLoading(false);
      return;
    }

    if (data.session) {
      router.push(safeNext);
      router.refresh();
    } else {
      setConfirmationSent(true);
      setLoading(false);
    }
  };

  return (
    <AuthFormCard
      title="Create your Checkly account"
      subtitle="Save your cart, place orders, and follow delivery progress in real time."
      supabaseConfigured={configured}
    >
      {confirmationSent ? (
        <div className="rounded-xl border border-[#DCEFE8] bg-[#DCEFE8]/45 p-5 space-y-2 text-sm text-[#14533D]">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-4 w-4" />
            <span>Check your email</span>
          </div>
          <p className="text-xs leading-relaxed">
            We sent a confirmation link to <strong>{email}</strong>. Open the
            link to activate your Checkly account.
          </p>
        </div>
      ) : (
        <form onSubmit={handleRegister} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="reg-name"
              className="text-sm font-medium text-[#171717]"
            >
              Full name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Jordan Taylor"
              className="w-full h-11 rounded-xl border border-[#EEEEEE] px-3.5 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="reg-email"
              className="text-sm font-medium text-[#171717]"
            >
              Email address
            </label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-11 rounded-xl border border-[#EEEEEE] px-3.5 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="reg-password"
              className="text-sm font-medium text-[#171717]"
            >
              Password
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="w-full h-11 rounded-xl border border-[#EEEEEE] px-3.5 text-sm"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 flex items-center gap-2"
            >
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
            Create Account
          </button>

          <p className="text-center text-xs text-[#737373] pt-2">
            Already have an account?{" "}
            <Link
              href={`/auth/login${
                nextParam ? `?next=${encodeURIComponent(safeNext)}` : ""
              }`}
              className="font-medium text-[#171717] hover:underline"
            >
              Sign in
            </Link>
          </p>
        </form>
      )}
    </AuthFormCard>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md py-16 px-4"><div className="skeleton h-80 w-full" /></div>}>
      <RegisterForm />
    </Suspense>
  );
}
