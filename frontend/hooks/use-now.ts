"use client";

import { useSyncExternalStore } from "react";

const REFRESH_MS = 60_000;
let cached: Date | null = null;

/** The current time, refreshed at most once a minute so repeated reads return the same object. */
function getClientNow(): Date {
  if (!cached || Date.now() - cached.getTime() > REFRESH_MS) cached = new Date();
  return cached;
}

const noSubscription = () => () => {};

/**
 * The current time in the browser, or null while rendering on the server.
 * Pages are prerendered, so they must not read the clock on the server (Cache Components):
 * show nothing time-based until this returns a Date.
 */
export function useNow(): Date | null {
  return useSyncExternalStore(noSubscription, getClientNow, () => null);
}
