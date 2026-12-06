import { expect, test } from "@playwright/test";

test("galería de las 35 formas exactas", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 1250 });
  await page.goto("/preview/shapes.html", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator("#biblioteca-exacta")).toHaveScreenshot(
    "shapes-exact.png",
    { animations: "disabled" },
  );
});
