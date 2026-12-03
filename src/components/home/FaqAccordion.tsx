"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";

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

export function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="divide-y divide-[#EEEEEE] border-y border-[#EEEEEE]">
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={item.q}>
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="w-full py-5 flex items-center justify-between gap-4 text-left hover:text-[#171717] transition-colors"
            >
              <span className="text-sm sm:text-base font-medium text-[#171717]">
                {item.q}
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#737373] transition-transform duration-200 ${
                  isOpen ? "rotate-180 text-[#171717]" : ""
                }`}
              />
            </button>
            {isOpen && (
              <p className="pb-5 text-sm text-[#737373] leading-relaxed max-w-2xl">
                {item.a}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
