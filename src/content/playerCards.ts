import { registerCard } from "../engine/registry.ts";
import { act, card, icons, tx, GUARDIAN, MYSTIC, NEUTRAL, ROGUE, SEEKER, SURVIVOR } from "./build.ts";

const fight = (id: string, labelEn: string, labelZh: string, extra: Parameters<typeof act>[4] = {}) =>
  act(id, "action", "fight", tx(labelEn, labelZh), extra);

export function registerPlayerCards(): void {
  const add = registerCard;

  add(card({
    id: "01006", type: "asset", faction: NEUTRAL, unique: true, signature: true, cost: 3, deckOnly: "01001",
    slots: ["hand"], icons: icons(["combat", 1], ["agility", 1], ["wild", 1]),
    uses: { type: "ammo", amount: 4 },
    text: tx("Roland's revolver. Spend 1 ammo: Fight, +1 combat (+3 if the location still has clues) and +1 damage.", "罗兰的左轮。花费1发子弹：攻击，战斗+1（地点上仍有线索则为+3），伤害+1。"),
    abilities: [fight("01006", "Spend 1 ammo: Fight", "花费1发子弹：攻击", { spendUses: 1, fight: { skillBonus: 1, skillBonusWithClues: 3, damageBonus: 1 } })],
  }));
  add(card({
    id: "01007", type: "treachery", faction: NEUTRAL, signature: true, deckOnly: "01001",
    text: tx("Revelation: Cover Up enters your threat area with 3 clues. Clues you would discover are removed from it instead. If any remain when the scenario ends, take 1 mental trauma.", "显现：掩盖罪证进入威胁区并带有3个线索。你将发现的线索改为从它上面移除。冒险结束时若仍有线索，承受1点精神创伤。"),
    abilities: [act("01007", "revelation", "threat", tx("Cover Up", "掩盖罪证"), { effect: "threat", params: { clues: 3 } }), act("01007", "reaction", "coverUp", tx("Cover Up", "掩盖罪证"), { effect: "coverUp", trigger: "wouldDiscover" })],
  }));
  add(card({
    id: "01008", type: "asset", faction: NEUTRAL, signature: true, cost: 2, deckOnly: "01002", icons: icons(["willpower", 1], ["intellect", 1], ["wild", 1]),
    text: tx("Two extra hand slots that can only hold Tomes.", "两个额外手部槽位，只能装备书籍。"),
    constants: [{ extraHandForTrait: { trait: "Tome", n: 2 } }],
  }));
  add(card({
    id: "01009", type: "asset", faction: NEUTRAL, signature: true, deckOnly: "01002", slots: ["hand"],
    text: tx("Revelation: the book enters your threat area with 3 horror and cannot leave while horror remains. Elder Signs you reveal become autofails. Action: move 1 horror from the book onto Daisy; discard it when the last horror moves.", "显现：这本书进入威胁区并带有3点恐惧，恐惧未清完不能离场。你揭示的远古印记改为自动失败。行动：把1点恐惧移到黛西身上；恐惧清空后弃掉它。"),
    constants: [{ elderIsAutofail: true }],
    abilities: [act("01009", "revelation", "threat", tx("The Necronomicon", "死灵之书"), { params: { horror: 3 } })],
  }));
  add(card({
    id: "01010", type: "event", faction: NEUTRAL, signature: true, cost: 1, fast: true, deckOnly: "01003", icons: icons(["intellect", 1], ["agility", 1], ["wild", 2]),
    text: tx("Fast, after your turn begins. Non-Elite enemies cannot attack you for the rest of the round.", "快速，在你的回合开始后打出。本轮内非精英敌人不能攻击你。"),
    abilities: [act("01010", "fast", "custom", tx("On the Lam", "在逃"), { params: { id: "onTheLam" } })],
  }));
  add(card({
    id: "01011", type: "treachery", faction: NEUTRAL, signature: true, deckOnly: "01003",
    text: tx("Revelation: Hospital Debts enters your threat area. Fast, twice a round: move 1 resource onto it. If it has fewer than 6 when the scenario ends, earn 2 fewer experience.", "显现：医院债务进入威胁区。快速，每轮两次：把1资源移到它上面。冒险结束时若不足6资源，本次少得2点经验。"),
    abilities: [act("01011", "revelation", "threat", tx("Hospital Debts", "医院债务")), act("01011", "fast", "custom", tx("Pay 1 toward the debt", "偿还1点债务"), { limit: { per: "round", n: 2 }, params: { id: "payDebt" } })],
  }));
  add(card({
    id: "01012", type: "asset", faction: NEUTRAL, signature: true, cost: 3, deckOnly: "01004", slots: ["accessory"], icons: icons(["willpower", 1], ["combat", 1], ["wild", 1]),
    text: tx("After you play a Spell, draw 1 card.", "你打出法术后，抽1张牌。"),
    abilities: [act("01012", "reaction", "draw", tx("Spell played: draw 1", "打出法术：抽1张"), { trigger: "afterPlaySpell", params: { n: 1 } })],
  }));
  add(card({
    id: "01013", type: "event", faction: NEUTRAL, signature: true, cost: 2, deckOnly: "01004",
    text: tx("Place 1 doom on the agenda (it may advance). Forced: if this is still in your hand at the end of your turn, take 2 horror.", "在当前密谋上放置1个毁灭（可能因此推进）。强制：若你的回合结束时它仍在手牌，受到2点恐惧。"),
    abilities: [act("01013", "action", "doom", tx("Play: place 1 doom", "打出：放置1毁灭"), { params: { n: 1 } })],
  }));
  add(card({
    id: "01014", type: "asset", faction: NEUTRAL, signature: true, cost: 2, deckOnly: "01005", slots: ["accessory"], icons: icons(["wild", 2]),
    text: tx("You may play the top event of your discard pile. Events you play or discard are put on the bottom of your deck instead.", "你可以把弃牌堆顶的事件当作在手牌中打出。你打出或弃掉的事件改为放到牌库底。"),
    constants: [{ playTopEvent: true, eventsToDeck: true }],
  }));
  add(card({
    id: "01015", type: "treachery", faction: NEUTRAL, signature: true, deckOnly: "01005",
    text: tx("Revelation: take 2 direct horror and exile your discard pile.", "显现：受到2点直接恐惧，并将弃牌堆移出游戏。"),
    abilities: [act("01015", "revelation", "custom", tx("Abandoned and Alone", "被抛弃与孤独"), { params: { id: "abandoned" } })],
  }));

  add(card({
    id: "01016", type: "asset", faction: GUARDIAN, level: 0, cost: 4, slots: ["hand"], icons: icons(["agility", 1]), uses: { type: "ammo", amount: 4 },
    text: tx("Spend 1 ammo: Fight. +1 combat and +1 damage.", "花费1发子弹：攻击。战斗+1，伤害+1。"),
    abilities: [fight("01016", "Spend 1 ammo: Fight", "花费1发子弹：攻击", { spendUses: 1, fight: { skillBonus: 1, damageBonus: 1 } })],
  }));
  add(card({
    id: "01017", type: "asset", faction: GUARDIAN, level: 0, cost: 2, icons: icons(["willpower", 1], ["combat", 1]),
    text: tx("Fast: spend 1 resource for +1 willpower or +1 combat on this test.", "快速：花费1资源，本次检定意志+1或战斗+1。"),
    abilities: [
      act("01017w", "fast", "boost", tx("+1 willpower", "意志+1"), { resources: 1, params: { skill: "willpower", n: 1 } }),
      act("01017c", "fast", "boost", tx("+1 combat", "战斗+1"), { resources: 1, params: { skill: "combat", n: 1 } }),
    ],
  }));
  add(card({
    id: "01018", type: "asset", faction: GUARDIAN, level: 0, cost: 4, slots: ["ally"], health: 2, sanity: 2, icons: icons(["combat", 1]),
    text: tx("+1 combat. Fast: discard the cop to deal 1 damage to an enemy here.", "战斗+1。快速：弃掉警员，对所在地点的一名敌人造成1点伤害。"),
    constants: [{ skill: "combat", amount: 1 }],
    abilities: [act("01018", "fast", "damageEnemy", tx("Discard: 1 damage", "弃掉：造成1点伤害"), { discard: true, params: { n: 1 } })],
  }));
  add(card({
    id: "01019", type: "asset", faction: GUARDIAN, level: 0, cost: 2, icons: icons(["willpower", 1]), uses: { type: "supply", amount: 3 },
    text: tx("Spend 1 supply: heal 1 damage or 1 horror. Discard this if it runs out.", "花费1份补给：治疗1点伤害或1点恐惧。补给用尽则弃掉。"),
    abilities: [
      act("01019d", "action", "heal", tx("Heal 1 damage", "治疗1点伤害"), { spendUses: 1, params: { damage: 1 } }),
      act("01019h", "action", "heal", tx("Heal 1 horror", "治疗1点恐惧"), { spendUses: 1, params: { horror: 1 } }),
      act("01019e", "forced", "discardIfEmpty", tx("Discard if empty", "用尽则弃掉")),
    ],
  }));
  add(card({
    id: "01020", type: "asset", faction: GUARDIAN, level: 0, cost: 3, slots: ["hand"], icons: icons(["combat", 1]),
    text: tx("Fight. +1 combat. +1 damage if this is the only enemy engaged with you.", "攻击。战斗+1。若这是唯一与你交战的敌人，伤害+1。"),
    abilities: [fight("01020", "Fight", "攻击", { fight: { skillBonus: 1, damageBonusIfAlone: 1 } })],
  }));
  add(card({
    id: "01021", type: "asset", faction: GUARDIAN, level: 0, cost: 3, slots: ["ally"], health: 3, sanity: 1, icons: icons(["combat", 1]),
    text: tx("When an attack assigns damage to the dog, it bites back for 1 damage.", "当攻击把伤害分配到狗身上时，它回咬1点伤害。"),
    abilities: [act("01021", "reaction", "damageEnemy", tx("Guard Dog bites", "护卫犬回咬"), { trigger: "assetDamagedByAttack", params: { n: 1 } })],
  }));
  add(card({
    id: "01022", type: "event", faction: GUARDIAN, level: 0, cost: 1, fast: true, icons: icons(["intellect", 2]),
    text: tx("Fast, after you defeat an enemy: discover 1 clue here.", "快速，在你击败敌人后：在此发现1个线索。"),
    abilities: [act("01022", "fast", "discover", tx("Evidence!", "证据！"), { params: { n: 1 } })],
  }));
  add(card({
    id: "01023", type: "event", faction: GUARDIAN, level: 0, cost: 1, fast: true, icons: icons(["willpower", 1], ["agility", 1]),
    text: tx("Fast, when an enemy attacks you: cancel that attack.", "快速，当敌人攻击你时：取消该次攻击。"),
    abilities: [act("01023", "fast", "cancelAttack", tx("Dodge the attack", "闪避这次攻击"), { trigger: "enemyAttacks" })],
  }));
  add(card({
    id: "01024", type: "event", faction: GUARDIAN, level: 0, cost: 5, icons: icons(["willpower", 1]),
    text: tx("Deal 3 damage to each enemy and investigator at your location.", "对你所在地点的每个敌人和调查员造成3点伤害。"),
    abilities: [act("01024", "action", "dynamite", tx("Dynamite Blast", "炸药爆破"))],
  }));
  add(card({
    id: "01025", type: "skill", faction: GUARDIAN, level: 0, icons: icons(["combat", 1]),
    text: tx("If this attack succeeds, it deals +1 damage.", "若这次攻击成功，伤害+1。"),
    abilities: [act("01025", "reaction", "extraDamage", tx("Vicious Blow", "凶狠一击"))],
  }));
  add(card({
    id: "01030", type: "asset", faction: SEEKER, level: 0, cost: 1, fast: true, slots: ["hand"], icons: icons(["intellect", 1]),
    text: tx("Fast. +1 intellect while you investigate.", "快速。调查时智力+1。"),
    constants: [{ skill: "intellect", amount: 1, whileInvestigating: true }],
  }));
  add(card({
    id: "01031", type: "asset", faction: SEEKER, level: 0, cost: 3, slots: ["hand"], icons: icons(["willpower", 1]),
    text: tx("Action, exhaust: look at the top 3 cards of a deck here and draw one of them. Shuffle the rest back.", "行动，横置：查看所在地点一名调查员牌库顶3张并抽走其中1张，其余洗回。"),
    abilities: [act("01031", "action", "searchTop", tx("Consult the book", "查阅旧书"), { exhaust: true, params: { n: 3 } })],
  }));
  add(card({
    id: "01032", type: "asset", faction: SEEKER, level: 0, cost: 2, slots: ["ally"], health: 1, sanity: 1, icons: icons(["agility", 1]),
    text: tx("When the librarian enters play, search your deck for a Tome and draw it.", "图书管理员入场时，从牌库找出一本著作并加入手牌。"),
    abilities: [act("01032", "revelation", "searchTome", tx("Find a Tome", "找出一本著作"))],
  }));
  add(card({
    id: "01033", type: "asset", faction: SEEKER, level: 0, cost: 4, unique: true, slots: ["ally"], health: 1, sanity: 2, icons: icons(["intellect", 1]),
    text: tx("+1 intellect. After you successfully investigate, gain 1 resource.", "智力+1。成功调查后获得1资源。"),
    constants: [{ skill: "intellect", amount: 1 }],
    abilities: [act("01033", "reaction", "resources", tx("Milan: gain 1 resource", "米兰：获得1资源"), { trigger: "afterSuccessInvestigate", params: { n: 1 } })],
  }));
  add(card({
    id: "01034", type: "asset", faction: SEEKER, level: 0, cost: 2, icons: icons(["intellect", 1], ["agility", 1]),
    text: tx("Fast: spend 1 resource for +1 intellect or +1 agility on this test.", "快速：花费1资源，本次检定智力+1或敏捷+1。"),
    abilities: [
      act("01034i", "fast", "boost", tx("+1 intellect", "智力+1"), { resources: 1, params: { skill: "intellect", n: 1 } }),
      act("01034a", "fast", "boost", tx("+1 agility", "敏捷+1"), { resources: 1, params: { skill: "agility", n: 1 } }),
    ],
  }));
  add(card({
    id: "01035", type: "asset", faction: SEEKER, level: 0, cost: 2, slots: ["hand"], icons: icons(["combat", 1]),
    text: tx("Action: test intellect (2). Heal 1 damage on a success, or deal 1 damage on a failure.", "行动：智力（2）检定。成功治疗1点伤害，失败造成1点伤害。"),
    abilities: [act("01035", "action", "test", tx("Medical Texts", "医学典籍"), { test: { skill: "intellect", difficulty: 2 } })],
  }));
  add(card({
    id: "01036", type: "event", faction: SEEKER, level: 0, cost: 1, fast: true, icons: icons(["combat", 1], ["agility", 1]),
    text: tx("Fast, during your turn. Until the round ends, you may use intellect in place of combat and agility.", "快速，仅在你的回合。直到本轮结束，你可以用智力代替战斗和敏捷。"),
    abilities: [act("01036", "fast", "mindOverMatter", tx("Mind over Matter", "心胜于物"))],
  }));
  add(card({
    id: "01037", type: "event", faction: SEEKER, level: 0, cost: 2, fast: true, icons: icons(["intellect", 2]),
    text: tx("Fast, during your turn: discover 1 clue here.", "快速，仅在你的回合：在此发现1个线索。"),
    abilities: [act("01037", "fast", "discover", tx("Working a Hunch", "灵光一现"), { params: { n: 1 } })],
  }));
  add(card({
    id: "01038", type: "event", faction: SEEKER, level: 0, cost: 0, icons: icons(["willpower", 1], ["intellect", 1], ["agility", 1]),
    text: tx("Attach to your location. Non-Elite enemies cannot move in. Discard it when an investigator leaves.", "附着到你的地点。非精英敌人不能进入。有调查员离开时弃掉。"),
    abilities: [act("01038", "action", "attachLocation", tx("Barricade", "路障"))],
  }));
  add(card({
    id: "01039", type: "skill", faction: SEEKER, level: 0, icons: icons(["intellect", 1]),
    text: tx("If you succeed while investigating, discover 1 extra clue.", "若调查成功，额外发现1个线索。"),
    abilities: [act("01039", "reaction", "extraClue", tx("Deduction", "演绎"))],
  }));
  add(card({
    id: "01044", type: "asset", faction: ROGUE, level: 0, cost: 1, fast: true, slots: ["hand"], icons: icons(["agility", 1]),
    text: tx("Fast. Fight. If you succeed by 2 or more, +1 damage.", "快速。攻击。若成功并超出2点或以上，伤害+1。"),
    abilities: [fight("01044", "Fight", "攻击", { fight: { succeedBy: { margin: 2, damage: 1 } } })],
  }));
  add(card({
    id: "01045", type: "asset", faction: ROGUE, level: 0, cost: 1, icons: icons(["intellect", 1]),
    text: tx("Action, exhaust: investigate. If you succeed, gain 3 resources instead of clues.", "行动，横置：调查。若成功，改为获得3资源。"),
    abilities: [act("01045", "action", "investigate", tx("Burglary", "入室行窃"), { exhaust: true, params: { instead: "resources" } })],
  }));
  add(card({
    id: "01046", type: "asset", faction: ROGUE, level: 0, cost: 2, icons: icons(["agility", 1]),
    text: tx("After you evade, exhaust this to draw 1 card.", "你躲避成功后，横置此卡抽1张牌。"),
    abilities: [act("01046", "reaction", "draw", tx("Pickpocketing", "扒窃"), { trigger: "afterEvade", exhaust: true, params: { n: 1 } })],
  }));
  add(card({
    id: "01047", type: "asset", faction: ROGUE, level: 0, cost: 3, slots: ["hand"], icons: icons(["combat", 1]), uses: { type: "ammo", amount: 3 },
    text: tx("Spend 1 ammo: Fight, +2 combat. +1 damage if you succeed by 2 or more.", "花费1发子弹：攻击，战斗+2。若超出2点或以上，伤害+1。"),
    abilities: [fight("01047", "Spend 1 ammo: Fight", "花费1发子弹：攻击", { spendUses: 1, fight: { skillBonus: 2, succeedBy: { margin: 2, damage: 1 } } })],
  }));
  add(card({
    id: "01048", type: "asset", faction: ROGUE, level: 0, cost: 6, unique: true, slots: ["ally"], health: 2, sanity: 2, icons: icons(["intellect", 1]),
    text: tx("You may take one extra action each turn.", "你每回合可以多进行一次行动。"),
    constants: [{ extraAction: true }],
  }));
  add(card({
    id: "01049", type: "asset", faction: ROGUE, level: 0, cost: 2, icons: icons(["combat", 1], ["agility", 1]),
    text: tx("Fast: spend 1 resource for +1 combat or +1 agility on this test.", "快速：花费1资源，本次检定战斗+1或敏捷+1。"),
    abilities: [
      act("01049c", "fast", "boost", tx("+1 combat", "战斗+1"), { resources: 1, params: { skill: "combat", n: 1 } }),
      act("01049a", "fast", "boost", tx("+1 agility", "敏捷+1"), { resources: 1, params: { skill: "agility", n: 1 } }),
    ],
  }));
  add(card({
    id: "01050", type: "event", faction: ROGUE, level: 0, cost: 2, fast: true, icons: icons(["intellect", 1], ["agility", 1]),
    text: tx("Fast, during your turn. Disengage from every enemy and move to a revealed location with no enemies.", "快速，仅在你的回合。与所有敌人解除交战，并移动到一个没有敌人的已揭示地点。"),
    abilities: [act("01050", "fast", "elusive", tx("Elusive", "难以捉摸"))],
  }));
  add(card({
    id: "01051", type: "event", faction: ROGUE, level: 0, cost: 3, icons: icons(["combat", 1], ["agility", 1]),
    text: tx("Fight using agility instead of combat. +2 damage.", "用敏捷代替战斗进行攻击。伤害+2。"),
    abilities: [act("01051", "action", "fight", tx("Backstab", "背刺"), { fight: { skill: "agility", damageBonus: 2 } })],
  }));
  add(card({
    id: "01052", type: "event", faction: ROGUE, level: 0, cost: 2, icons: icons(["intellect", 1], ["combat", 1]),
    text: tx("Deal 2 damage to an exhausted enemy at your location.", "对你所在地点一名已横置的敌人造成2点伤害。"),
    abilities: [act("01052", "action", "damageEnemy", tx("Sneak Attack", "偷袭"), { params: { n: 2 } })],
  }));
  add(card({
    id: "01053", type: "skill", faction: ROGUE, level: 0, icons: icons(["wild", 1]),
    text: tx("Commit only to your own test. If you succeed by 3 or more, return this to your hand.", "只能投入你自己的检定。若成功并超出3点或以上，将此牌返回手牌。"),
    abilities: [act("01053", "reaction", "returnIfSucceedBy", tx("Opportunist", "机会主义者"), { params: { n: 3 } })],
  }));
  add(card({
    id: "01058", type: "asset", faction: MYSTIC, level: 0, cost: 0, icons: icons(["intellect", 1]), uses: { type: "secret", amount: 4 },
    text: tx("Fast, exhaust and take 1 horror: convert 1 secret into a resource. Discard this with no secrets.", "快速，横置并受到1点恐惧：把1点秘识变成1资源。秘识用尽则弃掉。"),
    abilities: [act("01058", "fast", "resources", tx("Forbidden Knowledge", "禁忌知识"), { exhaust: true, spendUses: 1, params: { n: 1 } })],
  }));
  add(card({
    id: "01059", type: "asset", faction: MYSTIC, level: 0, cost: 2, slots: ["accessory"], sanity: 2, icons: icons(["willpower", 1]),
    text: tx("+1 willpower. It can hold 2 horror.", "意志+1。可承受2点恐惧。"),
    constants: [{ skill: "willpower", amount: 1 }],
  }));
  add(card({
    id: "01060", type: "asset", faction: MYSTIC, level: 0, cost: 3, slots: ["arcane"], icons: icons(["combat", 1]), uses: { type: "charge", amount: 4 },
    text: tx("Spend 1 charge: Fight with willpower instead of combat, +1 damage. A symbol token makes you take 1 horror.", "花费1点充能：用意志代替战斗攻击，伤害+1。若揭示符号标记，受到1点恐惧。"),
    abilities: [fight("01060", "Spend 1 charge: Fight", "花费1点充能：攻击", { spendUses: 1, fight: { skill: "willpower", damageBonus: 1, horrorOnBadSymbol: 1 } })],
  }));
  add(card({
    id: "01061", type: "asset", faction: MYSTIC, level: 0, cost: 1, slots: ["arcane"], icons: icons(["intellect", 1]), uses: { type: "charge", amount: 3 },
    text: tx("Action, exhaust, spend 1 charge: look at the top 3 cards of a deck or the encounter deck and put them back in any order.", "行动，横置并花费1点充能：查看一副牌库或遭遇牌库顶3张，按任意顺序放回。"),
    abilities: [act("01061", "action", "searchTop", tx("Scrying", "窥视"), { exhaust: true, spendUses: 1, params: { n: 3 } })],
  }));
  add(card({
    id: "01062", type: "asset", faction: MYSTIC, level: 0, cost: 2, icons: icons(["willpower", 1], ["intellect", 1]),
    text: tx("Fast: spend 1 resource for +1 willpower or +1 intellect on this test.", "快速：花费1资源，本次检定意志+1或智力+1。"),
    abilities: [
      act("01062w", "fast", "boost", tx("+1 willpower", "意志+1"), { resources: 1, params: { skill: "willpower", n: 1 } }),
      act("01062i", "fast", "boost", tx("+1 intellect", "智力+1"), { resources: 1, params: { skill: "intellect", n: 1 } }),
    ],
  }));
  add(card({
    id: "01063", type: "asset", faction: MYSTIC, level: 0, cost: 1, slots: ["ally"], health: 1, sanity: 2, icons: icons(["willpower", 1]),
    text: tx("When she enters play, place 1 doom on her. Fast, exhaust: search the top 3 cards for a Spell and draw it.", "她入场时，在她身上放置1个毁灭。快速，横置：从牌库顶3张找出一张法术并抽到。"),
    abilities: [
      act("01063d", "revelation", "doom", tx("Doom on the initiate", "侍徒身上的毁灭")),
      act("01063s", "fast", "searchTop", tx("Seek a spell", "寻找法术"), { exhaust: true, params: { n: 3 } }),
    ],
  }));
  add(card({
    id: "01064", type: "event", faction: MYSTIC, level: 0, cost: 0, icons: icons(["willpower", 1], ["intellect", 1]),
    text: tx("Draw the top encounter card, then discover 2 clues here.", "抽取遭遇牌库顶1张，然后在此发现2个线索。"),
    abilities: [act("01064", "action", "drawnToFlame", tx("Drawn to the Flame", "扑火"))],
  }));
  add(card({
    id: "01065", type: "event", faction: MYSTIC, level: 0, cost: 1, fast: true, icons: icons(["wild", 1]),
    text: tx("Fast, when you draw a non-weakness treachery: cancel it, then take 1 horror.", "快速，当你抽到非弱点诡计时：取消它，然后受到1点恐惧。"),
    abilities: [act("01065", "fast", "custom", tx("Ward of Protection", "守护结界"), { params: { id: "ward" } })],
  }));
  add(card({
    id: "01066", type: "event", faction: MYSTIC, level: 0, cost: 2, icons: icons(["willpower", 1], ["agility", 1]),
    text: tx("Evade using willpower. On a success, deal 1 damage to that enemy.", "用意志进行躲避。成功时对该敌人造成1点伤害。"),
    abilities: [act("01066", "action", "evade", tx("Blinding Light", "致盲之光"), { test: { skill: "willpower", difficulty: 0 } })],
  }));
  add(card({
    id: "01067", type: "skill", faction: MYSTIC, level: 0, icons: icons(["willpower", 1]),
    text: tx("If the test succeeds, heal 1 horror.", "若检定成功，治疗1点恐惧。"),
    abilities: [act("01067", "reaction", "healHorrorSuccess", tx("Fearless", "无畏"))],
  }));
  add(card({
    id: "01072", type: "asset", faction: SURVIVOR, level: 0, cost: 0, slots: ["body"], health: 2, icons: icons(["combat", 1]),
    text: tx("A coat that can soak 2 damage.", "一件可承受2点伤害的外套。"),
  }));
  add(card({
    id: "01073", type: "asset", faction: SURVIVOR, level: 0, cost: 1, icons: icons(["intellect", 1]),
    text: tx("After you investigate and succeed by 2 or more, exhaust this to return an Item from your discard pile to your hand.", "调查成功并超出2点或以上后，横置此卡，从弃牌堆取回一件道具。"),
    abilities: [act("01073", "reaction", "custom", tx("Scavenging", "搜刮"), { trigger: "afterSuccessInvestigate", exhaust: true, params: { id: "scavenge" } })],
  }));
  add(card({
    id: "01074", type: "asset", faction: SURVIVOR, level: 0, cost: 2, slots: ["hand"], hands: 2, icons: icons(["combat", 1]),
    text: tx("Fight. +2 combat and +1 damage. If the token is a skull or autofail, discard the bat.", "攻击。战斗+2，伤害+1。若标记是头骨或自动失败，弃掉球棒。"),
    abilities: [fight("01074", "Fight", "攻击", { fight: { skillBonus: 2, damageBonus: 1, discardOnSkullOrAutofail: true } })],
  }));
  add(card({
    id: "01075", type: "asset", faction: SURVIVOR, level: 0, cost: 1, slots: ["accessory"], icons: icons(["wild", 1]),
    text: tx("After you fail a test, exhaust this to draw 1 card.", "检定失败后，横置此卡抽1张牌。"),
    abilities: [act("01075", "reaction", "draw", tx("Rabbit's Foot", "幸运兔脚"), { trigger: "afterFail", exhaust: true, params: { n: 1 } })],
  }));
  add(card({
    id: "01076", type: "asset", faction: SURVIVOR, level: 0, cost: 1, slots: ["ally"], health: 1, icons: icons(["agility", 1]),
    text: tx("Fast: discard the cat to automatically evade a non-Elite enemy here.", "快速：弃掉猫，自动躲避所在地点一名非精英敌人。"),
    abilities: [act("01076", "fast", "autoEvade", tx("Automatic evade", "自动躲避"), { discard: true })],
  }));
  add(card({
    id: "01077", type: "asset", faction: SURVIVOR, level: 0, cost: 2, icons: icons(["willpower", 1], ["agility", 1]),
    text: tx("Fast: spend 1 resource for +1 willpower or +1 agility on this test.", "快速：花费1资源，本次检定意志+1或敏捷+1。"),
    abilities: [
      act("01077w", "fast", "boost", tx("+1 willpower", "意志+1"), { resources: 1, params: { skill: "willpower", n: 1 } }),
      act("01077a", "fast", "boost", tx("+1 agility", "敏捷+1"), { resources: 1, params: { skill: "agility", n: 1 } }),
    ],
  }));
  add(card({
    id: "01078", type: "event", faction: SURVIVOR, level: 0, cost: 5, icons: icons(["willpower", 1], ["wild", 1]),
    text: tx("Automatically evade every enemy at your location.", "自动躲避你所在地点的所有敌人。"),
    abilities: [act("01078", "action", "autoEvade", tx("Cunning Distraction", "巧妙调虎"), { params: { all: 1 } })],
  }));
  add(card({
    id: "01079", type: "event", faction: SURVIVOR, level: 0, cost: 2, fast: true, icons: icons(["intellect", 2]),
    text: tx("Fast, after you fail an investigation by 2 or less: discover 2 clues here.", "快速，调查失败且差距不超过2时：在此发现2个线索。"),
    abilities: [act("01079", "fast", "discover", tx("Look what I found!", "你看我找到了什么！"), { trigger: "afterFail", params: { n: 2 } })],
  }));
  add(card({
    id: "01080", type: "event", faction: SURVIVOR, level: 0, cost: 1, fast: true,
    text: tx("Fast, when you would fail: get +2 skill value for that test.", "快速，当你将要失败时：该次检定技能值+2。"),
    abilities: [act("01080", "fast", "lucky", tx("Lucky! +2", "幸运！+2"), { trigger: "wouldFail" })],
  }));
  add(card({
    id: "01081", type: "skill", faction: SURVIVOR, level: 0, icons: icons(["agility", 1]),
    text: tx("If an evasion succeeds, you may disengage from every other enemy and move to a connecting location.", "若躲避成功，你可以与其他敌人解除交战并移动到相连地点。"),
  }));
  add(card({
    id: "01086", type: "asset", faction: NEUTRAL, level: 0, cost: 1, slots: ["hand"], icons: icons(["combat", 1]),
    text: tx("Fight, +1 combat. Or discard the knife to Fight at +2 combat and +1 damage.", "攻击，战斗+1。或弃掉刀子攻击，战斗+2，伤害+1。"),
    abilities: [
      fight("01086a", "Fight +1", "攻击+1", { fight: { skillBonus: 1 } }),
      fight("01086b", "Discard: Fight +2", "弃掉：攻击+2", { discard: true, fight: { skillBonus: 2, damageBonus: 1 } }),
    ],
  }));
  add(card({
    id: "01087", type: "asset", faction: NEUTRAL, level: 0, cost: 2, slots: ["hand"], icons: icons(["intellect", 1]), uses: { type: "supply", amount: 3 },
    text: tx("Spend 1 supply: investigate with shroud reduced by 2.", "花费1份补给：调查，此地迷雾-2。"),
    abilities: [act("01087", "action", "investigate", tx("Flashlight", "手电筒"), { spendUses: 1, params: { shroud: 2 } })],
  }));
  add(card({
    id: "01088", type: "event", faction: NEUTRAL, level: 0, cost: 0,
    text: tx("Gain 3 resources.", "获得3资源。"),
    abilities: [act("01088", "action", "resources", tx("Emergency Cache", "应急物资"), { params: { n: 3 } })],
  }));
  for (const [id, skill, en, zh] of [
    ["01089", "willpower", "Guts", "胆量"],
    ["01090", "intellect", "Perception", "感知"],
    ["01091", "combat", "Overpower", "压制"],
    ["01092", "agility", "Manual Dexterity", "手巧"],
  ] as const) {
    add(card({
      id, type: "skill", faction: NEUTRAL, level: 0, commitMax: 1,
      icons: icons([skill, 2]),
      text: tx(`Commit no more than one. If the test succeeds, draw 1 card.`, `每次检定最多投入一张。若成功，抽1张牌。`),
      abilities: [act(id, "reaction", "drawIfSuccess", tx(en, zh))],
    }));
  }
  add(card({
    id: "01093", type: "skill", faction: NEUTRAL, level: 0, commitMax: 1, icons: icons(["wild", 2]),
    text: tx("Commit no more than one copy. Two wild icons.", "每次检定最多投入一张。两个万用图标。"),
  }));
  add(card({
    id: "01096", type: "treachery", faction: NEUTRAL, basicWeakness: true, deckLimit: 2,
    text: tx("Revelation: discard down to 1 card in hand.", "显现：弃牌直到手牌只剩1张。"),
    abilities: [act("01096", "revelation", "custom", tx("Amnesia", "失忆"), { params: { id: "amnesia" } })],
  }));
  add(card({
    id: "01097", type: "treachery", faction: NEUTRAL, basicWeakness: true, deckLimit: 2,
    text: tx("Revelation: lose all your resources.", "显现：失去所有资源。"),
    abilities: [act("01097", "revelation", "custom", tx("Paranoia", "偏执"), { params: { id: "paranoia" } })],
  }));
  add(card({
    id: "01098", type: "treachery", faction: NEUTRAL, basicWeakness: true,
    text: tx("Revelation: Haunted enters your threat area. -1 to every skill. Spend 2 actions to discard it.", "显现：缠身进入威胁区。所有技能-1。花费2次行动弃掉它。"),
    constants: [{ skill: "all", amount: -1 }],
    abilities: [act("01098", "revelation", "threat", tx("Haunted", "缠身")), act("01098", "action", "custom", tx("Spend an action against Haunted", "对抗缠身"), { extraActionCost: 1, params: { id: "discardSelf" } })],
  }));
  add(card({
    id: "01101", type: "enemy", faction: NEUTRAL, basicWeakness: true, keywords: ["hunter"],
    enemy: { fight: 4, evade: 3, health: 3, damage: 1, horror: 0, prey: "bearer" },
    text: tx("Prey: bearer only. Hunter. Action, spend 4 resources: parley and discard him.", "猎物：仅持有者。猎手。行动，花费4资源：交涉并弃掉他。"),
    abilities: [act("01101", "parley", "toVictory", tx("Pay 4 resources: send him off", "支付4资源：打发他"), { resources: 4 })],
  }));
  add(card({
    id: "01102", type: "enemy", faction: NEUTRAL, basicWeakness: true, keywords: ["hunter"],
    enemy: { fight: 2, evade: 3, health: 3, damage: 1, horror: 0, prey: "bearer" },
    text: tx("Prey: bearer only. Hunter. After it attacks, place 1 doom on the agenda.", "猎物：仅持有者。猎手。它攻击后，在密谋上放置1个毁灭。"),
    abilities: [act("01102", "forced", "doomOnAttack", tx("The acolyte's attack adds doom", "侍僧的攻击带来毁灭"))],
  }));
  add(card({
    id: "01103", type: "enemy", faction: NEUTRAL, basicWeakness: true, keywords: ["hunter"],
    enemy: { fight: 3, evade: 2, health: 2, damage: 1, horror: 0, prey: "bearer" },
    text: tx("Prey: bearer only. Hunter. While he is at your location, your investigator ability is blank.", "猎物：仅持有者。猎手。他在你所在地点时，你的调查员能力视为空白。"),
    constants: [{ blankInvestigator: true }],
  }));

  // Higher-level cards from the Revised Core pool, so experience can be spent.
  const upgrades: CardDefLite[] = [
    { id: "01026", type: "event", faction: GUARDIAN, level: 1, cost: 2, text: tx("Put 3 ammo on a Firearm here.", "给此地一把枪械加上3发子弹。"), icons: icons(["intellect", 1]) },
    { id: "01027", type: "asset", faction: GUARDIAN, level: 2, cost: 3, slots: ["accessory"], text: tx("+1 willpower. Discard it on an investigator's turn here: that investigator takes 2 extra actions.", "意志+1。在此地一名调查员的回合弃掉它：该调查员获得2次额外行动。"), icons: icons(["willpower", 1], ["wild", 1]) },
    { id: "01028", type: "asset", faction: GUARDIAN, level: 2, cost: 4, slots: ["ally"], health: 3, sanity: 2, text: tx("+1 combat. Fast: exhaust him and deal him 1 damage to deal 1 damage to an enemy here.", "战斗+1。快速：横置他并对其造成1点伤害，对一名敌人造成1点伤害。"), icons: icons(["combat", 1], ["agility", 1]) },
    { id: "01029", type: "asset", faction: GUARDIAN, level: 4, cost: 5, slots: ["hand"], hands: 2, text: tx("Spend 1 ammo: Fight, +3 combat. Damage equals your success margin, from 1 to 5.", "花费1发子弹：攻击，战斗+3。伤害等于成功超出值，最低1最高5。"), icons: icons(["combat", 2]) },
    { id: "01040", type: "asset", faction: SEEKER, level: 1, cost: 0, fast: true, slots: ["hand"], text: tx("Fast. +1 intellect while investigating. If the location has no clues, return it to your hand.", "快速。调查时智力+1。若地点没有线索，将它收回手牌。"), icons: icons(["intellect", 1]) },
    { id: "01041", type: "asset", faction: SEEKER, level: 2, cost: 3, slots: ["accessory"], text: tx("When a non-Elite enemy spawns here, discard this to discard that enemy.", "非精英敌人在此生成时，弃掉此卡以弃掉该敌人。"), icons: icons(["willpower", 1], ["intellect", 1], ["combat", 1]) },
    { id: "01042", type: "asset", faction: SEEKER, level: 2, cost: 2, slots: ["hand"], text: tx("Action, exhaust: an investigator here gets +2 to one skill until the phase ends.", "行动，横置：此地一名调查员直到阶段结束，一项技能+2。"), icons: icons(["wild", 1]) },
    { id: "01043", type: "event", faction: SEEKER, level: 4, cost: 0, fast: true, text: tx("Fast, during your turn: an investigator here draws 3 cards.", "快速，仅在你的回合：此地一名调查员抽3张牌。") },
    { id: "01054", type: "asset", faction: ROGUE, level: 1, cost: 5, unique: true, slots: ["ally"], health: 2, sanity: 2, text: tx("You may take one extra action each turn.", "你每回合可以多进行一次行动。"), icons: icons(["intellect", 1]) },
    { id: "01055", type: "asset", faction: ROGUE, level: 1, cost: 4, slots: ["ally"], health: 2, sanity: 2, text: tx("+1 agility. Exhaust: disengage and move to a connecting location without attacks of opportunity.", "敏捷+1。横置：解除交战并移动到相连地点，不引起借机攻击。"), icons: icons(["willpower", 1], ["agility", 1]) },
    { id: "01056", type: "event", faction: ROGUE, level: 3, cost: 2, fast: true, text: tx("Fast, after a negative chaos token: flip its minus into a plus.", "快速，揭示负值混乱标记后：把减号改成加号。") },
    { id: "01057", type: "event", faction: ROGUE, level: 4, cost: 3, text: tx("Gain 10 resources.", "获得10资源。"), icons: icons(["wild", 1]) },
    { id: "01068", type: "event", faction: MYSTIC, level: 1, cost: 1, fast: true, text: tx("Fast, after a phase begins: blank a non-Elite enemy's text until the phase ends.", "快速，阶段开始后：直到阶段结束，一名非精英敌人的文字视为空白。"), icons: icons(["willpower", 1], ["combat", 1]) },
    { id: "01069", type: "event", faction: MYSTIC, level: 2, cost: 1, text: tx("Evade with willpower. On a success, deal 2 damage. A symbol token costs an action and 1 horror.", "用意志躲避。成功则造成2点伤害。符号标记会让你失去1次行动并受到1点恐惧。"), icons: icons(["willpower", 1], ["agility", 1]) },
    { id: "01070", type: "asset", faction: MYSTIC, level: 3, cost: 4, slots: ["hand"], text: tx("You have an extra arcane slot. Exhaust: add 1 charge to a Spell you control.", "你多一个法术槽。横置：给你控制的一张法术加1点充能。"), icons: icons(["willpower", 1], ["intellect", 1]) },
    { id: "01071", type: "asset", faction: MYSTIC, level: 4, cost: 2, slots: ["hand"], text: tx("Spend 1 charge when you would reveal a token: reveal two and choose one.", "将要揭示标记时花费1点充能：揭示两个并选择一个。"), icons: icons(["wild", 1]) },
    { id: "01082", type: "asset", faction: SURVIVOR, level: 1, cost: 5, unique: true, slots: ["ally"], health: 1, sanity: 4, text: tx("When an enemy attacks you, exhaust her and deal her 1 horror: that enemy's damage hits a different enemy instead.", "敌人攻击你时，横置她并对其造成1点恐惧：该敌人的伤害改为打向另一名敌人。"), icons: icons(["willpower", 1]) },
    { id: "01083", type: "event", faction: SURVIVOR, level: 2, cost: 2, fast: true, text: tx("Fast, after a non-Elite enemy is evaded: shuffle it into the encounter deck.", "快速，非精英敌人被躲避后：将它洗入遭遇牌库。"), icons: icons(["combat", 1], ["agility", 1]) },
    { id: "01084", type: "event", faction: SURVIVOR, level: 2, cost: 1, fast: true, text: tx("Fast, when you would fail: +2 skill value, then draw 1 card.", "快速，当你将要失败时：技能值+2，然后抽1张牌。") },
    { id: "01085", type: "event", faction: SURVIVOR, level: 3, cost: 4, fast: true, text: tx("Fast, during your turn: until the turn ends, your tests do not reveal chaos tokens.", "快速，仅在你的回合：直到回合结束，你的检定不揭示混乱标记。"), icons: icons(["combat", 1], ["wild", 1]) },
    { id: "01094", type: "asset", faction: NEUTRAL, level: 3, cost: 2, slots: ["body"], health: 4, text: tx("Armor that can soak 4 damage.", "可承受4点伤害的护甲。"), icons: icons(["combat", 1], ["wild", 1]) },
    { id: "01095", type: "asset", faction: NEUTRAL, level: 3, cost: 2, slots: ["accessory"], sanity: 4, text: tx("A charm that can soak 4 horror.", "可承受4点恐惧的护符。"), icons: icons(["willpower", 1], ["wild", 1]) },
    { id: "01683", type: "asset", faction: GUARDIAN, level: 3, cost: 2, text: tx("Spend 1 supply: heal 1 damage and 1 horror from an investigator or ally here.", "花费1份补给：治疗此地一名调查员或盟友的1点伤害和1点恐惧。") },
    { id: "01684", type: "event", faction: GUARDIAN, level: 4, cost: 0, fast: true, text: tx("Fast, when you are dealt damage and/or horror: cancel up to 5 of it and gain that many resources.", "快速，当你受到伤害和/或恐惧时：取消最多5点，并获得等量资源。") },
    { id: "01685", type: "event", faction: SEEKER, level: 2, cost: 1, text: tx("Investigate. On a success, discover 2 clues split between your location and a connecting one.", "调查。成功时，在你的地点和相连地点之间一共发现2个线索。"), icons: icons(["intellect", 1]) },
    { id: "01686", type: "asset", faction: SEEKER, level: 3, cost: 2, slots: ["hand"], text: tx("Exhaust: an investigator here searches the top 3 cards of their deck and draws one.", "横置：此地一名调查员检视其牌库顶3张并抽走1张。") },
    { id: "01687", type: "asset", faction: ROGUE, level: 1, cost: 3, text: tx("Exhaust: investigate, adding your agility to the skill value. If you do not succeed by 2 or more, lose a supply.", "横置：调查，把敏捷加入技能值。若没有超出2点或以上，失去1份补给。") },
    { id: "01688", type: "asset", faction: ROGUE, level: 2, cost: 3, slots: ["hand"], text: tx("Spend 1 ammo: Fight, +2 combat. Succeeding deals +1 damage; succeeding by 2 or more may ready it once a turn.", "花费1发子弹：攻击，战斗+2。成功则伤害+1；超出2点或以上时每回合可准备一次。") },
    { id: "01689", type: "asset", faction: MYSTIC, level: 2, cost: 4, slots: ["arcane"], text: tx("Spend 1 charge: investigate with willpower, +2 willpower, and discover 1 extra clue on a success.", "花费1点充能：用意志调查，意志+2，成功时额外发现1个线索。") },
    { id: "01690", type: "asset", faction: MYSTIC, level: 3, cost: 1, slots: ["arcane"], text: tx("Fast, exhaust, spend 1 charge: reorder the top 3 cards of a deck or the encounter deck.", "快速，横置并花费1点充能：重排一副牌库或遭遇牌库顶3张。") },
    { id: "01691", type: "asset", faction: SURVIVOR, level: 3, cost: 4, unique: true, slots: ["ally"], health: 1, sanity: 4, text: tx("When an enemy attacks you, exhaust her and deal her 1 horror: redirect that damage to any enemy here.", "敌人攻击你时，横置她并对其造成1点恐惧：把该伤害转给此地任意敌人。") },
    { id: "01692", type: "event", faction: SURVIVOR, level: 3, cost: 2, fast: true, text: tx("Fast, when a token would drop your skill to 0: cancel it and treat it as an Elder Sign.", "快速，当标记会把你的技能值降到0时：取消它并视为远古印记。") },
    { id: "01693", type: "event", faction: NEUTRAL, level: 2, cost: 0, text: tx("Gain 3 resources and draw 1 card.", "获得3资源并抽1张牌。") },
    { id: "01694", type: "asset", faction: NEUTRAL, level: 3, cost: 0, permanent: true, text: tx("Permanent. You have one extra ally slot.", "永久。你多一个盟友槽。") },
    { id: "01695", type: "asset", faction: NEUTRAL, level: 3, cost: 0, permanent: true, text: tx("Permanent. You have one extra accessory slot.", "永久。你多一个饰品槽。") },
  ];
  for (const entry of upgrades) {
    add(card({
      ...entry,
      name: namedUpgrade(entry.id),
      abilities: entry.level !== undefined && entry.type === "event" && entry.text.en.startsWith("Gain 10")
        ? [act(entry.id, "action", "resources", entry.text, { params: { n: 10 } })]
        : entry.text.en.startsWith("Gain 3 resources and")
          ? [act(entry.id, "action", "resources", entry.text, { params: { n: 3 } }), act(`${entry.id}d`, "action", "draw", entry.text, { params: { n: 1 } })]
          : entry.id === "01054"
            ? []
            : [],
      constants: entry.id === "01054" || entry.id === "01694" || entry.id === "01695"
        ? entry.id === "01054"
          ? [{ extraAction: true }]
          : [{ extraSlot: entry.id === "01694" ? "ally" : "accessory" }]
        : entry.id === "01040"
          ? [{ skill: "intellect", amount: 1, whileInvestigating: true }]
          : undefined,
    }));
  }
}

interface CardDefLite {
  id: string;
  type: "asset" | "event" | "skill";
  faction: typeof GUARDIAN;
  level: number;
  cost?: number;
  fast?: boolean;
  slots?: CardSlot[];
  hands?: number;
  health?: number;
  sanity?: number;
  unique?: boolean;
  permanent?: boolean;
  text: ReturnType<typeof tx>;
  icons?: ReturnType<typeof icons>;
}

type CardSlot = "hand" | "arcane" | "accessory" | "body" | "ally";

function namedUpgrade(id: string): ReturnType<typeof tx> {
  const names: Record<string, [string, string]> = {
    "01026": ["Extra Ammunition", "额外弹药"],
    "01027": ["Police Badge", "警徽"],
    "01028": ["Beat Cop", "巡警"],
    "01029": ["Shotgun", "霰弹枪"],
    "01040": ["Magnifying Glass", "放大镜"],
    "01041": ["Disc of Itzamna", "伊察姆纳圆盘"],
    "01042": ["Encyclopedia", "百科全书"],
    "01043": ["Cryptic Research", "隐秘研究"],
    "01054": ["Leo De Luca", "利奥·德卢卡"],
    "01055": ["Cat Burglar", "飞贼"],
    "01056": ["Sure Gamble", "稳赢的赌注"],
    "01057": ["Hot Streak", "手气正旺"],
    "01068": ["Mind Wipe", "记忆消除"],
    "01069": ["Blinding Light", "致盲之光"],
    "01070": ["Book of Shadows", "暗影之书"],
    "01071": ["Grotesque Statue", "怪异雕像"],
    "01082": ["Aquinnah", "阿奎娜"],
    "01083": ["Close Call", "千钧一发"],
    "01084": ["Lucky!", "幸运！"],
    "01085": ["Will to Survive", "求生意志"],
    "01094": ["Bulletproof Vest", "防弹背心"],
    "01095": ["Elder Sign Amulet", "远古印记护符"],
    "01683": ["First Aid", "急救"],
    "01684": ["\"I've had worse…\"", "“我受过更重的伤……”"],
    "01685": ["Seeking Answers", "寻求答案"],
    "01686": ["Old Book of Lore", "古老学识之书"],
    "01687": ["Lockpicks", "开锁工具"],
    "01688": [".41 Derringer", ".41德林杰手枪"],
    "01689": ["Rite of Seeking", "探寻仪式"],
    "01690": ["Scrying", "窥视"],
    "01691": ["Aquinnah", "阿奎娜"],
    "01692": ["Eucatastrophe", "否极泰来"],
    "01693": ["Emergency Cache", "应急物资"],
    "01694": ["Charisma", "魅力"],
    "01695": ["Relic Hunter", "遗物猎人"],
  };
  const pair = names[id] ?? [id, id];
  return tx(pair[0], pair[1]);
}
