export type Skill = "willpower" | "intellect" | "combat" | "agility";
export type Faction =
  | "guardian"
  | "seeker"
  | "rogue"
  | "mystic"
  | "survivor"
  | "neutral"
  | "mythos";
export type Difficulty = "easy" | "standard" | "hard" | "expert";
export type LangMode = "zh" | "en";
export type CardType =
  | "investigator"
  | "asset"
  | "event"
  | "skill"
  | "enemy"
  | "treachery"
  | "location"
  | "agenda"
  | "act"
  | "scenario";
export type Slot = "hand" | "arcane" | "accessory" | "body" | "ally" | "tarot";
export type TokenKind =
  | "number"
  | "skull"
  | "cultist"
  | "tablet"
  | "elderThing"
  | "autofail"
  | "elderSign";
export type Phase =
  | "mulligan"
  | "mythos"
  | "investigation"
  | "enemy"
  | "upkeep"
  | "roundEnd"
  | "resolution";

export interface L10n {
  en: string;
  zh: string;
}

export interface ChaosToken {
  id: string;
  kind: TokenKind;
  value: number;
}

export interface FightSpec {
  skill?: Skill;
  skillBonus?: number;
  /** Used instead of skillBonus when the location has at least one clue. */
  skillBonusWithClues?: number;
  damageBonus?: number;
  /** Added only when this enemy is the only one engaged with you. */
  damageBonusIfAlone?: number;
  succeedBy?: { margin: number; damage: number };
  horrorOnBadSymbol?: number;
  discardOnSkullOrAutofail?: boolean;
  /** Replace base damage with the success margin, clamped. */
  marginDamage?: { min: number; max: number };
  spendUses?: number;
}

export type Trigger =
  | "afterDefeatEnemy"
  | "afterHorrorPlaced"
  | "revealChaosToken"
  | "enemyAttacks"
  | "afterFail"
  | "wouldFail"
  | "afterSuccessInvestigate"
  | "afterEvade"
  | "afterPlaySpell"
  | "wouldDiscover"
  | "assetDamagedByAttack"
  | "endOfYourTurn"
  | "successfulMonsterAttack"
  | "enterLocation";

export interface Ability {
  id: string;
  kind: "action" | "fast" | "reaction" | "forced" | "revelation" | "parley" | "resign";
  trigger?: Trigger;
  limit?: { per: "round" | "turn" | "phase" | "test" | "game"; n: number };
  exhaust?: boolean;
  discard?: boolean;
  resources?: number;
  spendUses?: number;
  extraActionCost?: number;
  tomeOnly?: boolean;
  label: L10n;
  /** Effect id in the effect library, or "fight" / "investigate" / "evade" / "test". */
  effect: string;
  params?: Record<string, string | number | boolean>;
  fight?: FightSpec;
  test?: {
    skill: Skill;
    difficulty: number;
    failPerPoint?: "damage" | "horror";
    successEffect?: string;
    failEffect?: string;
  };
}

export interface CardDef {
  id: string;
  name: L10n;
  subname?: L10n;
  type: CardType;
  faction: Faction;
  level?: number;
  unique?: boolean;
  deckLimit: number;
  quantity: number;
  traits: string[];
  cost?: number;
  fast?: boolean;
  icons: Partial<Record<Skill | "wild", number>>;
  slots: Slot[];
  /** How many hand slots this asset occupies. */
  hands?: number;
  health?: number;
  sanity?: number;
  keywords: string[];
  text: L10n;
  victory?: number;
  uses?: { type: string; amount: number };
  encounterSet?: string;
  spawn?: string;
  basicWeakness?: boolean;
  signature?: boolean;
  story?: boolean;
  countsTowardDeckSize: boolean;
  permanent?: boolean;
  deckOnly?: string;
  investigator?: {
    skills: Record<Skill, number>;
    health: number;
    sanity: number;
    deckSize: number;
    options: { factions: Faction[]; min: number; max: number }[];
    required: string[];
    elder: "clues" | "horror" | "skids" | "daisy" | "wendy";
    tomeAction?: boolean;
    paidAction?: boolean;
  };
  enemy?: {
    fight: number;
    evade: number;
    health: number;
    perInvestigator?: boolean;
    damage: number;
    horror: number;
    prey?: "highestCombat" | "lowestHealth" | "bearer";
  };
  location?: {
    shroud: number;
    clues: number;
    perInvestigator: boolean;
    victory?: number;
    connections: string[];
    blockedUntilRevealed?: boolean;
  };
  agendaDoom?: number;
  actClues?: number;
  abilities: Ability[];
  /** Constant modifiers while in play. */
  constants?: ConstantMod[];
  /** Maximum copies that may be committed to one test. */
  commitMax?: number;
}

export interface ConstantMod {
  skill?: Skill | "all";
  amount?: number;
  whileInvestigating?: boolean;
  extraAction?: boolean;
  extraHandForTrait?: { trait: string; n: number };
  extraSlot?: Slot;
  blankInvestigator?: boolean;
  cannotPlay?: boolean;
  actionTax?: boolean;
  elderIsAutofail?: boolean;
  playTopEvent?: boolean;
  eventsToDeck?: boolean;
  /** Reduce the resource cost of Ally assets played at this location. */
  allyDiscount?: number;
}

export interface CardInst {
  iid: string;
  defId: string;
  exhausted: boolean;
  tokens: Record<string, number>;
  controller?: string;
  locationId?: string;
  attachedTo?: string;
  revealed: boolean;
  side: "front" | "back";
}

export interface InvState {
  id: string;
  damage: number;
  horror: number;
  resources: number;
  clues: number;
  actions: number;
  /** Actions granted this turn, including bonuses. Remaining actions live in `actions`. */
  actionBudget?: number;
  locationId: string;
  deck: string[];
  hand: string[];
  discard: string[];
  play: string[];
  threat: string[];
  engaged: string[];
  defeated: false | "damage" | "horror";
  resigned: boolean;
  killed: boolean;
  tomeAction: boolean;
  limits: Record<string, number>;
  mods: { skill: Skill | "all"; amount: number; until: "test" | "phase" | "round"; id: string }[];
  flags: Record<string, number>;
  /** Intellect may replace combat and agility until end of round. */
  mindOverMatter: boolean;
}

export interface SkillTestState {
  id: string;
  investigatorId: string;
  skill: Skill;
  difficulty: number;
  base: number;
  committed: string[];
  token?: ChaosToken;
  extraToken?: ChaosToken;
  modifier: number;
  success?: boolean;
  margin: number;
  context: TestContext;
  step: "commit" | "revealed" | "wouldFail" | "done";
  damage: number;
  horrorOnFail: number;
  sourceIid?: string;
  autoSuccess: boolean;
}

export interface TestContext {
  kind: "investigate" | "fight" | "evade" | "treachery" | "parley" | "ability";
  enemyIid?: string;
  locationId?: string;
  shroudMod?: number;
  sourceDef?: string;
  onSuccess?: string;
  onFail?: string;
  failPerPoint?: "damage" | "horror";
  insteadResources?: number;
  extraClues?: number;
  horrorOnBad?: number;
  discardSourceOnBad?: boolean;
  bonus?: number;
  marginDamage?: { min: number; max: number };
}

export interface PendingChoice {
  id: string;
  prompt: L10n;
  options: { id: string; label: L10n }[];
}

export interface ReactionOffer {
  id: string;
  label: L10n;
  cardIid?: string;
  abilityIndex?: number;
}

export interface LogEntry {
  id: number;
  en: string;
  zh: string;
  tone: "info" | "good" | "bad" | "mythos" | "test";
}

export interface GameState {
  seed: number;
  rng: number;
  campaignId: string;
  scenarioId: string;
  difficulty: Difficulty;
  round: number;
  phase: Phase;
  leadId: string;
  activeId: string;
  investigators: Record<string, InvState>;
  order: string[];
  cards: Record<string, CardInst>;
  locations: Record<string, { defId: string; clues: number; inPlay: boolean; revealed: boolean }>;
  layout: string[][];
  agenda: string[];
  agendaIndex: number;
  doom: number;
  act: string[];
  actIndex: number;
  encounterDeck: string[];
  encounterDiscard: string[];
  victory: string[];
  setAside: string[];
  removed: string[];
  sideDecks: Record<string, string[]>;
  chaosBag: ChaosToken[];
  skillTest: SkillTestState | null;
  pending: PendingChoice | null;
  reactions: ReactionOffer[];
  reactionTrigger?: Trigger;
  log: LogEntry[];
  nextId: number;
  flags: Record<string, string | number | boolean>;
  tokenQueue: TokenKind[];
  resolution: ResolutionResult | null;
  drawQueue: string[];
  continuing: "none" | "afterTest" | "afterChoice" | "enemyPhase" | "upkeep" | "roundEnd" | "mythos";
  soak: null | { investigatorId: string; damage: number; horror: number; attacker?: string };
  attackQueue: { enemyIid: string; investigatorId: string; kind: "aoo" | "phase" | "retaliate" }[];
  queuedAction: Command | null;
  autoAssign: "ask" | "investigator";
  rules: L10n;
  scenarioName: L10n;
  locationNames: Record<string, L10n>;
  /** Campaign-log ids carried into this scenario. */
  campaignNotes: string[];
  campaignValues: Record<string, string>;
  /** Enemy definition id -> location to spawn at instead of the card's printed spawn. */
  spawnRedirect: Record<string, string>;
}

export interface ResolutionResult {
  id: string;
  title: L10n;
  body: L10n;
  xp: number;
  physicalTrauma: number;
  mentalTrauma: number;
  logEntries: { id: string; label: L10n; value?: string }[];
  crossOut: string[];
  storyCard?: string;
  killed: boolean;
  campaignOver?: "win" | "loss";
  bonusXpNote: L10n;
}

export interface CampaignLogEntry {
  id: string;
  label: L10n;
  value?: string;
}

export interface CampaignState {
  version: 1;
  difficulty: Difficulty;
  investigatorId: string;
  deck: { id: string; count: number }[];
  physicalTrauma: number;
  mentalTrauma: number;
  unspentXp: number;
  spentXp: number;
  log: CampaignLogEntry[];
  storyCards: string[];
  scenarioIndex: number;
  extraTokens: TokenKind[];
  status: "ongoing" | "won" | "lost";
  history: { scenarioId: string; resolution: string; xp: number }[];
}

export interface Command {
  type: string;
  ids?: string[];
  id?: string;
  locationId?: string;
  enemyIid?: string;
  cardIid?: string;
  abilityIndex?: number;
  optionId?: string;
  assetIid?: string | null;
}

export interface DeckIssue {
  en: string;
  zh: string;
}

export interface ScenarioHooks {
  id: string;
  name: L10n;
  intro: L10n;
  rules: L10n;
  layout: string[][];
  sets: string[];
  agendas: string[];
  acts: string[];
  setup: (state: GameState) => void;
  tokenModifier: (
    state: GameState,
    kind: TokenKind,
    investigatorId: string,
  ) => { modifier: number; revealAnother?: boolean };
  afterToken: (state: GameState, kind: TokenKind, investigatorId: string, success: boolean) => void;
  onAgenda: (state: GameState, agendaId: string) => void;
  onAct: (state: GameState, actId: string) => void;
  canSpendAct: (state: GameState) => { ok: boolean; cost: number; window: "turn" | "roundEnd" };
  endOfEnemy?: (state: GameState) => void;
  endOfRound?: (state: GameState) => void;
  onEnter?: (state: GameState, investigatorId: string, locationId: string) => void;
  onEnemyDefeated?: (state: GameState, enemyIid: string) => void;
  /** Scenario-specific action identified by ability.effect. */
  onAbility?: (state: GameState, effect: string, investigatorId: string) => void;
}
