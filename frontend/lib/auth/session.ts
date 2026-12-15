import { z } from "zod";
import { roleSchema } from "@/lib/users/types";

/**
 * DEMO session: remembers who is signed in, in localStorage.
 * The backend has no login yet: it trusts the `X-Username` header (backend/README.md),
 * so the username is what matters. Id, role and name are kept to draw the layout instantly.
 * TODO(backend): replace with a real session (e.g. an HTTP-only cookie) when auth exists.
 */

const STORAGE_KEY = "claims-express.session.v2";
const CHANGE_EVENT = "claims-express:session-change";

const sessionSchema = z.object({
  id: z.string(),
  username: z.string(),
  role: roleSchema,
  fullName: z.string(),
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
