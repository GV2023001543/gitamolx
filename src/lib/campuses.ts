export const CAMPUSES = [
  { value: "GITAM VSP", label: "GITAM Visakhapatnam", shortLabel: "GITAM VSP" },
  { value: "GITAM HYD", label: "GITAM Hyderabad", shortLabel: "GITAM HYD" },
  { value: "GITAM Bengaluru", label: "GITAM Bengaluru", shortLabel: "GITAM Bengaluru" },
] as const;

export type Campus = (typeof CAMPUSES)[number]["value"];

export const DEFAULT_CAMPUS: Campus = CAMPUSES[0].value;
