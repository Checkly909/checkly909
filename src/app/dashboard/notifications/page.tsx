"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { formatDateTime } from "@/lib/utils";
import type { NotificationRecord } from "@/types/checkly";

export default function CustomerNotificationsPage() {
  const [items, setItems] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const json = await res.json();
        setItems(json.notifications ?? []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markAllRead = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 pb-5 border-b border-[#EEEEEE]">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#171717]">
            Notifications
          </h1>
          <p className="text-sm text-[#737373] mt-1">
            Order confirmations, payment updates, and dispatch alerts.
          </p>
        </div>
        {items.some((n) => !n.is_read) && (
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#EEEEEE] px-3.5 py-2 text-xs font-medium text-[#171717] hover:bg-neutral-50 cursor-pointer"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Mark all read
          </button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          <div className="skeleton h-20 w-full" />
          <div className="skeleton h-20 w-full" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-[#EEEEEE] p-10 text-center space-y-2">
          <Bell className="h-6 w-6 mx-auto text-[#737373]" />
          <p className="text-sm font-medium text-[#171717]">
            No notifications yet
          </p>
          <p className="text-xs text-[#737373]">
            Status updates for your Checkly orders will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              className={`rounded-2xl border p-4 space-y-1.5 ${
                n.is_read
                  ? "border-[#EEEEEE] bg-white"
                  : "border-[#DCEFE8] bg-[#DCEFE8]/30"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold text-[#171717]">{n.title}</p>
                <span className="text-[11px] text-[#737373] shrink-0">
                  {formatDateTime(n.created_at)}
                </span>
              </div>
              <p className="text-xs text-[#737373] leading-relaxed">
                {n.message}
              </p>
              {n.order_id && (
                <Link
                  href={`/dashboard/orders/${n.order_id}`}
                  className="inline-block text-xs font-medium text-[#171717] underline pt-1"
                >
                  View order
                </Link>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
