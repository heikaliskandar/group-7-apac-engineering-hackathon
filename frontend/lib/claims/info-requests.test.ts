import { describe, expect, it } from "vitest";
import { infoRequests, openInfoRequest } from "./info-requests";
import type { ClaimStatus, HistoryEntry } from "./types";

const officer = { id: "2", role: "OFFICER" as const, name: "Officer Lee" };
const entry = (
  id: string,
  toStatus: ClaimStatus,
  createdAt: string,
  reason?: string,
): HistoryEntry => ({
  id,
  claimId: "3",
  fromStatus: null,
  toStatus,
  actor: officer,
  reason,
  createdAt,
});

describe("infoRequests", () => {
  const history = [
    entry("1", "INFO_REQUESTED", "2026-12-10T00:00:00Z", "Photo of the crack?"),
    entry("2", "IN_REVIEW", "2026-12-11T00:00:00Z"),
    entry("3", "INFO_REQUESTED", "2026-12-12T00:00:00Z", "Repair receipt?"),
  ];
  const replies = [
    {
      id: "r1",
      claimId: "3",
      authorId: "1",
      message: "Sent it.",
      createdAt: "2026-12-11T00:00:00Z",
    },
  ];

  it("pairs each question with the first answer after it", () => {
    const requests = infoRequests({ history, replies });
    expect(requests.map((r) => [r.question, r.answer?.message])).toEqual([
      ["Photo of the crack?", "Sent it."],
      ["Repair receipt?", undefined],
    ]);
  });

  it("finds the open question only while the claim is waiting for info", () => {
    expect(openInfoRequest({ history, replies, status: "INFO_REQUESTED" })?.question).toBe(
      "Repair receipt?",
    );
    expect(openInfoRequest({ history, replies, status: "IN_REVIEW" })).toBeUndefined();
  });
});
