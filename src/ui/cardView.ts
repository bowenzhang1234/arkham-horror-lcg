import type { CardLang, CardSkill, CardView } from "../cards-ui/index.ts";
import type { CardDef } from "../engine/model.ts";
import { mustCard } from "../engine/registry.ts";
import { traitLine } from "./copy.ts";

const TYPE_LABEL: Record<string, [string, string]> = {
  investigator: ["Investigator", "调查员"],
  asset: ["Asset", "支援"],
  event: ["Event", "事件"],
  skill: ["Skill", "技能"],
  enemy: ["Enemy", "敌人"],
  treachery: ["Treachery", "诡计"],
  location: ["Location", "地点"],
  agenda: ["Agenda", "密谋"],
  act: ["Act", "场景"],
  scenario: ["Scenario", "冒险"],
};

const CLASS_ZH: Record<string, string> = {
  guardian: "守护者",
  seeker: "探求者",
  rogue: "流浪者",
  mystic: "潜修者",
  survivor: "求生者",
  neutral: "中立",
  mythos: "神话",
};

const SLOT_LABEL: Record<string, [string, string]> = {
  hand: ["Hand", "手部"],
  arcane: ["Arcane", "法术"],
  accessory: ["Accessory", "饰品"],
  body: ["Body", "身体"],
  ally: ["Ally", "盟友"],
  tarot: ["Tarot", "塔罗"],
};

const USE_LABEL: Record<string, [string, string]> = {
  ammo: ["Ammo", "弹药"],
  charge: ["Charges", "充能"],
  secret: ["Secrets", "秘密"],
  supply: ["Supplies", "补给"],
};

const LANDSCAPE = new Set(["investigator", "agenda", "act", "scenario"]);

export function toCardView(def: CardDef, lang: CardLang, extra: {
  face?: "front" | "back";
  damage?: number;
  horror?: number;
  usesLeft?: number;
  usesMax?: number;
} = {}): CardView {
  const zh = lang === "zh";
  const skills = skillList(def);
  const slotNames = def.slots.map((slot) => (zh ? SLOT_LABEL[slot]?.[1] : SLOT_LABEL[slot]?.[0]) ?? slot);
  if (def.hands === 2 && slotNames.length) slotNames[0] = `${slotNames[0]} ×2`;
  const back = extra.face === "back" && def.type === "investigator";
  return {
    id: def.id,
    name: zh ? def.name.zh : def.name.en,
    subname: back ? (zh ? "牌组背面" : "Deck back") : def.subname ? (zh ? def.subname.zh : def.subname.en) : undefined,
    type: def.type,
    typeLabel: zh ? TYPE_LABEL[def.type]?.[1] ?? def.type : TYPE_LABEL[def.type]?.[0] ?? def.type,
    faction: def.faction,
    orientation: LANDSCAPE.has(def.type) ? "landscape" : "portrait",
    cost: def.cost,
    traits: traitLine(def.traits, lang),
    rules: back ? investigatorBack(def, lang) : (zh ? def.text.zh : def.text.en),
    skills,
    statLine: def.investigator ? (["willpower", "intellect", "combat", "agility"] as const).map((skill) => ({ skill, value: def.investigator!.skills[skill] })) : undefined,
    slots: def.slots,
    slotLabel: slotNames.join(" · ") || undefined,
    health: def.health ?? def.investigator?.health,
    sanity: def.sanity ?? def.investigator?.sanity,
    shroud: def.location?.shroud,
    threshold: threshold(def, lang),
    fight: def.enemy?.fight,
    evade: def.enemy?.evade,
    usesLabel: extra.usesLeft !== undefined && extra.usesMax !== undefined && def.uses
      ? `${zh ? USE_LABEL[def.uses.type]?.[1] ?? def.uses.type : USE_LABEL[def.uses.type]?.[0] ?? def.uses.type} ${extra.usesLeft}/${extra.usesMax}`
      : undefined,
    weakness: !!def.basicWeakness || (def.type === "treachery" && !def.encounterSet),
    encounter: def.faction === "mythos" || !!def.encounterSet || ["enemy", "agenda", "act", "location", "scenario"].includes(def.type),
    unique: def.unique,
    art: def.type === "scenario" ? "" : `/illustrations/${def.id}.jpg`,
  };
}

function skillList(def: CardDef): CardSkill[] {
  return Object.entries(def.icons).flatMap(([skill, count]) => (
    count ? [{ skill: skill as CardSkill["skill"], count }] : []
  ));
}

function threshold(def: CardDef, lang: CardLang): CardView["threshold"] {
  const zh = lang === "zh";
  if (def.type === "agenda" && def.agendaDoom) return { kind: "doom", value: def.agendaDoom, label: zh ? "毁灭" : "Doom" };
  if (def.type === "act" && def.actClues) return { kind: "clue", value: def.actClues, label: zh ? "线索" : "Clues" };
  return undefined;
}

function investigatorBack(def: CardDef, lang: CardLang): string {
  const info = def.investigator;
  if (!info) return lang === "zh" ? def.text.zh : def.text.en;
  const zh = lang === "zh";
  const options = info.options.map((option) => {
    const names = option.factions.map((faction) => (zh ? CLASS_ZH[faction] ?? faction : faction)).join(zh ? "、" : ", ");
    return `${names} 0–${option.max}`;
  });
  const required = info.required.map((id) => {
    const card = mustCard(id);
    return zh ? card.name.zh : card.name.en;
  });
  return zh
    ? `牌组 ${info.deckSize} 张。${options.join("；")}。必须包含：${required.join("、")}。`
    : `Deck size ${info.deckSize}. ${options.join("; ")}. Required: ${required.join(", ")}.`;
}
