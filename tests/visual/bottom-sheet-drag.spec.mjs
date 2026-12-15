import { expect, test } from "@playwright/test";

// O-01: el handle debe arrastrar la hoja y hacer snap entre las dos alturas.
// Un arrastre corto no es un clic; un arrastre largo termina en la otra altura
// aunque el puntero se suelte fuera del handle. El clic/Enter sigue alternando.
test.use({ viewport: { width: 390, height: 844 } });

test("bottom sheet: el handle arrastra con snap y no duplica el clic", async ({
  page,
}) => {
  await page.goto("/preview/bottom-sheet.html", { waitUntil: "networkidle" });
  const opener = page.locator('[data-bottom-sheet-toggle="hoja-viva"]').first();
  await opener.scrollIntoViewIfNeeded();
  await opener.click();
  const dialog = page.locator("#hoja-viva .m3-bottom-sheet--modal");
  // La hoja entra con 500 ms; espera a que no queden transiciones.
  await page.waitForFunction(() => {
    const sheet = document.querySelector("#hoja-viva .m3-bottom-sheet--modal");
    if (!sheet || sheet.getBoundingClientRect().height === 0) return false;
    return !sheet.getAnimations().some((animation) => animation.playState === "running");
  });

  const handle = page.locator("#hoja-viva [data-bottom-sheet-handle]");
  await expect(handle).toHaveAttribute("aria-expanded", "false");
  const initialHeight = await dialog.evaluate(
    (element) => element.getBoundingClientRect().height,
  );
  expect(
    await handle.evaluate((element) => getComputedStyle(element).touchAction),
  ).toBe("none");

  const drag = async (deltaY, deltaX = 0) => {
    const box = await handle.boundingBox();
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + deltaX, y + deltaY, { steps: 6 });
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
      transitionProperty: getComputedStyle(element).transitionProperty,
      inlineBlockSize: element.style.blockSize,
    }),
  );
  expect(feedback.dragging).toBe(true);
  expect(feedback.inlineBlockSize).not.toBe("");
  expect(feedback.transitionProperty).toBe("none");
  // El gesto crece de verdad y el borde inferior no se despega.
  expect(feedback.height).toBeGreaterThan(initialHeight + 20);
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

  // Captura: el puntero sale del handle en horizontal y aun así hace snap.
  await drag(-60, 180);
  await expect(handle).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#hoja-viva .m3-bottom-sheet--modal")).not.toHaveClass(
    /--dragging/,
  );
  expect(
    await dialog.evaluate((element) => ({
      blockSize: element.style.blockSize,
      maxBlockSize: element.style.maxBlockSize,
    })),
  ).toEqual({ blockSize: "", maxBlockSize: "" });

  // Un pointercancel táctil no genera click: el flag de supresión queda vivo
  // y Enter debe seguir alternando (detail 0 no es un clic del gesto).
  await page.evaluate(() => {
    const element = document.querySelector("#hoja-viva [data-bottom-sheet-handle]");
    const rect = element.getBoundingClientRect();
    const options = {
      pointerId: 99,
      pointerType: "touch",
      bubbles: true,
      clientX: rect.left + rect.width / 2,
      clientY: rect.top + rect.height / 2,
    };
    element.dispatchEvent(new PointerEvent("pointerdown", options));
    element.dispatchEvent(
      new PointerEvent("pointermove", { ...options, clientY: options.clientY - 40 }),
    );
    element.dispatchEvent(new PointerEvent("pointercancel", options));
  });
  await expect(page.locator("#hoja-viva .m3-bottom-sheet--modal")).not.toHaveClass(
    /--dragging/,
  );

  // Perder la captura a mitad de gesto también limpia el estado.
  await page.evaluate(() => {
    const element = document.querySelector("#hoja-viva [data-bottom-sheet-handle]");
    const rect = element.getBoundingClientRect();
    const options = {
      pointerId: 100,
      pointerType: "touch",
      bubbles: true,
      clientX: rect.left + rect.width / 2,
      clientY: rect.top + rect.height / 2,
    };
    element.dispatchEvent(new PointerEvent("pointerdown", options));
    element.dispatchEvent(
      new PointerEvent("pointermove", { ...options, clientY: options.clientY - 40 }),
    );
    element.dispatchEvent(new PointerEvent("lostpointercapture", options));
  });
  await expect(page.locator("#hoja-viva .m3-bottom-sheet--modal")).not.toHaveClass(
    /--dragging/,
  );
  await expect(handle).toHaveAttribute("aria-expanded", "true");

  // Enter sigue alternando aunque venga de un arrastre (sin doble toggle).
  await handle.focus();
  await page.keyboard.press("Enter");
  await expect(handle).toHaveAttribute("aria-expanded", "false");

  // Cerrar con un gesto en curso (sin pointercancel del navegador) debe
  // cancelarlo y no emitir un expand espurio al soltar.
  const closedDuringDrag = await page.evaluate(async () => {
    const root = document.querySelector("#hoja-viva");
    const dialog = root.querySelector(".m3-bottom-sheet--modal");
    const element = root.querySelector("[data-bottom-sheet-handle]");
    let expands = 0;
    root.addEventListener("bottom-sheet:expand", () => {
      expands += 1;
    });
    const rect = element.getBoundingClientRect();
    const options = {
      pointerId: 101,
      pointerType: "touch",
      bubbles: true,
      clientX: rect.left + rect.width / 2,
      clientY: rect.top + rect.height / 2,
    };
    element.dispatchEvent(new PointerEvent("pointerdown", options));
    element.dispatchEvent(
      new PointerEvent("pointermove", { ...options, clientY: options.clientY - 60 }),
    );
    const { initBottomSheet } = await import("/src/behaviors/bottom-sheet.js");
    initBottomSheet(root).close();
    const during = {
      dragging: dialog.classList.contains("m3-bottom-sheet--dragging"),
      inline: dialog.style.blockSize,
    };
    element.dispatchEvent(new PointerEvent("pointerup", options));
    element.dispatchEvent(new MouseEvent("click", { detail: 1, bubbles: true }));
    return {
      during,
      expands,
      open: root.classList.contains("m3-bottom-sheet-container--open"),
    };
  });
  expect(closedDuringDrag.during).toEqual({ dragging: false, inline: "" });
  expect(closedDuringDrag.expands).toBe(0);
  expect(closedDuringDrag.open).toBe(false);

  // destroy() no debe tocar estilos inline que no escribió el behavior.
  const preserved = await page.evaluate(async () => {
    const root = document.querySelector("#hoja-viva");
    const dialog = root.querySelector(".m3-bottom-sheet--modal");
    dialog.style.blockSize = "500px";
    dialog.style.maxBlockSize = "650px";
    dialog.style.translate = "0 -12px";
    const { initBottomSheet } = await import("/src/behaviors/bottom-sheet.js");
    initBottomSheet(root).destroy();
    return {
      blockSize: dialog.style.blockSize,
      maxBlockSize: dialog.style.maxBlockSize,
      translate: dialog.style.translate,
    };
  });
  expect(preserved.blockSize).toBe("500px");
  expect(preserved.maxBlockSize).toBe("650px");
  expect(preserved.translate).toContain("-12px");
});

test("bottom sheet: los topes de arrastre son configurables", async ({ page }) => {
  await page.goto("/preview/bottom-sheet.html", { waitUntil: "networkidle" });
  const opener = page.locator('[data-bottom-sheet-toggle="hoja-viva"]').first();
  await opener.scrollIntoViewIfNeeded();
  await opener.click();
  const dialog = page.locator("#hoja-viva .m3-bottom-sheet--modal");
  await page.waitForFunction(() => {
    const sheet = document.querySelector("#hoja-viva .m3-bottom-sheet--modal");
    if (!sheet || sheet.getBoundingClientRect().height === 0) return false;
    return !sheet.getAnimations().some((animation) => animation.playState === "running");
  });
  await dialog.evaluate((element) => {
    element.style.setProperty("--m3-bottom-sheet-drag-max-gap", "200px");
    element.style.setProperty("--m3-bottom-sheet-drag-min-block-size", "240px");
    element.style.setProperty("--m3-bottom-sheet-drag-floor", "100px");
  });

  const handle = page.locator("#hoja-viva [data-bottom-sheet-handle]");
  const height = () =>
    dialog.evaluate((element) => element.getBoundingClientRect().height);
  const viewportHeight = await page.evaluate(() => window.innerHeight);

  // Arriba más allá del tope: el alto no supera viewport - gap (+ amortiguación).
  let box = await handle.boundingBox();
  let x = box.x + box.width / 2;
  let y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 300, { steps: 8 });
  const maxHeight = await height();
  expect(maxHeight).toBeLessThanOrEqual(viewportHeight - 200 + 25);
  await page.mouse.up();
  await page.waitForTimeout(700);

  // Abajo más allá del mínimo configurado.
  box = await handle.boundingBox();
  x = box.x + box.width / 2;
  y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 500, { steps: 8 });
  const minHeight = await height();
  expect(minHeight).toBeGreaterThanOrEqual(240 - 25);
  expect(minHeight).toBeGreaterThanOrEqual(100);
  await page.mouse.up();
  await page.waitForTimeout(700);
});

test("bottom sheet: unidad inválida cae al default y el floor manda", async ({
  page,
}) => {
  await page.goto("/preview/bottom-sheet.html", { waitUntil: "networkidle" });
  const opener = page.locator('[data-bottom-sheet-toggle="hoja-viva"]').first();
  await opener.scrollIntoViewIfNeeded();
  await opener.click();
  const dialog = page.locator("#hoja-viva .m3-bottom-sheet--modal");
  await page.waitForFunction(() => {
    const sheet = document.querySelector("#hoja-viva .m3-bottom-sheet--modal");
    if (!sheet || sheet.getBoundingClientRect().height === 0) return false;
    return !sheet.getAnimations().some((animation) => animation.playState === "running");
  });
  await dialog.evaluate((element) => {
    // `rem` no es px: debe caer al 56 por defecto.
    element.style.setProperty("--m3-bottom-sheet-drag-max-gap", "4rem");
    element.style.setProperty("--m3-bottom-sheet-drag-floor", "300px");
  });

  const handle = page.locator("#hoja-viva [data-bottom-sheet-handle]");
  const height = () =>
    dialog.evaluate((element) => element.getBoundingClientRect().height);
  const viewportHeight = await page.evaluate(() => window.innerHeight);

  let box = await handle.boundingBox();
  let x = box.x + box.width / 2;
  let y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 700, { steps: 10 });
  const maxHeight = await height();
  expect(maxHeight).toBeLessThanOrEqual(viewportHeight - 56 + 25);
  await page.mouse.up();
  await page.waitForTimeout(700);

  // Con floor 300 por encima del mínimo 160, la hoja no baja de 300.
  box = await handle.boundingBox();
  x = box.x + box.width / 2;
  y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 650, { steps: 10 });
  const floorHeight = await height();
  expect(floorHeight).toBeGreaterThanOrEqual(300);
  expect(floorHeight).toBeLessThanOrEqual(324);
  await page.mouse.up();
  await page.waitForTimeout(700);
});

test("bottom sheet: el tope sigue al viewport a mitad del gesto", async ({
  page,
}) => {
  await page.goto("/preview/bottom-sheet.html", { waitUntil: "networkidle" });
  const opener = page.locator('[data-bottom-sheet-toggle="hoja-viva"]').first();
  await opener.scrollIntoViewIfNeeded();
  await opener.click();
  const dialog = page.locator("#hoja-viva .m3-bottom-sheet--modal");
  await page.waitForFunction(() => {
    const sheet = document.querySelector("#hoja-viva .m3-bottom-sheet--modal");
    if (!sheet || sheet.getBoundingClientRect().height === 0) return false;
    return !sheet.getAnimations().some((animation) => animation.playState === "running");
  });

  const handle = page.locator("#hoja-viva [data-bottom-sheet-handle]");
  const box = await handle.boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 300, { steps: 6 });

  // La ventana se encoge a mitad del arrastre: el máximo debe recalcularse.
  await page.setViewportSize({ width: 390, height: 420 });
  await page.mouse.move(x, 60, { steps: 6 });
  const height = await dialog.evaluate(
    (element) => element.getBoundingClientRect().height,
  );
  expect(height).toBeLessThanOrEqual(420 - 56 + 25);
  await page.mouse.up();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(700);
});
