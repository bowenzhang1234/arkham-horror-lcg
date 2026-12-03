import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ElderGlyph, SkillGlyph, SlotGlyph, TokenChip } from "./glyphs.tsx";
import { FitText } from "./richtext.tsx";
import { EngravedIcon } from "./icons/engraved.tsx";
import { IconDensityProvider, IconThemeProvider } from "./icons/theme.tsx";
import type { IconThemeName } from "./icons/themes.ts";
import { orientationFor } from "./orientation.ts";
import { publicPath } from "../basePath.ts";
import { Picture } from "../ui/picture.tsx";
import type { CardLang, CardSize, CardState, CardView } from "./types.ts";
import "./card.css";

const TOKEN_LABEL: Record<string, [string, string]> = {
  damage: ["Damage", "伤害"],
  horror: ["Horror", "恐惧"],
  doom: ["Doom", "毁灭"],
  clue: ["Clue", "线索"],
  resource: ["Resource", "资源"],
};

export function Card({
  card,
  lang,
  size = "pile",
  state,
  preview = false,
  theme = "engraving",
}: {
  card: CardView;
  lang: CardLang;
  size?: CardSize;
  state?: CardState;
  preview?: boolean;
  theme?: IconThemeName;
}) {
  const [hover, setHover] = useState(false);
  const shown: CardState = { ...state, hover: state?.hover || hover };
  return (
    <IconThemeProvider theme={theme}>
      <div
        className="ark-slot"
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
      >
        <CardFace card={card} lang={lang} size={size} state={shown} />
        {preview && hover && createPortal(
          <IconThemeProvider theme={theme}>
            <div className="ark-zoom-layer">
              <CardFace card={card} lang={lang} size="zoom" state={{ ...state, hover: false }} />
            </div>
          </IconThemeProvider>,
          document.body,
        )}
      </div>
    </IconThemeProvider>
  );
}

export function CardFace({
  card,
  lang,
  size,
  state,
}: {
  card: CardView;
  lang: CardLang;
  size: CardSize;
  state?: CardState;
}) {
  const orientation = orientationFor(card.type);
  const compact = size === "hand" || size === "map-mini";
  const tiny = size === "map-mini";
  const className = [
    "ark-card",
    orientation,
    `size-${size}`,
    `lang-${lang}`,
    `faction-${card.faction}`,
    `type-${card.type}`,
    card.weakness ? "is-weakness" : "",
    card.encounter ? "is-encounter" : "",
    state?.selected ? "is-selected" : "",
    state?.exhausted ? "is-exhausted" : "",
    state?.unplayable ? "is-unplayable" : "",
    state?.hover ? "is-hover" : "",
  ].filter(Boolean).join(" ");
  const density = size === "zoom" || size === "pile" ? "detail" : "small";
  const body = orientation === "landscape"
    ? <Landscape card={card} lang={lang} compact={compact} tiny={tiny} />
    : <Portrait card={card} lang={lang} compact={compact} tiny={tiny} />;
  return (
    <IconDensityProvider density={density}>
    <article className={className} data-card={card.id}>
      {body}
      {state?.tokens && state.tokens.length > 0 && (
        <div className="ark-tokens">
          {state.tokens.filter((token) => token.count > 0).map((token) => (
            <TokenChip key={token.kind} token={token} label={lang === "zh" ? TOKEN_LABEL[token.kind]?.[1] ?? token.kind : TOKEN_LABEL[token.kind]?.[0] ?? token.kind} />
          ))}
        </div>
      )}
    </article>
    </IconDensityProvider>
  );
}

function Portrait({ card, lang, compact, tiny }: { card: CardView; lang: CardLang; compact: boolean; tiny: boolean }) {
  return (
    <>
      <div className="ark-head">
        <header className="ark-name">
          {card.cost !== undefined && <EngravedIcon className="ark-cost" name="cost_badge" value={card.cost} mark={false} />}
          <span className="ark-title">
            <CardName text={card.unique ? `✦ ${card.name}` : card.name} />
          </span>
          <CommitIcons card={card} lang={lang} />
        </header>
        {!tiny && <em className="ark-type">{card.typeLabel}</em>}
      </div>
      <div className="ark-art">
        {card.art ? <Picture src={publicPath(card.art)} alt="" lazy priority="low" /> : <span className="ark-art-empty" />}
        <span className="ark-vignette" />
      </div>
      {!tiny && card.traits && <p className="ark-traits">{card.traits}</p>}
      {!compact && (
        <div className="ark-parchment">
          <Rules card={card} lang={lang} />
        </div>
      )}
      {!tiny && <Footer card={card} lang={lang} />}
    </>
  );
}

function Landscape({ card, lang, compact, tiny }: { card: CardView; lang: CardLang; compact: boolean; tiny: boolean }) {
  const artFirst = card.type !== "act";
  return (
    <div className={`ark-split ${artFirst ? "art-first" : "art-second"}`}>
      <div className="ark-art">
        {card.art ? <Picture src={publicPath(card.art)} alt="" lazy priority="low" /> : <span className="ark-art-empty" />}
        <span className="ark-vignette" />
      </div>
      <div className={`ark-side ${compact && card.type === "investigator" ? "ark-hero-side" : ""}`}>
        {compact && card.type === "investigator" ? (
          <HeroCompact card={card} lang={lang} largeStats={!tiny} />
        ) : (
          <>
            <header className="ark-name">
              {card.cost !== undefined && <EngravedIcon className="ark-cost" name="cost_badge" value={card.cost} mark={false} />}
              <span className="ark-title">
                <CardName text={card.unique ? `✦ ${card.name}` : card.name} ellipsis={card.type !== "investigator"} />
              </span>
              {card.type === "investigator" && <InvestigatorVitals card={card} lang={lang} />}
              {card.threshold && (
                <span className={`ark-threshold kind-${card.threshold.kind}`} aria-label={`${card.threshold.label} ${card.threshold.value}`}>
                  <EngravedIcon name={card.threshold.kind} density="small" />
                  <b>{card.threshold.value}</b>
                </span>
              )}
            </header>
            {card.type === "investigator" && card.subname && <p className="ark-role">{card.subname}</p>}
            {card.type !== "investigator" && (card.subname || card.typeLabel) && <em className="ark-type">{card.subname || card.typeLabel}</em>}
            <StatLine card={card} lang={lang} />
            {!tiny && card.traits && <p className="ark-traits">{card.traits}</p>}
            {!compact && (
              <div className="ark-parchment">
                <Rules card={card} lang={lang} />
              </div>
            )}
            {!tiny && <Footer card={card} lang={lang} />}
          </>
        )}
      </div>
    </div>
  );
}

function Rules({ card, lang }: { card: CardView; lang: CardLang }) {
  const elderName = lang === "zh" ? "远古印记" : "Elder Sign";
  return (
    <div className="ark-fit-stack">
      <FitText text={[card.rules, card.flavor ? `“${card.flavor}”` : ""].filter(Boolean).join(" ")} lang={lang} />
      {card.elder && (
        <p className="ark-elder">
          <strong className="ark-key" title={elderName} aria-label={elderName}><ElderGlyph /></strong>
          {card.elder}
        </p>
      )}
    </div>
  );
}

function Footer({ card, lang }: { card: CardView; lang: CardLang }) {
  const zh = lang === "zh";
  const iconic = card.type === "investigator" || card.type === "asset";
  return (
    <footer className="ark-foot">
      {iconic && card.slots.map((slot, index) => {
        const name = slotName(slot, lang);
        const doubled = slot === "hand" && card.hands === 2 && index === card.slots.indexOf("hand");
        return (
          <span key={`${slot}-${index}`} className="ark-mark" title={doubled ? `${name} 2` : name} aria-label={doubled ? `${name} 2` : name}>
            {slot === "hand" || slot === "arcane" || slot === "accessory" || slot === "body" || slot === "ally" || slot === "tome"
              ? <EngravedIcon name={slot} />
              : <SlotGlyph slot={slot} />}
            {doubled && <b className="ark-num">2</b>}
          </span>
        );
      })}
      {card.uses && (
        <span className="ark-mark ark-uses" title={useName(card.uses.kind, lang)} aria-label={`${useName(card.uses.kind, lang)} ${card.uses.left ?? card.uses.max}`}>
          <EngravedIcon name={card.uses.kind === "ammo" || card.uses.kind === "charge" || card.uses.kind === "secret" || card.uses.kind === "supply" ? card.uses.kind : "supply"} />
          <b className="ark-num">{card.uses.left !== undefined ? `${card.uses.left}/${card.uses.max}` : card.uses.max}</b>
        </span>
      )}
      {card.type !== "investigator" && card.health !== undefined && (
        <span className="ark-vital health" title={zh ? "生命" : "Health"} aria-label={`${zh ? "生命" : "Health"} ${card.health}`}>
          <EngravedIcon name="health" value={card.health} />
        </span>
      )}
      {card.type !== "investigator" && card.sanity !== undefined && (
        <span className="ark-vital sanity" title={zh ? "理智" : "Sanity"} aria-label={`${zh ? "理智" : "Sanity"} ${card.sanity}`}>
          <EngravedIcon name="sanity" value={card.sanity} />
        </span>
      )}
      {card.shroud !== undefined && <span className="ark-badge" title={zh ? "迷雾" : "Shroud"}>{card.shroud}</span>}
      {card.fight !== undefined && <span className="ark-mark" title={skillName("combat", lang)} aria-label={`${skillName("combat", lang)} ${card.fight}`}><EngravedIcon name="combat" value={card.fight} /></span>}
      {card.evade !== undefined && <span className="ark-mark" title={skillName("agility", lang)} aria-label={`${skillName("agility", lang)} ${card.evade}`}><EngravedIcon name="agility" value={card.evade} /></span>}
    </footer>
  );
}

function CardName({ text, ellipsis = true }: { text: string; ellipsis?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.fontSize = "";
    el.style.whiteSpace = "nowrap";
    el.style.overflow = "hidden";
    el.style.textOverflow = "clip";
    if (el.clientWidth < 8) return;
    const max = parseFloat(getComputedStyle(el).fontSize) || 16;
    const min = ellipsis ? 8 : 6.5;
    let size = max;
    let guard = 0;
    while (el.scrollWidth > el.clientWidth + 0.5 && size > min && guard < 28) {
      size -= 0.5;
      el.style.fontSize = `${size}px`;
      guard += 1;
    }
    if (ellipsis && el.scrollWidth > el.clientWidth + 0.5) el.style.textOverflow = "ellipsis";
  }, [text, ellipsis]);
  return <strong ref={ref}>{text}</strong>;
}

function CommitIcons({ card, lang }: { card: CardView; lang: CardLang }) {
  if (card.type !== "asset" && card.type !== "event" && card.type !== "skill") return null;
  if (card.skills.length === 0) return null;
  return (
    <span className="ark-commits">
      {card.skills.flatMap((item) => Array.from({ length: item.count }, (_, index) => (
        <i key={`${item.skill}-${index}`} title={skillName(item.skill, lang)} aria-label={skillName(item.skill, lang)}>
          <SkillGlyph skill={item.skill} />
        </i>
      )))}
    </span>
  );
}

function InvestigatorVitals({ card, lang }: { card: CardView; lang: CardLang }) {
  if (card.health === undefined && card.sanity === undefined) return null;
  const zh = lang === "zh";
  return (
    <span className="ark-vitals">
      {card.health !== undefined && (
        <span className="ark-vital health" title={zh ? "生命" : "Health"} aria-label={`${zh ? "生命" : "Health"} ${card.health}`}>
          <EngravedIcon name="health" />
          <b className="ark-num">{card.health}</b>
        </span>
      )}
      {card.sanity !== undefined && (
        <span className="ark-vital sanity" title={zh ? "理智" : "Sanity"} aria-label={`${zh ? "理智" : "Sanity"} ${card.sanity}`}>
          <EngravedIcon name="sanity" />
          <b className="ark-num">{card.sanity}</b>
        </span>
      )}
    </span>
  );
}

function StatLine({ card, lang, large = false }: { card: CardView; lang: CardLang; large?: boolean }) {
  if (!card.statLine) return null;
  return (
    <div className="ark-stats">
      {card.statLine.map((stat) => {
        const name = skillName(stat.skill, lang);
        return (
          <span key={stat.skill} className="ark-stat" title={name} aria-label={`${name} ${stat.value}`}>
            {large ? (
              <>
                <EngravedIcon name={stat.skill} density="detail" />
                <b className="ark-stat-pill">{stat.value}</b>
              </>
            ) : (
              <EngravedIcon name={stat.skill} value={stat.value} />
            )}
          </span>
        );
      })}
    </div>
  );
}

const CLASS_LABEL: Record<CardLang, Record<string, string>> = {
  zh: { guardian: "守护者", seeker: "探求者", rogue: "流浪者", mystic: "潜修者", survivor: "求生者", neutral: "中立", mythos: "神话" },
  en: { guardian: "Guardian", seeker: "Seeker", rogue: "Rogue", mystic: "Mystic", survivor: "Survivor", neutral: "Neutral", mythos: "Mythos" },
};

function HeroCompact({ card, lang, largeStats = false }: { card: CardView; lang: CardLang; largeStats?: boolean }) {
  const heroClass = CLASS_LABEL[lang][card.faction] ?? card.faction;
  const traits = card.traits ? card.traits.split(" · ").filter(Boolean) : [];
  return (
    <>
      <div className="ark-hero-top">
        <header className="ark-name">
          <span className="ark-title">
            <CardName text={card.unique ? `✦ ${card.name}` : card.name} ellipsis={false} />
          </span>
          <InvestigatorVitals card={card} lang={lang} />
        </header>
        {card.subname && <p className="ark-role">{card.subname}</p>}
      </div>
      <StatLine card={card} lang={lang} large={largeStats} />
      <p className="ark-class">
        {[heroClass, ...traits].map((part, index) => (
          <span key={part}>{index > 0 && <i className="ark-class-sep">·</i>}{part}</span>
        ))}
      </p>
    </>
  );
}

function skillName(skill: string, lang: CardLang): string {
  const names: Record<string, [string, string]> = {
    willpower: ["Willpower", "意志"],
    intellect: ["Intellect", "智力"],
    combat: ["Combat", "战斗"],
    agility: ["Agility", "敏捷"],
    wild: ["Wild", "万用"],
  };
  const pair = names[skill] ?? [skill, skill];
  return lang === "zh" ? pair[1] : pair[0];
}

function slotName(slot: string, lang: CardLang): string {
  const names: Record<string, [string, string]> = {
    hand: ["Hand", "手部"],
    arcane: ["Arcane", "法术"],
    accessory: ["Accessory", "饰品"],
    body: ["Body", "身体"],
    ally: ["Ally", "盟友"],
    tarot: ["Tarot", "塔罗"],
  };
  const pair = names[slot] ?? [slot, slot];
  return lang === "zh" ? pair[1] : pair[0];
}

function useName(kind: string, lang: CardLang): string {
  const names: Record<string, [string, string]> = {
    ammo: ["Ammo", "弹药"],
    charge: ["Charges", "充能"],
    secret: ["Secrets", "秘密"],
    supply: ["Supplies", "补给"],
  };
  const pair = names[kind] ?? [kind, kind];
  return lang === "zh" ? pair[1] : pair[0];
}
