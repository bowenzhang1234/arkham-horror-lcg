import { describe, expect, it } from "vitest";
import { apply, createGame } from "../src/engine/play.ts";
import { canEnter } from "../src/engine/query.ts";
import { allDecks } from "../src/engine/registry.ts";
import "../src/content/index.ts";

describe("The Gathering map", () => {
  it("moves from the study to the hall, attic, cellar, and parlor", () => {
    const deck = allDecks().find((item) => item.investigatorId === "01004")!;
    let game = createGame({
      campaign: {
        difficulty: "standard",
        investigatorId: "01004",
        deck: deck.cards,
        physicalTrauma: 0,
        mentalTrauma: 0,
        extraTokens: [],
      },
      scenarioId: "the-gathering",
      seed: 4,
    });
    game = apply(game, { type: "mulligan", ids: [] });
    expect(game.investigators["01004"]!.locationId).toBe("01111");
    expect(canEnter(game, "01112")).toBe(false);
    game.investigators["01004"]!.clues = 2;
    game = apply(game, { type: "advanceAct" });
    expect(game.investigators["01004"]!.locationId).toBe("01112");
    game = apply(game, { type: "move", locationId: "01113" });
    expect(game.investigators["01004"]!.locationId).toBe("01113");
    game = apply(game, { type: "move", locationId: "01112" });
    game = apply(game, { type: "move", locationId: "01114" });
    expect(game.investigators["01004"]!.locationId).toBe("01114");
    expect(canEnter(game, "01115")).toBe(false);
    game.locations["01115"]!.revealed = true;
    game = apply(game, { type: "move", locationId: "01112" });
    game = apply(game, { type: "move", locationId: "01115" });
    expect(game.investigators["01004"]!.locationId).toBe("01115");
  });
});
