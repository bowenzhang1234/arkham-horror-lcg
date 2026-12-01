import { buildChaosBag } from "./chaos.ts";
import type {
  Ability,
  CardInst,
  Command,
  Difficulty,
  GameState,
  InvState,
  L10n,
  ResolutionResult,
  Skill,
  SkillTestState,
  TokenKind,
} from "./model.ts";
import { cardDef, canEnter, connected, distanceMap, doomTotal, enemiesAt, hasKeyword, inv, isEngaged, readyEnemiesEngaged, skillValue, slotBlockers, slotsFit } from "./query.ts";
import { getScenario, mustCard } from "./registry.ts";
import { pickIndex, shuffle } from "./rng.ts";

export interface LegalAction {
  command: Command;
  label: L10n;
  group: "basic" | "card" | "special" | "choice";
  cardIid?: string;
}

const tx = (en: string, zh: string): L10n => ({ en, zh });

function say(state: GameState, en: string, zh: string, tone: GameState["log"][number]["tone"] = "info"): void {
  state.log.push({ id: ++state.nextId, en, zh, tone });
  if (state.log.length > 220) state.log.splice(0, state.log.length - 220);
}

function makeCard(state: GameState, defId: string): string {
  const iid = `${defId}#${++state.nextId}`;
  const def = mustCard(defId);
  const tokens: Record<string, number> = {};
  if (def.uses) tokens[def.uses.type] = def.uses.amount;
  state.cards[iid] = { iid, defId, exhausted: false, tokens, revealed: true, side: "front" };
  return iid;
}

function discardCard(state: GameState, iid: string, owner: string): void {
  const player = inv(state, owner);
  const def = cardDef(state.cards[iid]!);
  removeFrom(player.hand, iid);
  removeFrom(player.play, iid);
  removeFrom(player.threat, iid);
  const card = state.cards[iid]!;
  card.controller = undefined;
  card.exhausted = false;
  if (def.constants?.some((mod) => mod.eventsToDeck) && def.type === "event") {
    player.deck.push(iid);
    return;
  }
  const amulet = player.play.some((id) => cardDef(state.cards[id]!).constants?.some((mod) => mod.eventsToDeck));
  if (amulet && def.type === "event") {
    player.deck.push(iid);
    return;
  }
  player.discard.unshift(iid);
}

function removeFrom(list: string[], id: string): void {
  const index = list.indexOf(id);
  if (index >= 0) list.splice(index, 1);
}

function drawPlayer(state: GameState, id: string, n: number): void {
  const player = inv(state, id);
  for (let i = 0; i < n; i++) {
    const next = player.deck.pop();
    if (!next) {
      say(state, "The deck is empty. Take 1 horror.", "牌库已空，受到1点恐惧。", "bad");
      suffer(state, id, 0, 1, true);
      return;
    }
    player.hand.push(next);
    const def = cardDef(state.cards[next]!);
    say(state, `Drew ${def.name.en}.`, `抽到${def.name.zh}。`);
    if (def.basicWeakness || def.signature && def.type === "treachery" || def.abilities.some((a) => a.kind === "revelation" && def.type !== "asset")) {
      resolveRevelation(state, id, next);
    }
  }
}

function suffer(state: GameState, id: string, damage: number, horror: number, direct = false, attacker?: string): boolean {
  if (damage <= 0 && horror <= 0) return false;
  const player = inv(state, id);
  if (player.defeated) return true;
  const canSoak = !direct && soakAssets(state, id).length > 0 && state.autoAssign === "ask";
  if (canSoak) {
    state.soak = { investigatorId: id, damage, horror, attacker };
    return true;
  }
  applySuffer(state, id, damage, horror, attacker);
  return false;
}

function soakAssets(state: GameState, id: string): CardInst[] {
  return inv(state, id).play
    .map((iid) => state.cards[iid]!)
    .filter((card) => {
      const def = cardDef(card);
      const healthLeft = (def.health ?? 0) - (card.tokens.damage ?? 0);
      const sanityLeft = (def.sanity ?? 0) - (card.tokens.horror ?? 0);
      return healthLeft > 0 || sanityLeft > 0;
    });
}

function applySuffer(state: GameState, id: string, damage: number, horror: number, attacker?: string): void {
  const player = inv(state, id);
  if (damage) {
    player.damage += damage;
    say(state, `Took ${damage} damage.`, `受到${damage}点伤害。`, "bad");
  }
  if (horror) {
    player.horror += horror;
    say(state, `Took ${horror} horror.`, `受到${horror}点恐惧。`, "bad");
    const self = mustCard(id);
    if (self.abilities.some((ability) => ability.trigger === "afterHorrorPlaced")) {
      offerAbility(state, id, undefined, self.abilities.findIndex((ability) => ability.trigger === "afterHorrorPlaced"));
    }
  }
  if (attacker && damage > 0) {
    for (const iid of player.play) {
      const abilityIndex = cardDef(state.cards[iid]!).abilities.findIndex((ability) => ability.trigger === "assetDamagedByAttack");
      if (abilityIndex >= 0 && (state.cards[iid]!.tokens.damage ?? 0) > 0) {
        // Guard Dog keys off damage actually placed on it; direct investigator damage does not qualify.
      }
    }
  }
  checkDefeat(state, id);
}

function checkDefeat(state: GameState, id: string): void {
  const player = inv(state, id);
  const stats = mustCard(id).investigator!;
  if (player.defeated) return;
  if (player.damage >= stats.health) {
    player.defeated = "damage";
    player.killed = true;
    say(state, "Defeated by damage.", "因伤害被击败。", "bad");
  } else if (player.horror >= stats.sanity) {
    player.defeated = "horror";
    say(state, "Defeated by horror.", "因恐惧被击败。", "bad");
  }
  if (player.defeated) {
    player.actions = 0;
    if (aliveCount(state) === 0 && !state.resolution) finishNoResolution(state);
  }
}

function aliveCount(state: GameState): number {
  return state.order.filter((id) => {
    const player = inv(state, id);
    return !player.defeated && !player.resigned;
  }).length;
}

function assignPoint(state: GameState, assetIid: string | null, kind: "damage" | "horror"): void {
  const soak = state.soak;
  if (!soak) return;
  const player = inv(state, soak.investigatorId);
  if (assetIid) {
    const card = state.cards[assetIid];
    if (!card) return;
    const def = cardDef(card);
    card.tokens[kind] = (card.tokens[kind] ?? 0) + 1;
    const limit = kind === "damage" ? def.health ?? 0 : def.sanity ?? 0;
    if ((card.tokens.damage ?? 0) >= (def.health ?? 99) || (card.tokens.horror ?? 0) >= (def.sanity ?? 99)) {
      if ((def.health && (card.tokens.damage ?? 0) >= def.health) || (def.sanity && (card.tokens.horror ?? 0) >= def.sanity)) {
        say(state, `${def.name.en} is defeated.`, `${def.name.zh}被击败。`, "bad");
        removeFrom(player.play, assetIid);
        if (def.victory) state.victory.push(assetIid);
        else player.discard.unshift(assetIid);
      }
    }
    if (kind === "damage" && soak.attacker) {
      const dog = def.abilities.findIndex((ability) => ability.trigger === "assetDamagedByAttack");
      if (dog >= 0) runAbility(state, soak.investigatorId, assetIid, dog, soak.attacker);
    }
    void limit;
  } else if (kind === "damage") {
    player.damage += 1;
    if (player.damage) offerHorrorAbility(state, soak.investigatorId);
  } else {
    player.horror += 1;
    offerHorrorAbility(state, soak.investigatorId);
  }
  soak[kind] -= 1;
  if (soak.damage <= 0 && soak.horror <= 0) {
    state.soak = null;
    checkDefeat(state, player.id);
    resume(state);
  }
}

function offerHorrorAbility(state: GameState, id: string): void {
  const index = mustCard(id).abilities.findIndex((ability) => ability.trigger === "afterHorrorPlaced");
  if (index >= 0) offerAbility(state, id, undefined, index);
}

function offerAbility(state: GameState, investigatorId: string, cardIid: string | undefined, abilityIndex: number): void {
  const def = cardIid ? cardDef(state.cards[cardIid]!) : mustCard(investigatorId);
  const ability = def.abilities[abilityIndex];
  if (!ability || limitBlocked(state, investigatorId, ability)) return;
  const id = `${cardIid ?? "inv"}:${abilityIndex}`;
  if (state.reactions.some((offer) => offer.id === id)) return;
  state.reactions.push({ id, label: ability.label, cardIid, abilityIndex });
}

function limitBlocked(state: GameState, investigatorId: string, ability: Ability): boolean {
  if (!ability.limit) return false;
  const player = inv(state, investigatorId);
  const used = ability.limit.per === "game"
    ? player.flags[`limit:${ability.id}`] ?? 0
    : player.limits[ability.id] ?? 0;
  return used >= ability.limit.n;
}

function markLimit(state: GameState, investigatorId: string, ability: Ability): void {
  if (!ability.limit) return;
  const player = inv(state, investigatorId);
  if (ability.limit.per === "game") {
    const key = `limit:${ability.id}`;
    player.flags[key] = (player.flags[key] ?? 0) + 1;
    return;
  }
  player.limits[ability.id] = (player.limits[ability.id] ?? 0) + 1;
}

function discoverClues(state: GameState, id: string, n: number): void {
  const player = inv(state, id);
  const place = state.locations[player.locationId];
  if (!place) return;
  const amount = Math.min(n, place.clues);
  if (amount <= 0) {
    say(state, "No clues left here.", "此地已经没有线索。");
    return;
  }
  let gained = amount;
  const cover = player.threat.map((iid) => state.cards[iid]!).find((card) => cardDef(card).abilities.some((ability) => ability.effect === "coverUp"));
  if (cover) {
    const absorbed = Math.min(gained, cover.tokens.clues ?? 0);
    cover.tokens.clues = (cover.tokens.clues ?? 0) - absorbed;
    gained -= absorbed;
    if (absorbed) say(state, `Cover Up swallowed ${absorbed} clue(s).`, `掩盖罪证吞掉了${absorbed}个线索。`, "bad");
  }
  place.clues -= amount;
  player.clues += gained;
  if (gained) say(state, `Discovered ${gained} clue(s).`, `发现了${gained}个线索。`, "good");
}

function spawnEnemy(state: GameState, iid: string, investigatorId: string): void {
  const card = state.cards[iid]!;
  const def = cardDef(card);
  const spawnAt = state.spawnRedirect[def.id] ?? def.spawn;
  if (spawnAt === "empty") {
    const open = Object.keys(state.locations).filter((id) => state.locations[id]?.inPlay && enemiesAt(state, id).length === 0);
    const dest = open[0] ?? Object.keys(state.locations).find((id) => state.locations[id]?.inPlay);
    if (!dest) {
      state.encounterDiscard.push(iid);
      return;
    }
    card.locationId = dest;
    say(state, `${def.name.en} spawns at an empty location.`, `${def.name.zh}生成在一处空地点。`, "mythos");
    if (def.abilities.some((ability) => ability.effect === "doomOnSpawn")) card.tokens.doom = (card.tokens.doom ?? 0) + 1;
    engageAt(state, dest);
    return;
  }
  if (spawnAt) {
    const place = state.locations[spawnAt];
    if (!place?.inPlay) {
      state.setAside.push(iid);
      say(state, `${def.name.en} is set aside until its location appears.`, `${def.name.zh}被放在一边，直到其地点入场。`);
      return;
    }
    card.locationId = spawnAt;
    say(state, `${def.name.en} spawns at ${mustCard(spawnAt).name.en}.`, `${def.name.zh}在${mustCard(spawnAt).name.zh}出现。`, "mythos");
    engageAt(state, spawnAt);
    return;
  }
  const prey = preyInvestigator(state, def, investigatorId);
  card.locationId = inv(state, prey).locationId;
  engageEnemy(state, prey, iid);
  say(state, `${def.name.en} engages you.`, `${def.name.zh}与你交战。`, "mythos");
}

function preyInvestigator(state: GameState, def: ReturnType<typeof cardDef>, fallback: string): string {
  const aliveIds = state.order.filter((id) => !inv(state, id).defeated && !inv(state, id).resigned);
  if (def.enemy?.prey === "bearer") return fallback;
  if (aliveIds.length <= 1) return aliveIds[0] ?? fallback;
  if (def.enemy?.prey === "lowestHealth") {
    return aliveIds.slice().sort((a, b) => {
      const sa = mustCard(a).investigator!;
      const sb = mustCard(b).investigator!;
      return sa.health - inv(state, a).damage - (sb.health - inv(state, b).damage);
    })[0]!;
  }
  return aliveIds.slice().sort((a, b) => mustCard(b).investigator!.skills.combat - mustCard(a).investigator!.skills.combat)[0]!;
}

function engageEnemy(state: GameState, investigatorId: string, enemyIid: string): void {
  for (const player of Object.values(state.investigators)) removeFrom(player.engaged, enemyIid);
  const player = inv(state, investigatorId);
  player.engaged.push(enemyIid);
  const card = state.cards[enemyIid]!;
  card.locationId = player.locationId;
}

function engageAt(state: GameState, locationId: string): void {
  const people = state.order.filter((id) => inv(state, id).locationId === locationId && !inv(state, id).defeated);
  if (!people.length) return;
  for (const enemy of enemiesAt(state, locationId)) {
    const def = cardDef(enemy);
    if (enemy.exhausted || hasKeyword(def, "aloof") || isEngaged(state, enemy.iid)) continue;
    engageEnemy(state, preyInvestigator(state, def, people[0]!), enemy.iid);
  }
}

function drawEncounter(state: GameState, investigatorId: string): void {
  if (state.encounterDeck.length === 0) {
    const shuffled = shuffle(state.encounterDiscard, state.rng);
    state.rng = shuffled.rng;
    state.encounterDeck = shuffled.items;
    state.encounterDiscard = [];
    say(state, "The encounter discard is shuffled back in.", "遭遇弃牌堆洗回遭遇牌库。", "mythos");
  }
  const iid = state.encounterDeck.pop();
  if (!iid) return;
  const def = cardDef(state.cards[iid]!);
  say(state, `Encounter: ${def.name.en}.`, `遭遇：${def.name.zh}。`, "mythos");
  if (def.type === "enemy") spawnEnemy(state, iid, investigatorId);
  else resolveRevelation(state, investigatorId, iid);
  if (hasKeyword(def, "surge") && !state.skillTest && !state.pending && !state.soak) drawEncounter(state, investigatorId);
}

function resolveRevelation(state: GameState, investigatorId: string, iid: string): void {
  const def = cardDef(state.cards[iid]!);
  const player = inv(state, investigatorId);
  for (const ability of def.abilities) {
    if (ability.kind !== "revelation" && ability.kind !== "forced") continue;
    if (ability.effect === "threat") {
      player.threat.push(iid);
      state.cards[iid]!.controller = investigatorId;
      if (ability.params?.clues) state.cards[iid]!.tokens.clues = Number(ability.params.clues);
      if (ability.params?.horror) state.cards[iid]!.tokens.horror = Number(ability.params.horror);
    } else if (ability.effect === "discard") {
      player.discard.unshift(iid);
    } else if (ability.effect === "test") {
      player.discard.unshift(iid);
      beginTest(state, investigatorId, {
        skill: ability.test!.skill,
        difficulty: ability.test!.difficulty,
        bonus: 0,
        damage: 0,
        context: { kind: "treachery", failPerPoint: ability.test!.failPerPoint, sourceDef: def.id, onFail: ability.test!.failEffect, onSuccess: ability.test!.successEffect },
      });
    } else if (ability.effect === "doom") {
      state.doom += Number(ability.params?.n ?? 1);
      player.discard.unshift(iid);
      say(state, "Doom creeps forward.", "毁灭标记向前推进。", "mythos");
      checkAgenda(state);
    } else if (ability.effect === "attachFog") {
      const here = player.locationId;
      if (Object.values(state.cards).some((card) => card.attachedTo === here && cardDef(card).id === def.id)) {
        player.discard.unshift(iid);
      } else {
        state.cards[iid]!.attachedTo = here;
        state.cards[iid]!.locationId = here;
        say(state, "Fog thickens this place.", "雾气笼罩了这个地点。", "mythos");
      }
    } else if (ability.effect === "custom") {
      runCustom(state, investigatorId, iid, String(ability.params?.id ?? ""));
    } else if (ability.effect === "lockDoor") {
      const ranked = Object.entries(state.locations)
        .filter((entry) => entry[1].inPlay)
        .sort((a, b) => b[1].clues - a[1].clues);
      const target = ranked.find((entry) => !Object.values(state.cards).some((card) => card.attachedTo === entry[0] && cardDef(card).abilities.some((item) => item.effect === "lockDoor")));
      if (!target) player.discard.unshift(iid);
      else {
        state.cards[iid]!.attachedTo = target[0];
        state.cards[iid]!.locationId = target[0];
        say(state, "A locked door seals the clues.", "一扇上锁的门封住了线索。", "mythos");
      }
    } else if (ability.effect === "huntingShadow") {
      player.discard.unshift(iid);
      state.pending = {
        id: "hunting-shadow",
        prompt: tx("A shadow hunts you. Spend 1 clue, or take 2 damage.", "鬼影追来。花费1个线索，或受到2点伤害。"),
        options: [
          { id: "clue", label: tx("Spend 1 clue", "花费1个线索") },
          { id: "damage", label: tx("Take 2 damage", "受到2点伤害") },
        ],
      };
    } else if (ability.effect === "falseLead") {
      player.discard.unshift(iid);
      if (player.clues <= 0) {
        say(state, "The false lead surges.", "错误指示引发连锁。", "mythos");
        drawEncounter(state, investigatorId);
      } else {
        beginTest(state, investigatorId, {
          skill: "intellect",
          difficulty: 4,
          bonus: 0,
          damage: 0,
          context: { kind: "treachery", bonus: 0, onFail: "dropClues" },
        });
      }
    } else if (ability.effect === "scenario") {
      getScenario(state.scenarioId).onAbility?.(state, String(ability.params?.id ?? def.id), investigatorId);
      if (!state.skillTest && !state.pending) player.discard.unshift(iid);
    }
  }
  if (!def.abilities.length) player.discard.unshift(iid);
}

function beginTest(
  state: GameState,
  investigatorId: string,
  spec: { skill: Skill; difficulty: number; bonus: number; damage: number; context: SkillTestState["context"]; sourceIid?: string },
): void {
  const base = skillValue(state, investigatorId, spec.skill) + spec.bonus;
  state.skillTest = {
    id: `test-${++state.nextId}`,
    investigatorId,
    skill: spec.skill,
    difficulty: spec.difficulty,
    base,
    committed: [],
    modifier: 0,
    margin: 0,
    context: spec.context,
    step: "commit",
    damage: spec.damage,
    horrorOnFail: 0,
    sourceIid: spec.sourceIid,
    autoSuccess: false,
  };
  say(
    state,
    `Skill test: ${spec.skill} (${base}) vs ${spec.difficulty}. Commit cards, then draw.`,
    `技能检定：${skillZh(spec.skill)}（当前 ${base}）对难度 ${spec.difficulty}。可投入卡牌，然后抽取混乱标记。`,
    "test",
  );
}

function skillZh(skill: Skill): string {
  return { willpower: "意志", intellect: "智力", combat: "战斗", agility: "敏捷" }[skill];
}

function drawToken(state: GameState): void {
  const test = state.skillTest;
  if (!test) return;
  test.base = printedAndMods(state, test);
  const queued = state.tokenQueue.shift();
  let index = -1;
  if (queued) index = state.chaosBag.findIndex((token) => token.kind === queued);
  if (index < 0) {
    const roll = pickIndex(state.chaosBag.length, state.rng);
    state.rng = roll.rng;
    index = roll.index;
  }
  const token = state.chaosBag.splice(index, 1)[0];
  if (!token) return;
  test.token = token;
  test.step = "revealed";
  say(state, `Chaos token: ${labelToken(token)}.`, `混乱标记：${labelToken(token, "zh")}。`, "test");
  collectReactions(state, "revealChaosToken");
  if (state.reactions.length && state.autoAssign === "ask") return;
  state.reactions = [];
  if (state.autoAssign === "ask") return;
  lockToken(state);
}

function printedAndMods(state: GameState, test: SkillTestState): number {
  return skillValue(state, test.investigatorId, test.skill, test) + (test.context.bonus ?? 0);
}

function labelToken(token: { kind: TokenKind; value: number }, lang: "en" | "zh" = "en"): string {
  if (token.kind === "number") return token.value > 0 ? `+${token.value}` : `${token.value}`;
  const map = {
    skull: ["Skull", "头骨"],
    cultist: ["Cultist", "异教徒"],
    tablet: ["Tablet", "石板"],
    elderThing: ["Elder Thing", "古神眷属"],
    autofail: ["Autofail", "自动失败"],
    elderSign: ["Elder Sign", "远古印记"],
    number: ["0", "0"],
  } as const;
  return lang === "zh" ? map[token.kind][1] : map[token.kind][0];
}

function lockToken(state: GameState): void {
  const test = state.skillTest;
  if (!test?.token) return;
  const scenario = getScenario(state.scenarioId);
  const token = test.token;
  const necronomicon = inv(state, test.investigatorId).threat.some((iid) => cardDef(state.cards[iid]!).constants?.some((mod) => mod.elderIsAutofail));
  let autoFail = token.kind === "autofail" || (token.kind === "elderSign" && necronomicon);
  let modifier = 0;
  let autoSuccess = false;
  if (token.kind === "number") modifier = token.value;
  else if (token.kind === "elderSign" && !autoFail) {
    const elder = mustCard(test.investigatorId).investigator!.elder;
    const player = inv(state, test.investigatorId);
    if (elder === "clues") modifier = state.locations[player.locationId]?.clues ?? 0;
    if (elder === "horror") modifier = player.horror;
    if (elder === "skids") modifier = 2;
    if (elder === "daisy" || elder === "wendy") modifier = 0;
    const amulet = player.play.some((iid) => state.cards[iid]?.defId === "01014");
    if (elder === "wendy" && amulet) autoSuccess = true;
    test.context.onSuccess = elder === "daisy" ? "daisyElder" : elder === "skids" ? "skidsElder" : test.context.onSuccess;
  } else if (token.kind !== "autofail" && token.kind !== "elderSign") {
    const outcome = scenario.tokenModifier(state, token.kind, test.investigatorId);
    modifier = outcome.modifier;
    if (outcome.revealAnother) {
      const roll = pickIndex(Math.max(1, state.chaosBag.length), state.rng);
      state.rng = roll.rng;
      const extra = state.chaosBag.splice(roll.index, 1)[0];
      if (extra) {
        test.extraToken = extra;
        say(state, `Another token: ${labelToken(extra)}.`, `额外标记：${labelToken(extra, "zh")}。`, "test");
        if (extra.kind === "autofail") autoFail = true;
        else if (extra.kind === "number") modifier += extra.value;
        else if (extra.kind !== "elderSign") modifier += scenario.tokenModifier(state, extra.kind, test.investigatorId).modifier;
      }
    }
  }
  test.modifier = modifier;
  const total = test.base + modifier;
  test.autoSuccess = autoSuccess;
  test.success = autoSuccess || (!autoFail && total >= test.difficulty);
  test.margin = test.success ? total - test.difficulty : Math.max(0, test.difficulty - total);
  if (!test.success) {
    collectReactions(state, "wouldFail");
    if (state.reactions.length && state.autoAssign === "ask") {
      test.step = "wouldFail";
      return;
    }
    state.reactions = [];
  }
  resolveTest(state);
}

function resolveTest(state: GameState): void {
  const test = state.skillTest;
  if (!test) return;
  const player = inv(state, test.investigatorId);
  const scenario = getScenario(state.scenarioId);
  say(
    state,
    test.success ? `Success by ${test.margin}.` : `Failure by ${test.margin}.`,
    test.success ? `成功，超出 ${test.margin} 点。` : `失败，差了 ${test.margin} 点。`,
    test.success ? "good" : "bad",
  );
  for (const iid of test.committed) {
    const def = cardDef(state.cards[iid]!);
    for (const ability of def.abilities) {
      if (ability.kind !== "reaction" || ability.trigger !== "afterSuccessInvestigate") continue;
    }
    if (test.success && def.abilities.some((ability) => ability.effect === "drawIfSuccess")) drawPlayer(state, player.id, 1);
    if (test.success && def.abilities.some((ability) => ability.effect === "extraDamage")) test.damage += 1;
    if (test.success && test.context.kind === "investigate" && def.abilities.some((ability) => ability.effect === "extraClue")) {
      test.context.extraClues = (test.context.extraClues ?? 0) + 1;
    }
    if (test.success && def.abilities.some((ability) => ability.effect === "healHorrorSuccess")) {
      player.horror = Math.max(0, player.horror - 1);
    }
    const opportunist = def.abilities.find((ability) => ability.effect === "returnIfSucceedBy");
    if (test.success && opportunist && test.margin >= Number(opportunist.params?.n ?? 3)) {
      player.hand.push(iid);
      say(state, `${def.name.en} returns to your hand.`, `${def.name.zh}回到你的手牌。`, "good");
      continue;
    }
    discardCard(state, iid, player.id);
  }
  if (test.token) state.chaosBag.push(test.token);
  if (test.extraToken) state.chaosBag.push(test.extraToken);
  if (test.success) {
    if (test.context.kind === "fight" && test.context.enemyIid) {
      const enemy = state.cards[test.context.enemyIid];
      if (enemy) {
        let damage = test.damage;
        if (test.context.marginDamage) {
          damage = Math.min(test.context.marginDamage.max, Math.max(test.context.marginDamage.min, test.margin));
        }
        enemy.tokens.damage = (enemy.tokens.damage ?? 0) + damage;
        say(state, `Dealt ${damage} damage.`, `造成${damage}点伤害。`, "good");
        const def = cardDef(enemy);
        const health = (def.enemy?.health ?? 1) * (def.enemy?.perInvestigator ? state.order.length : 1);
        if ((enemy.tokens.damage ?? 0) >= health) defeatEnemy(state, enemy.iid, player.id);
        else if (test.context.kind === "fight") {
          /* still in play */
        }
      }
    } else if (test.context.kind === "investigate") {
      if (test.context.insteadResources) {
        player.resources += test.context.insteadResources;
        say(state, `Gained ${test.context.insteadResources} resources.`, `获得${test.context.insteadResources}资源。`, "good");
      } else discoverClues(state, player.id, 1 + (test.context.extraClues ?? 0));
      collectReactions(state, "afterSuccessInvestigate");
    } else if (test.context.kind === "evade" && test.context.enemyIid) {
      const enemy = state.cards[test.context.enemyIid];
      if (enemy) {
        enemy.exhausted = true;
        removeFrom(player.engaged, enemy.iid);
        say(state, "You slip away. The enemy exhausts.", "你脱身了，敌人横置。", "good");
        if (cardDef(enemy).abilities.some((ability) => ability.effect === "victoryOnEvade")) {
          state.victory.push(enemy.iid);
          enemy.locationId = undefined;
          say(state, `${cardDef(enemy).name.en} is questioned and set aside as a victory.`, `${cardDef(enemy).name.zh}被盘问后进入胜利区。`, "good");
          getScenario(state.scenarioId).onEnemyDefeated?.(state, enemy.iid);
        }
        if (test.context.onSuccess === "damageEvade") {
          enemy.tokens.damage = (enemy.tokens.damage ?? 0) + 1;
        }
      }
    } else if (test.context.onSuccess === "parleyLita") {
      runCustom(state, player.id, test.sourceIid, "takeLita");
    }
    if (test.context.onSuccess === "unlockDoor" && test.sourceIid) {
      const door = state.cards[test.sourceIid];
      if (door) {
        door.attachedTo = undefined;
        door.locationId = undefined;
        state.encounterDiscard.push(door.iid);
        say(state, "The lock gives way.", "锁开了。", "good");
      }
    }
    if (test.context.onSuccess === "ritualClue") {
      state.flags.ritualClues = Number(state.flags.ritualClues ?? 0) + 1;
      getScenario(state.scenarioId).onAbility?.(state, "ritualClue", player.id);
    }
    if (test.context.onSuccess === "discardFrozen") {
      const frozen = player.threat.find((iid) => state.cards[iid]?.defId === "01164");
      if (frozen) {
        removeFrom(player.threat, frozen);
        player.discard.unshift(frozen);
        say(state, "You shake off the fear.", "你挣脱了恐惧。", "good");
      }
    }
    if (test.context.onSuccess === "daisyElder") {
      const tomes = player.play.filter((iid) => cardDef(state.cards[iid]!).traits.includes("Tome")).length;
      if (tomes) drawPlayer(state, player.id, tomes);
    }
    if (test.context.onSuccess === "skidsElder") {
      player.resources += 2;
      say(state, "The elder sign pays out 2 resources.", "远古印记带来2点资源。", "good");
    }
  } else if (test.context.kind === "fight" && test.context.enemyIid) {
    const enemy = state.cards[test.context.enemyIid];
    const def = enemy ? cardDef(enemy) : undefined;
    if (enemy && def && hasKeyword(def, "retaliate") && !enemy.exhausted) {
      say(state, `${def.name.en} retaliates.`, `${def.name.zh}反击。`, "bad");
      suffer(state, player.id, def.enemy?.damage ?? 0, def.enemy?.horror ?? 0, false, enemy.iid);
    }
  }
  if (!test.success && test.context.onFail === "dropClues") {
      const dropped = Math.min(player.clues, test.margin);
      player.clues -= dropped;
      const place = state.locations[player.locationId];
      if (place) place.clues += dropped;
      if (dropped) say(state, `${dropped} clue(s) slip back onto the location.`, `${dropped}个线索落回地点上。`, "bad");
    }
    if (!test.success && test.context.failPerPoint === "damage") suffer(state, player.id, test.margin, 0, false);
  if (!test.success && test.context.failPerPoint === "horror") suffer(state, player.id, 0, test.margin, false);
  if (!test.success && test.context.onFail === "discardAssetOr2") {
    const assets = player.play;
    if (!assets.length) suffer(state, player.id, 2, 0, false);
    else {
      state.pending = {
        id: "cryptChill",
        prompt: tx("Choose an asset to discard, or the chill bites for 2 damage.", "选择一张支援弃掉，否则寒风造成2点伤害。"),
        options: [
          ...assets.map((iid) => ({ id: iid, label: cardDef(state.cards[iid]!).name })),
          { id: "damage", label: tx("Take 2 damage", "受到2点伤害") },
        ],
      };
    }
  }
  if (test.token) scenario.afterToken(state, test.token.kind, player.id, !!test.success);
  if (!test.success) collectReactions(state, "afterFail");
  const bad = test.token && ["skull", "cultist", "tablet", "elderThing", "autofail"].includes(test.token.kind);
  if (bad && test.context.horrorOnBad) suffer(state, player.id, 0, test.context.horrorOnBad, false);
  if (bad && test.context.discardSourceOnBad && test.sourceIid && player.play.includes(test.sourceIid)) {
    say(state, "The weapon snaps.", "武器损毁了。", "bad");
    removeFrom(player.play, test.sourceIid);
    player.discard.unshift(test.sourceIid);
  }
  player.mods = player.mods.filter((mod) => mod.until !== "test");
  if (test.sourceIid && state.cards[test.sourceIid] && cardDef(state.cards[test.sourceIid]!).type === "event") {
    discardCard(state, test.sourceIid, player.id);
  }
  state.skillTest = null;
  if (state.pending || state.soak || state.reactions.length) {
    state.continuing = "afterTest";
    return;
  }
  afterTest(state);
}

function afterTest(state: GameState): void {
  state.continuing = "none";
  if (state.drawQueue.length && !state.skillTest && !state.pending && !state.soak) {
    const next = state.drawQueue.shift()!;
    drawEncounter(state, next);
    checkAgenda(state);
    if (!state.skillTest && !state.pending && !state.soak) afterTest(state);
    return;
  }
  if (state.phase === "mythos" && !state.drawQueue.length && !state.skillTest && !state.pending) beginTurn(state);
}

function defeatEnemy(state: GameState, enemyIid: string, investigatorId: string): void {
  const card = state.cards[enemyIid]!;
  const def = cardDef(card);
  for (const player of Object.values(state.investigators)) removeFrom(player.engaged, enemyIid);
  card.locationId = undefined;
  if (def.victory || def.enemy) {
    if (def.victory) {
      state.victory.push(enemyIid);
      say(state, `${def.name.en} is defeated (victory ${def.victory}).`, `${def.name.zh}被击败（胜利点 ${def.victory}）。`, "good");
    } else {
      state.encounterDiscard.push(enemyIid);
      say(state, `${def.name.en} is defeated.`, `${def.name.zh}被击败。`, "good");
    }
  }
  const index = mustCard(investigatorId).abilities.findIndex((ability) => ability.trigger === "afterDefeatEnemy");
  if (index >= 0 && !limitBlocked(state, investigatorId, mustCard(investigatorId).abilities[index]!)) {
    offerAbility(state, investigatorId, undefined, index);
  }
  getScenario(state.scenarioId).onEnemyDefeated?.(state, enemyIid);
}

function checkAgenda(state: GameState): void {
  const agendaId = state.agenda[state.agendaIndex];
  if (!agendaId || state.resolution) return;
  const threshold = mustCard(agendaId).agendaDoom ?? 99;
  if (doomTotal(state) < threshold) return;
  say(state, "The agenda advances.", "密谋推进了。", "mythos");
  state.doom = 0;
  getScenario(state.scenarioId).onAgenda(state, agendaId);
  if (!state.pending && !state.resolution && state.agendaIndex < state.agenda.length - 1) state.agendaIndex += 1;
}

function spendAct(state: GameState): void {
  const scenario = getScenario(state.scenarioId);
  const gate = scenario.canSpendAct(state);
  if (!gate.ok) return;
  const player = inv(state);
  if (player.clues < gate.cost) return;
  player.clues -= gate.cost;
  const actId = state.act[state.actIndex]!;
  say(state, "The act advances.", "场景推进了。", "good");
  scenario.onAct(state, actId);
  if (state.actIndex < state.act.length - 1) state.actIndex += 1;
}

function enemyPhase(state: GameState): void {
  state.phase = "enemy";
  say(state, "Enemy phase.", "敌人阶段。", "mythos");
  const hunters = Object.values(state.cards).filter((card) => {
    const def = cardDef(card);
    return def.type === "enemy" && hasKeyword(def, "hunter") && card.locationId && !card.exhausted && !isEngaged(state, card.iid);
  });
  for (const enemy of hunters) {
    const step = stepToward(state, enemy.locationId!, enemy);
    if (!step || step === enemy.locationId) continue;
    enemy.locationId = step;
    say(state, `${cardDef(enemy).name.en} hunts toward ${mustCard(step).name.en}.`, `${cardDef(enemy).name.zh}向${mustCard(step).name.zh}猎行。`, "mythos");
    engageAt(state, step);
  }
  engageEverywhere(state);
  state.attackQueue = [];
  for (const id of state.order) {
    const player = inv(state, id);
    if (player.defeated || player.resigned) continue;
    for (const enemyIid of player.engaged) {
      const enemy = state.cards[enemyIid];
      if (enemy && !enemy.exhausted) state.attackQueue.push({ enemyIid, investigatorId: id, kind: "phase" });
    }
  }
  resolveAttacks(state);
}

function engageEverywhere(state: GameState): void {
  for (const id of Object.keys(state.locations)) {
    if (state.locations[id]?.inPlay) engageAt(state, id);
  }
}

function stepToward(state: GameState, from: string, enemy: CardInst): string | undefined {
  const people = state.order.filter((id) => !inv(state, id).defeated && !inv(state, id).resigned);
  if (!people.length) return undefined;
  const def = cardDef(enemy);
  const target = preyInvestigator(state, def, people[0]!);
  const goal = inv(state, target).locationId;
  const dist = distanceMap(state, goal);
  let best: string | undefined;
  let bestDist = dist[from] ?? 99;
  for (const next of connected(state, from)) {
    const d = dist[next];
    if (d === undefined) continue;
    if (d < bestDist) {
      best = next;
      bestDist = d;
    }
  }
  return best;
}

function resolveAttacks(state: GameState): void {
  if (state.soak || state.pending || state.skillTest) return;
  const next = state.attackQueue.shift();
  if (!next) {
    if (state.queuedAction && state.phase !== "enemy") {
      const action = state.queuedAction;
      state.queuedAction = null;
      const actor = inv(state);
      if (!actor.defeated) perform(state, action, actor);
      return;
    }
    if (state.phase === "enemy") {
      getScenario(state.scenarioId).endOfEnemy?.(state);
      if (!state.resolution) upkeep(state);
    }
    return;
  }
  const enemy = state.cards[next.enemyIid];
  const player = state.investigators[next.investigatorId];
  if (!enemy || !player || player.defeated || enemy.exhausted) {
    resolveAttacks(state);
    return;
  }
  const def = cardDef(enemy);
  say(state, `${def.name.en} attacks.`, `${def.name.zh}发动攻击。`, "bad");
  collectReactions(state, "enemyAttacks");
  if (state.reactions.length && state.autoAssign === "ask") {
    state.attackQueue.unshift(next);
    state.continuing = "enemyPhase";
    return;
  }
  state.reactions = [];
  const paused = suffer(state, player.id, def.enemy?.damage ?? 0, def.enemy?.horror ?? 0, false, enemy.iid);
  if (def.abilities.some((ability) => ability.effect === "doomOnAttack")) {
    state.doom += 1;
    checkAgenda(state);
  }
  if (def.abilities.some((ability) => ability.effect === "healOnAttack")) {
    enemy.tokens.damage = Math.max(0, (enemy.tokens.damage ?? 0) - 1);
  }
  if (paused) {
    state.continuing = "enemyPhase";
    return;
  }
  resolveAttacks(state);
}

function upkeep(state: GameState): void {
  if (state.resolution) return;
  state.phase = "upkeep";
  say(state, "Upkeep.", "维持阶段。");
  for (const card of Object.values(state.cards)) card.exhausted = false;
  for (const player of Object.values(state.investigators)) {
    player.limits = {};
    delete player.flags.taxThisRound;
    player.mods = player.mods.filter((mod) => mod.until === "round");
  }
  engageEverywhere(state);
  for (const id of state.order) {
    const player = inv(state, id);
    if (player.defeated || player.resigned) continue;
    drawPlayer(state, id, 1);
    player.resources += 1;
    say(state, "Drew 1 card and gained 1 resource.", "抽取1张牌并获得1资源。");
  }
  const over = state.order.find((id) => inv(state, id).hand.length > 8 && !inv(state, id).defeated);
  if (over && state.autoAssign === "ask") {
    state.pending = {
      id: "handSize",
      prompt: tx("Discard down to 8 cards.", "将手牌弃到8张。"),
      options: inv(state, over).hand.map((iid) => ({ id: iid, label: cardDef(state.cards[iid]!).name })),
    };
    state.continuing = "upkeep";
    return;
  }
  for (const id of state.order) {
    const player = inv(state, id);
    while (player.hand.length > 8) {
      const iid = player.hand.pop()!;
      discardCard(state, iid, id);
    }
  }
  roundEnd(state);
}

function roundEnd(state: GameState): void {
  state.phase = "roundEnd";
  for (const player of Object.values(state.investigators)) {
    player.threat = player.threat.filter((iid) => {
      const def = cardDef(state.cards[iid]!);
      if (def.abilities.some((ability) => ability.effect === "discardEndRound")) {
        player.discard.unshift(iid);
        say(state, `${def.name.en} fades.`, `${def.name.zh}消散了。`);
        return false;
      }
      return true;
    });
    player.mods = [];
    player.mindOverMatter = false;
  }
  getScenario(state.scenarioId).endOfRound?.(state);
  checkAgenda(state);
  if (state.resolution || state.pending) return;
  const gate = getScenario(state.scenarioId).canSpendAct(state);
  if (gate.window === "roundEnd" && gate.ok && inv(state).clues >= gate.cost && state.autoAssign === "ask") {
    state.pending = {
      id: "spendAct",
      prompt: tx(`Spend ${gate.cost} clues to advance the act?`, `花费${gate.cost}个线索推进场景？`),
      options: [
        { id: "yes", label: tx("Advance", "推进") },
        { id: "no", label: tx("Not yet", "暂不") },
      ],
    };
    return;
  }
  nextRound(state);
}

function nextRound(state: GameState): void {
  state.round += 1;
  state.phase = "mythos";
  if (state.round === 1) {
    beginTurn(state);
    return;
  }
  say(state, `Round ${state.round}: mythos phase.`, `第 ${state.round} 轮：神话阶段。`, "mythos");
  state.doom += 1;
  checkAgenda(state);
  if (state.resolution || state.pending) return;
  state.drawQueue = state.order.filter((id) => !inv(state, id).defeated && !inv(state, id).resigned);
  afterTest(state);
}

function gainActions(player: InvState, count: number): void {
  if (count <= 0) return;
  const budget = player.actionBudget ?? player.actions;
  player.actions += count;
  player.actionBudget = budget + count;
}

function beginTurn(state: GameState): void {
  if (state.round > 1) {
    for (const enemy of Object.values(state.cards)) {
      if (!enemy.locationId) continue;
      if (cardDef(enemy).abilities.some((ability) => ability.effect === "doomEachMythos")) {
        enemy.tokens.doom = (enemy.tokens.doom ?? 0) + 1;
      }
    }
    checkAgenda(state);
  }
  const id = state.order.find((investigatorId) => !inv(state, investigatorId).defeated && !inv(state, investigatorId).resigned);
  if (!id) {
    finishNoResolution(state);
    return;
  }
  state.phase = "investigation";
  state.activeId = id;
  const player = inv(state, id);
  let actions = 3;
  for (const iid of player.play) {
    if (cardDef(state.cards[iid]!).constants?.some((mod) => mod.extraAction)) actions += 1;
  }
  player.actions = actions;
  player.actionBudget = actions;
  player.tomeAction = !!mustCard(id).investigator?.tomeAction;
  player.limits = {};
  say(state, `Your turn. ${actions} actions.`, `你的回合，${actions} 次行动。`, "good");
}

function finishNoResolution(state: GameState): void {
  if (state.resolution) return;
  getScenario(state.scenarioId).onAgenda(state, "no-resolution");
}

function runCustom(state: GameState, investigatorId: string, source: string | undefined, id: string): void {
  if (id === "takeLita" && source) {
    const player = inv(state, investigatorId);
    const lita = Object.values(state.cards).find((card) => card.defId === "01117");
    if (!lita) return;
    lita.controller = investigatorId;
    lita.locationId = undefined;
    player.play.push(lita.iid);
    say(state, "Lita joins you.", "丽塔·钱德勒与你同行。", "good");
  }
}

function runAbility(state: GameState, investigatorId: string, cardIid: string | undefined, index: number, target?: string): void {
  const def = cardIid ? cardDef(state.cards[cardIid]!) : mustCard(investigatorId);
  const ability = def.abilities[index];
  if (!ability) return;
  markLimit(state, investigatorId, ability);
  if (ability.effect === "discover") discoverClues(state, investigatorId, Number(ability.params?.n ?? 1));
  if (ability.effect === "gainAction") gainActions(inv(state, investigatorId), Number(ability.params?.n ?? 1));
  if (ability.effect === "resources") inv(state, investigatorId).resources += Number(ability.params?.n ?? 1);
  if (ability.effect === "draw") drawPlayer(state, investigatorId, Number(ability.params?.n ?? 1));
  if (ability.effect === "damageEnemy" && target) {
    const enemy = state.cards[target];
    if (enemy) {
      enemy.tokens.damage = (enemy.tokens.damage ?? 0) + Number(ability.params?.n ?? 1);
      const health = (cardDef(enemy).enemy?.health ?? 1);
      if ((enemy.tokens.damage ?? 0) >= health) defeatEnemy(state, enemy.iid, investigatorId);
    }
  }
  if (ability.effect === "cancelAttack") state.flags.cancelAttack = true;
  if (ability.effect === "heal") {
    const player = inv(state, investigatorId);
    player.damage = Math.max(0, player.damage - Number(ability.params?.damage ?? 0));
    player.horror = Math.max(0, player.horror - Number(ability.params?.horror ?? 0));
  }
}

function collectReactions(state: GameState, trigger: SkillTestState["context"]["kind"] | import("./model.ts").Trigger): void {
  const real = trigger as import("./model.ts").Trigger;
  state.reactionTrigger = real;
  const id = state.skillTest?.investigatorId ?? state.activeId;
  const player = state.investigators[id];
  if (!player) return;
  const consider = (defId: string, cardIid?: string) => {
    const def = mustCard(defId);
    def.abilities.forEach((ability, index) => {
      if (ability.trigger !== real) return;
      if (ability.kind === "fast" && player.resources < (ability.resources ?? 0)) return;
      if (limitBlocked(state, id, ability)) return;
      if (real === "revealChaosToken" && player.hand.length === 0 && defId === id) return;
      offerAbility(state, id, cardIid, index);
    });
  };
  consider(id);
  for (const iid of [...player.play, ...player.threat, ...player.hand]) consider(state.cards[iid]!.defId, iid);
}

function resume(state: GameState): void {
  if (state.skillTest || state.pending || state.soak || state.reactions.length) return;
  if (state.continuing === "enemyPhase") resolveAttacks(state);
  else if (state.continuing === "afterTest") afterTest(state);
  else if (state.continuing === "upkeep") upkeep(state);
  else if (state.queuedAction) {
    const action = state.queuedAction;
    state.queuedAction = null;
    apply(state, action);
  }
}

function isFreeAction(state: GameState, command: Command): boolean {
  if (command.type === "play" && command.cardIid) {
    const card = state.cards[command.cardIid];
    return !!card && !!cardDef(card).fast;
  }
  if (command.type === "activate" && command.cardIid && command.abilityIndex !== undefined) {
    const inst = state.cards[command.cardIid];
    const def = inst ? cardDef(inst) : state.locations[command.cardIid] ? cardDef(command.cardIid) : undefined;
    return def?.abilities[command.abilityIndex]?.kind === "fast";
  }
  return false;
}

function provokes(state: GameState, command: Command): boolean {
  if (isFreeAction(state, command)) return false;
  if (["move", "investigate", "draw", "resource", "play", "engage"].includes(command.type)) return true;
  if (command.type !== "activate" || !command.cardIid) return false;
  const def = state.locations[command.cardIid] ? cardDef(command.cardIid) : cardDef(state.cards[command.cardIid]!);
  const ability = def.abilities[command.abilityIndex ?? 0];
  if (!ability) return true;
  if (ability.kind === "fast" || ability.kind === "parley" || ability.effect === "fight" || ability.fight) return false;
  return ability.kind === "action";
}

function startTurnAction(state: GameState, command: Command): boolean {
  const player = inv(state);
  if (player.defeated || player.resigned) return false;
  const activated = command.cardIid ? state.cards[command.cardIid] : undefined;
  const tome = command.type === "activate" && activated && cardDef(activated).traits.includes("Tome");
  if (isFreeAction(state, command)) return false;
  if (tome && player.tomeAction) {
    player.tomeAction = false;
  } else {
    if (player.actions <= 0) return false;
    player.actions -= 1;
    const taxed = (command.type === "move" || command.type === "fight" || command.type === "evade")
      && player.threat.some((iid) => cardDef(state.cards[iid]!).constants?.some((mod) => mod.actionTax))
      && !player.flags.taxThisRound;
    if (taxed) {
      if (player.actions <= 0) {
        player.actions += 1;
        say(state, "Frozen in Fear demands another action.", "呆若木鸡要求你再花费一次行动。", "bad");
        return false;
      }
      player.actions -= 1;
      player.flags.taxThisRound = 1;
    }
  }
  if (provokes(state, command)) {
    const ready = readyEnemiesEngaged(state, player.id).filter((enemy) => !(command.type === "engage" && enemy.iid === command.enemyIid));
    if (ready.length) {
      state.attackQueue = ready.map((enemy) => ({ enemyIid: enemy.iid, investigatorId: player.id, kind: "aoo" as const }));
      state.queuedAction = command;
      resolveAttacks(state);
      return true;
    }
  }
  return false;
}

export function apply(state: GameState, command: Command): GameState {
  const next = structuredClone(state);
  dispatch(next, command);
  return next;
}

function dispatch(state: GameState, command: Command): void {
  for (const id of state.order) checkDefeat(state, id);
  if (state.resolution) return;
  if (command.type === "assign") {
    assignPoint(state, command.assetIid ?? null, (command.id as "damage" | "horror") || "damage");
    return;
  }
  if (command.type === "passReactions") {
    state.reactions = [];
    if (state.skillTest?.step === "revealed") lockToken(state);
    else if (state.skillTest?.step === "wouldFail") resolveTest(state);
    else if (state.continuing === "enemyPhase") {
      state.flags.cancelAttack = false;
      resolveAttacks(state);
    } else resume(state);
    return;
  }
  if (command.type === "useReaction") {
    if (!state.reactions.length && command.id?.startsWith("inv:")) {
      const index = Number(command.id.slice(4));
      const ability = mustCard(state.activeId).abilities[index];
      if (ability?.resources) {
        if (inv(state).resources < ability.resources) return;
        inv(state).resources -= ability.resources;
      }
      if (ability) runAbility(state, state.activeId, undefined, index);
      return;
    }
    const offer = state.reactions.find((item) => item.id === command.id);
    state.reactions = [];
    if (offer?.abilityIndex !== undefined) {
      const owner = state.skillTest?.investigatorId ?? state.activeId;
      const ability = (offer.cardIid ? cardDef(state.cards[offer.cardIid]!) : mustCard(owner)).abilities[offer.abilityIndex]!;
      if (ability.resources) inv(state, owner).resources -= ability.resources;
      if (ability.effect === "redrawToken" && state.skillTest) {
        if (state.skillTest.token) state.chaosBag.push(state.skillTest.token);
        const discarded = inv(state, owner).hand[0];
        if (discarded) discardCard(state, discarded, owner);
        markLimit(state, owner, ability);
        drawToken(state);
        return;
      }
      if (ability.effect === "lucky") {
        if (state.skillTest) state.skillTest.base += 2;
        if (offer.cardIid) discardCard(state, offer.cardIid, owner);
        markLimit(state, owner, ability);
        if (state.skillTest?.token) lockToken(state);
        return;
      }
      if (ability.effect === "cancelAttack") {
        state.attackQueue.shift();
        say(state, "The attack is cancelled.", "这次攻击被取消了。", "good");
        if (offer.cardIid) discardCard(state, offer.cardIid, owner);
        resume(state);
        return;
      }
      runAbility(state, owner, offer.cardIid, offer.abilityIndex, command.enemyIid);
    }
    if (state.skillTest?.step === "revealed") lockToken(state);
    else if (state.skillTest?.step === "wouldFail") {
      if (state.skillTest) {
        const total = state.skillTest.base + state.skillTest.modifier;
        state.skillTest.success = total >= state.skillTest.difficulty;
        state.skillTest.margin = state.skillTest.success ? total - state.skillTest.difficulty : Math.max(0, state.skillTest.difficulty - total);
      }
      resolveTest(state);
    } else resume(state);
    return;
  }
  if (state.pending && command.type === "choose") {
    const choice = state.pending;
    state.pending = null;
    resolveChoice(state, choice.id, command.optionId ?? "");
    return;
  }
  if (command.type === "continueToken" && state.skillTest?.step === "revealed") {
    lockToken(state);
    return;
  }
  if (state.skillTest && command.type === "commit") {
    const test = state.skillTest;
    const player = inv(state, test.investigatorId);
    for (const id of command.ids ?? []) {
      if (!player.hand.includes(id)) continue;
      const def = cardDef(state.cards[id]!);
      const already = test.committed.filter((iid) => state.cards[iid]?.defId === def.id).length;
      if (def.commitMax && already >= def.commitMax) continue;
      removeFrom(player.hand, id);
      test.committed.push(id);
    }
    drawToken(state);
    return;
  }
  if (command.type === "mulligan") {
    const player = inv(state);
    const setAside = (command.ids ?? []).filter((id) => player.hand.includes(id));
    for (const id of setAside) removeFrom(player.hand, id);
    while (player.hand.length < 5 && player.deck.length) player.hand.push(player.deck.pop()!);
    const shuffled = shuffle([...player.deck, ...setAside], state.rng);
    state.rng = shuffled.rng;
    player.deck = shuffled.items;
    say(state, "Opening hand set.", "起始手牌已确定。");
    state.round = 0;
    nextRound(state);
    return;
  }
  if (state.phase !== "investigation" || state.skillTest || state.pending || state.soak) return;
  const player = inv(state);
  if (command.type === "endTurn") {
    endTurn(state);
    return;
  }
  if (command.type === "advanceAct") {
    spendAct(state);
    return;
  }
  if (startTurnAction(state, command)) return;
  perform(state, command, player);
}

function perform(state: GameState, command: Command, player: InvState): void {
  if (command.type === "draw") {
    drawPlayer(state, player.id, 1);
    return;
  }
  if (command.type === "resource") {
    player.resources += 1;
    say(state, "Gained 1 resource.", "获得1资源。");
    return;
  }
  if (command.type === "move" && command.locationId) {
    const from = player.locationId;
    if (!connected(state, from).includes(command.locationId) || !canEnter(state, command.locationId)) return;
    player.locationId = command.locationId;
    for (const enemyIid of [...player.engaged]) {
      const enemy = state.cards[enemyIid];
      if (!enemy) continue;
      if (hasKeyword(cardDef(enemy), "massive")) {
        removeFrom(player.engaged, enemyIid);
        continue;
      }
      enemy.locationId = command.locationId;
    }
    const place = state.locations[command.locationId]!;
    if (!place.revealed) {
      place.revealed = true;
      say(state, `Revealed ${mustCard(command.locationId).name.en}.`, `揭示了${mustCard(command.locationId).name.zh}。`);
    }
    say(state, `Moved to ${mustCard(command.locationId).name.en}.`, `移动到${mustCard(command.locationId).name.zh}。`);
    getScenario(state.scenarioId).onEnter?.(state, player.id, command.locationId);
    engageAt(state, command.locationId);
    return;
  }
  if (command.type === "investigate") {
    const place = state.locations[player.locationId]!;
    const here = cardDef(player.locationId);
    if (Object.values(state.cards).some((card) => card.attachedTo === player.locationId && cardDef(card).abilities.some((ability) => ability.effect === "lockDoor"))) {
      say(state, "A locked door blocks the investigation.", "上锁的门挡住了调查。", "bad");
      player.actions += 1;
      return;
    }
    const shroud = here.location?.shroud ?? 1;
    const fog = Object.values(state.cards).some((card) => card.attachedTo === player.locationId && cardDef(card).abilities.some((a) => a.effect === "attachFog")) ? 2 : 0;
    const alt = here.abilities.find((ability) => ability.effect === "investigateAs");
    beginTest(state, player.id, {
      skill: (alt?.params?.skill as "willpower" | "intellect" | "combat" | "agility") ?? "intellect",
      difficulty: Math.max(0, shroud + fog),
      bonus: 0,
      damage: 0,
      context: { kind: "investigate", locationId: player.locationId, bonus: 0 } as SkillTestState["context"],
    });
    void place;
    return;
  }
  if (command.type === "fight" && command.enemyIid) {
    const enemy = state.cards[command.enemyIid];
    if (!enemy) return;
    const def = cardDef(enemy);
    if (hasKeyword(def, "aloof") && !player.engaged.includes(enemy.iid)) return;
    beginTest(state, player.id, {
      skill: "combat",
      difficulty: (def.enemy?.fight ?? 1) + Number(state.flags.enemySkillBonus ?? 0),
      bonus: 0,
      damage: 1,
      context: { kind: "fight", enemyIid: enemy.iid, bonus: 0 } as SkillTestState["context"],
    });
    return;
  }
  if (command.type === "evade" && command.enemyIid) {
    const enemy = state.cards[command.enemyIid];
    if (!enemy) return;
    beginTest(state, player.id, {
      skill: "agility",
      difficulty: (cardDef(enemy).enemy?.evade ?? 1) + Number(state.flags.enemySkillBonus ?? 0),
      bonus: 0,
      damage: 0,
      context: { kind: "evade", enemyIid: enemy.iid, bonus: 0 } as SkillTestState["context"],
    });
    return;
  }
  if (command.type === "engage" && command.enemyIid) {
    engageEnemy(state, player.id, command.enemyIid);
    say(state, "You engage the enemy.", "你与敌人交战。");
    return;
  }
  if (command.type === "play" && command.cardIid) playCard(state, player, command.cardIid);
  if (command.type === "activate" && command.cardIid && command.abilityIndex !== undefined) {
    if (state.locations[command.cardIid] || command.cardIid === state.agenda[state.agendaIndex] || command.cardIid === state.act[state.actIndex]) {
      activateLocation(state, player, command.cardIid, command.abilityIndex);
    } else activate(state, player, command.cardIid, command.abilityIndex, command.enemyIid);
  }
  if (command.type === "resign") {
    player.resigned = true;
    player.actions = 0;
    say(state, "You flee into the night.", "你逃入夜色。", "good");
    for (const enemyIid of [...player.engaged]) removeFrom(player.engaged, enemyIid);
    if (aliveCount(state) === 0) finishNoResolution(state);
  }
}

function playCard(state: GameState, player: InvState, iid: string): void {
  const card = state.cards[iid]!;
  const def = cardDef(card);
  if (!player.hand.includes(iid)) return;
  if (player.threat.some((id) => cardDef(state.cards[id]!).constants?.some((mod) => mod.cannotPlay)) && (def.type === "asset" || def.type === "event")) {
    say(state, "Voices keep you from playing cards.", "刺耳之声让你无法打出卡牌。", "bad");
    player.actions += 1;
    return;
  }
  const discount = cardDef(player.locationId).constants?.find((mod) => mod.allyDiscount)?.allyDiscount ?? 0;
  const cost = Math.max(0, (def.cost ?? 0) - (def.traits.includes("Ally") ? discount : 0));
  if (player.resources < cost) {
    player.actions += def.fast ? 0 : 1;
    return;
  }
  if (def.type === "asset" && def.slots.length && !slotsFit(state, player.id, def)) {
    const blocking = slotBlockers(state, player.id, def);
    if (!blocking.length) {
      player.actions += def.fast ? 0 : 1;
      say(state, "There is no open slot for that card.", "没有可以放置这张牌的槽位。", "bad");
      return;
    }
    state.pending = {
      id: `equip:${iid}`,
      prompt: tx("A slot is full. Discard an asset that occupies it.", "槽位已满。弃掉一张占用该槽位的支援。"),
      options: blocking.map((id) => ({ id, label: cardDef(state.cards[id]!).name })),
    };
    return;
  }
  player.resources -= cost;
  removeFrom(player.hand, iid);
  if (def.type === "asset") {
    card.controller = player.id;
    player.play.push(iid);
    say(state, `Played ${def.name.en}.`, `打出${def.name.zh}。`, "good");
    for (const ability of def.abilities) {
      if (ability.kind === "revelation" || ability.effect === "onEnter") runEnter(state, player.id, iid, ability);
    }
  } else if (def.type === "event") {
    say(state, `Played ${def.name.en}.`, `打出${def.name.zh}。`, "good");
    resolveEvent(state, player, iid, def.abilities[0]);
    if (!state.skillTest) discardCard(state, iid, player.id);
  }
}

function runEnter(state: GameState, investigatorId: string, iid: string, ability: Ability): void {
  if (ability.effect === "searchTome") {
    const player = inv(state, investigatorId);
    const found = player.deck.find((id) => cardDef(state.cards[id]!).traits.includes("Tome") && cardDef(state.cards[id]!).type === "asset");
    if (found) {
      removeFrom(player.deck, found);
      player.hand.push(found);
      say(state, `Found ${cardDef(state.cards[found]!).name.en}.`, `找到了${cardDef(state.cards[found]!).name.zh}。`, "good");
    }
    const shuffled = shuffle(player.deck, state.rng);
    state.rng = shuffled.rng;
    player.deck = shuffled.items;
  }
  if (ability.effect === "doom") {
    state.cards[iid]!.tokens.doom = (state.cards[iid]!.tokens.doom ?? 0) + 1;
    checkAgenda(state);
  }
}

function resolveEvent(state: GameState, player: InvState, iid: string, ability?: Ability): void {
  if (!ability) return;
  if (ability.effect === "resources") player.resources += Number(ability.params?.n ?? 3);
  if (ability.effect === "discover") discoverClues(state, player.id, Number(ability.params?.n ?? 1));
  if (ability.effect === "draw") drawPlayer(state, player.id, Number(ability.params?.n ?? 1));
  if (ability.effect === "fight") {
    const enemyIid = player.engaged[0] ?? enemiesAt(state, player.locationId)[0]?.iid;
    if (!enemyIid) return;
    const spec = ability.fight ?? {};
    beginTest(state, player.id, {
      skill: spec.skill ?? "combat",
      difficulty: (cardDef(state.cards[enemyIid]!).enemy?.fight ?? 1) + Number(state.flags.enemySkillBonus ?? 0),
      bonus: spec.skillBonus ?? 0,
      damage: 1 + (spec.damageBonus ?? 0),
      sourceIid: iid,
      context: { kind: "fight", enemyIid, bonus: spec.skillBonus ?? 0, horrorOnBad: spec.horrorOnBadSymbol } as SkillTestState["context"],
    });
  }
  if (ability.effect === "mindOverMatter") player.mindOverMatter = true;
  if (ability.effect === "dynamite") {
    for (const enemy of enemiesAt(state, player.locationId)) {
      enemy.tokens.damage = (enemy.tokens.damage ?? 0) + 3;
      const health = cardDef(enemy).enemy?.health ?? 1;
      if ((enemy.tokens.damage ?? 0) >= health) defeatEnemy(state, enemy.iid, player.id);
    }
    suffer(state, player.id, 3, 0, false);
  }
  if (ability.effect === "drawnToFlame") {
    drawEncounter(state, player.id);
    discoverClues(state, player.id, 2);
  }
  if (ability.effect === "elusive") {
    player.engaged = [];
    const safe = Object.keys(state.locations).find((id) => state.locations[id]?.inPlay && state.locations[id]?.revealed && enemiesAt(state, id).length === 0);
    if (safe) player.locationId = safe;
  }
}

function activateLocation(state: GameState, player: InvState, locationId: string, index: number): void {
  const ability = cardDef(locationId).abilities[index];
  if (!ability) return;
  if (limitBlocked(state, player.id, ability)) return;
  const clueCost = Number(ability.params?.clues ?? 0);
  if (player.clues < clueCost) return;
  player.clues -= clueCost;
  markLimit(state, player.id, ability);
  if (ability.effect === "parleyLita") {
    const lita = Object.values(state.cards).find((card) => card.defId === "01117" && !card.controller);
    if (!lita) return;
    beginTest(state, player.id, {
      skill: "intellect",
      difficulty: 4,
      bonus: 0,
      damage: 0,
      sourceIid: lita.iid,
      context: { kind: "parley", bonus: 0, onSuccess: "parleyLita" },
    });
  }
  if (ability.effect === "drawResource") {
    drawPlayer(state, player.id, 1);
    player.resources += 1;
  }
  if (ability.effect === "drawCards") drawPlayer(state, player.id, Number(ability.params?.n ?? 1));
  if (ability.effect === "resources") {
    player.resources += Number(ability.params?.n ?? 1);
    say(state, `Gained ${ability.params?.n ?? 1} resources.`, `获得${ability.params?.n ?? 1}资源。`, "good");
  }
  if (ability.effect === "heal") {
    player.damage = Math.max(0, player.damage - Number(ability.params?.damage ?? 0));
    player.horror = Math.max(0, player.horror - Number(ability.params?.horror ?? 0));
  }
  if (ability.effect === "poolClues") {
    if (player.resources < (ability.resources ?? 0)) return;
    player.resources -= ability.resources ?? 0;
    player.clues += Number(ability.params?.n ?? 1);
  }
  if (ability.effect === "ritualTest") {
    beginTest(state, player.id, {
      skill: (ability.params?.skill as "willpower" | "agility") ?? "willpower",
      difficulty: Number(ability.params?.difficulty ?? 3),
      bonus: 0,
      damage: 0,
      context: { kind: "ability", bonus: 0, onSuccess: "ritualClue" },
    });
    return;
  }
  getScenario(state.scenarioId).onAbility?.(state, ability.effect, player.id);
}

function activate(state: GameState, player: InvState, iid: string, index: number, enemyIid?: string): void {
  const card = state.cards[iid];
  if (!card) return;
  const ability = cardDef(card).abilities[index];
  if (!ability) return;
  if (ability.resources && player.resources < ability.resources) return;
  if (ability.resources) player.resources -= ability.resources;
  const clueCost = Number(ability.params?.clues ?? 0);
  if (clueCost) player.clues -= clueCost;
  const discardCost = Number(ability.params?.discard ?? 0);
  if (discardCost) {
    for (let i = 0; i < discardCost && player.hand.length; i++) discardCard(state, player.hand[player.hand.length - 1]!, player.id);
  }
  if (ability.exhaust) card.exhausted = true;
  if (ability.spendUses) {
    const type = cardDef(card).uses?.type ?? "ammo";
    if ((card.tokens[type] ?? 0) < ability.spendUses) return;
    card.tokens[type] = (card.tokens[type] ?? 0) - ability.spendUses;
  }
  markLimit(state, player.id, ability);
  if (ability.effect === "fight" || ability.fight) {
    const target = enemyIid ?? player.engaged[0] ?? enemiesAt(state, player.locationId).find((e) => !hasKeyword(cardDef(e), "aloof") || player.engaged.includes(e.iid))?.iid;
    if (!target) return;
    const spec = ability.fight ?? {};
    const clues = state.locations[player.locationId]?.clues ?? 0;
    const skillBonus = clues > 0 && spec.skillBonusWithClues !== undefined ? spec.skillBonusWithClues : spec.skillBonus ?? 0;
    let damage = 1 + (spec.damageBonus ?? 0);
    if (spec.damageBonusIfAlone && player.engaged.length <= 1) damage += spec.damageBonusIfAlone;
    beginTest(state, player.id, {
      skill: spec.skill ?? "combat",
      difficulty: (cardDef(state.cards[target]!).enemy?.fight ?? 1) + Number(state.flags.enemySkillBonus ?? 0),
      bonus: skillBonus,
      damage,
      sourceIid: iid,
      context: {
        kind: "fight",
        enemyIid: target,
        bonus: skillBonus,
        horrorOnBad: spec.horrorOnBadSymbol,
        discardSourceOnBad: spec.discardOnSkullOrAutofail,
        marginDamage: spec.marginDamage,
      } as SkillTestState["context"],
    });
  } else if (ability.effect === "investigate") {
    const shroud = cardDef(player.locationId).location?.shroud ?? 1;
    beginTest(state, player.id, {
      skill: "intellect",
      difficulty: Math.max(0, shroud - Number(ability.params?.shroud ?? 0)),
      bonus: 0,
      damage: 0,
      sourceIid: iid,
      context: {
        kind: "investigate",
        bonus: 0,
        insteadResources: ability.params?.instead === "resources" ? 3 : undefined,
      } as SkillTestState["context"],
    });
  } else if (ability.effect === "unlockTest") {
    beginTest(state, player.id, {
      skill: (ability.params?.skill as "combat" | "agility") ?? "combat",
      difficulty: 4,
      bonus: 0,
      damage: 0,
      sourceIid: iid,
      context: { kind: "ability", bonus: 0, onSuccess: "unlockDoor" },
    });
  } else if (ability.effect === "gainAction") {
    gainActions(player, Number(ability.params?.n ?? 1));
    say(state, "You buy another action.", "你争取到一次额外行动。", "good");
  } else if (ability.effect === "resources") {
    player.resources += Number(ability.params?.n ?? 1);
  } else if (ability.effect === "boost") {
    player.mods.push({
      id: ability.id,
      skill: (ability.params?.skill as Skill) ?? "combat",
      amount: Number(ability.params?.n ?? 1),
      until: "test",
    });
    say(state, "You focus for the next test.", "你为下一次检定集中精神。");
  } else if (ability.effect === "heal") {
    runAbility(state, player.id, iid, index);
  } else if (ability.effect === "damageEnemy") {
    runAbility(state, player.id, iid, index, enemyIid);
    if (ability.discard) {
      removeFrom(player.play, iid);
      player.discard.unshift(iid);
    }
  } else if (ability.effect === "sacrificeLita") {
    getScenario(state.scenarioId).onAbility?.(state, "sacrificeLita", player.id);
  } else if (ability.effect === "toVictory") {
    const enemyId = enemyIid ?? iid;
    const enemy = state.cards[enemyId];
    if (enemy && cardDef(enemy).type === "enemy") {
      for (const person of Object.values(state.investigators)) removeFrom(person.engaged, enemyId);
      enemy.locationId = undefined;
      state.victory.push(enemyId);
      say(state, `${cardDef(enemy).name.en} is interrogated.`, `${cardDef(enemy).name.zh}被盘问后送入胜利区。`, "good");
      getScenario(state.scenarioId).onEnemyDefeated?.(state, enemyId);
    }
  } else if (ability.effect === "searchTop") {
    const n = Number(ability.params?.n ?? 3);
    const top = player.deck.slice(-n).reverse();
    if (!top.length) {
      say(state, "The deck has no cards to look at.", "牌库里没有可检视的牌。");
      return;
    }
    state.flags.lookTop = top.length;
    state.pending = {
      id: "searchTop",
      prompt: tx(`The top ${top.length} cards, in order. Draw one. The rest are shuffled.`, `牌库顶${top.length}张，按真实顺序。抽走1张，其余洗回。`),
      options: top.map((cardId) => ({ id: cardId, label: cardDef(state.cards[cardId]!).name })),
    };
  }
  if ((card.tokens[cardDef(card).uses?.type ?? ""] ?? 1) <= 0 && cardDef(card).abilities.some((item) => item.effect === "discardIfEmpty")) {
    removeFrom(player.play, iid);
    player.discard.unshift(iid);
  }
}

function endTurn(state: GameState): void {
  const player = inv(state);
  for (const enemy of Object.values(state.cards)) {
    if (enemy.locationId && cardDef(enemy).abilities.some((ability) => ability.effect === "readyEndTurn")) enemy.exhausted = false;
  }
  const memory = player.hand.find((iid) => state.cards[iid]?.defId === "01013");
  if (memory) {
    say(state, "Dark Memory surfaces. Take 2 horror.", "黑暗记忆浮现，受到2点恐惧。", "bad");
    suffer(state, player.id, 0, 2, false);
  }
  const frozen = player.threat.find((iid) => state.cards[iid]?.defId === "01164");
  if (frozen && !state.skillTest && !state.pending && !state.soak) {
    beginTest(state, player.id, {
      skill: "willpower",
      difficulty: 3,
      bonus: 0,
      damage: 0,
      context: { kind: "ability", onSuccess: "discardFrozen", sourceDef: "01164", bonus: 0 } as SkillTestState["context"],
    });
    state.continuing = "afterTest";
    return;
  }
  if (aliveCount(state) === 0) return;
  enemyPhase(state);
}

function resolveChoice(state: GameState, id: string, optionId: string): void {
  const player = inv(state);
  if (id.startsWith("equip:")) {
    const playing = id.slice("equip:".length);
    if (player.play.includes(optionId)) {
      const discarded = cardDef(state.cards[optionId]!);
      discardCard(state, optionId, player.id);
      say(state, `Discarded ${discarded.name.en} to free a slot.`, `弃掉${discarded.name.zh}以腾出槽位。`);
    }
    if (player.hand.includes(playing)) playCard(state, player, playing);
    return;
  }
  if (id === "searchTop") {
    if (player.deck.includes(optionId)) {
      removeFrom(player.deck, optionId);
      player.hand.push(optionId);
      const drawn = cardDef(state.cards[optionId]!);
      say(state, `You draw ${drawn.name.en} from the top cards.`, `你从牌库顶抽到${drawn.name.zh}。`, "good");
    }
    const shuffled = shuffle(player.deck, state.rng);
    state.rng = shuffled.rng;
    player.deck = shuffled.items;
    state.flags.lookTop = 0;
    return;
  }
  if (id === "spendAct") {
    if (optionId === "yes") spendAct(state);
    nextRound(state);
    return;
  }
  if (id === "handSize") {
    if (player.hand.includes(optionId)) discardCard(state, optionId, player.id);
    if (player.hand.length > 8) {
      state.pending = {
        id: "handSize",
        prompt: tx("Discard down to 8 cards.", "将手牌弃到8张。"),
        options: player.hand.map((iid) => ({ id: iid, label: cardDef(state.cards[iid]!).name })),
      };
      return;
    }
    roundEnd(state);
    return;
  }
  if (id === "hunting-shadow") {
    if (optionId === "clue" && player.clues > 0) player.clues -= 1;
    else suffer(state, player.id, 2, 0, false);
    return;
  }
  if (id === "cryptChill") {
    if (optionId === "damage") suffer(state, player.id, 2, 0, false);
    else if (player.play.includes(optionId)) {
      removeFrom(player.play, optionId);
      player.discard.unshift(optionId);
    }
    afterTest(state);
    return;
  }
  if (id === "agenda1") {
    if (optionId === "horror") suffer(state, state.leadId, 0, 2, false);
    else {
      for (const investigatorId of state.order) {
        const hand = inv(state, investigatorId).hand;
        if (!hand.length) continue;
        const roll = pickIndex(hand.length, state.rng);
        state.rng = roll.rng;
        discardCard(state, hand[roll.index]!, investigatorId);
      }
    }
    if (!state.resolution) state.agendaIndex = Math.min(state.agenda.length - 1, state.agendaIndex + 1);
    return;
  }
  if (id === "resolutionChoice") {
    const scenario = getScenario(state.scenarioId);
    scenario.onAct(state, optionId);
    return;
  }
  getScenario(state.scenarioId).onAgenda(state, `${id}:${optionId}`);
}

export function legalActions(state: GameState): LegalAction[] {
  const out: LegalAction[] = [];
  if (state.resolution) return out;
  if (state.soak) {
    const soak = state.soak;
    if (soak.damage > 0) {
      out.push({ command: { type: "assign", id: "damage", assetIid: null }, label: tx("Take 1 damage yourself", "自己承受1点伤害"), group: "choice" });
      for (const card of soakAssets(state, soak.investigatorId)) {
        const def = cardDef(card);
        if ((def.health ?? 0) - (card.tokens.damage ?? 0) > 0) {
          out.push({ command: { type: "assign", id: "damage", assetIid: card.iid }, label: tx(`Soak 1 damage on ${def.name.en}`, `由${def.name.zh}承受1点伤害`), group: "choice", cardIid: card.iid });
        }
      }
    } else if (soak.horror > 0) {
      out.push({ command: { type: "assign", id: "horror", assetIid: null }, label: tx("Take 1 horror yourself", "自己承受1点恐惧"), group: "choice" });
      for (const card of soakAssets(state, soak.investigatorId)) {
        const def = cardDef(card);
        if ((def.sanity ?? 0) - (card.tokens.horror ?? 0) > 0) {
          out.push({ command: { type: "assign", id: "horror", assetIid: card.iid }, label: tx(`Soak 1 horror on ${def.name.en}`, `由${def.name.zh}承受1点恐惧`), group: "choice", cardIid: card.iid });
        }
      }
    }
    return out;
  }
  if (state.pending) {
    for (const option of state.pending.options) {
      out.push({ command: { type: "choose", optionId: option.id }, label: option.label, group: "choice" });
    }
    return out;
  }
  if (state.reactions.length) {
    for (const offer of state.reactions) {
      out.push({ command: { type: "useReaction", id: offer.id }, label: offer.label, group: "special", cardIid: offer.cardIid });
    }
    out.push({ command: { type: "passReactions" }, label: tx("Continue", "继续"), group: "special" });
    return out;
  }
  if (state.phase === "mulligan") {
    out.push({ command: { type: "mulligan", ids: [] }, label: tx("Keep this hand", "保留这手牌"), group: "special" });
    return out;
  }
  if (state.skillTest?.step === "commit") {
    out.push({ command: { type: "commit", ids: [] }, label: tx("Draw from the chaos bag", "抽取混乱标记"), group: "special" });
    return out;
  }
  if (state.skillTest?.step === "revealed" && state.skillTest.success === undefined && state.reactions.length === 0) {
    out.push({ command: { type: "continueToken" }, label: tx("Resolve the token", "结算标记"), group: "special" });
    return out;
  }
  if (state.phase !== "investigation") return out;
  const player = inv(state);
  if (player.defeated || player.resigned) return out;
  const act = getScenario(state.scenarioId).canSpendAct(state);
  if (act.window === "turn" && act.ok && player.clues >= act.cost) {
    out.push({ command: { type: "advanceAct" }, label: tx(`Spend ${act.cost} clues to advance`, `花费${act.cost}个线索推进场景`), group: "special" });
  }
  const agendaDef = mustCard(state.agenda[state.agendaIndex] ?? "");
  agendaDef.abilities.forEach((ability) => {
    if (ability.kind === "resign") out.push({ command: { type: "resign" }, label: ability.label, group: "special" });
  });
  const actDef = mustCard(state.act[state.actIndex] ?? "");
  actDef.abilities.forEach((ability, index) => {
    if (ability.kind !== "action") return;
    const clueCost = Number(ability.params?.clues ?? 0);
    if (player.clues < clueCost) return;
    out.push({ command: { type: "activate", cardIid: actDef.id, abilityIndex: index }, label: ability.label, group: "special" });
  });
  for (const card of Object.values(state.cards)) {
    if (card.attachedTo !== player.locationId) continue;
    cardDef(card).abilities.forEach((ability, index) => {
      if (ability.kind !== "action") return;
      out.push({ command: { type: "activate", cardIid: card.iid, abilityIndex: index }, label: ability.label, group: "card", cardIid: card.iid });
    });
  }
  const offerPlays = () => {
    for (const iid of player.hand) {
      const def = cardDef(state.cards[iid]!);
      if ((def.type === "asset" || def.type === "event") && player.resources >= (def.cost ?? 0)) {
        if (player.actions <= 0 && !def.fast) continue;
        out.push({ command: { type: "play", cardIid: iid }, label: tx(`Play ${def.name.en}`, `打出${def.name.zh}`), group: "card", cardIid: iid });
      }
    }
  };
  if (player.actions <= 0 && !player.tomeAction) {
    offerPlays();
    out.push({ command: { type: "endTurn" }, label: tx("End turn", "结束回合"), group: "basic" });
    return out;
  }
  out.push({ command: { type: "draw" }, label: tx("Draw a card", "抽取1张牌"), group: "basic" });
  out.push({ command: { type: "resource" }, label: tx("Gain a resource", "获得1资源"), group: "basic" });
  out.push({ command: { type: "investigate" }, label: tx("Investigate", "调查"), group: "basic" });
  for (const locationId of connected(state, player.locationId)) {
    if (!canEnter(state, locationId)) continue;
    out.push({ command: { type: "move", locationId }, label: tx(`Move to ${mustCard(locationId).name.en}`, `移动到${mustCard(locationId).name.zh}`), group: "basic" });
  }
  for (const enemy of enemiesAt(state, player.locationId)) {
    const def = cardDef(enemy);
    if (!hasKeyword(def, "aloof") || player.engaged.includes(enemy.iid)) {
      out.push({ command: { type: "fight", enemyIid: enemy.iid }, label: tx(`Fight ${def.name.en}`, `攻击${def.name.zh}`), group: "basic", cardIid: enemy.iid });
    }
    if (player.engaged.includes(enemy.iid)) {
      out.push({ command: { type: "evade", enemyIid: enemy.iid }, label: tx(`Evade ${def.name.en}`, `躲避${def.name.zh}`), group: "basic", cardIid: enemy.iid });
      def.abilities.forEach((ability, index) => {
        if (ability.kind !== "parley" && ability.kind !== "action") return;
        if (ability.resources && player.resources < ability.resources) return;
        out.push({ command: { type: "activate", cardIid: enemy.iid, abilityIndex: index }, label: ability.label, group: "card", cardIid: enemy.iid });
      });
    } else {
      out.push({ command: { type: "engage", enemyIid: enemy.iid }, label: tx(`Engage ${def.name.en}`, `交战${def.name.zh}`), group: "basic", cardIid: enemy.iid });
    }
  }
  const here = cardDef(player.locationId);
  here.abilities.forEach((ability, index) => {
    if (ability.kind === "resign") {
      out.push({ command: { type: "resign" }, label: ability.label, group: "special" });
    } else if (ability.kind === "action" || ability.kind === "parley") {
      out.push({
        command: { type: "activate", cardIid: player.locationId, abilityIndex: index },
        label: ability.label,
        group: "special",
      });
    }
  });
  offerPlays();
  for (const iid of player.play) {
    const card = state.cards[iid]!;
    const def = cardDef(card);
    def.abilities.forEach((ability, index) => {
      if (ability.kind !== "action" && ability.kind !== "fast") return;
      if (card.exhausted && ability.exhaust) return;
      if (ability.resources && player.resources < ability.resources) return;
      if (player.actions <= 0 && ability.kind === "action" && !(player.tomeAction && def.traits.includes("Tome"))) return;
      out.push({ command: { type: "activate", cardIid: iid, abilityIndex: index }, label: ability.label, group: "card", cardIid: iid });
    });
  }
  const self = mustCard(player.id);
  self.abilities.forEach((ability, index) => {
    if (ability.kind === "fast" && !limitBlocked(state, player.id, ability) && player.resources >= (ability.resources ?? 0)) {
      out.push({ command: { type: "useReaction", id: `inv:${index}` }, label: ability.label, group: "special" });
    }
  });
  out.push({ command: { type: "endTurn" }, label: tx("End turn", "结束回合"), group: "basic" });
  return out;
}

export function createGame(options: {
  campaign: { difficulty: Difficulty; investigatorId: string; deck: { id: string; count: number }[]; physicalTrauma: number; mentalTrauma: number; extraTokens: TokenKind[]; log?: { id: string; value?: string }[] };
  scenarioId: string;
  seed?: number;
  autoAssign?: "ask" | "investigator";
  tokenQueue?: TokenKind[];
}): GameState {
  const scenario = getScenario(options.scenarioId);
  const seed = options.seed ?? 1;
  const state: GameState = {
    seed,
    rng: seed >>> 0,
    campaignId: "night-of-the-zealot",
    scenarioId: options.scenarioId,
    difficulty: options.campaign.difficulty,
    round: 0,
    phase: "mulligan",
    leadId: options.campaign.investigatorId,
    activeId: options.campaign.investigatorId,
    investigators: {},
    order: [options.campaign.investigatorId],
    cards: {},
    locations: {},
    layout: scenario.layout,
    agenda: [],
    agendaIndex: 0,
    doom: 0,
    act: [],
    actIndex: 0,
    encounterDeck: [],
    encounterDiscard: [],
    victory: [],
    setAside: [],
    removed: [],
    sideDecks: {},
    chaosBag: buildChaosBag(options.campaign.difficulty, options.campaign.extraTokens),
    skillTest: null,
    pending: null,
    reactions: [],
    log: [],
    nextId: 1,
    flags: {},
    tokenQueue: options.tokenQueue ? [...options.tokenQueue] : [],
    resolution: null,
    drawQueue: [],
    continuing: "none",
    rules: scenario.rules,
    scenarioName: scenario.name,
    locationNames: {},
    soak: null,
    attackQueue: [],
    queuedAction: null,
    autoAssign: options.autoAssign ?? "ask",
    campaignNotes: (options.campaign.log ?? []).map((entry) => entry.id),
    campaignValues: Object.fromEntries((options.campaign.log ?? []).filter((entry) => entry.value).map((entry) => [entry.id, entry.value!])),
    spawnRedirect: {},
  };
  const id = options.campaign.investigatorId;
  const deck: string[] = [];
  for (const line of options.campaign.deck) {
    for (let i = 0; i < line.count; i++) deck.push(makeCard(state, line.id));
  }
  const shuffled = shuffle(deck, state.rng);
  state.rng = shuffled.rng;
  const hand = shuffled.items.slice(-5);
  const rest = shuffled.items.slice(0, -5);
  state.investigators[id] = {
    id,
    damage: options.campaign.physicalTrauma,
    horror: options.campaign.mentalTrauma,
    resources: 5,
    clues: 0,
    actions: 0,
    locationId: "",
    deck: rest,
    hand,
    discard: [],
    play: [],
    threat: [],
    engaged: [],
    defeated: false,
    resigned: false,
    killed: false,
    tomeAction: false,
    limits: {},
    mods: [],
    flags: {},
    mindOverMatter: false,
  };
  for (const iid of [...state.agenda, ...state.act]) void iid;
  scenario.setup(state);
  for (const agendaId of scenario.agendas) state.agenda.push(agendaId);
  for (const actId of scenario.acts) state.act.push(actId);
  say(state, scenario.intro.en, scenario.intro.zh, "mythos");
  say(state, "Draw your opening five. Set any aside to redraw them once.", "抽取5张起始手牌。你可以弃回其中任意张并重抽一次。");
  return state;
}

export function setResolution(state: GameState, result: ResolutionResult): void {
  state.resolution = result;
  state.phase = "resolution";
  addLocationVictory(state);
  say(state, result.title.en, result.title.zh, result.id === "R3" || result.killed ? "bad" : "good");
}

function addLocationVictory(state: GameState): void {
  for (const [id, place] of Object.entries(state.locations)) {
    if (!place.inPlay || !place.revealed || place.clues > 0) continue;
    const victory = cardDef(id).location?.victory;
    if (victory) {
      const iid = makeCard(state, id);
      state.victory.push(iid);
    }
  }
}

export function victoryXp(state: GameState): number {
  return state.victory.reduce((sum, iid) => sum + (cardDef(state.cards[iid]!).victory ?? cardDef(state.cards[iid]!).location?.victory ?? 0), 0);
}

export function queueTokens(state: GameState, faces: TokenKind[]): GameState {
  const next = structuredClone(state);
  next.tokenQueue.push(...faces);
  return next;
}

export { makeCard, say, discoverClues, checkAgenda, spawnEnemy, drawEncounter };
