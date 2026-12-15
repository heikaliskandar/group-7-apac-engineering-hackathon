/** App-wide copy and settings. Change product wording here, not in components. */
export const SITE = {
  name: "Claims Express",
  description:
    "Report a car incident, follow your claim like a parcel, and help claims officers resolve it fast.",
  tagline: "Report an incident, track it like a parcel, resolve it fast.",
  /** Fixed rather than computed so pages can be prerendered (see Cache Components). */
  copyrightYear: 2026,
} as const;

/** Every route in the app, so links never hard-code paths. */
export const ROUTES = {
  home: "/",
  newClaim: "/claims/new",
  officerQueue: "/officer",
} as const;
