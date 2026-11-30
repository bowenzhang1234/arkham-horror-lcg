import type { CardDef, ScenarioHooks } from "./model.ts";

export interface DeckListDef {
  id: string;
  name: { en: string; zh: string };
  investigatorId: string;
  cards: { id: string; count: number }[];
  note: { en: string; zh: string };
}

export interface CampaignDef {
  id: string;
  name: { en: string; zh: string };
  scenarios: string[];
  intro: { en: string; zh: string };
}

const cards = new Map<string, CardDef>();
const scenarios = new Map<string, ScenarioHooks>();
const campaigns = new Map<string, CampaignDef>();
const decks = new Map<string, DeckListDef>();
const packs = new Set<string>();

export function registerPack(id: string): void {
  packs.add(id);
}

export function registerCard(card: CardDef): void {
  cards.set(card.id, card);
}

export function registerScenario(scenario: ScenarioHooks): void {
  scenarios.set(scenario.id, scenario);
}

export function registerCampaign(campaign: CampaignDef): void {
  campaigns.set(campaign.id, campaign);
}

export function registerDeck(deck: DeckListDef): void {
  decks.set(deck.id, deck);
}

export function getCard(id: string): CardDef | undefined {
  return cards.get(id);
}

export function mustCard(id: string): CardDef {
  const card = cards.get(id);
  if (!card) throw new Error(`No card registered: ${id}`);
  return card;
}

export function allCards(): CardDef[] {
  return [...cards.values()];
}

export function getScenario(id: string): ScenarioHooks {
  const scenario = scenarios.get(id);
  if (!scenario) throw new Error(`No scenario registered: ${id}`);
  return scenario;
}

export function allScenarios(): ScenarioHooks[] {
  return [...scenarios.values()];
}

export function getCampaign(id: string): CampaignDef {
  const campaign = campaigns.get(id);
  if (!campaign) throw new Error(`No campaign registered: ${id}`);
  return campaign;
}

export function allCampaigns(): CampaignDef[] {
  return [...campaigns.values()];
}

export function allDecks(): DeckListDef[] {
  return [...decks.values()];
}

export function decksFor(investigatorId: string): DeckListDef[] {
  return allDecks().filter((deck) => deck.investigatorId === investigatorId);
}

export function registeredPacks(): string[] {
  return [...packs];
}
