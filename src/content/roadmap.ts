import { tx } from "./build.ts";
import type { L10n } from "../engine/model.ts";

export interface ScenarioRoadmap {
  id: string;
  name: L10n;
  status: "playable" | "structured";
  done: L10n[];
  remaining: L10n[];
}

export const ROADMAP: ScenarioRoadmap[] = [
  {
    id: "the-gathering",
    name: tx("The Gathering", "聚集于此"),
    status: "playable",
    done: [
      tx("Study, hallway, attic, cellar, and parlor, including the barrier.", "书房、走廊、阁楼、地窖、客厅，以及灼热屏障。"),
      tx("All three acts and agendas, resign, and resolutions 1–3 plus no resolution.", "三张场景、三张密谋、撤退，以及结局1至3和未达成结局。"),
      tx("Rats, ghouls, striking fear, ancient evils, and chilling cold.", "老鼠、食尸鬼、恐惧打击、远古恶魔、寒冷刺骨。"),
    ],
    remaining: [],
  },
  {
    id: "the-midnight-masks",
    name: tx("The Midnight Masks", "午夜假面"),
    status: "structured",
    done: [
      tx("Campaign log keys for interrogated cultists, cultists who got away, and midnight.", "剧本日志键：已盘问的异教徒、逃脱的异教徒、午夜已至。"),
      tx("The scenario id is reserved on the Night of the Zealot campaign.", "该冒险编号已挂在狂热之夜剧本上。"),
    ],
    remaining: [
      tx("Arkham location graph, the cultist side deck, and masked-hunter spawn.", "阿卡姆地点连线、异教徒副牌堆，以及假面猎手的生成。"),
      tx("Unique cultist parley, location actions, and both resolutions.", "独特异教徒的交涉、地点行动，以及两个结局。"),
    ],
  },
  {
    id: "the-devourer-below",
    name: tx("The Devourer Below", "地底噬魔"),
    status: "structured",
    done: [
      tx("The campaign adds the elder-thing token when this scenario is reached, matching the guide.", "进入本冒险时，剧本会按指南加入古神眷属标记。"),
    ],
    remaining: [
      tx("Woods network, ritual site, Umôrdhoth, and the four agent sets chosen at random.", "密林网络、仪式地、乌默尔多斯，以及四组随机代理人。"),
      tx("Act/agenda advances and the three endings, including sacrificing Lita.", "场景与密谋推进，以及包括献祭丽塔在内的三个结局。"),
    ],
  },
];
