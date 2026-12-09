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
  },
  {
    file: "navigation-rail.html",
    shell: ".dark-panel .shell",
    content: ".dark-panel .shell__body > :last-child",
  },
];

for (const { file, shell, content } of cases) {
  test(`móvil: ${file} mantiene el texto dentro del panel y sin contraste grave`, async ({
    page,
  }) => {
    await page.goto(`/preview/${file}`, { waitUntil: "networkidle" });

    const geometry = await page.evaluate(
      ({ shellSelector, contentSelector }) => {
        const shell = document.querySelector(shellSelector);
        const content = document.querySelector(contentSelector);
        if (!shell || !content) return null;
        const shellRect = shell.getBoundingClientRect();
        const contentRect = content.getBoundingClientRect();
        return {
          shellBottom: shellRect.bottom,
          contentBottom: contentRect.bottom,
          fits: contentRect.bottom <= shellRect.bottom + 1,
        };
      },
      { shellSelector: shell, contentSelector: content },
    );
    expect(geometry, "faltan el panel o el contenido").not.toBeNull();
    expect(geometry, JSON.stringify(geometry)).toMatchObject({ fits: true });

    const pageWidth = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(pageWidth.scrollWidth, JSON.stringify(pageWidth)).toBeLessThanOrEqual(
      pageWidth.innerWidth + 1,
    );

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"])
      .analyze();
    expect(
      results.violations.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        nodes: violation.nodes.length,
      })),
    ).toEqual([]);
  });
}
