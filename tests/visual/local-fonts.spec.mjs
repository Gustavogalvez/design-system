import { expect, test } from "@playwright/test";

// F-03/F-04: la demo no depende de Google Fonts y las fuentes self-host
// (Roboto Flex, Roboto Mono y los iconos usados) se sirven desde el repo.
const pages = [
  "/preview/typography.html",
  "/preview/button.html",
  "/preview.html",
  "/gallery.html",
];

for (const url of pages) {
  test(`fuentes locales y sin terceros · ${url}`, async ({ page }) => {
    const externos = [];
    page.on("request", (request) => {
      if (/fonts\.(googleapis|gstatic)\.com/.test(request.url())) {
        externos.push(request.url());
      }
    });
    const fuentes = [];
    page.on("response", (response) => {
      if (response.url().includes("/preview/fonts/")) {
        fuentes.push({ url: response.url(), status: response.status() });
      }
    });

    await page.goto(url, { waitUntil: "networkidle" });

    expect(externos).toEqual([]);
    expect(fuentes.length).toBeGreaterThan(0);
    for (const font of fuentes) {
      expect(font.status, font.url).toBe(200);
    }

    const loaded = await page.evaluate(() => ({
      flex: document.fonts.check('16px "Roboto Flex"'),
      mono: document.fonts.check('16px "Roboto Mono"'),
      iconos: document.fonts.check('24px "Material Symbols Outlined"'),
    }));
    expect(loaded).toEqual({ flex: true, mono: true, iconos: true });

    // La ligadura del icono mide lo que la caja, no lo que la palabra.
    const icon = await page.evaluate(() => {
      const element = document.querySelector(".m3-icon");
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      return {
        text: (element.textContent ?? "").trim(),
        width: rect.width,
        size: Number.parseFloat(getComputedStyle(element).fontSize),
      };
    });
    if (icon) {
      expect(icon.text).toBeTruthy();
      expect(icon.width).toBeLessThanOrEqual(icon.size + 4);
    }
  });
}
