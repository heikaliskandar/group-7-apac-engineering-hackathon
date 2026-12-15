import type { Role, StatusChange } from "./types";

type Listener = (change: StatusChange) => void;

/**
 * Where status changes come from. The bell only talks to this interface, so the
 * mock below can be replaced by a backend source (poll the API and compare
 * statuses) without touching any UI.
 */
export interface NotificationSource {
  /** Calls the listener for every new status change. Returns an unsubscribe function. */
  subscribe(listener: Listener): () => void;
  /** Only the mock has this. The bell shows a "Simulate update" button when it exists. */
  simulateNext?(role: Role): void;
}

/** Scripted demo story per role, using claim ids from the seed data. */
const DEMO_SCRIPT: Record<Role, Omit<StatusChange, "at">[]> = {
  CUSTOMER: [
    { claimId: "CLM-1001", from: "SUBMITTED", to: "IN_REVIEW" },
    {
      claimId: "CLM-1001",
      from: "IN_REVIEW",
      to: "INFO_REQUESTED",
      reason: "Please upload a photo of the police report.",
    },
    {
      claimId: "CLM-1001",
      from: "IN_REVIEW",
      to: "APPROVED",
      reason: "Repair approved at an authorised workshop.",
    },
  ],
  OFFICER: [
    { claimId: "CLM-1011", from: null, to: "SUBMITTED" },
    {
      claimId: "CLM-1001",
      from: "INFO_REQUESTED",
      to: "IN_REVIEW",
      reason: "Sam: police report photo attached.",
    },
  ],
};

/** In-memory source for the demo: changes happen only when simulateNext is called. */
export function createMockSource(): NotificationSource {
  const listeners = new Set<Listener>();
  const nextStep: Record<Role, number> = { CUSTOMER: 0, OFFICER: 0 };

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    simulateNext(role) {
      const script = DEMO_SCRIPT[role];
      // Loop the story so the demo can be repeated.
      const step = script[nextStep[role] % script.length];
      nextStep[role] += 1;
      const change: StatusChange = { ...step, at: new Date().toISOString() };
      listeners.forEach((listener) => listener(change));
    },
  };
}

/** The source the app uses. TODO(api): swap for a backend source when the officer API exists. */
export const notificationSource: NotificationSource = createMockSource();
