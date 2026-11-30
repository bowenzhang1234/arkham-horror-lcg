import { useState } from "react";
import { createPortal } from "react-dom";
import { SkillGlyph, SlotGlyph, TokenChip } from "./glyphs.tsx";
import { FitText } from "./richtext.tsx";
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
}: {
  card: CardView;
  lang: CardLang;
  size?: CardSize;
  state?: CardState;
  preview?: boolean;
}) {
  const [hover, setHover] = useState(false);
  const shown: CardState = { ...state, hover: state?.hover || hover };
  return (
    <div
      className="ark-slot"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <CardFace card={card} lang={lang} size={size} state={shown} />
      {preview && hover && createPortal(
        <div className="ark-zoom-layer">
          <CardFace card={card} lang={lang} size="zoom" state={{ ...state, hover: false }} />
        </div>,
        document.body,
      )}
    </div>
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
  const compact = size === "hand" || size === "map-mini";
  const tiny = size === "map-mini";
  const className = [
    "ark-card",
    card.orientation,
    `size-${size}`,
    `lang-${lang}`,
    `faction-${card.faction}`,
    card.weakness ? "is-weakness" : "",
    card.encounter ? "is-encounter" : "",
    state?.selected ? "is-selected" : "",
    state?.exhausted ? "is-exhausted" : "",
    state?.unplayable ? "is-unplayable" : "",
    state?.hover ? "is-hover" : "",
  ].filter(Boolean).join(" ");
  const body = card.orientation === "landscape"
    ? <Landscape card={card} lang={lang} compact={compact} tiny={tiny} />
    : <Portrait card={card} lang={lang} compact={compact} tiny={tiny} />;
  return (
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
  );
}

function Portrait({ card, lang, compact, tiny }: { card: CardView; lang: CardLang; compact: boolean; tiny: boolean }) {
  return (
    <>
      <header className="ark-name">
        {card.cost !== undefined && <b className="ark-cost">{card.cost}</b>}
        <span>
          <strong>{card.unique ? `✦ ${card.name}` : card.name}</strong>
          {!tiny && <em>{card.typeLabel}</em>}
        </span>
      </header>
      <div className="ark-art">
        {card.art ? <img src={card.art} alt="" /> : <span className="ark-art-empty" />}
        <span className="ark-vignette" />
        {card.skills.length > 0 && (
          <span className="ark-skills">
            {card.skills.flatMap((item) => Array.from({ length: item.count }, (_, index) => (
              <i key={`${item.skill}-${index}`}><SkillGlyph skill={item.skill} /></i>
            )))}
          </span>
        )}
      </div>
      {!tiny && card.traits && <p className="ark-traits">{card.traits}</p>}
      {!compact && (
        <div className="ark-parchment">
          <FitText text={[card.rules, card.flavor ? `“${card.flavor}”` : ""].filter(Boolean).join(" ")} lang={lang} />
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
        {card.art ? <img src={card.art} alt="" /> : <span className="ark-art-empty" />}
        <span className="ark-vignette" />
      </div>
      <div className="ark-side">
        <header className="ark-name">
          {card.cost !== undefined && <b className="ark-cost">{card.cost}</b>}
          <span>
            <strong>{card.unique ? `✦ ${card.name}` : card.name}</strong>
            {(card.subname || card.typeLabel) && <em>{card.subname || card.typeLabel}</em>}
          </span>
          {card.threshold && (
            <b className={`ark-threshold kind-${card.threshold.kind}`}>{card.threshold.value}</b>
          )}
        </header>
        {card.statLine && (
          <div className="ark-stats">
            {card.statLine.map((stat) => (
              <span key={stat.skill}>
                <SkillGlyph skill={stat.skill} />
                <b>{stat.value}</b>
              </span>
            ))}
          </div>
        )}
        {!tiny && card.traits && <p className="ark-traits">{card.traits}</p>}
        {!compact && (
          <div className="ark-parchment">
            <FitText text={[card.rules, card.flavor ? `“${card.flavor}”` : ""].filter(Boolean).join(" ")} lang={lang} />
          </div>
        )}
        {!tiny && <Footer card={card} lang={lang} />}
      </div>
    </div>
  );
}

function Footer({ card, lang }: { card: CardView; lang: CardLang }) {
  const zh = lang === "zh";
  return (
    <footer className="ark-foot">
      {card.slotLabel && <span className="ark-slot-icon"><SlotGlyph />{card.slotLabel}</span>}
      {card.health !== undefined && <span className="ark-badge health">{zh ? "生命" : "Health"} {card.health}</span>}
      {card.sanity !== undefined && <span className="ark-badge sanity">{zh ? "理智" : "Sanity"} {card.sanity}</span>}
      {card.shroud !== undefined && <span className="ark-badge">{zh ? "迷雾" : "Shroud"} {card.shroud}</span>}
      {card.fight !== undefined && <span className="ark-badge">{zh ? "战" : "F"} {card.fight}</span>}
      {card.evade !== undefined && <span className="ark-badge">{zh ? "躲" : "E"} {card.evade}</span>}
      {card.usesLabel && <span className="ark-badge">{card.usesLabel}</span>}
    </footer>
  );
}
