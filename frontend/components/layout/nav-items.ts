import { FilePlus, Inbox, ListChecks, UserRound, Users, type LucideIcon } from "lucide-react";
import { ROUTES } from "@/lib/site";
import type { Role } from "@/lib/users/types";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

const ACCOUNT: NavGroup = {
  title: "Account",
  items: [{ href: ROUTES.profile, label: "Your profile", icon: UserRound }],
};

/** Sidebar links for each role. Add a page to the menu here. */
export const NAV_FOR_ROLE: Record<Role, NavGroup[]> = {
  CUSTOMER: [
    {
      title: "Claims",
      items: [
        { href: ROUTES.myClaims, label: "My claims", icon: ListChecks },
        { href: ROUTES.newClaim, label: "Report an incident", icon: FilePlus },
      ],
    },
    ACCOUNT,
  ],
  OFFICER: [
    {
      title: "Claims",
      items: [{ href: ROUTES.officerQueue, label: "Claims queue", icon: Inbox }],
    },
    {
      title: "Team",
      items: [{ href: ROUTES.users, label: "Users", icon: Users }],
    },
    ACCOUNT,
  ],
};
