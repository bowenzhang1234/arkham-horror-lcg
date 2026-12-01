import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { allCards, allDecks, getScenario } from "../src/engine/registry.ts";
import "../src/content/index.ts";

function imageOk(stem: string): boolean {
  for (const ext of [".png", ".jpg", ".jpeg", ".webp"]) {
    const path = resolve("public/cards", `${stem}${ext}`);
    if (!existsSync(path)) continue;
    const buf = readFileSync(path);
    if (buf.length < 4000) continue;
    if (buf[0] === 0x89 && buf.toString("ascii", 1, 4) === "PNG") return true;
    if (buf[0] === 0xff && buf[1] === 0xd8) return true;
    if (buf.toString("ascii", 0, 4) === "RIFF") return true;
  }
  return false;
}

/** Beginner decks plus every Gathering agenda, act, location, enemy, and treachery the table can show. */
export function requiredCardArt(): string[] {
  const ids = new Set<string>();
  for (const deck of allDecks()) {
    if (!deck.id.startsWith("starter-")) continue;
    ids.add(deck.investigatorId);
    for (const line of deck.cards) ids.add(line.id);
  }
  const scenario = getScenario("the-gathering");
  const sets = new Set(scenario.sets);
  for (const id of [...scenario.agendas, ...scenario.acts]) ids.add(id);
  for (const row of scenario.layout) {
    for (const id of row) {
      if (!id) continue;
      ids.add(id);
      ids.add(`${id}b`);
    }
  }
  for (const card of allCards()) {
    if (card.encounterSet && sets.has(card.encounterSet)) ids.add(card.id);
    if (card.id === "01117") ids.add(card.id);
  }
  return [...ids].sort();
}

describe("official card art", () => {
  it("has an image file for every beginner-deck and Gathering card", () => {
    const missing = requiredCardArt().filter((id) => !imageOk(id));
    expect(missing).toEqual([]);
  });
});
