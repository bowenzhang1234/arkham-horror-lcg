import { publicPath } from "../basePath.ts";
import { Card, ICON_IDS, ChaosCoin, EngravedIcon, LegacySketch, type IconId } from "../cards-ui/index.ts";
import { referenceBag } from "../engine/chaos.ts";
import { studioCards } from "./catalog.ts";

const LABELS: Record<IconId, string> = {
  willpower: "Willpower",
  intellect: "Intellect",
  combat: "Combat",
  agility: "Agility",
  wild: "Wild",
  elderSign: "Elder sign",
  health: "Health",
  sanity: "Sanity",
  action: "Action",
  reaction: "Reaction",
  fast: "Free",
  hand: "Hand",
  arcane: "Arcane",
  accessory: "Accessory",
  body: "Body",
  ally: "Ally",
  tome: "Tome",
  guardian: "Guardian",
  seeker: "Seeker",
  rogue: "Rogue",
  mystic: "Mystic",
  survivor: "Survivor",
  doom: "Doom",
  clue: "Clue",
  resource: "Resource",
  ammo: "Ammo",
  charge: "Charge",
  secret: "Secret",
  supply: "Supply",
  skull: "Skull",
  cultist: "Cultist",
  tablet: "Tablet",
  elderThing: "Elder thing",
  autofail: "Auto-fail",
};

const SAMPLE: IconId[] = ["willpower", "intellect", "combat", "agility", "wild", "elderSign", "health", "sanity", "skull", "autofail"];
const REALISTIC: { name: IconId | "cost_badge" | "damage" | "horror"; label: string }[] = [
  { name: "willpower", label: "Willpower" },
  { name: "intellect", label: "Intellect" },
  { name: "combat", label: "Combat" },
  { name: "agility", label: "Agility" },
  { name: "health", label: "Health" },
  { name: "sanity", label: "Sanity" },
  { name: "skull", label: "Skull" },
  { name: "autofail", label: "Auto-fail" },
  { name: "cost_badge", label: "Cost" },
  { name: "resource", label: "Resource" },
  { name: "hand", label: "Hand" },
  { name: "arcane", label: "Arcane" },
  { name: "ally", label: "Ally" },
  { name: "body", label: "Body" },
  { name: "accessory", label: "Accessory" },
  { name: "ammo", label: "Ammo" },
  { name: "charge", label: "Charges" },
  { name: "wild", label: "Wild" },
  { name: "cultist", label: "Cultist" },
  { name: "tablet", label: "Tablet" },
  { name: "elderSign", label: "Elder sign" },
  { name: "reaction", label: "Reaction" },
  { name: "action", label: "Action" },
  { name: "fast", label: "Free" },
  { name: "doom", label: "Doom" },
  { name: "clue", label: "Clue" },
  { name: "damage", label: "Damage" },
  { name: "horror", label: "Horror" },
];
const ZOOM = ["01004", "01001", "01016", "01018", "01060"];
const HAND = ["01004", "01001", "01016", "01090", "01060"];
const HEROES = ["01001", "01002", "01003", "01004", "01005"];

export function IconCompare() {
  const cards = studioCards("zh");
  const cardsEn = studioCards("en");
  const pick = (id: string) => cards.find((card) => card.id === id)!;
  const pickEn = (id: string) => cardsEn.find((card) => card.id === id)!;
  const faces = referenceBag("standard", ["elderThing"]);
  return (
    <div className="icon-page">
      <header>
        <div>
          <p className="kicker">Realistic · painted coins</p>
          <h1>写实图标</h1>
          <p>手绘硬币。放大和工作室用 256，牌面文字和手牌用 64。</p>
        </div>
        <a href={publicPath("/studio.html")}>返回卡牌</a>
      </header>

      <h2>写实全套</h2>
      <div className="sheet-large" id="realistic-sheet">
        {REALISTIC.map((icon) => (
          <figure key={icon.name}>
            <EngravedIcon name={icon.name} value={icon.name === "cost_badge" ? 4 : undefined} density="detail" />
            <figcaption>{icon.label}</figcaption>
          </figure>
        ))}
      </div>

      <h2>四个技能</h2>
      <div className="focus-row" id="skills-focus">
        {(["willpower", "intellect", "combat", "agility"] as const).map((id) => (
          <figure key={id}>
            <EngravedIcon name={id} density="detail" />
            <figcaption>{LABELS[id]}</figcaption>
          </figure>
        ))}
      </div>
      <h2>生命与理智</h2>
      <div className="focus-row" id="vitals-focus">
        {(["health", "sanity"] as const).map((id) => (
          <figure key={id}>
            <span className="lg"><EngravedIcon name={id} density="detail" /></span>
            <span className="sm"><EngravedIcon name={id} density="small" /></span>
            <figcaption>{LABELS[id]}</figcaption>
          </figure>
        ))}
      </div>

      <h2>大尺寸</h2>
      <div className="sheet-large" id="sheet-large">
        {ICON_IDS.map((id) => (
          <figure key={id}>
            <EngravedIcon name={id} density="detail" />
            <figcaption>{LABELS[id]}</figcaption>
          </figure>
        ))}
      </div>

      <h2>带数字的徽章</h2>
      <div className="badge-row" id="badge-row">
        <EngravedIcon name="willpower" value={5} />
        <EngravedIcon name="intellect" value={2} />
        <EngravedIcon name="combat" value={4} />
        <EngravedIcon name="agility" value={3} />
        <EngravedIcon name="health" value={7} />
        <EngravedIcon name="sanity" value={8} />
        <EngravedIcon name="cost_badge" value={4} density="detail" />
        <EngravedIcon name="resource" density="detail" />
        <EngravedIcon name="doom" value={3} />
        <EngravedIcon name="clue" value={2} />
      </div>

      <h2>20px 辨认</h2>
      <div className="sheet-small" id="sheet-small">
        {ICON_IDS.map((id) => (
          <figure key={id}>
            <EngravedIcon name={id} density="small" />
            <figcaption>{LABELS[id]}</figcaption>
          </figure>
        ))}
      </div>

      <h2>之前 / 现在</h2>
      <div className="before-after" id="before-after">
        <section>
          <h3>之前 · 线稿</h3>
          <div>
            {SAMPLE.map((id) => (
              <figure key={id}>
                <LegacySketch name={id} />
                <figcaption>{LABELS[id]}</figcaption>
              </figure>
            ))}
          </div>
        </section>
        <section>
          <h3>现在 · 铸币</h3>
          <div>
            {SAMPLE.map((id) => (
              <figure key={id}>
                <EngravedIcon name={id} density="detail" />
                <figcaption>{LABELS[id]}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      </div>

      <h2>五位调查员 · 放大</h2>
      <div className="hero-row" id="heroes-zoom-zh">
        {HEROES.map((id) => <Card key={id} card={pick(id)} lang="zh" size="zoom" theme="engraving" />)}
      </div>
      <h2>Five investigators · zoom</h2>
      <div className="hero-row" id="heroes-zoom-en">
        {HEROES.map((id) => <Card key={id} card={pickEn(id)} lang="en" size="zoom" theme="engraving" />)}
      </div>
      <h2>五位调查员 · 手牌</h2>
      <div className="hero-row" id="heroes-hand-zh">
        {HEROES.map((id) => <Card key={id} card={pick(id)} lang="zh" size="hand" theme="engraving" />)}
      </div>
      <h2>Five investigators · hand</h2>
      <div className="hero-row" id="heroes-hand-en">
        {HEROES.map((id) => <Card key={id} card={pickEn(id)} lang="en" size="hand" theme="engraving" />)}
      </div>

      <h2>艾格尼丝与手枪</h2>
      <div className="zoom-board" id="zoom-pair">
        <Card card={pick("01004")} lang="zh" size="zoom" theme="engraving" />
        <Card card={pick("01016")} lang="zh" size="zoom" theme="engraving" />
      </div>
      <h2>放大卡面</h2>
      <div className="zoom-board" id="zoom-cards">
        {ZOOM.map((id) => <Card key={id} card={pick(id)} lang="zh" size="zoom" theme="engraving" />)}
      </div>

      <h2>手牌尺寸</h2>
      <div className="hand-row" id="hand-row">
        {HAND.map((id) => <Card key={id} card={pick(id)} lang="zh" size="hand" theme="engraving" />)}
      </div>

      <h2>混乱袋</h2>
      <div className="chaos-row" id="chaos-row">
        {faces.map((face) => (
          <figure key={`${face.kind}-${face.value}`}>
            <ChaosCoin kind={face.kind} value={face.value} label={face.kind} density="detail" />
            <figcaption>×{face.count}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
