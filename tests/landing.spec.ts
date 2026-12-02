import { expect, test } from "@playwright/test";

const sizes = [
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
] as const;

for (const lang of ["zh", "en"] as const) {
  for (const size of sizes) {
    test(`landing ${lang} ${size.width}x${size.height} starts a game without overlapping text`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.addInitScript((language) => {
        localStorage.setItem("notz-lang", language);
        localStorage.removeItem("notz-save-v1");
      }, lang);
      await page.goto("./");
      await page.waitForSelector(".home");
      await expect(page.locator(".lang-toggle")).toHaveCount(2);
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
        const nodes = [...document.querySelectorAll(".home *")].flatMap((el) => {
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
      const start = page.locator(".start-hero");
      await expect(start).toBeVisible();
      await start.click();
      await page.waitForSelector(".setup-screen");
      await page.locator(".start-game").click();
      await page.waitForSelector(".table");
      await expect(page.locator(".lang-toggle")).toHaveCount(0);
    });
  }
}
