"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";
import { AuthFormCard } from "@/components/auth/AuthFormCard";
import {
  createSupabaseBrowserClient,
  isBrowserSupabaseConfigured,
} from "@/lib/supabase/client";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next") || "/dashboard";
  const safeNext = nextParam.startsWith("/") ? nextParam : "/dashboard";
  const configured = isBrowserSupabaseConfigured();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!configured) {
      setError("Supabase credentials are required before signing in.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setLoading(true);
    const { error: authErr } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (authErr) {
      setError(authErr.message);
      setLoading(false);
      return;
    }

    router.push(safeNext);
    router.refresh();
  };

  return (
    <AuthFormCard
      title="Sign in to Checkly"
      subtitle="Access your orders, live tracking updates, and saved delivery addresses."
      supabaseConfigured={configured}
    >
      <form onSubmit={handleLogin} className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="login-email"
            className="text-sm font-medium text-[#171717]"
          >
            Email address
          </label>
          <input
            id="login-email"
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
          <div className="flex items-center justify-between">
            <label
              htmlFor="login-password"
              className="text-sm font-medium text-[#171717]"
            >
              Password
            </label>
            <Link
              href="/auth/forgot-password"
              className="text-xs text-[#737373] hover:text-[#171717]"
            >
              Forgot password?
            </Link>
          </div>
          <input
            id="login-password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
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
          Sign In
        </button>

        <p className="text-center text-xs text-[#737373] pt-2">
          New to Checkly?{" "}
          <Link
            href={`/auth/register${
              nextParam ? `?next=${encodeURIComponent(safeNext)}` : ""
            }`}
            className="font-medium text-[#171717] hover:underline"
          >
            Create an account
          </Link>
        </p>
      </form>
    </AuthFormCard>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md py-16 px-4"><div className="skeleton h-80 w-full" /></div>}>
      <LoginForm />
    </Suspense>
  );
}
