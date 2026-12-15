import type { Claim, ClaimDetail, ClaimStatus } from "@/lib/claims/types";
import type { UploadedFile } from "@/lib/claims/documents";
import type { CreateClaimInput } from "@/lib/claims/new-claim-schema";
import type { NotificationFeed } from "@/lib/notifications/types";
import type { Profile, ProfileUpdate, Role } from "@/lib/users/types";

/** Enough about a person to start a session and draw the layout. */
export interface Identity {
  id: string;
  role: Role;
  fullName: string;
}

export interface SignedIn {
  identity: Identity;
  /** Only the real backend issues tokens; the mock trusts the saved username. */
  token?: string;
}

export interface ClaimQuery {
  statuses?: ClaimStatus[];
  assignedOfficerId?: string;
}

/** An officer's action on a claim. Each causes one status change, saved in the claim's history. */
export type OfficerActionInput =
  | { action: "TAKE_ON" }
  | { action: "REQUEST_INFO"; reason: string }
  | { action: "APPROVE"; reason: string }
  | { action: "REJECT"; reason: string };

export interface UploadOptions {
  /** Called with 0–100 while the file uploads. */
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}

/**
 * Everything the frontend needs from the backend. The mock (lib/api/mock) and the HTTP client
 * (lib/api/http-api.ts) both implement it, so pages never change when we switch.
 * Each method names the endpoint it maps to; "not built yet" means only the mock has it.
 */
export interface Api {
  /**
   * POST /auth/login. Who signed in, and the session token to send as
   * `Authorization: Bearer <token>`; null if the username and password don't match.
   */
  signIn(username: string, password: string): Promise<SignedIn | null>;
  /** POST /auth/logout: the token stops working at once. Never fails. */
  signOut(): Promise<void>;

  /** GET /me. Officers: not built yet. */
  getProfile(): Promise<Profile>;
  /** Not built yet (PATCH /me). */
  updateProfile(input: ProfileUpdate): Promise<Profile>;

  /** GET /me/claims: the signed-in customer's claims, newest first. */
  listMyClaims(): Promise<Claim[]>;
  /** Not built yet (officer queue): every claim, most urgent first. */
  listClaims(query?: ClaimQuery): Promise<Claim[]>;
  /** GET /claims/:id */
  getClaim(id: string): Promise<ClaimDetail>;

  /** POST /claims */
  createClaim(input: CreateClaimInput): Promise<ClaimDetail>;
  /** POST /claims/:id/replies */
  replyToClaim(id: string, message: string): Promise<ClaimDetail>;
  /**
   * DELETE /claims/:id: the customer withdraws their claim any time before the decision
   * (409 once approved, rejected or withdrawn). The claim is kept, with status WITHDRAWN.
   */
  withdrawClaim(id: string, reason?: string): Promise<ClaimDetail>;
  /** Not built yet (officer actions). */
  performAction(id: string, input: OfficerActionInput): Promise<ClaimDetail>;

  /** Checks a photo and keeps it for createClaim, which sends it to POST /claims/:id/photos. */
  uploadFile(file: File, options?: UploadOptions): Promise<UploadedFile>;

  /** GET /me/notifications (customers): officer actions on their claims, newest first. */
  getNotifications(): Promise<NotificationFeed>;
  /**
   * POST /me/notifications/read: everything up to `upTo` (the newest item the person saw)
   * counts as read; without it, everything up to now. Returns the new unread count.
   */
  markNotificationsRead(upTo?: string): Promise<{ unreadCount: number }>;
  /** POST /me/notifications/:id/read: one notification the person opened. Returns the new unread count. */
  markNotificationRead(id: string): Promise<{ unreadCount: number }>;

  /** Not built yet (users list, for officers). */
  listUsers(): Promise<Profile[]>;
}
