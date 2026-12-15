import type { ClaimDetail, HistoryEntry } from "./types";

export interface InfoRequest {
  id: string;
  question: string;
  askedBy: HistoryEntry["actor"];
  askedAt: string;
  answer?: { message: string; createdAt: string };
}

/**
 * The officer's questions and the customer's answers, oldest first.
 * The backend keeps them apart: a question is the reason on a move to INFO_REQUESTED,
 * and an answer is a reply. Each question is paired with the first reply after it.
 */
export function infoRequests(claim: Pick<ClaimDetail, "history" | "replies">): InfoRequest[] {
  const asked = claim.history.filter((entry) => entry.toStatus === "INFO_REQUESTED");
  const replies = [...claim.replies].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return asked.map((entry, index) => {
    const nextAskedAt = asked[index + 1]?.createdAt;
    const reply = replies.find(
      (candidate) =>
        candidate.createdAt >= entry.createdAt &&
        (!nextAskedAt || candidate.createdAt < nextAskedAt),
    );
    return {
      id: entry.id,
      question: entry.reason ?? "Please send us more information about your claim.",
      askedBy: entry.actor,
      askedAt: entry.createdAt,
      answer: reply && { message: reply.message, createdAt: reply.createdAt },
    };
  });
}

/** The question the customer still has to answer, if any. */
export function openInfoRequest(
  claim: Pick<ClaimDetail, "history" | "replies" | "status">,
): InfoRequest | undefined {
  if (claim.status !== "INFO_REQUESTED") return undefined;
  return infoRequests(claim).findLast((request) => !request.answer);
}
