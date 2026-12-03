import { useEffect, useMemo, useState } from "react";
import { collection, deckAllows, validateDeck, type SlotLine } from "../engine/deck.ts";
import type { CardDef, Faction, LangMode, L10n } from "../engine/model.ts";
import { allCards, allDecks, mustCard } from "../engine/registry.ts";
import type { LibraryFile } from "./library.ts";
import { GameCard } from "./gamecard.tsx";
import { Picture } from "./picture.tsx";

const FACTIONS: Faction[] = ["guardian", "seeker", "rogue", "mystic", "survivor", "neutral"];
const KINDS = ["investigator", "asset", "event", "skill", "weakness", "enemy", "treachery", "location", "agenda", "act"] as const;
type Kind = (typeof KINDS)[number] | "all";

function isWeakness(card: CardDef): boolean {
  return !!card.basicWeakness;
}

function kindOf(card: CardDef): Kind {
  if (card.type === "investigator") return "investigator";
  if (isWeakness(card)) return "weakness";
  if (KINDS.includes(card.type as (typeof KINDS)[number])) return card.type as (typeof KINDS)[number];
  return "all";
}

export function libraryCatalog(): CardDef[] {
  return allCards().filter((card) => kindOf(card) !== "all");
}

export function LibraryScreen({ lang, show, library, onClose }: {
  lang: LangMode;
  show: (text: L10n) => string;
  library: LibraryFile;
  onClose: () => void;
}) {
  const zh = lang === "zh";
  const [faction, setFaction] = useState<Faction | "all">("all");
  const [kind, setKind] = useState<Kind>("all");
  const [inspect, setInspect] = useState<string | null>(null);
  const cards = useMemo(() => libraryCatalog().filter((card) => {
    if (faction !== "all" && card.faction !== faction) return false;
    if (kind !== "all" && kindOf(card) !== kind) return false;
    return true;
  }).sort((a, b) => (zh ? a.name.zh.localeCompare(b.name.zh, "zh") : a.name.en.localeCompare(b.name.en))), [faction, kind, zh]);

  useEffect(() => {
    if (!inspect) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setInspect(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [inspect]);

  return (
    <main className="library">
      <div className="library-head">
        <h2>{zh ? "修订版核心牌库" : "Revised Core collection"}</h2>
        <button onClick={onClose}>{zh ? "返回" : "Back"}</button>
      </div>
      <p className="hint">{zh ? `收藏 ${Object.keys(library.owned).length} 张不同的玩家卡，和 ${library.decks.length} 套已保存的牌组存在这台浏览器里。` : `${Object.keys(library.owned).length} player cards and ${library.decks.length} saved decks are stored in this browser.`}</p>
      <div className="row">
        <Filter label={zh ? "全部职阶" : "All classes"} pressed={faction === "all"} onClick={() => setFaction("all")} />
        {FACTIONS.map((item) => <Filter key={item} label={className(item, lang)} pressed={faction === item} onClick={() => setFaction(item)} />)}
      </div>
      <div className="row">
        <Filter label={zh ? "全部类型" : "All types"} pressed={kind === "all"} onClick={() => setKind("all")} />
        {KINDS.map((item) => <Filter key={item} label={typeName(item, lang)} pressed={kind === item} onClick={() => setKind(item)} />)}
      </div>
      <div className="library-grid">
        {cards.map((card) => {
          const wide = card.type === "investigator" || card.type === "agenda" || card.type === "act";
          return (
            <button key={card.id} type="button" className={`library-card-btn${wide ? " is-wide" : ""}`} onClick={() => setInspect(card.id)}>
              <GameCard defId={card.id} lang={lang} size="pile" />
            </button>
          );
        })}
      </div>
      {cards.length === 0 && <p className="hint">{zh ? "没有符合筛选的卡牌。" : "No cards match these filters."}</p>}
      <p className="hint">{show({ en: "Saved decks are listed when you choose an investigator.", zh: "保存的牌组会在选择调查员时列出。" })}</p>
      {inspect && (
        <div className="overlay library-detail" onClick={() => setInspect(null)}>
          <div className="inspect-sheet" onClick={(event) => event.stopPropagation()}>
            <GameCard defId={inspect} lang={lang} size="zoom" />
            <button className="primary" type="button" onClick={() => setInspect(null)}>{zh ? "关闭" : "Close"}</button>
          </div>
        </div>
      )}
    </main>
  );
}

export function DeckPicker({ lang, investigatorId, library, onLibrary, onSlots }: {
  lang: LangMode;
  investigatorId: string;
  library: LibraryFile;
  onLibrary: (file: LibraryFile) => void;
  onSlots: (slots: SlotLine[]) => void;
}) {
  const zh = lang === "zh";
  const starter = allDecks().find((deck) => deck.investigatorId === investigatorId);
  const saved = library.decks.filter((deck) => deck.investigatorId === investigatorId);
  const [selected, setSelected] = useState<string>("starter");
  const [draft, setDraft] = useState<SlotLine[]>(starter?.cards ?? []);
  const [faction, setFaction] = useState<Faction | "all">("all");

  useEffect(() => {
    const next = starter?.cards.map((line) => ({ ...line })) ?? [];
    setSelected("starter");
    setDraft(next);
    onSlots(next);
  }, [investigatorId, starter, onSlots]);

  function publish(next: SlotLine[]) {
    setDraft(next);
    onSlots(next);
  }
  function chooseStarter() {
    const next = starter?.cards.map((line) => ({ ...line })) ?? [];
    setSelected("starter");
    publish(next);
  }
  function chooseSaved(id: string) {
    const deck = saved.find((item) => item.id === id);
    if (!deck) return;
    setSelected(id);
    publish(deck.cards.map((line) => ({ ...line })));
  }
  function saveCopy() {
    if (!starter) return;
    const id = `saved-${investigatorId}-${Date.now()}`;
    const name = zh ? `${mustCard(investigatorId).name.zh}的新手牌组` : `${mustCard(investigatorId).name.en} beginner deck`;
    onLibrary({
      ...library,
      decks: [...library.decks, { id, name, investigatorId, cards: draft.map((line) => ({ ...line })), fromStarter: starter.id }],
    });
    setSelected(id);
  }
  function writeDraft(next: SlotLine[]) {
    publish(next);
    if (selected !== "starter") {
      onLibrary({
        ...library,
        decks: library.decks.map((deck) => deck.id === selected ? { ...deck, cards: next } : deck),
      });
    }
  }
  function change(id: string, delta: number) {
    if (selected === "starter") return;
    const card = mustCard(id);
    const next = draft.map((line) => ({ ...line }));
    const line = next.find((item) => item.id === id);
    const owned = library.owned[id] ?? card.quantity;
    const have = line?.count ?? 0;
    const target = have + delta;
    if (target > card.deckLimit || target > owned || target > card.quantity) return;
    if (line) line.count = Math.max(0, target);
    else if (delta > 0) next.push({ id, count: delta });
    writeDraft(next.filter((item) => item.count > 0));
  }
  const issues = validateDeck(investigatorId, draft);
  const pool = collection().filter((card) => deckAllows(investigatorId, card.id) && (faction === "all" || card.faction === faction));

  return (
    <section className="deck-picker">
      <div className="row">
        {starter && <button aria-pressed={selected === "starter"} onClick={chooseStarter}>{zh ? starter.name.zh : starter.name.en}</button>}
        {saved.map((deck) => <button key={deck.id} aria-pressed={selected === deck.id} onClick={() => chooseSaved(deck.id)}>{deck.name}</button>)}
      </div>
      <p className="hint">{starter ? (zh ? starter.note.zh : starter.note.en) : ""}</p>
      <div className="pile-grid compact">
        {draft.map((line) => (
          <button key={line.id} className="pile-card mini" onClick={() => change(line.id, -1)} disabled={selected === "starter"}>
            <Picture src={`${import.meta.env.BASE_URL}illustrations/${line.id}.jpg`} alt="" lazy priority="low" />
            <strong>{zh ? mustCard(line.id).name.zh : mustCard(line.id).name.en} ×{line.count}</strong>
          </button>
        ))}
      </div>
      <div className="row">
        <button onClick={saveCopy}>{zh ? "保存一份新手牌组" : "Save a copy of the beginner deck"}</button>
        {selected !== "starter" && <span className="hint">{zh ? "点一张已在组里的牌会减一张。下面可以加入收藏中的合法卡。" : "Click a card in the deck to remove one. Add legal cards from the collection below."}</span>}
      </div>
      {selected !== "starter" && (
        <>
          <div className="row">
            <Filter label={zh ? "可加入" : "Legal"} pressed={faction === "all"} onClick={() => setFaction("all")} />
            {FACTIONS.map((item) => <Filter key={item} label={className(item, lang)} pressed={faction === item} onClick={() => setFaction(item)} />)}
          </div>
          <div className="add-list">
            {pool.map((card) => (
              <button key={card.id} onClick={() => change(card.id, 1)}>+ {zh ? card.name.zh : card.name.en}</button>
            ))}
          </div>
        </>
      )}
      {issues.length > 0 && selected !== "starter" && <ul className="issues">{issues.map((issue) => <li key={issue.en}>{zh ? issue.zh : issue.en}</li>)}</ul>}
    </section>
  );
}

function Filter({ label, pressed, onClick }: { label: string; pressed: boolean; onClick: () => void }) {
  return <button aria-pressed={pressed} onClick={onClick}>{label}</button>;
}

function className(faction: Faction, lang: LangMode): string {
  const map: Record<Faction, [string, string]> = {
    guardian: ["Guardian", "守护者"],
    seeker: ["Seeker", "探求者"],
    rogue: ["Rogue", "流浪者"],
    mystic: ["Mystic", "潜修者"],
    survivor: ["Survivor", "求生者"],
    neutral: ["Neutral", "中立"],
    mythos: ["Mythos", "神话"],
  };
  return lang === "en" ? map[faction][0] : map[faction][1];
}

function typeName(type: string, lang: LangMode): string {
  const map: Record<string, [string, string]> = {
    investigator: ["Investigator", "调查员"],
    asset: ["Asset", "支援"],
    event: ["Event", "事件"],
    skill: ["Skill", "技能"],
    weakness: ["Weakness", "弱点"],
    treachery: ["Treachery", "诡计"],
    enemy: ["Enemy", "敌人"],
    location: ["Location", "地点"],
    agenda: ["Agenda", "密谋"],
    act: ["Act", "场景"],
  };
  const pair = map[type] ?? [type, type];
  return lang === "en" ? pair[0] : pair[1];
}

