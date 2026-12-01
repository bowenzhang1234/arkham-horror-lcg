import type { Ability, CardDef, Faction, L10n, Skill } from "../engine/model.ts";
import { OFFICIAL_NAMES } from "./officialNames.ts";

export const tx = (en: string, zh: string): L10n => ({ en, zh });

const TEN = new Set(["01086", "01087", "01088"]);
const FOUR = new Set(["01089", "01090", "01091", "01092", "01093"]);
const ONE = new Set(["01098", "01099", "01100", "01101", "01102", "01103"]);

export function qtyFor(id: string, signature = false): number {
  const numeric = Number(id);
  if (signature || (numeric >= 1001 && numeric <= 1015)) return 1;
  if (TEN.has(id)) return 10;
  if (FOUR.has(id)) return 4;
  if (ONE.has(id)) return 1;
  if (id === "01096" || id === "01097") return 2;
  return 2;
}

export function named(id: string, fallback?: L10n): L10n {
  const official = OFFICIAL_NAMES[id];
  if (official) return { en: official.en, zh: official.zh };
  return fallback ?? { en: id, zh: id };
}

export function traitsOf(id: string, fallback: string[] = []): string[] {
  return OFFICIAL_NAMES[id]?.traits ?? fallback;
}

export function card(
  partial: Omit<CardDef, "name" | "traits" | "icons" | "slots" | "keywords" | "abilities" | "countsTowardDeckSize" | "deckLimit" | "quantity"> &
    Partial<CardDef>,
): CardDef {
  const signature = !!partial.signature;
  const defined = Object.fromEntries(Object.entries(partial).filter((entry) => entry[1] !== undefined));
  return {
    traits: traitsOf(partial.id),
    icons: {},
    slots: [],
    keywords: [],
    abilities: [],
    countsTowardDeckSize: !(signature || partial.basicWeakness || partial.story || partial.type === "investigator"),
    deckLimit: signature || partial.basicWeakness ? 1 : 2,
    quantity: partial.type === "investigator" ? 1 : qtyFor(partial.id, signature),
    ...defined,
    name: named(partial.id, partial.name),
  } as unknown as CardDef;
}

export function act(id: string, kind: Ability["kind"], effect: string, label: L10n, extra: Partial<Ability> = {}): Ability {
  return { id: `${id}:${effect}:${kind}`, kind, effect, label, ...extra };
}

export function icons(...pairs: [Skill | "wild", number][]): CardDef["icons"] {
  return Object.fromEntries(pairs);
}

export const GUARDIAN: Faction = "guardian";
export const SEEKER: Faction = "seeker";
export const ROGUE: Faction = "rogue";
export const MYSTIC: Faction = "mystic";
export const SURVIVOR: Faction = "survivor";
export const NEUTRAL: Faction = "neutral";
