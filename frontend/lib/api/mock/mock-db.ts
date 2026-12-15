import type { ClaimDetail } from "@/lib/claims/types";
import type { Profile } from "@/lib/users/types";
import { createSeedClaims, FIRST_FREE_ID } from "./mock-seed";
import { MOCK_USERS } from "./mock-users";

/**
 * The mock "database": users and claims saved in localStorage, so customer and officer
 * (in different tabs of the same browser) see the same data, and it survives a refresh.
 * Clear it from the browser console with: localStorage.removeItem("claims-express.mock-db.v2")
 */

const STORAGE_KEY = "claims-express.mock-db.v2";

export interface MockDb {
  users: Profile[];
  claims: ClaimDetail[];
  /** Next free claim id, like a database sequence. */
  nextClaimId: number;
  /** Next free id for history entries and replies. */
  nextRowId: number;
  /** Per customer id: notifications up to this time count as read. */
  notificationsReadAt?: Record<string, string>;
  /** Per customer id: notifications opened one by one (history entry ids). */
  notificationReadIds?: Record<string, string[]>;
}

export function readDb(): MockDb {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) return JSON.parse(saved) as MockDb;

  const users = MOCK_USERS.map((user) => ({ ...user }));
  const now = new Date();
  // Like the database seed: officers last checked a day ago, so only newer updates are unread.
  const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
  const fresh: MockDb = {
    users,
    claims: createSeedClaims(now, users),
    nextClaimId: FIRST_FREE_ID,
    nextRowId: 1000,
    notificationsReadAt: Object.fromEntries(
      users.filter((user) => user.role === "OFFICER").map((user) => [user.id, dayAgo]),
    ),
  };
  writeDb(fresh);
  return fresh;
}

export function writeDb(db: MockDb): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Storage full (e.g. many photos). The change still shows until the page is refreshed.
  }
}

/** Back to the demo data. Used by tests. */
export function resetDb(): void {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem("claims-express.mock-db.v1");
}

/** Hands out the next id from a sequence, like the database does. */
export function nextId(db: MockDb, sequence: "claim" | "row"): string {
  if (sequence === "claim") return String(db.nextClaimId++);
  return String(db.nextRowId++);
}
