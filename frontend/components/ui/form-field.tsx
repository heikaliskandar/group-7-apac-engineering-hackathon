import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface FormFieldProps {
  /** id of the input inside, so the label is linked to it. */
  htmlFor: string;
  label: string;
  /** Optional control shown at the right of the label, e.g. a "Show" password toggle. */
  labelAction?: ReactNode;
  /** Error text. Shown in red; takes priority over the hint. */
  error?: string;
  hint?: string;
  /** id for the error/hint text, to pass to the input's aria-describedby. */
  messageId?: string;
  children: ReactNode;
}

/** Label + input + error or hint, laid out the same everywhere. */
export function FormField({
  htmlFor,
  label,
  labelAction,
  error,
  hint,
  messageId,
  children,
}: FormFieldProps) {
  const message = error ?? hint;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between">
        <label htmlFor={htmlFor} className="text-[13px] font-semibold text-heading">
          {label}
        </label>
        {labelAction}
      </div>

      {children}

      {message && (
        <span id={messageId} className={cn("text-xs", error ? "text-danger" : "text-muted")}>
          {message}
        </span>
      )}
    </div>
  );
}
