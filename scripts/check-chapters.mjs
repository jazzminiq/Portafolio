import { chromium } from "playwright";
import sharp from "sharp";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
await mkdir(".qa", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  await page.goto(process.env.PORTFOLIO_URL || "http://127.0.0.1:5174/");
  await page.waitForSelector(".loaded");
  await page.evaluate(() => document.fonts.ready);
  const distances = await page.evaluate(() => ({
    start: Number(document.querySelector("main").dataset.coverLength),
    count: document.querySelectorAll(".spread").length,
  }));
  const shoot = async (width, n) => {
    await page.evaluate(
      ({ n, start, count }) => {
        const total = document.querySelector("main").offsetHeight - innerHeight;
        const first = start * innerHeight;
        scrollTo(
          0,
          n === 0 ? 0 : first + ((n - 1) * (total - first)) / (count - 1),
        );
      },
      { n, ...distances },
    );
    await page.waitForTimeout(660);
    await sharp(await page.screenshot())
      .resize(Math.min(width, 900))
      .png()
      .toFile(".qa/view" + width + "-" + n + ".png");
    if (Number.isInteger(n) && n > 0) {
      const active = page.locator(".spread:not([inert])");
      const btn = active.locator("button");
      const box = await btn.boundingBox();
      console.log(
        n,
        await active.getAttribute("class"),
        Math.round(box?.y ?? -1),
      );
      await btn.click();
      assert(await page.locator("dialog").isVisible());
      await page.keyboard.press("Escape");
    }
  };
  for (const [width, height] of [
    [1440, 810],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    for (let n = 0; n <= 7; n += width === 1440 && n >= 1 ? 0.5 : 1)
      await shoot(width, n);
  }
  await page.getByText("EN", { exact: true }).click();
  await page.locator(".menu").click();
  await page.locator(".options button").nth(3).click();
  await page.waitForTimeout(500);
  assert(await page.locator(".santa button").isVisible());
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator("footer button").first().click();
  await page.waitForTimeout(300);
  assert(await page.locator(".city button").isVisible());
  await page.locator(".city button").click();
  assert.equal(
    await page.locator("details[open] summary").innerText(),
    "Forty voices",
  );
  await page.keyboard.press("Escape");
  console.log("errors", errors);
  assert.equal(errors.length, 0);
} finally {
  await browser.close();
}
