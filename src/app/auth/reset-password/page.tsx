"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { AuthFormCard } from "@/components/auth/AuthFormCard";
import {
  createSupabaseBrowserClient,
  isBrowserSupabaseConfigured,
} from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const configured = isBrowserSupabaseConfigured();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setLoading(true);
    const { error: err } = await supabase.auth.updateUser({ password });
    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }

    setDone(true);
    setTimeout(() => router.push("/dashboard"), 1500);
  };

  return (
    <AuthFormCard
      title="Choose a new password"
      subtitle="Update your Checkly account password below."
      supabaseConfigured={configured}
    >
      {done ? (
        <div className="rounded-xl border border-[#DCEFE8] bg-[#DCEFE8]/45 p-5 flex items-center gap-2 text-sm text-[#14533D]">
          <CheckCircle2 className="h-4 w-4" />
          <span>Password updated. Redirecting to your dashboard...</span>
        </div>
      ) : (
        <form onSubmit={handleUpdate} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="new-password"
              className="text-sm font-medium text-[#171717]"
            >
              New password
            </label>
            <input
              id="new-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-11 rounded-xl border border-[#EEEEEE] px-3.5 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="confirm-password"
              className="text-sm font-medium text-[#171717]"
            >
              Confirm new password
            </label>
            <input
              id="confirm-password"
              type="password"
              required
              minLength={8}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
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
            Update Password
          </button>
        </form>
      )}
    </AuthFormCard>
  );
}
