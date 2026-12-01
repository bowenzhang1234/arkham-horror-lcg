import type { CardOrientation } from "./types.ts";

/** Investigators, agendas, acts, and the scenario reference are wide cards. Everything else stands upright, including weaknesses. */
const LANDSCAPE_TYPES = new Set(["investigator", "agenda", "act", "scenario"]);

export function orientationFor(type: string): CardOrientation {
  return LANDSCAPE_TYPES.has(type) ? "landscape" : "portrait";
}
