import { registerEncounterCards } from "./encounters.ts";
import { registerNightOfTheZealot } from "./campaign.ts";
import { registerStarterDecks } from "./decks.ts";
import "./gathering.ts";
import "./investigators.ts";
import { registerPlayerCards } from "./playerCards.ts";

let ready = false;

/** Load the Revised Core / Night of the Zealot pack. Further packs call the same registry. */
export function loadContent(): void {
  if (ready) return;
  ready = true;
  registerPlayerCards();
  registerEncounterCards();
  registerStarterDecks();
  registerNightOfTheZealot();
}

loadContent();
