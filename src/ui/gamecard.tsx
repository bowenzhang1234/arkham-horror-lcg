import type { CardDef, LangMode } from "../engine/model.ts";
import { mustCard } from "../engine/registry.ts";
import { traitLine } from "./copy.ts";

const CLASS_ZH: Record<string, string> = {
  guardian: "守护者",
  seeker: "探求者",
  rogue: "流浪者",
  mystic: "潜修者",
  survivor: "求生者",
  neutral: "中立",
  mythos: "神话",
};

const SKILL_LABEL: Record<string, [string, string]> = {
  willpower: ["Will", "意志"],
  intellect: ["Int", "智力"],
  combat: ["Com", "战斗"],
  agility: ["Agi", "敏捷"],
  wild: ["Wild", "万用"],
};

const SLOT_LABEL: Record<string, [string, string]> = {
  hand: ["Hand", "手部"],
  arcane: ["Arcane", "法术"],
  accessory: ["Accessory", "饰品"],
  body: ["Body", "身体"],
  ally: ["Ally", "盟友"],
  tarot: ["Tarot", "塔罗"],
};

export function GameCard({
  defId,
  lang,
  face = "front",
  exhausted = false,
  damage,
  horror,
  usesLeft,
  usesMax,
}: {
  defId: string;
  lang: LangMode;
  face?: "front" | "back";
  exhausted?: boolean;
  damage?: number;
  horror?: number;
  usesLeft?: number;
  usesMax?: number;
}) {
  const def = mustCard(defId);
  const zh = lang === "zh";
  if (face === "back" && def.type === "investigator") return <InvestigatorBack def={def} lang={lang} />;
  const name = zh ? def.name.zh : def.name.en;
  const sub = def.subname ? (zh ? def.subname.zh : def.subname.en) : "";
  const skills = Object.entries(def.investigator?.skills ?? def.icons);
  return (
    <article className={`game-card faction-${def.faction} type-${def.type} ${exhausted ? "is-exhausted" : ""}`}>
      <header className="gc-top">
        {def.cost !== undefined && <b className="gc-cost">{def.cost}</b>}
        <span>
          <strong>{name}</strong>
          {sub && <em>{sub}</em>}
        </span>
      </header>
      <div className="gc-art">
        <img src={`/illustrations/${def.id}.jpg`} alt="" />
      </div>
      <p className="gc-traits">{traitLine(def.traits, lang) || (zh ? CLASS_ZH[def.faction] : def.faction)}</p>
      <p className="gc-text">{zh ? def.text.zh : def.text.en}</p>
      <footer className="gc-foot">
        {def.slots.length > 0 && <span>{def.slots.map((slot) => (zh ? SLOT_LABEL[slot]?.[1] : SLOT_LABEL[slot]?.[0]) ?? slot).join(" · ")}{def.hands === 2 ? (zh ? " ×2" : " ×2") : ""}</span>}
        {skills.length > 0 && (
          <span className="gc-pips">
            {skills.flatMap(([skill, count]) => Array.from({ length: Number(count) || 0 }, (_, index) => (
              <i key={`${skill}-${index}`}>{zh ? SKILL_LABEL[skill]?.[1] : SKILL_LABEL[skill]?.[0]}</i>
            )))}
          </span>
        )}
        {def.health !== undefined && <span>{zh ? "生命" : "Health"} {damage !== undefined ? `${damage}/` : ""}{def.health}</span>}
        {def.sanity !== undefined && <span>{zh ? "理智" : "Sanity"} {horror !== undefined ? `${horror}/` : ""}{def.sanity}</span>}
        {def.location && <span>{zh ? "迷雾" : "Shroud"} {def.location.shroud}</span>}
        {def.enemy && <span>{zh ? "攻击" : "Fight"} {def.enemy.fight} · {zh ? "躲避" : "Evade"} {def.enemy.evade}</span>}
        {usesLeft !== undefined && usesMax !== undefined && def.uses && <span>{useWord(def.uses.type, zh)} {usesLeft}/{usesMax}</span>}
        {exhausted && <span>{zh ? "已横置" : "Exhausted"}</span>}
      </footer>
    </article>
  );
}

function InvestigatorBack({ def, lang }: { def: CardDef; lang: LangMode }) {
  const zh = lang === "zh";
  const info = def.investigator!;
  const options = info.options.map((option) => {
    const names = option.factions.map((faction) => (zh ? CLASS_ZH[faction] : faction)).join(zh ? "、" : ", ");
    return zh ? `${names} 0–${option.max}` : `${names} 0–${option.max}`;
  });
  const required = info.required.map((id) => {
    const card = mustCard(id);
    return zh ? card.name.zh : card.name.en;
  });
  return (
    <article className={`game-card faction-${def.faction} type-investigator back`}>
      <header className="gc-top">
        <span>
          <strong>{zh ? def.name.zh : def.name.en}</strong>
          <em>{zh ? "牌组背面" : "Deck back"}</em>
        </span>
      </header>
      <div className="gc-art">
        <img src={`/illustrations/${def.id}.jpg`} alt="" />
      </div>
      <p className="gc-text">
        {zh ? `牌组 ${info.deckSize} 张。` : `Deck size ${info.deckSize}.`}
        {" "}
        {options.join(zh ? "；" : "; ")}.
        {" "}
        {zh ? `必须包含：${required.join("、")}。` : `Required: ${required.join(", ")}.`}
      </p>
      <footer className="gc-foot">
        <span>{zh ? "生命" : "Health"} {info.health}</span>
        <span>{zh ? "理智" : "Sanity"} {info.sanity}</span>
      </footer>
    </article>
  );
}

function useWord(type: string, zh: boolean): string {
  const names: Record<string, [string, string]> = {
    ammo: ["Ammo", "弹药"],
    charge: ["Charges", "充能"],
    secret: ["Secrets", "秘密"],
    supply: ["Supplies", "补给"],
  };
  const pair = names[type] ?? [type, type];
  return zh ? pair[1] : pair[0];
}
