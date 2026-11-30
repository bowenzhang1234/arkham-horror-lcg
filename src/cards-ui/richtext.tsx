import { useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";
import { ActionGlyph } from "./glyphs.tsx";
import type { CardLang } from "./types.ts";

const MARKS: Record<CardLang, [string, "action" | "reaction" | "fast" | "revelation" | "forced"][]> = {
  zh: [
    ["反应", "reaction"],
    ["快速", "fast"],
    ["显现", "revelation"],
    ["强制", "forced"],
    ["行动", "action"],
  ],
  en: [
    ["Reaction", "reaction"],
    ["Fast", "fast"],
    ["Revelation", "revelation"],
    ["Forced", "forced"],
    ["Action", "action"],
  ],
};

export function RichText({ text, lang }: { text: string; lang: CardLang }) {
  return <span className="ark-rich">{paint(text, lang)}</span>;
}

export function FitText({ text, lang }: { text: string; lang: CardLang }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const stack = el?.parentElement;
    if (!el || !stack || el.clientHeight < 8) return;
    let size = 15;
    const apply = (next: number) => {
      stack.style.fontSize = `${next}px`;
      stack.style.fontWeight = "400";
    };
    apply(size);
    let guard = 0;
    while (el.scrollHeight > el.clientHeight && size > 8 && guard < 28) {
      size -= 0.5;
      apply(size);
      guard += 1;
    }
  }, [text, lang]);
  return (
    <div ref={ref} className="ark-fit">
      <RichText text={text} lang={lang} />
    </div>
  );
}

function paint(text: string, lang: CardLang): ReactNode[] {
  const flavorMatch = text.match(/^(.*?)(\s*[“"][^”"]+[”"])\s*$/);
  const rules = flavorMatch ? flavorMatch[1] ?? "" : text;
  const flavor = flavorMatch ? flavorMatch[2] : "";
  const nodes = markKeywords(rules, lang);
  if (flavor) nodes.push(<em key="flavor" className="ark-flavor">{flavor.trim()}</em>);
  return nodes;
}

function markKeywords(text: string, lang: CardLang): ReactNode[] {
  const keys = MARKS[lang];
  const pattern = new RegExp(keys.map(([word]) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g");
  const nodes: ReactNode[] = [];
  let last = 0;
  let index = 0;
  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0;
    if (start > last) nodes.push(text.slice(last, start));
    const kind = keys.find(([word]) => word === match[0])?.[1] ?? "action";
    nodes.push(
      <strong key={`${start}-${index}`} className="ark-key">
        <ActionGlyph kind={kind} />
        {match[0]}
      </strong>,
    );
    last = start + match[0].length;
    index += 1;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}
