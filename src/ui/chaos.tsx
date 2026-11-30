import { useEffect, useId, useState } from "react";
import { referenceBag, tokenLabel, type BagFace } from "../engine/chaos.ts";
import type { ChaosToken, Difficulty, GameState, LangMode } from "../engine/model.ts";
import { explainTest } from "../engine/query.ts";

export function ChaosTokenFace({ token, lang, large = false }: { token: Pick<ChaosToken, "kind" | "value">; lang: LangMode; large?: boolean }) {
  const uid = useId().replace(/:/g, "");
  const label = tokenLabel({ id: "face", kind: token.kind, value: token.value }, lang);
  return (
    <svg className={`chaos-token kind-${token.kind} ${large ? "large" : ""}`} viewBox="0 0 100 100" role="img" aria-label={label}>
      <defs>
        <radialGradient id={`rim-${uid}`} cx="32%" cy="28%" r="75%">
          <stop offset="0%" stopColor="#fff8e8" />
          <stop offset="42%" stopColor={rim(token.kind)} />
          <stop offset="100%" stopColor="#24180f" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="52" r="46" fill="rgba(0,0,0,0.35)" />
      <circle cx="50" cy="50" r="46" fill="#1c140e" />
      <circle cx="50" cy="50" r="43" fill={`url(#rim-${uid})`} />
      <circle cx="50" cy="50" r="34" fill={ink(token.kind)} />
      <ellipse cx="38" cy="30" rx="16" ry="8" fill="rgba(255,255,255,0.22)" />
      <Glyph token={token} />
    </svg>
  );
}

function Glyph({ token }: { token: Pick<ChaosToken, "kind" | "value"> }) {
  if (token.kind === "number") {
    const text = token.value > 0 ? `+${token.value}` : `${token.value}`;
    return <text x="50" y="58" textAnchor="middle" fontSize={text.length > 2 ? 24 : 32} fontFamily="Georgia, serif" fontWeight="700" fill="#2a1c10">{text}</text>;
  }
  if (token.kind === "skull") {
    return (
      <g fill="#22180f">
        <ellipse cx="50" cy="44" rx="15" ry="17" />
        <circle cx="44" cy="42" r="3.5" fill="#f6f0e4" />
        <circle cx="56" cy="42" r="3.5" fill="#f6f0e4" />
        <path d="M43 53 h3.5 v6 h-3.5z M48.2 53 h3.5 v8 h-3.5z M53.5 53 h3.5 v6 h-3.5z" fill="#f6f0e4" />
      </g>
    );
  }
  if (token.kind === "cultist") return <path d="M50 22c10 6 16 16 16 26 0 8-4 12-8 14 6 3 8 8 8 14v6H34v-6c0-6 2-11 8-14-4-2-8-6-8-14 0-10 6-20 16-26z" fill="#f4e9ff" />;
  if (token.kind === "tablet") {
    return (
      <g fill="#2a261f">
        <rect x="37" y="24" width="26" height="50" rx="3" />
        <path d="M43 34h14M43 42h14M43 50h10M43 58h12" stroke="#efe6d4" strokeWidth="2" />
      </g>
    );
  }
  if (token.kind === "elderThing") return <path d="M50 26l4 12 12 2-10 8 4 12-10-7-10 7 4-12-10-8 12-2z" fill="#e7fff6" />;
  if (token.kind === "autofail") {
    return (
      <g fill="none" stroke="#e23d3d" strokeWidth="3" strokeLinecap="round">
        <path d="M50 28c8 8 6 14 2 18M36 36c10 4 8 12 2 16M64 36c-10 4-8 12-2 16M34 56c12-8 20-8 32 0" />
        <circle cx="50" cy="48" r="3.5" fill="#e23d3d" stroke="none" />
      </g>
    );
  }
  return (
    <g>
      <path d="M50 22l7 16h16l-13 10 5 16-15-10-15 10 5-16-13-10h16z" fill="#6b4b12" stroke="#fff3c4" strokeWidth="1.2" />
      <circle cx="50" cy="50" r="3.5" fill="#1a1208" />
    </g>
  );
}

function ink(kind: ChaosToken["kind"]): string {
  if (kind === "skull") return "#f3ead8";
  if (kind === "cultist") return "#3c215c";
  if (kind === "tablet") return "#8e877e";
  if (kind === "elderThing") return "#1c6658";
  if (kind === "autofail") return "#12080c";
  if (kind === "elderSign") return "#e0b34a";
  return "#f4e2b4";
}

function rim(kind: ChaosToken["kind"]): string {
  if (kind === "cultist") return "#b99adf";
  if (kind === "elderThing") return "#8ed9cb";
  if (kind === "autofail") return "#7a3038";
  if (kind === "elderSign") return "#f3d78a";
  if (kind === "tablet") return "#d5cdc2";
  return "#e0c07a";
}

export function ChaosDraw({ token, lang }: { token: ChaosToken; lang: LangMode }) {
  const [phase, setPhase] = useState("shake");
  useEffect(() => {
    setPhase("shake");
    const a = window.setTimeout(() => setPhase("reach"), 600);
    const b = window.setTimeout(() => setPhase("fly"), 1150);
    const c = window.setTimeout(() => setPhase("shown"), 1900);
    return () => { window.clearTimeout(a); window.clearTimeout(b); window.clearTimeout(c); };
  }, [token.id]);
  return (
    <div className={`draw-stage phase-${phase}`}>
      <svg className="draw-hand" viewBox="0 0 140 80" aria-hidden="true">
        <path d="M18 8c18 18 16 40 14 58 22-6 36-4 50 2 6 8 14 6 16-2-2-20 10-36 6-48-16 4-24-6-32-2-8 8-16 2-22-6-8 8-18-4-32-2z" fill="#ecd7b8" stroke="#6d5340" />
      </svg>
      <svg className="chaos-bag shaking" viewBox="0 0 220 170" aria-hidden="true">
        <ellipse cx="110" cy="158" rx="68" ry="8" fill="rgba(0,0,0,.4)" />
        <path d="M50 74c-6 48 16 74 22 78 36 18 78 8 92-6 10-28 18-70 8-84-22 14-48 16-70 8-18-6-36-4-52 4z" fill="#4a2a1c" stroke="#d7b56a" strokeWidth="2" />
        <path d="M64 86c28 16 70 12 96-4" fill="none" stroke="#24140e" strokeWidth="8" />
        <circle cx="112" cy="112" r="9" fill="none" stroke="#e0c27a" />
      </svg>
      <div className="flying-token"><div className="token-spin"><ChaosTokenFace token={token} lang={lang} large /></div></div>
    </div>
  );
}

export function SkillMath({ game, lang }: { game: GameState; lang: LangMode }) {
  const math = explainTest(game);
  if (!math) return null;
  const zh = lang === "zh";
  const sign = (n: number) => (n > 0 ? `+${n}` : `${n}`);
  const verdict = math.autoFail
    ? (zh ? "自动失败" : "Automatic failure")
    : math.autoSuccess
      ? (zh ? "自动成功" : "Automatic success")
      : math.success
        ? (zh ? `成功，超出 ${Math.max(0, math.total - math.difficulty)}` : `Success by ${Math.max(0, math.total - math.difficulty)}`)
        : (zh ? `失败，差 ${Math.max(0, math.difficulty - math.total)}` : `Fail by ${Math.max(0, math.difficulty - math.total)}`);
  return (
    <div className={`skill-math ${math.success ? "good" : "bad"}`}>
      <div><span>{zh ? "基础技能" : "Base skill"}</span><strong>{math.printed}</strong></div>
      <div><span>{zh ? "投入图标" : "Committed icons"}</span><strong>{sign(math.committed)}</strong></div>
      <div><span>{zh ? "混乱标记" : "Chaos token"}</span><strong>{sign(math.modifier)}</strong></div>
      <div className="total"><span>{zh ? "合计" : "Total"} {math.total}</span><span>{zh ? "难度" : "Difficulty"} {math.difficulty}</span></div>
      <p className="verdict">{verdict}</p>
    </div>
  );
}

export function BagContents({ difficulty, live, lang, onClose }: {
  difficulty: Difficulty;
  live?: ChaosToken[];
  lang: LangMode;
  onClose: () => void;
}) {
  const zh = lang === "zh";
  const faces = live ? group(live) : referenceBag(difficulty);
  const name: Record<Difficulty, [string, string]> = {
    easy: ["Easy", "简单"], standard: ["Standard", "标准"], hard: ["Hard", "困难"], expert: ["Expert", "专家"],
  };
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal bag-modal" onClick={(event) => event.stopPropagation()}>
        <h2>{zh ? `${name[difficulty][1]}混乱袋` : `${name[difficulty][0]} chaos bag`}</h2>
        <p className="hint">{live ? (zh ? "袋中还剩下这些标记。" : "Tokens still in the bag.") : (zh ? "修订版核心《狂热之夜》的构成。" : "Revised Core Night of the Zealot composition.")}</p>
        <div className="bag-grid">
          {faces.map((face) => (
            <div className="bag-count" key={`${face.kind}-${face.value}`}>
              <ChaosTokenFace token={{ kind: face.kind, value: face.value }} lang={lang} />
              <span>×{face.count}</span>
            </div>
          ))}
        </div>
        <button className="primary" onClick={onClose}>{zh ? "关上" : "Close"}</button>
      </div>
    </div>
  );
}

function group(tokens: ChaosToken[]): BagFace[] {
  const map = new Map<string, BagFace>();
  for (const token of tokens) {
    const key = `${token.kind}:${token.value}`;
    const face = map.get(key) ?? { kind: token.kind, value: token.value, count: 0 };
    face.count += 1;
    map.set(key, face);
  }
  return [...map.values()].sort((a, b) => b.value - a.value);
}
