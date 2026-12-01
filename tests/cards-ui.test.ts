import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { HUD_COIN_FILES, ICON_IDS, ICON_THEMES, PAINTED_FILES, PAINTED_HIRES_FILES, orientationFor } from "../src/cards-ui/index.ts";
import { allCards } from "../src/engine/registry.ts";
import { toCardView } from "../src/ui/cardView.ts";
import { studioCards, studioIds } from "../src/studio/catalog.ts";

const LANDSCAPE = new Set(["investigator", "agenda", "act", "scenario"]);

describe("card studio catalog", () => {
  it("includes beginner decks and The Gathering in both orientations", () => {
    const ids = studioIds();
    expect(ids).toContain("01004");
    expect(ids).toContain("01006");
    expect(ids).toContain("01105");
    expect(ids).toContain("01108");
    expect(ids).toContain("01111");
    expect(ids).toContain("01116");
    expect(ids).toContain("01162");
    const zh = studioCards("zh");
    expect(zh.find((card) => card.id === "01016")?.orientation).toBe("portrait");
    expect(zh.find((card) => card.id === "01105")?.orientation).toBe("landscape");
    expect(zh.find((card) => card.id === "01004")?.statLine?.map((stat) => stat.value)).toEqual([5, 2, 2, 3]);
    expect(zh.find((card) => card.id === "01105")?.threshold?.value).toBe(3);
    expect(zh.find((card) => card.id === "01006")?.name).toBe("罗兰 的.38特制手枪");
    const agnes = zh.find((card) => card.id === "01004");
    expect(agnes?.rules.includes("远古印记")).toBe(false);
    expect(agnes?.elder).toContain("恐惧");
    expect(zh.find((card) => card.id === "01104")?.art).toBe("/illustrations/01111.jpg");
    expect(zh.find((card) => card.id === "01016")?.uses?.kind).toBe("ammo");
    expect(zh.find((card) => card.id === "01018")?.slots).toContain("ally");
  });

  it("picks orientation from the card type for every registered card", () => {
    for (const def of allCards()) {
      const expected = LANDSCAPE.has(def.type) ? "landscape" : "portrait";
      expect(orientationFor(def.type), def.id).toBe(expected);
      expect(toCardView(def, "en").orientation, def.id).toBe(expected);
      expect(toCardView(def, "zh").orientation, def.id).toBe(expected);
    }
    expect(toCardView(allCards().find((card) => card.id === "01104")!, "zh").orientation).toBe("landscape");
    for (const theme of Object.values(ICON_THEMES)) {
      for (const id of ICON_IDS) expect(theme.icons[id]?.length, `${theme.label} ${id}`).toBeGreaterThan(0);
    }
    const hud = new Set<string>(HUD_COIN_FILES);
    for (const name of PAINTED_FILES) {
      const file = hud.has(name) ? `${name}_64.webp` : `${name}-64.webp`;
      const bytes = readFileSync(new URL(`../public/icons/realistic/${file}`, import.meta.url));
      expect(bytes.subarray(0, 4).toString(), file).toBe("RIFF");
      expect(bytes.subarray(8, 12).toString(), file).toBe("WEBP");
      expect(bytes.length, file).toBeGreaterThan(500);
    }
    for (const name of PAINTED_HIRES_FILES) {
      const file = hud.has(name) ? `${name}.webp` : `${name}-256.webp`;
      const hires = readFileSync(new URL(`../public/icons/realistic/${file}`, import.meta.url));
      expect(hires.subarray(0, 4).toString(), file).toBe("RIFF");
      expect(hires.subarray(8, 12).toString(), file).toBe("WEBP");
      expect(hires.length, file).toBeGreaterThan(8000);
    }
    for (const weakness of allCards().filter((card) => card.basicWeakness)) {
      expect(toCardView(weakness, "zh").orientation).toBe("portrait");
    }
  });
});
