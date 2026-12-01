import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { LegalAction } from "../engine/play.ts";
import type { CardInst, GameState, LangMode, Slot } from "../engine/model.ts";
import { cardDef, skillBreakdown, slotLimit, slotsUsed, usesLeft, type BonusLine } from "../engine/query.ts";
import { EngravedIcon } from "../cards-ui/icons/engraved.tsx";
import { CardImage } from "./art.tsx";
import { GameCard } from "./gamecard.tsx";

const SKILLS = ["willpower", "intellect", "combat", "agility"] as const;

const PANEL_SLOTS: { id: Slot; en: string; zh: string }[] = [
  { id: "hand", en: "Hand", zh: "手部" },
  { id: "arcane", en: "Arcane", zh: "法术" },
  { id: "accessory", en: "Accessory", zh: "饰品" },
  { id: "body", en: "Body", zh: "身体" },
  { id: "ally", en: "Ally", zh: "盟友" },
];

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
  const uses = usesLeft(game, playerId);
  const exhausted = player.play.filter((iid) => game.cards[iid]?.exhausted).length;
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
            <span className="stat-tip" tabIndex={0} key={skill} title={skillName(skill, lang)}>
              <EngravedIcon name={skill} density="small" />
              <b>{breakdown.total}</b>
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
      {uses.length > 0 && (
        <div className="loadout-meta">
          {uses.map((use) => (
            <span key={use.type}>{useName(use.type, lang)} {use.remaining}/{use.max}</span>
          ))}
        </div>
      )}
      <div className="slot-strip" aria-label={zh ? "装备槽" : "Equipment slots"}>
        {PANEL_SLOTS.map((row) => (
          <SlotGroup key={row.id} game={game} playerId={playerId} slot={row.id} label={zh ? row.zh : row.en} lang={lang} />
        ))}
      </div>
    </div>
  );
}

function SlotGroup({ game, playerId, slot, label, lang }: { game: GameState; playerId: string; slot: Slot; label: string; lang: LangMode }) {
  const player = game.investigators[playerId]!;
  const limit = Math.max(1, slotLimit(game, playerId, slot));
  const cards = player.play.filter((iid) => cardDef(game.cards[iid]!).slots.includes(slot));
  const cells: ({ iid: string; span: number } | null)[] = [];
  let used = 0;
  for (const iid of cards) {
    const span = slot === "hand" ? cardDef(game.cards[iid]!).hands ?? 1 : 1;
    cells.push({ iid, span });
    used += span;
  }
  while (used < limit) {
    cells.push(null);
    used += 1;
  }
  return (
    <div className="slot-group">
      <i>{label}</i>
      <div className={`slot-cells ${limit > 1 ? "multi" : ""}`}>
        {cells.map((cell, index) => cell ? (
          <SlotThumb key={cell.iid} game={game} iid={cell.iid} lang={lang} label={label} span={cell.span} />
        ) : (
          <span key={`empty-${index}`} className="slot-empty" />
        ))}
      </div>
    </div>
  );
}

function SlotThumb({ game, iid, lang, label, span }: { game: GameState; iid: string; lang: LangMode; label: string; span: number }) {
  const inst = game.cards[iid]!;
  const def = cardDef(inst);
  const name = lang === "zh" ? def.name.zh : def.name.en;
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [box, setBox] = useState<DOMRect | null>(null);
  const show = () => {
    const next = buttonRef.current?.getBoundingClientRect();
    if (next) setBox(next);
    setOpen(true);
  };
  const hide = () => setOpen(false);
  const left = box ? Math.min(box.right + 10, window.innerWidth - 340) : 0;
  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`slot-thumb ${span > 1 ? "wide" : ""}`}
        aria-label={name}
        title={label}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
      >
        <CardImage code={def.id} alt="" />
      </button>
      {open && box && createPortal(
        <div className="slot-preview" style={{ top: Math.max(8, Math.min(box.top, window.innerHeight - 480)), left }}>
          <GameCard
            defId={def.id}
            lang={lang}
            size="zoom"
            exhausted={inst.exhausted}
            damage={inst.tokens.damage ?? 0}
            horror={inst.tokens.horror ?? 0}
          />
        </div>,
        document.body,
      )}
    </>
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
  const uses = def.uses ? inst.tokens[def.uses.type] ?? 0 : undefined;
  return (
    <article className={`equip-card ${wide ? "wide" : ""}`}>
      <GameCard
        defId={def.id}
        lang={lang}
        size="pile"
        exhausted={inst.exhausted}
        damage={inst.tokens.damage ?? 0}
        horror={inst.tokens.horror ?? 0}
        usesLeft={uses}
        usesMax={def.uses?.amount}
      />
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
