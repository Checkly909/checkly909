"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

const FAQ_ITEMS = [
  {
    q: "Which countries does Checkly deliver to?",
    a: "Checkly currently delivers to addresses across the United States (USA), Canada, and the United Kingdom (UK). Available delivery speeds and costs are shown automatically once you enter your destination address.",
  },
  {
    q: "How does pricing and NGN payment conversion work?",
    a: "All check products and delivery options are priced transparently in USD. At checkout, Checkly converts your USD total to Nigerian Naira (NGN) using the current platform rate and shows both figures clearly before you pay via Flutterwave.",
  },
  {
    q: "Is the live preview a printable check?",
    a: "No. The live preview is an informational representation of the details you entered so you can verify accuracy before ordering. It is not a negotiable financial instrument.",
  },
  {
    q: "Can I order multiple check types in a single checkout?",
    a: "Yes. You can configure Personal Single Checks, Business Checks, Cashier's Checks, and Bill Pay Checks and add multiple items to your shopping cart before checking out together.",
  },
  {
    q: "How do I track my order after paying?",
    a: "Every confirmed order receives a unique Checkly reference number. Sign in to your Customer Dashboard or visit Track Order anytime to view status milestones and shipment tracking details once dispatched.",
  },
];

/** Questions set in the display face, each on its own soft sheet, one open at a time. */
export function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="space-y-3" data-testid="faq">
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={item.q}
            className={cn(
              "panel overflow-hidden transition-shadow duration-300",
              isOpen && "shadow-float"
            )}
          >
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left sm:px-6 sm:py-5"
            >
              <span className="display text-balance text-xl leading-snug text-ink sm:text-2xl">
                {item.q}
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  "grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line text-ink transition-all duration-300",
                  isOpen && "rotate-45 border-ink bg-ink text-white"
                )}
              >
                <Plus className="h-4 w-4" />
              </span>
            </button>
            {isOpen && (
              <p className="max-w-2xl px-5 pb-5 text-[15px] leading-relaxed text-ink-soft sm:px-6 sm:pb-6">
                {item.a}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
