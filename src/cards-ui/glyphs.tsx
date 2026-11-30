import type { CardSkill, CardToken } from "./types.ts";

export function SkillGlyph({ skill }: { skill: CardSkill["skill"] }) {
  if (skill === "willpower") {
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 1.5c1.2 2.2 3.2 3.4 3.2 6.1A3.2 3.2 0 1 1 4.8 7.6C4.8 4.9 6.8 3.7 8 1.5z" />
      </svg>
    );
  }
  if (skill === "intellect") {
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M3 3.5h4.2c1.6 0 2.6.8 2.6 2.2S8.8 8 7.2 8H3V3.5zm0 4.5h4.4c1.8 0 2.8.9 2.8 2.3S9.2 13 7.4 13H3V8z" />
      </svg>
    );
  }
  if (skill === "combat") {
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 1.2l1.2 4.2H14l-3.4 2.6 1.3 4.2L8 9.8 4.1 12l1.3-4.2L2 5.4h4.8L8 1.2z" />
      </svg>
    );
  }
  if (skill === "agility") {
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2 9.5c2.2-3 4.2-4.2 6.2-4.2 1.4 0 2.4.5 3.2 1.4L13.5 5 14 8.2l-2.2.6c-.2 1.6-1.2 3-3 3.6-2.2.8-4.4.4-6.8-2.9z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 2l1.1 3.4H13l-2.8 2 1.1 3.4L8 9.2 4.7 10.8 5.8 7.4 3 5.4h3.9L8 2z" />
    </svg>
  );
}

export function ActionGlyph({ kind }: { kind: "action" | "reaction" | "fast" | "revelation" | "forced" }) {
  if (kind === "action") {
    return <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.5l7 4.5-7 4.5z" /></svg>;
  }
  if (kind === "reaction") {
    return <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M9.5 3A4 4 0 1 0 10 7H8.2A2.4 2.4 0 1 1 7.6 4.2L6.2 5.6 6.2 2.2h3.4z" /></svg>;
  }
  if (kind === "fast") {
    return <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M7 1L3 7h2.4L4.6 11 9 5H6.6z" /></svg>;
  }
  if (kind === "revelation") {
    return <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1.5 6S3.2 3.2 6 3.2 10.5 6 10.5 6 8.8 8.8 6 8.8 1.5 6 1.5 6zm4.5 1.3A1.3 1.3 0 1 0 6 4.7a1.3 1.3 0 0 0 0 2.6z" /></svg>;
  }
  return <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1.2l.8 4.2H11L7.4 7.6 8.6 11 6 8.8 3.4 11l1.2-3.4L1 5.4h4.2z" /></svg>;
}

export function SlotGlyph() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <rect x="2" y="3" width="12" height="10" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M5 3v10M11 3v10" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

const TOKEN_COLOR: Record<CardToken["kind"], string> = {
  damage: "#b4232c",
  horror: "#3d6fbf",
  doom: "#6a3d86",
  clue: "#1f8a8a",
  resource: "#c9962a",
};

export function TokenChip({ token, label }: { token: CardToken; label: string }) {
  return (
    <span className={`ark-token kind-${token.kind}`} style={{ background: TOKEN_COLOR[token.kind] }} title={label}>
      {token.count}
    </span>
  );
}
