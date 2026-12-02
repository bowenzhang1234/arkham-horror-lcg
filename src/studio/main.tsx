import { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Card, type CardLang, type CardSize, type CardState } from "../cards-ui/index.ts";
import { publicPath } from "../basePath.ts";
import { studioCards } from "./catalog.ts";
import { IconCompare } from "./icons.tsx";
import "./studio.css";

const SIZES: CardSize[] = ["hand", "pile", "zoom", "map-mini"];

function readParams() {
  const params = new URLSearchParams(window.location.search);
  const lang: CardLang = params.get("lang") === "en" ? "en" : "zh";
  const size = SIZES.includes(params.get("size") as CardSize) ? params.get("size") as CardSize : "pile";
  return { lang, size, card: params.get("card"), view: params.get("view") };
}

function Studio() {
  const initial = readParams();
  if (initial.view === "icons") return <IconCompare />;
  const [lang, setLang] = useState<CardLang>(initial.lang);
  const [size, setSize] = useState<CardSize>(initial.size);
  const [type, setType] = useState("all");
  const [faction, setFaction] = useState("all");
  const [orientation, setOrientation] = useState("all");
  const [hover, setHover] = useState(false);
  const [selected, setSelected] = useState(false);
  const [exhausted, setExhausted] = useState(false);
  const [unplayable, setUnplayable] = useState(false);
  const [tokens, setTokens] = useState(false);
  const [zoomId, setZoomId] = useState<string | null>(initial.card);

  const cards = useMemo(() => studioCards(lang), [lang]);
  const types = ["all", ...new Set(cards.map((card) => card.type))];
  const factions = ["all", ...new Set(cards.map((card) => card.faction))];
  const shown = cards.filter((card) => (
    (type === "all" || card.type === type)
    && (faction === "all" || card.faction === faction)
    && (orientation === "all" || card.orientation === orientation)
  ));
  const state: CardState = {
    hover,
    selected,
    exhausted,
    unplayable,
    tokens: tokens ? [
      { kind: "damage", count: 1 },
      { kind: "horror", count: 1 },
      { kind: "doom", count: 1 },
      { kind: "clue", count: 2 },
      { kind: "resource", count: 3 },
    ] : [],
  };
  const zoom = cards.find((card) => card.id === zoomId) ?? null;

  useEffect(() => {
    const params = new URLSearchParams();
    if (zoomId) params.set("card", zoomId);
    params.set("lang", lang);
    params.set("size", size);
    window.history.replaceState(null, "", `?${params.toString()}`);
  }, [zoomId, lang, size]);

  return (
    <div className="studio">
      <header>
        <div>
          <p className="kicker">Card Studio</p>
          <h1>{lang === "zh" ? "卡牌工作室" : "Card studio"}</h1>
        </div>
        <span className="studio-links">
          <a href={publicPath("/studio.html?view=icons")}>图标方案</a>
          <a href={publicPath("/")}>{lang === "zh" ? "返回牌桌" : "Back to the table"}</a>
        </span>
      </header>
      <div className="studio-bar">
        <Toggle pressed={lang === "zh"} onClick={() => setLang("zh")}>中文</Toggle>
        <Toggle pressed={lang === "en"} onClick={() => setLang("en")}>English</Toggle>
        {SIZES.map((item) => <Toggle key={item} pressed={size === item} onClick={() => setSize(item)}>{item}</Toggle>)}
        <select value={type} onChange={(event) => setType(event.target.value)}>
          {types.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <select value={faction} onChange={(event) => setFaction(event.target.value)}>
          {factions.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <select value={orientation} onChange={(event) => setOrientation(event.target.value)}>
          <option value="all">all</option>
          <option value="portrait">portrait</option>
          <option value="landscape">landscape</option>
        </select>
        <Toggle pressed={hover} onClick={() => setHover((value) => !value)}>hover</Toggle>
        <Toggle pressed={selected} onClick={() => setSelected((value) => !value)}>selected</Toggle>
        <Toggle pressed={exhausted} onClick={() => setExhausted((value) => !value)}>exhausted</Toggle>
        <Toggle pressed={unplayable} onClick={() => setUnplayable((value) => !value)}>unplayable</Toggle>
        <Toggle pressed={tokens} onClick={() => setTokens((value) => !value)}>tokens</Toggle>
      </div>
      <div className="studio-grid">
        {shown.map((card) => (
          <button key={card.id} className={zoomId === card.id ? "on" : ""} onClick={() => setZoomId(card.id)}>
            <Card card={card} lang={lang} size={size} state={state} />
          </button>
        ))}
      </div>
      {zoom && (
        <div className="studio-zoom" onClick={() => setZoomId(null)}>
          <div onClick={(event) => event.stopPropagation()}>
            <Card card={zoom} lang={lang} size="zoom" state={state} />
            <p>{zoom.id}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function Toggle({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: string }) {
  return <button type="button" aria-pressed={pressed} onClick={onClick}>{children}</button>;
}

createRoot(document.getElementById("root")!).render(<Studio />);
