"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  MapPin,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { useCart } from "@/components/providers/CartProvider";
import {
  calculateUsdTotals,
  convertUsdToNgn,
  formatNgn,
  formatUsd,
} from "@/lib/currency/converter";
import { validateDeliveryAddress } from "@/lib/validation/forms";
import {
  COUNTRY_CONFIG,
  type DeliveryAddressInput,
  type DeliveryOption,
  type ExchangeRateRecord,
  type SupportedCountry,
} from "@/types/checkly";
import type { IntegrationStatus } from "@/lib/config/env";

const CHECKOUT_STORAGE_KEY = "checkly_checkout_state_v1";

type Step = 1 | 2 | 3;

interface CheckoutFlowProps {
  /** Null when the administrator has not set an active rate (or it could not be loaded). */
  initialRate: ExchangeRateRecord | null;
  integrations: IntegrationStatus;
}

const EMPTY_ADDRESS: DeliveryAddressInput = {
  recipient_name: "",
  email: "",
  phone: "",
  country: "US",
  street_address: "",
  apartment_suite: "",
  city: "",
  state_region: "",
  postal_code: "",
};

export function CheckoutFlow({
  initialRate,
  integrations,
}: CheckoutFlowProps) {
  const { items, hydrated, subtotalUsd, user, clearCart, notify } = useCart();

  const [step, setStep] = useState<Step>(1);
  const [address, setAddress] = useState<DeliveryAddressInput>(() => {
    let saved: Partial<DeliveryAddressInput> = {};
    if (typeof window !== "undefined") {
      try {
        const raw = window.sessionStorage.getItem(CHECKOUT_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as {
            address?: Partial<DeliveryAddressInput>;
          };
          if (parsed.address) saved = parsed.address;
        }
      } catch {
        // ignore
      }
    }
    return {
      ...EMPTY_ADDRESS,
      recipient_name: saved.recipient_name || user?.full_name || "",
      email: saved.email || user?.email || "",
      phone: saved.phone || user?.phone || "",
      country: saved.country || user?.default_country || "US",
      street_address: saved.street_address || "",
      apartment_suite: saved.apartment_suite || "",
      city: saved.city || "",
      state_region: saved.state_region || "",
      postal_code: saved.postal_code || "",
    };
  });
  const [addressErrors, setAddressErrors] = useState<Record<string, string>>(
    {}
  );
  const [deliveryOptions, setDeliveryOptions] = useState<DeliveryOption[]>([]);
  const [loadingDelivery, setLoadingDelivery] = useState(true);
  const [selectedDeliveryId, setSelectedDeliveryId] = useState<string>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = window.sessionStorage.getItem(CHECKOUT_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as { selectedDeliveryId?: string };
          if (parsed.selectedDeliveryId) return parsed.selectedDeliveryId;
        }
      } catch {
        // ignore
      }
    }
    return "";
  });
  const [exchangeRate, setExchangeRate] =
    useState<ExchangeRateRecord | null>(initialRate);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdOrderNumber, setCreatedOrderNumber] = useState<string | null>(
    null
  );
  const [idempotencyKey] = useState<string>(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  );

  // Persist checkout state
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.sessionStorage.setItem(
        CHECKOUT_STORAGE_KEY,
        JSON.stringify({ address, selectedDeliveryId })
      );
    } catch {
      // ignore
    }
  }, [address, selectedDeliveryId]);

  // Fetch country-specific delivery options whenever country changes
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/delivery-options?country=${address.country}`)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        const opts: DeliveryOption[] = Array.isArray(data.options)
          ? data.options
          : [];
        setDeliveryOptions(opts);
        setSelectedDeliveryId((prev) =>
          opts.some((o) => o.id === prev) ? prev : opts[0]?.id ?? ""
        );
      })
      .catch(() => {
        if (!cancelled) setDeliveryOptions([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingDelivery(false);
      });

    return () => {
      cancelled = true;
    };
  }, [address.country]);

  // Always refresh the live admin exchange rate on step 3. The database rate is
  // authoritative: if it cannot be loaded we show no NGN amount rather than a sample rate.
  useEffect(() => {
    if (step !== 3) return;
    fetch("/api/exchange-rate", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setExchangeRate(
          d.rate && typeof d.rate.rate === "number" ? d.rate : null
        );
      })
      .catch(() => {
        setExchangeRate(null);
      });
  }, [step]);

  const selectedDelivery = useMemo(
    () => deliveryOptions.find((o) => o.id === selectedDeliveryId) ?? null,
    [deliveryOptions, selectedDeliveryId]
  );

  // USD totals are always known; the NGN amount only exists when an active rate is available.
  const totals = useMemo(() => {
    const delUsd = selectedDelivery ? selectedDelivery.price_usd : 0;
    const usd = calculateUsdTotals(
      items.map((i) => ({
        unit_price_usd: i.unit_price_usd,
        quantity: i.quantity,
      })),
      delUsd
    );
    const totalNgn =
      exchangeRate && exchangeRate.rate > 0
        ? convertUsdToNgn(usd.totalUsd, exchangeRate.rate)
        : null;
    return { ...usd, totalNgn };
  }, [items, selectedDelivery, exchangeRate]);

  const countryCfg = COUNTRY_CONFIG[address.country];

  const handleAddressContinue = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const res = validateDeliveryAddress(address);
    if (!res.valid) {
      setAddressErrors(res.errors);
      notify("error", "Please complete all required delivery fields.");
      return;
    }
    setAddressErrors({});
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeliveryContinue = () => {
    if (!selectedDelivery) {
      notify("error", "Select a delivery option to continue.");
      return;
    }
    setStep(3);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleProceedToFlutterwave = async () => {
    if (!selectedDelivery) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      // 1. Create order in Supabase with server-verified totals & rate snapshot
      const orderRes = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotency_key: idempotencyKey,
          items: items.map((i) => ({
            product_slug: i.product_slug,
            quantity: i.quantity,
            form_data: i.form_data,
          })),
          delivery_address: address,
          delivery_option_id: selectedDelivery.id,
        }),
      });

      const orderJson = await orderRes.json();
      if (!orderRes.ok || !orderJson.order) {
        setSubmitError(
          orderJson.error || "Unable to create order. Please try again."
        );
        setSubmitting(false);
        return;
      }

      const order = orderJson.order;
      setCreatedOrderNumber(order.order_number);

      // 2. Initialize Flutterwave payment server-side
      const payRes = await fetch("/api/payments/flutterwave/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_id: order.id }),
      });

      const payJson = await payRes.json();
      if (!payRes.ok || !payJson.paymentLink) {
        setSubmitError(
          payJson.error ||
            "Order created, but Flutterwave payment could not be initialized."
        );
        setSubmitting(false);
        return;
      }

      clearCart();
      if (typeof window !== "undefined") {
        window.sessionStorage.removeItem(CHECKOUT_STORAGE_KEY);
      }

      // Redirect to Flutterwave hosted NGN checkout
      window.location.href = payJson.paymentLink;
    } catch {
      setSubmitError("Network error while preparing checkout. Please try again.");
      setSubmitting(false);
    }
  };

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12 space-y-4">
        <div className="skeleton h-8 w-52" />
        <div className="skeleton h-64 w-full" />
      </div>
    );
  }

  if (items.length === 0 && !createdOrderNumber) {
    return (
      <div className="mx-auto max-w-2xl px-4 sm:px-6 py-20 text-center space-y-4">
        <h1 className="text-2xl font-semibold text-[#171717]">
          Your cart is empty
        </h1>
        <p className="text-sm text-[#737373]">
          Add at least one check order to your cart before starting checkout.
        </p>
        <Link
          href="/products"
          className="inline-flex items-center gap-2 rounded-xl bg-[#171717] px-5 py-3 text-sm font-medium text-white"
        >
          Explore Products
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const rateUnavailable = totals.totalNgn === null;

  const canPayOnline =
    integrations.supabase.configured &&
    integrations.flutterwave.configured &&
    Boolean(user) &&
    !rateUnavailable;

  return (
    <div className="mx-auto max-w-4xl w-full px-4 sm:px-6 py-10 sm:py-14 pb-28 sm:pb-16">
      {/* Header & step indicator */}
      <div className="space-y-6 pb-8 border-b border-[#EEEEEE]">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#171717]">
            Checkout
          </h1>
          <Link
            href="/cart"
            className="text-sm text-[#737373] hover:text-[#171717]"
          >
            Edit Cart
          </Link>
        </div>

        <ol className="grid grid-cols-3 gap-2 sm:gap-4">
          {[
            { num: 1 as Step, label: "Delivery Address", icon: MapPin },
            { num: 2 as Step, label: "Delivery Option", icon: Truck },
            { num: 3 as Step, label: "Review & Pay", icon: CreditCard },
          ].map((s) => {
            const active = step === s.num;
            const done = step > s.num;
            const Icon = s.icon;
            return (
              <li key={s.num}>
                <button
                  type="button"
                  disabled={s.num > step}
                  onClick={() => s.num < step && setStep(s.num)}
                  className={`w-full flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                    active
                      ? "border-[#171717] bg-[#171717] text-white"
                      : done
                      ? "border-[#DCEFE8] bg-[#DCEFE8]/50 text-[#14533D] cursor-pointer"
                      : "border-[#EEEEEE] bg-white text-[#737373]"
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <Icon className="h-4 w-4 shrink-0" />
                  )}
                  <span className="text-xs sm:text-sm font-medium truncate">
                    {s.label}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* STEP 1: Delivery Information */}
      {step === 1 && (
        <form
          onSubmit={handleAddressContinue}
          noValidate
          className="mt-8 space-y-6"
        >
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-[#171717]">
              Delivery Information
            </h2>
            <p className="text-sm text-[#737373]">
              We deliver to addresses in the United States, Canada, and the
              United Kingdom.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label
                htmlFor="country"
                className="text-sm font-medium text-[#171717]"
              >
                Destination Country
              </label>
              <select
                id="country"
                value={address.country}
                onChange={(e) => {
                  const nextCountry = e.target.value as SupportedCountry;
                  setAddress((prev) => ({
                    ...prev,
                    country: nextCountry,
                  }));
                  setAddressErrors((prev) => {
                    const next = { ...prev };
                    delete next.postal_code;
                    delete next.country;
                    return next;
                  });
                }}
                className="w-full h-11 rounded-xl border border-[#EEEEEE] bg-white px-3.5 text-sm text-[#171717]"
              >
                <option value="US">United States (USA)</option>
                <option value="CA">Canada</option>
                <option value="GB">United Kingdom (UK)</option>
              </select>
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label
                htmlFor="recipient_name"
                className="text-sm font-medium text-[#171717]"
              >
                Recipient&apos;s Full Name
              </label>
              <input
                id="recipient_name"
                type="text"
                value={address.recipient_name}
                onChange={(e) =>
                  setAddress((p) => ({ ...p, recipient_name: e.target.value }))
                }
                placeholder="Full legal name of recipient"
                className={`w-full h-11 rounded-xl border px-3.5 text-sm ${
                  addressErrors.recipient_name
                    ? "border-red-400"
                    : "border-[#EEEEEE]"
                }`}
              />
              {addressErrors.recipient_name && (
                <p className="text-xs text-red-600">
                  {addressErrors.recipient_name}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="text-sm font-medium text-[#171717]"
              >
                Email Address
              </label>
              <input
                id="email"
                type="email"
                value={address.email}
                onChange={(e) =>
                  setAddress((p) => ({ ...p, email: e.target.value }))
                }
                placeholder="name@example.com"
                className={`w-full h-11 rounded-xl border px-3.5 text-sm ${
                  addressErrors.email ? "border-red-400" : "border-[#EEEEEE]"
                }`}
              />
              {addressErrors.email && (
                <p className="text-xs text-red-600">{addressErrors.email}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="phone"
                className="text-sm font-medium text-[#171717]"
              >
                Telephone Number
              </label>
              <input
                id="phone"
                type="tel"
                value={address.phone}
                onChange={(e) =>
                  setAddress((p) => ({ ...p, phone: e.target.value }))
                }
                placeholder={countryCfg.phonePlaceholder}
                className={`w-full h-11 rounded-xl border px-3.5 text-sm ${
                  addressErrors.phone ? "border-red-400" : "border-[#EEEEEE]"
                }`}
              />
              {addressErrors.phone && (
                <p className="text-xs text-red-600">{addressErrors.phone}</p>
              )}
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label
                htmlFor="street_address"
                className="text-sm font-medium text-[#171717]"
              >
                Street Address
              </label>
              <input
                id="street_address"
                type="text"
                value={address.street_address}
                onChange={(e) =>
                  setAddress((p) => ({ ...p, street_address: e.target.value }))
                }
                placeholder="House number and street name"
                className={`w-full h-11 rounded-xl border px-3.5 text-sm ${
                  addressErrors.street_address
                    ? "border-red-400"
                    : "border-[#EEEEEE]"
                }`}
              />
              {addressErrors.street_address && (
                <p className="text-xs text-red-600">
                  {addressErrors.street_address}
                </p>
              )}
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="apartment_suite"
                  className="text-sm font-medium text-[#171717]"
                >
                  Apartment / Suite
                </label>
                <span className="text-xs text-[#737373]">Optional</span>
              </div>
              <input
                id="apartment_suite"
                type="text"
                value={address.apartment_suite || ""}
                onChange={(e) =>
                  setAddress((p) => ({ ...p, apartment_suite: e.target.value }))
                }
                placeholder="Apt, Suite, Unit, Floor"
                className="w-full h-11 rounded-xl border border-[#EEEEEE] px-3.5 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="city"
                className="text-sm font-medium text-[#171717]"
              >
                City
              </label>
              <input
                id="city"
                type="text"
                value={address.city}
                onChange={(e) =>
                  setAddress((p) => ({ ...p, city: e.target.value }))
                }
                placeholder="City or town"
                className={`w-full h-11 rounded-xl border px-3.5 text-sm ${
                  addressErrors.city ? "border-red-400" : "border-[#EEEEEE]"
                }`}
              />
              {addressErrors.city && (
                <p className="text-xs text-red-600">{addressErrors.city}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="state_region"
                className="text-sm font-medium text-[#171717]"
              >
                {countryCfg.regionLabel}
              </label>
              <input
                id="state_region"
                type="text"
                value={address.state_region}
                onChange={(e) =>
                  setAddress((p) => ({ ...p, state_region: e.target.value }))
                }
                placeholder={countryCfg.regionPlaceholder}
                className={`w-full h-11 rounded-xl border px-3.5 text-sm ${
                  addressErrors.state_region
                    ? "border-red-400"
                    : "border-[#EEEEEE]"
                }`}
              />
              {addressErrors.state_region && (
                <p className="text-xs text-red-600">
                  {addressErrors.state_region}
                </p>
              )}
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label
                htmlFor="postal_code"
                className="text-sm font-medium text-[#171717]"
              >
                {countryCfg.postalLabel}
              </label>
              <input
                id="postal_code"
                type="text"
                value={address.postal_code}
                onChange={(e) =>
                  setAddress((p) => ({ ...p, postal_code: e.target.value }))
                }
                placeholder={countryCfg.postalPlaceholder}
                className={`w-full h-11 rounded-xl border px-3.5 text-sm ${
                  addressErrors.postal_code
                    ? "border-red-400"
                    : "border-[#EEEEEE]"
                }`}
              />
              {addressErrors.postal_code && (
                <p className="text-xs text-red-600">
                  {addressErrors.postal_code}
                </p>
              )}
            </div>
          </div>

          <div className="hidden sm:flex items-center justify-between pt-6 border-t border-[#EEEEEE]">
            <Link
              href="/cart"
              className="inline-flex items-center gap-2 rounded-xl border border-[#EEEEEE] px-5 py-3 text-sm font-medium text-[#171717] hover:bg-neutral-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Cart
            </Link>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-[#171717] px-6 py-3 text-sm font-medium text-white hover:bg-neutral-800 cursor-pointer"
            >
              Continue to Delivery Options
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      )}

      {/* STEP 2: Delivery Options */}
      {step === 2 && (
        <div className="mt-8 space-y-6">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-[#171717]">
              Select Delivery Option
            </h2>
            <p className="text-sm text-[#737373]">
              Showing available delivery services for{" "}
              <span className="font-medium text-[#171717]">
                {countryCfg.name}
              </span>
              . Tracking details will appear in your dashboard once dispatched.
            </p>
          </div>

          {loadingDelivery ? (
            <div className="space-y-3">
              <div className="skeleton h-20 w-full" />
              <div className="skeleton h-20 w-full" />
            </div>
          ) : deliveryOptions.length === 0 ? (
            <div className="rounded-2xl border border-[#EEEEEE] p-6 text-sm text-[#737373]">
              No delivery options are currently enabled for {countryCfg.name}.
            </div>
          ) : (
            <div className="space-y-3">
              {deliveryOptions.map((opt) => {
                const selected = opt.id === selectedDeliveryId;
                return (
                  <label
                    key={opt.id}
                    className={`flex items-start justify-between gap-4 rounded-2xl border p-5 cursor-pointer transition-colors ${
                      selected
                        ? "border-[#171717] bg-neutral-50/70"
                        : "border-[#EEEEEE] bg-white hover:border-neutral-300"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="delivery_option"
                        checked={selected}
                        onChange={() => setSelectedDeliveryId(opt.id)}
                        className="mt-1 h-4 w-4 accent-[#171717]"
                      />
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-[#171717]">
                          {opt.name}
                        </p>
                        {opt.description && (
                          <p className="text-xs text-[#737373]">
                            {opt.description}
                          </p>
                        )}
                        <p className="text-xs font-medium text-[#1D437A] bg-[#D9E7FA]/60 inline-block px-2 py-0.5 rounded-md">
                          Estimated: {opt.estimated_timeframe}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-[#171717] tabular-nums shrink-0">
                      {formatUsd(opt.price_usd)}
                    </span>
                  </label>
                );
              })}
            </div>
          )}

          <div className="hidden sm:flex items-center justify-between pt-6 border-t border-[#EEEEEE]">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#EEEEEE] px-5 py-3 text-sm font-medium text-[#171717] hover:bg-neutral-50 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
            <button
              type="button"
              onClick={handleDeliveryContinue}
              disabled={!selectedDelivery}
              className="inline-flex items-center gap-2 rounded-xl bg-[#171717] px-6 py-3 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-40 cursor-pointer"
            >
              Review Order
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Review & Pay */}
      {step === 3 && (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-5">
            {/* Items */}
            <div className="rounded-2xl border border-[#EEEEEE] p-5 space-y-4">
              <h2 className="text-sm font-semibold text-[#171717]">
                Order Items ({items.length})
              </h2>
              <div className="divide-y divide-[#EEEEEE]">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4 text-sm"
                  >
                    <div>
                      <p className="font-medium text-[#171717]">
                        {item.product_name}
                      </p>
                      <p className="text-xs text-[#737373]">
                        Quantity: {item.quantity} ·{" "}
                        {formatUsd(item.unit_price_usd)} each
                      </p>
                    </div>
                    <span className="font-semibold text-[#171717] tabular-nums">
                      {formatUsd(item.unit_price_usd * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Delivery summary */}
            <div className="rounded-2xl border border-[#EEEEEE] p-5 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-[#171717]">
                  Delivery Destination
                </h2>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs text-[#737373] hover:text-[#171717] underline cursor-pointer"
                >
                  Change
                </button>
              </div>
              <div className="text-[#737373] space-y-0.5 text-xs leading-relaxed">
                <p className="font-medium text-[#171717]">
                  {address.recipient_name}
                </p>
                <p>
                  {address.street_address}
                  {address.apartment_suite
                    ? `, ${address.apartment_suite}`
                    : ""}
                </p>
                <p>
                  {address.city}, {address.state_region} {address.postal_code}
                </p>
                <p>{countryCfg.name}</p>
                <p>
                  {address.email} · {address.phone}
                </p>
              </div>
              {selectedDelivery && (
                <div className="pt-3 border-t border-[#EEEEEE] flex items-center justify-between text-xs">
                  <div>
                    <p className="font-medium text-[#171717]">
                      {selectedDelivery.name}
                    </p>
                    <p className="text-[#737373]">
                      {selectedDelivery.estimated_timeframe}
                    </p>
                  </div>
                  <span className="font-semibold text-[#171717] tabular-nums">
                    {formatUsd(selectedDelivery.price_usd)}
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-2 text-sm text-[#737373] hover:text-[#171717] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Delivery Options
            </button>
          </div>

          {/* Currency Conversion & Payment Card */}
          <aside className="lg:col-span-5 rounded-2xl border border-[#EEEEEE] bg-white p-6 space-y-5 lg:sticky lg:top-24">
            <h2 className="text-base font-semibold text-[#171717]">
              Payment Breakdown
            </h2>

            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#737373]">Products Subtotal</span>
                <span className="font-medium text-[#171717] tabular-nums">
                  {formatUsd(totals.subtotalUsd)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#737373]">Delivery</span>
                <span className="font-medium text-[#171717] tabular-nums">
                  {formatUsd(totals.deliveryUsd)}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2.5 border-t border-[#EEEEEE]">
                <span className="font-medium text-[#171717]">Total (USD)</span>
                <span
                  data-testid="checkout-total-usd"
                  className="font-semibold text-[#171717] tabular-nums"
                >
                  {formatUsd(totals.totalUsd)}
                </span>
              </div>
            </div>

            {/* USD -> NGN Conversion Panel */}
            <div className="rounded-xl bg-[#DCEFE8]/45 border border-[#DCEFE8] p-4 space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[#14533D]">
                <span>Exchange Rate</span>
                <span
                  data-testid="checkout-exchange-rate"
                  className="font-medium tabular-nums"
                >
                  {exchangeRate
                    ? `$1.00 = ${formatNgn(exchangeRate.rate)}`
                    : "Not available"}
                </span>
              </div>
              <div className="flex items-baseline justify-between pt-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#14533D]">
                  Payable in NGN
                </span>
                <span
                  data-testid="checkout-total-ngn"
                  className="text-xl font-semibold text-[#171717] tabular-nums"
                >
                  {totals.totalNgn === null ? "—" : formatNgn(totals.totalNgn)}
                </span>
              </div>
              <p className="text-[11px] text-[#14533D]/85">
                Rate snapshot is saved with your order upon checkout.
              </p>
            </div>

            {/* Authoritative exchange rate missing — payment is blocked rather than estimated */}
            {rateUnavailable && (
              <div
                data-testid="exchange-rate-unavailable-notice"
                className="rounded-xl border border-[#EED9A7] bg-[#FBF5E6] p-4 space-y-2 text-xs text-[#7A5B1A]"
              >
                <div className="flex items-center gap-2 font-semibold">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>Currency conversion unavailable</span>
                </div>
                <p className="leading-relaxed">
                  No active USD to NGN exchange rate is set, so the payable Naira
                  amount cannot be calculated. A Checkly administrator must set
                  the rate before payment can proceed.
                </p>
              </div>
            )}

            {/* Sign-in gate when Supabase is configured but user is signed out */}
            {integrations.supabase.configured && !user && (
              <div className="rounded-xl border border-[#EED9A7] bg-[#FBF5E6] p-4 space-y-3">
                <div className="flex items-start gap-2 text-xs text-[#7A5B1A]">
                  <Lock className="h-4 w-4 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    Sign in or create a free Checkly account to place your order
                    and track delivery progress. Your cart and address are saved.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href="/auth/login?next=/checkout"
                    className="flex-1 inline-flex items-center justify-center rounded-lg bg-[#171717] px-3 py-2 text-xs font-medium text-white"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/auth/register?next=/checkout"
                    className="flex-1 inline-flex items-center justify-center rounded-lg border border-[#171717] bg-white px-3 py-2 text-xs font-medium text-[#171717]"
                  >
                    Create Account
                  </Link>
                </div>
              </div>
            )}

            {/* Honest Missing Credentials Status (Never simulates live payments!) */}
            {(!integrations.flutterwave.configured ||
              !integrations.supabase.configured) && (
              <div
                data-testid="missing-credentials-notice"
                className="rounded-xl border border-[#EED9A7] bg-[#FBF5E6] p-4 space-y-2 text-xs text-[#7A5B1A]"
              >
                <div className="flex items-center gap-2 font-semibold">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>Gateway Configuration Required</span>
                </div>
                <p className="leading-relaxed">
                  Live NGN payment initialization is disabled until server
                  credentials are configured. No fake payment will be simulated.
                </p>
                <ul className="list-disc pl-4 space-y-0.5 font-mono text-[11px]">
                  {!integrations.supabase.configured &&
                    integrations.supabase.missingKeys.map((k) => (
                      <li key={k}>{k}</li>
                    ))}
                  {!integrations.flutterwave.configured &&
                    integrations.flutterwave.missingKeys.map((k) => (
                      <li key={k}>{k}</li>
                    ))}
                </ul>
              </div>
            )}

            {submitError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 flex items-start gap-2"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleProceedToFlutterwave}
              disabled={!canPayOnline || submitting}
              data-testid="pay-flutterwave-btn"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#171717] px-5 py-3.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Connecting to Flutterwave...
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  {canPayOnline
                    ? `Pay ${formatNgn(totals.totalNgn ?? 0)} with Flutterwave`
                    : rateUnavailable && user
                    ? "Payment Unavailable — Rate Not Set"
                    : "Payment Awaiting Gateway Credentials"}
                </>
              )}
            </button>

            <p className="text-[11px] text-center text-[#737373]">
              Payments are verified server-side with Flutterwave before an order
              is marked as paid.
            </p>
          </aside>
        </div>
      )}

      {/* Mobile sticky Continue footer for Steps 1 & 2 */}
      {step < 3 && (
        <div className="sm:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#EEEEEE] bg-white/95 backdrop-blur px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            {step === 2 ? (
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-xl border border-[#EEEEEE] px-4 py-3 text-sm font-medium text-[#171717]"
              >
                Back
              </button>
            ) : (
              <div>
                <p className="text-[11px] text-[#737373]">Subtotal</p>
                <p className="text-sm font-semibold text-[#171717] tabular-nums">
                  {formatUsd(subtotalUsd)}
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={() =>
                step === 1 ? handleAddressContinue() : handleDeliveryContinue()
              }
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#171717] px-5 py-3 text-sm font-medium text-white"
            >
              Continue
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
