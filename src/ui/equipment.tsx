import { useEffect } from "react";
import type { LegalAction } from "../engine/play.ts";
import type { CardInst, GameState, LangMode, Slot } from "../engine/model.ts";
import { cardDef, skillBreakdown, slotLimit, slotsUsed, soakPool, usesLeft, type BonusLine } from "../engine/query.ts";
import { CardImage } from "./art.tsx";
import { traitLine } from "./copy.ts";
import { GameToken } from "./tokens.tsx";

const SKILLS = ["willpower", "intellect", "combat", "agility"] as const;

const SLOT_ROWS: { id: Slot | "other"; en: string; zh: string }[] = [
  { id: "hand", en: "Hand", zh: "手部" },
  { id: "arcane", en: "Arcane", zh: "法术" },
  { id: "accessory", en: "Accessory", zh: "饰品" },
  { id: "body", en: "Body", zh: "身体" },
  { id: "ally", en: "Ally", zh: "盟友" },
  { id: "tarot", en: "Tarot", zh: "塔罗" },
  { id: "other", en: "Other", zh: "其他" },
];

const USE_NAME: Record<string, [string, string]> = {
  ammo: ["Ammo", "弹药"],
  charge: ["Charges", "充能"],
  secret: ["Secrets", "秘密"],
  supply: ["Supplies", "补给"],
};

export function LoadoutSummary({
  game,
  playerId,
  lang,
  onOpen,
  onPlay,
}: {
  game: GameState;
  playerId: string;
  lang: LangMode;
  onOpen: () => void;
  onPlay: (iid: string) => void;
}) {
  const zh = lang === "zh";
  const player = game.investigators[playerId]!;
  const soak = soakPool(game, playerId);
  const uses = usesLeft(game, playerId);
  const exhausted = player.play.filter((iid) => game.cards[iid]?.exhausted).length;
  const tarot = slotLimit(game, playerId, "tarot") > 0 || player.play.some((iid) => cardDef(game.cards[iid]!).slots.includes("tarot"));
  return (
    <div
      className="loadout"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        const iid = event.dataTransfer.getData("text/card");
        if (iid) onPlay(iid);
      }}
    >
      <div className="loadout-head">
        <button className="equip-open" onClick={onOpen}>
          {zh ? "装备" : "Equipment"}
          <kbd>E</kbd>
        </button>
        <span>{zh ? `已横置 ${exhausted}` : `Exhausted ${exhausted}`}</span>
      </div>
      <div className="stat-line">
        {SKILLS.map((skill) => {
          const breakdown = skillBreakdown(game, playerId, skill);
          const bonus = breakdown.total - breakdown.printed;
          return (
            <span className="stat-tip" tabIndex={0} key={skill}>
              <b>{skillName(skill, lang)}</b> {breakdown.total}
              {bonus !== 0 && <em> ({bonus > 0 ? `+${bonus}` : bonus})</em>}
              <span className="tip">
                <span>{zh ? `印面 ${breakdown.printed}` : `Printed ${breakdown.printed}`}</span>
                {breakdown.lines.map((line, index) => (
                  <span key={`${line.label.en}-${index}`}>{lineText(line, lang)}</span>
                ))}
                {breakdown.lines.length === 0 && <span>{zh ? "没有额外修正" : "No extra modifiers"}</span>}
              </span>
            </span>
          );
        })}
      </div>
      <div className="loadout-meta">
        <span>{zh ? `伤害承伤 ${soak.damage}` : `Damage soak ${soak.damage}`}</span>
        <span>{zh ? `恐惧承伤 ${soak.horror}` : `Horror soak ${soak.horror}`}</span>
        {uses.map((use) => (
          <span key={use.type}>{useName(use.type, lang)} {use.remaining}/{use.max}</span>
        ))}
      </div>
      <div className="slot-pips" aria-label={zh ? "已占用槽位" : "Occupied slots"}>
        {SLOT_ROWS.filter((row) => row.id !== "tarot" || tarot).filter((row) => row.id !== "other").map((row) => {
          const slot = row.id as Slot;
          const limit = slotLimit(game, playerId, slot);
          const used = slotsUsed(game, playerId, slot);
          if (limit <= 0 && used <= 0) return null;
          return (
            <span key={row.id} title={zh ? row.zh : row.en}>
              <i>{zh ? row.zh : row.en}</i>
              {Array.from({ length: Math.max(limit, used) }, (_, index) => <b key={index} className={index < used ? "filled" : ""} />)}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export function EquipmentScreen({
  game,
  investigatorId,
  lang,
  actions,
  onPlay,
  onCommand,
  onClose,
}: {
  game: GameState;
  investigatorId: string;
  lang: LangMode;
  actions: LegalAction[];
  onPlay: (iid: string) => void;
  onCommand: (action: LegalAction) => void;
  onClose: () => void;
}) {
  const zh = lang === "zh";
  const player = game.investigators[investigatorId]!;
  const tarot = slotLimit(game, investigatorId, "tarot") > 0 || player.play.some((iid) => cardDef(game.cards[iid]!).slots.includes("tarot"));
  const loose = player.play.filter((iid) => cardDef(game.cards[iid]!).slots.length === 0);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="sts-overlay equip-overlay" onClick={onClose}>
      <div className="sts-sheet equip-sheet" onClick={(event) => event.stopPropagation()}>
        <header className="sts-head">
          <h2>{zh ? "装备与盟友" : "Equipment and allies"}</h2>
          <span>{player.play.length}</span>
        </header>
        <p className="hint">{zh ? "把支援拖到对应槽位即可装备并支付费用。槽位已满时，选择弃掉哪一张。" : "Drag an asset onto its slot to equip it and pay its cost. If the slot is full, choose which card to discard."}</p>
        <div className="equip-body">
          {SLOT_ROWS.filter((row) => row.id !== "tarot" || tarot).flatMap((row) => {
            const slot = row.id === "other" ? null : row.id;
            const cards = slot
              ? player.play.filter((iid) => cardDef(game.cards[iid]!).slots.includes(slot))
              : loose;
            if (!slot && cards.length === 0) return [];
            const limit = slot ? slotLimit(game, investigatorId, slot) : cards.length;
            const used = slot ? slotsUsed(game, investigatorId, slot) : cards.length;
            const empties = slot ? Math.max(0, limit - (slot === "hand" ? used : cards.length)) : 0;
            return [(
              <section
                key={row.id}
                className={`equip-row ${cards.length ? "occupied" : "vacant"}`}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  const iid = event.dataTransfer.getData("text/card");
                  if (!iid) return;
                  const def = cardDef(game.cards[iid]!);
                  if (row.id === "other") {
                    if (def.slots.length === 0) onPlay(iid);
                    return;
                  }
                  if (def.slots.includes(row.id)) onPlay(iid);
                }}
              >
                <header>
                  <strong>{zh ? row.zh : row.en}</strong>
                  {row.id !== "other" && <span>{used}/{limit}</span>}
                </header>
                <div className="equip-slots">
                  {cards.map((iid) => (
                    <EquipCard key={iid} inst={game.cards[iid]!} lang={lang} actions={actions} onCommand={onCommand} wide={row.id === "hand" && (cardDef(game.cards[iid]!).hands ?? 1) > 1} />
                  ))}
                  {Array.from({ length: empties }, (_, index) => <div key={index} className="equip-empty">{zh ? "空" : "Empty"}</div>)}
                </div>
              </section>
            )];
          }).sort((a, b) => Number(a.props.className.includes("vacant")) - Number(b.props.className.includes("vacant")))}
        </div>
        <footer className="sts-bar">
          <button className="primary sts-return" onClick={onClose}>{zh ? "返回" : "Return"}</button>
        </footer>
      </div>
    </div>
  );
}

function EquipCard({
  inst,
  lang,
  actions,
  onCommand,
  wide,
}: {
  inst: CardInst;
  lang: LangMode;
  actions: LegalAction[];
  onCommand: (action: LegalAction) => void;
  wide: boolean;
}) {
  const zh = lang === "zh";
  const def = cardDef(inst);
  const name = zh ? def.name.zh : def.name.en;
  const uses = def.uses ? inst.tokens[def.uses.type] ?? 0 : undefined;
  return (
    <article className={`equip-card ${def.faction} ${inst.exhausted ? "exhausted" : ""} ${wide ? "wide" : ""}`}>
      <CardImage code={def.id} alt={name} />
      <div>
        <strong>{name}</strong>
        <em>{traitLine(def.traits, lang)}</em>
        {inst.exhausted && <b className="stamp">{zh ? "已横置" : "Exhausted"}</b>}
        {uses !== undefined && def.uses && <p>{useName(def.uses.type, lang)} {uses}/{def.uses.amount}</p>}
        {(def.health !== undefined || def.sanity !== undefined) && (
          <p className="equip-tokens">
            {def.health !== undefined && <><GameToken kind="damage" count={inst.tokens.damage ?? 0} lang={lang} /><span>/ {def.health}</span></>}
            {def.sanity !== undefined && <><GameToken kind="horror" count={inst.tokens.horror ?? 0} lang={lang} /><span>/ {def.sanity}</span></>}
          </p>
        )}
        <div className="equip-actions">
          {def.abilities.map((ability, index) => {
            if (ability.kind !== "action" && ability.kind !== "fast") return null;
            const legal = actions.find((action) => action.command.type === "activate" && action.command.cardIid === inst.iid && action.command.abilityIndex === index);
            return (
              <button key={ability.id} disabled={!legal} onClick={() => legal && onCommand(legal)}>
                {zh ? ability.label.zh : ability.label.en}
              </button>
            );
          })}
        </div>
      </div>
    </article>
  );
}

function skillName(skill: typeof SKILLS[number], lang: LangMode): string {
  const names = {
    willpower: ["Willpower", "意志"],
    intellect: ["Intellect", "智力"],
    combat: ["Combat", "战斗"],
    agility: ["Agility", "敏捷"],
  };
  return lang === "en" ? names[skill][0] : names[skill][1];
}

function lineText(line: BonusLine, lang: LangMode): string {
  const name = lang === "en" ? line.label.en : line.label.zh;
  const amount = line.amount > 0 ? `+${line.amount}` : `${line.amount}`;
  if (line.when === "investigate") return lang === "en" ? `${name} ${amount} while investigating` : `${name} 调查时 ${amount}`;
  if (line.when === "fight") return lang === "en" ? `${name} ${amount} when you fight with it` : `${name} 以此攻击时 ${amount}`;
  if (line.when === "temp") return lang === "en" ? `${name} ${amount} for now` : `${name} 暂时 ${amount}`;
  return `${name} ${amount}`;
}

function useName(type: string, lang: LangMode): string {
  const pair = USE_NAME[type] ?? [type, type];
  return lang === "en" ? pair[0] : pair[1];
}
