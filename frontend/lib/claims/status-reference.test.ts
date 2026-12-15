import { describe, expect, it } from "vitest";
import { formatReference, matchesReference } from "./reference";
import { officerStatusLine, STATUS_META, statusLabel } from "./status";
import { claimStatusSchema } from "./types";

describe("status wording", () => {
  it("has a label, icon and tone for every status", () => {
    for (const status of claimStatusSchema.options) {
      expect(STATUS_META[status].icon).toBeTruthy();
      expect(STATUS_META[status].tone).toBeTruthy();
      expect(statusLabel(status, "customer")).not.toBe("");
    }
  });

  it("uses plain wording for customers and operational wording for officers", () => {
    expect(statusLabel("IN_REVIEW", "customer")).toBe("Being reviewed");
    expect(statusLabel("IN_REVIEW", "officer")).toBe("In review");
    expect(officerStatusLine({ status: "IN_REVIEW", assignedOfficerId: "2" }, "2")).toBe(
      "Under review, assigned to you",
    );
    expect(officerStatusLine({ status: "IN_REVIEW", assignedOfficerId: "3" }, "2")).toMatch(
      /another officer/,
    );
  });
});

describe("claim references", () => {
  it("formats ids as CLM-0000", () => {
    expect(formatReference("3")).toBe("CLM-0003");
    expect(formatReference("12345")).toBe("CLM-12345");
  });

  it("matches the ways people type a claim number", () => {
    for (const search of ["CLM-0003", "clm3", "0003", "3", " clm-3 "]) {
      expect(matchesReference("3", search)).toBe(true);
    }
    expect(matchesReference("3", "13")).toBe(false);
    expect(matchesReference("3", "windscreen")).toBe(false);
  });
});
