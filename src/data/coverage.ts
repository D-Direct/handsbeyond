/**
 * "Where we work": areas shown on the home page.
 *
 * For now this is a hand-kept list (EXAMPLES until the team confirms them).
 * Later it can be built from registered agents' preferred areas, e.g. an area
 * becomes "live" once enough approved agents work there.
 *
 *  - live:  agents available now (filled dot)
 *  - soon:  launching first / being set up (outlined dot)
 */
export type CoverageStatus = "live" | "soon";

export type CoverageArea = {
  name: string;
  status: CoverageStatus;
};

export const coverageAreas: CoverageArea[] = [
  { name: "Colombo & suburbs", status: "soon" },
  { name: "Kandy", status: "soon" },
  { name: "Galle", status: "soon" },
  { name: "Negombo", status: "soon" },
];
