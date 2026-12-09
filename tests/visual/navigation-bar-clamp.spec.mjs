import { expect, test } from "@playwright/test";

// C: la variante horizontal no hace scroll; las etiquetas largas se truncan
// y todos los destinos caben en la barra.
test.use({ viewport: { width: 390, height: 900 } });

for (const width of [390, 320]) {
  test(`navigation bar horizontal cabe a ${width} px sin scroll`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/preview/navigation-bar.html", {
      waitUntil: "networkidle",
    });
    const list = page.locator(".m3-navigation-bar--horizontal .m3-navigation-bar__list").first();
    const metrics = await list.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const destinations = [...element.querySelectorAll(".m3-navigation-bar__destination")];
      return {
        scrollWidth: element.scrollWidth,
        clientWidth: element.clientWidth,
        left: rect.left,
        right: rect.right,
        pageWidth: document.documentElement.scrollWidth,
        viewport: window.innerWidth,
        destinations: destinations.map((destination) => {
          const box = destination.getBoundingClientRect();
          const label = destination.querySelector(".m3-navigation-bar__label");
          const style = getComputedStyle(label);
          return {
            left: box.left,
            right: box.right,
            labelOverflow: style.textOverflow,
            labelWhiteSpace: style.whiteSpace,
            labelFits: label.scrollWidth <= label.clientWidth + 1,
          };
        }),
      };
    });
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
    expect(metrics.pageWidth).toBeLessThanOrEqual(metrics.viewport + 1);
    for (const destination of metrics.destinations) {
      expect(destination.left).toBeGreaterThanOrEqual(metrics.left - 1);
      expect(destination.right).toBeLessThanOrEqual(metrics.right + 1);
    }
    expect(
      metrics.destinations.some(
        (destination) =>
          destination.labelOverflow === "ellipsis" &&
          destination.labelWhiteSpace === "nowrap",
      ),
    ).toBe(true);
    if (width === 390) {
      // En el ancho de móvil habitual las etiquetas cortas se leen enteras.
      expect(metrics.destinations.every((destination) => destination.labelFits)).toBe(
        true,
      );
    }
  });
}
