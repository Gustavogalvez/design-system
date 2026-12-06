import { test } from "@playwright/test";
import fs from "node:fs";
import { expectNoSeriousViolations } from "./_axe.mjs";

// Toda preview es documentación publicada: si una página no pasa WCAG 2.1 A/AA
// en lo automatizable, el PR se bloquea. axe corre en Chromium (motor de
// referencia); el comportamiento va en los tres motores en time-scroll.spec.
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
  test(`sin violaciones graves · ${file}`, async ({ page }) => {
    await page.goto(url, { waitUntil: "networkidle" });
    await expectNoSeriousViolations(page);
  });
}
