"use client";

import { useSyncExternalStore } from "react";
import { parseSession, readSessionRaw, subscribeToSession, type Session } from "@/lib/auth/session";

export type CurrentUser =
  | { status: "loading" } // On the server, before the browser has read the session
  | { status: "signed-out" }
  | { status: "signed-in"; user: Session };

/** Who is signed in. Updates when they sign in or out, including in another tab. */
export function useCurrentUser(): CurrentUser {
  const raw = useSyncExternalStore(subscribeToSession, readSessionRaw, () => undefined);
  if (raw === undefined) return { status: "loading" };
  const session = parseSession(raw);
  return session ? { status: "signed-in", user: session } : { status: "signed-out" };
}
