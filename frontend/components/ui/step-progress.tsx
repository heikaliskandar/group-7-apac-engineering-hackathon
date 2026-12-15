import { cn } from "@/lib/cn";

/**
 * "Step 2 of 5: When and where?" with a segmented bar, so people always know how far they are.
 * The text is the accessible version; the bar is decorative.
 */
export function StepProgress({ steps, current }: { steps: readonly string[]; current: number }) {
  return (
    <div className="flex flex-col gap-2.5">
      <p className="text-muted" aria-live="polite">
        <span className="font-semibold text-heading">
          Step {current + 1} of {steps.length}:
        </span>{" "}
        {steps[current]}
      </p>
      <ol className="flex gap-1.5" aria-hidden="true">
        {steps.map((step, index) => (
          <li
            key={step}
            className={cn("h-1.5 flex-1 rounded-full", index <= current ? "bg-ink" : "bg-line")}
          />
        ))}
      </ol>
    </div>
  );
}
