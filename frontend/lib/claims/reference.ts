/**
 * The claim number people see and quote on the phone, e.g. claim id "3" → "CLM-0003".
 * The backend only has a numeric id, so the frontend formats it the same way everywhere.
 */
export function formatReference(id: string): string {
  return `CLM-${id.padStart(4, "0")}`;
}

/** True when a search like "clm-0003", "CLM3", "0003" or "3" points at this claim. */
export function matchesReference(id: string, search: string): boolean {
  const digits = search
    .trim()
    .toLowerCase()
    .replace(/^clm-?/, "");
  if (!/^\d+$/.test(digits)) return false;
  return Number(digits) === Number(id);
}
