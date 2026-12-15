"use client";

import { CircleCheck, type LucideIcon } from "lucide-react";
import { useId } from "react";
import { cn } from "@/lib/cn";
import { RequiredMark } from "./required-mark";

export interface ChoiceOption<T extends string> {
  value: T;
  label: string;
  description?: string;
  icon?: LucideIcon;
}

/**
 * A question with big, tappable answers (a radio group drawn as cards). Built on native radio
 * inputs, so arrow keys move between answers and screen readers announce "1 of 3".
 */
export function ChoiceCards<T extends string>({
  name,
  legend,
  hint,
  options,
  value,
  onChange,
  error,
  columns = 1,
  legendClassName,
  required = false,
}: {
  name: string;
  legend: string;
  hint?: string;
  options: ReadonlyArray<ChoiceOption<T>>;
  value: T | undefined;
  onChange: (value: T) => void;
  error?: string;
  /** Cards per row from the small breakpoint up. Phones always get one column. */
  columns?: 1 | 2 | 3;
  /** e.g. make the legend the page's main heading size in the wizard. */
  legendClassName?: string;
  /** Shows a red * after the question; screen readers hear "required" on the answers. */
  required?: boolean;
}) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <fieldset
      aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
      aria-invalid={Boolean(error)}
      className="flex min-w-0 flex-col gap-3"
    >
      <legend className={cn("mb-1 font-semibold text-heading", legendClassName)}>
        {legend}
        {required && <RequiredMark />}
      </legend>
      {hint && (
        <p id={hintId} className="-mt-1 text-muted">
          {hint}
        </p>
      )}

      <div
        className={cn(
          "grid gap-3",
          columns === 2 && "sm:grid-cols-2",
          columns === 3 && "sm:grid-cols-3",
        )}
      >
        {options.map((option) => {
          const selected = option.value === value;
          const Icon = option.icon;
          return (
            <label
              key={option.value}
              className={cn(
                "relative flex min-h-14 cursor-pointer items-center gap-3.5 rounded-control border bg-surface px-4 py-3.5 transition-colors",
                "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary",
                selected
                  ? "border-ink shadow-[inset_0_0_0_1px_var(--app-ink)]"
                  : "border-line hover:border-line-strong",
                error && !selected && "border-danger/60",
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={selected}
                required={required}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              {Icon && (
                <span
                  className={cn(
                    "grid size-11 flex-none place-items-center rounded-control",
                    selected ? "bg-ink text-on-ink" : "bg-surface-2 text-heading",
                  )}
                >
                  <Icon className="size-5.5" aria-hidden="true" />
                </span>
              )}
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-semibold text-heading">{option.label}</span>
                {option.description && <span className="text-muted">{option.description}</span>}
              </span>
              <CircleCheck
                className={cn("size-5.5 flex-none", selected ? "text-heading" : "invisible")}
                aria-hidden="true"
              />
            </label>
          );
        })}
      </div>

      <div aria-live="polite">
        {error && (
          <p id={errorId} className="text-danger">
            {error}
          </p>
        )}
      </div>
    </fieldset>
  );
}
