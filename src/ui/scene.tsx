import { useEffect, useRef, useState } from "react";
import type { GameState } from "../engine/model.ts";
import { ArtCrop } from "./art.tsx";
import { Picture, warmImage } from "./picture.tsx";

function ScenePlate({ code, back, className }: { code: string; back: boolean; className: string }) {
  const [failed, setFailed] = useState(false);
  // Fall back to the illustration crop, never the full printed card scan:
  // stretching the scan would put card text on screen as "scenery".
  if (failed) return <ArtCrop code={code} alt="" className={className} />;
  const src = `${import.meta.env.BASE_URL}scenes/${code}${back ? "b" : ""}.jpg`;
  return <Picture className={className} alt="" src={src} priority="high" onError={() => setFailed(true)} />;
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
}: {
  game: GameState;
  locationId: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const shown = useRef(locationId);
  const [picture, setPicture] = useState(locationId);
  const [phase, setPhase] = useState<"idle" | "leave" | "enter">("idle");
  const [shift, setShift] = useState({ x: 0, y: 0 });
  const place = game.locations[picture];
  const revealed = place?.revealed !== false;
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
    const base = import.meta.env.BASE_URL;
    warmImage(`${base}scenes/house-slice.webp`);
    warmImage(`${base}scenes/house-cthulhu.webp`);
  }, []);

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
      <ScenePlate code={picture} back={!revealed} className="scene-plate" />
      <div className="scene-vignette" />
    </div>
  );
}
