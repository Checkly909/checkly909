import Link from "next/link";
import { Mail, Clock, Globe2, ArrowLeft } from "lucide-react";

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl w-full px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </Link>

      <div className="space-y-2">
        <p className="eyebrow">
          Support
        </p>
        <h1 className="display text-4xl leading-[1.05] text-ink sm:text-5xl">
          Contact Checkly
        </h1>
        <p className="text-sm text-ink-soft leading-relaxed">
          Have a question about an order, delivery timeframe, or product
          details? Reach out and include your Checkly order reference if
          available.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="panel p-5 space-y-2">
          <Mail className="h-5 w-5 text-ink" />
          <h2 className="text-sm font-semibold text-ink">Email Support</h2>
          <p className="text-sm text-ink-soft">support@checkly.app</p>
        </div>
        <div className="panel p-5 space-y-2">
          <Clock className="h-5 w-5 text-ink" />
          <h2 className="text-sm font-semibold text-ink">Response Hours</h2>
          <p className="text-sm text-ink-soft">Mon – Fri, 9:00 AM – 6:00 PM</p>
        </div>
        <div className="panel p-5 space-y-2">
          <Globe2 className="h-5 w-5 text-ink" />
          <h2 className="text-sm font-semibold text-ink">Service Regions</h2>
          <p className="text-sm text-ink-soft">USA, Canada &amp; UK delivery</p>
        </div>
      </div>
    </div>
  );
}
