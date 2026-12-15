import { beforeEach, describe, expect, it } from "vitest";
import { clearDraft, loadDraft, saveDraft } from "./draft";
import {
  isFutureIncident,
  newClaimSchema,
  toCreateClaimInput,
  type NewClaimValues,
} from "./new-claim-schema";

const VALID: NewClaimValues = {
  incidentType: "Car park collision",
  incidentDate: "2026-12-01",
  incidentTime: "09:30",
  location: "Mid Valley",
  anyoneInjured: false,
  carDrivable: true,
  damageSeverity: "MINOR",
  description: "Someone reversed into my rear bumper while I was parked.",
  documents: [{ url: "/uploads/a.jpg", name: "a.jpg", size: 10, type: "image/jpeg" }],
};

describe("newClaimSchema", () => {
  it("accepts a complete claim and turns it into the POST /claims body", () => {
    expect(newClaimSchema.safeParse(VALID).success).toBe(true);
    expect(toCreateClaimInput(VALID)).toMatchObject({
      incidentType: "Car park collision",
      incidentDate: new Date("2026-12-01T09:30").toISOString(),
      anyoneInjured: false,
      photoUrls: ["/uploads/a.jpg"],
    });
  });

  it("gives actionable messages for missing answers", () => {
    const result = newClaimSchema.safeParse({
      ...VALID,
      incidentDate: "",
      anyoneInjured: undefined,
      damageSeverity: undefined,
    });
    const messages = result.success ? [] : result.error.issues.map((issue) => issue.message);
    expect(messages).toEqual(
      expect.arrayContaining([
        "Please add the date of the incident.",
        "Please tell us if anyone was hurt.",
        "Please choose how bad the damage looks.",
      ]),
    );
  });

  it("spots a date and time in the future", () => {
    const now = new Date("2026-12-15T10:00:00");
    expect(isFutureIncident("2026-12-15", "11:00", now)).toBe(true);
    expect(isFutureIncident("2026-12-15", "", now)).toBe(false);
  });
});

describe("claim drafts", () => {
  beforeEach(() => localStorage.clear());

  it("saves and restores answers per user, and clears them after sending", () => {
    saveDraft("sam", { screen: 2, values: { incidentType: "Road accident", anyoneInjured: true } });
    expect(loadDraft("sam")).toEqual({
      screen: 2,
      values: { incidentType: "Road accident", anyoneInjured: true },
    });
    expect(loadDraft("alex")).toBeNull();
    clearDraft("sam");
    expect(loadDraft("sam")).toBeNull();
  });

  it("ignores a damaged draft", () => {
    localStorage.setItem("claims-express.claim-draft.sam", "{not json");
    expect(loadDraft("sam")).toBeNull();
  });
});
