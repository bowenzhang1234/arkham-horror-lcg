import type { ChaosToken, Difficulty, TokenKind } from "./model.ts";

/**
 * Night of the Zealot chaos bags from the Revised Core Set campaign guide.
 * Verified against the Fantasy Flight Games PDF "Night of the Zealot Campaign
 * Guide" (the 8-page booklet in the 2021 Revised Core Set; the bags match the
 * 2016 printing). The six symbol tokens are: skull, skull, cultist, tablet,
 * autofail, elder sign. The elder-thing token is not in the opening bag; The
 * Devourer Below adds one for the rest of the campaign.
 */
const NUMBER_TOKENS: Record<Difficulty, number[]> = {
  easy: [1, 1, 0, 0, 0, -1, -1, -1, -2, -2],
  standard: [1, 0, 0, -1, -1, -1, -2, -2, -3, -4],
  hard: [0, 0, 0, -1, -1, -2, -2, -3, -3, -4, -5],
  expert: [0, -1, -1, -2, -2, -3, -3, -4, -4, -5, -6, -8],
};

const SYMBOLS: TokenKind[] = ["skull", "skull", "cultist", "tablet", "autofail", "elderSign"];

export function chaosBagFaces(difficulty: Difficulty, extra: TokenKind[] = []): TokenKind[] {
  const numbers = NUMBER_TOKENS[difficulty].map(() => "number" as const);
  return [...numbers, ...SYMBOLS, ...extra];
}

export function buildChaosBag(difficulty: Difficulty, extra: TokenKind[] = []): ChaosToken[] {
  const bag: ChaosToken[] = [];
  let n = 0;
  for (const value of NUMBER_TOKENS[difficulty]) {
    bag.push({ id: `tok-${n++}`, kind: "number", value });
  }
  for (const kind of SYMBOLS) {
    bag.push({ id: `tok-${n++}`, kind, value: 0 });
  }
  for (const kind of extra) {
    bag.push({ id: `tok-${n++}`, kind, value: 0 });
  }
  return bag;
}

export function tokenLabel(token: ChaosToken, lang: "en" | "zh"): string {
  if (token.kind === "number") {
    const v = token.value;
    return v > 0 ? `+${v}` : `${v}`;
  }
  const names: Record<TokenKind, { en: string; zh: string }> = {
    number: { en: "0", zh: "0" },
    skull: { en: "Skull", zh: "头骨" },
    cultist: { en: "Cultist", zh: "异教徒" },
    tablet: { en: "Tablet", zh: "石板" },
    elderThing: { en: "Elder Thing", zh: "古神眷属" },
    autofail: { en: "Autofail", zh: "自动失败" },
    elderSign: { en: "Elder Sign", zh: "远古印记" },
  };
  return names[token.kind][lang];
}

export interface BagFace {
  kind: TokenKind;
  value: number;
  count: number;
}

export function referenceBag(difficulty: Difficulty, extra: TokenKind[] = []): BagFace[] {
  const map = new Map<string, BagFace>();
  const add = (kind: TokenKind, value: number) => {
    const key = `${kind}:${value}`;
    const face = map.get(key) ?? { kind, value, count: 0 };
    face.count += 1;
    map.set(key, face);
  };
  for (const value of NUMBER_TOKENS[difficulty]) add("number", value);
  for (const kind of SYMBOLS) add(kind, 0);
  for (const kind of extra) add(kind, 0);
  return [...map.values()];
}

export function bagSummary(difficulty: Difficulty): string {
  const nums = NUMBER_TOKENS[difficulty].map((n) => (n > 0 ? `+${n}` : `${n}`)).join(", ");
  return `${nums}, skull, skull, cultist, tablet, autofail, elder sign`;
}
