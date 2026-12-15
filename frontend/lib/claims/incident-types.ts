import {
  Car,
  CircleHelp,
  CloudRain,
  KeyRound,
  ShieldAlert,
  SquareParking,
  type LucideIcon,
} from "lucide-react";

export interface IncidentTypeOption {
  /** Saved on the claim as-is: the backend stores the incident type as plain text. */
  value: string;
  description: string;
  icon: LucideIcon;
}

/** The choices on step 1 of "Report an incident", in plain language. */
export const INCIDENT_TYPES: readonly IncidentTypeOption[] = [
  {
    value: "Road accident",
    description: "You hit, or were hit by, another vehicle while driving",
    icon: Car,
  },
  {
    value: "Car park collision",
    description: "Your car was hit or scraped in a car park",
    icon: SquareParking,
  },
  {
    value: "Windscreen damage",
    description: "A chip or crack in the windscreen or windows",
    icon: ShieldAlert,
  },
  {
    value: "Flood or storm damage",
    description: "Water, a storm or a fallen tree damaged your car",
    icon: CloudRain,
  },
  {
    value: "Theft or break-in",
    description: "Your car, or something in it, was stolen",
    icon: KeyRound,
  },
  {
    value: "Something else",
    description: "Anything that doesn't fit above",
    icon: CircleHelp,
  },
];

/** Words in older or free-text incident types, matched to the closest icon. */
const ICON_KEYWORDS: Array<[RegExp, LucideIcon]> = [
  [/flood|storm|rain|tree|weather/i, CloudRain],
  [/windscreen|window|glass/i, ShieldAlert],
  [/theft|stolen|break/i, KeyRound],
  [/park/i, SquareParking],
  [/road|accident|collision|crash|mirror|scratch|dent/i, Car],
];

/** The icon for a saved incident type, guessing from its words when it isn't one of our options. */
export function incidentIcon(incidentType: string): LucideIcon {
  const exact = INCIDENT_TYPES.find((option) => option.value === incidentType);
  if (exact) return exact.icon;
  return ICON_KEYWORDS.find(([pattern]) => pattern.test(incidentType))?.[1] ?? CircleHelp;
}
