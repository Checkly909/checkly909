"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/ui/StatusBadge";
import { formatNgn, formatUsd } from "@/lib/currency/converter";
import { formatDateShort } from "@/lib/utils";
import {
  ALL_ORDER_STATUSES,
  ORDER_STATUS_META,
  type OrderRecord,
  type OrderStatus,
  type PaymentStatus,
} from "@/types/checkly";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (query.trim()) params.set("q", query.trim());

    fetch(`/api/admin/orders?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((d) => setOrders(d.orders ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [statusFilter, query]);

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#EEEEEE]">
        <h1 className="text-2xl font-semibold tracking-tight text-[#171717]">
          Order Management
        </h1>
        <p className="text-sm text-[#737373] mt-1">
          Search, review submitted check details, update statuses, and add
          shipment tracking.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-[#737373] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order reference, customer name, or email..."
            className="w-full h-11 rounded-xl border border-[#EEEEEE] pl-10 pr-3.5 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-11 rounded-xl border border-[#EEEEEE] bg-white px-3.5 text-sm"
        >
          <option value="all">All Statuses</option>
          {ALL_ORDER_STATUSES.map((st) => (
            <option key={st} value={st}>
              {ORDER_STATUS_META[st].label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="space-y-3">
          <div className="skeleton h-20 w-full" />
          <div className="skeleton h-20 w-full" />
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-[#EEEEEE] p-10 text-center text-sm text-[#737373]">
          No matching orders found.
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <div
              key={order.id}
              className="rounded-2xl border border-[#EEEEEE] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-sm font-semibold font-mono text-[#171717]">
                    {order.order_number}
                  </span>
                  <span className="text-xs text-[#737373]">
                    {formatDateShort(order.created_at)}
                  </span>
                </div>
                <p className="text-xs text-[#737373] truncate">
                  {order.customer_name} · {order.customer_email}
                </p>
                <div className="flex items-center gap-2 flex-wrap pt-1">
                  <PaymentStatusBadge
                    status={order.payment_status as PaymentStatus}
                  />
                  <OrderStatusBadge status={order.status as OrderStatus} />
                </div>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                <div className="text-left sm:text-right">
                  <p className="text-sm font-semibold text-[#171717] tabular-nums">
                    {formatUsd(Number(order.total_usd))}
                  </p>
                  <p className="text-xs text-[#737373] tabular-nums">
                    {formatNgn(Number(order.total_ngn))}
                  </p>
                </div>
                <Link
                  href={`/admin/orders/${order.id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#171717] px-3.5 py-2 text-xs font-medium text-white hover:bg-neutral-800"
                >
                  Open Order
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
