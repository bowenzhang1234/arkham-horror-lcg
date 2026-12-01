import type { CampaignState, GameState } from "./model.ts";
import { getCard } from "./registry.ts";

export function applyResolution(campaign: CampaignState, game: GameState): CampaignState {
  const result = game.resolution;
  if (!result) return campaign;
  const next: CampaignState = structuredClone(campaign);
  const player = game.investigators[campaign.investigatorId];
  if (player?.defeated === "damage") next.physicalTrauma += 1;
  if (player?.defeated === "horror") next.mentalTrauma += 1;
  next.physicalTrauma += result.physicalTrauma;
  next.mentalTrauma += result.mentalTrauma;
  next.unspentXp += result.xp;
  for (const id of result.crossOut) next.log = next.log.filter((entry) => entry.id !== id);
  for (const entry of result.logEntries) {
    next.log = next.log.filter((item) => item.id !== entry.id);
    next.log.push(entry);
  }
  if (result.storyCard && !next.storyCards.includes(result.storyCard) && !next.deck.some((line) => line.id === result.storyCard)) {
    next.storyCards.push(result.storyCard);
  }
  next.history.push({ scenarioId: game.scenarioId, resolution: result.id, xp: result.xp });
  if (result.campaignOver === "win") next.status = "won";
  else if (result.campaignOver === "loss" || result.killed) next.status = "lost";
  else next.scenarioIndex += 1;
  if (next.scenarioIndex >= 3 && next.status === "ongoing") next.status = "won";
  return next;
}

export function storyCardName(id: string): { en: string; zh: string } {
  return getCard(id)?.name ?? { en: id, zh: id };
}
