import { expect, test } from "@playwright/test";
import fs from "node:fs";
import { expectNoSeriousViolations } from "./_axe.mjs";

test.use({ colorScheme: "light" });

const pages = [
  { file: "portada", url: "/preview.html" },
  { file: "galería", url: "/gallery.html" },
  ...fs
    .readdirSync("preview")
    .filter((file) => file.endsWith(".html"))
    .sort()
    .map((file) => ({
      file,
      url: `/preview/${file}${file === "time-picker.html" ? "#estatico" : ""}`,
    })),
];

for (const { file, url } of pages) {
  test(`sin violaciones graves en claro · ${file}`, async ({ page }) => {
    await page.addInitScript(() => {
      try {
        localStorage.setItem("gallery-mode", "light");
      } catch {
        /* almacenamiento bloqueado */
      }
    });
    await page.goto(url, { waitUntil: "networkidle" });
    if (file === "visual.html") {
      await page.evaluate(() => {
        document.documentElement.dataset.mode = "light";
      });
    }
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.dataset.mode))
      .toBe("light");
    expect(
      await page.evaluate(
        () => getComputedStyle(document.documentElement).colorScheme,
      ),
    ).toBe("light");
    await expectNoSeriousViolations(page);
  });
}
