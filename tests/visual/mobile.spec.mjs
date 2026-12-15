import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// M-02: a 360 px las cáscaras de demostración de navigation-drawer y
// navigation-rail desbordan su panel y el texto cae sobre el fondo de la
// página, perdiendo contraste. A 600 px no ocurre, así que la puerta de axe
// existente no lo veía.
test.use({ viewport: { width: 360, height: 844 }, isMobile: true, hasTouch: true });

const cases = [
  {
    file: "navigation-drawer.html",
    shell: ".theme-panel .shell--compact",
    content: ".theme-panel .shell--compact .shell__content > :last-child",
    desktopBlockSize: 352,
  },
  {
    file: "navigation-rail.html",
    shell: ".dark-panel .shell",
    content: ".dark-panel .shell__body > :last-child",
    desktopBlockSize: 416,
  },
];

const geometryOf = (page, shell, content) =>
  page.evaluate(
    ({ shellSelector, contentSelector }) => {
      const shellElement = document.querySelector(shellSelector);
      const contentElement = document.querySelector(contentSelector);
      if (!shellElement || !contentElement) return null;
      const shellRect = shellElement.getBoundingClientRect();
      const contentRect = contentElement.getBoundingClientRect();
      return {
        shellBottom: shellRect.bottom,
        contentBottom: contentRect.bottom,
        fits: contentRect.bottom <= shellRect.bottom + 1,
        blockSize: getComputedStyle(shellElement).blockSize,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      };
    },
    { shellSelector: shell, contentSelector: content },
  );

for (const { file, shell, content, desktopBlockSize } of cases) {
  test(`móvil: ${file} mantiene el texto dentro del panel y sin contraste grave`, async ({
    page,
  }) => {
    await page.goto(`/preview/${file}`, { waitUntil: "networkidle" });

    for (const width of [320, 390, 430]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(150);
      const geometry = await geometryOf(page, shell, content);
      expect(geometry, "faltan el panel o el contenido").not.toBeNull();
      expect(geometry, `${width}px ${JSON.stringify(geometry)}`).toMatchObject({
        fits: true,
        innerWidth: width,
      });
      expect(
        geometry.scrollWidth,
        `${width}px ${JSON.stringify(geometry)}`,
      ).toBeLessThanOrEqual(width + 1);
    }

    for (const width of [320, 360, 390, 430]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(150);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"])
        .analyze();
      expect(
        results.violations.map((violation) => ({
          width,
          id: violation.id,
          impact: violation.impact,
          nodes: violation.nodes.length,
        })),
      ).toEqual([]);
    }

    // A partir de 480 px la cáscara vuelve a su altura fija de escritorio.
    await page.setViewportSize({ width: 600, height: 900 });
    await page.waitForTimeout(150);
    const desktop = await geometryOf(page, shell, content);
    expect(desktop).not.toBeNull();
    expect(
      Math.abs(Number.parseFloat(desktop.blockSize) - desktopBlockSize),
      JSON.stringify(desktop),
    ).toBeLessThanOrEqual(1);
    expect(desktop.scrollWidth).toBeLessThanOrEqual(601);
  });
}
