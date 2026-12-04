import type { ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Label + control + feedback for one form question. The control itself is passed
 * as a child so the same wrapper serves text inputs, selects and textareas.
 * Pass `aria-invalid` on the control to switch the border to the error state.
 */
export function FormField({
  id,
  label,
  hint,
  error,
  required,
  optional,
  children,
  className,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  optional?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)} data-invalid={error ? "true" : undefined}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-ink">
          {label}
          {required && (
            <span className="ml-0.5 text-ink-faint" aria-hidden="true">
              {" "}
              *
            </span>
          )}
        </label>
        {!error && (
          <span className="text-[11px] font-medium uppercase tracking-wider text-ink-faint">
            {required ? "Required" : optional ? "Optional" : null}
          </span>
        )}
      </div>
      {children}
      {error ? (
        <p role="alert" className="flex items-start gap-1.5 text-xs font-medium text-red-600">
          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p className="text-xs leading-relaxed text-ink-soft">{hint}</p>
      ) : null}
    </div>
  );
}

/** Class list for a text input / select / textarea that reports its error via aria-invalid. */
export function fieldClass(className?: string) {
  return cn("field", className);
}

/** A labelled group of fields (one section of a longer form). */
export function Fieldset({
  title,
  description,
  step,
  children,
}: {
  title: string;
  description?: string;
  step?: string;
  children: ReactNode;
}) {
  return (
    <fieldset className="sheet p-5 sm:p-6">
      <legend className="sr-only">{title}</legend>
      <div aria-hidden="true" className="mb-5 flex items-center gap-3 border-b border-line pb-4">
        {step && (
          <span
            aria-hidden="true"
            className="tabular inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-ink px-2 text-xs font-semibold text-white"
          >
            {step}
          </span>
        )}
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink">{title}</p>
          {description && <p className="mt-0.5 text-xs text-ink-soft">{description}</p>}
        </div>
      </div>
      <div className="space-y-5">{children}</div>
    </fieldset>
  );
}
