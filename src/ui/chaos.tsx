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
  if (token.kind === "elderThing") {
    return (
      <g fill="#e9fff4">
        <circle cx="50" cy="50" r="5" />
        <path d="M50 30c4 8 2 14 0 18-2-4-4-10 0-18zM66 40c-6 6-12 6-16 4 6 2 12 0 16-4zM68 60c-8 0-12-4-12-8 4 6 8 8 12 8zM34 60c8 0 12-4 12-8-4 6-8 8-12 8zM34 40c6 6 12 6 16 4-6 2-12 0-16-4z" />
      </g>
    );
  }
  if (token.kind === "autofail") {
    return (
      <g fill="none" stroke="#d3262c" strokeWidth="3.2" strokeLinecap="round">
        <path d="M50 30c6 6 4 12 0 16" />
        <path d="M38 36c8 2 10 8 6 14" />
        <path d="M62 36c-8 2-10 8-6 14" />
        <path d="M36 54c8-6 20-6 28 0" />
        <path d="M50 58c-6-4-4-10 0-14" />
        <circle cx="50" cy="48" r="3" fill="#d3262c" stroke="none" />
      </g>
    );
  }
  return (
    <g fill="#3a2a10" stroke="#3a2a10" strokeWidth="1">
      <path d="M50 28l5 12h12l-10 7 4 12-11-7-11 7 4-12-10-7h12z" />
      <circle cx="50" cy="49" r="3.2" fill="#f6e7b0" />
    </g>
  );
}

function ink(kind: ChaosToken["kind"]): string {
  if (kind === "skull") return "#f4efe4";
  if (kind === "cultist") return "#2c1d55";
  if (kind === "tablet") return "#b7b1a8";
  if (kind === "elderThing") return "#1e6a45";
  if (kind === "autofail") return "#14080c";
  if (kind === "elderSign") return "#e6c35a";
  return "#f3ead2";
}

function rim(kind: ChaosToken["kind"]): string {
  if (kind === "cultist") return "#6d5a9a";
  if (kind === "elderThing") return "#8fd0b0";
  if (kind === "autofail") return "#6a242c";
  if (kind === "elderSign") return "#f6e2a0";
  if (kind === "tablet") return "#ded8ce";
  if (kind === "skull") return "#f7f1e6";
  return "#f6edd8";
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
      <svg className="chaos-bag shaking" viewBox="0 0 220 170" aria-hidden="true">
        <ellipse cx="110" cy="158" rx="62" ry="7" fill="rgba(0,0,0,.4)" />
        <path d="M58 78c-4 46 14 70 20 74 32 16 72 6 86-4 8-26 14-64 4-78-20 12-42 14-62 6-16-6-34-4-48 2z" fill="#241812" />
        <path d="M70 88c24 14 62 10 86-2" fill="none" stroke="#120c0a" strokeWidth="7" />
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
