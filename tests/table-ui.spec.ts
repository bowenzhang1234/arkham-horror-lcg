import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { mkdirSync } from "node:fs";

const playing = JSON.parse(readFileSync(new URL("./fixtures/playing.json", import.meta.url), "utf8"));

function withDiscard(raw: typeof playing) {
  const save = structuredClone(raw);
  const player = save.game.investigators["01004"];
  const deck = player.deck as string[];
  const discarded = deck.splice(0, 4);
  player.discard = [...discarded].reverse();
  const hand = player.hand as string[];
  const equipped = hand.findIndex((id: string) => id.startsWith("01075"));
  if (equipped >= 0) player.play.push(hand.splice(equipped, 1)[0]);
  const encounter = save.game.encounterDeck as string[];
  const index = encounter.indexOf("01118#35");
  const enemy = index >= 0 ? encounter.splice(index, 1)[0] : encounter.pop();
  save.game.encounterDiscard = ["01159#37"];
  const drawn = save.game.encounterDeck as string[];
  const treachery = drawn.pop();
  if (treachery) save.game.encounterDiscard.push(treachery);
  if (enemy) {
    save.game.cards[enemy].locationId = "01111";
  }
  return save;
}

test("agenda modal, face-up discard, and the location stage", async ({ page }) => {
  const save = withDiscard(playing);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(({ blob, language }) => {
    localStorage.setItem("notz-lang", language);
    localStorage.setItem("notz-save-v1", JSON.stringify(blob));
  }, { blob: save, language: "zh" });
  await page.goto("/");
  await page.waitForSelector(".table");
  const plate = page.locator(".scene-plate");
  await expect(plate).toBeVisible();
  const fit = await plate.evaluate((el) => getComputedStyle(el).objectFit);
  const filter = await plate.evaluate((el) => getComputedStyle(el).filter);
  expect(fit).toBe("cover");
  expect(filter === "none" || filter === "").toBe(true);
  await expect(page.locator(".loc-name")).toContainText("书房");
  await expect(page.locator(".loc-rules")).toContainText("门");
  await expect(page.locator(".minimap-links line")).toHaveCount(4);
  await expect(page.locator(".minimap-cell.here")).toContainText("书房");
  await expect(page.locator(".story-summary.agenda")).toContainText("点击查看");
  await expect(page.locator(".story-summary.agenda")).toContainText("0/3");
  const discard = page.locator(".pile-icon.discard");
  await expect(discard).toHaveAttribute("data-count", "4");
  await expect(discard).toHaveClass(/has-card/);
  await expect(discard.locator("img")).toBeVisible();
  const encounter = page.locator(".pile-icon.encounter");
  await expect(encounter).not.toHaveClass(/is-empty/);
  await expect(encounter.locator("img")).toBeVisible();
  await discard.click();
  await expect(page.locator(".sts-sheet h2")).toContainText("弃牌堆");
  await page.keyboard.press("Escape");
  await expect(page.locator(".sts-sheet")).toHaveCount(0);
  await page.locator(".story-summary.agenda").click();
  await expect(page.locator(".story-sheet .ark-card")).toBeVisible();
  await expect(page.locator(".story-read")).toContainText("到底发生了什么");
  await page.keyboard.press("Escape");
  await expect(page.locator(".story-sheet")).toHaveCount(0);
  await page.locator(".minimap-cell.locked").first().click();
  await expect(page.locator(".loc-note")).toBeVisible();
});

test("collection uses gothic cards", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    localStorage.setItem("notz-lang", "zh");
    localStorage.removeItem("notz-save-v1");
  });
  await page.goto("/");
  await page.locator(".topbar").getByRole("button", { name: "收藏", exact: true }).click();
  await expect(page.locator(".library .ark-card").first()).toBeVisible();
  const icon = page.locator(".library image[href*='/icons/realistic/']").first();
  await expect(icon).toBeAttached();
  await page.locator(".library-card-btn").first().click();
  await expect(page.locator(".library-detail .ark-card.size-zoom")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".library-detail")).toHaveCount(0);
});

test("captures chapter 1 review shots", async ({ page }) => {
  mkdirSync("/opt/cursor/artifacts", { recursive: true });
  const save = withDiscard(playing);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript((blob) => {
    const shot = new URL(location.href).searchParams.get("shot");
    if (shot === "collection") {
      localStorage.setItem("notz-lang", "zh");
      localStorage.removeItem("notz-save-v1");
      return;
    }
    localStorage.setItem("notz-lang", shot === "en" ? "en" : "zh");
    localStorage.setItem("notz-save-v1", JSON.stringify(blob));
  }, save);
  await page.goto("/?shot=zh");
  await page.waitForSelector(".loc-name");
  await page.screenshot({ path: "/opt/cursor/artifacts/ch1-table-1440-v3.png" });
  await page.locator(".story-summary.agenda").click();
  await page.locator(".story-sheet .ark-card").waitFor();
  await page.screenshot({ path: "/opt/cursor/artifacts/ch1-agenda-modal-v3.png" });
  await page.goto("/?shot=en");
  await page.waitForSelector(".loc-name");
  await expect(page.locator(".loc-name")).toHaveText("Study");
  await page.screenshot({ path: "/opt/cursor/artifacts/ch1-table-1440-v3-en.png" });
  await page.goto("/?shot=collection");
  await page.locator(".topbar").getByRole("button", { name: "收藏", exact: true }).click();
  await page.locator(".library .ark-card").first().waitFor();
  await page.screenshot({ path: "/opt/cursor/artifacts/ch1-collection-v3.png" });
});
