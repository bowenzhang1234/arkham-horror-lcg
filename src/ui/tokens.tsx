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

export function GameToken({ kind, count, lang, flash = false }: { kind: GameTokenKind; count: number; lang: LangMode; flash?: boolean }) {
  const name = lang === "en" ? NAMES[kind][0] : NAMES[kind][1];
  const uid = useId().replace(/:/g, "");
  return (
    <span className={`game-token ${kind} ${flash ? "flash" : ""}`} aria-label={`${name} ${count}`}>
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <ellipse cx="32" cy="36" rx="22" ry="8" fill="rgba(0,0,0,0.35)" />
        <circle cx="32" cy="30" r="22" fill="#1a120c" />
        <circle cx="32" cy="30" r="20" fill={`url(#token-${uid})`} />
        <circle cx="32" cy="30" r="16" fill={face(kind)} />
        <ellipse cx="26" cy="22" rx="8" ry="4" fill="rgba(255,255,255,0.28)" />
        <Mark kind={kind} />
        <defs>
          <radialGradient id={`token-${uid}`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fff6e4" />
            <stop offset="45%" stopColor={rim(kind)} />
            <stop offset="100%" stopColor="#2a1c12" />
          </radialGradient>
        </defs>
      </svg>
      <strong>{count}</strong>
      <span className="token-name">{name}</span>
    </span>
  );
}

function face(kind: GameTokenKind): string {
  if (kind === "resource") return "#e2b34a";
  if (kind === "clue") return "#1f7f8c";
  if (kind === "doom") return "#c2410c";
  if (kind === "damage") return "#9f1239";
  return "#1d6b78";
}

function rim(kind: GameTokenKind): string {
  if (kind === "resource") return "#f0d48a";
  if (kind === "clue") return "#7fd7e4";
  if (kind === "doom") return "#fb923c";
  if (kind === "damage") return "#fb7185";
  return "#5eead4";
}

function Mark({ kind }: { kind: GameTokenKind }) {
  if (kind === "resource") {
    return (
      <g fill="#5a3b0c" stroke="#5a3b0c" strokeWidth="1.6">
        <circle cx="32" cy="30" r="7" fill="none" />
        <path d="M32 23 v14 M25 30 h14" />
        <circle cx="32" cy="30" r="2.2" fill="#5a3b0c" stroke="none" />
      </g>
    );
  }
  if (kind === "clue") {
    return (
      <g fill="none" stroke="#e8fbff" strokeWidth="2.2">
        <circle cx="29" cy="28" r="6" />
        <path d="M34 33 l7 7" strokeLinecap="round" />
      </g>
    );
  }
  if (kind === "doom") {
    return <path d="M32 18c4 6 8 8 8 14a8 8 0 1 1-16 0c0-6 4-8 8-14z" fill="#3b1206" />;
  }
  if (kind === "damage") {
    return <path d="M32 18c6 8 10 10 10 16a10 10 0 1 1-20 0c0-6 4-8 10-16z" fill="#fff1f2" />;
  }
  return (
    <g fill="none" stroke="#ecfeff" strokeWidth="2">
      <path d="M24 30c4-6 12-6 16 0s-4 8-8 8-12-2-8-8z" />
      <circle cx="32" cy="30" r="2" fill="#ecfeff" stroke="none" />
    </g>
  );
}
