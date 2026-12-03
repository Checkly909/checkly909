"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import type { SupportedCountry } from "@/types/checkly";

export default function CustomerProfilePage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [defaultCountry, setDefaultCountry] = useState<SupportedCountry | "">(
    ""
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/profile")
      .then((r) => r.json())
      .then((d) => {
        if (d.profile) {
          setFullName(d.profile.full_name || "");
          setEmail(d.profile.email || "");
          setPhone(d.profile.phone || "");
          setDefaultCountry(d.profile.default_country || "");
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          phone,
          default_country: defaultCountry || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not update profile.");
      } else {
        setSaved(true);
      }
    } catch {
      setError("Network error while saving profile.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="skeleton h-64 w-full" />;
  }

  return (
    <div className="space-y-6 max-w-xl">
      <div className="pb-5 border-b border-[#EEEEEE]">
        <h1 className="text-2xl font-semibold tracking-tight text-[#171717]">
          My Profile
        </h1>
        <p className="text-sm text-[#737373] mt-1">
          Manage your contact details and default delivery country.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-[#EEEEEE] bg-white p-6 space-y-4"
      >
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-[#171717]">Email</label>
          <input
            type="email"
            disabled
            value={email}
            className="w-full h-11 rounded-xl border border-[#EEEEEE] bg-neutral-50 px-3.5 text-sm text-[#737373]"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="prof-name"
            className="text-sm font-medium text-[#171717]"
          >
            Full Name
          </label>
          <input
            id="prof-name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full h-11 rounded-xl border border-[#EEEEEE] px-3.5 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="prof-phone"
            className="text-sm font-medium text-[#171717]"
          >
            Telephone Number
          </label>
          <input
            id="prof-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+1 (512) 555-0194"
            className="w-full h-11 rounded-xl border border-[#EEEEEE] px-3.5 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="prof-country"
            className="text-sm font-medium text-[#171717]"
          >
            Default Destination Country
          </label>
          <select
            id="prof-country"
            value={defaultCountry}
            onChange={(e) =>
              setDefaultCountry(e.target.value as SupportedCountry | "")
            }
            className="w-full h-11 rounded-xl border border-[#EEEEEE] bg-white px-3.5 text-sm"
          >
            <option value="">No default selected</option>
            <option value="US">United States (USA)</option>
            <option value="CA">Canada</option>
            <option value="GB">United Kingdom (UK)</option>
          </select>
        </div>

        {error && <p className="text-xs text-red-600">{error}</p>}
        {saved && (
          <p className="text-xs text-[#14533D] flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4" />
            Profile saved successfully.
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#171717] px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          Save Profile
        </button>
      </form>
    </div>
  );
}
