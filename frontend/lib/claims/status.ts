import {
  CircleCheck,
  CircleX,
  FileSearch,
  Inbox,
  MessageCircleQuestion,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import type { BadgeTone } from "@/components/ui/badge";
import type { Claim, ClaimStatus } from "./types";

/** Who is looking: customers get plain wording, officers get operational wording. */
export type Audience = "customer" | "officer";

interface StatusMeta {
  tone: BadgeTone;
  icon: LucideIcon;
  /** Short label for badges and tables. */
  label: Record<Audience, string>;
  /** One sentence for the customer: where the claim is and what happens next. */
  customerMessage: string;
}

/**
 * The single source of truth for how a status looks and reads. Status is always shown as
 * icon + text + colour (never colour alone), so it works for colour-blind users and in both themes.
 */
export const STATUS_META: Record<ClaimStatus, StatusMeta> = {
  SUBMITTED: {
    tone: "info",
    icon: Inbox,
    label: { customer: "Received", officer: "Submitted" },
    customerMessage:
      "We've received your claim. A claims officer will start reviewing it within 1 working day.",
  },
  IN_REVIEW: {
    tone: "strong",
    icon: FileSearch,
    label: { customer: "Being reviewed", officer: "In review" },
    customerMessage:
      "We're reviewing your claim. We'll let you know if we need anything else from you.",
  },
  INFO_REQUESTED: {
    tone: "warning",
    icon: MessageCircleQuestion,
    label: { customer: "We need your answer", officer: "Info requested" },
    customerMessage:
      "We need a little more information from you. Please answer the question below so we can continue.",
  },
  APPROVED: {
    tone: "success",
    icon: CircleCheck,
    label: { customer: "Approved", officer: "Approved" },
    customerMessage: "Good news: your claim has been approved. You can see the details below.",
  },
  REJECTED: {
    tone: "danger",
    icon: CircleX,
    label: { customer: "Not approved", officer: "Rejected" },
    customerMessage: "Your claim wasn't approved. The reason is shown below.",
  },
  WITHDRAWN: {
    tone: "neutral",
    icon: Undo2,
    label: { customer: "Withdrawn", officer: "Withdrawn" },
    customerMessage:
      "You withdrew this claim, so it won't be reviewed. You can report a new incident at any time.",
  },
};

/** The status label for this audience, e.g. "Being reviewed" (customer) or "In review" (officer). */
export function statusLabel(status: ClaimStatus, audience: Audience): string {
  return STATUS_META[status].label[audience];
}

/**
 * One line for an officer about where the claim stands and who has it,
 * e.g. "Under review, assigned to you".
 */
export function officerStatusLine(
  claim: Pick<Claim, "status" | "assignedOfficerId">,
  myId: string | undefined,
): string {
  const mine = Boolean(myId) && claim.assignedOfficerId === myId;
  switch (claim.status) {
    case "SUBMITTED":
      return "New: no officer has picked it up yet";
    case "IN_REVIEW":
      return mine ? "Under review, assigned to you" : "Under review by another officer";
    case "INFO_REQUESTED":
      return mine
        ? "Waiting for the customer's answer to your question"
        : "Waiting for the customer";
    case "APPROVED":
      return "Closed: approved";
    case "REJECTED":
      return "Closed: rejected";
    case "WITHDRAWN":
      return "Closed: the customer withdrew it";
  }
}
