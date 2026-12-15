import type { Claim, ClaimDetail, ClaimStatus } from "@/lib/claims/types";
import type { UploadedFile } from "@/lib/claims/documents";
import type { CreateClaimInput } from "@/lib/claims/new-claim-schema";
import type { Profile, ProfileUpdate, Role } from "@/lib/users/types";

/** Enough about a person to start a session and draw the layout. */
export interface Identity {
  id: string;
  role: Role;
  fullName: string;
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
  /** Sign-in check: who the username belongs to, or null if nobody. */
  identify(username: string): Promise<Identity | null>;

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
  /** Not built yet (officer actions). */
  performAction(id: string, input: OfficerActionInput): Promise<ClaimDetail>;

  /** Checks a photo and keeps it for createClaim, which sends it to POST /claims/:id/photos. */
  uploadFile(file: File, options?: UploadOptions): Promise<UploadedFile>;

  /** Not built yet (users list, for officers). */
  listUsers(): Promise<Profile[]>;
}
