"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Clock,
  Info,
  Loader2,
  Lock,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import { OrderSteps } from "@/components/orders/OrderSteps";
import { Button, ButtonLink } from "@/components/ui/Button";
import { FormField, fieldClass } from "@/components/ui/Field";
import { cn } from "@/lib/utils";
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
  /** Additional delivery text written in the admin dashboard (empty until an admin adds some). */
  const [deliveryInformation, setDeliveryInformation] = useState("");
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
    // Fetched fresh on every country change and on every visit: the options and the
    // additional information are whatever the admin has saved in the database right now.
    fetch(`/api/delivery-options?country=${address.country}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        const opts: DeliveryOption[] = Array.isArray(data.options)
          ? data.options
          : [];
        const note = data.information?.note;
        setDeliveryInformation(typeof note === "string" ? note : "");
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
      <div className="container-page space-y-4 py-12">
        <div className="skeleton h-10 w-56" />
        <div className="skeleton h-72 w-full" />
      </div>
    );
  }

  if (items.length === 0 && !createdOrderNumber) {
    return (
      <div className="container-page flex flex-col items-center py-20 text-center">
        <span className="grid h-16 w-16 place-items-center rounded-[46%_54%_52%_48%/55%_46%_54%_45%] bg-mint text-mint-ink">
          <ShoppingBag className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1 className="display mt-6 text-4xl text-ink">Your cart is empty</h1>
        <p className="mt-3 max-w-md text-pretty text-sm leading-relaxed text-ink-soft">
          Add at least one check to your cart before starting checkout.
        </p>
        <ButtonLink href="/products" className="btn-arrow mt-8">
          Customize Your Check
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </ButtonLink>
      </div>
    );
  }

  const rateUnavailable = totals.totalNgn === null;

  const canPayOnline =
    integrations.supabase.configured &&
    integrations.flutterwave.configured &&
    Boolean(user) &&
    !rateUnavailable;

  const currentStepKey = step === 1 ? "address" : step === 2 ? "delivery" : "pay";
  const pageTitle =
    step === 1
      ? "Where should we send it?"
      : step === 2
      ? "How quickly do you need it?"
      : "Review and pay";

  /** One address question, wired to validation and the saved checkout state. */
  const addressField = (
    key: keyof DeliveryAddressInput,
    label: string,
    options: {
      type?: string;
      placeholder?: string;
      required?: boolean;
      wide?: boolean;
      autoComplete?: string;
    }
  ) => {
    const error = addressErrors[key];
    return (
      <FormField
        id={key}
        label={label}
        error={error}
        required={options.required}
        optional={!options.required}
        className={options.wide ? "sm:col-span-2" : undefined}
      >
        <input
          id={key}
          type={options.type ?? "text"}
          value={address[key] ?? ""}
          placeholder={options.placeholder}
          autoComplete={options.autoComplete}
          aria-invalid={Boolean(error)}
          onChange={(event) => {
            const value = event.target.value;
            setAddress((prev) => ({ ...prev, [key]: value }));
            setAddressErrors((prev) => {
              if (!prev[key]) return prev;
              const next = { ...prev };
              delete next[key];
              return next;
            });
          }}
          className={fieldClass()}
        />
      </FormField>
    );
  };

  return (
    <div className="container-page pb-28 py-10 sm:pb-16 sm:py-14">
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="eyebrow">Checkout</p>
            <h1 className="display text-balance text-4xl leading-[1.05] text-ink sm:text-5xl">
              {pageTitle}
            </h1>
          </div>
          <Link href="/cart" className="link-underline text-sm font-semibold text-ink">
            Edit cart
          </Link>
        </div>
        <OrderSteps current={[currentStepKey]} />
      </div>

      {/* STEP 1: Delivery Address */}
      {step === 1 && (
        <form onSubmit={handleAddressContinue} noValidate className="panel mt-8 p-5 sm:p-8">
          <p className="text-sm leading-relaxed text-ink-soft">
            We deliver to addresses in the United States, Canada and the United Kingdom.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <FormField id="country" label="Destination country" required className="sm:col-span-2">
              <select
                id="country"
                value={address.country}
                onChange={(e) => {
                  const nextCountry = e.target.value as SupportedCountry;
                  setAddress((prev) => ({ ...prev, country: nextCountry }));
                  setAddressErrors((prev) => {
                    const next = { ...prev };
                    delete next.postal_code;
                    delete next.country;
                    return next;
                  });
                }}
                className={fieldClass()}
              >
                <option value="US">United States (USA)</option>
                <option value="CA">Canada</option>
                <option value="GB">United Kingdom (UK)</option>
              </select>
            </FormField>

            {addressField("recipient_name", "Recipient's full name", {
              required: true,
              wide: true,
              placeholder: "Full legal name of recipient",
              autoComplete: "name",
            })}
            {addressField("email", "Email address", {
              required: true,
              type: "email",
              placeholder: "name@example.com",
              autoComplete: "email",
            })}
            {addressField("phone", "Telephone number", {
              required: true,
              type: "tel",
              placeholder: countryCfg.phonePlaceholder,
              autoComplete: "tel",
            })}
            {addressField("street_address", "Street address", {
              required: true,
              wide: true,
              placeholder: "House number and street name",
              autoComplete: "street-address",
            })}
            {addressField("apartment_suite", "Apartment / suite", {
              wide: true,
              placeholder: "Apt, Suite, Unit, Floor",
            })}
            {addressField("city", "City", {
              required: true,
              placeholder: "City or town",
              autoComplete: "address-level2",
            })}
            {addressField("state_region", countryCfg.regionLabel, {
              required: true,
              placeholder: countryCfg.regionPlaceholder,
              autoComplete: "address-level1",
            })}
            {addressField("postal_code", countryCfg.postalLabel, {
              required: true,
              wide: true,
              placeholder: countryCfg.postalPlaceholder,
              autoComplete: "postal-code",
            })}
          </div>

          <div className="mt-8 hidden items-center justify-between gap-4 border-t border-line pt-6 sm:flex">
            <ButtonLink href="/cart" variant="ghost">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to cart
            </ButtonLink>
            <Button type="submit" size="lg" className="btn-arrow">
              Continue to delivery
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </form>
      )}

      {/* STEP 2: Delivery Option — names, times and descriptions come from the admin dashboard */}
      {step === 2 && (
        <div className="mt-8 space-y-5">
          <p className="text-sm leading-relaxed text-ink-soft">
            Showing delivery services available for{" "}
            <span className="font-medium text-ink">{countryCfg.name}</span>. Tracking details appear
            in your dashboard once your order is dispatched.
          </p>

          {loadingDelivery ? (
            <div className="space-y-3">
              <div className="skeleton h-28 w-full" />
              <div className="skeleton h-28 w-full" />
            </div>
          ) : deliveryOptions.length === 0 ? (
            <div className="panel p-6 text-sm text-ink-soft">
              No delivery options are currently available for {countryCfg.name}.
            </div>
          ) : (
            <div role="radiogroup" aria-label="Delivery option" className="grid gap-3 sm:grid-cols-2">
              {deliveryOptions.map((opt) => {
                const selected = opt.id === selectedDeliveryId;
                return (
                  <label
                    key={opt.id}
                    className={cn(
                      "panel flex cursor-pointer flex-col gap-4 p-5 transition-all duration-300 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink",
                      selected ? "border-ink shadow-float ring-1 ring-ink" : "hover:-translate-y-0.5"
                    )}
                  >
                    <input
                      type="radio"
                      name="delivery_option"
                      checked={selected}
                      onChange={() => setSelectedDeliveryId(opt.id)}
                      className="sr-only"
                    />
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 space-y-2">
                        <p className="text-base font-semibold text-ink">{opt.name}</p>
                        {opt.description && (
                          <p className="text-sm leading-relaxed text-ink-soft">{opt.description}</p>
                        )}
                        <p className="pill bg-sky text-sky-ink">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          Estimated {opt.estimated_timeframe}
                        </p>
                      </div>
                      <span className="display shrink-0 text-2xl leading-none text-ink">
                        {opt.price_usd > 0 ? formatUsd(opt.price_usd) : "Free"}
                      </span>
                    </div>
                    <span
                      className={cn(
                        "flex items-center gap-2 text-xs font-semibold",
                        selected ? "text-ink" : "text-ink-faint"
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "grid h-5 w-5 place-items-center rounded-full border bg-white",
                          selected ? "border-ink" : "border-line-strong"
                        )}
                      >
                        {selected && <span className="h-2.5 w-2.5 rounded-full bg-ink" />}
                      </span>
                      {selected ? "Selected" : "Select this option"}
                    </span>
                  </label>
                );
              })}
            </div>
          )}

          {deliveryInformation && (
            <div
              data-testid="delivery-information"
              className="flex items-start gap-3 rounded-2xl border border-sky-line bg-sky/50 p-5"
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-ink" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">Delivery information</p>
                <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-ink-soft">
                  {deliveryInformation}
                </p>
              </div>
            </div>
          )}

          <div className="hidden items-center justify-between gap-4 border-t border-line pt-6 sm:flex">
            <Button variant="ghost" onClick={() => setStep(1)}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </Button>
            <Button
              onClick={handleDeliveryContinue}
              disabled={!selectedDelivery}
              size="lg"
              className="btn-arrow"
            >
              Review order
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}

      {/* STEP 3: Review & Pay */}
      {step === 3 && (
        <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <section className="panel p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-ink">Your checks ({items.length})</h2>
                <Link href="/cart" className="link-underline text-xs font-semibold text-ink">
                  Edit cart
                </Link>
              </div>
              <ul className="mt-4 divide-y divide-line">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start justify-between gap-4 py-3 text-sm first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-ink">{item.product_name}</p>
                      <p className="mt-0.5 text-xs text-ink-soft">
                        Quantity: {item.quantity} · {formatUsd(item.unit_price_usd)} each
                      </p>
                    </div>
                    <span className="tabular shrink-0 font-semibold text-ink">
                      {formatUsd(item.unit_price_usd * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="panel p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-ink">Delivering to</h2>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="link-underline cursor-pointer text-xs font-semibold text-ink"
                >
                  Change
                </button>
              </div>
              <div className="mt-3 space-y-0.5 text-sm leading-relaxed text-ink-soft">
                <p className="font-medium text-ink">{address.recipient_name}</p>
                <p>
                  {address.street_address}
                  {address.apartment_suite ? `, ${address.apartment_suite}` : ""}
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
                <div className="mt-4 flex items-start justify-between gap-4 border-t border-line pt-4 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-ink">{selectedDelivery.name}</p>
                    <p className="mt-0.5 text-xs text-ink-soft">
                      Estimated {selectedDelivery.estimated_timeframe}
                    </p>
                  </div>
                  <span className="tabular shrink-0 font-semibold text-ink">
                    {selectedDelivery.price_usd > 0
                      ? formatUsd(selectedDelivery.price_usd)
                      : "Free"}
                  </span>
                </div>
              )}
            </section>

            <Button variant="ghost" onClick={() => setStep(2)} className="ml-1">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to delivery options
            </Button>
          </div>

          {/* Currency conversion & payment */}
          <aside className="panel space-y-5 p-5 sm:p-6 lg:sticky lg:top-24 lg:col-span-5">
            <h2 className="display text-2xl text-ink">Payment summary</h2>

            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-ink-soft">Checks subtotal</span>
                <span className="tabular font-medium text-ink">{formatUsd(totals.subtotalUsd)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-soft">Delivery</span>
                <span className="tabular font-medium text-ink">{formatUsd(totals.deliveryUsd)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-line pt-2.5">
                <span className="font-medium text-ink">Total (USD)</span>
                <span data-testid="checkout-total-usd" className="tabular font-semibold text-ink">
                  {formatUsd(totals.totalUsd)}
                </span>
              </div>
            </div>

            {/* USD -> NGN conversion */}
            <div className="space-y-2 rounded-2xl border border-mint-line bg-mint/60 p-4">
              <div className="flex items-center justify-between text-xs text-mint-ink">
                <span>Exchange rate</span>
                <span data-testid="checkout-exchange-rate" className="tabular font-medium">
                  {exchangeRate ? `$1.00 = ${formatNgn(exchangeRate.rate)}` : "Not available"}
                </span>
              </div>
              <div className="flex items-baseline justify-between pt-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-mint-ink">
                  Payable in NGN
                </span>
                <span
                  data-testid="checkout-total-ngn"
                  className="tabular text-2xl font-semibold tracking-tight text-ink"
                >
                  {totals.totalNgn === null ? "—" : formatNgn(totals.totalNgn)}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-mint-ink/85">
                The rate is saved with your order when you check out.
              </p>
            </div>

            {/* Authoritative exchange rate missing — payment is blocked rather than estimated */}
            {rateUnavailable && (
              <div
                data-testid="exchange-rate-unavailable-notice"
                className="space-y-2 rounded-2xl border border-gold-line bg-gold-soft p-4 text-xs text-gold-ink"
              >
                <div className="flex items-center gap-2 font-semibold">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Currency conversion unavailable</span>
                </div>
                <p className="leading-relaxed">
                  No active USD to NGN exchange rate is set, so the payable Naira amount cannot be
                  calculated. A Checkly administrator must set the rate before payment can proceed.
                </p>
              </div>
            )}

            {/* Sign-in gate when Supabase is configured but the customer is signed out */}
            {integrations.supabase.configured && !user && (
              <div className="space-y-3 rounded-2xl border border-gold-line bg-gold-soft p-4">
                <div className="flex items-start gap-2 text-xs leading-relaxed text-gold-ink">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <p>
                    Sign in or create a free Checkly account to place your order and track delivery
                    progress. Your cart and address are saved.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <ButtonLink href="/auth/login?next=/checkout" size="sm">
                    Sign In
                  </ButtonLink>
                  <ButtonLink href="/auth/register?next=/checkout" variant="secondary" size="sm">
                    Create Account
                  </ButtonLink>
                </div>
              </div>
            )}

            {/* Honest missing-credentials status: live payments are never simulated */}
            {(!integrations.flutterwave.configured || !integrations.supabase.configured) && (
              <div
                data-testid="missing-credentials-notice"
                className="space-y-2 rounded-2xl border border-gold-line bg-gold-soft p-4 text-xs text-gold-ink"
              >
                <div className="flex items-center gap-2 font-semibold">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Gateway configuration required</span>
                </div>
                <p className="leading-relaxed">
                  Live NGN payment initialization is disabled until server credentials are
                  configured. No fake payment will be simulated.
                </p>
                <ul className="list-disc space-y-0.5 pl-4 font-mono text-[11px]">
                  {!integrations.supabase.configured &&
                    integrations.supabase.missingKeys.map((k) => <li key={k}>{k}</li>)}
                  {!integrations.flutterwave.configured &&
                    integrations.flutterwave.missingKeys.map((k) => <li key={k}>{k}</li>)}
                </ul>
              </div>
            )}

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs leading-relaxed text-red-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            )}

            <Button
              onClick={handleProceedToFlutterwave}
              disabled={!canPayOnline || submitting}
              size="lg"
              data-testid="pay-flutterwave-btn"
              className="w-full"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Connecting to Flutterwave...
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  {canPayOnline
                    ? `Pay ${formatNgn(totals.totalNgn ?? 0)} with Flutterwave`
                    : !integrations.supabase.configured || !integrations.flutterwave.configured
                    ? "Payment Awaiting Gateway Credentials"
                    : !user
                    ? "Sign in to pay"
                    : rateUnavailable
                    ? "Payment Unavailable — Rate Not Set"
                    : "Payment unavailable"}
                </>
              )}
            </Button>

            <p className="text-center text-[11px] leading-relaxed text-ink-soft">
              Payments are verified server-side with Flutterwave before an order is marked as paid.
            </p>
          </aside>
        </div>
      )}

      {/* Phone: the next action stays within reach of the thumb on steps 1 and 2 */}
      {step < 3 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 py-3 backdrop-blur sm:hidden">
          <div className="mx-auto flex max-w-[76rem] items-center justify-between gap-3">
            {step === 2 ? (
              <Button variant="secondary" onClick={() => setStep(1)}>
                Back
              </Button>
            ) : (
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-ink-soft">
                  Subtotal
                </p>
                <p className="tabular text-sm font-semibold text-ink">{formatUsd(subtotalUsd)}</p>
              </div>
            )}
            <Button
              onClick={() => (step === 1 ? handleAddressContinue() : handleDeliveryContinue())}
              className="flex-1"
            >
              Continue
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
