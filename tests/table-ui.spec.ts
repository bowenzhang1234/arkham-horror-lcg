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
  await page.goto("./");
  await page.waitForSelector(".table");
  const plate = page.locator(".scene-plate");
  await expect(plate).toBeVisible();
  const fit = await plate.evaluate((el) => getComputedStyle(el).objectFit);
  const filter = await plate.evaluate((el) => getComputedStyle(el).filter);
  expect(fit).toBe("cover");
  expect(filter === "none" || filter === "").toBe(true);
  await expect(page.locator(".loc-name")).toContainText("书房");
  await expect(page.locator(".loc-stats")).not.toContainText("Study");
  await expect(page.locator(".loc-rules")).toContainText("门");
  await expect(page.locator(".loc-copy")).not.toContainText("The door");
  await expect(page.locator(".topbar")).toContainText("狂热之夜");
  await expect(page.locator(".stage-bar")).toContainText("聚集于此");
  await expect(page.locator(".stage-bar")).toContainText("调查阶段");
  await expect(page.locator(".topbar").getByRole("button", { name: "收藏", exact: true })).toHaveCount(0);
  await expect(page.locator(".topbar").getByRole("button", { name: "规则提示" })).toHaveCount(0);
  const headerGap = await page.evaluate(() => {
    const brand = document.querySelector(".brand h1")!.getBoundingClientRect();
    const bar = document.querySelector(".stage-bar")!.getBoundingClientRect();
    return Math.abs((brand.top + brand.height / 2) - (bar.top + bar.height / 2));
  });
  expect(headerGap).toBeLessThan(12);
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
  await expect(page.locator(".story-sheet .story-read")).toHaveCount(0);
  await expect(page.locator(".story-bar")).toContainText("毁灭 0/3");
  await expect(page.locator(".story-bar")).toContainText("关闭");
  await expect(page.locator(".story-sheet")).not.toContainText("When it flips");
  await page.keyboard.press("Escape");
  await expect(page.locator(".story-sheet")).toHaveCount(0);
  await page.locator(".minimap-open").click();
  await expect(page.locator(".move-map")).toBeVisible();
  await expect(page.locator(".move-node.here")).toContainText("书房");
  await expect(page.locator(".move-traveler")).toBeVisible();
  await page.locator(".move-map-cancel").click();
  await expect(page.locator(".move-map")).toHaveCount(0);
  await expect(page.locator(".loc-name")).toHaveText("书房");
});

test("hovering Arcane Initiate shows her printed ability text", async ({ page }) => {
  const save = withDiscard(playing);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript((blob) => {
    localStorage.setItem("notz-lang", "zh");
    localStorage.setItem("notz-save-v1", JSON.stringify(blob));
  }, save);
  await page.goto("./");
  await page.waitForSelector(".table");
  const card = page.locator('.hand-card [data-card="01063"]');
  await card.hover();
  const zoom = page.locator(".ark-zoom-layer");
  await expect(zoom).toBeVisible();
  await expect(zoom).toContainText("新晋术士");
  await expect(zoom).toContainText("她入场时");
  await expect(zoom).toContainText("法术");
  const readable = await zoom.locator(".ark-fit").evaluate((el) => {
    const box = el.getBoundingClientRect();
    return box.height > 20 && el.scrollHeight <= el.clientHeight + 2;
  });
  expect(readable).toBe(true);
});

test("travel along a connection spends the move only after the walk", async ({ page }) => {
  const save = withDiscard(playing);
  save.game.locations["01112"].inPlay = true;
  save.game.locations["01112"].revealed = true;
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript((blob) => {
    localStorage.setItem("notz-lang", "zh");
    localStorage.setItem("notz-save-v1", JSON.stringify(blob));
  }, save);
  await page.goto("./");
  await page.waitForSelector(".loc-name");
  await page.getByRole("button", { name: "移动", exact: true }).click();
  await expect(page.locator(".move-node[data-location='01112']")).toBeEnabled();
  await expect(page.locator(".move-node[data-location='01114']")).toBeDisabled();
  await page.locator(".move-node[data-location='01114']").click({ force: true });
  await expect(page.locator(".loc-name")).toHaveText("书房");
  await page.locator(".move-node[data-location='01112']").click();
  await expect(page.locator(".move-traveler.is-walking")).toBeVisible();
  await expect(page.locator(".loc-name")).toHaveText("走廊", { timeout: 4000 });
  await expect(page.locator(".move-map")).toHaveCount(0);
});

async function strayLanguage(page: import("@playwright/test").Page, lang: "zh" | "en") {
  return page.evaluate((language) => {
    const roots = [...document.querySelectorAll(".table, .story-sheet, .sts-sheet, .equip-sheet, .hero-sheet, .inspect-sheet, .modal")];
    const hits: string[] = [];
    for (const root of roots) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode();
      while (node) {
        const value = (node.textContent ?? "").replace(/\s+/g, " ").trim();
        const el = node.parentElement;
        node = walker.nextNode();
        if (!value || !el) continue;
        const style = getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width < 1 || rect.height < 1) continue;
        if (language === "zh") {
          const words = value.match(/[A-Za-z]{3,}/g);
          if (words) hits.push(`${words.join(", ")} ← ${value.slice(0, 48)}`);
        } else if (/[\u3400-\u9fff]/.test(value)) {
          hits.push(value.slice(0, 48));
        }
      }
    }
    return hits.slice(0, 12);
  }, lang);
}

test("gameplay stays in one language", async ({ page }) => {
  const save = withDiscard(playing);
  for (const lang of ["zh", "en"] as const) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.addInitScript(({ blob, language }) => {
      localStorage.setItem("notz-lang", language);
      localStorage.setItem("notz-save-v1", JSON.stringify(blob));
    }, { blob: save, language: lang });
    await page.goto("./");
    await page.waitForSelector(".table");
    expect(await strayLanguage(page, lang), `${lang} table`).toEqual([]);
    await page.locator(".pile-icon.discard").click();
    await page.locator(".sts-sheet").waitFor();
    expect(await strayLanguage(page, lang), `${lang} discard`).toEqual([]);
    await page.keyboard.press("Escape");
    await page.keyboard.press("e");
    await page.locator(".equip-sheet").waitFor();
    expect(await strayLanguage(page, lang), `${lang} equipment`).toEqual([]);
    await page.keyboard.press("Escape");
    await page.locator(".story-summary.agenda").click();
    await page.locator(".story-sheet").waitFor();
    expect(await strayLanguage(page, lang), `${lang} agenda`).toEqual([]);
    await page.keyboard.press("Escape");
  }
});

test("collection uses gothic cards", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    localStorage.setItem("notz-lang", "zh");
    localStorage.removeItem("notz-save-v1");
  });
  await page.goto("./");
  await page.locator(".topbar").getByRole("button", { name: "收藏", exact: true }).click();
  await expect(page.locator(".library .ark-card").first()).toBeVisible();
  const icon = page.locator(".library image[href*='/icons/realistic/']").first();
  await expect(icon).toBeAttached();
  await page.locator(".library-card-btn").first().click();
  await expect(page.locator(".library-detail .ark-card.size-zoom")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".library-detail")).toHaveCount(0);
  const overlaps = await page.locator(".library-card-btn").evaluateAll((cards) => {
    const boxes = cards.map((card) => {
      const rect = card.getBoundingClientRect();
      return { text: (card.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 18), rect };
    });
    const hits: string[] = [];
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i]!;
        const b = boxes[j]!;
        const overlap = a.rect.left < b.rect.right - 2 && a.rect.right > b.rect.left + 2 && a.rect.top < b.rect.bottom - 2 && a.rect.bottom > b.rect.top + 2;
        if (!overlap) continue;
        const area = Math.max(0, Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left))
          * Math.max(0, Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top));
        if (area < 12) continue;
        hits.push(`${a.text} ∩ ${b.text}`);
      }
    }
    return hits.slice(0, 8);
  });
  expect(overlaps).toEqual([]);
  await expect(page.locator(".library-card-btn.is-wide").first()).toBeVisible();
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
  await page.goto("./?shot=zh");
  await page.waitForSelector(".loc-name");
  await page.screenshot({ path: "/opt/cursor/artifacts/ch1-table-1440-v4.png" });
  await page.locator(".hand-card").nth(2).hover();
  await page.waitForTimeout(280);
  await page.screenshot({ path: "/opt/cursor/artifacts/ch1-table-1440-v4-hover.png" });
  await page.goto("./?shot=en");
  await page.waitForSelector(".loc-name");
  await expect(page.locator(".loc-name")).toHaveText("Study");
  await expect(page.locator(".loc-copy")).not.toContainText("门不见了");
  await expect(page.locator(".topbar").getByRole("button", { name: "Collection", exact: true })).toHaveCount(0);
  await expect(page.locator(".topbar").getByRole("button", { name: "Rules" })).toHaveCount(0);
  await page.screenshot({ path: "/opt/cursor/artifacts/ch1-table-1440-v4-en.png" });
  await page.goto("./?shot=collection");
  await page.locator(".topbar").getByRole("button", { name: "收藏", exact: true }).click();
  await page.locator(".library-card-btn.is-wide").first().waitFor();
  await page.screenshot({ path: "/opt/cursor/artifacts/ch1-collection-v4.png" });
});
