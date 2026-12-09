import { expect, test } from "@playwright/test";
import fs from "node:fs";
import { expectNoSeriousViolations } from "./_axe.mjs";

// Toda preview es documentación publicada: si una página no pasa WCAG 2.1/2.2
// A/AA (ni las reglas best-practice) en lo automatizable, el PR se bloquea.
// axe corre en Chromium y WebKit; el comportamiento va en los tres motores en
// time-scroll.spec.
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
  test(`sin violaciones graves · ${file}`, async ({ page }, testInfo) => {
    await page.goto(url, { waitUntil: "networkidle" });
    /* WebKit puede medir la etiqueta del extended-fab a mitad del fundido de
       colapso (`opacity` + `visibility` discretas) y axe la marca como texto
       de bajo contraste. Se esperan fuentes y transiciones para medir el
       estado final; las animaciones infinitas (loading) se ignoran. */
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      const transitions = document
        .getAnimations()
        .filter((animation) => "transitionProperty" in animation);
      await Promise.all(
        transitions.map((animation) => animation.finished.catch(() => {})),
      );
    });
    /* El anexo se comprueba en una página que siempre trae `incomplete`
       (carrusel): existencia y contenido. Se borra antes para que un fichero
       viejo no oculte la regresión. */
    const annex =
      file === "carousel.html"
        ? `ds-reports/axe-annex/${testInfo.project.name}/sin-violaciones-graves-carousel-html.json`
        : null;
    if (annex) fs.rmSync(annex, { force: true });
    await expectNoSeriousViolations(page, testInfo);
    if (annex) {
      const entry = JSON.parse(fs.readFileSync(annex, "utf8"));
      expect(entry.project).toBe(testInfo.project.name);
      expect(entry.violations).toEqual([]);
      const contrast = entry.incomplete.find(
        (rule) => rule.id === "color-contrast",
      );
      expect(contrast.nodes.length).toBeGreaterThan(0);
      for (const node of contrast.nodes) {
        expect(node.target).toBeTruthy();
        expect(node.html).toBeTruthy();
      }
    }
  });
}
