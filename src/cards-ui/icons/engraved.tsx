import { useId } from "react";
import { useIconDensity } from "./density.tsx";
import { ICON_THEMES, type IconId } from "./themes.ts";

export type IconDensity = "detail" | "small";

/**
 * Original minted-brass marks. Silhouettes are simple on purpose so they
 * still read at 20px. They are not traced from the published card game.
 */

export type MarkName = IconId | "damage" | "horror" | "cost_badge";

type Metal = {
  face: [string, string, string];
  rim: [string, string, string, string];
  ink: string;
  /** Skip white hatch when the symbol itself is the bright metal. */
  hatch: boolean;
};

const GOLD: Metal = {
  face: ["#FFF8E4", "#FFE08A", "#E2A83A"],
  rim: ["#FFFBE8", "#FFE7A4", "#E2B04A", "#7A4E10"],
  ink: "#2A1608",
  hatch: true,
};

const METAL: Record<MarkName, Metal> = {
  cost_badge: GOLD,
  willpower: {
    face: ["#F2E4CC", "#C8AE86", "#7A5A34"],
    rim: ["#F7EDD8", "#C9A36A", "#7A5424", "#2E1C0C"],
    ink: "#1C120C",
    hatch: false,
  },
  intellect: {
    face: ["#E8E6DC", "#B7B2A4", "#5E584C"],
    rim: ["#F3F0E6", "#C4BBA6", "#6E6858", "#242018"],
    ink: "#1A1612",
    hatch: false,
  },
  combat: {
    face: ["#F0E0D4", "#C4A090", "#7A5044"],
    rim: ["#F6E8DE", "#C48A78", "#7A3A32", "#2A1210"],
    ink: "#1A100E",
    hatch: false,
  },
  agility: {
    face: ["#E8E4D4", "#B4AE96", "#5E5844"],
    rim: ["#F3EFE2", "#C2B896", "#6A6248", "#242014"],
    ink: "#16140E",
    hatch: false,
  },
  wild: GOLD,
  elderSign: GOLD,
  health: {
    face: ["#E8D8D4", "#C4A098", "#6A4038"],
    rim: ["#F4E4DE", "#C47870", "#7A3030", "#2A1010"],
    ink: "#3A1214",
    hatch: false,
  },
  sanity: {
    face: ["#E4E6EA", "#B0B4BC", "#5C616A"],
    rim: ["#F2F3F5", "#C8CCD2", "#6A7078", "#22262C"],
    ink: "#1A1C20",
    hatch: false,
  },
  action: GOLD,
  reaction: GOLD,
  fast: GOLD,
  hand: GOLD,
  arcane: GOLD,
  accessory: GOLD,
  body: GOLD,
  ally: GOLD,
  tome: GOLD,
  guardian: {
    face: ["#F3F9FF", "#A9D4F8", "#3A8EC8"],
    rim: ["#F7FBFF", "#8EC4F4", "#2078B4", "#0E4468"],
    ink: "#0C3048",
    hatch: true,
  },
  seeker: GOLD,
  rogue: {
    face: ["#F3FFF6", "#9AE8B4", "#2AAA58"],
    rim: ["#F7FFF8", "#78E098", "#1C9044", "#0E5428"],
    ink: "#0C3818",
    hatch: true,
  },
  mystic: {
    face: ["#F7F2FF", "#D2B8FF", "#8A5AD4"],
    rim: ["#FBF8FF", "#C8A6F4", "#7040C0", "#3A1878"],
    ink: "#2C1058",
    hatch: true,
  },
  survivor: {
    face: ["#FFF4EE", "#FFC2A8", "#F08458"],
    rim: ["#FFF8F4", "#FFB090", "#E06838", "#8A3414"],
    ink: "#6A280E",
    hatch: true,
  },
  doom: {
    face: ["#F8F2FF", "#D6B4FF", "#A468E8"],
    rim: ["#FBF7FF", "#C898F8", "#8844D0", "#4A2080"],
    ink: "#34145C",
    hatch: true,
  },
  clue: {
    face: ["#F3FEFF", "#8AE6F6", "#2AB4CC"],
    rim: ["#F7FEFF", "#6AD8EC", "#1498B0", "#0A5060"],
    ink: "#083040",
    hatch: true,
  },
  resource: GOLD,
  ammo: GOLD,
  charge: GOLD,
  secret: GOLD,
  supply: GOLD,
  skull: {
    face: ["#FFF9F3", "#F3E4D4", "#E2CDB8"],
    rim: ["#FFFDF8", "#F6E6D4", "#C8A888", "#6E5340"],
    ink: "#1A1210",
    hatch: false,
  },
  cultist: {
    face: ["#F6F1FF", "#D0B8FF", "#9068E4"],
    rim: ["#FBF8FF", "#D4C0FF", "#7848D0", "#3A1880"],
    ink: "#241050",
    hatch: true,
  },
  tablet: {
    face: ["#FFF9F2", "#F0E4D2", "#D8C4A8"],
    rim: ["#FFFDF8", "#F4E6D0", "#C8B090", "#6A5340"],
    ink: "#2C2418",
    hatch: true,
  },
  elderThing: {
    face: ["#F2FFF8", "#9AEEC4", "#3CC888"],
    rim: ["#F7FFF9", "#74E0A8", "#1C9860", "#0C5434"],
    ink: "#0C3020",
    hatch: true,
  },
  autofail: {
    face: ["#6A2428", "#3A1014", "#14080A"],
    rim: ["#FFD0C4", "#E04840", "#8A1820", "#24080A"],
    ink: "#0C0608",
    hatch: false,
  },
  damage: {
    face: ["#FFF4F2", "#FF9A90", "#F0443C"],
    rim: ["#FFF7F5", "#FF7A72", "#D02028", "#7A1018"],
    ink: "#6A1014",
    hatch: true,
  },
  horror: {
    face: ["#E4E6EA", "#B0B4BC", "#5C616A"],
    rim: ["#F2F3F5", "#C8CCD2", "#6A7078", "#22262C"],
    ink: "#1A1C20",
    hatch: false,
  },
};

const NUMERAL = "Cinzel, 'Cormorant Garamond', Georgia, serif";

/**
 * Painted coins in public/icons/realistic. Keys are filenames.
 * `charge` and `elderSign` map onto `charges` and `elder_sign`.
 * SVG shapes below stay as the fallback for anything not listed.
 */
export const PAINTED_FILES = [
  "willpower",
  "intellect",
  "combat",
  "agility",
  "health",
  "sanity",
  "skull",
  "autofail",
  "cost_badge",
  "resource",
  "hand",
  "arcane",
  "ally",
  "body",
  "accessory",
  "ammo",
  "charges",
  "wild",
  "cultist",
  "tablet",
  "elder_sign",
  "reaction",
  "action",
  "fast",
  "doom",
  "clue",
  "damage",
  "horror",
] as const;

/** 256px masters used on zoom, the studio, and large chaos coins. */
export const PAINTED_HIRES_FILES = [
  "willpower",
  "intellect",
  "combat",
  "agility",
  "health",
  "sanity",
  "skull",
  "autofail",
  "cost_badge",
  "resource",
  "hand",
  "arcane",
  "ally",
  "body",
  "accessory",
  "ammo",
  "charges",
  "wild",
  "cultist",
  "tablet",
  "elder_sign",
  "reaction",
  "action",
  "fast",
  "doom",
  "clue",
  "damage",
  "horror",
] as const;

/** HUD coins ship as `<name>.webp` (256) and `<name>_64.webp`, not the `-256`/`-64` pair. */
export const HUD_COIN_FILES = ["doom", "clue", "damage", "horror"] as const;

const FILE_BY_MARK: Partial<Record<MarkName, (typeof PAINTED_FILES)[number]>> = {
  willpower: "willpower",
  intellect: "intellect",
  combat: "combat",
  agility: "agility",
  health: "health",
  sanity: "sanity",
  skull: "skull",
  autofail: "autofail",
  cost_badge: "cost_badge",
  resource: "resource",
  hand: "hand",
  arcane: "arcane",
  ally: "ally",
  body: "body",
  accessory: "accessory",
  ammo: "ammo",
  charge: "charges",
  wild: "wild",
  cultist: "cultist",
  tablet: "tablet",
  elderSign: "elder_sign",
  reaction: "reaction",
  action: "action",
  fast: "fast",
  doom: "doom",
  clue: "clue",
  damage: "damage",
  horror: "horror",
};

const PAINTED_HIRES = new Set<string>(PAINTED_HIRES_FILES);
const HUD_COINS = new Set<string>(HUD_COIN_FILES);

function paintedSrc(file: string, density: IconDensity): string {
  if (HUD_COINS.has(file)) {
    return density === "detail" ? `${import.meta.env.BASE_URL}icons/realistic/${file}.webp` : `${import.meta.env.BASE_URL}icons/realistic/${file}_64.webp`;
  }
  const px = density === "detail" && PAINTED_HIRES.has(file) ? 256 : 64;
  return `${import.meta.env.BASE_URL}icons/realistic/${file}-${px}.webp`;
}

function PaintedCoin({
  file,
  value,
  mark,
  inset,
  className,
  label,
  density,
}: {
  file: string;
  value?: number | string;
  mark: boolean;
  inset: boolean;
  className?: string;
  label?: string;
  density: IconDensity;
}) {
  const pill = !inset && mark && value !== undefined && value !== "";
  const numeral = value !== undefined && value !== "" ? String(value) : "";
  const showInset = inset && numeral !== "";
  const compact = pill && density === "small";
  const shadowId = `costshadow-${useId().replace(/:/g, "")}`;
  return (
    <svg
      className={className}
      viewBox={pill ? (compact ? "0 0 64 80" : "0 0 64 86") : "0 0 64 64"}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {showInset && (
        <defs>
          <filter id={shadowId} x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="0.7" stdDeviation="0.55" floodColor="#140c08" floodOpacity="0.9" />
          </filter>
        </defs>
      )}
      <image href={paintedSrc(file, density)} width="64" height="64" preserveAspectRatio="xMidYMid meet" />
      {showInset && (
        <Numeral
          value={numeral}
          x={32}
          y={32.5}
          size={numeral.length > 1 ? 18 : 26}
          fill="#f7f1e2"
          halo="#1a1008"
          weight={0.55}
          filter={`url(#${shadowId})`}
        />
      )}
      {pill && (
        <>
          <rect x="8" y={compact ? 60 : 64} width="48" height={compact ? 16 : 18} rx="8" fill="#1a120e" stroke="#c9a36a" strokeWidth="1.1" />
          <Numeral
            value={numeral}
            x={32}
            y={compact ? 68 : 73}
            size={numeral.length > 2 ? 11 : compact ? 12 : 14}
            fill="#f6edd8"
            halo="#2a1608"
            weight={1.2}
          />
        </>
      )}
    </svg>
  );
}

export function EngravedIcon({
  name,
  density,
  value,
  mark = true,
  className,
  label,
}: {
  name: MarkName;
  density?: IconDensity;
  value?: number | string;
  mark?: boolean;
  className?: string;
  label?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const fromCard = useIconDensity();
  const resolvedDensity = density ?? fromCard;
  const file = FILE_BY_MARK[name];
  // Numbered chaos tokens reuse the resource mark with the modifier drawn on a blank coin.
  const numberedChaos = name === "resource" && !mark && value !== undefined && value !== "";
  if (file && !numberedChaos) {
    return <PaintedCoin file={file} value={value} mark={mark} inset={name === "cost_badge"} className={className} label={label} density={resolvedDensity} />;
  }
  const metal = METAL[name] ?? GOLD;
  const hasValue = value !== undefined && value !== "";
  const numeral = hasValue ? String(value) : "";
  const medal = hasValue && mark;
  const compact = medal && resolvedDensity === "small";
  return (
    <svg className={className} viewBox={medal ? (compact ? "0 0 64 76" : "0 0 64 90") : "0 0 64 64"} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <MetalDefs uid={uid} metal={metal} />
      <ellipse cx="32" cy={medal ? 34 : 36} rx="26" ry="25" fill="rgba(0,0,0,0.38)" />
      {medal && <rect x="8" y={compact ? 50 : 58} width="48" height={compact ? 22 : 28} rx="8" fill="rgba(0,0,0,0.32)" />}
      <circle cx="32" cy="32" r="30" fill={`url(#rim-${uid})`} />
      <circle cx="32" cy="32" r="23.4" fill={`url(#face-${uid})`} />
      {medal && (
        <>
          <rect x="8" y={compact ? 44 : 50} width="48" height={compact ? 28 : 34} rx="10" fill={`url(#rim-${uid})`} />
          <rect x="12" y={compact ? 48 : 56} width="40" height={compact ? 20 : 24} rx="8" fill={`url(#face-${uid})`} />
        </>
      )}
      <circle cx="32" cy="32" r="23.4" fill="none" stroke={`url(#well-${uid})`} strokeWidth="2.4" />
      <circle cx="32" cy="32" r="29.2" fill="none" stroke="#FFF8E4" strokeWidth="1.1" opacity="0.55" />
      <path d="M15 24 A18 18 0 0 1 30 11" fill="none" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" opacity="0.9" />
      <ellipse cx="23" cy="16" rx="10" ry="4.6" fill="#fff" opacity="0.72" />
      <ellipse cx="21" cy="14.5" rx="4.2" ry="1.8" fill="#fff" opacity="0.9" />
      {resolvedDensity === "detail" && <circle cx="32" cy="32" r="21.2" fill="none" stroke={metal.rim[0]} strokeOpacity="0.7" strokeWidth="0.7" />}
      {mark && (
        <g clipPath={`url(#wellclip-${uid})`}>
          <Symbol name={name} density={resolvedDensity} tone={metal.ink} uid={uid} hatch={metal.hatch && resolvedDensity === "detail"} />
        </g>
      )}
      {hasValue && (
        <Numeral
          value={numeral}
          x={32}
          y={medal ? (compact ? 58 : 68) : 33}
          size={numeral.length > 2 ? 16 : medal ? (compact ? 20 : 24) : numeral.length > 1 ? 20 : 26}
          fill={metal.ink}
          halo="#FFF6DC"
          weight={1.7}
        />
      )}
      <defs>
        <clipPath id={`wellclip-${uid}`}>
          <circle cx="32" cy="32" r="22.6" />
        </clipPath>
      </defs>
    </svg>
  );
}

function Numeral({
  value,
  x,
  y,
  size,
  fill,
  halo,
  weight,
  filter,
}: {
  value: string;
  x: number;
  y: number;
  size: number;
  fill: string;
  halo: string;
  weight: number;
  filter?: string;
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      dominantBaseline="central"
      fontFamily={NUMERAL}
      fontWeight={700}
      fontSize={size}
      fill={fill}
      stroke={halo}
      strokeWidth={weight}
      paintOrder="stroke"
      strokeLinejoin="round"
      filter={filter}
    >
      {value}
    </text>
  );
}

function MetalDefs({ uid, metal }: { uid: string; metal: Metal }) {
  return (
    <defs>
      <radialGradient id={`face-${uid}`} cx="32%" cy="28%" r="75%">
        <stop offset="0%" stopColor={metal.face[0]} />
        <stop offset="48%" stopColor={metal.face[1]} />
        <stop offset="100%" stopColor={metal.face[2]} />
      </radialGradient>
      <linearGradient id={`rim-${uid}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor={metal.rim[0]} />
        <stop offset="28%" stopColor={metal.rim[1]} />
        <stop offset="62%" stopColor={metal.rim[2]} />
        <stop offset="100%" stopColor={metal.rim[3]} />
      </linearGradient>
      <linearGradient id={`well-${uid}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="rgba(255,255,255,0.15)" />
        <stop offset="55%" stopColor="rgba(80,40,8,0)" />
        <stop offset="100%" stopColor="rgba(40,18,4,0.45)" />
      </linearGradient>
    </defs>
  );
}

function Symbol({
  name,
  density,
  tone,
  uid,
  hatch,
}: {
  name: MarkName;
  density: IconDensity;
  tone: string;
  uid: string;
  hatch: boolean;
}) {
  const body = <Shape name={name} density={density} tone={tone} />;
  if (density !== "detail" || !hatch) return body;
  return (
    <>
      <mask id={`hatch-${uid}`}>
        <rect width="64" height="64" fill="#000" />
        <Shape name={name} density={density} tone="#fff" />
      </mask>
      {body}
      <g mask={`url(#hatch-${uid})`} stroke="rgba(255,255,255,0.16)" strokeWidth="0.55" fill="none">
        <path d="M8 26 H56 M8 40 H56" />
      </g>
    </>
  );
}

function Shape({ name, density, tone }: { name: MarkName; density: IconDensity; tone: string }) {
  const detail = density === "detail";
  if (name === "willpower") {
    return (
      <g>
        <path fill="#241810" d="M14 46l2-16c2-14 12-18 20-14 4-4 8 2 6 8l10 4-10 6c2 6-2 12-8 14l-2 10H22l2-8c-8 0-10-2-10-4z" />
        <path fill="#100C0A" d="M24 34c6 2 10 8 8 14-8-2-12-8-8-14z" />
        <path fill="#E4D2B4" d="M22 22c8-8 18-6 22 2-6-4-14-4-18 2-2 1-3 0-4-4z" />
        <path fill="#E4D2B4" d="M40 22l12 6-10 5z" />
        <ellipse cx="34" cy="26" rx="6.2" ry="4.8" fill="#0A0806" />
        {detail && <ellipse cx="35" cy="26.4" rx="1.8" ry="1.2" fill="#667446" />}
        {detail && <path d="M26 16c2 6 0 10-3 11" fill="none" stroke="#6A2420" strokeWidth="0.9" />}
      </g>
    );
  }
  if (name === "intellect") {
    return (
      <g>
        <path fill="#4A3828" d="M16 10h30c2 0 4 2 4 4v36c0 2-2 4-4 4H16V10z" />
        <path fill="#1C140E" d="M16 10h7v44h-7z" />
        <path fill="#C4A484" d="M26 16h18v8H26z" />
        <path fill="#8C6A48" d="M26 28h18v20H26z" />
        <path fill="#D8C6A4" d="M42 18h8v6h-8zM42 38h8v6h-8z" />
        <path fill="#6A5438" d="M44 20h4v2h-4zM44 40h4v2h-4z" />
        {detail && <path d="M28 34c6 2 10 1 14-2" fill="none" stroke="#5A2018" strokeWidth="1.2" />}
        {detail && <path d="M30 40c3 4 2 6-1 5" fill="none" stroke="#2C4030" strokeWidth="0.9" />}
      </g>
    );
  }
  if (name === "combat") {
    return (
      <g>
        <path fill="#C8B09A" d="M20 38c-2-14 8-22 16-16 2-8 12-10 16-2 6-2 12 6 8 14 4 4 4 14-2 18-6 6-16 8-24 4-10-2-14-8-14-18z" />
        <path fill="#5C382E" d="M22 36h26c0 10-6 16-13 16S22 46 22 36z" />
        <path d="M26 26v10M34 22v14M42 26v10" fill="none" stroke="#3A241C" strokeWidth="1.5" strokeLinecap="round" />
        <path fill="#9A7864" d="M12 40c-6 4-4 14 4 14 4 0 7-4 7-9v-8c0-2-5-1-7 1-2 1-3 1-4 2z" />
        <path d="M30 24l7 14" fill="none" stroke="#6A1814" strokeWidth="1.6" />
        {detail && <path d="M24 40c8 2 16 0 20-4" fill="none" stroke="#8A2420" strokeWidth="1.6" />}
      </g>
    );
  }
  if (name === "agility") {
    return (
      <g>
        <path fill="#3A3026" d="M20 8h16v18h16c8 0 10 6 10 12v8H24v8H12V38c0-5 4-7 8-7V8z" />
        <path fill="#6A5844" d="M22 10h12v16h14c6 0 8 4 8 9v6H22V10z" />
        <path fill="#D4C2A4" d="M24 12h8v8H24z" />
        <path fill="#1A140E" d="M12 42h50v5H24v7H12z" />
        {detail && <path d="M28 16l6 12" fill="none" stroke="#2A1810" strokeWidth="1.3" />}
        {detail && <path d="M40 30c6 2 10 5 12 9" fill="none" stroke="#5A2418" strokeWidth="1.1" />}
      </g>
    );
  }
  if (name === "wild") {
    return <path fill={tone} d="M32 8l4 16 16-8-8 16 16 2-16 4 8 16-16-8-4 16-4-16-16 8 8-16-16-4 16-2-8-16 16 8z" />;
  }
  if (name === "elderSign") {
    return (
      <g fill={tone}>
        <path fillRule="evenodd" d="M32 12a20 20 0 1 0 .1 0z M32 22a10 10 0 1 1-.1 0z" />
        <rect x="28" y="10" width="8" height="44" rx="2" />
      </g>
    );
  }
  if (name === "action") return <path fill={tone} d="M18 12 L52 32 L18 52 Z" />;
  if (name === "reaction") {
    return (
      <g fill={tone}>
        <path d="M46 16v14c0 10-8 16-18 16h-8v-8h8c5 0 10-3 10-8V24H28l12-14 12 14H46z" />
      </g>
    );
  }
  if (name === "fast") {
    return (
      <g fill={tone}>
        <path d="M12 16l16 16-16 16 7 0 16-16L19 16z" />
        <path d="M30 16l16 16-16 16 7 0 16-16L37 16z" />
      </g>
    );
  }
  if (name === "hand") {
    return (
      <g fill={tone}>
        <rect x="22" y="28" width="28" height="26" rx="8" />
        <rect x="20" y="12" width="8" height="24" rx="4" />
        <rect x="30" y="8" width="8" height="26" rx="4" />
        <rect x="40" y="14" width="8" height="22" rx="4" />
        <path d="M14 34c0-6 4-8 8-6v16c-4 2-8-2-8-10z" />
      </g>
    );
  }
  if (name === "arcane") {
    return <path fill={tone} fillRule="evenodd" d="M32 8 L54 32 L32 56 L10 32 Z M32 22 L42 32 L32 42 L22 32 Z" />;
  }
  if (name === "accessory") {
    return (
      <g fill={tone}>
        <path fillRule="evenodd" d="M32 18a16 16 0 1 0 .1 0z M32 26a8 8 0 1 1-.1 0z" />
        <rect x="27" y="8" width="10" height="10" rx="2" />
        {detail && <path d="M32 28v8l5 3" fill="none" stroke={tone} strokeWidth="2.2" strokeLinecap="round" />}
      </g>
    );
  }
  if (name === "body") {
    return <path fill={tone} fillRule="evenodd" d="M16 24 L32 12 L48 24 L54 54 H10 Z M27 24 L32 34 L37 24 Z" />;
  }
  if (name === "ally") {
    return (
      <g fill={tone}>
        <circle cx="24" cy="20" r="8" />
        <path d="M8 50c2-12 8-16 16-16s14 4 16 16z" />
        <circle cx="44" cy="24" r="6" />
        <path d="M32 50c1-8 5-12 10-12 6 0 10 3 12 12z" />
      </g>
    );
  }
  if (name === "tome") {
    return (
      <g fill={tone}>
        <rect x="12" y="14" width="18" height="36" rx="2" />
        <rect x="34" y="14" width="18" height="36" rx="2" />
      </g>
    );
  }
  if (name === "guardian") {
    return (
      <path
        fill={tone}
        fillRule="evenodd"
        d="M14 54 V32 H10 V22 H18 V14 H26 V22 H38 V14 H46 V22 H54 V32 H50 V54 Z M26 38 H38 V54 H26 Z"
      />
    );
  }
  if (name === "seeker") {
    return <path fill={tone} d="M56 6 L30 38 L14 58 L28 50 L34 58 L60 16 Z" />;
  }
  if (name === "rogue") {
    return <path fill={tone} fillRule="evenodd" d="M6 26 H58 V36 C48 48 40 42 32 36 C24 42 16 48 6 36 Z M18 30 a6 6 0 1 0 .1 0 M40 30 a6 6 0 1 0 .1 0" />;
  }
  if (name === "health") {
    return (
      <g>
        <path fill="#6E2430" d="M24 38c-4 10 2 20 12 20 12 0 16-12 12-20-6 6-12 8-16 4-4 4-8 2-8-4z" />
        <path fill="#8A3840" d="M34 40c8-2 16 2 14 12-6 6-14 4-16-4-1-3 0-6 2-8z" />
        <path fill="#A45050" d="M14 30c-4-8 2-16 10-12 0 6-4 10-8 12-1 0-2 0-2 0z" />
        <path fill="#8A4044" d="M40 24c8-6 16 0 12 8-6-2-10-4-12-8z" />
        <path fill="#C46860" d="M28 22c-2-10 8-16 16-10 4 4 2 10-2 12l-6 2c-2-2-6-2-8-4z" />
        <path d="M20 34h24" fill="none" stroke="#3A1014" strokeWidth="1.6" />
        {detail && <path d="M32 28v16" fill="none" stroke="#4A1820" strokeWidth="1.1" />}
      </g>
    );
  }
  if (name === "sanity") {
    return (
      <g>
        <path fill="#D4CEC4" d="M12 32c0-12 7-20 16-18 3 1 4 4 4 7v18c-7 5-15 3-17-2-2-3-3-4-3-5z" />
        <path fill="#C2BBB0" d="M52 32c0-12-7-20-16-18-3 1-4 4-4 7v18c7 5 15 3 17-2 2-3 3-4 3-5z" />
        <path fill="#A8A094" d="M20 44h24c-2 7-8 10-12 10s-10-3-12-10z" />
        <path d="M18 28c5 2 7 0 9-4M18 36c6 2 9 0 11-3M36 26c5 3 7 1 9-3M36 36c5 2 9 1 11-2" fill="none" stroke="#4A453C" strokeWidth="1.35" strokeLinecap="round" />
        {detail && <path d="M24 22c2 5 1 7-2 5" fill="none" stroke="#6A3844" strokeWidth="0.8" />}
      </g>
    );
  }
  if (name === "mystic") {
    return <path fill={tone} fillRule="evenodd" d="M4 32 C16 16 48 16 60 32 C48 48 16 48 4 32 Z M32 24 a8 8 0 1 0 .1 0 Z" />;
  }
  if (name === "survivor") {
    return (
      <g fill={tone}>
        <path d="M16 28h32v26H16z" />
        <path d="M16 28 L32 16 L48 28z" />
        <rect x="22" y="8" width="6" height="12" rx="2" />
        <rect x="36" y="8" width="6" height="12" rx="2" />
      </g>
    );
  }
  if (name === "doom") {
    return (
      <g fill={tone}>
        <path d="M14 14 H50 L36 32 L50 50 H14 L28 32 Z" />
        <rect x="12" y="8" width="40" height="7" rx="1.5" />
        <rect x="12" y="49" width="40" height="7" rx="1.5" />
      </g>
    );
  }
  if (name === "clue") {
    return (
      <g fill={tone}>
        <path fillRule="evenodd" d="M26 12 a14 14 0 1 0 .1 0z M26 19 a7 7 0 1 1-.1 0z" />
        <polygon points="34,36 42,28 56,42 48,50" />
      </g>
    );
  }
  if (name === "resource") {
    return (
      <g fill={tone}>
        <ellipse cx="32" cy="18" rx="16" ry="6" />
        <ellipse cx="32" cy="32" rx="16" ry="6" />
        <ellipse cx="32" cy="46" rx="16" ry="6" />
      </g>
    );
  }
  if (name === "ammo") {
    return (
      <g fill={tone}>
        <rect x="24" y="10" width="16" height="8" rx="2" />
        <path d="M26 18 H38 V36 L32 50 L26 36 Z" />
      </g>
    );
  }
  if (name === "charge") return <path fill={tone} d="M32 8 L39 26 L58 32 L39 38 L32 56 L25 38 L6 32 L25 26 Z" />;
  if (name === "secret") {
    return (
      <g fill={tone}>
        <circle cx="32" cy="22" r="11" />
        <path d="M25 30 H39 L44 54 H20 Z" />
      </g>
    );
  }
  if (name === "supply") {
    return <path fill={tone} fillRule="evenodd" d="M12 16 H52 V52 H12 Z M20 26 H44 V42 H20 Z" />;
  }
  if (name === "skull") {
    return (
      <g>
        <path fill="#E4D6C2" d="M30 5c-16 1-24 14-22 28 1 8 6 13 11 15l1 10h8l-2-8h6l3 10h8l-1-12c7-2 14-8 14-18C58 14 48 4 30 5z" />
        <path fill="#100C0A" d="M15 24c2-6 10-8 14-2 2 4 0 10-4 12-6 2-12-3-10-10z" />
        <path fill="#080604" d="M35 21c5-6 14-4 16 3 2 6-2 12-8 12-6 0-10-6-8-15z" />
        <path fill="#3A2E24" d="M27 34l5 8h-3l-2 5h5l1-5h4l-5-8z" />
        <path fill="#F4E8D6" d="M18 46h5v7h-5zM25 46h4v10h-4zM32 46h3v6h-3zM38 46h6v5h-6z" />
        <path d="M36 7L26 22l8-2-6 14" fill="none" stroke="#3A3028" strokeWidth="1.4" strokeLinejoin="round" />
        {detail && <path d="M18 32c3 5 1 7-2 5" fill="none" stroke="#3E5A34" strokeWidth="1.1" />}
      </g>
    );
  }
  if (name === "cultist") {
    return <path fill={tone} fillRule="evenodd" d="M32 8 L52 32 L46 56 H18 L12 32 Z M24 36 H40 V44 H24 Z" />;
  }
  if (name === "tablet") {
    return detail ? (
      <path fill={tone} fillRule="evenodd" d="M18 8 H46 V56 H18 Z M24 16 H40 V24 H24 Z M24 30 H40 V38 H24 Z M24 44 H36 V50 H24 Z" />
    ) : (
      <rect x="18" y="8" width="28" height="48" rx="4" fill={tone} />
    );
  }
  if (name === "elderThing") {
    return (
      <g fill={tone}>
        <circle cx="32" cy="32" r="8" />
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <ellipse key={deg} cx="32" cy="14" rx="5" ry="9" transform={`rotate(${deg} 32 32)`} />
        ))}
      </g>
    );
  }
  if (name === "autofail") {
    return (
      <g>
        <circle cx="34" cy="40" r="16" fill="#161210" />
        <ellipse cx="28" cy="34" rx="6" ry="3.6" fill="#3A322C" />
        <circle cx="26" cy="44" r="1.5" fill="#6A5848" />
        <circle cx="40" cy="46" r="1.5" fill="#6A5848" />
        <path d="M40 30c7 4 9 10 5 14" fill="none" stroke="#6A2018" strokeWidth="2" />
        <rect x="31" y="24" width="6" height="8" rx="1" fill="#2A2420" />
        <path d="M34 24c3-7 10-8 12-3" fill="none" stroke="#C4A878" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="46" cy="18" r="2.8" fill="#A84820" />
        <circle cx="46" cy="18" r="1.1" fill="#F0D8B0" />
      </g>
    );
  }
  if (name === "damage") {
    return <path fill={tone} d="M32 10 C32 10 48 28 48 40 A16 16 0 1 1 16 40 C16 28 32 10 32 10 Z" />;
  }
  return null;
}

export function ChaosCoin({
  kind,
  value,
  large = false,
  density,
  label,
}: {
  kind: "number" | "skull" | "cultist" | "tablet" | "elderThing" | "elderSign" | "autofail";
  value: number;
  large?: boolean;
  /** Defaults to the 256px face when the coin is drawn large, otherwise 64px. */
  density?: IconDensity;
  label: string;
}) {
  const resolved = density ?? (large ? "detail" : "small");
  if (kind === "number") {
    const text = value > 0 ? `+${value}` : `${value}`;
    return <EngravedIcon className={`chaos-token ${large ? "large" : ""}`} name="resource" value={text} mark={false} label={label} density={resolved} />;
  }
  return <EngravedIcon className={`chaos-token ${large ? "large" : ""}`} name={kind} label={label} density={resolved} />;
}

/** The rejected wireframe sketch, kept only for the before/after sheet. */
export function LegacySketch({ name }: { name: IconId }) {
  const theme = ICON_THEMES.engraving;
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {theme.icons[name].map((d, index) => (
        <path key={index} d={d} fill="none" stroke="#8a6232" strokeWidth="0.9" strokeLinejoin="round" strokeLinecap="round" />
      ))}
    </svg>
  );
}
