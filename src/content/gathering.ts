import type { GameState, ScenarioHooks } from "../engine/model.ts";
import { makeCard, say, setResolution, spawnEnemy, victoryXp } from "../engine/play.ts";
import { cardDef, ghoulsAt, inv } from "../engine/query.ts";
import { shuffle } from "../engine/rng.ts";
import { registerScenario } from "../engine/registry.ts";
import { tx } from "./build.ts";

const SETS = ["the-gathering", "rats", "ghouls", "striking-fear", "ancient-evils", "chilling-cold"];

function copies(set: string): { id: string; n: number }[] {
  const table: Record<string, { id: string; n: number }[]> = {
    "the-gathering": [
      { id: "01118", n: 1 },
      { id: "01119", n: 1 },
    ],
    rats: [{ id: "01159", n: 3 }],
    ghouls: [
      { id: "01160", n: 3 },
      { id: "01161", n: 1 },
      { id: "01162", n: 3 },
    ],
    "striking-fear": [
      { id: "01163", n: 3 },
      { id: "01164", n: 2 },
      { id: "01165", n: 2 },
    ],
    "ancient-evils": [{ id: "01166", n: 3 }],
    "chilling-cold": [
      { id: "01167", n: 2 },
      { id: "01168", n: 2 },
    ],
  };
  return table[set] ?? [];
}

function place(state: GameState, id: string, revealed: boolean): void {
  const def = cardDef(id);
  const per = state.order.length;
  const clues = def.location?.perInvestigator ? (def.location.clues ?? 0) * per : def.location?.clues ?? 0;
  state.locations[id] = { defId: id, clues, inPlay: true, revealed };
}

function resolutionXp(state: GameState, bonus: number): number {
  return victoryXp(state) + bonus;
}

function coverUpTrauma(state: GameState): number {
  const player = inv(state, state.leadId);
  return player.threat.some((iid) => state.cards[iid]?.defId === "01007" && (state.cards[iid]?.tokens.clues ?? 0) > 0) ? 1 : 0;
}

function debtPenalty(state: GameState): number {
  const player = inv(state, state.leadId);
  const debt = player.threat.find((iid) => state.cards[iid]?.defId === "01011");
  if (!debt) return 0;
  return (state.cards[debt]?.tokens.resources ?? 0) < 6 ? 2 : 0;
}

function finish(state: GameState, id: string): void {
  const xp = Math.max(0, resolutionXp(state, id === "R2" ? 2 : id === "R3" ? 0 : 2) - debtPenalty(state));
  const mental = (id === "R1" ? 1 : 0) + coverUpTrauma(state);
  if (id === "no-resolution") {
    setResolution(state, {
      id,
      title: tx("No resolution", "未达成结局"),
      body: tx(
        "You spill into the rainy street with Lita. The house still stands, and the priest is not finished.",
        "你和丽塔冲进雨夜的街道。房子还在，祭司也还没完。",
      ),
      xp: Math.max(0, victoryXp(state) + 2 - debtPenalty(state)),
      physicalTrauma: 0,
      mentalTrauma: coverUpTrauma(state),
      logEntries: [
        { id: "house-standing", label: tx("Your house is still standing.", "你的房子还在。") },
        { id: "priest-alive", label: tx("The Ghoul Priest is still alive.", "食尸鬼祭司还活着。") },
      ],
      crossOut: [],
      storyCard: "01117",
      killed: false,
      bonusXpNote: tx("Plus 2 experience for what you glimpsed.", "另得2点经验，因为你窥见了隐秘。"),
    });
    return;
  }
  if (id === "R1") {
    setResolution(state, {
      id,
      title: tx("Resolution 1 — the house burns", "结局1：房子付之一炬"),
      body: tx(
        "You let Lita put the house to the torch. Everything you own goes up, and she promises the thing below can still be stopped.",
        "你让丽塔点燃了房子。你的一切都烧了，她说地底的东西仍有机会被阻止。",
      ),
      xp,
      physicalTrauma: 0,
      mentalTrauma: mental,
      logEntries: [{ id: "house-burned", label: tx("Your house has burned to the ground.", "你的房子已烧毁。") }],
      crossOut: [],
      storyCard: "01117",
      killed: false,
      bonusXpNote: tx("Plus 2 experience, and the lead takes 1 mental trauma.", "另得2点经验，队长承受1点精神创伤。"),
    });
    return;
  }
  if (id === "R2") {
    setResolution(state, {
      id,
      title: tx("Resolution 2 — the house stands", "结局2：房子还在"),
      body: tx(
        "You throw Lita out before she can strike the match. She still tells you what she knows, but she does not trust you.",
        "你在丽塔划火柴之前把她赶了出去。她还是说出了自己知道的事，但她不信任你。",
      ),
      xp: Math.max(0, victoryXp(state) + 2 + 1 - debtPenalty(state)),
      physicalTrauma: 0,
      mentalTrauma: coverUpTrauma(state),
      logEntries: [{ id: "house-standing", label: tx("Your house is still standing.", "你的房子还在。") }],
      crossOut: [],
      storyCard: "01117",
      killed: false,
      bonusXpNote: tx("Plus 2 experience, and 1 more for the lead.", "另得2点经验，队长再得1点。"),
    });
    return;
  }
  setResolution(state, {
    id: "R3",
    title: tx("Resolution 3 — trapped", "结局3：困在屋内"),
    body: tx(
      "The barrier holds and the ghouls close in. Anyone who did not resign is killed. Lita goes looking for other help.",
      "屏障还在，食尸鬼围了上来。没有撤退的人阵亡。丽塔只好去另找帮手。",
    ),
    xp: Math.max(0, victoryXp(state) - debtPenalty(state)),
    physicalTrauma: 0,
    mentalTrauma: coverUpTrauma(state),
    logEntries: [
      { id: "lita-others", label: tx("Lita was forced to find others to help her cause.", "丽塔不得不另找帮手。") },
      { id: "house-standing", label: tx("Your house is still standing.", "你的房子还在。") },
      { id: "priest-alive", label: tx("The Ghoul Priest is still alive.", "食尸鬼祭司还活着。") },
    ],
    crossOut: [],
    storyCard: "01117",
    killed: true,
    campaignOver: "loss",
    bonusXpNote: tx("No bonus experience. A slain investigator cannot continue.", "没有额外经验。阵亡的调查员无法继续。"),
  });
}

export const gathering: ScenarioHooks = {
  id: "the-gathering",
  name: tx("The Gathering", "聚集于此"),
  intro: tx(
    "You are shut in the study while something digs under the floor and chants in the parlor.",
    "你被关在书房里，地板下有东西在挖，客厅方向传来咏唱。",
  ),
  rules: tx(
    "Round 1 skips the mythos phase. Investigate the study, spend clues to advance, then clear the attic and cellar before the priest arrives. Resign from the parlor if the night turns against you.",
    "第1轮跳过神话阶段。先调查书房并花费线索推进，再清掉阁楼和地窖，祭司随后才会出现。若局势不利，可从客厅撤退。",
  ),
  layout: [
    ["", "01113", ""],
    ["01111", "01112", "01115"],
    ["", "01114", ""],
  ],
  sets: SETS,
  agendas: ["01105", "01106", "01107"],
  acts: ["01108", "01109", "01110"],
  setup(state) {
    place(state, "01111", true);
    for (const id of ["01112", "01113", "01114", "01115"]) {
      const def = cardDef(id);
      state.locations[id] = {
        defId: id,
        clues: 0,
        inPlay: false,
        revealed: false,
      };
      void def;
    }
    inv(state, state.leadId).locationId = "01111";
    const deck: string[] = [];
    for (const set of SETS) {
      for (const entry of copies(set)) {
        for (let i = 0; i < entry.n; i++) deck.push(makeCard(state, entry.id));
      }
    }
    const shuffled = shuffle(deck, state.rng);
    state.rng = shuffled.rng;
    state.encounterDeck = shuffled.items;
    state.setAside.push(makeCard(state, "01116"), makeCard(state, "01117"));
    say(state, "The study is sealed. Something is in the walls.", "书房被封死了。墙里有东西。", "mythos");
  },
  tokenModifier(state, kind, investigatorId) {
    const hard = state.difficulty === "hard" || state.difficulty === "expert";
    const loc = inv(state, investigatorId).locationId;
    if (kind === "skull") return { modifier: hard ? -2 : -ghoulsAt(state, loc) };
    if (kind === "cultist") return { modifier: hard ? 0 : -1, revealAnother: hard };
    if (kind === "tablet") return { modifier: hard ? -4 : -2 };
    return { modifier: 0 };
  },
  afterToken(state, kind, investigatorId, success) {
    const hard = state.difficulty === "hard" || state.difficulty === "expert";
    const loc = inv(state, investigatorId).locationId;
    if (kind === "skull" && hard && !success) {
      const pile = [...state.encounterDeck, ...state.encounterDiscard];
      const found = pile.find((iid) => cardDef(state.cards[iid]!).traits.includes("Ghoul") && cardDef(state.cards[iid]!).type === "enemy");
      if (found) {
        state.encounterDeck = state.encounterDeck.filter((iid) => iid !== found);
        state.encounterDiscard = state.encounterDiscard.filter((iid) => iid !== found);
        spawnEnemy(state, found, investigatorId);
        const shuffled = shuffle(state.encounterDeck, state.rng);
        state.rng = shuffled.rng;
        state.encounterDeck = shuffled.items;
      }
    }
    if (kind === "cultist" && !success) {
      const horror = hard ? 2 : 1;
      inv(state, investigatorId).horror += horror;
      say(state, `The cultist token deals ${horror} horror.`, `异教徒标记造成${horror}点恐惧。`, "bad");
    }
    if (kind === "tablet" && ghoulsAt(state, loc) > 0) {
      inv(state, investigatorId).damage += 1;
      if (hard) inv(state, investigatorId).horror += 1;
      say(state, "A ghoul rakes you as the tablet turns.", "石板翻转时，食尸鬼抓伤了你。", "bad");
    }
  },
  onAgenda(state, agendaId) {
    if (agendaId === "no-resolution") {
      finish(state, "no-resolution");
      return;
    }
    if (agendaId === "01105") {
      state.pending = {
        id: "agenda1",
        prompt: tx(
          "The agenda breaks. Discard 1 random card each, or the lead takes 2 horror.",
          "密谋崩裂。每人随机弃1张牌，或队长受到2点恐惧。",
        ),
        options: [
          { id: "discard", label: tx("Everyone discards 1 card", "每人弃1张牌") },
          { id: "horror", label: tx("Lead takes 2 horror", "队长受到2点恐惧") },
        ],
      };
      return;
    }
    if (agendaId === "01106") {
      const shuffled = shuffle([...state.encounterDeck, ...state.encounterDiscard], state.rng);
      state.rng = shuffled.rng;
      state.encounterDeck = shuffled.items;
      state.encounterDiscard = [];
      const index = [...state.encounterDeck].reverse().findIndex((iid) => cardDef(state.cards[iid]!).traits.includes("Ghoul") && cardDef(state.cards[iid]!).type === "enemy");
      if (index >= 0) {
        const fromEnd = state.encounterDeck.length - 1 - index;
        const [iid] = state.encounterDeck.splice(fromEnd, 1);
        if (iid) spawnEnemy(state, iid, state.leadId);
      } else {
        say(state, "No ghoul answers the call.", "没有食尸鬼回应。");
      }
      return;
    }
    if (agendaId === "01107") {
      if (state.actIndex <= 1) finish(state, "R3");
      else {
        const player = inv(state, state.leadId);
        if (!player.resigned) player.defeated = "damage";
        finish(state, "no-resolution");
        if (state.resolution) state.resolution.physicalTrauma += 1;
      }
    }
  },
  onAct(state, actId) {
    if (actId === "01108") {
      for (const id of ["01112", "01113", "01114", "01115"]) {
        const def = cardDef(id);
        const per = state.order.length;
        const clues = def.location?.perInvestigator ? (def.location.clues ?? 0) * per : def.location?.clues ?? 0;
        state.locations[id] = { defId: id, clues, inPlay: true, revealed: id !== "01115" };
      }
      for (const enemy of Object.values(state.cards)) {
        if (enemy.locationId === "01111" && cardDef(enemy).type === "enemy") {
          enemy.locationId = undefined;
          state.encounterDiscard.push(enemy.iid);
          for (const person of Object.values(state.investigators)) {
            const idx = person.engaged.indexOf(enemy.iid);
            if (idx >= 0) person.engaged.splice(idx, 1);
          }
        }
      }
      for (const id of state.order) inv(state, id).locationId = "01112";
      state.locations["01111"]!.inPlay = false;
      releaseSetAside(state);
      say(state, "The study door is gone. You stand in the hallway. The parlor burns behind a barrier.", "书房的门消失了。你站在走廊里。客厅被一道屏障封住。", "good");
      return;
    }
    if (actId === "01109") {
      const parlor = state.locations["01115"];
      if (parlor) parlor.revealed = true;
      const lita = state.setAside.find((iid) => state.cards[iid]?.defId === "01117");
      if (lita) {
        state.setAside = state.setAside.filter((iid) => iid !== lita);
        state.cards[lita]!.locationId = "01115";
      }
      const priest = state.setAside.find((iid) => state.cards[iid]?.defId === "01116");
      if (priest) {
        state.setAside = state.setAside.filter((iid) => iid !== priest);
        spawnEnemy(state, priest, state.leadId);
        state.cards[priest]!.locationId = "01112";
      }
      say(state, "The barrier falls. Lita is in the parlor, and the Ghoul Priest fills the hall.", "屏障消失了。丽塔在客厅，食尸鬼祭司堵在走廊。", "mythos");
      return;
    }
    if (actId === "01110") {
      state.pending = {
        id: "resolutionChoice",
        prompt: tx("The priest is down. What do you do with the house?", "祭司倒下了。这栋房子怎么办？"),
        options: [
          { id: "R1", label: tx("Burn it down", "烧掉它") },
          { id: "R2", label: tx("This is my home", "这是我的家") },
        ],
      };
      return;
    }
    if (actId === "R1" || actId === "R2") finish(state, actId);
  },
  canSpendAct(state) {
    const actId = state.act[state.actIndex];
    const per = state.order.length;
    if (actId === "01108" && state.phase === "investigation") {
      return { ok: inv(state).locationId === "01111", cost: 2 * per, window: "turn" };
    }
    if (actId === "01109") {
      return { ok: state.order.every((id) => inv(state, id).resigned || inv(state, id).locationId === "01112"), cost: 3 * per, window: "roundEnd" };
    }
    return { ok: false, cost: 0, window: "turn" };
  },
  endOfEnemy(state) {
    if (state.agenda[state.agendaIndex] !== "01107") return;
    for (const enemy of Object.values(state.cards)) {
      if (!enemy.locationId || cardDef(enemy).type !== "enemy") continue;
      if (!cardDef(enemy).traits.includes("Ghoul")) continue;
      if (Object.values(state.investigators).some((person) => person.engaged.includes(enemy.iid))) continue;
      const dist = distanceTo(state, enemy.locationId, "01115");
      if (!dist) continue;
      enemy.locationId = dist;
      say(state, `${cardDef(enemy).name.en} crawls toward the parlor.`, `${cardDef(enemy).name.zh}向客厅爬去。`, "mythos");
    }
  },
  endOfRound(state) {
    if (state.agenda[state.agendaIndex] !== "01107") return;
    const ghouls = Object.values(state.cards).filter((enemy) => {
      return (enemy.locationId === "01112" || enemy.locationId === "01115") && cardDef(enemy).traits.includes("Ghoul");
    }).length;
    if (ghouls) {
      state.doom += ghouls;
      say(state, `${ghouls} ghoul(s) in the hall add doom.`, `走廊或客厅中的${ghouls}只食尸鬼增加了毁灭。`, "mythos");
    }
  },
  onEnter(state, investigatorId, locationId) {
    if (locationId === "01113") {
      inv(state, investigatorId).horror += 1;
      say(state, "The attic presses on your mind. 1 horror.", "阁楼压上心头，受到1点恐惧。", "bad");
    }
    if (locationId === "01114") {
      inv(state, investigatorId).damage += 1;
      say(state, "The cellar cuts you. 1 damage.", "地窖割伤了你，受到1点伤害。", "bad");
    }
  },
  onEnemyDefeated(state, enemyIid) {
    if (state.cards[enemyIid]?.defId === "01116" && state.act[state.actIndex] === "01110") {
      this.onAct(state, "01110");
    }
  },
};

function releaseSetAside(state: GameState): void {
  const waiting = [...state.setAside];
  for (const iid of waiting) {
    const spawn = cardDef(state.cards[iid]!).spawn;
    if (!spawn || !state.locations[spawn]?.inPlay) continue;
    state.setAside = state.setAside.filter((id) => id !== iid);
    spawnEnemy(state, iid, state.leadId);
  }
}

function distanceTo(state: GameState, from: string, goal: string): string | undefined {
  if (from === goal) return undefined;
  const next = cardDef(from).location?.connections.find((id) => state.locations[id]?.inPlay && id === goal || closer(state, id, goal, from));
  return next;
}

function closer(state: GameState, candidate: string, goal: string, from: string): boolean {
  if (!state.locations[candidate]?.inPlay) return false;
  const step = cardDef(from).location?.connections ?? [];
  return step.includes(candidate) && (candidate === goal || (cardDef(candidate).location?.connections ?? []).includes(goal));
}

registerScenario(gathering);
