export const ZONES = ["glasshouse", "courtyard", "indoor"] as const;
export type Zone = (typeof ZONES)[number];

export const ZONE_INFO: Record<Zone, { label: string; short: string; blurb: string }> = {
  glasshouse: {
    label: "The Glasshouse",
    short: "Glasshouse",
    blurb: "Steel-framed glass, daylight all morning, candlelit by night.",
  },
  courtyard: {
    label: "Outdoor Courtyard",
    short: "Courtyard",
    blurb: "Open-air tables under string lights, best for long evenings.",
  },
  indoor: {
    label: "Indoor / Upper Level",
    short: "Indoor",
    blurb: "Up the wooden spiral staircase: quieter, warmer, lower-lit.",
  },
};

export const OCCASIONS = [
  { id: "date_night", label: "Date Night" },
  { id: "celebration", label: "Birthday / Celebration" },
  { id: "work_coffee", label: "Work / Coffee" },
] as const;
export type OccasionId = (typeof OCCASIONS)[number]["id"];

export function isZone(v: unknown): v is Zone {
  return typeof v === "string" && (ZONES as readonly string[]).includes(v);
}
