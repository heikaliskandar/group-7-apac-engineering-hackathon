import { ROUTES } from "@/lib/site";
import type { Role } from "@/lib/users/types";

/** Accounts listed on the sign-in page: the users in database/02-seed.sql. */
export const DEMO_ACCOUNTS: ReadonlyArray<{ username: string; label: string }> = [
  { username: "sam", label: "Customer" },
  { username: "alex", label: "Customer" },
  { username: "officer1", label: "Claims officer" },
  { username: "officer2", label: "Claims officer" },
];

export const DEMO_PASSWORD = "password";

/** Where each role lands after signing in. */
export const HOME_FOR_ROLE: Record<Role, string> = {
  CUSTOMER: ROUTES.myClaims,
  OFFICER: ROUTES.officerQueue,
};
