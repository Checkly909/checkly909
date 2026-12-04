import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Eyebrow label + serif headline + short lede, the shared intro for every section. */
export function SectionHeading({
  eyebrow,
  title,
  lede,
  align = "left",
  className,
  titleClassName,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  lede?: ReactNode;
  align?: "left" | "center";
  className?: string;
  titleClassName?: string;
}) {
  const centered = align === "center";
  return (
    <div
      className={cn(
        "max-w-2xl space-y-4",
        centered && "mx-auto text-center [&_.eyebrow]:justify-center [&_.eyebrow::before]:hidden",
        className
      )}
    >
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2 className={cn("display text-balance text-[2.5rem] leading-[1.02] text-ink sm:text-5xl", titleClassName)}>
        {title}
      </h2>
      {lede && (
        <p className="text-pretty text-base leading-relaxed text-ink-soft sm:text-lg">
          {lede}
        </p>
      )}
    </div>
  );
}

/** Title block for dashboard, account and admin pages. */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between",
        className
      )}
    >
      <div className="min-w-0 space-y-1.5">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="display text-balance text-4xl leading-[1.05] text-ink">{title}</h1>
        {description && (
          <p className="max-w-xl text-sm leading-relaxed text-ink-soft">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

/** Small label above a group of content inside a page. */
export function Subheading({
  title,
  action,
  className,
}: {
  title: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-3", className)}>
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      {action}
    </div>
  );
}
