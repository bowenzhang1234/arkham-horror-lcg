import { useId } from "react";
import { ICON_THEMES, type IconId } from "./themes.ts";

export type IconDensity = "detail" | "small";

/**
 * Original minted-brass marks. Silhouettes are simple on purpose so they
 * still read at 20px. They are not traced from the published card game.
 */

export type MarkName = IconId | "damage";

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
  willpower: {
    face: ["#FFF6DC", "#FFD056", "#F0A018"],
    rim: ["#FFF8E6", "#FFC44A", "#E09010", "#8A4C08"],
    ink: "#6A2C00",
    hatch: true,
  },
  intellect: {
    face: ["#F4FEFF", "#8EEDF8", "#2AB8CE"],
    rim: ["#F7FEFF", "#7AE8F6", "#149AB4", "#0A5568"],
    ink: "#073038",
    hatch: true,
  },
  combat: {
    face: ["#FFF4F1", "#FFB0A4", "#F25C4C"],
    rim: ["#FFF7F5", "#FF8A7C", "#E02828", "#8C1218"],
    ink: "#6A1014",
    hatch: true,
  },
  agility: {
    face: ["#F3FFF7", "#96F0B4", "#2EBE62"],
    rim: ["#F7FFF9", "#74E898", "#1A9844", "#0C5828"],
    ink: "#0C3A1C",
    hatch: true,
  },
  wild: GOLD,
  elderSign: GOLD,
  health: GOLD,
  sanity: {
    face: ["#F4F8FF", "#B7D0FF", "#5B8EF2"],
    rim: ["#F7FBFF", "#9EBEFF", "#2E66D8", "#16367A"],
    ink: "#102A58",
    hatch: true,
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
    ink: "#2A211C",
    hatch: true,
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
    face: ["#FFB4B0", "#FF5A52", "#E0242C"],
    rim: ["#FFF6D8", "#FFE08A", "#E0A030", "#7A4010"],
    ink: "#FFE566",
    hatch: false,
  },
  damage: {
    face: ["#FFF4F2", "#FF9A90", "#F0443C"],
    rim: ["#FFF7F5", "#FF7A72", "#D02028", "#7A1018"],
    ink: "#6A1014",
    hatch: true,
  },
};

const NUMERAL = "Cinzel, 'Cormorant Garamond', Georgia, serif";

export function EngravedIcon({
  name,
  density = "detail",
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
  if (name === "health") return <Shield uid={uid} density={density} value={value} className={className} label={label} />;
  if (name === "sanity") return <Crescent uid={uid} value={value} className={className} label={label} />;
  const metal = METAL[name] ?? GOLD;
  const hasValue = value !== undefined && value !== "";
  const numeral = hasValue ? String(value) : "";
  const medal = hasValue && mark;
  const compact = medal && density === "small";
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
      {density === "detail" && <circle cx="32" cy="32" r="21.2" fill="none" stroke={metal.rim[0]} strokeOpacity="0.7" strokeWidth="0.7" />}
      {mark && (
        <g clipPath={`url(#wellclip-${uid})`}>
          <Symbol name={name} density={density} tone={metal.ink} uid={uid} hatch={metal.hatch && density === "detail"} />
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

function Shield({
  uid,
  density,
  value,
  className,
  label,
}: {
  uid: string;
  density: IconDensity;
  value?: number | string;
  className?: string;
  label?: string;
}) {
  const plate = "M32 4 L58 16 V36 C58 52 46 60 32 66 C18 60 6 52 6 36 V16 Z";
  const numeral = value === undefined || value === "" ? "" : String(value);
  return (
    <svg className={className} viewBox="0 0 64 70" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <defs>
        <linearGradient id={`srim-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFF4F2" />
          <stop offset="32%" stopColor="#FF8A80" />
          <stop offset="68%" stopColor="#E53935" />
          <stop offset="100%" stopColor="#8E1518" />
        </linearGradient>
        <linearGradient id={`sface-${uid}`} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#FF9A92" />
          <stop offset="42%" stopColor="#F44336" />
          <stop offset="100%" stopColor="#C62828" />
        </linearGradient>
      </defs>
      <path d={plate} transform="translate(0 2.2)" fill="rgba(0,0,0,0.38)" />
      <path d={plate} fill={`url(#srim-${uid})`} />
      <path d={plate} transform="translate(32 36) scale(0.84) translate(-32 -36)" fill={`url(#sface-${uid})`} />
      <path d="M16 20 C22 14 28 16 32 12" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
      <ellipse cx="24" cy="18" rx="8" ry="3.4" fill="#fff" opacity="0.45" />
      {density === "detail" && !numeral && (
        <path d="M32 24c4 0 6 3 6 6 0 5-6 9-6 9s-6-4-6-9c0-3 2-6 6-6z" fill="#FFF6F4" />
      )}
      {numeral ? (
        <Numeral value={numeral} x={32} y={40} size={26} fill="#FFF8F6" halo="#7A1218" weight={2.4} />
      ) : (
        <path d="M32 26c5 0 8 3.4 8 7.2 0 6-8 11-8 11s-8-5-8-11c0-3.8 3-7.2 8-7.2z" fill="#FFF6F4" />
      )}
    </svg>
  );
}

function Crescent({
  uid,
  value,
  className,
  label,
}: {
  uid: string;
  value?: number | string;
  className?: string;
  label?: string;
}) {
  const numeral = value === undefined || value === "" ? "" : String(value);
  const outer = "M36 2a30 30 0 1 0 .1 0z M50 12a20 20 0 1 1-.1 0z";
  const inner = "M36 8a24 24 0 1 0 .1 0z M48 16a16 16 0 1 1-.1 0z";
  return (
    <svg className={className} viewBox="0 0 68 64" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <defs>
        <linearGradient id={`crim-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F7FBFF" />
          <stop offset="36%" stopColor="#9EBEFF" />
          <stop offset="100%" stopColor="#1A48A8" />
        </linearGradient>
        <linearGradient id={`cface-${uid}`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#E4EFFF" />
          <stop offset="48%" stopColor="#6B9AF4" />
          <stop offset="100%" stopColor="#2C64D4" />
        </linearGradient>
      </defs>
      <g fillRule="evenodd">
        <path d={outer} transform="translate(1.4 2)" fill="rgba(0,0,0,0.35)" />
        <path d={outer} fill={`url(#crim-${uid})`} />
        <path d={inner} fill={`url(#cface-${uid})`} />
      </g>
      <path d="M18 18a12 12 0 0 1 2 14" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
      <ellipse cx="16" cy="20" rx="5" ry="2.4" fill="#fff" opacity="0.7" />
      {numeral && <Numeral value={numeral} x={22} y={36} size={20} fill="#F7FBFF" halo="#14367A" weight={2.2} />}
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
}: {
  value: string;
  x: number;
  y: number;
  size: number;
  fill: string;
  halo: string;
  weight: number;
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
    return detail ? (
      <path fill={tone} fillRule="evenodd" d="M32 12c2.4 8 11 10 11 20 0 9-5 16-11 18-6-2-11-9-11-18 0-10 8.6-12 11-20z M32 28c1 2.4 3.2 3.2 3.2 6.2 0 2.4-1.4 4.6-3.2 5.4-1.8-.8-3.2-3-3.2-5.4 0-3 2.2-3.8 3.2-6.2z" />
    ) : (
      <path fill={tone} d="M32 12c2.4 8 11 10 11 20 0 9-5 16-11 18-6-2-11-9-11-18 0-10 8.6-12 11-20z" />
    );
  }
  if (name === "intellect") {
    return (
      <g fill={tone}>
        <path fillRule="evenodd" d="M32 14a12 12 0 1 0 .1 0z M29 22h2.4v7H29z M34.4 20h2.4v8h-2.4z" />
        <path d="M30 3h4l-.7 6h-2.6z M10 18l7 2-3.2 5z M54 18l-7 2 3.2 5z M16 8l5.5 4.5-4.5 2.5z M48 8l-5.5 4.5 4.5 2.5z" />
        <rect x="27" y="36" width="10" height="3.5" rx="1" />
        <rect x="25" y="40.5" width="14" height="5" rx="1.4" />
      </g>
    );
  }
  if (name === "combat") {
    return (
      <path fill={tone} d="M32 4l8 14h-5v8h14v8H35v16h-6V34H15v-8h14v-8h-5z M26 50h12v6H26z" />
    );
  }
  if (name === "agility") {
    return <path fill={tone} fillRule="evenodd" d="M8 46 L48 8 L60 24 L22 56 Z M26 30l14-8-2 16z M14 42l16-8-4 16z" />;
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
      <path
        fill={tone}
        fillRule="evenodd"
        d="M32 8 C16 8 10 20 10 32 V46 H22 V56 H42 V46 H54 V32 C54 20 48 8 32 8 Z M16 26 H28 V40 H16 Z M36 26 H48 V40 H36 Z M28 42 H36 L32 50 Z"
      />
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
    return <path fill={tone} d="M14 12 H28 L32 20 L36 12 H50 L40 32 L50 52 H36 L32 44 L28 52 H14 L24 32 Z" />;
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
  label,
}: {
  kind: "number" | "skull" | "cultist" | "tablet" | "elderThing" | "elderSign" | "autofail";
  value: number;
  large?: boolean;
  label: string;
}) {
  if (kind === "number") {
    const text = value > 0 ? `+${value}` : `${value}`;
    return <EngravedIcon className={`chaos-token ${large ? "large" : ""}`} name="resource" value={text} mark={false} label={label} />;
  }
  return <EngravedIcon className={`chaos-token ${large ? "large" : ""}`} name={kind} label={label} />;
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
