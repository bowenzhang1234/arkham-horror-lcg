import type { CardLang, CardView } from "../cards-ui/index.ts";
import "../content/index.ts";
import { allDecks, allCards, getScenario, mustCard } from "../engine/registry.ts";
import { toCardView } from "../ui/cardView.ts";

export function studioIds(): string[] {
  const ids = new Set<string>();
  for (const deck of allDecks()) {
    if (!deck.id.startsWith("starter-")) continue;
    ids.add(deck.investigatorId);
    for (const line of deck.cards) ids.add(line.id);
  }
  const scenario = getScenario("the-gathering");
  for (const id of [...scenario.agendas, ...scenario.acts]) ids.add(id);
  for (const row of scenario.layout) for (const id of row) if (id) ids.add(id);
  ids.add("01104");
  ids.add("01117");
  const sets = new Set(scenario.sets);
  for (const card of allCards()) {
    if (card.encounterSet && sets.has(card.encounterSet)) ids.add(card.id);
  }
  return [...ids];
}

export function studioCards(lang: CardLang): CardView[] {
  return studioIds().map((id) => toCardView(mustCard(id), lang));
}
