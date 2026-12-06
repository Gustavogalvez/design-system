import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// La matriz de motores cubre el comportamiento; axe se ejecuta en Chromium,
// que es el motor de referencia de la suite visual.
const PAGES = [
  { url: "/preview/time-picker.html#estatico", name: "time picker" },
  { url: "/preview.html", name: "portada" },
  { url: "/preview/visual.html", name: "fixture visual" },
];

for (const { url, name } of PAGES) {
  test(`sin violaciones graves · ${name}`, async ({ page }) => {
    await page.goto(url, { waitUntil: "networkidle" });
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const blocking = results.violations.filter((violation) =>
      ["serious", "critical"].includes(violation.impact),
    );
    expect(
      blocking.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        nodes: violation.nodes.map((node) => node.target.join(" ")).slice(0, 5),
      })),
    ).toEqual([]);
  });
}
