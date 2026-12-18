import { expect, test } from "@playwright/test";

// M-01: en un puntero táctil no hay `:hover` y el toque no marca
// `:focus-visible`. El behavior debe abrir la burbuja con el toque, cerrarla
// al tocarla otra vez, al tocar fuera o con `Esc`, sin cambiar el markup ni el
// camino de teclado/ratón.
test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test("tooltip: abre y cierra con toques y no se abre al arrastrar", async ({
  page,
}) => {
  await page.goto("/preview/tooltip.html", { waitUntil: "networkidle" });

  const anchor = page.locator("#comportamiento [data-m3-tooltip]");
  const trigger = anchor.locator("button");
  const tooltip = anchor.locator("[role=tooltip]");

  await trigger.scrollIntoViewIfNeeded();
  // Con `scroll-behavior` suave la burbuja puede seguir desplazándose cuando
  // se calcula la caja y el toque caería fuera del disparador.
  await page.waitForFunction(
    (selector) => {
      const element = document.querySelector(selector);
      if (!element) return false;
      const rect = element.getBoundingClientRect();
      return rect.top >= 0 && rect.bottom <= window.innerHeight;
    },
    "#comportamiento [data-m3-tooltip] button",
  );
  await page.waitForTimeout(100);
  const box = await trigger.boundingBox();
  const tapTrigger = () =>
    page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);

  await tapTrigger();
  await expect(tooltip).toHaveCSS("visibility", "visible");
  await expect(tooltip).toHaveCSS("opacity", "1");
  const tip = await tooltip.boundingBox();
  expect(tip.x).toBeGreaterThanOrEqual(0);
  expect(tip.x + tip.width).toBeLessThanOrEqual(390);

  await tapTrigger();
  await expect(tooltip).toHaveCSS("visibility", "hidden");

  await tapTrigger();
  await expect(tooltip).toHaveCSS("visibility", "visible");

  await page.keyboard.press("Escape");
  await expect(tooltip).toHaveCSS("visibility", "hidden");

  await tapTrigger();
  await expect(tooltip).toHaveCSS("visibility", "visible");
  await page.touchscreen.tap(10, 10);
  await expect(tooltip).toHaveCSS("visibility", "hidden");

  // Un arrastre de más de 10 px no debe abrir la burbuja.
  await page.evaluate(
    ({ x, y, selector }) => {
      const target = document.querySelector(selector);
      const options = {
        pointerType: "touch",
        bubbles: true,
        clientX: x,
        clientY: y,
      };
      target.dispatchEvent(new PointerEvent("pointerdown", options));
      target.dispatchEvent(
        new PointerEvent("pointerup", { ...options, clientX: x + 40 }),
      );
    },
    {
      x: box.x + box.width / 2,
      y: box.y + box.height / 2,
      selector: "#comportamiento [data-m3-tooltip] button",
    },
  );
  await expect(tooltip).toHaveCSS("visibility", "hidden");
});
