import { expect, test } from "@playwright/test";

const ROWS = [
  { id: "heroes-zoom-zh", size: "zoom" },
  { id: "heroes-zoom-en", size: "zoom" },
  { id: "heroes-hand-zh", size: "hand" },
  { id: "heroes-hand-en", size: "hand" },
] as const;

test("investigator cards share one size and keep the name clear", async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto("./studio.html?view=icons");
  for (const row of ROWS) {
    const report = await page.locator(`#${row.id} .ark-card`).evaluateAll((cards) => cards.map((card) => {
      const name = card.querySelector(".ark-title strong") as HTMLElement;
      const vitals = card.querySelector(".ark-vitals") as HTMLElement;
      const role = card.querySelector(".ark-role") as HTMLElement;
      const range = document.createRange();
      range.selectNodeContents(name);
      const ink = range.getBoundingClientRect();
      const vitalBox = vitals.getBoundingClientRect();
      const roleBox = role.getBoundingClientRect();
      const cardBox = card.getBoundingClientRect();
      return {
        id: card.getAttribute("data-card"),
        width: Math.round(cardBox.width),
        height: Math.round(cardBox.height),
        text: name.textContent ?? "",
        font: getComputedStyle(name).fontSize,
        overflow: name.scrollWidth > name.clientWidth + 1,
        clipped: getComputedStyle(name).textOverflow === "ellipsis",
        gapRight: Math.round(vitalBox.left - ink.right),
        gapBelow: Math.round(roleBox.top - ink.bottom),
        overlapsVitals: ink.right > vitalBox.left - 1 && ink.bottom > vitalBox.top + 1 && ink.top < vitalBox.bottom - 1,
        overlapsRole: ink.bottom > roleBox.top - 1 && ink.right > roleBox.left + 1 && ink.left < roleBox.right - 1,
      };
    }));
    expect(report, row.id).toHaveLength(5);
    const [first] = report;
    for (const hero of report) {
      expect(hero.width, `${row.id} ${hero.id} width`).toBe(first.width);
      expect(hero.height, `${row.id} ${hero.id} height`).toBe(first.height);
      expect(hero.overflow, `${row.id} ${hero.text}`).toBe(false);
      expect(hero.clipped, `${row.id} ${hero.text}`).toBe(false);
      expect(hero.overlapsVitals, `${row.id} ${hero.text}`).toBe(false);
      expect(hero.overlapsRole, `${row.id} ${hero.text}`).toBe(false);
      expect(hero.gapRight, `${row.id} ${hero.text} space before health`).toBeGreaterThanOrEqual(24);
      expect(hero.gapBelow, `${row.id} ${hero.text} space above occupation`).toBeGreaterThanOrEqual(8);
    }
  }
});
