import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

const sizes = [
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
] as const;

const mulligan = readFileSync(new URL("./fixtures/mulligan.json", import.meta.url), "utf8");
const playing = readFileSync(new URL("./fixtures/playing.json", import.meta.url), "utf8");

for (const lang of ["zh", "en"] as const) {
  for (const phase of ["mulligan", "play"] as const) {
    for (const size of sizes) {
      test(`${lang} ${phase} ${size.width}x${size.height} has no overlapping text`, async ({ page }) => {
        await page.setViewportSize(size);
        await page.addInitScript(({ save, language }) => {
          localStorage.setItem("notz-lang", language);
          localStorage.setItem("notz-save-v1", save);
        }, { save: phase === "mulligan" ? mulligan : playing, language: lang });
        await page.goto("./");
        await page.waitForSelector(".table");
        await expect(page.locator(".lang-toggle")).toHaveCount(0);
        if (phase === "play") {
          const deckClear = await page.evaluate(() => {
            const pile = document.querySelector(".hud-corner.left .pile-icon.draw");
            const badge = pile?.querySelector("b");
            const energy = document.querySelector(".hud-corner.left .energy");
            if (!(pile instanceof HTMLElement) || !(badge instanceof HTMLElement) || !(energy instanceof HTMLElement)) return "missing";
            const boxes = [pile, badge, energy].map((el) => el.getBoundingClientRect());
            const [deck, count, resources] = boxes;
            const hits = (a: DOMRect, b: DOMRect) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
            if (hits(deck, resources) || hits(count, resources)) return "overlap";
            return "clear";
          });
          expect(deckClear).toBe("clear");
        }
        const overlaps = await page.evaluate(() => {
          function visibleRect(el: HTMLElement): DOMRect | null {
            let rect = el.getBoundingClientRect();
            let parent = el.parentElement;
            while (parent) {
              const style = getComputedStyle(parent);
              if (/(auto|scroll|hidden)/.test(`${style.overflow}${style.overflowY}${style.overflowX}`)) {
                const clip = parent.getBoundingClientRect();
                const left = Math.max(rect.left, clip.left);
                const top = Math.max(rect.top, clip.top);
                const right = Math.min(rect.right, clip.right);
                const bottom = Math.min(rect.bottom, clip.bottom);
                if (right - left < 2 || bottom - top < 2) return null;
                rect = new DOMRect(left, top, right - left, bottom - top);
              }
              parent = parent.parentElement;
            }
            if (rect.bottom <= 0 || rect.right <= 0 || rect.top >= innerHeight || rect.left >= innerWidth) return null;
            return rect;
          }
          const nodes = [...document.querySelectorAll(".table *")].flatMap((el) => {
            if (!(el instanceof HTMLElement)) return [];
            const style = getComputedStyle(el);
            if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) return [];
            const direct = [...el.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && (node.textContent ?? "").trim().length > 0);
            if (!direct) return [];
            const rect = visibleRect(el);
            return rect ? [{ el, rect }] : [];
          });
          const hits: string[] = [];
          for (let i = 0; i < nodes.length; i++) {
            for (let j = i + 1; j < nodes.length; j++) {
              const a = nodes[i]!;
              const b = nodes[j]!;
              if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
              const ar = a.rect;
              const br = b.rect;
              const overlap = ar.left < br.right - 2 && ar.right > br.left + 2 && ar.top < br.bottom - 2 && ar.bottom > br.top + 2;
              if (!overlap) continue;
              const area = Math.max(0, Math.min(ar.right, br.right) - Math.max(ar.left, br.left)) * Math.max(0, Math.min(ar.bottom, br.bottom) - Math.max(ar.top, br.top));
              if (area < 12) continue;
              hits.push(`${a.el.innerText.slice(0, 24)} ∩ ${b.el.innerText.slice(0, 24)}`);
            }
          }
          return hits.slice(0, 12);
        });
        expect(overlaps).toEqual([]);
      });
    }
  }
}
