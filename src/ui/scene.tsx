import { useEffect, useRef, useState } from "react";
import type { GameState, LangMode, L10n } from "../engine/model.ts";
import { cardDef } from "../engine/query.ts";
import { mustCard } from "../engine/registry.ts";
import { CardImage } from "./art.tsx";
import { GameToken } from "./tokens.tsx";

function ScenePlate({ code, back, className }: { code: string; back: boolean; className: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <CardImage code={code} back={back} alt="" className={className} />;
  return <img className={className} alt="" src={`/scenes/${code}${back ? "b" : ""}.jpg`} onError={() => setFailed(true)} />;
}

export function layoutPos(layout: string[][], id: string): { c: number; r: number } | null {
  for (let r = 0; r < layout.length; r++) {
    const c = layout[r]?.indexOf(id) ?? -1;
    if (c >= 0) return { c, r };
  }
  return null;
}

export function LocationScene({
  game,
  locationId,
  lang,
  show,
}: {
  game: GameState;
  locationId: string;
  lang: LangMode;
  show: (text: L10n) => string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const shown = useRef(locationId);
  const [picture, setPicture] = useState(locationId);
  const [phase, setPhase] = useState<"idle" | "leave" | "enter">("idle");
  const [shift, setShift] = useState({ x: 0, y: 0 });
  const place = game.locations[picture];
  const revealed = place?.revealed !== false;
  const def = mustCard(picture);
  const enemies = Object.values(game.cards).filter((card) => card.locationId === locationId && cardDef(card).type === "enemy");

  useEffect(() => {
    if (locationId === shown.current) return;
    const from = layoutPos(game.layout, shown.current);
    const to = layoutPos(game.layout, locationId);
    setShift({
      x: from && to ? to.c - from.c : 0,
      y: from && to ? to.r - from.r : 0,
    });
    setPhase("leave");
    const swap = window.setTimeout(() => {
      shown.current = locationId;
      setPicture(locationId);
      setPhase("enter");
    }, 420);
    const done = window.setTimeout(() => setPhase("idle"), 980);
    return () => {
      window.clearTimeout(swap);
      window.clearTimeout(done);
    };
  }, [locationId, game.layout]);

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    let frame = 0;
    const onMove = (event: MouseEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        node.style.setProperty("--px", ((event.clientX / window.innerWidth) - 0.5).toFixed(3));
        node.style.setProperty("--py", ((event.clientY / window.innerHeight) - 0.5).toFixed(3));
      });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("mousemove", onMove);
    };
  }, []);

  return (
    <div
      ref={root}
      className={`scene phase-${phase}`}
      style={{ ["--dx" as string]: String(shift.x), ["--dy" as string]: String(shift.y) }}
      aria-hidden="true"
    >
      <ScenePlate code={picture} back={!revealed} className="scene-far" />
      <ScenePlate code={picture} back={!revealed} className="scene-mid" />
      <div className="scene-vignette" />
      <div className="scene-flicker" />
      <div className="scene-caption">
        <strong>{show(def.name)}</strong>
        {place?.inPlay && <GameToken kind="clue" count={place.clues} lang={lang} />}
      </div>
      <div className="scene-enemies">
        {enemies.map((enemy) => {
          const enemyDef = cardDef(enemy);
          return (
            <figure key={enemy.iid} className="scene-enemy">
              <CardImage code={enemy.defId} alt="" />
              <figcaption>{show(enemyDef.name)}</figcaption>
            </figure>
          );
        })}
      </div>
    </div>
  );
}
