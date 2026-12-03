"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, LogOut } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function AccountSettingsPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase client unavailable.");
      return;
    }

    setSaving(true);
    const { error: err } = await supabase.auth.updateUser({ password });
    setSaving(false);

    if (err) {
      setError(err.message);
      return;
    }

    setPassword("");
    setConfirm("");
    setMessage("Your password has been updated.");
  };

  const handleSignOut = async () => {
    const supabase = createSupabaseBrowserClient();
    if (supabase) await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <div className="space-y-6 max-w-xl">
      <div className="pb-5 border-b border-[#EEEEEE]">
        <h1 className="text-2xl font-semibold tracking-tight text-[#171717]">
          Account Settings
        </h1>
        <p className="text-sm text-[#737373] mt-1">
          Update your password or manage your active session.
        </p>
      </div>

      <form
        onSubmit={handlePasswordChange}
        className="rounded-2xl border border-[#EEEEEE] bg-white p-6 space-y-4"
      >
        <h2 className="text-sm font-semibold text-[#171717]">
          Change Password
        </h2>
        <div className="space-y-1.5">
          <label
            htmlFor="set-pass"
            className="text-sm font-medium text-[#171717]"
          >
            New Password
          </label>
          <input
            id="set-pass"
            type="password"
            minLength={8}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full h-11 rounded-xl border border-[#EEEEEE] px-3.5 text-sm"
          />
        </div>
        <div className="space-y-1.5">
          <label
            htmlFor="set-pass-confirm"
            className="text-sm font-medium text-[#171717]"
          >
            Confirm New Password
          </label>
          <input
            id="set-pass-confirm"
            type="password"
            minLength={8}
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="w-full h-11 rounded-xl border border-[#EEEEEE] px-3.5 text-sm"
          />
        </div>

        {error && (
          <p className="text-xs text-red-600 flex items-center gap-1.5">
            <AlertCircle className="h-4 w-4" />
            {error}
          </p>
        )}
        {message && (
          <p className="text-xs text-[#14533D] flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4" />
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#171717] px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          Update Password
        </button>
      </form>

      <div className="rounded-2xl border border-[#EEEEEE] bg-white p-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-[#171717]">Sign Out</h2>
          <p className="text-xs text-[#737373] mt-0.5">
            End your current session on this device.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex items-center gap-2 rounded-xl border border-[#EEEEEE] px-4 py-2.5 text-xs font-medium text-[#171717] hover:bg-neutral-50 cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );
}
