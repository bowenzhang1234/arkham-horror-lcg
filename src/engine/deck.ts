import type { CampaignState, CardDef, DeckIssue, Faction } from "./model.ts";
import { allCards, getCard, mustCard } from "./registry.ts";

export interface SlotLine {
  id: string;
  count: number;
}

export function validateDeck(investigatorId: string, slots: SlotLine[]): DeckIssue[] {
  const issues: DeckIssue[] = [];
  const investigator = getCard(investigatorId);
  if (!investigator?.investigator) {
    return [{ en: "Choose an investigator.", zh: "请选择一位调查员。" }];
  }
  const rules = investigator.investigator;
  const counts = new Map<string, number>();
  for (const line of slots) {
    if (line.count <= 0) continue;
    counts.set(line.id, (counts.get(line.id) ?? 0) + line.count);
  }
  let size = 0;
  let basic = 0;
  for (const [id, count] of counts) {
    const card = getCard(id);
    if (!card || card.type === "investigator" || card.type === "location" || card.encounterSet) {
      issues.push({ en: `Unknown player card ${id}.`, zh: `未知玩家卡 ${id}。` });
      continue;
    }
    if (count > card.deckLimit) {
      issues.push({
        en: `${card.name.en} exceeds its deck limit of ${card.deckLimit}.`,
        zh: `${card.name.zh} 超过牌组上限 ${card.deckLimit}。`,
      });
    }
    if (count > card.quantity) {
      issues.push({
        en: `The Revised Core collection only has ${card.quantity} copy of ${card.name.en}.`,
        zh: `修订版核心收藏中 ${card.name.zh} 只有 ${card.quantity} 张。`,
      });
    }
    if (card.deckOnly && card.deckOnly !== investigatorId) {
      issues.push({
        en: `${card.name.en} can only be included in its owner's deck.`,
        zh: `${card.name.zh} 只能加入其所属调查员的牌组。`,
      });
    }
    if (card.basicWeakness) basic += count;
    if (!card.countsTowardDeckSize) continue;
    size += count;
    if (!allowed(card, rules.options)) {
      issues.push({
        en: `${card.name.en} is outside this investigator's deckbuilding options.`,
        zh: `${card.name.zh} 不在该调查员的组牌范围内。`,
      });
    }
  }
  if (size !== rules.deckSize) {
    issues.push({
      en: `Deck size is ${size}; ${investigator.name.en} needs ${rules.deckSize} cards, not counting requirements.`,
      zh: `计入张数的卡牌为 ${size} 张；${investigator.name.zh} 需要 ${rules.deckSize} 张（要求牌不计入）。`,
    });
  }
  for (const required of rules.required) {
    if ((counts.get(required) ?? 0) < 1) {
      const card = getCard(required);
      issues.push({
        en: `Missing required card ${card?.name.en ?? required}.`,
        zh: `缺少必须卡 ${card?.name.zh ?? required}。`,
      });
    }
  }
  if (basic !== 1) {
    issues.push({
      en: "Include exactly one basic weakness.",
      zh: "牌组必须正好包含一张基础弱点。",
    });
  }
  return issues;
}

export function deckAllows(investigatorId: string, cardId: string): boolean {
  const card = getCard(cardId);
  const investigator = getCard(investigatorId);
  if (!card || !investigator?.investigator) return false;
  if (card.deckOnly && card.deckOnly !== investigatorId) return false;
  return allowed(card, investigator.investigator.options);
}

function allowed(card: CardDef, options: { factions: Faction[]; min: number; max: number }[]): boolean {
  if (card.basicWeakness || card.signature || card.story || !card.countsTowardDeckSize) return true;
  const level = card.level ?? 0;
  return options.some((option) => option.factions.includes(card.faction) && level >= option.min && level <= option.max);
}

export function upgradeCost(before: SlotLine[], after: SlotLine[], investigatorId: string): { cost: number; issues: DeckIssue[] } {
  const issues = validateDeck(investigatorId, after);
  const prev = new Map(before.map((line) => [line.id, line.count]));
  const next = new Map(after.filter((line) => line.count > 0).map((line) => [line.id, line.count]));
  const titles = new Map<string, { removed: { level: number; n: number }[]; added: { level: number; n: number; story: boolean }[] }>();
  const touch = new Set<string>([...prev.keys(), ...next.keys()]);
  for (const id of touch) {
    const card = getCard(id);
    if (!card) continue;
    const delta = (next.get(id) ?? 0) - (prev.get(id) ?? 0);
    if (delta === 0) continue;
    const title = card.name.en;
    const bucket = titles.get(title) ?? { removed: [], added: [] };
    if (delta < 0) bucket.removed.push({ level: card.level ?? 0, n: -delta });
    if (delta > 0) bucket.added.push({ level: card.level ?? 0, n: delta, story: !!card.story });
    titles.set(title, bucket);
  }
  let cost = 0;
  for (const bucket of titles.values()) {
    const removed = bucket.removed.flatMap((entry) => Array.from({ length: entry.n }, () => entry.level));
    const added = bucket.added.flatMap((entry) => Array.from({ length: entry.n }, () => entry));
    removed.sort((a, b) => a - b);
    added.sort((a, b) => a.level - b.level);
    for (const card of added) {
      if (card.story) continue;
      const from = removed.length ? removed.shift()! : undefined;
      if (from === undefined) cost += Math.max(1, card.level);
      else cost += Math.max(0, card.level - from);
    }
  }
  return { cost, issues };
}

export function parseDeckJson(raw: string): { investigatorId?: string; slots: SlotLine[]; error?: DeckIssue } {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { slots: [], error: { en: "That is not valid JSON.", zh: "这不是有效的 JSON。" } };
  }
  if (!data || typeof data !== "object") {
    return { slots: [], error: { en: "Deck JSON must be an object.", zh: "牌组 JSON 必须是一个对象。" } };
  }
  const record = data as Record<string, unknown>;
  const investigatorId = stringField(record, "investigator_code", "investigator", "investigatorId");
  const slots: SlotLine[] = [];
  if (record.slots && typeof record.slots === "object" && !Array.isArray(record.slots)) {
    for (const [id, count] of Object.entries(record.slots as Record<string, unknown>)) {
      if (typeof count === "number" && count > 0) slots.push({ id, count });
    }
  } else if (Array.isArray(record.slots)) {
    for (const line of record.slots) {
      if (!line || typeof line !== "object") continue;
      const item = line as Record<string, unknown>;
      const id = String(item.id ?? item.code ?? "");
      const count = Number(item.count ?? item.quantity ?? 0);
      if (id && count > 0) slots.push({ id, count });
    }
  }
  if (Array.isArray(record.cards)) {
    for (const line of record.cards) {
      if (!line || typeof line !== "object") continue;
      const item = line as Record<string, unknown>;
      const id = String(item.code ?? item.id ?? "");
      const count = Number(item.quantity ?? item.count ?? 0);
      if (id && count > 0) slots.push({ id, count });
    }
  }
  return { investigatorId, slots };
}

function stringField(record: Record<string, unknown>, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value) return value;
  }
  return undefined;
}

export function collection(): CardDef[] {
  return allCards().filter((card) => card.type !== "investigator" && card.quantity > 0 && !card.encounterSet);
}

export function newCampaign(investigatorId: string, difficulty: CampaignState["difficulty"], deck: SlotLine[]): CampaignState {
  return {
    version: 1,
    difficulty,
    investigatorId,
    deck,
    physicalTrauma: 0,
    mentalTrauma: 0,
    unspentXp: 0,
    spentXp: 0,
    log: [],
    storyCards: [],
    scenarioIndex: 0,
    extraTokens: [],
    status: "ongoing",
    history: [],
  };
}

export function ensureCard(id: string): CardDef {
  return mustCard(id);
}
