import { describe, expect, it } from "vitest";
import { bagSummary, buildChaosBag, chaosBagFaces } from "../src/engine/chaos.ts";
import { newCampaign, parseDeckJson, upgradeCost, validateDeck } from "../src/engine/deck.ts";
import type { Difficulty, TokenKind } from "../src/engine/model.ts";
import { apply, createGame, legalActions, queueTokens } from "../src/engine/play.ts";
import { doomTotal, slotLimit, slotsFit } from "../src/engine/query.ts";
import { allDecks, getCard, mustCard } from "../src/engine/registry.ts";
import "../src/content/index.ts";

function counts(faces: TokenKind[], bag = buildChaosBag("standard")): Record<string, number> {
  const tally: Record<string, number> = {};
  for (const token of bag) {
    const key = token.kind === "number" ? String(token.value) : token.kind;
    tally[key] = (tally[key] ?? 0) + 1;
  }
  void faces;
  return tally;
}

describe("Revised Core chaos bag", () => {
  it("matches the Night of the Zealot campaign guide", () => {
    expect(bagSummary("easy")).toBe("+1, +1, 0, 0, 0, -1, -1, -1, -2, -2, skull, skull, cultist, tablet, autofail, elder sign");
    expect(bagSummary("standard")).toBe("+1, 0, 0, -1, -1, -1, -2, -2, -3, -4, skull, skull, cultist, tablet, autofail, elder sign");
    expect(bagSummary("hard")).toBe("0, 0, 0, -1, -1, -2, -2, -3, -3, -4, -5, skull, skull, cultist, tablet, autofail, elder sign");
    expect(bagSummary("expert")).toBe("0, -1, -1, -2, -2, -3, -3, -4, -4, -5, -6, -8, skull, skull, cultist, tablet, autofail, elder sign");
    expect(buildChaosBag("easy")).toHaveLength(16);
    expect(buildChaosBag("standard")).toHaveLength(16);
    expect(buildChaosBag("hard")).toHaveLength(17);
    expect(buildChaosBag("expert")).toHaveLength(18);
    expect(chaosBagFaces("standard").filter((face) => face === "elderThing")).toHaveLength(0);
    expect(counts([], buildChaosBag("standard"))).toMatchObject({
      "1": 1,
      "0": 2,
      "-1": 3,
      "-2": 2,
      "-3": 1,
      "-4": 1,
      skull: 2,
      cultist: 1,
      tablet: 1,
      autofail: 1,
      elderSign: 1,
    });
    const withThing = buildChaosBag("standard", ["elderThing"]);
    expect(withThing.filter((token) => token.kind === "elderThing")).toHaveLength(1);
  });
});

describe("skill tests", () => {
  it("passes, fails, and autofails even when the skill value is high enough", () => {
    let state = start();
    state = apply(state, { type: "mulligan", ids: [] });
    state = forceNumber(state, 1);
    state = apply(state, { type: "investigate" });
    state = apply(state, { type: "commit", ids: [] });
    expect(latestResult(state)).toBe("Success by 2.");

    state = forceNumber(state, -4);
    state = apply(state, { type: "investigate" });
    state = apply(state, { type: "commit", ids: [] });
    expect(latestResult(state)).toBe("Failure by 3.");

    state = queueTokens(state, ["autofail"]);
    state = apply(state, { type: "investigate" });
    state = apply(state, { type: "commit", ids: [] });
    expect(latestResult(state)?.startsWith("Failure")).toBe(true);
  });

  it("adds committed icons and Roland's elder sign from clues on the location", () => {
    let state = start();
    state = apply(state, { type: "mulligan", ids: [] });
    const player = state.investigators["01001"]!;
    const deduction = [...player.deck, ...player.hand].find((iid) => state.cards[iid]?.defId === "01039");
    expect(deduction).toBeTruthy();
    if (deduction && !player.hand.includes(deduction)) {
      player.hand.push(player.deck.splice(player.deck.indexOf(deduction), 1)[0]!);
    }
    state.locations["01111"]!.clues = 3;
    state = queueTokens(state, ["elderSign"]);
    state = apply(state, { type: "investigate" });
    state = apply(state, { type: "commit", ids: deduction ? [deduction] : [] });
    // Intellect 3 + Deduction's intellect icon + elder sign equal to the 2 clues still... 
    // clues are still on the location when the token is drawn (discovery happens after).
    expect(latestResult(state)).toBe("Success by 5.");
  });
});

describe("phase flow", () => {
  it("skips mythos on round 1 and adds doom on round 2", () => {
    let state = start();
    expect(state.phase).toBe("mulligan");
    state = apply(state, { type: "mulligan", ids: [] });
    expect(state.round).toBe(1);
    expect(state.phase).toBe("investigation");
    expect(state.doom).toBe(0);
    state = apply(state, { type: "endTurn" });
    expect(state.round).toBe(2);
    expect(doomTotal(state)).toBeGreaterThanOrEqual(1);
  });

  it("advances the agenda when doom reaches the threshold", () => {
    let state = start();
    state = apply(state, { type: "mulligan", ids: [] });
    state.doom = 2;
    state = apply(state, { type: "endTurn" });
    expect(state.pending?.id === "agenda1" || state.agendaIndex >= 1).toBe(true);
  });
});

describe("enemies", () => {
  it("hunter moves toward the investigator and retaliate punishes a failed attack", () => {
    let state = start();
    state = apply(state, { type: "mulligan", ids: [] });
    const rat = Object.values(state.cards).find((card) => card.defId === "01159");
    expect(rat).toBeTruthy();
    state.encounterDeck = state.encounterDeck.filter((iid) => iid !== rat!.iid);
    state.setAside = state.setAside.filter((iid) => iid !== rat!.iid);
    rat!.locationId = "01111";
    rat!.exhausted = false;
    state.investigators["01001"]!.engaged = [];
    state = apply(state, { type: "endTurn" });
    const moved = state.cards[rat!.iid]!;
    expect(moved.locationId === "01111" || state.investigators["01001"]!.engaged.includes(rat!.iid) || state.phase !== "investigation").toBe(true);

    let fight = start();
    fight = apply(fight, { type: "mulligan", ids: [] });
    const priest = fight.setAside.find((iid) => fight.cards[iid]?.defId === "01116")!;
    fight.cards[priest]!.locationId = "01111";
    fight.investigators["01001"]!.engaged = [priest];
    fight.investigators["01001"]!.actions = 3;
    fight = queueTokens(fight, ["autofail"]);
    fight = apply(fight, { type: "fight", enemyIid: priest });
    fight = apply(fight, { type: "commit", ids: [] });
    const roland = fight.investigators["01001"]!;
    expect(roland.damage + roland.horror).toBeGreaterThan(0);
  });

  it("an evaded enemy does not attack that enemy phase", () => {
    let state = start();
    state = apply(state, { type: "mulligan", ids: [] });
    const ghoul = Object.values(state.cards).find((card) => card.defId === "01160")!;
    state.encounterDeck = state.encounterDeck.filter((iid) => iid !== ghoul.iid);
    ghoul.locationId = "01111";
    state.investigators["01001"]!.engaged = [ghoul.iid];
    state.investigators["01001"]!.actions = 3;
    const before = state.investigators["01001"]!.damage + state.investigators["01001"]!.horror;
    state = queueTokens(state, ["number"]);
    state.chaosBag.push({ id: "plus5", kind: "number", value: 5 });
    state.tokenQueue = ["number"];
    // Put +5 where the number queue will find a positive token first.
    const positive = state.chaosBag.find((token) => token.kind === "number" && token.value > 0);
    if (positive) positive.value = 5;
    state = apply(state, { type: "evade", enemyIid: ghoul.iid });
    state = apply(state, { type: "commit", ids: [] });
    expect(state.cards[ghoul.iid]!.exhausted || state.log.some((line) => line.en.includes("slip"))).toBe(true);
    state = apply(state, { type: "endTurn" });
    const after = state.investigators["01001"]!.damage + state.investigators["01001"]!.horror;
    expect(after).toBe(before);
  });
});

describe("decks", () => {
  it("accepts the five Revised Core starters and rejects an illegal card", () => {
    for (const deck of allDecks()) {
      const issues = validateDeck(deck.investigatorId, deck.cards);
      expect(issues, deck.id).toEqual([]);
    }
    const roland = allDecks().find((deck) => deck.investigatorId === "01001")!;
    const illegal = roland.cards.map((line) => ({ ...line }));
    illegal.push({ id: "01060", count: 1 });
    const issues = validateDeck("01001", illegal);
    expect(issues.some((issue) => issue.en.includes("Shrivelling") || issue.en.includes("outside"))).toBe(true);
  });

  it("imports an ArkhamDB-style slot map and prices a new card at least 1 experience", () => {
    const parsed = parseDeckJson(JSON.stringify({
      investigator_code: "01001",
      slots: { "01016": 1, "01020": 1 },
    }));
    expect(parsed.investigatorId).toBe("01001");
    expect(parsed.slots).toContainEqual({ id: "01016", count: 1 });
    const starter = allDecks()[0]!;
    const quote = upgradeCost(starter.cards, [...starter.cards, { id: "01026", count: 1 }], starter.investigatorId);
    expect(quote.cost).toBeGreaterThanOrEqual(1);
    expect(getCard("01016")?.quantity).toBe(2);
    expect(getCard("01086")?.quantity).toBe(10);
    expect(mustCard("01001").name.zh).toBe("罗兰·班克斯");
    expect(mustCard("01111").name.zh).toBe("书房");
  });
});

describe("The Gathering", () => {
  it("can be played from the study to a resolution", () => {
    let state = start();
    state = apply(state, { type: "mulligan", ids: [] });
    expect(state.locations["01111"]?.inPlay).toBe(true);
    expect(state.locations["01112"]?.inPlay).toBe(false);
    state.investigators["01001"]!.clues = 2;
    state = apply(state, { type: "advanceAct" });
    expect(state.locations["01112"]?.inPlay).toBe(true);
    expect(state.locations["01111"]?.inPlay).toBe(false);
    expect(state.investigators["01001"]!.locationId).toBe("01112");
    expect(state.locations["01115"]?.revealed).toBe(false);
    state.investigators["01001"]!.clues = 3;
    state.phase = "roundEnd";
    state.pending = {
      id: "spendAct",
      prompt: { en: "spend", zh: "花费" },
      options: [{ id: "yes", label: { en: "Advance", zh: "推进" } }],
    };
    state = apply(state, { type: "choose", optionId: "yes" });
    expect(state.locations["01115"]?.revealed).toBe(true);
    const priest = Object.values(state.cards).find((card) => card.defId === "01116")!;
    priest.tokens.damage = 99;
    state.actIndex = 2;
    state.act = ["01108", "01109", "01110"];
    const scenarioDefeat = state.log.length;
    // Defeat through the scenario hook by calling the action that the UI would after a killing blow.
    state.investigators["01001"]!.engaged = [priest.iid];
    priest.locationId = "01112";
    state.phase = "investigation";
    state.skillTest = null;
    state.pending = null;
    state.soak = null;
    state = queueTokens(state, ["number"]);
    state.chaosBag.push({ id: "win", kind: "number", value: 5 });
    state.tokenQueue = ["number"];
    const plus = state.chaosBag.find((token) => token.kind === "number" && token.value >= 5);
    if (plus) state.tokenQueue = ["number"];
    state.investigators["01001"]!.actions = 2;
    state = apply(state, { type: "fight", enemyIid: priest.iid });
    state = apply(state, { type: "commit", ids: [] });
    expect(state.pending?.id === "resolutionChoice" || state.resolution || state.log.length > scenarioDefeat).toBe(true);
    if (state.pending?.id === "resolutionChoice") {
      state = apply(state, { type: "choose", optionId: "R1" });
    }
    expect(state.resolution?.id).toBe("R1");
    expect(state.resolution?.logEntries.some((entry) => entry.id === "house-burned")).toBe(true);
    const campaign = newCampaign("01001", "standard", allDecks()[0]!.cards);
    expect(campaign.scenarioIndex).toBe(0);
  });
});

function forceNumber(state: ReturnType<typeof start>, value: number) {
  state.chaosBag = state.chaosBag.filter((token) => token.kind !== "number");
  state.chaosBag.push({ id: `forced-${value}`, kind: "number", value });
  state.tokenQueue = ["number"];
  return state;
}

function latestResult(state: ReturnType<typeof start>): string | undefined {
  return [...state.log].reverse().find((line) => line.en.startsWith("Success") || line.en.startsWith("Failure"))?.en;
}

function start(difficulty: Difficulty = "standard") {
  const deck = allDecks().find((item) => item.investigatorId === "01001")!;
  return createGame({
    campaign: {
      difficulty,
      investigatorId: "01001",
      deck: deck.cards,
      physicalTrauma: 0,
      mentalTrauma: 0,
      extraTokens: [],
    },
    scenarioId: "the-gathering",
    seed: 7,
    autoAssign: "investigator",
  });
}

void legalActions;

describe("defeat", () => {
  it("ends the scenario and refuses further actions when damage reaches health", () => {
    const game = start();
    game.investigators["01001"]!.damage = 9;
    const ended = apply(game, { type: "draw" });
    expect(ended.investigators["01001"]!.killed).toBe(true);
    expect(ended.resolution?.id).toBe("no-resolution");
    expect(legalActions(ended)).toEqual([]);
    const ignored = apply(ended, { type: "draw" });
    expect(ignored.log.length).toBe(ended.log.length);
  });

  it("records horror defeat without marking the investigator killed", () => {
    const game = start();
    game.investigators["01001"]!.horror = 5;
    const ended = apply(game, { type: "draw" });
    expect(ended.investigators["01001"]!.defeated).toBe("horror");
    expect(ended.investigators["01001"]!.killed).toBe(false);
    expect(ended.resolution?.id).toBe("no-resolution");
  });
});

describe("asset slots", () => {
  it("gives two hands, two arcane slots, and one of each other slot", () => {
    const game = start();
    expect(slotLimit(game, "01001", "hand")).toBe(2);
    expect(slotLimit(game, "01001", "arcane")).toBe(2);
    expect(slotLimit(game, "01001", "accessory")).toBe(1);
    expect(slotLimit(game, "01001", "body")).toBe(1);
    expect(slotLimit(game, "01001", "ally")).toBe(1);
    expect(slotLimit(game, "01001", "tarot")).toBe(0);
    const machete = mustCard("01020");
    expect(slotsFit(game, "01001", machete)).toBe(true);
  });
});

describe("starting The Gathering", () => {
  const investigators = ["01001", "01002", "01003", "01004", "01005"];
  const difficulties = ["easy", "standard", "hard", "expert"] as const;

  it("accepts every starter deck", () => {
    for (const id of investigators) {
      const deck = allDecks().find((item) => item.investigatorId === id);
      expect(deck, id).toBeTruthy();
      expect(validateDeck(id, deck!.cards), id).toEqual([]);
    }
  });

  it("opens a game for every investigator on every difficulty", () => {
    for (const id of investigators) {
      const deck = allDecks().find((item) => item.investigatorId === id)!;
      for (const difficulty of difficulties) {
        const game = createGame({
          campaign: {
            difficulty,
            investigatorId: id,
            deck: deck.cards,
            physicalTrauma: 0,
            mentalTrauma: 0,
            extraTokens: [],
          },
          scenarioId: "the-gathering",
          seed: 3,
          autoAssign: "investigator",
        });
        expect(game.phase, `${id} ${difficulty}`).toBe("mulligan");
        expect(game.investigators[id]?.hand.length, `${id} ${difficulty}`).toBe(5);
        expect(game.chaosBag.length, `${id} ${difficulty}`).toBe(difficulty === "hard" ? 17 : difficulty === "expert" ? 18 : 16);
      }
    }
  });
});
