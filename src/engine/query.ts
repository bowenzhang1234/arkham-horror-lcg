import type { CardDef, CardInst, GameState, InvState, L10n, Skill, SkillTestState, Slot } from "./model.ts";
import { getScenario, mustCard } from "./registry.ts";

export function cardDef(instOrId: CardInst | string): CardDef {
  const id = typeof instOrId === "string" ? instOrId : instOrId.defId;
  return mustCard(id);
}

export function inv(state: GameState, id?: string): InvState {
  const key = id ?? state.activeId;
  const investigator = state.investigators[key];
  if (!investigator) throw new Error(`No investigator ${key}`);
  return investigator;
}

export function alive(state: GameState): InvState[] {
  return state.order.map((id) => inv(state, id)).filter((p) => !p.defeated && !p.resigned);
}

export function inPlayEnemy(state: GameState, iid: string): boolean {
  const card = state.cards[iid];
  if (!card) return false;
  return cardDef(card).type === "enemy" && !!card.locationId && !state.victory.includes(iid);
}

export function enemiesAt(state: GameState, locationId: string): CardInst[] {
  return Object.values(state.cards).filter(
    (card) => cardDef(card).type === "enemy" && card.locationId === locationId && !state.victory.includes(card.iid),
  );
}

export function ghoulsAt(state: GameState, locationId: string): number {
  return enemiesAt(state, locationId).filter((card) => cardDef(card).traits.includes("Ghoul")).length;
}

export function traitCount(state: GameState, investigatorId: string, trait: string): number {
  const player = inv(state, investigatorId);
  return player.play.filter((iid) => cardDef(state.cards[iid]!).traits.includes(trait)).length;
}

export interface BonusLine {
  label: L10n;
  amount: number;
  /** Standing bonuses change the printed stat. The others apply only in the named window. */
  when: "always" | "investigate" | "fight" | "temp";
}

export function skillBreakdown(state: GameState, investigatorId: string, skill: Skill): { printed: number; total: number; lines: BonusLine[] } {
  const player = inv(state, investigatorId);
  const stats = cardDef(player.id).investigator!;
  const printed = stats.skills[skill];
  const lines: BonusLine[] = [];
  let running = printed;
  if (player.mindOverMatter && (skill === "combat" || skill === "agility")) {
    running = stats.skills.intellect;
    lines.push({ label: { en: "Mind over Matter", zh: "心胜于物" }, amount: running - printed, when: "always" });
  }
  const blank = player.play.some((iid) => cardDef(state.cards[iid]!).constants?.some((mod) => mod.blankInvestigator))
    || player.engaged.some((iid) => {
      const enemy = state.cards[iid];
      return enemy && cardDef(enemy).constants?.some((mod) => mod.blankInvestigator);
    });
  if (!blank) {
    for (const iid of player.play) {
      const def = cardDef(state.cards[iid]!);
      for (const mod of def.constants ?? []) {
        if (mod.amount === undefined || mod.skill === undefined) continue;
        if (mod.skill !== skill && mod.skill !== "all") continue;
        lines.push({ label: def.name, amount: mod.amount, when: mod.whileInvestigating ? "investigate" : "always" });
        if (!mod.whileInvestigating) running += mod.amount;
      }
      for (const ability of def.abilities) {
        const bonus = ability.fight?.skillBonus;
        if (bonus && (ability.fight?.skill ?? "combat") === skill) {
          lines.push({ label: def.name, amount: bonus, when: "fight" });
        }
      }
    }
  }
  for (const mod of player.mods) {
    if (mod.skill !== skill && mod.skill !== "all") continue;
    lines.push({ label: modSource(state, mod.id), amount: mod.amount, when: "temp" });
    running += mod.amount;
  }
  return { printed, total: running, lines };
}

function modSource(state: GameState, id: string): L10n {
  for (const card of Object.values(state.cards)) {
    const def = cardDef(card);
    if (def.abilities.some((ability) => ability.id === id) || def.id === id) return def.name;
  }
  return { en: "Modifier", zh: "修正" };
}

export function soakPool(state: GameState, investigatorId: string): { damage: number; horror: number } {
  const player = inv(state, investigatorId);
  let damage = 0;
  let horror = 0;
  for (const iid of player.play) {
    const card = state.cards[iid]!;
    const def = cardDef(card);
    if (def.health) damage += Math.max(0, def.health - (card.tokens.damage ?? 0));
    if (def.sanity) horror += Math.max(0, def.sanity - (card.tokens.horror ?? 0));
  }
  return { damage, horror };
}

export function usesLeft(state: GameState, investigatorId: string): { type: string; remaining: number; max: number }[] {
  const player = inv(state, investigatorId);
  const totals = new Map<string, { remaining: number; max: number }>();
  for (const iid of player.play) {
    const card = state.cards[iid]!;
    const uses = cardDef(card).uses;
    if (!uses) continue;
    const current = totals.get(uses.type) ?? { remaining: 0, max: 0 };
    current.remaining += card.tokens[uses.type] ?? 0;
    current.max += uses.amount;
    totals.set(uses.type, current);
  }
  return [...totals.entries()].map(([type, value]) => ({ type, ...value }));
}

export function skillValue(state: GameState, investigatorId: string, skill: Skill, test?: SkillTestState): number {
  const player = inv(state, investigatorId);
  const stats = cardDef(player.id).investigator!;
  let value = stats.skills[skill];
  if (player.mindOverMatter && (skill === "combat" || skill === "agility")) {
    value = stats.skills.intellect;
  }
  const blank = player.play.some((iid) => cardDef(state.cards[iid]!).constants?.some((mod) => mod.blankInvestigator))
    || player.engaged.some((iid) => {
      const enemy = state.cards[iid];
      return enemy && cardDef(enemy).constants?.some((mod) => mod.blankInvestigator);
    });
  if (!blank) {
    for (const iid of player.play) {
      const def = cardDef(state.cards[iid]!);
      for (const mod of def.constants ?? []) {
        if (mod.amount === undefined || mod.skill === undefined) continue;
        const matches = mod.skill === skill || mod.skill === "all";
        if (!matches) continue;
        if (mod.whileInvestigating) {
          if (test?.context.kind === "investigate") value += mod.amount;
        } else {
          value += mod.amount;
        }
      }
    }
  }
  for (const mod of player.mods) {
    if (mod.skill === skill || mod.skill === "all") value += mod.amount;
  }
  if (test && test.investigatorId === investigatorId) {
    for (const iid of test.committed) {
      const committed = state.cards[iid];
      if (!committed) continue;
      const icons = cardDef(committed).icons;
      value += icons[skill] ?? 0;
      value += icons.wild ?? 0;
    }
  }
  return value;
}

const SLOT_BASE: Record<Slot, number> = { hand: 2, arcane: 2, accessory: 1, body: 1, ally: 1, tarot: 0 };

/** Which action of the turn the investigator is on, as `current/max` (1/3 at a fresh 3-action turn). */
export function actionProgress(remaining: number, budget?: number): { current: number; max: number } {
  const granted = budget && budget > 0 ? budget : undefined;
  const max = Math.max(1, granted ?? Math.max(remaining, 3));
  if (!granted && remaining <= 0) return { current: 1, max: 3 };
  if (remaining <= 0) return { current: max, max };
  const spent = Math.max(0, max - remaining);
  return { current: Math.min(max, spent + 1), max };
}

export function slotLimit(state: GameState, investigatorId: string, slot: Slot): number {
  const player = inv(state, investigatorId);
  let limit = SLOT_BASE[slot];
  for (const iid of player.play) {
    for (const mod of cardDef(state.cards[iid]!).constants ?? []) {
      if (mod.extraSlot === slot) limit += 1;
    }
  }
  return limit;
}

export function slotsUsed(state: GameState, investigatorId: string, slot: Slot, ignore: string[] = []): number {
  const player = inv(state, investigatorId);
  return player.play.reduce((sum, iid) => {
    if (ignore.includes(iid)) return sum;
    const def = cardDef(state.cards[iid]!);
    if (slot === "hand") return sum + (def.slots.includes("hand") ? def.hands ?? 1 : 0);
    return sum + (def.slots.includes(slot) ? 1 : 0);
  }, 0);
}

export function slotTake(def: CardDef): Partial<Record<Slot, number>> {
  const take: Partial<Record<Slot, number>> = {};
  for (const slot of def.slots) {
    take[slot] = slot === "hand" ? def.hands ?? 1 : (take[slot] ?? 0) + 1;
  }
  return take;
}

export function slotsFit(state: GameState, investigatorId: string, def: CardDef): boolean {
  for (const [slot, count] of Object.entries(slotTake(def)) as [Slot, number][]) {
    if (slotsUsed(state, investigatorId, slot) + count > slotLimit(state, investigatorId, slot)) return false;
  }
  return true;
}

export function slotBlockers(state: GameState, investigatorId: string, def: CardDef): string[] {
  const wanted = new Set(Object.keys(slotTake(def)));
  return inv(state, investigatorId).play.filter((iid) => cardDef(state.cards[iid]!).slots.some((slot) => wanted.has(slot)));
}

export function doomTotal(state: GameState): number {
  let doom = state.doom;
  for (const card of Object.values(state.cards)) {
    doom += card.tokens.doom ?? 0;
  }
  return doom;
}

export function locationOf(state: GameState, investigatorId: string): string {
  return inv(state, investigatorId).locationId;
}

export function isEngaged(state: GameState, enemyIid: string): string | undefined {
  for (const player of Object.values(state.investigators)) {
    if (player.engaged.includes(enemyIid)) return player.id;
  }
  return undefined;
}

export function readyEnemiesEngaged(state: GameState, investigatorId: string): CardInst[] {
  return inv(state, investigatorId).engaged
    .map((iid) => state.cards[iid]!)
    .filter((card) => card && !card.exhausted);
}

export function hasKeyword(def: CardDef, keyword: string): boolean {
  return def.keywords.includes(keyword);
}

export function distanceMap(state: GameState, from: string): Record<string, number> {
  const dist: Record<string, number> = { [from]: 0 };
  const queue = [from];
  while (queue.length) {
    const current = queue.shift()!;
    const links = cardDef(current).location?.connections ?? [];
    for (const next of links) {
      if (!state.locations[next]?.inPlay) continue;
      if (dist[next] === undefined) {
        dist[next] = dist[current]! + 1;
        queue.push(next);
      }
    }
  }
  return dist;
}

export function connected(state: GameState, from: string): string[] {
  return (cardDef(from).location?.connections ?? []).filter((id) => state.locations[id]?.inPlay);
}

export function canEnter(state: GameState, locationId: string): boolean {
  const place = state.locations[locationId];
  if (!place?.inPlay) return false;
  const stats = cardDef(locationId).location;
  if (stats?.blockedUntilRevealed && !place.revealed) return false;
  return true;
}

export interface TestBreakdown {
  printed: number;
  committed: number;
  modifier: number;
  total: number;
  difficulty: number;
  success: boolean;
  autoFail: boolean;
  autoSuccess: boolean;
}

export function explainTest(state: GameState): TestBreakdown | null {
  const test = state.skillTest;
  if (!test?.token) return null;
  const printed = skillValue(state, test.investigatorId, test.skill) + (test.context.bonus ?? 0);
  const committed = test.base - printed;
  const token = test.token;
  const scenario = getScenario(state.scenarioId);
  const player = inv(state, test.investigatorId);
  const necronomicon = player.threat.some((iid) => cardDef(state.cards[iid]!).constants?.some((mod) => mod.elderIsAutofail));
  let autoFail = token.kind === "autofail" || (token.kind === "elderSign" && necronomicon);
  let modifier = test.success !== undefined ? test.modifier : 0;
  let autoSuccess = test.autoSuccess;
  if (test.success === undefined) {
    if (token.kind === "number") modifier = token.value;
    else if (token.kind === "elderSign" && !autoFail) {
      const elder = mustCard(test.investigatorId).investigator!.elder;
      if (elder === "clues") modifier = state.locations[player.locationId]?.clues ?? 0;
      if (elder === "horror") modifier = player.horror;
      if (elder === "skids") modifier = 2;
      if (elder === "wendy" && player.play.some((iid) => state.cards[iid]?.defId === "01014")) autoSuccess = true;
    } else if (token.kind !== "autofail" && token.kind !== "elderSign") {
      modifier = scenario.tokenModifier(state, token.kind, test.investigatorId).modifier;
    }
  }
  const total = printed + committed + modifier;
  const success = test.success ?? (autoSuccess || (!autoFail && total >= test.difficulty));
  return { printed, committed, modifier, total, difficulty: test.difficulty, success, autoFail, autoSuccess };
}
