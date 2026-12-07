import { expect, test } from "@playwright/test";

// Referencias pixel del time picker: esfera (vibrant y clara), entrada de
// texto y scroll, más las variantes de 320 px. Las animaciones se congelan
// para que la captura sea determinista.
const URL = "/preview/time-picker.html#estatico";

async function load(page) {
  await page.goto(URL, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
}

test.describe("time picker visual", () => {
  test.use({ viewport: { width: 600, height: 900 } });

  test("esfera vibrant 10:10", async ({ page }) => {
    await load(page);
    await expect(page.locator("#tp1")).toHaveScreenshot(
      "tp-dial-vibrant.png",
      { animations: "disabled" },
    );
  });

  test("esfera clara 10:10", async ({ page }) => {
    await load(page);
    await expect(page.locator("#tp4")).toHaveScreenshot("tp-dial-light.png", {
      animations: "disabled",
    });
  });

  test("entrada de texto 10:10", async ({ page }) => {
    await load(page);
    await expect(page.locator("#tp2")).toHaveScreenshot("tp-input.png", {
      animations: "disabled",
    });
  });

  test("scroll 10:10", async ({ page }) => {
    await load(page);
    await expect(page.locator("#tp-scroll")).toHaveScreenshot("tp-scroll.png", {
      animations: "disabled",
    });
  });

  test("esfera a 320", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await load(page);
    await expect(page.locator("#tp6")).toHaveScreenshot("tp-dial-320.png", {
      animations: "disabled",
    });
  });

  test("scroll a 320", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await load(page);
    await expect(page.locator("#tp-scroll")).toHaveScreenshot(
      "tp-scroll-320.png",
      { animations: "disabled" },
    );
  });
});
