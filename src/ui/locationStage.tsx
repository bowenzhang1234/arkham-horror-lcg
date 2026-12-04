import { useLayoutEffect, useRef, useState } from "react";
import type { LegalAction } from "../engine/play.ts";
import type { CardInst, GameState, LangMode } from "../engine/model.ts";
import { cardDef, enemiesAt, hasKeyword } from "../engine/query.ts";
import { mustCard } from "../engine/registry.ts";
import { ArtCrop } from "./art.tsx";
import { imageSet } from "./picture.tsx";
import { CardPeek } from "./gamecard.tsx";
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
  onPick,
}: {
  game: GameState;
  locationId: string;
  lang: LangMode;
  actions: LegalAction[];
  note: string | null;
  onCommand: (action: LegalAction) => void;
  onOpenMap: () => void;
  onPick: (id: string) => void;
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
        <MiniMap game={game} here={locationId} lang={lang} onOpen={onOpenMap} onPick={onPick} />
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

type Rect = { left: number; top: number; width: number; height: number; clip?: string };

/**
 * Openings measured on public/scenes/house-slice.jpg (1920×1280).
 * Percent of that image, inset inside the walls, roof, and cellar door.
 */
const SLICE_ASPECT = 1920 / 1280;
const HOUSE_RECTS: Record<string, Rect> = {
  attic: { left: 32, top: 21, width: 36, height: 19.2, clip: "polygon(50% 0%, 0% 100%, 100% 100%)" },
  left: { left: 20.4, top: 43.4, width: 21.4, height: 33.6 },
  mid: { left: 44.6, top: 44.2, width: 11.8, height: 29.6 },
  right: { left: 59, top: 43.4, width: 21.6, height: 32 },
  cellar: { left: 47.4, top: 79.2, width: 7.2, height: 8 },
};

/** Shared label rows on the slice, in image percent: attic, ground floor, cellar. */
const BAND_Y = [31, 68, 83] as const;

function roomBand(layout: string[][], id: string): number {
  for (let row = 0; row < layout.length; row++) {
    if (layout[row]?.includes(id)) return layout.length === 3 ? row : 1;
  }
  return 1;
}

function labelTop(rect: Rect, band: number): string {
  const y = BAND_Y[Math.min(band, BAND_Y.length - 1)] ?? 58;
  return `${((y - rect.top) / Math.max(rect.height, 1)) * 100}%`;
}

type CoverFrame = { left: number; top: number; width: number; height: number };

/** Map image-percent openings onto a box that draws the slice with background-size: cover. */
function useCoverFrame(ref: { current: HTMLElement | null }): CoverFrame {
  const [frame, setFrame] = useState<CoverFrame>({ left: 0, top: 0, width: 0, height: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const { width, height } = el.getBoundingClientRect();
      const scale = Math.max(width / SLICE_ASPECT, height);
      const dispH = scale;
      const dispW = scale * SLICE_ASPECT;
      setFrame({ left: (width - dispW) / 2, top: (height - dispH) / 2, width: dispW, height: dispH });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return frame;
}

function openingStyle(rect: Rect, frame?: CoverFrame): { left: string; top: string; width: string; height: string; clipPath?: string } {
  const clipPath = rect.clip;
  if (!frame) {
    return { left: `${rect.left}%`, top: `${rect.top}%`, width: `${rect.width}%`, height: `${rect.height}%`, clipPath };
  }
  return {
    left: `${frame.left + (rect.left / 100) * frame.width}px`,
    top: `${frame.top + (rect.top / 100) * frame.height}px`,
    width: `${(rect.width / 100) * frame.width}px`,
    height: `${(rect.height / 100) * frame.height}px`,
    clipPath,
  };
}

function roomRect(layout: string[][], id: string): Rect {
  for (let row = 0; row < layout.length; row++) {
    const col = layout[row]?.indexOf(id) ?? -1;
    if (col < 0) continue;
    if (layout.length === 3) {
      if (row === 0) return HOUSE_RECTS.attic;
      if (row === 2) return HOUSE_RECTS.cellar;
      return col === 0 ? HOUSE_RECTS.left : col === 1 ? HOUSE_RECTS.mid : HOUSE_RECTS.right;
    }
    const cell = layoutCell(layout, id);
    if (cell) return { left: cell.x - 15, top: cell.y - 13, width: 30, height: 26 };
  }
  return { left: 35, top: 35, width: 30, height: 26 };
}

export function MiniMap({
  game,
  here,
  lang,
  onOpen,
  onPick,
}: {
  game: GameState;
  here: string;
  lang: LangMode;
  onOpen: () => void;
  onPick: (id: string) => void;
}) {
  const zh = lang === "zh";
  const ids = game.layout.flat().filter(Boolean);
  return (
    <div className="minimap">
      <div className="minimap-slice">
        {ids.map((id) => {
          const place = game.locations[id];
          const def = mustCard(id);
          const name = zh ? def.name.zh : def.name.en;
          const enemies = enemiesAt(game, id).length;
          const fog = !place?.inPlay || !place.revealed;
          const locked = moveBlockReason(game, here, id, lang);
          const rect = roomRect(game.layout, id);
          return (
            <button
              key={id}
              type="button"
              className={`minimap-room ${id === here ? "here" : ""} ${fog ? "fog" : "revealed"} ${rect.height < 12 ? "tight" : ""}`}
              style={openingStyle(rect)}
              aria-current={id === here ? "true" : undefined}
              title={id === here ? name : locked ?? name}
              onClick={() => onPick(id)}
            >
              <b style={{ top: labelTop(rect, roomBand(game.layout, id)) }}>{name}</b>
              <span className="mm-badges">
                {place?.inPlay && place.clues > 0 && <i className="mm-clue">{place.clues}</i>}
                {enemies > 0 && <i className="mm-enemy">{enemies}</i>}
              </span>
            </button>
          );
        })}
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
  onClose,
}: {
  game: GameState;
  here: string;
  lang: LangMode;
  actions: LegalAction[];
  note: string | null;
  onMove: (id: string) => void;
  onExplain: (id: string) => void;
  onClose: () => void;
}) {
  const zh = lang === "zh";
  const ids = game.layout.flat().filter(Boolean);
  const player = game.investigators[game.activeId] ?? game.investigators[game.leadId];
  const sliceRef = useRef<HTMLDivElement>(null);
  const frame = useCoverFrame(sliceRef);
  return (
    <div className="map-wrap house-map" role="dialog" aria-modal="true" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="house-slice" ref={sliceRef}>
        {ids.map((id) => {
          const place = game.locations[id];
          const def = mustCard(id);
          const name = zh ? def.name.zh : def.name.en;
          const enemies = enemiesAt(game, id);
          const fog = !place?.revealed;
          const locked = !place?.inPlay || (!!def.location?.blockedUntilRevealed && !place?.revealed);
          const legal = actions.some((action) => action.command.type === "move" && action.command.locationId === id);
          const isHere = id === here;
          const rect = roomRect(game.layout, id);
          return (
            <button
              key={id}
              type="button"
              className={`house-room ${isHere ? "here" : ""} ${legal ? "legal" : ""} ${fog ? "fog" : "revealed"} ${locked ? "locked" : ""} ${rect.height < 12 ? "tight" : ""} ${rect.clip ? "peak" : ""}`}
              style={openingStyle(rect, frame)}
              aria-pressed={isHere}
              onClick={() => { if (legal) onMove(id); else if (!isHere) onExplain(id); }}
            >
              {!fog && <span className="house-room-art" style={{ backgroundImage: imageSet(`${import.meta.env.BASE_URL}scenes/${id}.jpg`) }} />}
              <span className="house-room-label" style={{ top: labelTop(rect, roomBand(game.layout, id)) }}>
                <b>{name}</b>
                {!fog && def.location && <small>{zh ? "迷雾" : "Shroud"} {def.location.shroud}</small>}
                {fog && <small className="house-fog-mark">{!place?.inPlay ? (zh ? "尚未入场" : "Not in play") : (zh ? "未揭示" : "Unrevealed")}</small>}
              </span>
              <span className="house-room-badges">
                {place?.inPlay && place.clues > 0 && <GameToken kind="clue" count={place.clues} lang={lang} density="small" />}
                {enemies.length > 0 && <em className="mm-enemy">{zh ? `敌人 ${enemies.length}` : `Enemies ${enemies.length}`}</em>}
              </span>
              {isHere && player && <span className="house-token" title={zh ? mustCard(player.id).name.zh : mustCard(player.id).name.en} style={{ backgroundImage: imageSet(`${import.meta.env.BASE_URL}illustrations/${player.id}.jpg`) }} />}
            </button>
          );
        })}
      </div>
      <button type="button" className="house-map-close" onClick={onClose}>{zh ? "关闭" : "Close"} ✕</button>
      {note && <p className="map-note" role="status">{note}</p>}
      <p className="map-hint">{zh ? "点相邻房间即可移动。雾里是还没揭示的房间。" : "Click an adjacent room to move. Fog hides unrevealed rooms."}</p>
    </div>
  );
}
