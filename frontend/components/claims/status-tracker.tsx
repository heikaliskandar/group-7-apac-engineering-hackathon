import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import type { ClaimDetail, ClaimStatus } from "@/lib/claims/types";
import { formatDateTime } from "@/lib/format";

type StepState = "done" | "current" | "upcoming";

interface Step {
  label: string;
  state: StepState;
  at?: string;
}

/** When the claim last reached a status, from its history. */
function lastReached(claim: ClaimDetail, status: ClaimStatus): string | undefined {
  return claim.history.findLast((entry) => entry.toStatus === status)?.createdAt;
}

const FINAL_LABEL: Partial<Record<ClaimStatus, string>> = {
  APPROVED: "Approved",
  REJECTED: "Not approved",
  WITHDRAWN: "Withdrawn",
};

/**
 * The tracker steps, in the customer's words. "We need your answer" only appears if it happened,
 * and a claim withdrawn before review goes straight from "Received" to "Withdrawn".
 */
export function trackerSteps(claim: ClaimDetail): Step[] {
  const { status } = claim;
  const decided = status in FINAL_LABEL;
  const reviewStarted = claim.history.find((entry) => entry.toStatus === "IN_REVIEW")?.createdAt;
  const infoAskedAt = lastReached(claim, "INFO_REQUESTED");

  const steps: Step[] = [{ label: "Received", state: "done", at: claim.createdAt }];
  if (status !== "WITHDRAWN" || reviewStarted) {
    steps.push({
      label: "Being reviewed",
      state: status === "IN_REVIEW" ? "current" : reviewStarted ? "done" : "upcoming",
      at: reviewStarted,
    });
  }

  if (infoAskedAt) {
    steps.push({
      label: "We need your answer",
      state: status === "INFO_REQUESTED" ? "current" : "done",
      at: infoAskedAt,
    });
  }

  steps.push({
    label: FINAL_LABEL[status] ?? "Decision",
    state: decided ? "done" : "upcoming",
    at: decided ? claim.updatedAt : undefined,
  });
  return steps;
}

/** Parcel-tracker style progress: where the claim is and what comes next. */
export function StatusTracker({ claim }: { claim: ClaimDetail }) {
  const steps = trackerSteps(claim);

  return (
    <ol className="flex flex-col gap-4 sm:flex-row sm:gap-0" aria-label="Claim progress">
      {steps.map((step, index) => (
        <li
          key={step.label}
          aria-current={step.state === "current" ? "step" : undefined}
          className="relative flex gap-3 sm:flex-1 sm:flex-col sm:gap-2"
        >
          {index < steps.length - 1 && (
            <span
              aria-hidden="true"
              className={cn(
                "absolute top-4 left-8 hidden h-0.5 w-[calc(100%-32px)] sm:block",
                step.state === "done" ? "bg-ink" : "bg-line",
              )}
            />
          )}
          <span
            className={cn(
              "relative z-1 grid size-8 flex-none place-items-center rounded-full border-2 text-sm font-semibold",
              step.state === "done" && "border-ink bg-ink text-on-ink",
              step.state === "current" && "border-primary bg-primary-soft text-primary-strong",
              step.state === "upcoming" && "border-line bg-surface text-muted",
            )}
          >
            {step.state === "done" ? <Check className="size-4.5" aria-hidden="true" /> : index + 1}
          </span>
          <span className="flex flex-col pr-2">
            <strong className={cn(step.state === "upcoming" ? "text-muted" : "text-heading")}>
              {step.label}
              <span className="sr-only">
                {step.state === "done"
                  ? " (done)"
                  : step.state === "current"
                    ? " (current step)"
                    : " (next)"}
              </span>
            </strong>
            <span className="text-muted">{step.at ? formatDateTime(step.at) : "Not yet"}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
