"use client";

import { Check, FileSearch, Info, MessageCircleQuestion, X, type LucideIcon } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/alert";
import { Button, type ButtonVariant } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { ChoiceCards } from "@/components/ui/choice-cards";
import { fieldDescribedBy, FormField } from "@/components/ui/form-field";
import { Modal } from "@/components/ui/modal";
import { RequiredNote } from "@/components/ui/required-mark";
import { Textarea } from "@/components/ui/textarea";
import { useClaimAction } from "@/hooks/use-claims";
import { errorMessage } from "@/lib/api";
import { formatReference } from "@/lib/claims/reference";
import { officerStatusLine } from "@/lib/claims/status";
import type { ClaimDetail } from "@/lib/claims/types";
import { availableActions, isClosed } from "@/lib/claims/workflow";

type Decision = "APPROVE" | "REQUEST_INFO" | "REJECT";

const MAX_REASON = 1000;

/** How each decision reads and looks. Reject is the destructive one. */
const DECISIONS: Record<
  Decision,
  {
    label: string;
    description: string;
    icon: LucideIcon;
    reasonLabel: string;
    reasonHint: string;
    confirmTitle: string;
    confirmLabel: string;
    variant: ButtonVariant;
    done: string;
  }
> = {
  APPROVE: {
    label: "Approve",
    description: "The claim is covered. This closes it.",
    icon: Check,
    reasonLabel: "Reason for approving",
    reasonHint: "The customer sees this. Say what is covered and what happens next.",
    confirmTitle: "Approve this claim?",
    confirmLabel: "Yes, approve claim",
    variant: "primary",
    done: "Claim approved. The customer can now see your decision.",
  },
  REQUEST_INFO: {
    label: "Request more info",
    description: "Ask the customer a question. The claim waits for their answer.",
    icon: MessageCircleQuestion,
    reasonLabel: "Your question for the customer",
    reasonHint: "Ask for one thing at a time, in plain words.",
    confirmTitle: "Send this question?",
    confirmLabel: "Yes, send question",
    variant: "primary",
    done: "Question sent. The claim is waiting for the customer's answer.",
  },
  REJECT: {
    label: "Reject",
    description: "The claim isn't covered. This closes it.",
    icon: X,
    reasonLabel: "Reason for rejecting",
    reasonHint: "The customer sees this. Explain clearly and kindly why it isn't covered.",
    confirmTitle: "Reject this claim?",
    confirmLabel: "Yes, reject claim",
    variant: "danger",
    done: "Claim rejected. The customer can now see your reason.",
  },
};

/**
 * The officer's decision area, shown beside the claim. Only actions that are valid right now
 * appear. Every decision needs a reason and a confirmation step, and can't be sent twice.
 */
export function DecisionPanel({
  claim,
  officer,
  officerName,
}: {
  claim: ClaimDetail;
  officer: { id: string; role: "OFFICER" };
  /** Display name for the officer handling the claim, if it isn't this officer. */
  officerName: (id: string | null | undefined) => string;
}) {
  const mutation = useClaimAction(claim.id);
  const actions = availableActions(claim, officer);
  const [decision, setDecision] = useState<Decision | undefined>();
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  const decisions = (Object.keys(DECISIONS) as Decision[]).filter((key) => actions.includes(key));
  const config = decision ? DECISIONS[decision] : undefined;
  const reasonError =
    touched && !reason.trim() ? "Please give a reason. The customer will see it." : undefined;
  const decisionError = touched && !decision ? "Please choose a decision." : undefined;

  function review(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    if (decision && reason.trim()) setConfirming(true);
  }

  function confirm() {
    if (!decision || mutation.isPending) return;
    mutation.mutate(
      { action: decision, reason: reason.trim() },
      {
        onSuccess: () => {
          setDone(DECISIONS[decision].done);
          setConfirming(false);
          setDecision(undefined);
          setReason("");
          setTouched(false);
        },
      },
    );
  }

  function takeOn() {
    if (mutation.isPending) return;
    setDone(null);
    mutation.mutate(
      { action: "TAKE_ON" },
      { onSuccess: () => setDone("You're now handling this claim.") },
    );
  }

  return (
    <Card aria-labelledby="decision-title" className="flex flex-col gap-4">
      <CardTitle id="decision-title">Your decision</CardTitle>
      <p className="-mt-3 text-muted">{officerStatusLine(claim, officer.id)}</p>

      {done && <Alert tone="success">{done}</Alert>}
      {mutation.isError && !confirming && (
        <Alert tone="danger">{errorMessage(mutation.error)}</Alert>
      )}

      {actions.includes("TAKE_ON") && (
        <>
          <p>
            Start the review to take this claim on. You can then approve it, reject it or ask the
            customer a question.
          </p>
          <Button size="lg" onClick={takeOn} disabled={mutation.isPending}>
            <FileSearch className="size-5" aria-hidden="true" />
            {mutation.isPending ? "Starting…" : "Start review"}
          </Button>
        </>
      )}

      {decisions.length > 0 && (
        <form onSubmit={review} noValidate className="flex flex-col gap-5">
          <RequiredNote />
          <ChoiceCards
            name="decision"
            legend="What do you decide?"
            options={decisions.map((key) => ({
              value: key,
              label: DECISIONS[key].label,
              description: DECISIONS[key].description,
              icon: DECISIONS[key].icon,
            }))}
            value={decision}
            onChange={setDecision}
            error={decisionError}
            required
          />

          {config && (
            <FormField
              htmlFor="decision-reason"
              label={config.reasonLabel}
              required
              hint={config.reasonHint}
              error={reasonError}
            >
              <Textarea
                id="decision-reason"
                aria-required="true"
                rows={4}
                maxLength={MAX_REASON}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                onBlur={() => setTouched(true)}
                aria-invalid={Boolean(reasonError)}
                aria-describedby={fieldDescribedBy("decision-reason", {
                  hint: true,
                  error: reasonError,
                })}
              />
            </FormField>
          )}

          <Button type="submit" size="lg" variant={config?.variant ?? "primary"}>
            Review decision
          </Button>
        </form>
      )}

      {actions.length === 0 && !isClosed(claim.status) && (
        <p className="flex gap-2.5 rounded-control bg-surface-2 px-4 py-3">
          <Info className="mt-1 size-4.5 flex-none text-heading" aria-hidden="true" />
          {claim.status === "INFO_REQUESTED"
            ? "You can decide once the customer answers the question."
            : `${officerName(claim.assignedOfficerId) || "Another officer"} is handling this claim. Only they can decide.`}
        </p>
      )}
      {isClosed(claim.status) && !done && (
        <p className="text-muted">
          {claim.status === "WITHDRAWN"
            ? "The customer withdrew this claim, so no decision is needed."
            : "This claim is closed. Decisions are final."}
        </p>
      )}

      <Modal
        open={confirming && Boolean(config)}
        title={config?.confirmTitle ?? ""}
        onClose={() => !mutation.isPending && setConfirming(false)}
      >
        {config && (
          <div className="flex flex-col gap-4">
            <p>
              {decision === "REQUEST_INFO"
                ? `${formatReference(claim.id)} will wait for the customer's answer.`
                : `${formatReference(claim.id)} will be closed. This can't be undone.`}
            </p>
            <div className="rounded-control bg-surface-2 px-4 py-3">
              <p className="font-semibold text-heading">The customer will see:</p>
              <p className="wrap-anywhere whitespace-pre-wrap">{reason.trim()}</p>
            </div>
            {mutation.isError && <Alert tone="danger">{errorMessage(mutation.error)}</Alert>}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="ghost"
                onClick={() => setConfirming(false)}
                disabled={mutation.isPending}
              >
                Go back
              </Button>
              <Button variant={config.variant} onClick={confirm} disabled={mutation.isPending}>
                {mutation.isPending ? "Saving…" : config.confirmLabel}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </Card>
  );
}
