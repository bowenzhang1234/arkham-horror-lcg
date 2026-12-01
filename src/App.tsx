import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ROADMAP } from "./content/roadmap.ts";
import { collection, newCampaign, parseDeckJson, upgradeCost, validateDeck, type SlotLine } from "./engine/deck.ts";
import type { CampaignState, CardInst, Difficulty, GameState, L10n, LangMode } from "./engine/model.ts";
import { apply, createGame, legalActions, type LegalAction } from "./engine/play.ts";
import { applyResolution } from "./engine/progress.ts";
import { actionProgress, cardDef } from "./engine/query.ts";
import { getCampaign, mustCard } from "./engine/registry.ts";
import { traitLine } from "./ui/copy.ts";
import { CardImage } from "./ui/art.tsx";
import { BagContents, ChaosDraw, SkillMath } from "./ui/chaos.tsx";
import { DeckPicker, LibraryScreen } from "./ui/collection.tsx";
import { loadLibrary, saveLibrary, type LibraryFile } from "./ui/library.ts";
import { PileViewer, playerDeckIds, type PileKind } from "./ui/piles.tsx";
import { GothicCardBack } from "./ui/GothicCardBack.tsx";
import { EngravedIcon } from "./cards-ui/icons/engraved.tsx";
import { GameToken } from "./ui/tokens.tsx";
import { LocationScene } from "./ui/scene.tsx";
import { EndScreen } from "./ui/end.tsx";
import { EquipmentScreen, LoadoutSummary } from "./ui/equipment.tsx";
import { GameCard } from "./ui/gamecard.tsx";

const SAVE_KEY = "notz-save-v1";
const LANG_KEY = "notz-lang";

type Screen = "home" | "setup" | "play" | "upgrade" | "roadmap" | "library";

interface SaveBlob {
  campaign: CampaignState;
  game: GameState | null;
  scenarioStart?: CampaignState | null;
}

function loadLang(): LangMode | null {
  const stored = localStorage.getItem(LANG_KEY);
  return stored === "en" || stored === "zh" ? stored : null;
}

export default function App() {
  const [lang, setLang] = useState<LangMode | null>(loadLang);
  const [library, setLibrary] = useState<LibraryFile>(() => loadLibrary());
  const [playSlots, setPlaySlots] = useState<SlotLine[] | null>(null);
  const [browseZoom, setBrowseZoom] = useState<string | null>(null);
  const rememberSlots = useCallback((slots: SlotLine[]) => setPlaySlots(slots), []);
  const [screen, setScreen] = useState<Screen>("home");
  const [campaign, setCampaign] = useState<CampaignState | null>(null);
  const [scenarioStart, setScenarioStart] = useState<CampaignState | null>(null);
  const [game, setGame] = useState<GameState | null>(null);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);

  useEffect(() => {
    if (lang) localStorage.setItem(LANG_KEY, lang);
  }, [lang]);
  useEffect(() => { saveLibrary(library); }, [library]);

  useEffect(() => {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    try {
      const blob = JSON.parse(raw) as SaveBlob;
      setCampaign(blob.campaign);
      setGame(blob.game);
      if (blob.scenarioStart) setScenarioStart(blob.scenarioStart);
      if (blob.game) setScreen("play");
    } catch {
      localStorage.removeItem(SAVE_KEY);
    }
  }, []);

  useEffect(() => {
    if (!campaign) return;
    localStorage.setItem(SAVE_KEY, JSON.stringify({ campaign, game, scenarioStart } satisfies SaveBlob));
  }, [campaign, game, scenarioStart]);

  function show(text: L10n): string {
    if (lang === "en") return text.en;
    if (lang === "zh") return text.zh;
    return text.zh;
  }

  if (!lang) {
    return (
      <div className="shell">
        <main className="language-gate">
          <h2>选择语言 / Choose a language</h2>
          <p>卡牌、按钮和记录只会使用你选中的一种语言。</p>
          <p className="en">Cards, buttons, and the log use only the language you pick.</p>
          <div className="actions">
            <button className="primary" onClick={() => setLang("zh")}>中文</button>
            <button className="primary" onClick={() => setLang("en")}>English</button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <Sigil />
          <div>
            <h1>{lang === "en" ? "Night of the Zealot" : "狂热之夜"}</h1>
            <p>{lang === "en" ? "A personal fan table for the Revised Core Set" : "修订版核心的个人粉丝牌桌"}</p>
          </div>
        </div>
        <div className="lang">
          <button onClick={() => setScreen("library")}>{lang === "en" ? "Collection" : "收藏"}</button>
          {screen !== "play" && (["zh", "en"] as const).map((mode) => (
            <button key={mode} className="lang-toggle" aria-pressed={lang === mode} onClick={() => setLang(mode)}>
              {mode === "zh" ? "中文" : "English"}
            </button>
          ))}
          {game && screen === "play" && (
            <button onClick={() => setRulesOpen((open) => !open)}>{lang === "en" ? "Rules" : "规则提示"}</button>
          )}
        </div>
      </header>
      {screen === "home" && (
        <Home
          lang={lang}
          show={show}
          canResume={!!campaign}
          onNew={() => setScreen("setup")}
          onLibrary={() => setScreen("library")}
          onResume={() => setScreen(game && !game.resolution ? "play" : campaign ? "upgrade" : "home")}
        />
      )}
      {screen === "library" && (
        <LibraryScreen lang={lang} show={show} library={library} onClose={() => setScreen("home")} onZoom={setBrowseZoom} />
      )}
      {screen === "setup" && (
        <Setup
          lang={lang}
          library={library}
          onLibrary={setLibrary}
          slots={playSlots}
          onSlots={rememberSlots}
          onCancel={() => setScreen("home")}
          onStart={(next) => {
            setScenarioStart(next);
            setCampaign(next);
            setGame(createGame({
              campaign: {
                difficulty: next.difficulty,
                investigatorId: next.investigatorId,
                deck: next.deck,
                physicalTrauma: next.physicalTrauma,
                mentalTrauma: next.mentalTrauma,
                extraTokens: next.extraTokens,
              },
              scenarioId: "the-gathering",
              seed: Date.now() % 100000,
            }));
            setScreen("play");
          }}
        />
      )}
      {screen === "play" && game && (
        <Table
          lang={lang}
          show={show}
          game={game}
          rulesOpen={rulesOpen}
          picked={picked}
          setPicked={setPicked}
          onCommand={(command) => {
            const next = apply(game, command);
            setGame(next);
            if (next.resolution && campaign) setCampaign(applyResolution(campaign, next));
          }}
          onContinue={() => { setGame(null); setCampaign(null); setScenarioStart(null); setScreen("home"); }}
          onRestart={() => {
            const base = scenarioStart ?? campaign;
            if (!base) return;
            setCampaign(base);
            setGame(createGame({
              campaign: {
                difficulty: base.difficulty,
                investigatorId: base.investigatorId,
                deck: base.deck,
                physicalTrauma: base.physicalTrauma,
                mentalTrauma: base.mentalTrauma,
                extraTokens: base.extraTokens,
              },
              scenarioId: "the-gathering",
              seed: Date.now() % 100000,
            }));
            setScreen("play");
          }}
        />
      )}
      {screen === "upgrade" && campaign && (
        <Upgrade
          lang={lang}
          show={show}
          campaign={campaign}
          onSave={(next) => {
            setCampaign(next);
            const scenario = getCampaign("night-of-the-zealot").scenarios[next.scenarioIndex];
            const road = ROADMAP.find((item) => item.id === scenario);
            if (road?.status === "playable" && scenario) {
              setGame(createGame({
                campaign: {
                  difficulty: next.difficulty,
                  investigatorId: next.investigatorId,
                  deck: next.deck,
                  physicalTrauma: next.physicalTrauma,
                  mentalTrauma: next.mentalTrauma,
                  extraTokens: next.extraTokens,
                },
                scenarioId: scenario,
                seed: Date.now() % 100000,
              }));
              setScreen("play");
            } else setScreen("roadmap");
          }}
        />
      )}
      {screen === "roadmap" && campaign && <RoadmapView lang={lang} show={show} campaign={campaign} onHome={() => setScreen("home")} />}
      {browseZoom && screen !== "play" && <CardZoom code={browseZoom} lang={lang} onLeave={() => setBrowseZoom(null)} />}
    </div>
  );
}

function Home({ lang, show, canResume, onNew, onResume, onLibrary }: { lang: LangMode; show: (t: L10n) => string; canResume: boolean; onNew: () => void; onResume: () => void; onLibrary: () => void }) {
  return (
    <main className="home">
      <section className="hero">
        <button className="scenario-launch" onClick={onNew} aria-label={lang === "en" ? "Start The Gathering" : "开始聚集于此"}>
          <GameCard defId="01104" lang={lang} size="pile" />
        </button>
        <div className="hero-copy">
          <div className="kicker">{lang === "en" ? "Arkham, 1925" : "阿卡姆，1925"}</div>
          <h2>{lang === "en" ? "The door is gone." : "门消失了。"}</h2>
          <p className="lede">
            {show({ en: "You are locked in your study. Something digs under the floor.", zh: "你被关在书房里，地板下有东西在挖。" })}
          </p>
          <div className="actions">
            <button className="primary start-hero" onClick={onNew}>{lang === "en" ? "Start" : "开始游戏"}</button>
            <button onClick={onLibrary}>{lang === "en" ? "Card collection" : "卡牌收藏"}</button>
            {canResume && <button onClick={onResume}>{lang === "en" ? "Resume" : "继续"}</button>}
          </div>
        </div>
        <aside className="plaque">
          <h3>{lang === "en" ? "How a round goes" : "一轮如何进行"}</h3>
          <ol>
            <li>{show({ en: "Mythos: add doom, then draw an encounter. Skipped on round 1.", zh: "神话：放置毁灭，然后抽一张遭遇。第1轮跳过。" })}</li>
            <li>{show({ en: "Investigation: three actions. Fight and evade do not provoke.", zh: "调查：三次行动。攻击和躲避不会引起借机攻击。" })}</li>
            <li>{show({ en: "Enemy: hunters move, then ready enemies attack.", zh: "敌人：猎手移动，然后就绪的敌人攻击。" })}</li>
            <li>{show({ en: "Upkeep: ready cards, draw 1, gain 1 resource.", zh: "维持：重置卡牌，抽1张，获得1资源。" })}</li>
          </ol>
        </aside>
      </section>
      <section className="grid-2">
        <article className="plaque">
          <h3>{lang === "en" ? "Chaos bag" : "混乱袋"}</h3>
          <p>{lang === "en" ? "Two skulls, a cultist, a tablet, the autofail, and the elder sign." : "两个头骨、一个异教徒、一块石板、自动失败和远古印记。"}</p>
        </article>
        <article className="plaque">
          <h3>{lang === "en" ? "Five investigators" : "五位调查员"}</h3>
          <p>{lang === "en" ? "Roland, Daisy, Skids, Agnes, and Wendy, each with a starter deck." : "罗兰、黛西、倒霉蛋、艾格尼丝和温蒂，各自带着新手牌组。"}</p>
        </article>
      </section>
    </main>
  );
}

function Setup({ lang, library, onLibrary, slots, onSlots, onCancel, onStart }: {
  lang: LangMode;
  library: LibraryFile;
  onLibrary: (file: LibraryFile) => void;
  slots: SlotLine[] | null;
  onSlots: (slots: SlotLine[]) => void;
  onCancel: () => void;
  onStart: (c: CampaignState) => void;
}) {
  const investigators = ["01001", "01002", "01003", "01004", "01005"];
  const [who, setWho] = useState("01001");
  const [difficulty, setDifficulty] = useState<Difficulty>("standard");
  const [raw, setRaw] = useState("");
  const [issues, setIssues] = useState<string[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const ready = Boolean(who && difficulty && slots && slots.length > 0);

  function begin(slots: SlotLine[], investigatorId = who) {
    const problems = validateDeck(investigatorId, slots);
    if (problems.length) {
      setIssues(problems.map((issue) => (lang === "en" ? issue.en : issue.zh)));
      return;
    }
    onStart(newCampaign(investigatorId, difficulty, slots));
  }

  return (
    <main className="setup-screen">
      <div className="setup">
        <h2>{lang === "en" ? "Choose an investigator" : "选择调查员"}</h2>
        <div className="investigators">
          {investigators.map((id) => {
            const card = mustCard(id);
            const name = lang === "en" ? card.name.en : card.name.zh;
            const selected = who === id;
            return (
              <button key={id} className="pick hero-pick" aria-pressed={selected} aria-label={name} onClick={() => { setWho(id); setIssues([]); }}>
                {selected && <span className="check">✓</span>}
                <GameCard defId={id} lang={lang} size="hand" selected={selected} />
              </button>
            );
          })}
        </div>
        <div className="row">
          {(["easy", "standard", "hard", "expert"] as const).map((level) => (
            <button key={level} aria-pressed={difficulty === level} onClick={() => setDifficulty(level)}>
              {level === "easy" ? (lang === "en" ? "Easy" : "简单") : level === "standard" ? (lang === "en" ? "Standard" : "标准") : level === "hard" ? (lang === "en" ? "Hard" : "困难") : lang === "en" ? "Expert" : "专家"}
            </button>
          ))}
        </div>
        <DeckPicker lang={lang} investigatorId={who} library={library} onLibrary={onLibrary} onSlots={onSlots} />
        <button type="button" onClick={() => setBagOpen(true)}>{lang === "en" ? "Chaos bag" : "混乱袋"}</button>
        {bagOpen && <BagContents difficulty={difficulty} lang={lang} onClose={() => setBagOpen(false)} />}
        <label>
          {lang === "en" ? "Or paste a deck JSON (ArkhamDB slots or { investigator, cards })." : "或粘贴牌组 JSON（ArkhamDB slots，或 { investigator, cards }）。"}
          <textarea value={raw} onChange={(event) => setRaw(event.target.value)} placeholder='{"investigator_code":"01001","slots":{"01016":1}}' />
        </label>
      </div>
      <div className="start-bar">
        {issues.length > 0 && <ul className="issues">{issues.map((issue) => <li key={issue}>{issue}</li>)}</ul>}
        <div className="actions">
          <button className="primary start-game" disabled={!ready} onClick={() => begin(slots ?? [])}>
            {lang === "en" ? "Start game" : "开始游戏"}
          </button>
          <button onClick={() => {
            const parsed = parseDeckJson(raw);
            if (parsed.error || !parsed.slots.length) {
              setIssues([parsed.error ? (lang === "en" ? parsed.error.en : parsed.error.zh) : "Empty deck"]);
              return;
            }
            begin(parsed.slots, parsed.investigatorId ?? who);
          }}>{lang === "en" ? "Import and play" : "导入并开始"}</button>
          <button className="ghost" onClick={onCancel}>{lang === "en" ? "Back" : "返回"}</button>
        </div>
      </div>
    </main>
  );
}

function Table({ lang, show, game, rulesOpen, picked, setPicked, onCommand, onContinue, onRestart }: {
  lang: LangMode;
  show: (t: L10n) => string;
  game: GameState;
  rulesOpen: boolean;
  picked: string[];
  setPicked: (ids: string[]) => void;
  onCommand: (command: { type: string; ids?: string[]; id?: string; locationId?: string; enemyIid?: string; cardIid?: string; abilityIndex?: number; optionId?: string; assetIid?: string | null }) => void;
  onContinue: () => void;
  onRestart: () => void;
}) {
  const player = game.investigators[game.activeId] ?? game.investigators[game.leadId]!;
  const actions = legalActions(game);
  const phase = phaseLabel(game.phase, lang);
  const engaged = player.engaged.length > 0;
  const [zoom, setZoom] = useState<string | null>(null);
  const [pile, setPile] = useState<PileKind | null>(null);
  const [drag, setDrag] = useState<{ iid: string; x: number; y: number; sx: number; sy: number } | null>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [spend, setSpend] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [story, setStory] = useState<string | null>(null);
  const [gear, setGear] = useState(false);
  const [heroFace, setHeroFace] = useState<"front" | "back" | null>(null);
  const [inspect, setInspect] = useState<string | null>(null);
  const [choiceId, setChoiceId] = useState<string | null>(null);
  const resources = useRef(player.resources);
  useEffect(() => {
    if (player.resources < resources.current) {
      setSpend(true);
      const timer = window.setTimeout(() => setSpend(false), 700);
      resources.current = player.resources;
      return () => window.clearTimeout(timer);
    }
    resources.current = player.resources;
  }, [player.resources]);
  useEffect(() => {
    if (!drag) return;
    const move = (event: globalThis.DragEvent) => {
      if (!event.clientX && !event.clientY) return;
      setDrag((current) => current ? { ...current, x: event.clientX, y: event.clientY } : current);
    };
    const end = () => setDrag(null);
    window.addEventListener("dragover", move);
    window.addEventListener("dragend", end);
    window.addEventListener("drop", end);
    return () => {
      window.removeEventListener("dragover", move);
      window.removeEventListener("dragend", end);
      window.removeEventListener("drop", end);
    };
  }, [drag]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "e" && event.key !== "E") return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (game.resolution) return;
      event.preventDefault();
      setGear((open) => !open);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [game.resolution]);
  useEffect(() => { setChoiceId(null); }, [game.pending?.id]);

  function toggle(iid: string) {
    setPicked(picked.includes(iid) ? picked.filter((id) => id !== iid) : [...picked, iid]);
  }

  return (
    <main className={`table ${showMap ? "map-mode" : "scene-mode"} ${gear ? "gear-open" : ""}`}>
      <section className="panel investigator-panel">
        <div className="inv-head">
          <button className="portrait-button" onClick={() => setHeroFace("front")} aria-label={lang === "en" ? "View investigator" : "查看调查员"}>
            <img src={`/illustrations/${player.id}.jpg`} alt="" />
          </button>
          <div>
            <h2>{lang === "en" ? mustCard(player.id).name.en : mustCard(player.id).name.zh}</h2>
            <div className="token-row">
              <GameToken kind="resource" count={player.resources} lang={lang} flash={spend} density="small" />
              <GameToken kind="clue" count={player.clues} lang={lang} density="small" />
              <ActionReadout remaining={player.actions} budget={player.actionBudget} lang={lang} />
            </div>
            <div className="token-row vitals">
              <VitalReadout kind="damage" remaining={Math.max(0, mustCard(player.id).investigator!.health - player.damage)} max={mustCard(player.id).investigator!.health} lang={lang} />
              <VitalReadout kind="horror" remaining={Math.max(0, mustCard(player.id).investigator!.sanity - player.horror)} max={mustCard(player.id).investigator!.sanity} lang={lang} />
            </div>
          </div>
        </div>
        <LoadoutSummary
          game={game}
          playerId={player.id}
          lang={lang}
          onOpen={() => setGear(true)}
          onPlay={(iid) => {
            const play = actions.find((action) => action.command.type === "play" && action.command.cardIid === iid);
            if (play) onCommand(play.command);
          }}
        />
        <div className="threat-area">
          <h3>{lang === "en" ? "Threat" : "威胁"}</h3>
          <div className="threat-row">
            {player.threat.map((iid) => <MiniCard key={iid} inst={game.cards[iid]!} lang={lang} />)}
            {player.engaged.map((iid) => <MiniCard key={iid} inst={game.cards[iid]!} lang={lang} />)}
          </div>
        </div>
      </section>
      <section className="stage">
        <div className="stage-bar panel">
          <div>
            <div className="kicker">{lang === "en" ? `Round ${game.round}` : `第 ${game.round} 轮`}</div>
            <h2>{show(game.scenarioName)}</h2>
          </div>
          <strong>{phase}</strong>
          <button aria-pressed={showMap} onClick={() => setShowMap((open) => !open)}>{showMap ? (lang === "en" ? "Scene" : "场景") : (lang === "en" ? "Map" : "地图")}</button>
          <button onClick={() => setBagOpen(true)}>{lang === "en" ? "Chaos bag" : "混乱袋"}</button>
          <button onClick={() => setPile("deck")}>{lang === "en" ? "Deck" : "牌组"} {playerDeckIds(game, player.id).length}</button>
        </div>
        <div className="stage-view">
          {!showMap && <LocationScene game={game} locationId={player.locationId} />}
          {!showMap && <PlaceBar game={game} locationId={player.locationId} lang={lang} show={show} onOpenMap={() => setShowMap(true)} />}
          {showMap && <MapBoard game={game} here={player.locationId} lang={lang} show={show} actions={actions} onMove={(id) => {
            const move = actions.find((action) => action.command.type === "move" && action.command.locationId === id);
            if (move) onCommand(move.command);
          }} />}
        </div>
        <div className="hint">
          {engaged
            ? show({ en: "An enemy is engaged. Fight or evade before you move, or it will strike.", zh: "有敌人与你交战。移动前先攻击或躲避，否则它会借机攻击。" })
            : show({ en: "Investigate compares intellect with the location shroud. Clues on the act can be spent to advance.", zh: "调查用智力对抗地点迷雾。场景上的线索可以花费来推进。" })}
        </div>
        <div className="action-bar" hidden={!!(game.skillTest && game.skillTest.step !== "commit") || !!game.pending || !!game.soak || !!game.resolution}>
          {actions.filter((action) => action.group !== "card" && action.command.type !== "endTurn").map((action) => (
            <button key={commandKey(action)} className={["investigate", "fight", "evade", "move", "advanceAct"].includes(action.command.type) ? "hot" : ""} onClick={() => onCommand(action.command.type === "mulligan" || action.command.type === "commit" ? { ...action.command, ids: picked } : action.command)}>
              {action.command.type === "mulligan" || action.command.type === "commit"
                ? (lang === "en" ? `Confirm (${picked.length})` : `确认 (${picked.length})`)
                : show(action.label)}
            </button>
          ))}
        </div>
      </section>
      <aside className="side">
        <StoryCard id={game.agenda[game.agendaIndex] ?? "01105"} kicker={lang === "en" ? "Agenda" : "密谋"} lang={lang} mark={{ kind: "doom", count: game.doom }} onOpen={setStory} />
        <StoryCard id={game.act[game.actIndex] ?? "01108"} kicker={lang === "en" ? "Act" : "场景"} lang={lang} mark={{ kind: "clue", count: mustCard(game.act[game.actIndex] ?? "01108").actClues ?? 0 }} onOpen={setStory} />
        <div className="panel log">
          {[...game.log].slice(-12).reverse().map((entry) => (
            <div key={entry.id} className={entry.tone}>{lang === "en" ? entry.en : entry.zh}</div>
          ))}
        </div>
        {rulesOpen && <div className="panel hint">{show(game.rules)}</div>}
      </aside>
      <section className="hand-bar">
        <div className="hud-corner left">
          <button className="pile-icon draw" onClick={() => setPile("draw")} aria-label={lang === "en" ? "Draw pile" : "抽牌堆"}>
            <GothicCardBack size="thumb" />
            <b>{player.deck.length}</b>
          </button>
          <div className={`energy ${spend ? "flash" : ""}`}>
            <GameToken kind="resource" count={player.resources} lang={lang} flash={spend} />
          </div>
        </div>
        <div className="hand">
          {player.hand.map((iid) => {
            const playable = actions.some((action) => action.command.type === "play" && action.command.cardIid === iid);
            const selected = picked.includes(iid);
            const choosing = game.phase === "mulligan" || game.skillTest?.step === "commit";
            return (
              <div
                key={iid}
                className={`hand-card ${selected ? "is-selected" : ""} ${choosing && picked.length > 0 && !selected ? "is-dim" : ""}`}
                draggable={playable}
                onDragStart={(event) => {
                  if (!playable) return;
                  event.dataTransfer.setData("text/card", iid);
                  event.dataTransfer.effectAllowed = "move";
                  const box = event.currentTarget.getBoundingClientRect();
                  setDrag({ iid, x: event.clientX, y: event.clientY, sx: box.left + box.width / 2, sy: box.top + 24 });
                }}
                onClick={() => {
                  if (choosing) toggle(iid);
                  else setInspect(iid);
                }}
              >
                {selected && <span className="check">✓</span>}
                <GameCard defId={game.cards[iid]!.defId} lang={lang} size="hand" preview selected={selected} unplayable={!playable && !choosing} />
              </div>
            );
          })}
        </div>
        <div className="hud-corner right">
          <button className="pile-icon encounter" onClick={() => setPile("encounterDiscard")} aria-label={lang === "en" ? "Encounter discard" : "遭遇弃牌"}>
            <b>{game.encounterDiscard.length}</b>
          </button>
          <button className="pile-icon discard" onClick={() => setPile("discard")} aria-label={lang === "en" ? "Discard pile" : "弃牌堆"}>
            {player.discard[0] && <CardImage code={game.cards[player.discard[0]]!.defId} alt="" />}
            <b>{player.discard.length}</b>
          </button>
          <button
            className="end-turn"
            disabled={!actions.some((action) => action.command.type === "endTurn")}
            onClick={() => {
              const end = actions.find((action) => action.command.type === "endTurn");
              if (end) onCommand(end.command);
            }}
          >{lang === "en" ? "End turn" : "结束回合"}</button>
        </div>
      </section>
      {gear && !game.resolution && (
        <EquipmentScreen
          game={game}
          investigatorId={player.id}
          lang={lang}
          actions={actions}
          onPlay={(iid) => {
            const play = actions.find((action) => action.command.type === "play" && action.command.cardIid === iid);
            if (play) onCommand(play.command);
          }}
          onCommand={(action) => onCommand(action.command)}
          onClose={() => setGear(false)}
        />
      )}
      {game.resolution && <EndScreen game={game} lang={lang} onTitle={onContinue} onRestart={onRestart} />}
      {story && <StoryReader id={story} lang={lang} show={show} onClose={() => setStory(null)} />}
      {heroFace && (
        <div className="overlay" onClick={() => setHeroFace(null)}>
          <div className="hero-sheet" onClick={(event) => event.stopPropagation()}>
            <div className="row">
              <button aria-pressed={heroFace === "front"} onClick={() => setHeroFace("front")}>{lang === "en" ? "Front" : "正面"}</button>
              <button aria-pressed={heroFace === "back"} onClick={() => setHeroFace("back")}>{lang === "en" ? "Back" : "背面"}</button>
            </div>
            <GameCard defId={player.id} lang={lang} face={heroFace} size="zoom" />
            <button className="primary" onClick={() => setHeroFace(null)}>{lang === "en" ? "Return" : "返回"}</button>
          </div>
        </div>
      )}
      {((game.skillTest && game.skillTest.step !== "commit") || game.pending || game.soak) && !game.resolution && (
        <div className="overlay">
          <div className="modal">
            {game.skillTest ? (
              <>
                <h2>{lang === "en" ? "Chaos bag" : "混乱袋"}</h2>
                <p>
                  {skillName(game.skillTest.skill, lang)} {game.skillTest.base >= 0 ? game.skillTest.base : ""} vs {game.skillTest.difficulty}
                </p>
                {game.skillTest.token && <ChaosDraw token={game.skillTest.token} lang={lang} />}
                <SkillMath game={game} lang={lang} />
                <div className="choices">
                  {actions.map((action) => (
                    <button key={commandKey(action)} className="primary" onClick={() => { onCommand(action.command.type === "commit" ? { ...action.command, ids: picked } : action.command); setPicked([]); }}>
                      {show(action.label)}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <h2>{game.pending ? show(game.pending.prompt) : (lang === "en" ? "Assign the hit" : "分配这次伤害")}</h2>
                <div className="choices">
                  {actions.filter((action) => action.command.type !== "choose").map((action) => (
                    <button key={commandKey(action)} onClick={() => onCommand(action.command)}>{show(action.label)}</button>
                  ))}
                  {actions.filter((action) => action.command.type === "choose").map((action) => (
                    <button key={commandKey(action)} aria-pressed={choiceId === action.command.optionId} className={choiceId && choiceId !== action.command.optionId ? "is-dim" : ""} onClick={() => setChoiceId(action.command.optionId ?? null)}>
                      {choiceId === action.command.optionId && <span className="check">✓</span>}
                      {show(action.label)}
                    </button>
                  ))}
                </div>
                {actions.some((action) => action.command.type === "choose") && (
                  <button className="primary" disabled={!choiceId} onClick={() => {
                    const chosen = actions.find((action) => action.command.type === "choose" && action.command.optionId === choiceId);
                    if (chosen) onCommand(chosen.command);
                  }}>{lang === "en" ? `Confirm (${choiceId ? 1 : 0})` : `确认 (${choiceId ? 1 : 0})`}</button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    {pile && <PileViewer kind={pile} game={game} investigatorId={player.id} lang={lang} onClose={() => setPile(null)} />}
      {drag && (
        <svg className="drag-arrow" aria-hidden="true">
          <line x1={drag.sx} y1={drag.sy} x2={drag.x} y2={drag.y} />
          <circle cx={drag.x} cy={drag.y} r="7" />
        </svg>
      )}
      {bagOpen && <BagContents difficulty={game.difficulty} live={game.chaosBag} lang={lang} onClose={() => setBagOpen(false)} />}
      {inspect && game.cards[inspect] && (
        <CardInspect
          defId={game.cards[inspect].defId}
          lang={lang}
          playLabel={actions.some((action) => action.command.type === "play" && action.command.cardIid === inspect) ? (lang === "en" ? "Play card" : "打出") : null}
          onPlay={() => {
            const play = actions.find((action) => action.command.type === "play" && action.command.cardIid === inspect);
            if (play) onCommand(play.command);
            setInspect(null);
          }}
          onClose={() => setInspect(null)}
        />
      )}
      {zoom && <CardZoom code={zoom} lang={lang} onLeave={() => setZoom(null)} />}
    </main>
  );
}

function PlaceBar({ game, locationId, lang, show, onOpenMap }: { game: GameState; locationId: string; lang: LangMode; show: (t: L10n) => string; onOpenMap: () => void }) {
  const place = game.locations[locationId];
  const def = mustCard(locationId);
  const enemies = Object.values(game.cards).filter((card) => card.locationId === locationId && cardDef(card).type === "enemy");
  return (
    <div className="place-bar panel">
      <div>
        <div className="kicker">{lang === "en" ? "Location" : "地点"}</div>
        <strong>{show(def.name)}</strong>
      </div>
      <span>{lang === "en" ? "Shroud" : "迷雾"} {def.location?.shroud ?? "-"}</span>
      <GameToken kind="clue" count={place?.clues ?? 0} lang={lang} />
      <div className="enemy-row">
        {enemies.map((enemy) => <span key={enemy.iid}>{show(cardDef(enemy).name)}</span>)}
        {enemies.length === 0 && <span>{lang === "en" ? "No enemies" : "没有敌人"}</span>}
      </div>
      <MiniMap game={game} here={locationId} lang={lang} onOpen={onOpenMap} />
    </div>
  );
}

function MiniMap({ game, here, lang, onOpen }: { game: GameState; here: string; lang: LangMode; onOpen: () => void }) {
  return (
    <button className="minimap" onClick={onOpen} aria-label={lang === "en" ? "Open the map" : "打开地图"}>
      {game.layout.map((row, rowIndex) => (
        <span className="minimap-row" key={rowIndex}>
          {row.map((id, column) => {
            const name = id ? (lang === "en" ? mustCard(id).name.en : mustCard(id).name.zh) : "";
            const place = id ? game.locations[id] : undefined;
            return (
              <span key={`${rowIndex}-${column}`} className={`minimap-cell ${id === here ? "here" : ""} ${place?.inPlay ? "in" : ""}`}>
                {name ? name.slice(0, 4) : ""}
              </span>
            );
          })}
        </span>
      ))}
    </button>
  );
}

function MapBoard({ game, here, lang, show, actions, onMove }: {
  game: GameState;
  here: string;
  lang: LangMode;
  show: (t: L10n) => string;
  actions: LegalAction[];
  onMove: (id: string) => void;
}) {
  const links = mapLinks(game);
  return (
    <div className="map-wrap">
      <svg className="links" viewBox="0 0 100 100" preserveAspectRatio="none">
        {links.map(([a, b]) => {
          const from = layoutCell(game.layout, a);
          const to = layoutCell(game.layout, b);
          if (!from || !to) return null;
          return <line key={`${a}-${b}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} />;
        })}
      </svg>
      <div className="map">
        {game.layout.map((row, index) => (
          <div className="map-row" key={index}>
            {row.map((id) => id ? <LocationTile key={id} id={id} game={game} lang={lang} show={show} legal={actions.some((action) => action.command.type === "move" && action.command.locationId === id)} here={id === here} onMove={() => onMove(id)} /> : <div key={`${index}-gap`} />)}
          </div>
        ))}
      </div>
    </div>
  );
}

function layoutCell(layout: string[][], id: string): { x: number; y: number } | null {
  for (let row = 0; row < layout.length; row++) {
    const column = layout[row]?.indexOf(id) ?? -1;
    if (column >= 0) return { x: ((column + 0.5) / 3) * 100, y: ((row + 0.5) / layout.length) * 100 };
  }
  return null;
}

function mapLinks(game: GameState): [string, string][] {
  const ids = game.layout.flat().filter(Boolean);
  const seen = new Set<string>();
  const pairs: [string, string][] = [];
  for (const id of ids) {
    for (const next of mustCard(id).location?.connections ?? []) {
      if (!ids.includes(next)) continue;
      const key = [id, next].sort().join(":");
      if (seen.has(key)) continue;
      seen.add(key);
      pairs.push([id, next]);
    }
  }
  return pairs;
}

function LocationTile({ id, game, lang, show, legal, here, onMove }: {
  id: string;
  game: GameState;
  lang: LangMode;
  show: (t: L10n) => string;
  legal: boolean;
  here: boolean;
  onMove: () => void;
}) {
  const place = game.locations[id];
  const enemies = Object.values(game.cards).filter((card) => card.locationId === id && cardDef(card).type === "enemy");
  return (
    <button className={`location-card ${here ? "is-selected" : legal ? "legal" : "is-dim"}`} aria-pressed={here} disabled={!legal && !here} onClick={() => { if (legal) onMove(); }}>
      {here && <span className="check">✓</span>}
      <GameCard defId={id} lang={lang} size="map-mini" />
      <span className="loc-note">
        {!place?.inPlay && (lang === "en" ? "Not in play" : "尚未入场")}
        {place?.inPlay && !place.revealed && (lang === "en" ? "Unrevealed" : "未揭示")}
        {place?.inPlay && <GameToken kind="clue" count={place.clues} lang={lang} />}
        {enemies.map((enemy) => <em key={enemy.iid}>{show(cardDef(enemy).name)}</em>)}
      </span>
    </button>
  );
}

function CardFace({ defId, lang, selected, legal, dragId, fan, onDragBegin, onClick, onZoom }: { defId: string; lang: LangMode; selected?: boolean; legal?: boolean; dragId?: string; fan?: number; onDragBegin?: (point: { x: number; y: number; sx: number; sy: number }) => void; onClick?: () => void; onZoom?: (code: string | null) => void }) {
  const def = mustCard(defId);
  const traits = traitLine(def.traits, lang);
  const name = lang === "en" ? def.name.en : def.name.zh;
  const text = lang === "en" ? def.text.en : def.text.zh;
  const icons = Object.entries(def.icons).flatMap(([skill, count]) => Array.from({ length: count ?? 0 }, () => skill));
  return (
    <article
      className={`playing-card ${def.faction} is-${def.type} ${selected ? "selected" : ""} ${legal ? "legal" : ""}`}
      style={fan !== undefined ? { transform: `rotate(${fan}deg)` } : undefined}
      draggable={!!dragId}
      onDragStart={(event) => {
        if (!dragId) return;
        event.dataTransfer.setData("text/card", dragId);
        event.dataTransfer.effectAllowed = "move";
        const box = event.currentTarget.getBoundingClientRect();
        onDragBegin?.({ x: event.clientX, y: event.clientY, sx: box.left + box.width / 2, sy: box.top + 24 });
      }}
      onClick={onClick}
      onMouseEnter={() => onZoom?.(defId)}
      onMouseLeave={() => onZoom?.(null)}
    >
      <div className="card-top">
        {def.cost !== undefined && <div className="cost">{def.cost}</div>}
        <div className="card-names"><div className={lang === "zh" ? "zh" : "en"}>{name}</div></div>
      </div>
      <div className="art-window">
        <CardImage code={defId} alt={name} />
      </div>
      <div className="type-line">{traits}</div>
      <div className="textbox"><span>{text}</span></div>
      {icons.length > 0 && <div className="skill-row">{icons.map((skill, index) => <span className="skill-pip" key={`${skill}-${index}`}>{pipLabel(skill, lang)}</span>)}</div>}
    </article>
  );
}

function CardInspect({ defId, lang, playLabel, onPlay, onClose }: {
  defId: string;
  lang: LangMode;
  playLabel: string | null;
  onPlay: () => void;
  onClose: () => void;
}) {
  return (
    <div className="overlay inspect-overlay" onClick={onClose}>
      <div className="inspect-sheet" onClick={(event) => event.stopPropagation()}>
        <GameCard defId={defId} lang={lang} size="zoom" />
        <div className="actions">
          {playLabel && <button className="primary" onClick={onPlay}>{playLabel}</button>}
          <button onClick={onClose}>{lang === "en" ? "Close" : "关闭"}</button>
        </div>
      </div>
    </div>
  );
}

function CardZoom({ code, lang, onLeave }: { code: string; lang: LangMode; onLeave: () => void }) {
  const def = mustCard(code);
  const name = lang === "en" ? def.name.en : def.name.zh;
  const text = lang === "en" ? def.text.en : def.text.zh;
  if (lang === "zh") {
    return (
      <div className="zoom-layer zh-zoom" onMouseLeave={onLeave}>
        <article className={`playing-card zoom-frame ${def.faction}`}>
          <div className="card-top"><div className="card-names"><div className="zh">{name}</div></div></div>
          <div className="art-window tall"><CardImage code={code} alt={name} /></div>
          <div className="type-line">{traitLine(def.traits, lang)}</div>
          <div className="textbox open"><span className="zh">{text}</span></div>
        </article>
      </div>
    );
  }
  return (
    <div className="zoom-layer" onMouseLeave={onLeave}>
      <CardImage code={code} alt={name} className="zoom-card" />
      <div className="zoom-copy">
        <strong>{name}</strong>
        <p>{text}</p>
      </div>
    </div>
  );
}

function pipLabel(skill: string, lang: LangMode): string {
  const map: Record<string, [string, string]> = {
    willpower: ["Will", "意志"],
    intellect: ["Int", "智力"],
    combat: ["Com", "战斗"],
    agility: ["Agi", "敏捷"],
    wild: ["Wild", "万用"],
  };
  const pair = map[skill] ?? [skill, skill];
  return lang === "en" ? pair[0] : pair[1];
}

function ActionReadout({ remaining, budget, lang }: { remaining: number; budget?: number; lang: LangMode }) {
  const progress = actionProgress(remaining, budget);
  const label = lang === "en" ? "Actions" : "行动";
  return (
    <span className="token-pill action-readout" aria-label={`${label} ${progress.current}/${progress.max}`}>
      {label} {progress.current}/{progress.max}
    </span>
  );
}

function VitalReadout({ kind, remaining, max, lang }: { kind: "damage" | "horror"; remaining: number; max: number; lang: LangMode }) {
  const label = kind === "damage" ? (lang === "en" ? "Health" : "生命") : (lang === "en" ? "Sanity" : "理智");
  return (
    <span className={`vital-readout ${kind}`} aria-label={`${label} ${remaining}/${max}`}>
      <EngravedIcon name={kind} density="small" />
      <span className="vital-fraction"><span>{remaining}</span><span>/</span><span>{max}</span></span>
    </span>
  );
}

function StoryMark({ kind, count }: { kind: "doom" | "clue"; count: number }) {
  return (
    <span className="story-mark">
      <EngravedIcon name={kind} density="small" />
      <b>{count}</b>
    </span>
  );
}

function StoryCard({ id, kicker, mark, onOpen, lang }: { id: string; kicker: string; mark?: { kind: "doom" | "clue"; count: number }; onOpen: (id: string) => void; lang: LangMode }) {
  return (
    <div
      className={`panel ${kicker === "Act" || kicker === "场景" ? "act" : "agenda"}`}
      role="button"
      tabIndex={0}
      onClick={() => onOpen(id)}
      onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onOpen(id); } }}
    >
      <div className="kicker story-kicker">{kicker}{mark && <StoryMark kind={mark.kind} count={mark.count} />}</div>
      <GameCard defId={id} lang={lang} size="pile" />
    </div>
  );
}

function StoryReader({ id, lang, show, onClose }: { id: string; lang: LangMode; show: (t: L10n) => string; onClose: () => void }) {
  const def = mustCard(id);
  const zh = lang === "zh";
  const name = show(def.name);
  const kind = def.type === "act" ? (zh ? "场景" : "Act") : (zh ? "密谋" : "Agenda");
  return (
    <div className="overlay" onClick={onClose}>
      <div className="story-sheet" onClick={(event) => event.stopPropagation()}>
        <GameCard defId={id} lang={lang} size="zoom" />
        <div className="story-read">
          <div className="kicker">{kind}</div>
          <h2>{name}</h2>
          <p>{show(def.text)}</p>
          <button className="primary" onClick={onClose}>{zh ? "返回" : "Return"}</button>
        </div>
      </div>
    </div>
  );
}

function MiniCard({ inst, lang, span = 1 }: { inst: CardInst; lang: LangMode; span?: number }) {
  const def = cardDef(inst);
  return (
    <span className="enemy-chip slot-card" style={{ gridColumn: `span ${span}` }}>
      <CardImage code={inst.defId} alt="" />
      <span>
        {lang === "en" ? def.name.en : def.name.zh}{inst.exhausted ? " …" : ""}
        <span className="mini-tokens">
          {(inst.tokens.damage ?? 0) > 0 && <GameToken kind="damage" count={inst.tokens.damage ?? 0} lang={lang} />}
          {(inst.tokens.horror ?? 0) > 0 && <GameToken kind="horror" count={inst.tokens.horror ?? 0} lang={lang} />}
          {(inst.tokens.doom ?? 0) > 0 && <GameToken kind="doom" count={inst.tokens.doom ?? 0} lang={lang} />}
        </span>
      </span>
    </span>
  );
}

function Upgrade({ lang, show, campaign, onSave }: { lang: LangMode; show: (t: L10n) => string; campaign: CampaignState; onSave: (c: CampaignState) => void }) {
  const [deck, setDeck] = useState<SlotLine[]>(campaign.deck);
  const pool = useMemo(() => collection().filter((card) => card.level !== undefined || card.story), []);
  const quote = upgradeCost(campaign.deck, deck, campaign.investigatorId);
  function change(id: string, delta: number) {
    const next = deck.map((line) => ({ ...line }));
    const line = next.find((item) => item.id === id);
    if (line) line.count = Math.max(0, line.count + delta);
    else if (delta > 0) next.push({ id, count: delta });
    setDeck(next.filter((item) => item.count > 0));
  }
  return (
    <main className="setup">
      <h2>{lang === "en" ? "Between scenarios" : "冒险之间"}</h2>
      <p>{lang === "en" ? `Unspent experience ${campaign.unspentXp}. This purchase costs ${quote.cost}.` : `未花费经验 ${campaign.unspentXp}。此次购买花费 ${quote.cost}。`}</p>
      <ul>
        {campaign.log.map((entry) => <li key={entry.id}>{show(entry.label)}</li>)}
      </ul>
      {campaign.storyCards.map((id) => (
        <button key={id} onClick={() => change(id, deck.some((line) => line.id === id) ? -1 : 1)}>
          {deck.some((line) => line.id === id) ? (lang === "en" ? "Remove" : "移除") : (lang === "en" ? "Add" : "加入")} {show(mustCard(id).name)}
        </button>
      ))}
      <div className="hand">
        {pool.filter((card) => (card.level ?? 0) > 0 && card.faction !== "mythos").slice(0, 18).map((card) => (
          <CardFace key={card.id} defId={card.id} lang={lang} onClick={() => change(card.id, 1)} />
        ))}
      </div>
      {quote.issues.length > 0 && <ul className="issues">{quote.issues.map((issue) => <li key={issue.en}>{lang === "en" ? issue.en : issue.zh}</li>)}</ul>}
      <button className="primary" disabled={quote.issues.length > 0 || quote.cost > campaign.unspentXp} onClick={() => onSave({ ...campaign, deck, unspentXp: campaign.unspentXp - quote.cost, spentXp: campaign.spentXp + quote.cost })}>
        {lang === "en" ? "Spend experience and continue" : "花费经验并继续"}
      </button>
    </main>
  );
}

function RoadmapView({ lang, show, campaign, onHome }: { lang: LangMode; show: (t: L10n) => string; campaign: CampaignState; onHome: () => void }) {
  return (
    <main className="setup">
      <h2>{campaign.status === "won" ? (lang === "en" ? "The campaign is over" : "剧本结束") : lang === "en" ? "What is still on the table" : "牌桌上还剩什么"}</h2>
      <p>{lang === "en" ? `Trauma ${campaign.physicalTrauma} physical / ${campaign.mentalTrauma} mental. Experience left: ${campaign.unspentXp}.` : `创伤：肉体 ${campaign.physicalTrauma} / 精神 ${campaign.mentalTrauma}。剩余经验 ${campaign.unspentXp}。`}</p>
      {ROADMAP.map((scenario) => (
        <article key={scenario.id} className="plaque">
          <h3>{show(scenario.name)} · {scenario.status === "playable" ? (lang === "en" ? "playable" : "可玩") : (lang === "en" ? "structured, not finished" : "已搭好结构，尚未完成")}</h3>
          <ul>{scenario.remaining.map((item) => <li key={item.en}>{show(item)}</li>)}</ul>
        </article>
      ))}
      <button onClick={onHome}>{lang === "en" ? "Back to the title" : "回到标题"}</button>
    </main>
  );
}

function Sigil() {
  return (
    <svg className="sigil" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="22" fill="none" stroke="#e0c27a" strokeWidth="1.5" />
      <circle cx="32" cy="32" r="6" fill="#9c3144" />
      <path d="M32 8 v8 M32 48 v8 M8 32 h8 M48 32 h8" stroke="#e0c27a" strokeWidth="1.4" />
    </svg>
  );
}

function phaseLabel(phase: GameState["phase"], lang: LangMode): string {
  const map: Record<GameState["phase"], L10n> = {
    mulligan: { en: "Opening hand", zh: "起始手牌" },
    mythos: { en: "Mythos", zh: "神话阶段" },
    investigation: { en: "Investigation", zh: "调查阶段" },
    enemy: { en: "Enemy", zh: "敌人阶段" },
    upkeep: { en: "Upkeep", zh: "维持阶段" },
    roundEnd: { en: "End of round", zh: "轮末" },
    resolution: { en: "Resolution", zh: "结局" },
  };
  return lang === "en" ? map[phase].en : map[phase].zh;
}

function skillName(skill: "willpower" | "intellect" | "combat" | "agility", lang: LangMode): string {
  const map = {
    willpower: { en: "Willpower", zh: "意志" },
    intellect: { en: "Intellect", zh: "智力" },
    combat: { en: "Combat", zh: "战斗" },
    agility: { en: "Agility", zh: "敏捷" },
  };
  return lang === "en" ? map[skill].en : map[skill].zh;
}

function commandKey(action: LegalAction): string {
  return JSON.stringify(action.command);
}
