# Night of the Zealot

A single-player browser table for the **Night of the Zealot** campaign from the **2021 Revised Core Set** of *Arkham Horror: The Card Game*.

**Arkham Horror: The Card Game** is a trademark of Fantasy Flight Games. This project is an unofficial, non-commercial fan work. It is not produced, endorsed, or supported by Fantasy Flight Games or Asmodee. Card text is paraphrased. Official card illustrations are included under `public/cards/` for offline play; they were downloaded from ArkhamDB (`https://arkhamdb.com/bundles/cards/<code>.png`, with JPEG files saved as `.jpg` when that is what the URL returns). Revised Core reprint art is used when ArkhamDB has a revised image for that card. All official art and game rights remain with Fantasy Flight Games. Drop a file at `public/art-overrides/<code>.png` (or `.jpg`) to replace a bundled image locally; that folder is gitignored.

Rules timing was checked against [halogenandtoast/ArkhamHorror](https://github.com/halogenandtoast/ArkhamHorror), a mature open-source table. That repository did not ship a license file when this project was written, so none of its code or art was copied. The engine, card data, and interface here are original TypeScript.

## Run

```bash
npm install
npm test
npm run dev
```

The dev server listens on [http://127.0.0.1:47231](http://127.0.0.1:47231). `npm run build` typechecks and writes `dist/`.

Progress, the campaign log, and the language choice are stored in `localStorage`.

## Play

1. Choose one of the five Revised Core investigators. Each starts with the sample deck printed in the 2021 Learn to Play (pages 20–22), including that deck’s fixed basic weakness.
2. Choose Easy, Standard, Hard, or Expert. The chaos bag stays with the campaign.
3. Play **The Gathering** from the sealed study through a resolution.
4. Experience, trauma, and the campaign log are recorded. You can spend experience on higher-level Revised Core cards before the next scenario.

You can also paste a deck list:

```json
{ "investigator_code": "01001", "slots": { "01020": 1, "01086": 2 } }
```

`{ "investigator": "01001", "cards": [{ "code": "01086", "quantity": 2 }] }` is accepted too. The list is checked against that investigator’s deckbuilding options, deck size, required cards, one basic weakness, deck limits, and Revised Core quantities.

The first visit asks for Chinese or English. That choice is remembered in `localStorage` and can be changed from the header. The whole table, including card names, traits, rules text, the log, and pile viewers, uses only the selected language. Card data still stores both languages. Official card images are the English printings; in Chinese, the zoom panel is a Chinese text card with the illustration cropped in, and it does not add an English subtitle. Names and traits use the ArkhamDB `zh-cn` locale. Ability sentences are paraphrases. The thirteen extra Revised Core cards that were not in that locale file use careful Chinese titles in `src/content/playerCards.ts`.

## Chaos bag

Counted from the Fantasy Flight **Night of the Zealot Campaign Guide** PDF (the 8-page booklet in the Revised Core Set; the same bags as the 2016 printing):

| Difficulty | Number tokens | Symbols |
| --- | --- | --- |
| Easy | +1, +1, 0, 0, 0, −1, −1, −1, −2, −2 | skull, skull, cultist, tablet, autofail, elder sign |
| Standard | +1, 0, 0, −1, −1, −1, −2, −2, −3, −4 | skull, skull, cultist, tablet, autofail, elder sign |
| Hard | 0, 0, 0, −1, −1, −2, −2, −3, −3, −4, −5 | skull, skull, cultist, tablet, autofail, elder sign |
| Expert | 0, −1, −1, −2, −2, −3, −3, −4, −4, −5, −6, −8 | skull, skull, cultist, tablet, autofail, elder sign |

There is no elder-thing token in the opening bag. The Devourer Below’s guide instruction is to add one for the rest of the campaign; that token is not drawn until that scenario exists. The Gathering’s symbol effects follow the scenario reference: on Easy/Standard the skull is −X for ghouls at your location, the cultist is −1 and 1 horror on a failure, and the tablet is −2 plus 1 damage if a ghoul is there. Hard/Expert uses the harsher line (skull −2 and a ghoul is drawn on a failure, cultist reveals another token and 2 horror on a failure, tablet −4 plus 1 damage and 1 horror if a ghoul is there).

New cards cost experience equal to their level, and at least 1, matching the 2021 campaign guide. Upgrading a card to a higher-level copy of the same title costs the difference. Story assets such as Lita do not count toward deck size.

## What is implemented

- The five investigators, their signatures and weaknesses, the Revised Core starter decks, and the Revised Core player-card pool (level 0–5 quantities, including the extra cards such as Lockpicks and Charisma).
- Deck validation and ArkhamDB-style import.
- Mythos (skipped on round 1), investigation, enemy, and upkeep, with three actions, attacks of opportunity, hunter movement, engagement, retaliate, aloof, evade, doom, clues, damage, horror, and the chaos bag.
- **The Gathering**, start to finish: study, hallway, attic, cellar, parlor and its barrier, all three acts and agendas, the ghoul priest, Lita, resign, and resolutions 1–3 plus “no resolution,” written into the campaign log with experience and trauma.
- Encounter sets used by that scenario: Rats, Ghouls, Striking Fear, Ancient Evils, Chilling Cold.
- A bilingual board, hand, threat area, agenda/act panel, chaos-token flip, log, and phase hints.

Automated tests cover the four bags, skill-test success, failure, autofail, committed icons, Roland’s elder sign, the round-1 mythos skip, agenda doom, hunter movement, retaliate, a failed attack after an evade, starter-deck legality, import, and a scripted Gathering resolution.

## What is not finished

**The Midnight Masks** and **The Devourer Below** are reserved on the campaign (`src/content/roadmap.ts`) but are not playable yet. Still to build, as new scenario modules rather than engine changes:

- Midnight Masks: the Arkham location graph (one random Downtown, one random Southside), the cultist side deck, the Masked Hunter, unique-cultist parley, location actions, and both resolutions (including “it is past midnight”).
- The Devourer Below: four random Arkham Woods, the ritual site, Umôrdhoth (massive, +4 health per investigator), a random agent set, agenda/act advances, the elder-thing token’s scenario text, and the three endings.
- Some higher-level player cards are present for deckbuilding and purchasing, but only their main static or simple effect is scripted. Starter-deck cards used in The Gathering are the ones exercised in play.
- Multiplayer, sealed tokens, and the full reaction timing of every later-cycle card are out of scope.

## Layout

```
src/engine/     rules: chaos bag, tests, phases, enemies, decks
src/content/    data packs registered into the engine
src/ui/         bilingual card chrome
src/content/examples/sample-pack.ts   worked example, not loaded
```

Cards, investigators, scenarios, and campaigns are plain data plus effect ids. The engine never branches on a card title. A scenario module owns its setup, token modifiers, and resolutions. Adding a pack is a new folder and one `register*` call.

## Add a card, investigator, deck, scenario, or campaign

`src/content/examples/sample-pack.ts` is a complete unused pack: one original asset, a deck record, a scenario hook, and a campaign. It is not imported by `src/content/index.ts`. Wire it with:

```ts
import { registerSamplePack } from "./examples/sample-pack.ts";
// inside loadContent(), after the core pack:
registerSamplePack();
```

The shape of a real card, using the same helpers as the core set:

```ts
registerCard(card({
  id: "sample-lantern",
  type: "asset",
  faction: "neutral",
  level: 0,
  cost: 1,
  slots: ["hand"],
  text: tx(
    "Action: investigate. This location's shroud is 1 lower.",
    "行动：调查。该次检定中，此地迷雾降低1。",
  ),
  abilities: [act("sample-lantern", "action", "investigate", tx("Shine", "照亮"), { params: { shroud: 1 } })],
}));
```

- **Investigator.** A `type: "investigator"` card with `investigator.deckSize`, `options` (faction and level band), `required` signature ids, and an `elder` effect. Register it, then give it a deck via `registerDeck`.
- **Card.** `registerCard` in any pack module. Give `text` in both languages. Reuse an effect id (`fight`, `investigate`, `draw`, `resources`, `discover`, `boost`, …) or add a new id in `src/engine/play.ts` and call it from the card. Do not special-case the card id inside the phase loop.
- **Deck.** `registerDeck({ id, investigatorId, name, cards: [{ id, count }] })`. `validateDeck` enforces the investigator’s rules.
- **Scenario.** A `ScenarioHooks` object: `setup`, `tokenModifier`, `afterToken`, `onAgenda`, `onAct`, `canSpendAct`. Register it with `registerScenario`. See `src/content/gathering.ts`.
- **Campaign.** `registerCampaign({ id, name, scenarios: ["scenario-id", …], intro })`. Scenario order is that array. The campaign log is a list of `{ id, label }` entries written by resolutions.

Names already translated in the ArkhamDB `zh-cn` files are in `src/content/officialNames.ts`. New cards should set both `name.en` and `name.zh` themselves.
