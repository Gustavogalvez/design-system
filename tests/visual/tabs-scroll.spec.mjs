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
  expect(
    await scroller.evaluate((element) => getComputedStyle(element).maskImage),
  ).not.toBe("none");

  // Estado medio: ambos bordes.
  await scroller.evaluate((element) => {
    element.scrollLeft = (element.scrollWidth - element.clientWidth) / 2;
  });
  await expect(scroller).toHaveClass(/m3-tabs--scroll-start/);
  await expect(scroller).toHaveClass(/m3-tabs--scroll-end/);

  // Con foco de teclado se retira la máscara para no recortar el anillo.
  await scroller.focus();
  expect(
    await scroller.evaluate((element) => getComputedStyle(element).maskImage),
  ).toBe("none");
  // Fuera del scroller la máscara vuelve.
  await page.locator("main button").first().focus();
  expect(
    await scroller.evaluate((element) => getComputedStyle(element).maskImage),
  ).not.toBe("none");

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

  // Selección programática de una pestaña fuera de vista: ensureVisible
  // actualiza la afordancia (no depende del auto-scroll de Playwright).
  await page.evaluate(async () => {
    const tablist = document.querySelector(
      ".m3-tabs--scrollable .m3-tabs__list",
    );
    const { initTabs } = await import("/src/behaviors/tabs.js");
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    initTabs(tablist).select(tabs[tabs.length - 1], { focus: false });
  });
  await expect(scroller).toHaveClass(/m3-tabs--scroll-start/);

  // Con una pestaña enfocada al borde, el anillo tampoco se enmascara.
  await page.locator(".m3-tabs--scrollable .m3-tabs__tab").last().focus();
  expect(
    await scroller.evaluate((element) => getComputedStyle(element).maskImage),
  ).toBe("none");

  // RTL: el borde lógico de inicio es el derecho y scrollLeft es negativo.
  await page.locator("main button").first().focus();
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
    document
      .querySelector(".m3-tabs--scrollable .m3-tabs__scroller")
      .dispatchEvent(new Event("scroll"));
  });
  await scroller.evaluate((element) => {
    element.scrollLeft = 0;
    element.dispatchEvent(new Event("scroll"));
  });
  await page.waitForTimeout(100);
  await expect(scroller).toHaveClass(/m3-tabs--scroll-end/);
  await expect(scroller).not.toHaveClass(/m3-tabs--scroll-start/);
  expect(
    await scroller.evaluate((element) => getComputedStyle(element).maskImage),
  ).toContain("to right");
  // En RTL el final lógico deja contenido a la izquierda: el degradado debe
  // empezar transparente en el borde izquierdo.
  expect(
    await scroller.evaluate((element) => getComputedStyle(element).maskImage),
  ).toContain("rgba(0, 0, 0, 0) 0px");
  await scroller.evaluate((element) => {
    element.scrollLeft = -(element.scrollWidth - element.clientWidth);
    element.dispatchEvent(new Event("scroll"));
  });
  await expect(scroller).toHaveClass(/m3-tabs--scroll-start/);
  await expect(scroller).not.toHaveClass(/m3-tabs--scroll-end/);
  expect(
    await scroller.evaluate((element) => getComputedStyle(element).maskImage),
  ).toContain("to left");

  // destroy() cancela un rAF pendiente y no deja clases.
  await page.evaluate(async () => {
    const tablist = document.querySelector(
      ".m3-tabs--scrollable .m3-tabs__list",
    );
    const { initTabs } = await import("/src/behaviors/tabs.js");
    const controller = initTabs(tablist);
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    controller.select(tabs[tabs.length - 1], { focus: false });
    controller.destroy();
  });
  await page.waitForTimeout(300);
  await expect(scroller).not.toHaveClass(/m3-tabs--scroll-start/);
  await expect(scroller).not.toHaveClass(/m3-tabs--scroll-end/);
});
