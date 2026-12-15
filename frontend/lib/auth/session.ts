import { z } from "zod";
import { roleSchema } from "@/lib/users/types";

/**
 * Remembers who is signed in, in localStorage. With the real backend, `token` is the session
 * token from POST /auth/login (sent as `Authorization: Bearer`, expires after 8 hours).
 * Id, role and name are kept to draw the layout instantly.
 */

const STORAGE_KEY = "claims-express.session.v2";
const CHANGE_EVENT = "claims-express:session-change";

const sessionSchema = z.object({
  id: z.string(),
  username: z.string(),
  role: roleSchema,
  fullName: z.string(),
  token: z.string().optional(),
});

export type Session = z.infer<typeof sessionSchema>;

/** The raw saved value. A string, so React's useSyncExternalStore can compare it cheaply. */
export function readSessionRaw(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function parseSession(raw: string | null): Session | null {
  if (!raw) return null;
  try {
    const parsed = sessionSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function getSession(): Session | null {
  return parseSession(readSessionRaw());
}

export function startSession(session: Session): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Keeps the name in the layout up to date after the person edits their profile. */
export function updateSessionName(fullName: string): void {
  const session = getSession();
  if (session) startSession({ ...session, fullName });
}

export function endSession(): void {
  localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Calls `onChange` when the user signs in or out, in this tab or another one. */
export function subscribeToSession(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}
