import { expect, test } from "@playwright/test";

// M-01: en un puntero táctil no hay `:hover` y el toque no marca
// `:focus-visible`. El behavior debe abrir la burbuja con el toque y cerrarla
// al tocar fuera, sin cambiar el markup ni el camino de teclado/ratón.
test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test("tooltip: se abre con toque y se cierra al tocar fuera", async ({ page }) => {
  await page.goto("/preview/tooltip.html", { waitUntil: "networkidle" });

  const anchor = page.locator("#comportamiento [data-m3-tooltip]");
  const trigger = anchor.locator("button");
  const tooltip = anchor.locator("[role=tooltip]");

  await trigger.scrollIntoViewIfNeeded();
  const box = await trigger.boundingBox();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);

  await expect(tooltip).toHaveCSS("visibility", "visible");
  await expect(tooltip).toHaveCSS("opacity", "1");

  await page.touchscreen.tap(10, 10);
  await expect(tooltip).toHaveCSS("visibility", "hidden");
  await expect(tooltip).toHaveCSS("opacity", "0");

  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await expect(tooltip).toHaveCSS("visibility", "visible");
});
