import type { GameState, LangMode } from "../engine/model.ts";
import { cardDef } from "../engine/query.ts";
import { CardImage } from "./art.tsx";

const TYPES = ["asset", "event", "skill", "treachery", "enemy", "location"] as const;

export type PileKind = "deck" | "discard" | "encounterDiscard";

export function topInOrder(deck: string[], count: number): string[] {
  if (count <= 0) return [];
  return deck.slice(-count).reverse();
}

export function groupHidden(ids: string[], cards: GameState["cards"], lang: LangMode): { key: string; label: string; ids: string[] }[] {
  const buckets = new Map<string, string[]>();
  for (const iid of ids) {
    const def = cardDef(cards[iid]!);
    const key = `${def.type}:${def.faction}`;
    buckets.set(key, [...(buckets.get(key) ?? []), iid]);
  }
  const typeRank = (type: string) => {
    const index = TYPES.indexOf(type as (typeof TYPES)[number]);
    return index < 0 ? 9 : index;
  };
  return [...buckets.entries()]
    .sort((a, b) => {
      const [ta, fa] = a[0].split(":");
      const [tb, fb] = b[0].split(":");
      return typeRank(ta!) - typeRank(tb!) || fa!.localeCompare(fb!);
    })
    .map(([key, list]) => {
      const [type, faction] = key.split(":");
      const sorted = [...list].sort((a, b) => {
        const left = cardDef(cards[a]!);
        const right = cardDef(cards[b]!);
        const name = lang === "en" ? left.name.en.localeCompare(right.name.en) : left.name.zh.localeCompare(right.name.zh, "zh");
        return name || left.id.localeCompare(right.id);
      });
      return { key, label: `${typeName(type!, lang)} · ${factionName(faction!, lang)}`, ids: sorted };
    });
}

function typeName(type: string, lang: LangMode): string {
  const map: Record<string, [string, string]> = {
    asset: ["Asset", "支援"],
    event: ["Event", "事件"],
    skill: ["Skill", "技能"],
    treachery: ["Treachery", "诡计"],
    enemy: ["Enemy", "敌人"],
    location: ["Location", "地点"],
  };
  const pair = map[type] ?? [type, type];
  return lang === "en" ? pair[0] : pair[1];
}

function factionName(faction: string, lang: LangMode): string {
  const map: Record<string, [string, string]> = {
    guardian: ["Guardian", "守护者"],
    seeker: ["Seeker", "探求者"],
    rogue: ["Rogue", "流浪者"],
    mystic: ["Mystic", "潜修者"],
    survivor: ["Survivor", "求生者"],
    neutral: ["Neutral", "中立"],
    mythos: ["Mythos", "神话"],
  };
  const pair = map[faction] ?? [faction, faction];
  if (faction === "mystic") return lang === "en" ? "Mystic" : "潜修者";
  return lang === "en" ? pair[0] : pair[1];
}

export function PileViewer({
  kind,
  game,
  lang,
  onClose,
  onZoom,
}: {
  kind: PileKind;
  game: GameState;
  lang: LangMode;
  onClose: () => void;
  onZoom: (code: string | null) => void;
}) {
  const zh = lang === "zh";
  const player = game.investigators[game.activeId] ?? game.investigators[game.leadId]!;
  const title = kind === "deck" ? (zh ? "牌库" : "Deck") : kind === "discard" ? (zh ? "弃牌堆" : "Discard pile") : (zh ? "遭遇弃牌堆" : "Encounter discard");
  const ordered = kind === "discard" ? player.discard : kind === "encounterDiscard" ? [...game.encounterDiscard].reverse() : null;
  const reveal = kind === "deck" && game.pending?.id === "searchTop" && typeof game.flags.lookTop === "number" ? game.flags.lookTop : 0;
  const revealed = kind === "deck" ? topInOrder(player.deck, reveal) : [];
  const hidden = kind === "deck" ? groupHidden(player.deck.filter((iid) => !revealed.includes(iid)), game.cards, lang) : [];
  const note = kind === "deck"
    ? (zh ? "牌库按类型、职阶和名称排列，不显示洗牌顺序。" : "Grouped by type, class, and name. The shuffle order stays hidden.")
    : (zh ? "最近弃掉的牌排在最前。" : "Most recently discarded card first.");

  return (
    <div className="overlay pile-overlay" onClick={onClose}>
      <div className="modal pile-modal" onClick={(event) => event.stopPropagation()}>
        <h2>{title} · {kind === "deck" ? player.deck.length : kind === "discard" ? player.discard.length : game.encounterDiscard.length}</h2>
        <p className="hint">{note}</p>
        {revealed.length > 0 && (
          <section>
            <h3>{zh ? "牌库顶（效果允许检视）" : "Top of the deck (an effect lets you look)"}</h3>
            <div className="pile-grid">
              {revealed.map((iid, index) => (
                <PileCard key={iid} iid={iid} game={game} lang={lang} badge={String(index + 1)} onZoom={onZoom} />
              ))}
            </div>
          </section>
        )}
        {ordered && (
          ordered.length === 0
            ? <p className="hint">{zh ? "这一堆是空的。" : "This pile is empty."}</p>
            : <div className="pile-grid">
                {ordered.map((iid, index) => (
                  <PileCard key={`${iid}-${index}`} iid={iid} game={game} lang={lang} badge={index === 0 ? (zh ? "最新" : "Latest") : undefined} onZoom={onZoom} />
                ))}
              </div>
        )}
        {kind === "deck" && hidden.map((group) => (
          <section key={group.key}>
            <h3>{group.label}</h3>
            <div className="pile-grid">
              {group.ids.map((iid) => <PileCard key={iid} iid={iid} game={game} lang={lang} onZoom={onZoom} />)}
            </div>
          </section>
        ))}
        {kind === "deck" && player.deck.length === 0 && <p className="hint">{zh ? "牌库是空的。" : "The deck is empty."}</p>}
        <button className="primary" onClick={onClose}>{zh ? "关闭" : "Close"}</button>
      </div>
    </div>
  );
}

function PileCard({ iid, game, lang, badge, onZoom }: { iid: string; game: GameState; lang: LangMode; badge?: string; onZoom: (code: string | null) => void }) {
  const card = game.cards[iid];
  if (!card) return null;
  const def = cardDef(card);
  const name = lang === "en" ? def.name.en : def.name.zh;
  return (
    <article className={`pile-card ${def.faction}`} onMouseEnter={() => onZoom(def.id)} onMouseLeave={() => onZoom(null)}>
      <CardImage code={def.id} alt={name} />
      {badge && <span className="pile-badge">{badge}</span>}
      <strong>{name}</strong>
    </article>
  );
}
