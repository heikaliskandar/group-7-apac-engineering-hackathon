import { ROUTES } from "@/lib/site";

export type Role = "CUSTOMER" | "OFFICER";

export interface DemoAccount {
  username: string;
  label: string;
  role: Role;
}

/**
 * Fictional accounts for the hackathon demo. Every account uses DEMO_PASSWORD.
 * Remove this file once the backend provides real sign-in.
 */
export const DEMO_ACCOUNTS: readonly DemoAccount[] = [
  { username: "sam", label: "Customer", role: "CUSTOMER" },
  { username: "officer1", label: "Claims officer", role: "OFFICER" },
];

export const DEMO_PASSWORD = "password";

/** Where each role lands after signing in. */
export const HOME_FOR_ROLE: Record<Role, string> = {
  CUSTOMER: ROUTES.newClaim,
  OFFICER: ROUTES.officerQueue,
};
