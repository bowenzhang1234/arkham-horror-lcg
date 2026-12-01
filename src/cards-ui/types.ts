export type CardLang = "zh" | "en";
export type CardSize = "hand" | "pile" | "zoom" | "map-mini";
export type CardOrientation = "portrait" | "landscape";

export interface CardSkill {
  skill: "willpower" | "intellect" | "combat" | "agility" | "wild";
  count: number;
}

export interface CardToken {
  kind: "damage" | "horror" | "doom" | "clue" | "resource";
  count: number;
}

export interface CardView {
  id: string;
  name: string;
  subname?: string;
  type: string;
  typeLabel: string;
  faction: string;
  orientation: CardOrientation;
  cost?: number;
  traits: string;
  rules: string;
  flavor?: string;
  skills: CardSkill[];
  /** Printed investigator skill values, when this is an investigator. */
  statLine?: { skill: CardSkill["skill"]; value: number }[];
  slots: string[];
  /** How many hand icons to draw when the asset is two-handed. */
  hands?: number;
  health?: number;
  sanity?: number;
  shroud?: number;
  threshold?: { kind: "doom" | "clue"; value: number; label: string };
  fight?: number;
  evade?: number;
  /** Elder Sign effect with the printed label removed. */
  elder?: string;
  uses?: { kind: "ammo" | "charge" | "secret" | "supply"; left?: number; max: number };
  weakness?: boolean;
  encounter?: boolean;
  unique?: boolean;
  art: string;
}

export interface CardState {
  hover?: boolean;
  selected?: boolean;
  exhausted?: boolean;
  unplayable?: boolean;
  tokens?: CardToken[];
}
