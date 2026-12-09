import { expect, test } from "@playwright/test";

// O-01: el handle debe arrastrar la hoja y hacer snap entre las dos alturas.
// Un arrastre corto no es un clic; un arrastre largo termina en la otra altura
// aunque el puntero se suelte fuera del handle. El clic/Enter sigue alternando.
test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test("bottom sheet: el handle arrastra con snap y no duplica el clic", async ({
  page,
}) => {
  await page.goto("/preview/bottom-sheet.html", { waitUntil: "networkidle" });
  const opener = page.locator('[data-bottom-sheet-toggle="hoja-viva"]').first();
  await opener.scrollIntoViewIfNeeded();
  await opener.tap();
  // La hoja entra con 500 ms; el handle debe estar quieto antes de medirlo.
  await page.waitForTimeout(600);

  const handle = page.locator("#hoja-viva [data-bottom-sheet-handle]");
  await expect(handle).toHaveAttribute("aria-expanded", "false");

  const drag = async (deltaY) => {
    const box = await handle.boundingBox();
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + deltaY, { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(700);
  };

  // El gesto mueve la hoja de verdad (feedback) antes de soltar.
  const box = await handle.boundingBox();
  const centerX = box.x + box.width / 2;
  const centerY = box.y + box.height / 2;
  await page.mouse.move(centerX, centerY);
  await page.mouse.down();
  await page.mouse.move(centerX, centerY - 40, { steps: 4 });
  const feedback = await page.locator("#hoja-viva .m3-bottom-sheet--modal").evaluate(
    (element) => ({
      height: element.getBoundingClientRect().height,
      bottom: element.getBoundingClientRect().bottom,
      innerHeight: window.innerHeight,
      dragging: element.classList.contains("m3-bottom-sheet--dragging"),
      inlineBlockSize: element.style.blockSize,
    }),
  );
  expect(feedback.dragging).toBe(true);
  expect(feedback.inlineBlockSize).not.toBe("");
  expect(feedback.height).toBeGreaterThan(0);
  // El borde inferior no se despega: el gesto crece hacia arriba.
  expect(feedback.bottom).toBeCloseTo(feedback.innerHeight, 0);
  // Vuelve al punto de partida para soltar sin cambiar de altura.
  await page.mouse.move(centerX, centerY, { steps: 4 });
  await page.mouse.up();
  await page.waitForTimeout(700);
  await expect(handle).toHaveAttribute("aria-expanded", "false");

  // Un gesto corto no debe contar como clic.
  await drag(-20);
  await expect(handle).toHaveAttribute("aria-expanded", "false");

  // Arriba: expande y no cierra la hoja aunque se suelte fuera del handle.
  await drag(-80);
  await expect(handle).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#hoja-viva")).toHaveClass(/--open/);

  // Abajo: vuelve a la altura replegada.
  await drag(80);
  await expect(handle).toHaveAttribute("aria-expanded", "false");

  // El clic/Enter sigue siendo la alternativa de teclado.
  await handle.click();
  await expect(handle).toHaveAttribute("aria-expanded", "true");
});
