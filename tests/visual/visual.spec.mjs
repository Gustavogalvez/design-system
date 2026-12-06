import { expect, test } from "@playwright/test";

const URL = "/preview/visual.html";

async function load(page, options = {}) {
  const { mode = "dark", dir = "ltr", reduced = false, zoom = false } = options;
  if (reduced) await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(URL, { waitUntil: "networkidle" });
  await page.evaluate(
    async ({ mode, dir, zoom }) => {
      document.documentElement.dataset.mode = mode;
      document.documentElement.dir = dir;
      document.documentElement.lang = dir === "rtl" ? "ar" : "es";
      if (zoom) document.documentElement.style.fontSize = "32px";
      await document.fonts.ready;
    },
    { mode, dir, zoom },
  );
  await page.waitForTimeout(150);
}

for (const width of [320, 600, 1440]) {
  test(`fixture ${width} · oscuro`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await load(page);
    await expect(page).toHaveScreenshot(`visual-${width}-dark.png`, {
      fullPage: true,
    });
  });
}

test("fixture 600 · claro", async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 900 });
  await load(page, { mode: "light" });
  await expect(page).toHaveScreenshot("visual-600-light.png", {
    fullPage: true,
  });
});

test("fixture 600 · RTL", async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 900 });
  await load(page, { dir: "rtl" });
  await expect(page).toHaveScreenshot("visual-600-rtl.png", {
    fullPage: true,
  });
});

test("fixture 600 · reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 900 });
  await load(page, { reduced: true });
  await expect(page).toHaveScreenshot("visual-600-reduced.png", {
    fullPage: true,
  });
});

test("fixture 600 · texto al 200 %", async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 900 });
  await load(page, { zoom: true });
  await expect(page).toHaveScreenshot("visual-600-zoom.png", {
    fullPage: true,
  });
});
