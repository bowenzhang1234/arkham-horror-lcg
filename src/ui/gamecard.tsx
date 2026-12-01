import { Card, type CardSize, type CardToken, type IconThemeName } from "../cards-ui/index.ts";
import type { LangMode } from "../engine/model.ts";
import { mustCard } from "../engine/registry.ts";
import { toCardView } from "./cardView.ts";

export function GameCard({
  defId,
  lang,
  size = "pile",
  face = "front",
  exhausted = false,
  selected = false,
  unplayable = false,
  preview = false,
  theme = "engraving",
  damage,
  horror,
  doom,
  clues,
  resources,
  usesLeft,
  usesMax,
}: {
  defId: string;
  lang: LangMode;
  size?: CardSize;
  face?: "front" | "back";
  exhausted?: boolean;
  selected?: boolean;
  unplayable?: boolean;
  preview?: boolean;
  theme?: IconThemeName;
  damage?: number;
  horror?: number;
  doom?: number;
  clues?: number;
  resources?: number;
  usesLeft?: number;
  usesMax?: number;
}) {
  const view = toCardView(mustCard(defId), lang, { face, damage, horror, usesLeft, usesMax });
  const tokens: CardToken[] = [
    { kind: "damage", count: damage ?? 0 },
    { kind: "horror", count: horror ?? 0 },
    { kind: "doom", count: doom ?? 0 },
    { kind: "clue", count: clues ?? 0 },
    { kind: "resource", count: resources ?? 0 },
  ];
  return (
    <Card
      card={view}
      lang={lang}
      size={size}
      preview={preview}
      theme={theme}
      state={{ exhausted, selected, unplayable, tokens }}
    />
  );
}
