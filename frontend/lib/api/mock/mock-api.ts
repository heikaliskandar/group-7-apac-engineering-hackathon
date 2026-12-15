import type { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { priorityFor } from "@/lib/claims/priority";
import { statusLabel } from "@/lib/claims/status";
import { claimSchema, type Claim, type ClaimDetail, type ClaimStatus } from "@/lib/claims/types";
import { compareByUrgency, summarise } from "@/lib/claims/urgency";
import { ACTION_TARGET, availableActions } from "@/lib/claims/workflow";
import { createClaimInputSchema } from "@/lib/claims/new-claim-schema";
import { profileUpdateSchema, type Profile, type Role } from "@/lib/users/types";
import { ApiError } from "../api-error";
import type { Api } from "../types";
import { nextId, readDb, writeDb, type MockDb } from "./mock-db";
import { DEMO_PASSWORD } from "@/lib/auth/demo-accounts";
import { notificationsFor, officerNotificationsFor } from "@/lib/notifications/messages";
import type { AppNotification } from "@/lib/notifications/types";
import { findMockUser } from "./mock-users";
import { readAsStoredUrl } from "./mock-upload";

/** Fake network delay so loading states are visible. Off in tests. */
const LATENCY_MS = process.env.NODE_ENV === "test" ? 0 : 250;

/**
 * In-browser stand-in for the backend. It follows the backend's rules and responses
 * (backend/src/routes): who may call what (401/403), who may see a claim (404),
 * and which status changes are allowed (409). Endpoints the backend hasn't built yet
 * (officer actions, uploads, profile edits, users list) work here so the UI can be finished.
 */
export const mockApi: Api = {
  async signIn(username, password) {
    await delay();
    // Every demo account shares one password, like database/02-seed.sql.
    const user = password === DEMO_PASSWORD ? findMockUser(username, readDb().users) : undefined;
    return user ? { identity: { id: user.id, role: user.role, fullName: user.fullName } } : null;
  },

  async signOut() {},

  async getProfile() {
    await delay();
    return { ...currentUser(readDb()) };
  },

  async updateProfile(input) {
    await delay();
    const db = readDb();
    const user = currentUser(db);
    const changes = parseOr400(profileUpdateSchema, input);
    Object.assign(user, {
      fullName: changes.fullName,
      email: changes.email,
      phone: changes.phone || null,
      ...(user.role === "CUSTOMER" && changes.preferredContact
        ? { preferredContact: changes.preferredContact }
        : {}),
    });
    writeDb(db);
    return { ...user };
  },

  async listMyClaims() {
    await delay();
    const db = readDb();
    const user = currentUser(db, "CUSTOMER");
    return db.claims
      .filter((claim) => claim.customerId === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(toClaim);
  },

  async listClaims(query = {}) {
    await delay();
    const db = readDb();
    currentUser(db, "OFFICER");
    return db.claims
      .filter(
        (claim) =>
          (!query.statuses || query.statuses.includes(claim.status)) &&
          (!query.assignedOfficerId || claim.assignedOfficerId === query.assignedOfficerId),
      )
      .map(toClaim)
      .sort(compareByUrgency);
  },

  async getClaim(id) {
    await delay();
    const db = readDb();
    return findVisibleClaim(db, id, currentUser(db));
  },

  async createClaim(input) {
    await delay();
    const db = readDb();
    const user = currentUser(db, "CUSTOMER");
    const body = parseOr400(createClaimInputSchema, input);
    if (new Date(body.incidentDate) > new Date()) {
      throw new ApiError(400, "The incident date can't be in the future.");
    }

    const now = new Date().toISOString();
    const id = nextId(db, "claim");
    const claim: ClaimDetail = {
      id,
      customerId: user.id,
      contactName: user.fullName,
      contactEmail: user.email,
      contactPhone: user.phone,
      policyNumber: user.policyNumber,
      vehiclePlate: user.vehiclePlate,
      incidentType: body.incidentType.trim(),
      incidentDate: body.incidentDate,
      location: body.location.trim(),
      description: body.description.trim(),
      anyoneInjured: body.anyoneInjured,
      carDrivable: body.carDrivable,
      damageSeverity: body.damageSeverity,
      priority: priorityFor(body),
      status: "SUBMITTED",
      aiSummary: summarise(body.description),
      createdAt: now,
      updatedAt: now,
      photoUrls: body.photoUrls ?? [],
      history: [],
      replies: [],
    };
    addHistory(db, claim, "SUBMITTED", user, now);
    db.claims.push(claim);
    writeDb(db);
    return claim;
  },

  async replyToClaim(id, message) {
    await delay();
    const db = readDb();
    const user = currentUser(db, "CUSTOMER");
    const claim = findVisibleClaim(db, id, user);
    const text = message.trim();
    if (!text) throw new ApiError(400, "Please write your answer before sending.");
    if (claim.status !== "INFO_REQUESTED") {
      throw new ApiError(409, "You can only reply when we've asked you for more information.");
    }

    const now = new Date().toISOString();
    claim.replies.push({
      id: nextId(db, "row"),
      claimId: id,
      authorId: user.id,
      message: text,
      createdAt: now,
    });
    addHistory(db, claim, "IN_REVIEW", user, now, "Customer replied with more information");
    writeDb(db);
    return claim;
  },

  async withdrawClaim(id, reason) {
    await delay();
    const db = readDb();
    const user = currentUser(db, "CUSTOMER");
    const claim = findVisibleClaim(db, id, user);
    if (!availableActions(claim, user).includes("WITHDRAW")) {
      throw new ApiError(
        409,
        "A decision has already been made on this claim, so it can't be withdrawn. Refresh to see the latest.",
      );
    }
    addHistory(db, claim, "WITHDRAWN", user, new Date().toISOString(), reason?.trim() || undefined);
    writeDb(db);
    return claim;
  },

  async performAction(id, input) {
    await delay();
    const db = readDb();
    const user = currentUser(db, "OFFICER");
    const claim = findVisibleClaim(db, id, user);

    if (!availableActions(claim, user).includes(input.action)) {
      throw new ApiError(
        409,
        `This claim is now "${statusLabel(claim.status, "officer")}", so that action isn't possible. Refresh to see the latest.`,
      );
    }

    const reason = "reason" in input ? input.reason.trim() : undefined;
    if (input.action !== "TAKE_ON" && !reason) {
      throw new ApiError(400, "Please give a reason. The customer will see it.");
    }

    const now = new Date().toISOString();
    if (input.action === "TAKE_ON") claim.assignedOfficerId = user.id;
    addHistory(db, claim, ACTION_TARGET[input.action], user, now, reason);
    writeDb(db);
    return claim;
  },

  async uploadFile(file, options = {}) {
    currentUser(readDb());
    const url = await readAsStoredUrl(file, options);
    return { url, name: file.name, size: file.size, type: file.type };
  },

  async getNotifications() {
    await delay();
    const db = readDb();
    const items = notificationFeed(db, currentUser(db));
    return { unreadCount: items.filter((item) => !item.read).length, items: items.slice(0, 20) };
  },

  async markNotificationsRead(upTo) {
    await delay();
    const db = readDb();
    const user = currentUser(db);
    // Like the backend: never move the mark backwards, and never past now.
    const now = new Date().toISOString();
    const target = upTo && upTo < now ? upTo : now;
    const current = db.notificationsReadAt?.[user.id];
    db.notificationsReadAt = {
      ...db.notificationsReadAt,
      [user.id]: current && current > target ? current : target,
    };
    writeDb(db);
    return { unreadCount: (await this.getNotifications()).unreadCount };
  },

  async markNotificationRead(id) {
    await delay();
    const db = readDb();
    const user = currentUser(db);
    // Like the backend: only the user's own notifications.
    const exists = notificationFeed(db, user).some((item) => item.id === id);
    if (!exists) throw new ApiError(404, `Notification ${id} not found`);
    const current = db.notificationReadIds?.[user.id] ?? [];
    if (!current.includes(id)) {
      db.notificationReadIds = { ...db.notificationReadIds, [user.id]: [...current, id] };
      writeDb(db);
    }
    return { unreadCount: (await this.getNotifications()).unreadCount };
  },

  async listUsers() {
    await delay();
    const db = readDb();
    currentUser(db, "OFFICER");
    return db.users.map((user) => ({ ...user }));
  },
};

/** The signed-in user, like the backend's requireUser(): 401 if unknown, 403 if wrong role. */
function currentUser(db: MockDb, role?: Role): Profile {
  const username = getSession()?.username;
  const user = username ? findMockUser(username, db.users) : undefined;
  if (!user) throw new ApiError(401, "Please sign in again.");
  if (role && user.role !== role) throw new ApiError(403, "You don't have access to this page.");
  return user;
}

/** Officers see every claim; customers only their own (404 otherwise, as the backend does). */
function findVisibleClaim(db: MockDb, id: string, user: Profile): ClaimDetail {
  const claim = db.claims.find((candidate) => candidate.id === id);
  if (!claim || (user.role === "CUSTOMER" && claim.customerId !== user.id)) {
    throw new ApiError(
      404,
      "We couldn't find that claim. Check the link, or go back to your claims.",
    );
  }
  return claim;
}

/** Changes the status and saves the change in the history, together, as the backend does. */
function addHistory(
  db: MockDb,
  claim: ClaimDetail,
  toStatus: ClaimStatus,
  actor: Profile,
  now: string,
  reason?: string,
): void {
  claim.history.push({
    id: nextId(db, "row"),
    claimId: claim.id,
    fromStatus: claim.history.length === 0 ? null : claim.status,
    toStatus,
    actor: { id: actor.id, role: actor.role, name: actor.fullName },
    reason,
    createdAt: now,
  });
  claim.status = toStatus;
  claim.updatedAt = now;
}

/** A list item: the claim without photos, history and replies (like GET /me/claims). */
function toClaim(claim: ClaimDetail): Claim {
  return claimSchema.parse(claim); // zod drops the fields the list doesn't have
}

function parseOr400<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success)
    throw new ApiError(400, "Some details are missing or invalid. Please check and try again.");
  return result.data;
}

function delay(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, LATENCY_MS));
}

/**
 * Everyone's notifications, newest first, like GET /me/notifications: customers hear about
 * officer actions on their claims; officers about customer actions on claims assigned to
 * them or not taken yet.
 */
function notificationFeed(db: MockDb, user: { id: string; role: Role }): AppNotification[] {
  const readAt = db.notificationsReadAt?.[user.id] ?? null;
  const readIds = db.notificationReadIds?.[user.id] ?? [];
  return user.role === "OFFICER"
    ? officerNotificationsFor(user.id, db.claims, readAt, readIds)
    : notificationsFor(
        db.claims.filter((claim) => claim.customerId === user.id),
        readAt,
        readIds,
      );
}
