import { useId } from "react";
import type { LangMode } from "../engine/model.ts";

export type GameTokenKind = "resource" | "clue" | "doom" | "damage" | "horror";

const NAMES: Record<GameTokenKind, [string, string]> = {
  resource: ["Resource", "资源"],
  clue: ["Clue", "线索"],
  doom: ["Doom", "毁灭"],
  damage: ["Damage", "伤害"],
  horror: ["Horror", "恐惧"],
};

/** Faces follow the core-set token colors and the icons printed on the cards. */
const FACE: Record<GameTokenKind, string> = {
  resource: "#e4b423",
  clue: "#7ec8d6",
  doom: "#6a3d86",
  damage: "#b4232c",
  horror: "#3d6fbf",
};

export function GameToken({ kind, count, lang, flash = false }: { kind: GameTokenKind; count: number; lang: LangMode; flash?: boolean }) {
  const name = lang === "en" ? NAMES[kind][0] : NAMES[kind][1];
  const uid = useId().replace(/:/g, "");
  return (
    <span className={`game-token ${kind} ${flash ? "flash" : ""}`} aria-label={`${name} ${count}`}>
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <defs>
          <radialGradient id={`token-${uid}`} cx="35%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#fff8e8" stopOpacity="0.55" />
            <stop offset="28%" stopColor={FACE[kind]} />
            <stop offset="100%" stopColor="#1a120c" />
          </radialGradient>
        </defs>
        <circle cx="32" cy="34" r="24" fill="rgba(0,0,0,0.35)" />
        <circle cx="32" cy="32" r="24" fill="#14100c" />
        <circle cx="32" cy="32" r="22" fill={`url(#token-${uid})`} />
        <circle cx="32" cy="32" r="18" fill={FACE[kind]} />
        <circle cx="32" cy="32" r="18" fill="none" stroke="rgba(0,0,0,0.45)" strokeWidth="1.2" />
        <Mark kind={kind} />
      </svg>
      <strong>{count}</strong>
      <span className="token-name">{name}</span>
    </span>
  );
}

function Mark({ kind }: { kind: GameTokenKind }) {
  if (kind === "resource") {
    return (
      <g fill="none" stroke="#1a1208" strokeWidth="2.4" strokeLinecap="round">
        <circle cx="32" cy="34" r="6.5" />
        <path d="M32 22.5 v6" />
      </g>
    );
  }
  if (kind === "clue") {
    return (
      <g fill="none" stroke="#142028" strokeWidth="2.3" strokeLinecap="round">
        <circle cx="29" cy="30" r="6" />
        <path d="M33.5 34.5 l7 7" />
      </g>
    );
  }
  if (kind === "doom") {
    return (
      <g>
        <path d="M32 24c6 2 10 7 10 12s-4 8-10 8-10-3-10-8 4-10 10-12z" fill="#f4eef8" />
        <path d="M32 27 v12" stroke="#2a1438" strokeWidth="2" />
      </g>
    );
  }
  if (kind === "damage") {
    return <path d="M32 22 l3 7 7 1-5 5 2 7-7-4-7 4 2-7-5-5 7-1z" fill="#fff6f4" />;
  }
  return (
    <g fill="#f4f8ff">
      <path d="M24 36c1-8 7-12 12-12 3 0 5 2 5 5v2c2 1 4 3 4 6 0 4-3 7-7 7h-2c-5 0-10-2-12-8z" />
      <circle cx="34" cy="30" r="1.2" fill="#1a2740" />
    </g>
  );
}
