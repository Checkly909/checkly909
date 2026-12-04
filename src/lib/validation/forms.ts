import { z } from "zod";
import { isQuantityAllowed, normalizeQuantityOptions } from "@/lib/catalog/quantity";
import {
  COUNTRY_CONFIG,
  type DeliveryAddressInput,
  type Product,
  type SupportedCountry,
} from "@/types/checkly";

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateProductForm(
  product: Product,
  quantity: number,
  formData: Record<string, string>
): ValidationResult {
  const errors: Record<string, string> = {};

  // Enforced here on the client and again in the order API, against the admin-saved list.
  if (!isQuantityAllowed(product.quantity_options, quantity)) {
    const allowed = normalizeQuantityOptions(product.quantity_options);
    errors.quantity =
      allowed.length > 0
        ? `Please choose one of the available quantities: ${allowed.join(", ")}.`
        : "This check cannot be ordered right now.";
  }

  const activeFields = product.fields.filter((f) => f.is_active);

  for (const field of activeFields) {
    const raw = (formData[field.field_key] ?? "").trim();

    if (field.is_required && !raw) {
      errors[field.field_key] = `${field.label} is required.`;
      continue;
    }

    if (!raw) continue;

    if (field.field_type === "currency") {
      const cleaned = raw.replace(/,/g, "");
      const num = Number(cleaned);
      if (!Number.isFinite(num) || num <= 0) {
        errors[field.field_key] = `Enter a valid amount greater than 0.`;
      }
    }

    if (field.field_type === "number") {
      if (!/^\d+$/.test(raw)) {
        errors[field.field_key] = `Enter digits only for ${field.label.toLowerCase()}.`;
      }
    }

    if (field.field_type === "date") {
      const parsed = Date.parse(raw);
      if (Number.isNaN(parsed)) {
        errors[field.field_key] = `Select a valid date.`;
      }
    }

    if (field.field_type === "select" && field.options && field.options.length > 0) {
      if (!field.options.includes(raw)) {
        errors[field.field_key] = `Select a valid option for ${field.label.toLowerCase()}.`;
      }
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export const deliveryAddressSchema = z
  .object({
    recipient_name: z.string().trim().min(2, "Recipient's full name is required."),
    email: z.string().trim().email("Enter a valid email address."),
    phone: z
      .string()
      .trim()
      .min(7, "Enter a valid telephone number.")
      .max(25, "Telephone number is too long."),
    country: z.enum(["US", "CA", "GB"], {
      message: "Select USA, Canada, or United Kingdom.",
    }),
    street_address: z.string().trim().min(3, "Street address is required."),
    apartment_suite: z.string().trim().optional().default(""),
    city: z.string().trim().min(2, "City is required."),
    state_region: z.string().trim().min(2, "State, province, or region is required."),
    postal_code: z.string().trim().min(3, "Postal or ZIP code is required."),
  })
  .superRefine((data, ctx) => {
    const cfg = COUNTRY_CONFIG[data.country as SupportedCountry];
    if (cfg && !cfg.postalPattern.test(data.postal_code.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["postal_code"],
        message: cfg.postalHint,
      });
    }
  });

export function validateDeliveryAddress(
  input: DeliveryAddressInput
): ValidationResult {
  const parsed = deliveryAddressSchema.safeParse(input);
  if (parsed.success) {
    return { valid: true, errors: {} };
  }

  const errors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!errors[key]) {
      errors[key] = issue.message;
    }
  }
  return { valid: false, errors };
}
