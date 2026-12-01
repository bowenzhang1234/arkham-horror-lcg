import type { CardSkill, CardToken } from "./types.ts";
import { EngravedIcon } from "./icons/engraved.tsx";
import { ThemeIcon, useIconTheme } from "./icons/theme.tsx";
import type { IconId } from "./icons/themes.ts";

export function SkillGlyph({ skill, density }: { skill: CardSkill["skill"]; density?: "detail" | "small" }) {
  const theme = useIconTheme();
  if (theme !== "default") return <ThemeIcon name={skill} density={density} />;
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
  const theme = useIconTheme();
  if (theme !== "default" && (kind === "action" || kind === "reaction" || kind === "fast")) return <ThemeIcon name={kind} density="small" />;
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

export function SlotGlyph({ slot }: { slot: string }) {
  const theme = useIconTheme();
  if (theme !== "default" && ["hand", "arcane", "accessory", "body", "ally", "tome"].includes(slot)) return <ThemeIcon name={slot as IconId} />;
  if (slot === "hand") {
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M5 7V3.2a1 1 0 0 1 2 0V7M7 6.2V2.6a1 1 0 0 1 2 0V7M9 6.4V3.4a1 1 0 0 1 2 0V8.2c0 2.6-1.4 4.6-4 4.6S3.2 11 3.6 8.2L4.2 5a1 1 0 0 1 2 0" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      </svg>
    );
  }
  if (slot === "arcane") {
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 1.4l1.2 4.2 4.4.2-3.4 2.7 1.2 4.1L8 10.2 4.6 12.6l1.2-4.1L2.4 5.8l4.4-.2z" />
      </svg>
    );
  }
  if (slot === "accessory") {
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="8" cy="3.6" r="1.3" />
      </svg>
    );
  }
  if (slot === "body") {
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="3.4" r="1.7" />
        <path d="M4.2 13.2c.4-3 1.8-4.4 3.8-4.4s3.4 1.4 3.8 4.4" fill="none" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    );
  }
  if (slot === "ally") {
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="6" cy="4.2" r="1.5" />
        <circle cx="10.4" cy="4.6" r="1.3" />
        <path d="M2.8 13c.4-2.6 1.6-3.8 3.4-3.8 1.2 0 2 .5 2.6 1.3.5-.9 1.4-1.5 2.6-1.5 1.6 0 2.6 1.1 3 3.4" fill="none" stroke="currentColor" strokeWidth="1.3" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <rect x="4" y="2" width="8" height="12" rx="1" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M6 5h4M6 8h4" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

export function HealthGlyph() {
  const theme = useIconTheme();
  if (theme !== "default") return <ThemeIcon name="health" />;
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 13.2S2.6 9.4 2.6 6.1A2.6 2.6 0 0 1 8 5.2a2.6 2.6 0 0 1 5.4.9c0 3.3-5.4 7.1-5.4 7.1z" />
    </svg>
  );
}

export function SanityGlyph() {
  const theme = useIconTheme();
  if (theme !== "default") return <ThemeIcon name="sanity" />;
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="6.2" r="3.1" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M5.2 9.2c.6 2.2 1.6 3.4 2.8 3.4s2.2-1.2 2.8-3.4" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function ElderGlyph() {
  const theme = useIconTheme();
  if (theme !== "default") return <ThemeIcon name="elderSign" density="small" />;
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="5.2" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M8 3.4v9.2M5.2 6.2h5.6M5.6 10.2h4.8" fill="none" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

export function UseGlyph({ kind }: { kind: string }) {
  const theme = useIconTheme();
  const useIcons: Record<string, IconId> = { ammo: "ammo", charge: "charge", secret: "secret", supply: "supply" };
  if (theme !== "default" && useIcons[kind]) return <ThemeIcon name={useIcons[kind]} />;
  if (kind === "ammo") {
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <rect x="6" y="2" width="4" height="8" rx="2" />
        <path d="M7 10v3h2v-3" />
      </svg>
    );
  }
  if (kind === "charge") {
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M9 1.5L4 9h3.2L6.4 14.5 12 6.5H8.6z" />
      </svg>
    );
  }
  if (kind === "secret") {
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2 8s2.2-3.4 6-3.4S14 8 14 8s-2.2 3.4-6 3.4S2 8 2 8z" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="8" cy="8" r="1.4" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <rect x="3" y="5" width="10" height="7" rx="1" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M6 5V3.8h4V5" fill="none" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

const TOKEN_MARK: Record<CardToken["kind"], "damage" | "horror" | "doom" | "clue" | "resource"> = {
  damage: "damage",
  horror: "horror",
  doom: "doom",
  clue: "clue",
  resource: "resource",
};

export function TokenChip({ token, label }: { token: CardToken; label: string }) {
  return (
    <span className={`ark-token kind-${token.kind}`} title={label} aria-label={`${label} ${token.count}`}>
      <EngravedIcon name={TOKEN_MARK[token.kind]} density="small" />
      <b>{token.count}</b>
    </span>
  );
}
