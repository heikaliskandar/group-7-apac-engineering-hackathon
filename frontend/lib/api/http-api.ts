import { z } from "zod";
import { endSession, getSession } from "@/lib/auth/session";
import { fileProblem } from "@/lib/claims/documents";
import { claimDetailSchema, claimSchema, type ClaimDetail } from "@/lib/claims/types";
import { compareByUrgency } from "@/lib/claims/urgency";
import { ACTION_TARGET } from "@/lib/claims/workflow";
import { notificationFeedSchema } from "@/lib/notifications/types";
import { profileSchema, roleSchema } from "@/lib/users/types";
import { ApiError } from "./api-error";
import type { Api } from "./types";

/**
 * The real backend (backend/README.md). Turn it on with NEXT_PUBLIC_API_MODE=http.
 * Endpoints the backend hasn't built yet (profile edits) answer 501, so that page shows a clear
 * message instead of breaking.
 *
 * Signing in (POST /auth/login) gives a session token, sent as `Authorization: Bearer <token>`.
 * Without a token we fall back to the `X-Username` header, which the backend accepts only when
 * started with ALLOW_USERNAME_HEADER=true (development).
 */

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

/** What the person sees for each status code. The server's own text is for developers. */
const FRIENDLY: Record<number, string> = {
  400: "Some details are missing or invalid. Please check and try again.",
  401: "Please sign in again.",
  403: "You don't have access to this page.",
  404: "We couldn't find that claim. Check the link, or go back to your claims.",
  409: "This claim has changed since you opened it. Refresh the page to see its latest status.",
};

async function request<T>(
  path: string,
  schema: z.ZodType<T>,
  init: { method?: string; body?: unknown } = {},
): Promise<T> {
  const session = getSession();
  // FormData (photo uploads) goes as multipart: the browser sets its own Content-Type.
  const isForm = typeof FormData !== "undefined" && init.body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method: init.method ?? "GET",
      headers: {
        ...(session?.token
          ? { Authorization: `Bearer ${session.token}` }
          : session
            ? { "X-Username": session.username }
            : {}),
        ...(init.body && !isForm ? { "Content-Type": "application/json" } : {}),
      },
      body: isForm ? (init.body as FormData) : init.body ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new ApiError(0, "We can't reach the server. Check your connection and try again.");
  }

  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const serverMessage = (data as { error?: string } | null)?.error;
    if (process.env.NODE_ENV !== "production" && serverMessage) {
      console.warn(`API ${response.status} on ${path}: ${serverMessage}`);
    }
    // The session expired or was ended elsewhere: sign out here too, so the app goes back
    // to the sign-in page instead of showing errors everywhere.
    if (response.status === 401 && session?.token) endSession();
    throw new ApiError(
      response.status,
      FRIENDLY[response.status] ??
        "Something went wrong on our side. Please try again in a moment.",
    );
  }
  return schema.parse(data);
}

/** The backend serves photos at /uploads/<file> on its own origin, not the frontend's. */
function absoluteUrl(url: string): string {
  return url.startsWith("/") ? `${BASE_URL}${url}` : url;
}

/** GET/POST responses with a claim's detail, with photo URLs the browser can load. */
async function claimDetail(
  path: string,
  init?: Parameters<typeof request>[2],
): Promise<ClaimDetail> {
  const claim = await request(path, claimDetailSchema, init);
  return { ...claim, photoUrls: claim.photoUrls.map(absoluteUrl) };
}

/**
 * The backend adds photos to a claim that already exists (POST /claims/:id/photos),
 * but the wizard picks them before the claim is sent. So "uploading" here only checks
 * the file and keeps it in memory under a local blob: URL; createClaim sends them
 * right after the claim is saved.
 */
const stagedFiles = new Map<string, File>();

const loginSchema = z.object({
  token: z.string(),
  expiresAt: z.string(),
  user: z.object({ id: z.string(), username: z.string(), role: roleSchema, fullName: z.string() }),
});

function notBuiltYet(what: string): never {
  throw new ApiError(501, `${what} isn't available yet. Please try again later.`);
}

export const httpApi: Api = {
  async signIn(username, password) {
    try {
      const { token, user } = await request("/auth/login", loginSchema, {
        method: "POST",
        body: { username, password },
      });
      return { identity: { id: user.id, role: user.role, fullName: user.fullName }, token };
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return null;
      throw error;
    }
  },

  async signOut() {
    // Best effort: the token is forgotten locally whatever happens here.
    await request("/auth/logout", z.unknown(), { method: "POST" }).catch(() => {});
  },

  getProfile: () => request("/me", profileSchema),
  updateProfile: async () => notBuiltYet("Saving your details"),

  listMyClaims: () => request("/me/claims", z.array(claimSchema)),
  async listClaims(query = {}) {
    // The backend filters by one status at most, so filter and sort here, like the mock does
    // (most urgent first: stuck claims, then HIGH priority, then oldest).
    const claims = await request("/claims", z.array(claimSchema));
    return claims
      .filter(
        (claim) =>
          (!query.statuses || query.statuses.includes(claim.status)) &&
          (!query.assignedOfficerId || claim.assignedOfficerId === query.assignedOfficerId),
      )
      .sort(compareByUrgency);
  },
  getClaim: (id) => claimDetail(`/claims/${encodeURIComponent(id)}`),

  async createClaim({ photoUrls = [], ...input }) {
    // Photos picked before a page reload are gone from memory: ask for them again
    // before saving anything, so the claim isn't sent without them.
    const files = photoUrls.map((url) => stagedFiles.get(url));
    if (files.some((file) => !file)) {
      throw new ApiError(
        400,
        "Your photos need to be added again. Please remove them and choose them once more.",
      );
    }

    const claim = await claimDetail("/claims", { method: "POST", body: input });
    if (files.length === 0) return claim;

    const form = new FormData();
    for (const file of files) form.append("photos", file!, file!.name);
    try {
      const withPhotos = await claimDetail(`/claims/${encodeURIComponent(claim.id)}/photos`, {
        method: "POST",
        body: form,
      });
      photoUrls.forEach((url) => {
        stagedFiles.delete(url);
        URL.revokeObjectURL(url);
      });
      return withPhotos;
    } catch (error) {
      // The claim itself is saved, so don't report the whole thing as failed
      // (sending again would make a duplicate). The claim page shows which photos arrived.
      console.warn(`Claim ${claim.id} was saved, but its photos could not be uploaded`, error);
      return claim;
    }
  },
  replyToClaim: (id, message) =>
    claimDetail(`/claims/${encodeURIComponent(id)}/replies`, {
      method: "POST",
      body: { message },
    }),
  withdrawClaim: (id, reason) =>
    claimDetail(`/claims/${encodeURIComponent(id)}`, {
      method: "DELETE",
      body: reason?.trim() ? { reason: reason.trim() } : undefined,
    }),
  performAction(id, input) {
    const claimPath = `/claims/${encodeURIComponent(id)}`;
    // Taking a claim on is its own endpoint; the decisions all go through /transition.
    if (input.action === "TAKE_ON") return claimDetail(`${claimPath}/assign`, { method: "POST" });
    return claimDetail(`${claimPath}/transition`, {
      method: "POST",
      body: { to: ACTION_TARGET[input.action], reason: input.reason.trim() },
    });
  },

  async uploadFile(file, { onProgress, signal } = {}) {
    if (signal?.aborted) throw new ApiError(499, "Upload cancelled.");
    const problem = fileProblem(file, 0);
    if (problem) throw new ApiError(400, problem);
    const url = URL.createObjectURL(file);
    stagedFiles.set(url, file);
    onProgress?.(100);
    return { url, name: file.name, size: file.size, type: file.type };
  },
  getNotifications: () => request("/me/notifications", notificationFeedSchema),
  markNotificationsRead: (upTo) =>
    request("/me/notifications/read", z.object({ unreadCount: z.number() }), {
      method: "POST",
      body: upTo ? { upTo } : undefined,
    }),
  markNotificationRead: (id) =>
    request(
      `/me/notifications/${encodeURIComponent(id)}/read`,
      z.object({ unreadCount: z.number() }),
      { method: "POST" },
    ),

  listUsers: () => request("/users", z.array(profileSchema)),
};
