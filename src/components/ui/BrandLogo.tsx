import { cn } from "@/lib/utils";

/**
 * Checkly mark: a rounded ink tile carrying a bold tick, with a small mint
 * dot like a stamp in the corner. The wordmark is set in the display face.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={cn("h-9 w-9", className)} role="img" aria-label="Checkly">
      <rect x="1" y="1" width="34" height="34" rx="11" fill="var(--color-ink)" />
      <path
        d="M10.5 18.6l5.2 5.2 9.8-11.6"
        fill="none"
        stroke="#fff"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="29.5" cy="6.5" r="3.2" fill="var(--color-mint)" stroke="var(--color-ink)" strokeWidth="1.4" />
    </svg>
  );
}

export function BrandLogo({
  size = "md",
  className,
  inverse = false,
}: {
  size?: "sm" | "md";
  className?: string;
  /** For use on dark surfaces. */
  inverse?: boolean;
}) {
  return (
    <span className={cn("inline-flex select-none items-center gap-2.5", className)}>
      <BrandMark className={size === "sm" ? "h-7 w-7" : "h-9 w-9"} />
      <span
        className={cn(
          "display text-[1.6rem] leading-none tracking-[-0.01em]",
          size === "sm" && "text-[1.35rem]",
          inverse ? "text-white" : "text-ink"
        )}
      >
        Checkly
      </span>
    </span>
  );
}
