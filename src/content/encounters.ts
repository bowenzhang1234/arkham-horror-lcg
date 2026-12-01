import { registerCard } from "../engine/registry.ts";
import { act, card, tx, NEUTRAL } from "./build.ts";

const mythos = "mythos" as const;

function enemy(id: string, set: string, stats: { fight: number; evade: number; health: number; damage: number; horror: number; per?: boolean }, extra: Parameters<typeof card>[0] = { id, type: "enemy", faction: mythos, text: tx("", "") }): void {
  registerCard(card({
    ...extra,
    id,
    type: "enemy",
    faction: mythos,
    encounterSet: set,
    quantity: extra.quantity ?? 1,
    countsTowardDeckSize: false,
    deckLimit: 1,
    enemy: {
      fight: stats.fight,
      evade: stats.evade,
      health: stats.health,
      damage: stats.damage,
      horror: stats.horror,
      perInvestigator: stats.per,
      prey: extra.enemy?.prey,
    },
    victory: extra.victory,
    keywords: extra.keywords ?? [],
    text: extra.text,
    spawn: extra.spawn,
    abilities: extra.abilities ?? [],
  }));
}

export function registerEncounterCards(): void {
  enemy("01159", "rats", { fight: 1, evade: 3, health: 1, damage: 1, horror: 0 }, {
    id: "01159", type: "enemy", faction: mythos, quantity: 3, keywords: ["hunter"],
    text: tx("A skittering hunter. It bites for 1 damage.", "一群会猎行的老鼠，撕咬造成1点伤害。"),
  });
  enemy("01160", "ghouls", { fight: 2, evade: 2, health: 2, damage: 1, horror: 1 }, {
    id: "01160", type: "enemy", faction: mythos, quantity: 3,
    text: tx("A common ghoul. It engages whoever draws it.", "普通的食尸鬼，与抽到它的人交战。"),
  });
  enemy("01161", "ghouls", { fight: 3, evade: 3, health: 3, damage: 1, horror: 1 }, {
    id: "01161", type: "enemy", faction: mythos, quantity: 1,
    text: tx("Prey: the investigator with the least health remaining.", "猎物：剩余生命最低的调查员。"),
    enemy: { fight: 3, evade: 3, health: 3, damage: 1, horror: 1, prey: "lowestHealth" },
  });
  registerCard(card({
    id: "01162", type: "treachery", faction: mythos, encounterSet: "ghouls", quantity: 3, countsTowardDeckSize: false, deckLimit: 3,
    text: tx("Revelation: test agility (3). Take 1 damage for each point you fail by.", "显现：敏捷（3）检定。每失败1点受到1点伤害。"),
    abilities: [act("01162", "revelation", "test", tx("Grasping Hands", "攫噬之手"), { test: { skill: "agility", difficulty: 3, failPerPoint: "damage" } })],
  }));
  registerCard(card({
    id: "01163", type: "treachery", faction: mythos, encounterSet: "striking-fear", quantity: 3, countsTowardDeckSize: false, deckLimit: 3,
    text: tx("Revelation: test willpower (3). Take 1 horror for each point you fail by.", "显现：意志（3）检定。每失败1点受到1点恐惧。"),
    abilities: [act("01163", "revelation", "test", tx("Rotting Remains", "腐烂的尸体"), { test: { skill: "willpower", difficulty: 3, failPerPoint: "horror" } })],
  }));
  registerCard(card({
    id: "01164", type: "treachery", faction: mythos, encounterSet: "striking-fear", quantity: 2, countsTowardDeckSize: false, deckLimit: 2,
    text: tx("Enters your threat area. The first move, fight, or evade you take each round costs 1 extra action. At the end of your turn, test willpower (3) to discard it.", "进入威胁区。每轮你第一次移动、攻击或躲避要额外花费1次行动。你的回合结束时意志（3）检定，成功则弃掉它。"),
    constants: [{ actionTax: true }],
    abilities: [act("01164", "revelation", "threat", tx("Frozen in Fear", "呆若木鸡"))],
  }));
  registerCard(card({
    id: "01165", type: "treachery", faction: mythos, encounterSet: "striking-fear", quantity: 2, countsTowardDeckSize: false, deckLimit: 2,
    text: tx("Enters your threat area. You cannot play assets or events. Discard it at the end of the round.", "进入威胁区。你不能打出支援或事件。本轮结束时弃掉它。"),
    constants: [{ cannotPlay: true }],
    abilities: [act("01165", "revelation", "threat", tx("Dissonant Voices", "刺耳之声")), act("01165", "forced", "discardEndRound", tx("Discard at round's end", "轮末弃掉"))],
  }));
  registerCard(card({
    id: "01166", type: "treachery", faction: mythos, encounterSet: "ancient-evils", quantity: 3, countsTowardDeckSize: false, deckLimit: 3,
    text: tx("Revelation: place 1 doom on the agenda. This can advance it.", "显现：在当前密谋上放置1个毁灭。这可能使密谋推进。"),
    abilities: [act("01166", "revelation", "doom", tx("Ancient Evils", "远古恶魔"), { params: { n: 1 } })],
  }));
  registerCard(card({
    id: "01167", type: "treachery", faction: mythos, encounterSet: "chilling-cold", quantity: 2, countsTowardDeckSize: false, deckLimit: 2,
    text: tx("Revelation: test willpower (4). If you fail, discard an asset you control, or take 2 damage if you have none.", "显现：意志（4）检定。失败则弃掉你控制的一张支援；若没有，改为受到2点伤害。"),
    abilities: [act("01167", "revelation", "test", tx("Crypt Chill", "地窖寒风"), { test: { skill: "willpower", difficulty: 4, failEffect: "discardAssetOr2" } })],
  }));
  registerCard(card({
    id: "01168", type: "treachery", faction: mythos, encounterSet: "chilling-cold", quantity: 2, countsTowardDeckSize: false, deckLimit: 2,
    text: tx("Attach to your location, one fog per place. It gets +2 shroud. Discard the fog after a successful investigation there.", "附着到你的地点，每个地点限一张。该地点迷雾+2。成功调查后弃掉雾气。"),
    abilities: [act("01168", "revelation", "attachFog", tx("Obscuring Fog", "朦胧之雾"))],
  }));

  enemy("01118", "the-gathering", { fight: 4, evade: 1, health: 4, damage: 1, horror: 2 }, {
    id: "01118", type: "enemy", faction: mythos, victory: 1, spawn: "01113",
    text: tx("Spawns in the Attic. Victory 1.", "生成在阁楼。胜利点1。"),
  });
  enemy("01119", "the-gathering", { fight: 3, evade: 4, health: 4, damage: 2, horror: 1 }, {
    id: "01119", type: "enemy", faction: mythos, victory: 1, spawn: "01114",
    text: tx("Spawns in the Cellar. Victory 1.", "生成在地窖。胜利点1。"),
  });
  enemy("01116", "the-gathering", { fight: 4, evade: 4, health: 5, damage: 2, horror: 2, per: true }, {
    id: "01116", type: "enemy", faction: mythos, unique: true, victory: 2, keywords: ["hunter", "retaliate", "elite"],
    text: tx("Prey: highest combat. Hunter. Retaliate. Health 5 per investigator. Victory 2.", "猎物：战斗最高者。猎手。反击。生命值为每位调查员5点。胜利点2。"),
    enemy: { fight: 4, evade: 4, health: 5, damage: 2, horror: 2, perInvestigator: true, prey: "highestCombat" },
  });
  registerCard(card({
    id: "01117", type: "asset", faction: NEUTRAL, unique: true, story: true, cost: 0, slots: ["ally"], health: 3, sanity: 3,
    countsTowardDeckSize: false, deckLimit: 1, quantity: 1,
    text: tx("While you control Lita, each investigator at your location gets +1 combat, and a successful attack against a Monster deals +1 damage.", "你控制丽塔时，你所在地点的每位调查员战斗+1，且成功攻击怪物时伤害+1。"),
    constants: [{ skill: "combat", amount: 1 }],
  }));

  const agenda = (id: string, doom: number, text: ReturnType<typeof tx>) => registerCard(card({
    id, type: "agenda", faction: mythos, agendaDoom: doom, countsTowardDeckSize: false, deckLimit: 1, quantity: 1, text,
  }));
  agenda("01105", 3, tx("Doom 3. When it flips, the lead investigator chooses: everyone discards 1 random card, or the lead takes 2 horror.", "毁灭阈值3。翻面时调查员队长选择：每人随机弃1张牌，或队长受到2点恐惧。"));
  agenda("01106", 7, tx("Doom 7. When it flips, shuffle the encounter discard, then the lead draws the first Ghoul enemy found.", "毁灭阈值7。翻面时洗回遭遇弃牌，队长抽到翻出的第一张食尸鬼敌人。"));
  agenda("01107", 10, tx("Doom 10. Unengaged ghouls creep toward the parlor at the end of the enemy phase. At round's end, each ghoul in the hall or parlor adds 1 doom.", "毁灭阈值10。敌人阶段结束时，未交战的食尸鬼向客厅移动一格。轮末，走廊或客厅中每有一只食尸鬼就加1毁灭。"));
  const actCard = (id: string, clues: number | undefined, text: ReturnType<typeof tx>) => registerCard(card({
    id, type: "act", faction: mythos, actClues: clues, countsTowardDeckSize: false, deckLimit: 1, quantity: 1, text,
  }));
  actCard("01108", 2, tx("Spend 2 clues per investigator, as a group, to break out of the study.", "调查员合计花费每位2个线索，才能离开书房。"));
  actCard("01109", 3, tx("At the end of the round, investigators in the hallway may spend 3 clues per investigator to dispel the barrier.", "轮末，走廊中的调查员可以合计花费每位3个线索驱散屏障。"));
  actCard("01110", undefined, tx("If the Ghoul Priest is defeated, the lead investigator chooses what to do with the house.", "食尸鬼祭司被击败后，队长决定如何处置这栋房子。"));

  registerCard(card({
    id: "01111", type: "location", faction: mythos, countsTowardDeckSize: false, deckLimit: 1, quantity: 1,
    text: tx("Shroud 2. Clues 2 per investigator. The door has vanished; you cannot leave until the act advances.", "迷雾2。每位调查员2个线索。门消失了，场景推进前你无法离开。"),
    location: { shroud: 2, clues: 2, perInvestigator: true, connections: ["01112"] },
  }));
  registerCard(card({
    id: "01112", type: "location", faction: mythos, countsTowardDeckSize: false, deckLimit: 1, quantity: 1,
    text: tx("Shroud 1. Connects the attic, cellar, and the barred parlor.", "迷雾1。连接阁楼、地窖和被封住的客厅。"),
    location: { shroud: 1, clues: 0, perInvestigator: false, connections: ["01111", "01113", "01114", "01115"] },
  }));
  registerCard(card({
    id: "01113", type: "location", faction: mythos, countsTowardDeckSize: false, deckLimit: 1, quantity: 1,
    text: tx("Shroud 1. Clues 2 per investigator. Victory 1. Entering deals 1 horror.", "迷雾1。每位2个线索。胜利点1。进入时受到1点恐惧。"),
    location: { shroud: 1, clues: 2, perInvestigator: true, victory: 1, connections: ["01112"] },
  }));
  registerCard(card({
    id: "01114", type: "location", faction: mythos, countsTowardDeckSize: false, deckLimit: 1, quantity: 1,
    text: tx("Shroud 4. Clues 2 per investigator. Victory 1. Entering deals 1 damage.", "迷雾4。每位2个线索。胜利点1。进入时受到1点伤害。"),
    location: { shroud: 4, clues: 2, perInvestigator: true, victory: 1, connections: ["01112"] },
  }));
  registerCard(card({
    id: "01115", type: "location", faction: mythos, countsTowardDeckSize: false, deckLimit: 1, quantity: 1,
    text: tx("Shroud 2. The unrevealed side is a burning barrier. Once open: resign, or parley intellect (4) to recruit Lita if she is not controlled.", "迷雾2。未揭示面是灼热屏障。开启后可以撤退，或用智力（4）交涉来招募尚未被控制的丽塔。"),
    location: { shroud: 2, clues: 0, perInvestigator: false, connections: ["01112"], blockedUntilRevealed: true },
    abilities: [
      act("01115", "resign", "resign", tx("Resign: flee the house", "撤退：逃离这栋房子")),
      act("01115", "parley", "parleyLita", tx("Parley intellect (4): ask Lita to join", "交涉，智力（4）：请丽塔同行")),
    ],
  }));
  registerCard(card({
    id: "01104",
    type: "scenario",
    faction: mythos,
    text: tx(
      "Night of the Zealot begins in your study. The door is gone, something digs under the floor, and a chant rises from the parlor.",
      "狂热之夜从你的书房开始。门消失了，地板下有东西在挖，客厅方向传来咏唱。",
    ),
  }));
}
