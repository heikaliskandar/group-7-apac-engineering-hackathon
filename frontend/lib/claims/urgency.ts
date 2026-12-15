import { PRIORITY_META } from "./priority";
import type { Claim } from "./types";
import { isClosed } from "./workflow";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Open claims with no change for longer than this are flagged as stuck. */
export const STUCK_AFTER_DAYS = 3;

export function daysWaiting(claim: Pick<Claim, "updatedAt">, now: Date): number {
  return Math.floor((now.getTime() - new Date(claim.updatedAt).getTime()) / DAY_MS);
}

/** Open, and nothing has happened for over STUCK_AFTER_DAYS days. */
export function isStuck(claim: Pick<Claim, "status" | "updatedAt">, now: Date): boolean {
  return !isClosed(claim.status) && daysWaiting(claim, now) > STUCK_AFTER_DAYS;
}

/**
 * Sort order for the officer queue: open before closed, high priority first,
 * then the oldest claim first, so nothing urgent or long-waiting sinks to the bottom.
 */
export function compareByUrgency(a: Claim, b: Claim): number {
  const byOpen = Number(isClosed(a.status)) - Number(isClosed(b.status));
  if (byOpen !== 0) return byOpen;
  const byPriority = PRIORITY_META[b.priority].rank - PRIORITY_META[a.priority].rank;
  if (byPriority !== 0) return byPriority;
  return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
}

/**
 * MOCK of the "AI short summary" bonus feature: the first sentence, trimmed.
 * The backend's `aiSummary` replaces this once it is generated there.
 */
export function summarise(description: string, maxLength = 120): string {
  const firstSentence = description.trim().split(/(?<=[.!?])\s/)[0] ?? "";
  return firstSentence.length > maxLength
    ? `${firstSentence.slice(0, maxLength - 1).trimEnd()}…`
    : firstSentence;
}
