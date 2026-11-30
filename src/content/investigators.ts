import type { CardDef, Faction } from "../engine/model.ts";
import { registerCard } from "../engine/registry.ts";
import { act, card, tx } from "./build.ts";

const option = (factions: Faction[], max: number) => ({ factions, min: 0, max });

function investigator(def: CardDef): void {
  registerCard(def);
}

investigator(card({
  id: "01001",
  type: "investigator",
  faction: "guardian",
  unique: true,
  subname: tx("The Fed", "联邦探员"),
  health: 9,
  sanity: 5,
  text: tx(
    "Reaction, once each round, after you defeat an enemy: discover 1 clue at your location. Elder Sign: +1 for each clue still on your location.",
    "反应，每轮一次，在你击败一名敌人后：发现你所在地点的1个线索。远古印记：你所在地点每有1个线索，+1。",
  ),
  investigator: {
    skills: { willpower: 3, intellect: 3, combat: 4, agility: 2 },
    health: 9,
    sanity: 5,
    deckSize: 30,
    options: [option(["guardian", "neutral"], 5), option(["seeker"], 2)],
    required: ["01006", "01007"],
    elder: "clues",
  },
  abilities: [
    act("01001", "reaction", "discover", tx("After a defeat: discover 1 clue", "击败敌人后：发现1个线索"), {
      trigger: "afterDefeatEnemy",
      limit: { per: "round", n: 1 },
      params: { n: 1 },
    }),
  ],
}));

investigator(card({
  id: "01002",
  type: "investigator",
  faction: "seeker",
  unique: true,
  subname: tx("The Librarian", "图书管理员"),
  health: 5,
  sanity: 9,
  text: tx(
    "You have one extra action each turn, and it may only be spent on a Tome action. Elder Sign: +0. If you succeed, draw 1 card for each Tome you control.",
    "你每回合多一次行动，且只能用于书籍的行动能力。远古印记：+0。若成功，你每控制一本书籍就抽1张牌。",
  ),
  investigator: {
    skills: { willpower: 3, intellect: 5, combat: 2, agility: 2 },
    health: 5,
    sanity: 9,
    deckSize: 30,
    options: [option(["seeker", "neutral"], 5), option(["mystic"], 2)],
    required: ["01008", "01009"],
    elder: "daisy",
    tomeAction: true,
  },
}));

investigator(card({
  id: "01003",
  type: "investigator",
  faction: "rogue",
  unique: true,
  subname: tx("The Ex-Con", "前科犯"),
  health: 8,
  sanity: 6,
  text: tx(
    "Fast, once each turn: spend 2 resources to take an extra action. Elder Sign: +2. If you succeed, gain 2 resources.",
    "快速，每回合一次：花费2资源，获得一次额外行动。远古印记：+2。若成功，获得2资源。",
  ),
  investigator: {
    skills: { willpower: 2, intellect: 3, combat: 3, agility: 4 },
    health: 8,
    sanity: 6,
    deckSize: 30,
    options: [option(["rogue", "neutral"], 5), option(["guardian"], 2)],
    required: ["01010", "01011"],
    elder: "skids",
    paidAction: true,
  },
  abilities: [
    act("01003", "fast", "gainAction", tx("Spend 2 resources: extra action", "花费2资源：额外行动"), {
      resources: 2,
      limit: { per: "turn", n: 1 },
      params: { n: 1 },
    }),
  ],
}));

investigator(card({
  id: "01004",
  type: "investigator",
  faction: "mystic",
  unique: true,
  subname: tx("The Waitress", "女服务员"),
  health: 6,
  sanity: 8,
  text: tx(
    "Reaction, once each phase, after horror is placed on Agnes: deal 1 damage to an enemy at your location. Elder Sign: +1 for each horror on Agnes.",
    "反应，每阶段一次，在恐惧放到艾格尼丝身上后：对你所在地点的一名敌人造成1点伤害。远古印记：艾格尼丝每有1点恐惧，+1。",
  ),
  investigator: {
    skills: { willpower: 5, intellect: 2, combat: 2, agility: 3 },
    health: 6,
    sanity: 8,
    deckSize: 30,
    options: [option(["mystic", "neutral"], 5), option(["survivor"], 2)],
    required: ["01012", "01013"],
    elder: "horror",
  },
  abilities: [
    act("01004", "reaction", "damageEnemy", tx("Horror on Agnes: 1 damage to an enemy", "艾格尼丝受到恐惧：对敌人造成1点伤害"), {
      trigger: "afterHorrorPlaced",
      limit: { per: "phase", n: 1 },
      params: { n: 1 },
    }),
  ],
}));

investigator(card({
  id: "01005",
  type: "investigator",
  faction: "survivor",
  unique: true,
  subname: tx("The Urchin", "流浪儿"),
  health: 7,
  sanity: 7,
  text: tx(
    "Reaction, once each test: discard a card to cancel the revealed chaos token and draw another. Elder Sign: +0. If Wendy's Amulet is in play, you succeed automatically.",
    "反应，每次检定一次：弃1张牌，取消刚揭示的混乱标记并再抽一个。远古印记：+0。若温蒂的护身符在场，改为自动成功。",
  ),
  investigator: {
    skills: { willpower: 4, intellect: 3, combat: 1, agility: 4 },
    health: 7,
    sanity: 7,
    deckSize: 30,
    options: [option(["survivor", "neutral"], 5), option(["rogue"], 2)],
    required: ["01014", "01015"],
    elder: "wendy",
  },
  abilities: [
    act("01005", "reaction", "redrawToken", tx("Discard a card: redraw the chaos token", "弃1张牌：重抽混乱标记"), {
      trigger: "revealChaosToken",
      limit: { per: "test", n: 1 },
    }),
  ],
}));

export const INVESTIGATOR_IDS = ["01001", "01002", "01003", "01004", "01005"];
