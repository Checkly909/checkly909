import Link from "next/link";
import { Mail, Clock, Globe2, ArrowLeft } from "lucide-react";

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl w-full px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-[#737373] hover:text-[#171717]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </Link>

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#737373]">
          Support
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#171717]">
          Contact Checkly
        </h1>
        <p className="text-sm text-[#737373] leading-relaxed">
          Have a question about an order, delivery timeframe, or product
          details? Reach out and include your Checkly order reference if
          available.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-[#EEEEEE] p-5 space-y-2">
          <Mail className="h-5 w-5 text-[#171717]" />
          <h2 className="text-sm font-semibold text-[#171717]">Email Support</h2>
          <p className="text-sm text-[#737373]">support@checkly.app</p>
        </div>
        <div className="rounded-2xl border border-[#EEEEEE] p-5 space-y-2">
          <Clock className="h-5 w-5 text-[#171717]" />
          <h2 className="text-sm font-semibold text-[#171717]">Response Hours</h2>
          <p className="text-sm text-[#737373]">Mon – Fri, 9:00 AM – 6:00 PM</p>
        </div>
        <div className="rounded-2xl border border-[#EEEEEE] p-5 space-y-2">
          <Globe2 className="h-5 w-5 text-[#171717]" />
          <h2 className="text-sm font-semibold text-[#171717]">Service Regions</h2>
          <p className="text-sm text-[#737373]">USA, Canada &amp; UK delivery</p>
        </div>
      </div>
    </div>
  );
}
