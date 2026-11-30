import { useEffect, useMemo, useState } from "react";
import type { CardInst, GameState, LangMode } from "../engine/model.ts";
import { cardDef } from "../engine/query.ts";
import { CardImage } from "./art.tsx";
import { traitLine } from "./copy.ts";

export type PileKind = "draw" | "discard" | "deck" | "encounterDiscard";
export type SortKey = "type" | "cost" | "class" | "name";

const TYPE_RANK: Record<string, number> = { asset: 0, event: 1, skill: 2, treachery: 3, enemy: 4 };
const CLASS_RANK: Record<string, number> = { guardian: 0, seeker: 1, rogue: 2, mystic: 3, survivor: 4, neutral: 5, mythos: 6 };

export function sortCards(ids: string[], cards: Record<string, CardInst>, lang: LangMode, sort: SortKey): string[] {
  return [...ids].sort((a, b) => {
    const left = cardDef(cards[a]!);
    const right = cardDef(cards[b]!);
    const name = lang === "en" ? left.name.en.localeCompare(right.name.en) : left.name.zh.localeCompare(right.name.zh, "zh");
    if (sort === "name") return name || left.id.localeCompare(right.id);
    if (sort === "cost") return (left.cost ?? 99) - (right.cost ?? 99) || name;
    if (sort === "class") return (CLASS_RANK[left.faction] ?? 9) - (CLASS_RANK[right.faction] ?? 9) || name;
    return (TYPE_RANK[left.type] ?? 9) - (TYPE_RANK[right.type] ?? 9) || name;
  });
}

export function playerDeckIds(game: GameState, investigatorId: string): string[] {
  const player = game.investigators[investigatorId];
  if (!player) return [];
  const ids = [...player.deck, ...player.hand, ...player.discard, ...player.play, ...player.threat];
  return ids.filter((iid) => {
    const card = game.cards[iid];
    if (!card) return false;
    const def = cardDef(card);
    return !def.encounterSet || !!def.basicWeakness;
  });
}

export function PileViewer({
  kind,
  game,
  investigatorId,
  lang,
  onClose,
}: {
  kind: PileKind;
  game: GameState;
  investigatorId: string;
  lang: LangMode;
  onClose: () => void;
}) {
  const zh = lang === "zh";
  const [sort, setSort] = useState<SortKey>("type");
  const player = game.investigators[investigatorId];
  const source = kind === "draw"
    ? player?.deck ?? []
    : kind === "discard"
      ? player?.discard ?? []
      : kind === "encounterDiscard"
        ? [...game.encounterDiscard].reverse()
        : playerDeckIds(game, investigatorId);
  const ids = useMemo(() => sortCards(source, game.cards, lang, kind === "draw" ? sort : sort), [source, game.cards, lang, sort, kind]);
  const title = kind === "draw"
    ? (zh ? "抽牌堆" : "Draw pile")
    : kind === "discard"
      ? (zh ? "弃牌堆" : "Discard pile")
      : kind === "encounterDiscard"
        ? (zh ? "遭遇弃牌堆" : "Encounter discard")
        : (zh ? "查看牌组" : "View deck");

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="sts-overlay" onClick={onClose}>
      <div className="sts-sheet" onClick={(event) => event.stopPropagation()}>
        <header className="sts-head">
          <h2>{title}</h2>
          <span>{ids.length}</span>
        </header>
        <p className="hint">
          {kind === "draw"
            ? (zh ? "已按所选方式排列。洗牌顺序不会显示。" : "Sorted. The shuffle order stays hidden.")
            : (zh ? "点选下方的方式重新排列这些牌。" : "Use the buttons below to rearrange these cards.")}
        </p>
        <div className="sts-grid">
          {ids.map((iid) => {
            const card = game.cards[iid];
            if (!card) return null;
            const def = cardDef(card);
            const name = zh ? def.name.zh : def.name.en;
            return (
              <article key={iid} className={`sts-card ${def.faction}`}>
                <CardImage code={def.id} alt={name} />
                <div className="sts-card-body">
                  {def.cost !== undefined && <b className="sts-cost">{def.cost}</b>}
                  <strong>{name}</strong>
                  <em>{traitLine(def.traits, lang)}</em>
                  <p>{zh ? def.text.zh : def.text.en}</p>
                </div>
              </article>
            );
          })}
        </div>
        {ids.length === 0 && <p className="sts-empty">{zh ? "这里没有牌。" : "Nothing in this pile."}</p>}
        <footer className="sts-bar">
          {([
            ["type", zh ? "按类型" : "By type"],
            ["cost", zh ? "按费用" : "By cost"],
            ["class", zh ? "按职阶" : "By class"],
            ["name", zh ? "按名称" : "Alphabetical"],
          ] as [SortKey, string][]).map(([key, label]) => (
            <button key={key} aria-pressed={sort === key} onClick={() => setSort(key)}>{label}</button>
          ))}
          <button className="primary sts-return" onClick={onClose}>{zh ? "返回" : "Return"}</button>
        </footer>
      </div>
    </div>
  );
}
