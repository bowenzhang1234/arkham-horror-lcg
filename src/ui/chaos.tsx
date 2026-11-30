import { useEffect, useState } from "react";
import { ChaosCoin, type IconDensity } from "../cards-ui/icons/engraved.tsx";
import { referenceBag, tokenLabel, type BagFace } from "../engine/chaos.ts";
import type { ChaosToken, Difficulty, GameState, LangMode } from "../engine/model.ts";
import { explainTest } from "../engine/query.ts";

export function ChaosTokenFace({ token, lang, large = false, density }: { token: Pick<ChaosToken, "kind" | "value">; lang: LangMode; large?: boolean; density?: IconDensity }) {
  const label = tokenLabel({ id: "face", kind: token.kind, value: token.value }, lang);
  return <ChaosCoin kind={token.kind} value={token.value} large={large} density={density} label={label} />;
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
              <ChaosTokenFace token={{ kind: face.kind, value: face.value }} lang={lang} density="detail" />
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
