import { describe, expect, it } from "vitest";
import { studioCards, studioIds } from "../src/studio/catalog.ts";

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
});
