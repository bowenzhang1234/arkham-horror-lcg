import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { apply, createGame, legalActions } from "../src/engine/play.ts";
import { allDecks } from "../src/engine/registry.ts";
import "../src/content/index.ts";
import { legalMoveIds, mapLinkPairs, moveBlockReason, travelPoint } from "../src/ui/locationStage.tsx";
import { pileTop } from "../src/ui/piles.tsx";

describe("table presentation helpers", () => {
  it("draws each connection once, including rooms that are still out of play", () => {
    const links = {
      "01111": ["01112"],
      "01112": ["01111", "01113", "01114", "01115"],
      "01113": ["01112"],
      "01114": ["01112"],
      "01115": ["01112"],
    };
    const pairs = mapLinkPairs(Object.keys(links), (id) => links[id as keyof typeof links] ?? []);
    const keys = pairs.map(([a, b]) => [a, b].sort().join(":"));
    expect(keys).toEqual(["01111:01112", "01112:01113", "01112:01114", "01112:01115"]);
  });

  it("says the hall is not in play until the investigators break out of the study", () => {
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
    expect(moveBlockReason(game, "01111", "01112", "zh")).toBe("尚未入场");
    expect(moveBlockReason(game, "01111", "01113", "en")).toBe("Not connected");
    game.investigators["01004"]!.clues = 2;
    game = apply(game, { type: "advanceAct" });
    expect(moveBlockReason(game, "01112", "01113", "zh")).toBeNull();
    expect(moveBlockReason(game, "01112", "01115", "en")).toBe("Still sealed");
  });

  it("shows the newest player discard at the front and the newest encounter discard at the back", () => {
    expect(pileTop([], "front")).toBeUndefined();
    expect(pileTop(["a", "b", "c"], "front")).toBe("a");
    expect(pileTop(["a", "b", "c"], "back")).toBe("c");
  });

  it("walks the token along the connection and only offers a legal step", () => {
    expect(travelPoint({ x: 10, y: 20 }, { x: 40, y: 80 }, 0)).toEqual({ x: 10, y: 20 });
    expect(travelPoint({ x: 10, y: 20 }, { x: 40, y: 80 }, 1)).toEqual({ x: 40, y: 80 });
    expect(travelPoint({ x: 0, y: 0 }, { x: 100, y: 50 }, 0.5)).toEqual({ x: 50, y: 25 });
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
    expect(legalMoveIds(legalActions(game))).toEqual([]);
    game.locations["01112"]!.inPlay = true;
    game.locations["01112"]!.revealed = true;
    expect(legalMoveIds(legalActions(game))).toEqual(["01112"]);
  });

  it("does not paint a bright cartoon sclera on the card back", () => {
    const source = readFileSync(new URL("../src/ui/GothicCardBack.tsx", import.meta.url), "utf8");
    expect(source).not.toMatch(/#fff4ee|#f0d2c8|#ffffff|#fff\b/i);
    expect(source).toContain("#020001");
    expect(source).toContain("#6e070e");
    expect(source).toContain("prefers-reduced-motion");
    expect(source).toContain('mixBlendMode: "multiply"');
  });
});
