import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium, webkit } from "playwright-core";

const base = "http://127.0.0.1:5859";
const xml = await readFile("out/sitemap.xml", "utf8");
const routes = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]).pathname);
assert.ok(routes.includes("/") && routes.includes("/expertise/") && routes.includes("/contact/"));
const results = [];
const dir = "browser-review";
await mkdir(dir, { recursive: true });

for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  const name = engine.name();
  const errors = [];
  try {
    const context = await browser.newContext({ locale: "en-GB", reducedMotion: "reduce", serviceWorkers: "block" });
    await context.route("**/*", r => new URL(r.request().url()).origin === base ? r.continue() : r.abort());
    const page = await context.newPage();
    page.on("pageerror", error => errors.push(error.message));
    for (const route of routes) {
      const response = await page.goto(base + route);
      assert.equal(response.status(), 200, route);
      await page.locator("h1").first().waitFor();
      for (const width of [320, 390, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: width < 700 ? 844 : 900 });
        const geometry = await page.evaluate(async () => {
          await document.fonts.ready;
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          const h1 = document.querySelector("h1");
          const title = h1.getBoundingClientRect();
          return {
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            headingVisible: title.width > 0 && title.left >= -1 && title.right <= innerWidth + 1,
            size: parseFloat(getComputedStyle(h1).fontSize),
          };
        });
        results.push({ name, route, width, ...geometry });
        if (route === "/" && (width === 390 || width === 1440)) {
          await page.screenshot({ path: dir + "/" + name + "-" + width + ".jpg", quality: 88, animations: "disabled" });
        }
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(base + "/", { waitUntil: "networkidle" });
    const toggle = page.locator(".menu-toggle");
    await toggle.click();
    await page.locator('#mobile-menu:not([inert]) nav a').first().waitFor();
    assert.equal(await toggle.getAttribute("aria-expanded"), "true");
    await page.keyboard.press("Escape");
    await page.locator('.menu-toggle[aria-expanded="false"]').waitFor();
    assert.ok(await toggle.evaluate(n => n === document.activeElement));
    const tabs = page.locator(".capability-explorer [role=tab]");
    await tabs.first().focus();
    await page.keyboard.press("ArrowRight");
    await page.locator('#capability-panel[data-direction="forward"]').waitFor();
    assert.equal(await tabs.nth(1).getAttribute("aria-selected"), "true");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.keyboard.press("ArrowLeft");
    await page.locator('#capability-panel[data-direction="back"]').waitFor();
    assert.equal(await tabs.first().getAttribute("aria-selected"), "true");
    assert.ok(await tabs.first().evaluate(n => n === document.activeElement));
    assert.deepEqual(errors, []);
    console.log(name, routes.length, "routes, five widths, menu focus, tab direction and reduced motion passed");
  } finally {
    await browser.close();
    await writeFile(dir + "/layout.json", JSON.stringify(results, null, 2) + "\n");
  }
}
assert.deepEqual(results.filter(r => r.overflow > 1 || !r.headingVisible), []);
console.log(results.length, "responsive layout checks passed");
