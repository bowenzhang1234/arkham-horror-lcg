import { useEffect, useRef, useState } from "react";
import { publicPath } from "../basePath.ts";
import type { LegalAction } from "../engine/play.ts";
import type { CardInst, GameState, LangMode } from "../engine/model.ts";
import { cardDef, enemiesAt, hasKeyword } from "../engine/query.ts";
import { mustCard } from "../engine/registry.ts";
import { ArtCrop } from "./art.tsx";
import { CardPeek, GameCard } from "./gamecard.tsx";
import { LocationScene } from "./scene.tsx";
import { GameToken } from "./tokens.tsx";

const FLAVOR: Record<string, { en: string; zh: string }> = {
  "01111": {
    en: "The door is gone. Something scrapes under the boards.",
    zh: "门不见了。地板下有东西在抓挠。",
  },
  "01112": {
    en: "A tight hall joins the attic, the cellar, and a barred parlor.",
    zh: "狭窄的走廊连着阁楼、地窖和被封住的客厅。",
  },
  "01113": {
    en: "Dust hangs in the attic. The air itself flinches.",
    zh: "阁楼里满是积尘。空气本身像在退缩。",
  },
  "01114": {
    en: "Damp stone. The dark down here bites.",
    zh: "潮湿的石窖。这里的黑暗会咬人。",
  },
  "01115": {
    en: "Heat seals the doorway until the barrier splits.",
    zh: "热浪堵在门口，直到屏障裂开。",
  },
};

export function mapLinkPairs(ids: readonly string[], linksOf: (id: string) => readonly string[]): [string, string][] {
  const have = new Set(ids);
  const seen = new Set<string>();
  const pairs: [string, string][] = [];
  for (const id of ids) {
    for (const next of linksOf(id)) {
      if (!have.has(next)) continue;
      const key = [id, next].sort().join(":");
      if (seen.has(key)) continue;
      seen.add(key);
      pairs.push([id, next]);
    }
  }
  return pairs;
}

export function mapLinks(game: GameState): [string, string][] {
  const ids = game.layout.flat().filter(Boolean);
  return mapLinkPairs(ids, (id) => mustCard(id).location?.connections ?? []);
}

export function layoutCell(layout: string[][], id: string): { x: number; y: number } | null {
  const rows = Math.max(1, layout.length);
  for (let row = 0; row < layout.length; row++) {
    const column = layout[row]?.indexOf(id) ?? -1;
    if (column >= 0) {
      const width = Math.max(1, layout[row]?.length ?? 1);
      return { x: ((column + 0.5) / width) * 100, y: ((row + 0.5) / rows) * 100 };
    }
  }
  return null;
}

/** Smoothstep so the token eases out of one room and into the next. */
export function travelPoint(from: { x: number; y: number }, to: { x: number; y: number }, t: number): { x: number; y: number } {
  const clamped = Math.max(0, Math.min(1, t));
  const eased = clamped < 0.5 ? 2 * clamped * clamped : 1 - ((-2 * clamped + 2) ** 2) / 2;
  return {
    x: from.x + (to.x - from.x) * eased,
    y: from.y + (to.y - from.y) * eased,
  };
}

export function legalMoveIds(actions: LegalAction[]): string[] {
  return actions.flatMap((action) => action.command.type === "move" && action.command.locationId ? [action.command.locationId] : []);
}

/** Why a room cannot be entered. Null means the board itself allows the step. */
export function moveBlockReason(game: GameState, fromId: string, toId: string, lang: LangMode): string | null {
  if (fromId === toId) return null;
  const zh = lang === "zh";
  const links = mustCard(fromId).location?.connections ?? [];
  if (!links.includes(toId)) return zh ? "这里不相连" : "Not connected";
  const place = game.locations[toId];
  if (!place?.inPlay) return zh ? "尚未入场" : "Not in play yet";
  if (mustCard(toId).location?.blockedUntilRevealed && !place.revealed) return zh ? "仍被封住" : "Still sealed";
  return null;
}

export function LocationPlay({
  game,
  locationId,
  lang,
  actions,
  note,
  onCommand,
  onOpenMap,
}: {
  game: GameState;
  locationId: string;
  lang: LangMode;
  actions: LegalAction[];
  note: string | null;
  onCommand: (action: LegalAction) => void;
  onOpenMap: () => void;
}) {
  const zh = lang === "zh";
  const place = game.locations[locationId];
  const def = mustCard(locationId);
  const revealed = place?.revealed !== false;
  const flavor = FLAVOR[locationId];
  const name = zh ? def.name.zh : def.name.en;
  const player = game.investigators[game.activeId] ?? game.investigators[game.leadId];
  const enemies = roomEnemies(game, locationId, player?.id);
  const attachments = Object.values(game.cards).filter((card) => card.locationId === locationId && cardDef(card).type === "treachery");
  const primaryFlavor = !revealed
    ? (zh ? "雾气挡住了这间房间。" : "Fog still hides this room.")
    : flavor ? (zh ? flavor.zh : flavor.en) : "";
  const primaryRules = revealed ? (zh ? def.text.zh : def.text.en) : (zh ? "尚未揭示。" : "Unrevealed.");

  return (
    <div className="loc-hud">
      <LocationScene game={game} locationId={locationId} />
      <header className="loc-top">
        <div className="loc-stats">
          <strong className="loc-name">{name}</strong>
          <div className="loc-meters">
            <span>{zh ? "迷雾" : "Shroud"} {def.location?.shroud ?? "–"}</span>
            <GameToken kind="clue" count={place?.clues ?? 0} lang={lang} density="small" />
          </div>
          {note && <p className="loc-note" role="status">{note}</p>}
        </div>
        <MiniMap game={game} here={locationId} lang={lang} onOpen={onOpenMap} />
      </header>
      <div className="loc-spacer" />
      <footer className="loc-bottom">
        <div className="loc-copy">
          {primaryFlavor && <p className="loc-flavor">{primaryFlavor}</p>}
          <p className="loc-rules">{primaryRules}</p>
        </div>
        {(enemies.length > 0 || attachments.length > 0) && (
          <div className="room-threats">
            {enemies.map((enemy) => (
              <EnemyChip
                key={enemy.iid}
                enemy={enemy}
                lang={lang}
                engaged={!!player?.engaged.includes(enemy.iid)}
                actions={actions}
                onCommand={onCommand}
              />
            ))}
            {attachments.map((card) => (
              <span key={card.iid} className="attach-chip">{zh ? cardDef(card).name.zh : cardDef(card).name.en}</span>
            ))}
          </div>
        )}
      </footer>
    </div>
  );
}

function roomEnemies(game: GameState, locationId: string, playerId?: string): CardInst[] {
  const found = new Map<string, CardInst>();
  for (const enemy of enemiesAt(game, locationId)) found.set(enemy.iid, enemy);
  const player = playerId ? game.investigators[playerId] : undefined;
  if (player?.locationId === locationId) {
    for (const iid of player.engaged) {
      const card = game.cards[iid];
      if (card && cardDef(card).type === "enemy") found.set(iid, card);
    }
  }
  return [...found.values()];
}

function EnemyChip({
  enemy,
  lang,
  engaged,
  actions,
  onCommand,
}: {
  enemy: CardInst;
  lang: LangMode;
  engaged: boolean;
  actions: LegalAction[];
  onCommand: (action: LegalAction) => void;
}) {
  const zh = lang === "zh";
  const def = cardDef(enemy);
  const health = def.enemy?.health ?? 0;
  const left = Math.max(0, health - (enemy.tokens.damage ?? 0));
  const aloof = hasKeyword(def, "aloof");
  const status = enemy.exhausted
    ? (zh ? "已横置" : "Exhausted")
    : engaged
      ? (zh ? "交战" : "Engaged")
      : aloof
        ? (zh ? "冷漠" : "Aloof")
        : (zh ? "在场" : "Here");
  const fight = actions.find((action) => action.command.type === "fight" && action.command.enemyIid === enemy.iid);
  const evade = actions.find((action) => action.command.type === "evade" && action.command.enemyIid === enemy.iid);
  return (
    <CardPeek defId={enemy.defId} lang={lang} exhausted={enemy.exhausted} damage={enemy.tokens.damage} horror={enemy.tokens.horror}>
    <article className="threat-chip">
      <ArtCrop code={enemy.defId} alt="" />
      <div>
        <strong>{zh ? def.name.zh : def.name.en}</strong>
        <span>{zh ? "生命" : "Health"} {left}/{health} · {zh ? "攻击" : "Fight"} {def.enemy?.fight ?? "–"} · {zh ? "躲避" : "Evade"} {def.enemy?.evade ?? "–"}</span>
        <em>{status}</em>
        <span className="threat-actions">
          <button type="button" disabled={!fight} onClick={() => fight && onCommand(fight)}>{zh ? "攻击" : "Fight"}</button>
          <button type="button" disabled={!evade} onClick={() => evade && onCommand(evade)}>{zh ? "躲避" : "Evade"}</button>
        </span>
      </div>
    </article>
    </CardPeek>
  );
}

export function MiniMap({
  game,
  here,
  lang,
  onOpen,
}: {
  game: GameState;
  here: string;
  lang: LangMode;
  onOpen: () => void;
}) {
  const zh = lang === "zh";
  const links = mapLinks(game);
  return (
    <div className="minimap">
      <div className="minimap-board">
        <svg className="minimap-links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {links.map(([a, b]) => {
            const from = layoutCell(game.layout, a);
            const to = layoutCell(game.layout, b);
            if (!from || !to) return null;
            return <line key={`${a}-${b}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} />;
          })}
        </svg>
        {game.layout.map((row, rowIndex) => (
          <span className="minimap-row" key={rowIndex}>
            {row.map((id, column) => {
              if (!id) return <span key={`${rowIndex}-${column}`} className="minimap-gap" />;
              const place = game.locations[id];
              const def = mustCard(id);
              const name = zh ? def.name.zh : def.name.en;
              const enemies = enemiesAt(game, id).length;
              const fog = !place?.inPlay || !place.revealed;
              const locked = moveBlockReason(game, here, id, lang);
              return (
                <button
                  key={id}
                  type="button"
                  className={`minimap-cell ${id === here ? "here" : ""} ${place?.inPlay ? "in" : "locked"} ${fog ? "fog" : "revealed"}`}
                  aria-current={id === here ? "true" : undefined}
                  title={id === here ? name : locked ?? name}
                  onClick={onOpen}
                >
                  <b>{name}</b>
                  <span className="mm-badges">
                    {place?.inPlay && <i className="mm-clue">{place.clues}</i>}
                    {enemies > 0 && <i className="mm-enemy">{enemies}</i>}
                  </span>
                </button>
              );
            })}
          </span>
        ))}
      </div>
      <button type="button" className="minimap-open" onClick={onOpen}>{zh ? "全图" : "Full map"}</button>
    </div>
  );
}

export function MapBoard({
  game,
  here,
  lang,
  actions,
  note,
  onMove,
  onExplain,
}: {
  game: GameState;
  here: string;
  lang: LangMode;
  actions: LegalAction[];
  note: string | null;
  onMove: (id: string) => void;
  onExplain: (id: string) => void;
}) {
  const zh = lang === "zh";
  const links = mapLinks(game);
  return (
    <div className="map-wrap">
      <svg className="links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {links.map(([a, b]) => {
          const from = layoutCell(game.layout, a);
          const to = layoutCell(game.layout, b);
          if (!from || !to) return null;
          return (
            <g key={`${a}-${b}`}>
              <line className="link-shadow" x1={from.x} y1={from.y} x2={to.x} y2={to.y} />
              <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} />
            </g>
          );
        })}
      </svg>
      <div className="map">
        {game.layout.map((row, index) => (
          <div className="map-row" key={index}>
            {row.map((id) => id ? (
              <LocationTile
                key={id}
                id={id}
                game={game}
                lang={lang}
                legal={actions.some((action) => action.command.type === "move" && action.command.locationId === id)}
                here={id === here}
                onMove={() => onMove(id)}
                onExplain={() => onExplain(id)}
              />
            ) : <div key={`${index}-gap`} />)}
          </div>
        ))}
      </div>
      {note && <p className="map-note" role="status">{note}</p>}
      <p className="map-hint">{zh ? "金线是可走的连接。点相邻且已开启的房间即可移动。" : "Gold lines are connections. Click an open adjacent room to move."}</p>
    </div>
  );
}

function LocationTile({
  id,
  game,
  lang,
  legal,
  here,
  onMove,
  onExplain,
}: {
  id: string;
  game: GameState;
  lang: LangMode;
  legal: boolean;
  here: boolean;
  onMove: () => void;
  onExplain: () => void;
}) {
  const zh = lang === "zh";
  const place = game.locations[id];
  const enemies = enemiesAt(game, id);
  const fog = !place?.revealed;
  const locked = !place?.inPlay || (!!mustCard(id).location?.blockedUntilRevealed && !place?.revealed);
  return (
    <button
      type="button"
      className={`location-card ${here ? "is-selected" : ""} ${legal ? "legal" : ""} ${fog ? "is-fog" : "is-revealed"} ${locked ? "is-locked" : ""}`}
      aria-pressed={here}
      onClick={() => { if (legal) onMove(); else if (!here) onExplain(); }}
    >
      {here && <span className="check">✓</span>}
      <GameCard defId={id} lang={lang} size="map-mini" />
      <span className="tile-note">
        {!place?.inPlay && (zh ? "尚未入场" : "Not in play")}
        {place?.inPlay && !place.revealed && (zh ? "未揭示" : "Unrevealed")}
        {place?.inPlay && <GameToken kind="clue" count={place.clues} lang={lang} density="small" />}
        {enemies.length > 0 && <em className="mm-enemy">{zh ? `敌人 ${enemies.length}` : `Enemies ${enemies.length}`}</em>}
      </span>
    </button>
  );
}

export function MoveMapModal({
  game,
  here,
  lang,
  actions,
  investigatorId,
  onCancel,
  onArrive,
}: {
  game: GameState;
  here: string;
  lang: LangMode;
  actions: LegalAction[];
  investigatorId: string;
  onCancel: () => void;
  onArrive: (id: string) => void;
}) {
  const zh = lang === "zh";
  const legal = new Set(legalMoveIds(actions));
  const links = mapLinks(game);
  const [trip, setTrip] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const sent = useRef(false);
  const arriveRef = useRef(onArrive);
  arriveRef.current = onArrive;
  const rooms = game.layout.flat().filter(Boolean);

  useEffect(() => {
    if (!trip) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      if (!sent.current) {
        sent.current = true;
        arriveRef.current(trip);
      }
      return;
    }
    const start = performance.now();
    const duration = 1200;
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setProgress(t);
      if (t < 1) {
        frame = requestAnimationFrame(tick);
        return;
      }
      if (!sent.current) {
        sent.current = true;
        arriveRef.current(trip);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [trip]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !trip) onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel, trip]);

  const origin = layoutCell(game.layout, here);
  const destination = layoutCell(game.layout, trip ?? here);
  const point = origin && destination ? travelPoint(origin, destination, trip ? progress : 0) : origin;
  const bob = trip && progress > 0 && progress < 1 ? Math.sin(progress * Math.PI * 4) * -6 : 0;

  return (
    <div className="move-map-overlay" onClick={() => { if (!trip) onCancel(); }}>
      <div className="move-map" role="dialog" aria-modal="true" aria-label={zh ? "移动" : "Move"} onClick={(event) => event.stopPropagation()}>
        <header className="move-map-head">
          <div>
            <div className="kicker">{zh ? "移动" : "Move"}</div>
            <h2>{zh ? "选择相连的地点" : "Choose a connected location"}</h2>
          </div>
          <button type="button" className="move-map-cancel" disabled={!!trip} onClick={onCancel}>{zh ? "取消" : "Cancel"}</button>
        </header>
        <p className="move-map-hint">{zh ? "只能走到相连并且已经可以进入的地点。取消不会花费行动。" : "You can only walk to a connected location you can enter. Cancel spends nothing."}</p>
        <div className="move-board">
          <svg className="move-links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {links.map(([a, b]) => {
              const from = layoutCell(game.layout, a);
              const to = layoutCell(game.layout, b);
              if (!from || !to) return null;
              const active = trip && ((a === here && b === trip) || (b === here && a === trip));
              return <line key={`${a}-${b}`} className={active ? "is-path" : ""} x1={from.x} y1={from.y} x2={to.x} y2={to.y} />;
            })}
          </svg>
          {rooms.map((id) => {
            const cell = layoutCell(game.layout, id);
            if (!cell) return null;
            const place = game.locations[id];
            const def = mustCard(id);
            const name = zh ? def.name.zh : def.name.en;
            const canGo = legal.has(id);
            const current = id === here;
            return (
              <button
                key={id}
                type="button"
                data-location={id}
                className={`move-node ${current ? "here" : ""} ${canGo ? "legal" : "dim"} ${place?.inPlay ? "in" : "out"}`}
                style={{ left: `${cell.x}%`, top: `${cell.y}%` }}
                disabled={!canGo || !!trip}
                aria-current={current ? "true" : undefined}
                onClick={() => { if (canGo && !trip) setTrip(id); }}
              >
                <ArtCrop code={id} alt="" />
                <strong>{name}</strong>
                <span>
                  {current && (zh ? "你在这里" : "You are here")}
                  {!current && canGo && (zh ? "可以前往" : "Can go")}
                  {!current && !canGo && (place?.inPlay ? (zh ? "不能去" : "Can't go") : (zh ? "尚未入场" : "Not in play"))}
                  {place?.inPlay ? ` · ${zh ? "线索" : "Clues"} ${place.clues}` : ""}
                </span>
              </button>
            );
          })}
          {point && (
            <span
              className={`move-traveler ${trip ? "is-walking" : ""}`}
              style={{ left: `${point.x}%`, top: `calc(${point.y}% + ${bob}px)` }}
              aria-hidden="true"
            >
              <img src={publicPath(`/illustrations/${investigatorId}.jpg`)} alt="" />
            </span>
          )}
        </div>
        {trip && <p className="move-map-status" role="status">{zh ? "正在沿通道走过去…" : "Walking the passage…"}</p>}
      </div>
    </div>
  );
}
