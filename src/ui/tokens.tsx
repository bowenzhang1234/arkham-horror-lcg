import { EngravedIcon, type IconDensity, type MarkName } from "../cards-ui/icons/engraved.tsx";
import type { LangMode } from "../engine/model.ts";

export type GameTokenKind = "resource" | "clue" | "doom" | "damage" | "horror";

const NAMES: Record<GameTokenKind, [string, string]> = {
  resource: ["Resource", "资源"],
  clue: ["Clue", "线索"],
  doom: ["Doom", "毁灭"],
  damage: ["Damage", "伤害"],
  horror: ["Horror", "恐惧"],
};

const MARK: Record<GameTokenKind, MarkName> = {
  resource: "resource",
  clue: "clue",
  doom: "doom",
  damage: "damage",
  horror: "horror",
};

export function GameToken({ kind, count, lang, flash = false, density = "detail" }: { kind: GameTokenKind; count: number; lang: LangMode; flash?: boolean; density?: IconDensity }) {
  const name = lang === "en" ? NAMES[kind][0] : NAMES[kind][1];
  return (
    <span className={`game-token ${kind} ${flash ? "flash" : ""}`} aria-label={`${name} ${count}`}>
      <EngravedIcon name={MARK[kind]} density={density} />
      <strong>{count}</strong>
      <span className="token-name">{name}</span>
    </span>
  );
}
