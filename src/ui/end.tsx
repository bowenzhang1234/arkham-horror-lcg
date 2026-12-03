import type { GameState, LangMode } from "../engine/model.ts";
import { Picture } from "./picture.tsx";

export function EndScreen({
  game,
  lang,
  onTitle,
  onRestart,
}: {
  game: GameState;
  lang: LangMode;
  onTitle: () => void;
  onRestart: () => void;
}) {
  const zh = lang === "zh";
  const player = game.investigators[game.leadId];
  const result = game.resolution;
  const killed = player?.defeated === "damage" || !!player?.killed || (!!result?.killed && !player?.resigned);
  const insane = player?.defeated === "horror";
  const headline = insane
    ? (zh ? "你已陷入疯狂" : "You have been driven insane")
    : killed
      ? (zh ? "你已阵亡" : "You have been killed")
      : result?.id === "no-resolution"
        ? (zh ? "你已被击败" : "You have been defeated")
        : (zh ? "游戏结束" : "Game over");
  const cause = insane
    ? (zh ? "恐惧达到了理智上限。" : "Horror reached your sanity.")
    : player?.defeated === "damage"
      ? (zh ? "伤害达到了生命上限。" : "Damage reached your health.")
      : result?.killed
        ? (zh ? "本场结局判定你未能活着离开。" : "The resolution says you did not leave alive.")
        : (zh ? "这场冒险已经结束。" : "The scenario has ended.");
  const physical = (player?.defeated === "damage" ? 1 : 0) + (result?.physicalTrauma ?? 0);
  const mental = (player?.defeated === "horror" ? 1 : 0) + (result?.mentalTrauma ?? 0);
  const resolution = resolutionLabel(result?.id ?? "no-resolution", zh);
  const place = player?.locationId || "01111";

  return (
    <div className="end-screen">
      <Picture className="end-art" src={`${import.meta.env.BASE_URL}scenes/${place}.jpg`} alt="" priority="high" />
      <div className="end-veil" />
      <div className="end-card">
        <div className="kicker">{zh ? game.scenarioName.zh : game.scenarioName.en}</div>
        <h2>{headline}</h2>
        <p>{cause}</p>
        {result && <p>{zh ? result.body.zh : result.body.en}</p>}
        <dl>
          <div><dt>{zh ? "结局" : "Resolution"}</dt><dd>{resolution}</dd></div>
          <div><dt>{zh ? "肉体创伤" : "Physical trauma"}</dt><dd>{physical}</dd></div>
          <div><dt>{zh ? "精神创伤" : "Mental trauma"}</dt><dd>{mental}</dd></div>
          <div><dt>{zh ? "经验" : "Experience"}</dt><dd>{result?.xp ?? 0}</dd></div>
        </dl>
        <div className="actions">
          <button className="primary" onClick={onTitle}>{zh ? "返回标题画面" : "Return to title screen"}</button>
          <button onClick={onRestart}>{zh ? "重开本场" : "Restart scenario"}</button>
        </div>
      </div>
    </div>
  );
}

function resolutionLabel(id: string, zh: boolean): string {
  if (id === "R1") return zh ? "结局 1" : "Resolution 1";
  if (id === "R2") return zh ? "结局 2" : "Resolution 2";
  if (id === "R3") return zh ? "结局 3" : "Resolution 3";
  return zh ? "未达成结局" : "No resolution";
}
