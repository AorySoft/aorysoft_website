/**
 * Home "Key facts" figures.
 *
 * ⚠ PLACEHOLDERS: these numbers are temporary stand-ins requested by the owner
 * (2026-11-17) until AorySoft's real figures are supplied. Replace every value
 * below with a true number before this ships to production. Never publish
 * invented proof.
 */
export const KEY_FACTS_ARE_PLACEHOLDERS = true;

export type KeyFact = {
  value: number;
  suffix: "+" | "%" | "";
  label: string;
};

export const KEY_FACTS: readonly KeyFact[] = [
  { value: 50, suffix: "+", label: "Projects delivered" },
  { value: 12, suffix: "+", label: "Team members" },
  { value: 90, suffix: "%", label: "Of clients come back for a second project" },
  { value: 20, suffix: "+", label: "Business partners" },
];

/** Zero-pads to three digits, the large-number style used on the tiles: 50 → "050". */
export function padFact(value: number): string {
  return String(Math.max(0, Math.round(value))).padStart(3, "0");
}
