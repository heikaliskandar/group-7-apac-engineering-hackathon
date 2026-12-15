import { priorityFor } from "@/lib/claims/priority";
import type { ClaimDetail, ClaimStatus, DamageSeverity, HistoryEntry } from "@/lib/claims/types";
import type { Profile } from "@/lib/users/types";

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;

/** A status change: [new status, how long ago in ms, who did it (user id), reason]. */
type SeedStep = [ClaimStatus, number, string, string?];

interface SeedClaim {
  id: string;
  customerId: string;
  incidentType: string;
  incidentAgo: number;
  location: string;
  description: string;
  anyoneInjured: boolean;
  carDrivable: boolean;
  damageSeverity: DamageSeverity;
  aiSummary?: string;
  officerId?: string;
  photoUrls?: string[];
  steps: SeedStep[];
}

/**
 * The same six claims as database/02-seed.sql: one in every status, plus claim 2,
 * which is "stuck" (high priority, waiting 4 days with no officer).
 */
const SEED: SeedClaim[] = [
  {
    id: "1",
    customerId: "1",
    incidentType: "Car park collision",
    incidentAgo: DAY_MS,
    location: "Level 2 car park, Mid Valley Megamall",
    description:
      "Another car reversed into my rear bumper while I was parked. The driver left a note with his phone number.",
    anyoneInjured: false,
    carDrivable: true,
    damageSeverity: "MINOR",
    photoUrls: ["/uploads/sample-bumper.jpg"],
    steps: [["SUBMITTED", 30 * MINUTE_MS, "1"]],
  },
  {
    id: "2",
    customerId: "4",
    incidentType: "Road accident",
    incidentAgo: 4 * DAY_MS,
    location: "Federal Highway near Subang",
    description:
      "I was rear-ended in heavy traffic. My car cannot be driven and was towed to a workshop.",
    anyoneInjured: false,
    carDrivable: false,
    damageSeverity: "MAJOR",
    steps: [["SUBMITTED", 4 * DAY_MS, "4"]],
  },
  {
    id: "3",
    customerId: "1",
    incidentType: "Windscreen damage",
    incidentAgo: 5 * DAY_MS,
    location: "North-South Expressway, km 312",
    description: "A stone hit the windscreen and made a long crack across the driver side.",
    anyoneInjured: false,
    carDrivable: true,
    damageSeverity: "MODERATE",
    aiSummary: "Cracked windscreen from road debris. No injuries.",
    officerId: "2",
    photoUrls: ["/uploads/sample-windscreen.jpg"],
    steps: [
      ["SUBMITTED", 5 * DAY_MS, "1"],
      ["IN_REVIEW", 4 * DAY_MS, "2"],
      [
        "INFO_REQUESTED",
        3 * DAY_MS,
        "2",
        "Please upload a close-up photo of the crack and your windscreen receipt if already repaired.",
      ],
    ],
  },
  {
    id: "4",
    customerId: "1",
    incidentType: "Flood damage",
    incidentAgo: 20 * DAY_MS,
    location: "Taman Sri Muda, Shah Alam",
    description: "Flash flood reached the doors. Engine will not start.",
    anyoneInjured: false,
    carDrivable: false,
    damageSeverity: "MAJOR",
    aiSummary: "Flood water entered the car; engine does not start.",
    officerId: "2",
    steps: [
      ["SUBMITTED", 20 * DAY_MS, "1"],
      ["IN_REVIEW", 19 * DAY_MS, "2"],
      ["APPROVED", 15 * DAY_MS, "2", "Flood damage is covered under your comprehensive policy."],
    ],
  },
  {
    id: "5",
    customerId: "4",
    incidentType: "Scratch",
    incidentAgo: 10 * DAY_MS,
    location: "Home driveway",
    description: "Found a long scratch on the passenger door. Not sure when it happened.",
    anyoneInjured: false,
    carDrivable: true,
    damageSeverity: "MINOR",
    aiSummary: "Scratch of unknown cause and date.",
    officerId: "3",
    steps: [
      ["SUBMITTED", 10 * DAY_MS, "4"],
      ["IN_REVIEW", 9 * DAY_MS, "3"],
      ["REJECTED", 8 * DAY_MS, "3", "Damage of unknown date and cause is not covered."],
    ],
  },
  {
    id: "6",
    customerId: "4",
    incidentType: "Side mirror broken",
    incidentAgo: 2 * DAY_MS,
    location: "Jalan Tun Razak",
    description:
      "A motorcycle hit my side mirror while I was stopped at a traffic light. The rider hurt his arm.",
    anyoneInjured: true,
    carDrivable: true,
    damageSeverity: "MINOR",
    aiSummary: "Side mirror broken by a motorcycle; the rider was injured.",
    officerId: "3",
    steps: [
      ["SUBMITTED", 2 * DAY_MS, "4"],
      ["IN_REVIEW", DAY_MS, "3"],
    ],
  },
];

export const FIRST_FREE_ID = SEED.length + 1;

/** Builds the seed claims with dates relative to `now`, so the demo always looks fresh. */
export function createSeedClaims(now: Date, users: readonly Profile[]): ClaimDetail[] {
  const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();
  let historyId = 0;

  return SEED.map((seed) => {
    const customer = users.find((user) => user.id === seed.customerId);
    const history: HistoryEntry[] = seed.steps.map(([toStatus, msAgo, actorId, reason], index) => {
      const actor = users.find((user) => user.id === actorId);
      historyId += 1;
      return {
        id: String(historyId),
        claimId: seed.id,
        fromStatus: index === 0 ? null : seed.steps[index - 1]![0],
        toStatus,
        actor: { id: actorId, role: actor?.role ?? "CUSTOMER", name: actor?.fullName ?? "" },
        reason,
        createdAt: ago(msAgo),
      };
    });
    const last = history[history.length - 1]!;

    return {
      id: seed.id,
      customerId: seed.customerId,
      contactName: customer?.fullName,
      contactEmail: customer?.email,
      contactPhone: customer?.phone,
      policyNumber: customer?.policyNumber,
      vehiclePlate: customer?.vehiclePlate,
      incidentType: seed.incidentType,
      incidentDate: ago(seed.incidentAgo),
      location: seed.location,
      description: seed.description,
      anyoneInjured: seed.anyoneInjured,
      carDrivable: seed.carDrivable,
      damageSeverity: seed.damageSeverity,
      priority: priorityFor(seed),
      status: last.toStatus,
      aiSummary: seed.aiSummary,
      assignedOfficerId: seed.officerId,
      createdAt: history[0]!.createdAt,
      updatedAt: last.createdAt,
      photoUrls: seed.photoUrls ?? [],
      history,
      replies: [],
    };
  });
}
