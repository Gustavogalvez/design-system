import { expect, test } from "@playwright/test";

/** El scroll-snap redondea distinto en cada motor: se acepta un margen. */
async function expectScrollTop(locator, min, max) {
  await expect
    .poll(() => locator.evaluate((list) => Math.round(list.scrollTop)))
    .toBeGreaterThanOrEqual(min);
  await expect
    .poll(() => locator.evaluate((list) => Math.round(list.scrollTop)))
    .toBeLessThanOrEqual(max);
}

test("time scroll actualiza valor, selección y periodo", async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 900 });
  await page.goto("/preview/time-picker.html#estatico", {
    waitUntil: "networkidle",
  });

  const root = page.locator("#tp-scroll");
  await expect(root).toHaveAttribute("data-value", "10:10");
  await expect(root).toHaveAttribute("data-view", "scroll");

  const hourList = root.locator(
    '[data-m3-time-scroll-field="hour"] [data-m3-time-scroll-list]',
  );
  const minuteList = root.locator(
    '[data-m3-time-scroll-field="minute"] [data-m3-time-scroll-list]',
  );
  await expect(hourList.locator('[role="option"]')).toHaveCount(12);
  await expect(minuteList.locator('[role="option"]')).toHaveCount(60);
  await expect(hourList).toHaveAttribute(
    "aria-activedescendant",
    /hour-10$/,
  );
  await expect(
    hourList.locator('[role="option"][aria-selected="true"]'),
  ).toHaveText("10");
  await expectScrollTop(hourList, 466, 468);
  expect(
    await hourList.evaluate(
      (list) => getComputedStyle(list.querySelector('[role="option"]')).height,
    ),
  ).toBe("52px");

  await page.evaluate(() => {
    window.__timeChanges = [];
    document
      .querySelector("#tp-scroll")
      .addEventListener("time-picker:change", (event) => {
        window.__timeChanges.push(event.detail.value);
      });
  });

  await hourList.evaluate((list) => {
    list.scrollTop = 2 * 52;
    list.dispatchEvent(new Event("scroll"));
  });
  await expect(root).toHaveAttribute("data-value", "03:10");
  await expect(
    hourList.locator('[role="option"][aria-selected="true"]'),
  ).toHaveText("03");

  await minuteList.locator('[role="option"]').nth(30).click();
  await expect(root).toHaveAttribute("data-value", "03:30");

  await root
    .locator('[data-m3-time-picker-period-button="PM"]:visible')
    .click();
  await expect(root).toHaveAttribute("data-value", "15:30");
  await expect(
    root.locator("[data-m3-time-picker-status]"),
  ).toHaveText("03:30 PM");

  await minuteList.focus();
  await page.keyboard.press("ArrowDown");
  await expect(root).toHaveAttribute("data-value", "15:31");

  await expect
    .poll(() => page.evaluate(() => window.__timeChanges))
    .toEqual(expect.arrayContaining(["03:10", "03:30", "15:30", "15:31"]));

  // End debe emitir un solo evento, con el valor final, no el anterior.
  await page.evaluate(() => {
    window.__timeChanges = [];
  });
  await hourList.focus();
  await page.keyboard.press("End");
  // End sobre la hora en PM lleva a las 12: el valor, el status y la
  // columna visible deben coincidir (12 queda centrado en 572).
  await expect(root).toHaveAttribute("data-value", "12:31");
  await expect(root.locator("[data-m3-time-picker-status]")).toHaveText(
    "12:31 PM",
  );
  await expectScrollTop(hourList, 570, 574);
  await page.waitForTimeout(150);
  expect(await page.evaluate(() => window.__timeChanges)).toEqual(["12:31"]);
  await expect(
    hourList.locator('[role="option"][aria-selected="true"]'),
  ).toHaveText("12");

  const overflow = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(overflow.scroll).toBeLessThanOrEqual(overflow.client + 1);
});

test("time scroll no desborda a 320", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/preview/time-picker.html#estatico", {
    waitUntil: "networkidle",
  });
  const overflow = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(overflow.scroll).toBeLessThanOrEqual(overflow.client + 1);
  await expect(page.locator("#tp-scroll")).toBeVisible();
  const fieldWidth = await page
    .locator('#tp-scroll [data-m3-time-scroll-field="hour"]')
    .evaluate((element) => element.getBoundingClientRect().width);
  expect(fieldWidth).toBeGreaterThan(60);
});

test("time scroll destroy no duplica eventos", async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 900 });
  await page.goto("/preview/time-picker.html#estatico", {
    waitUntil: "networkidle",
  });
  await page.evaluate(async () => {
    const { initTimePicker } = await import("/src/behaviors/time-picker.js");
    const root = document.querySelector("#tp-scroll");
    initTimePicker(root).destroy();
    initTimePicker(root);
    window.__destroyEvents = 0;
    root.addEventListener("time-picker:change", () => {
      window.__destroyEvents += 1;
    });
    root
      .querySelectorAll(
        '[data-m3-time-scroll-field="minute"] [role="option"]',
      )[30]
      .click();
  });
  await expect
    .poll(() => page.evaluate(() => window.__destroyEvents))
    .toBe(1);
});

test("time scroll oculto se centra al mostrarse", async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 900 });
  await page.goto("/preview/time-picker.html#estatico", {
    waitUntil: "networkidle",
  });
  const before = await page.evaluate(async () => {
    const { initTimePicker } = await import("/src/behaviors/time-picker.js");
    const original = document.querySelector("#tp-scroll");
    const clone = original.cloneNode(true);
    clone.id = "tp-scroll-hidden";
    clone.querySelectorAll("[id]").forEach((element) => {
      element.id = `hidden-${element.id}`;
    });
    const wrap = document.createElement("div");
    wrap.style.display = "none";
    wrap.append(clone);
    document.body.append(wrap);
    window.__hiddenPicker = initTimePicker(clone, { value: "10:10" });
    window.__hiddenWrap = wrap;
    return {
      top: Math.round(
        clone.querySelector(
          '[data-m3-time-scroll-field="hour"] [data-m3-time-scroll-list]',
        ).scrollTop,
      ),
      value: window.__hiddenPicker.value,
    };
  });
  expect(before).toEqual({ top: 0, value: "10:10" });

  await page.evaluate(() => {
    window.__hiddenWrap.style.display = "block";
  });
  await expectScrollTop(
    page.locator(
      '#tp-scroll-hidden [data-m3-time-scroll-field="hour"] [data-m3-time-scroll-list]',
    ),
    466,
    468,
  );
  await page.evaluate(() => {
    window.__hiddenPicker.destroy();
    window.__hiddenWrap.remove();
  });
});

test("time scroll mantiene pasos con teclado repetido", async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 900 });
  await page.goto("/preview/time-picker.html#estatico", {
    waitUntil: "networkidle",
  });
  const root = page.locator("#tp-scroll");
  const minuteList = root.locator(
    '[data-m3-time-scroll-field="minute"] [data-m3-time-scroll-list]',
  );
  const hourList = root.locator(
    '[data-m3-time-scroll-field="hour"] [data-m3-time-scroll-list]',
  );

  await minuteList.focus();
  for (let i = 0; i < 10; i += 1) {
    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(30);
  }
  await expect(root).toHaveAttribute("data-value", "10:20");

  // Desde 01:10, cinco pulsaciones seguidas deben llegar a 06:10 (sin bucle).
  await page.evaluate(async () => {
    const { initTimePicker } = await import("/src/behaviors/time-picker.js");
    initTimePicker(document.querySelector("#tp-scroll")).setValue("01:10");
  });
  await expect(root).toHaveAttribute("data-value", "01:10");
  await hourList.focus();
  for (let i = 0; i < 5; i += 1) {
    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(30);
  }
  await expect(root).toHaveAttribute("data-value", "06:10");
  await expect(
    hourList.locator('[role="option"][aria-selected="true"]'),
  ).toHaveText("06");

  // Rueda seguida de una tecla: la posición manda (04 + paso = 05).
  await page.evaluate(async () => {
    const { initTimePicker } = await import("/src/behaviors/time-picker.js");
    initTimePicker(document.querySelector("#tp-scroll")).setValue("10:10");
  });
  await expect(root).toHaveAttribute("data-value", "10:10");
  // Espera a que el scroll de la API asiente antes de simular la rueda.
  await expectScrollTop(hourList, 466, 468);
  await page.evaluate(() => {
    const list = document.querySelector(
      '#tp-scroll [data-m3-time-scroll-field="hour"] [data-m3-time-scroll-list]',
    );
    list.scrollTop = 3 * 52;
    list.dispatchEvent(new Event("scroll"));
  });
  await hourList.focus();
  await page.keyboard.press("ArrowDown");
  await expect(root).toHaveAttribute("data-value", "05:10");
});

test("time scroll con reduced motion centra exacto", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 600, height: 900 });
  await page.goto("/preview/time-picker.html#estatico", {
    waitUntil: "networkidle",
  });
  const root = page.locator("#tp-scroll");
  const hourList = root.locator(
    '[data-m3-time-scroll-field="hour"] [data-m3-time-scroll-list]',
  );
  await page.evaluate(async () => {
    const { initTimePicker } = await import("/src/behaviors/time-picker.js");
    initTimePicker(document.querySelector("#tp-scroll")).setValue("01:10");
  });
  await expect(root).toHaveAttribute("data-value", "01:10");
  await hourList.focus();
  for (let i = 0; i < 5; i += 1) {
    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(30);
  }
  await expect(root).toHaveAttribute("data-value", "06:10");
  // Sin overflow-anchor el anclaje del navegador dejaba el ítem 7 px alto.
  await expectScrollTop(hourList, 258, 262);
});
