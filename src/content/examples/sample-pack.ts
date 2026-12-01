/**
 * Worked example of a content pack. It is NOT imported by the game.
 * To enable it, import this file from src/content/index.ts.
 *
 * The card below is original sample content, not a published Arkham card.
 */
import type { ScenarioHooks } from "../../engine/model.ts";
import { registerCampaign, registerCard, registerDeck, registerPack, registerScenario } from "../../engine/registry.ts";
import { tx } from "../build.ts";

export function registerSamplePack(): void {
  registerPack("sample-lantern");
  registerCard({
    id: "sample-lantern",
    name: tx("Cellar Lantern", "地窖提灯"),
    type: "asset",
    faction: "neutral",
    level: 0,
    deckLimit: 2,
    quantity: 2,
    traits: ["Item", "Tool"],
    cost: 1,
    icons: { intellect: 1 },
    slots: ["hand"],
    keywords: [],
    text: tx(
      "Action: investigate. This location's shroud is 1 lower for that test.",
      "行动：调查。该次检定中，此地迷雾降低1点。",
    ),
    abilities: [{
      id: "sample-lantern-light",
      kind: "action",
      effect: "investigate",
      label: tx("Shine the lantern", "举起提灯"),
      params: { shroud: 1 },
    }],
    countsTowardDeckSize: true,
  });

  const scenario: ScenarioHooks = {
    id: "sample-cellar",
    name: tx("The Quiet Cellar", "安静的地窖"),
    intro: tx("A one-room example scenario.", "一个单地点的示例冒险。"),
    rules: tx("Investigate, then spend 1 clue to advance.", "调查，然后花费1个线索推进。"),
    layout: [["sample-cellar-loc"]],
    sets: [],
    agendas: [],
    acts: [],
    setup() {},
    tokenModifier() {
      return { modifier: 0 };
    },
    afterToken() {},
    onAgenda() {},
    onAct() {},
    canSpendAct() {
      return { ok: false, cost: 1, window: "turn" };
    },
  };
  registerScenario(scenario);
  registerCampaign({
    id: "sample-campaign",
    name: tx("Sample Campaign", "示例剧本"),
    scenarios: ["sample-cellar"],
    intro: tx("Shows how a campaign module is registered.", "演示如何登记一个剧本模块。"),
  });
  registerDeck({
    id: "sample-deck",
    investigatorId: "01002",
    name: tx("Example lantern list", "示例提灯牌表"),
    note: tx("Not a legal deck by itself; it only shows the deck record.", "它本身不是合法牌组，只演示牌表结构。"),
    cards: [{ id: "sample-lantern", count: 2 }],
  });
}
