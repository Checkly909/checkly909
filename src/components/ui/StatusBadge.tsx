import {
  ORDER_STATUS_META,
  type OrderStatus,
  type PaymentStatus,
} from "@/types/checkly";

const TONE_CLASSES: Record<string, string> = {
  green: "bg-[#DCEFE8] text-[#14533D] border-[#C5E3D8]",
  blue: "bg-[#D9E7FA] text-[#1D437A] border-[#C3D8F6]",
  gold: "bg-[#FBF5E6] text-[#7A5B1A] border-[#EED9A7]",
  lavender: "bg-[#E9DFF5] text-[#4C2D73] border-[#D8C7EE]",
  danger: "bg-red-50 text-red-800 border-red-200",
  neutral: "bg-neutral-100 text-[#404040] border-[#EEEEEE]",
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
