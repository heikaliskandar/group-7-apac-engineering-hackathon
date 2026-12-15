import { CircleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { RequiredMark } from "./required-mark";

interface FormFieldProps {
  /** id of the input inside, so the label is linked to it. */
  htmlFor: string;
  label: string;
  /** Optional control shown at the right of the label, e.g. a "Show" password toggle. */
  labelAction?: ReactNode;
  /** Helper text under the label: what to enter, in plain words. */
  hint?: string;
  /** Shows a red * after the label. Also set aria-required on the input. */
  required?: boolean;
  /** Error text, shown under the input with an icon. */
  error?: string;
  /** Base for the hint and error ids. Pass `fieldDescribedBy(id, ...)` to the input. */
  children: ReactNode;
}

/** ids of the hint and error for a field, for the input's aria-describedby. */
export function fieldDescribedBy(id: string, { hint, error }: { hint?: unknown; error?: unknown }) {
  const ids = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean);
  return ids.length > 0 ? ids.join(" ") : undefined;
}

/**
 * Label, hint, input and error, laid out the same everywhere.
 * The error is in an aria-live region, so screen readers announce it when it appears.
 */
export function FormField({
  htmlFor,
  label,
  labelAction,
  hint,
  required = false,
  error,
  children,
}: FormFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className="font-semibold text-heading">
          {label}
          {required && <RequiredMark />}
        </label>
        {labelAction}
      </div>
      {hint && (
        <p id={`${htmlFor}-hint`} className="-mt-1 text-muted">
          {hint}
        </p>
      )}

      {children}

      <div aria-live="polite">
        {error && (
          <p id={`${htmlFor}-error`} className="flex items-start gap-1.5 text-danger">
            <CircleAlert className="mt-0.5 size-4.5 flex-none" aria-hidden="true" />
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
