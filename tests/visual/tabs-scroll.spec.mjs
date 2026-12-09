import { expect, test } from "@playwright/test";

// C: en tabs desplazables el borde con contenido pendiente debe insinuarse;
// sin JS el CSS sigue igual, pero el behavior marca los extremos.
test.use({ viewport: { width: 390, height: 900 } });

test("tabs desplazables: marca el borde con contenido pendiente", async ({
  page,
}) => {
  await page.goto("/preview/tabs.html", { waitUntil: "networkidle" });
  const scroller = page.locator(".m3-tabs--scrollable .m3-tabs__scroller").first();
  await expect(scroller).toHaveClass(/m3-tabs--scroll-end/);
  await expect(scroller).not.toHaveClass(/m3-tabs--scroll-start/);

  await scroller.evaluate((element) => {
    element.scrollLeft = element.scrollWidth;
  });
  await expect(scroller).toHaveClass(/m3-tabs--scroll-start/);
  await expect(scroller).not.toHaveClass(/m3-tabs--scroll-end/);

  await scroller.evaluate((element) => {
    element.scrollLeft = 0;
  });
  await expect(scroller).toHaveClass(/m3-tabs--scroll-end/);
  await expect(scroller).not.toHaveClass(/m3-tabs--scroll-start/);
});
