import { cn } from "@/lib/utils";

/** The end-to-end ordering journey; the number is what customers see. */
export const ORDER_STEPS = [
  { key: "category", label: "Check type" },
  { key: "details", label: "Your details" },
  { key: "preview", label: "Preview" },
  { key: "quantity", label: "Quantity" },
  { key: "cart", label: "Cart" },
  { key: "address", label: "Address" },
  { key: "delivery", label: "Delivery" },
  { key: "pay", label: "Review & pay" },
] as const;

export type OrderStepKey = (typeof ORDER_STEPS)[number]["key"];

/**
 * A slim progress rail shared by the product, cart and checkout pages.
 * `current` lists every step that happens on the page showing the rail; steps
 * before the first of them are done, the rest are still ahead.
 * Phones get a one-line summary with a segmented bar instead of the full rail.
 */
export function OrderSteps({ current }: { current: OrderStepKey[] }) {
  const indexes = ORDER_STEPS.map((step, index) =>
    current.includes(step.key) ? index : -1
  ).filter((index) => index >= 0);
  const first = indexes.length > 0 ? indexes[0] : 0;
  const last = indexes.length > 0 ? indexes[indexes.length - 1] : first;

  return (
    <div>
      <p className="tabular text-sm text-ink-soft sm:hidden" data-testid="order-steps-compact">
        <span className="font-semibold text-ink">
          Step {first + 1} of {ORDER_STEPS.length}
        </span>
        {" · "}
        {ORDER_STEPS[first].label}
      </p>
      <div aria-hidden="true" className="mt-2 flex gap-1.5 sm:hidden">
        {ORDER_STEPS.map((step, index) => (
          <span
            key={step.key}
            className={cn(
              "h-1.5 flex-1 rounded-full",
              index < first ? "bg-mint-line" : index <= last ? "bg-ink" : "bg-line"
            )}
          />
        ))}
      </div>

      <ol
        aria-label="Ordering steps"
        className="no-scrollbar hidden items-center gap-1 sm:flex"
      >
        {ORDER_STEPS.map((step, index) => {
          const isActive = indexes.includes(index);
          const isDone = index < first;
          return (
            <li
              key={step.key}
              aria-current={isActive ? "step" : undefined}
              className="flex shrink-0 items-center gap-1.5 text-[13px]"
            >
              <span
                className={cn(
                  "tabular grid h-7 w-7 shrink-0 place-items-center rounded-full border transition-colors",
                  isActive && "border-ink bg-ink font-semibold text-white",
                  !isActive && isDone && "border-mint-line bg-mint font-semibold text-mint-ink",
                  !isActive && !isDone && "border-line bg-white text-ink-faint"
                )}
              >
                {isDone && !isActive ? (
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
                    <path
                      d="m3.5 8.2 3 3 6-6.4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  index + 1
                )}
              </span>
              <span
                className={cn(
                  "whitespace-nowrap transition-colors",
                  isActive ? "font-semibold text-ink" : isDone ? "text-ink-soft" : "text-ink-faint"
                )}
              >
                {step.label}
              </span>
              {index < ORDER_STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className={cn("mx-1.5 h-px w-6", index < first ? "bg-mint-line" : "bg-line")}
                />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
