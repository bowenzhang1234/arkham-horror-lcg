import { describe, expect, it } from "vitest";
import { apply, createGame, legalActions } from "../src/engine/play.ts";
import { actionProgress, skillBreakdown, skillValue, soakPool, usesLeft } from "../src/engine/query.ts";
import { allDecks } from "../src/engine/registry.ts";
import "../src/content/index.ts";

function equipped() {
  const deck = allDecks().find((item) => item.investigatorId === "01001")!;
  const game = createGame({
    campaign: {
      difficulty: "standard",
      investigatorId: "01001",
      deck: deck.cards,
      physicalTrauma: 0,
      mentalTrauma: 0,
      extraTokens: [],
    },
    scenarioId: "the-gathering",
    seed: 3,
  });
  const player = game.investigators["01001"]!;
  const take = (defId: string) => {
    for (const pile of [player.hand, player.deck, player.discard]) {
      const index = pile.findIndex((iid) => game.cards[iid]?.defId === defId);
      if (index >= 0) return pile.splice(index, 1)[0]!;
    }
    throw new Error(`missing ${defId}`);
  };
  const gun = take("01016");
  const cop = take("01018");
  const dog = take("01021");
  player.play.push(gun, cop, dog);
  game.cards[gun]!.tokens.ammo = 2;
  game.cards[dog]!.tokens.damage = 1;
  game.cards[cop]!.exhausted = true;
  return game;
}

describe("loadout summary", () => {
  it("names standing bonuses separately from a weapon's fight bonus", () => {
    const game = equipped();
    const combat = skillBreakdown(game, "01001", "combat");
    expect(combat.printed).toBe(4);
    expect(combat.total).toBe(5);
    expect(combat.total).toBe(skillValue(game, "01001", "combat"));
    expect(combat.lines).toEqual(expect.arrayContaining([
      expect.objectContaining({ amount: 1, when: "always" }),
      expect.objectContaining({ label: expect.objectContaining({ en: ".45 Automatic" }), amount: 1, when: "fight" }),
    ]));
    expect(soakPool(game, "01001")).toEqual({ damage: 4, horror: 3 });
    expect(usesLeft(game, "01001")).toEqual([{ type: "ammo", remaining: 2, max: 4 }]);
    expect(game.investigators["01001"]!.play.filter((iid) => game.cards[iid]?.exhausted)).toHaveLength(1);
  });

  it("counts the action the investigator is on, and grows the budget when a bonus is granted", () => {
    expect(actionProgress(3, 3)).toEqual({ current: 1, max: 3 });
    expect(actionProgress(2, 3)).toEqual({ current: 2, max: 3 });
    expect(actionProgress(1, 3)).toEqual({ current: 3, max: 3 });
    expect(actionProgress(0, 3)).toEqual({ current: 3, max: 3 });
    expect(actionProgress(4, 4)).toEqual({ current: 1, max: 4 });
    expect(actionProgress(1, 4)).toEqual({ current: 4, max: 4 });
  });

  it("still offers a gun's fight from the equipped card", () => {
    const game = apply(equipped(), { type: "mulligan", ids: [] });
    const gun = game.investigators["01001"]!.play.find((iid) => game.cards[iid]?.defId === "01016");
    const fight = legalActions(game).find((action) => action.command.type === "activate" && action.command.cardIid === gun);
    expect(fight?.label.zh).toContain("攻击");
  });
});
