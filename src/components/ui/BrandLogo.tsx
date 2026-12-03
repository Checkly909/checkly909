import { Check } from "lucide-react";

export function BrandLogo({ size = "md" }: { size?: "sm" | "md" }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`inline-flex items-center justify-center rounded-lg bg-[#171717] text-white ${
          size === "sm" ? "h-7 w-7" : "h-8 w-8"
        }`}
        aria-hidden="true"
      >
        <Check className={size === "sm" ? "h-4 w-4 stroke-[2.4]" : "h-4 w-4 stroke-[2.5]"} />
      </span>
      <span
        className={`font-semibold tracking-tight text-[#171717] ${
          size === "sm" ? "text-base" : "text-lg"
        }`}
      >
        Checkly
      </span>
    </span>
  );
}
