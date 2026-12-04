import {
  ORDER_STATUS_META,
  type OrderStatus,
  type PaymentStatus,
} from "@/types/checkly";

const TONE_CLASSES: Record<string, string> = {
  green: "bg-mint text-mint-ink border-mint-line",
  blue: "bg-sky text-sky-ink border-sky-line",
  gold: "bg-gold-soft text-gold-ink border-gold-line",
  lavender: "bg-lavender text-lavender-ink border-lavender-line",
  danger: "bg-red-50 text-red-800 border-red-200",
  neutral: "bg-canvas text-ink-soft border-line",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const meta = ORDER_STATUS_META[status] ?? {
    label: status,
    tone: "neutral",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        TONE_CLASSES[meta.tone] ?? TONE_CLASSES.neutral
      }`}
    >
      {meta.label}
    </span>
  );
}

const PAYMENT_LABELS: Record<
  PaymentStatus,
  { label: string; tone: keyof typeof TONE_CLASSES }
> = {
  pending: { label: "Pending", tone: "gold" },
  successful: { label: "Paid", tone: "green" },
  reconciled: { label: "Reconciled", tone: "green" },
  failed: { label: "Failed", tone: "danger" },
  cancelled: { label: "Cancelled", tone: "neutral" },
  refunded: { label: "Refunded", tone: "lavender" },
};

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const meta = PAYMENT_LABELS[status] ?? { label: status, tone: "neutral" };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        TONE_CLASSES[meta.tone]
      }`}
    >
      {meta.label}
    </span>
  );
}
