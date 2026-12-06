import { expect, test } from "@playwright/test";

test("fixture 600 · alto contraste", async ({ page }) => {
  await page.emulateMedia({ contrast: "more" });
  await page.setViewportSize({ width: 600, height: 900 });
  await page.goto("/preview/visual.html", { waitUntil: "networkidle" });
  await page.evaluate(async () => {
    document.documentElement.dataset.mode = "dark";
    await document.fonts.ready;
  });
  await page.waitForTimeout(150);
  await expect(page).toHaveScreenshot("visual-600-contrast.png", {
    fullPage: true,
  });
});
