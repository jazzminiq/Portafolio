// Run with the Vite server active. PORTFOLIO_URL can also target a local preview.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

const url = process.env.PORTFOLIO_URL || "http://127.0.0.1:5174/";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
await mkdir(".qa", { recursive: true });
async function open(viewport, webgl = true) {
  const page = await browser.newPage({ viewport });
  page.setDefaultTimeout(7500);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  if (!webgl) {
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type === "webgl2" ? null : get.call(this, type, ...args);
      };
    });
  }
  await page.goto(url);
  await page.waitForSelector(webgl ? ".loaded" : "footer");
  await page.evaluate(() => document.fonts.ready);
  return page;
}
async function pose(p, n) {
  await p.evaluate((n) => {
    const root = document.querySelector("main");
    const max = root.offsetHeight - innerHeight;
    const start = Number(root.dataset.coverLength) * innerHeight;
    scrollTo(
      0,
      start +
        ((n - 1) * (max - start)) /
          (document.querySelectorAll(".spread").length - 1),
    );
  }, n);
  await p.waitForTimeout(810);
}
async function inspect(p, scene) {
  await p.waitForSelector('.world[data-model="' + scene + '"]');
  assert.equal(await p.locator(".passage:visible").count(), 0);
  assert.equal(await p.locator("canvas").count(), 1);
}
try {
  const page = await open({ width: 1440, height: 810 });
  await pose(page, 4);
  assert.equal(await page.locator(".windows ellipse").count(), 40);
  assert.equal(await page.locator(".windows path, .windows rect").count(), 0);
  const next = page.locator("footer button").first();
  await next.click();
  await inspect(page, "lock");
  await page.waitForTimeout(560);
  await page.mouse.wheel(0, -450);
  await page.waitForTimeout(960);
  assert(await page.locator(".city:not([inert])").count());
  await pose(page, 4.35);
  await inspect(page, "lock");
  await page.screenshot({ path: ".qa/puerta.png" });
  await pose(page, 4.51);
  await inspect(page, "lock");
  await page.screenshot({ path: ".qa/umbral.png" });
  await next.click();
  await page.waitForSelector(".archives:not([inert]) button");
  await page.waitForFunction(() => {
    const root = document.querySelector("main");
    const start = Number(root.dataset.coverLength) * innerHeight;
    const step =
      (root.offsetHeight - innerHeight - start) /
      (document.querySelectorAll(".spread").length - 1);
    return Math.abs(scrollY - start - 4 * step) < 1;
  });
  assert.equal(await page.locator(".world[data-model]").count(), 0);
  for (const [pos, model] of [
    [4.42, "lock"],
    [2.46, "atlas"],
    [1.48, "volume"],
    [5.55, "volume"],
  ]) {
    await pose(page, pos);
    await inspect(page, model);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await pose(page, 4.34);
  await inspect(page, "lock");
  await page.screenshot({ path: ".qa/puerta-movil.png" });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForSelector(".city:not([inert]) button");
  assert.equal(await page.locator("canvas").count(), 0);
  await next.click();
  await page.waitForSelector(".archives:not([inert]) button");
  await page.close();
  const fallback = await open({ width: 1280, height: 720 }, false);
  await pose(fallback, 4.37);
  assert.equal(await fallback.locator("canvas").count(), 0);
  assert(await fallback.locator(".lock svg").isVisible());
  await fallback.screenshot({ path: ".qa/puerta-sin-webgl.png" });
  await pose(fallback, 5);
  await fallback.locator(".archives button").click();
  assert.equal(await fallback.locator(".shelf button").count(), 7);
  assert.deepEqual(errors, []);
  console.log(
    "Passed: interruption, reverse scroll, 3D models, portrait, reduced motion, SVG fallback, project access.",
  );
} finally {
  await browser.close();
}
