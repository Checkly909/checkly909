export type AppRole = "customer" | "admin";

export type SupportedCountry = "US" | "CA" | "GB";

export type ProductCategory =
  | "personal_single"
  | "business_checks"
  | "cashiers_checks"
  | "bill_pay_checks";

export type PreviewLayout =
  | "personal-single"
  | "business-voucher"
  | "cashiers-check"
  | "bill-pay";

export type FieldType =
  | "text"
  | "textarea"
  | "select"
  | "date"
  | "currency"
  | "number"
  | "address";

export type OrderStatus =
  | "awaiting_payment"
  | "payment_received"
  | "under_review"
  | "processing"
  | "ready_for_dispatch"
  | "dispatched"
  | "in_transit"
  | "delivered"
  | "on_hold"
  | "cancelled"
  | "refunded";

export type PaymentStatus =
  | "pending"
  | "successful"
  | "failed"
  | "cancelled"
  | "refunded"
  | "reconciled";

export type NotificationType =
  | "order_confirmation"
  | "payment_confirmation"
  | "processing_update"
  | "dispatch_notification"
  | "delivery_update"
  | "general";

export interface ProductFormField {
  id: string;
  product_id: string;
  field_key: string;
  label: string;
  field_type: FieldType;
  section: string;
  placeholder: string;
  helper_text: string;
  options?: string[];
  is_required: boolean;
  preview_slot: string;
  sort_order: number;
  is_active: boolean;
}

export interface Product {
  id: string;
  slug: string;
  category: ProductCategory;
  name: string;
  short_description: string;
  description: string;
  instructions: string;
  price_usd: number;
  preview_layout: PreviewLayout;
  quantity_options: number[];
  quantity_locked: boolean;
  is_active: boolean;
  sort_order: number;
  fields: ProductFormField[];
}

export interface DeliveryOption {
  id: string;
  name: string;
  description: string;
  price_usd: number;
  estimated_timeframe: string;
  countries: SupportedCountry[];
  is_active: boolean;
  sort_order: number;
}

export interface DeliveryAddressInput {
  recipient_name: string;
  email: string;
  phone: string;
  country: SupportedCountry;
  street_address: string;
  apartment_suite?: string;
  city: string;
  state_region: string;
  postal_code: string;
}

export interface ExchangeRateRecord {
  id: string;
  base_currency: "USD";
  target_currency: "NGN";
  rate: number;
  is_active: boolean;
  note: string;
  updated_by?: string | null;
  created_at: string;
}

export interface CartItem {
  id: string;
  product_id: string;
  product_slug: string;
  product_name: string;
  product_category: ProductCategory;
  preview_layout: PreviewLayout;
  unit_price_usd: number;
  quantity: number;
  quantity_options: number[];
  form_data: Record<string, string>;
  created_at: string;
}

export interface OrderItemRecord {
  id: string;
  order_id: string;
  product_id: string | null;
  product_slug: string;
  product_name: string;
  product_category: string;
  preview_layout: PreviewLayout;
  quantity: number;
  unit_price_usd: number;
  line_total_usd: number;
  form_data: Record<string, string>;
  created_at: string;
}

export interface OrderStatusHistoryItem {
  id: string;
  order_id: string;
  status: OrderStatus;
  note: string;
  is_customer_visible: boolean;
  changed_by?: string | null;
  created_at: string;
}

export interface ShippingTrackingRecord {
  id: string;
  order_id: string;
  carrier: string;
  tracking_number: string;
  tracking_url: string;
  dispatched_at: string | null;
  estimated_delivery: string;
  notes: string;
  updated_at: string;
}

export interface PaymentRecord {
  id: string;
  order_id: string;
  user_id: string;
  provider: string;
  tx_ref: string;
  provider_transaction_id: string | null;
  amount_usd: number;
  exchange_rate: number;
  amount_ngn: number;
  currency: string;
  status: PaymentStatus;
  verified_at: string | null;
  paid_at: string | null;
  created_at: string;
  order_number?: string;
  customer_email?: string;
}

export interface OrderRecord {
  id: string;
  order_number: string;
  user_id: string;
  customer_email: string;
  customer_name: string;
  delivery_address_snapshot: DeliveryAddressInput;
  delivery_option_snapshot: {
    id: string;
    name: string;
    price_usd: number;
    estimated_timeframe: string;
  };
  subtotal_usd: number;
  delivery_usd: number;
  total_usd: number;
  exchange_rate_snapshot: number;
  total_ngn: number;
  payment_status: PaymentStatus;
  status: OrderStatus;
  internal_notes?: string;
  created_at: string;
  updated_at: string;
  items?: OrderItemRecord[];
  status_history?: OrderStatusHistoryItem[];
  shipping_tracking?: ShippingTrackingRecord | null;
  payments?: PaymentRecord[];
}

export interface NotificationRecord {
  id: string;
  user_id: string;
  order_id: string | null;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  default_country: SupportedCountry | null;
  roles: AppRole[];
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  {
    label: string;
    description: string;
    tone: "neutral" | "green" | "blue" | "gold" | "lavender" | "danger";
  }
> = {
  awaiting_payment: {
    label: "Awaiting Payment",
    description: "Order created and waiting for payment verification.",
    tone: "gold",
  },
  payment_received: {
    label: "Payment Received",
    description: "Payment has been verified. Your order is queued for review.",
    tone: "green",
  },
  under_review: {
    label: "Under Review",
    description: "Submitted details are being reviewed before preparation.",
    tone: "blue",
  },
  processing: {
    label: "Processing",
    description: "Your check order is currently being prepared.",
    tone: "lavender",
  },
  ready_for_dispatch: {
    label: "Ready for Dispatch",
    description: "Preparation is complete and awaiting courier handover.",
    tone: "blue",
  },
  dispatched: {
    label: "Dispatched",
    description: "Your order has been handed over for delivery.",
    tone: "blue",
  },
  in_transit: {
    label: "In Transit",
    description: "Shipment is on its way to your destination address.",
    tone: "lavender",
  },
  delivered: {
    label: "Delivered",
    description: "Order has been delivered to the destination address.",
    tone: "green",
  },
  on_hold: {
    label: "On Hold",
    description: "Order temporarily paused pending clarification or review.",
    tone: "gold",
  },
  cancelled: {
    label: "Cancelled",
    description: "Order has been cancelled.",
    tone: "danger",
  },
  refunded: {
    label: "Refunded",
    description: "Payment for this order has been refunded.",
    tone: "neutral",
  },
};

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  "awaiting_payment",
  "payment_received",
  "under_review",
  "processing",
  "ready_for_dispatch",
  "dispatched",
  "in_transit",
  "delivered",
];

export const ALL_ORDER_STATUSES: OrderStatus[] = [
  ...ORDER_STATUS_FLOW,
  "on_hold",
  "cancelled",
  "refunded",
];

export const COUNTRY_CONFIG: Record<
  SupportedCountry,
  {
    name: string;
    shortName: string;
    regionLabel: string;
    regionPlaceholder: string;
    postalLabel: string;
    postalPlaceholder: string;
    phonePlaceholder: string;
    postalPattern: RegExp;
    postalHint: string;
  }
> = {
  US: {
    name: "United States",
    shortName: "USA",
    regionLabel: "State",
    regionPlaceholder: "e.g. Texas or TX",
    postalLabel: "ZIP Code",
    postalPlaceholder: "e.g. 78701",
    phonePlaceholder: "+1 (512) 555-0194",
    postalPattern: /^\d{5}(-\d{4})?$/,
    postalHint: "Enter a 5-digit US ZIP code (e.g. 10001 or 10001-1234).",
  },
  CA: {
    name: "Canada",
    shortName: "Canada",
    regionLabel: "Province / Territory",
    regionPlaceholder: "e.g. Ontario or ON",
    postalLabel: "Postal Code",
    postalPlaceholder: "e.g. M5V 2T6",
    phonePlaceholder: "+1 (416) 555-0148",
    postalPattern: /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/,
    postalHint: "Enter a valid Canadian postal code (e.g. M5V 2T6).",
  },
  GB: {
    name: "United Kingdom",
    shortName: "UK",
    regionLabel: "County / Region",
    regionPlaceholder: "e.g. Greater London",
    postalLabel: "Postcode",
    postalPlaceholder: "e.g. SW1A 1AA",
    phonePlaceholder: "+44 20 7946 0958",
    postalPattern: /^[A-Za-z]{1,2}\d[A-Za-z\d]?\s?\d[A-Za-z]{2}$/,
    postalHint: "Enter a valid UK postcode (e.g. SW1A 1AA).",
  },
};

export const PAYMENT_RECEIVED_MESSAGE =
  "Your order has been received and is being processed. You can return to your dashboard to check for status updates.";

export const UNAPPLIED_PAYMENT_MESSAGE =
  "Your payment was received but could not be applied to this order because it is no longer awaiting payment. Please contact Checkly support with your order reference so it can be reviewed.";
