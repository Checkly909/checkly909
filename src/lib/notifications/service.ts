import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isEmailConfigured } from "@/lib/config/env";
import type { NotificationType } from "@/types/checkly";

export interface DispatchNotificationInput {
  userId: string;
  orderId?: string | null;
  type: NotificationType;
  title: string;
  message: string;
  recipientEmail?: string;
}

export interface NotificationDispatchResult {
  inAppSaved: boolean;
  emailSent: boolean;
  emailSkippedReason?: string;
}

/**
 * Persists an in-app notification in Supabase and optionally sends a transactional
 * email when Resend credentials (RESEND_API_KEY, EMAIL_FROM) are configured.
 * Never claims an email was sent if no email provider is connected.
 */
export async function dispatchNotification(
  input: DispatchNotificationInput
): Promise<NotificationDispatchResult> {
  let inAppSaved = false;
  const admin = createSupabaseAdminClient();

  if (admin) {
    const { error } = await admin.from("notifications").insert({
      user_id: input.userId,
      order_id: input.orderId ?? null,
      type: input.type,
      title: input.title,
      message: input.message,
      is_read: false,
    });
    inAppSaved = !error;
  }

  if (!input.recipientEmail) {
    return {
      inAppSaved,
      emailSent: false,
      emailSkippedReason: "No recipient email supplied.",
    };
  }

  if (!isEmailConfigured()) {
    return {
      inAppSaved,
      emailSent: false,
      emailSkippedReason:
        "Email provider not configured (set RESEND_API_KEY and EMAIL_FROM).",
    };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [input.recipientEmail],
        subject: `Checkly — ${input.title}`,
        html: `
          <div style="font-family: Inter, -apple-system, BlinkMacSystemFont, sans-serif; color: #171717; max-width: 560px; margin: 0 auto; padding: 24px;">
            <p style="font-size: 13px; letter-spacing: 0.08em; text-transform: uppercase; color: #737373; margin-bottom: 12px;">Checkly</p>
            <h2 style="font-size: 20px; font-weight: 600; margin: 0 0 12px 0;">${escapeHtml(input.title)}</h2>
            <p style="font-size: 15px; line-height: 1.6; color: #404040;">${escapeHtml(input.message)}</p>
            <hr style="border: none; border-top: 1px solid #EEEEEE; margin: 24px 0;" />
            <p style="font-size: 12px; color: #737373;">You can view full order details and updates anytime in your Checkly dashboard.</p>
          </div>
        `,
      }),
    });

    if (!res.ok) {
      return {
        inAppSaved,
        emailSent: false,
        emailSkippedReason: `Email provider responded with status ${res.status}.`,
      };
    }

    return { inAppSaved, emailSent: true };
  } catch (err) {
    return {
      inAppSaved,
      emailSent: false,
      emailSkippedReason:
        err instanceof Error ? err.message : "Email dispatch failed.",
    };
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
