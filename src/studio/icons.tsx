import { Card, ICON_IDS, ICON_THEMES, ThemeIcon, IconThemeProvider, type IconId, type IconThemeName } from "../cards-ui/index.ts";
import { studioCards } from "./catalog.ts";

const PROPOSALS = ["engraving", "flat", "deco"] as const;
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
  fast: "Free action",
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

export function IconCompare() {
  const cards = studioCards("zh");
  const agnes = cards.find((card) => card.id === "01004")!;
  const gun = cards.find((card) => card.id === "01016")!;
  return (
    <div className="icon-page">
      <header>
        <div>
          <p className="kicker">Icon proposals</p>
          <h1>三套原创图标</h1>
          <p>牌桌仍用现在的图标。选定一套之前不会替换。</p>
        </div>
        <a href="/studio.html">返回卡牌</a>
      </header>
      <div className="icon-columns">
        {PROPOSALS.map((theme) => (
          <section key={theme} className={`icon-set icon-set-${theme}`}>
            <h2>{ICON_THEMES[theme].label}</h2>
            <div className="icon-grid">
              {ICON_IDS.map((id) => (
                <figure key={id}>
                  <IconThemeProvider theme={theme}>
                    <span className="icon-lg"><ThemeIcon name={id} /></span>
                    <span className="icon-sm"><ThemeIcon name={id} /></span>
                  </IconThemeProvider>
                  <figcaption>{LABELS[id]}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        ))}
      </div>
      <h2>卡面试用</h2>
      <div className="icon-cards">
        {PROPOSALS.map((theme) => (
          <div key={theme} className="icon-pair">
            <h3>{ICON_THEMES[theme].label}</h3>
            <Card card={agnes} lang="zh" size="zoom" theme={theme as IconThemeName} />
            <Card card={gun} lang="zh" size="zoom" theme={theme as IconThemeName} />
          </div>
        ))}
      </div>
    </div>
  );
}
