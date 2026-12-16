import { expect, test } from "@playwright/test";

test("button: el padding vertical no colapsa al 200 % y crece la caja", async ({
  page,
}) => {
  await page.goto("/preview/button.html", { waitUntil: "networkidle" });
  const button = page.locator(".m3-button").first();
  const measure = () =>
    button.evaluate((el) => ({
      padding: parseFloat(getComputedStyle(el).paddingBlockStart),
      height: el.getBoundingClientRect().height,
    }));
  const before = await measure();
  expect(before.padding).toBeGreaterThan(0);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "32px";
  });
  const after = await measure();
  expect(after.padding).toBe(before.padding);
  expect(after.height).toBeGreaterThan(before.height);
});

test("button: el target de puntero fino cubre 44 px de alto", async ({
  page,
}) => {
  await page.goto("/preview/button.html", { waitUntil: "networkidle" });
  const point = await page.locator(".m3-button").first().evaluate((el) => {
    el.style.position = "fixed";
    el.style.insetBlockStart = "200px";
    el.style.insetInlineStart = "200px";
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const inside = document.elementFromPoint(x, r.top - 1);
    const outside = document.elementFromPoint(x, r.top - 4);
    return {
      inside: inside === el || el.contains(inside),
      outside: outside === el || el.contains(outside),
    };
  });
  expect(point.inside).toBe(true);
  expect(point.outside).toBe(false);
});

test("alias --md-comp-* sobrescriben también las variantes de talla", async ({
  page,
}) => {
  await page.goto("/preview/button.html", { waitUntil: "networkidle" });
  const sizes = await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <button id="qa-alias-button" class="m3-button m3-button--sm"
        style="--md-comp-button-height: 60px">Alias</button>
      <button id="qa-alias-icon" class="m3-icon-button m3-icon-button--xs"
        style="--md-comp-icon-button-size: 60px" aria-label="Alias"></button>`,
    );
    const measure = (id) => {
      const rect = document.querySelector(id).getBoundingClientRect();
      return { width: Math.round(rect.width), height: Math.round(rect.height) };
    };
    return {
      button: measure("#qa-alias-button"),
      icon: measure("#qa-alias-icon"),
    };
  });
  expect(sizes.button.height).toBe(60);
  expect(sizes.icon).toEqual({ width: 60, height: 60 });
});

test("date picker y time picker conservan targets de 48/44 en anchos estrechos", async ({
  page,
}) => {
  await page.goto("/preview/date-picker.html", { waitUntil: "networkidle" });
  const dateMetrics = await page.evaluate(() => {
    const picker = document.querySelector(".m3-date-picker");
    picker.style.inlineSize = "280px";
    const calendar = picker.querySelector(".m3-date-picker__calendar");
    const day = picker.querySelector(".m3-date-picker__day");
    const after = getComputedStyle(day, "::after");
    return {
      dayWidth: Math.round(day.getBoundingClientRect().width),
      gridMin: getComputedStyle(
        picker.querySelector(".m3-date-picker__grid"),
      ).minInlineSize,
      calendarOverflow: getComputedStyle(calendar).overflowX,
      scrollable: calendar.scrollWidth > calendar.clientWidth,
      targetInset: after.insetInlineStart || after.left,
    };
  });
  expect(dateMetrics).toEqual({
    dayWidth: 40,
    gridMin: "328px",
    calendarOverflow: "auto",
    scrollable: true,
    targetInset: "-4px",
  });
  const dateRing = await page.evaluate(async () => {
    const picker = document.querySelector(".m3-date-picker");
    const calendar = picker.querySelector(".m3-date-picker__calendar");
    const days = [...picker.querySelectorAll(".m3-date-picker__day")];
    const failures = [];
    for (const index of [0, days.length - 1]) {
      const day = days[index];
      day.focus();
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const port = calendar.getBoundingClientRect();
      const rect = day.getBoundingClientRect();
      const cs = getComputedStyle(day);
      const extend =
        parseFloat(cs.outlineWidth) + parseFloat(cs.outlineOffset);
      const ring = {
        left: rect.left - extend,
        right: rect.right + extend,
        top: rect.top - extend,
        bottom: rect.bottom + extend,
      };
      if (
        ring.left < port.left - 0.5 ||
        ring.right > port.right + 0.5 ||
        ring.top < port.top - 0.5 ||
        ring.bottom > port.bottom + 0.5
      ) {
        failures.push({ index, ring, port: { left: port.left, right: port.right, top: port.top, bottom: port.bottom } });
      }
    }
    return failures;
  });
  expect(dateRing).toEqual([]);

  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/preview/time-picker.html#estatico", {
    waitUntil: "networkidle",
  });
  const timeMetrics = await page.evaluate(() => {
    const picker = [...document.querySelectorAll(".m3-time-picker")].find(
      (candidate) =>
        candidate.querySelector(".m3-time-picker__view--dial:not([hidden])") &&
        candidate.getClientRects().length > 0,
    );
    picker.style.minInlineSize = "0";
    picker.style.maxInlineSize = "200px";
    picker.style.inlineSize = "200px";
    const dial = picker.querySelector(".m3-time-picker__dial");
    const number = picker.querySelector(".m3-time-picker__number");
    const view = picker.querySelector(".m3-time-picker__view--dial");
    return {
      numberWidth: Math.round(number.getBoundingClientRect().width),
      numberHeight: Math.round(number.getBoundingClientRect().height),
      dialWidth: Math.round(dial.getBoundingClientRect().width),
      viewOverflow: getComputedStyle(view).overflowX,
      scrollable: view.scrollWidth > view.clientWidth,
    };
  });
  expect(timeMetrics).toEqual({
    numberWidth: 44,
    numberHeight: 44,
    dialWidth: 220,
    viewOverflow: "auto",
    scrollable: true,
  });
  const timeRing = await page.evaluate(async () => {
    const picker = [...document.querySelectorAll(".m3-time-picker")].find(
      (candidate) =>
        candidate.querySelector(".m3-time-picker__view--dial:not([hidden])") &&
        candidate.getClientRects().length > 0,
    );
    const view = picker.querySelector(".m3-time-picker__view--dial");
    const numbers = [...picker.querySelectorAll(".m3-time-picker__number")];
    const failures = [];
    for (const index of [0, 3, 6, 9]) {
      const number = numbers[index];
      number.focus();
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const rect = number.getBoundingClientRect();
      const cs = getComputedStyle(number);
      const extend = parseFloat(cs.outlineWidth) + parseFloat(cs.outlineOffset);
      const port = view.getBoundingClientRect();
      const ring = {
        left: rect.left - extend,
        right: rect.right + extend,
        top: rect.top - extend,
        bottom: rect.bottom + extend,
      };
      if (
        ring.left < port.left - 0.5 ||
        ring.right > port.right + 0.5 ||
        ring.top < port.top - 0.5 ||
        ring.bottom > port.bottom + 0.5
      ) {
        failures.push({ index, ring, port: { left: port.left, right: port.right, top: port.top, bottom: port.bottom } });
      }
    }
    return failures;
  });
  expect(timeRing).toEqual([]);
});

test("dialog: a 320 px las acciones siguen el orden del DOM", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/preview/dialog.html", { waitUntil: "networkidle" });
  await page.locator('[data-dialog="#basico-2"]').click();
  const dialog = page.locator("#basico-2");
  await expect(dialog).toBeVisible();
  const actions = dialog.locator(".m3-dialog__action");
  const firstBox = await actions.nth(0).boundingBox();
  const secondBox = await actions.nth(1).boundingBox();
  expect(firstBox.y).toBeLessThan(secondBox.y);
  expect(
    await dialog
      .locator(".m3-dialog__actions")
      .evaluate((el) => getComputedStyle(el).flexDirection),
  ).toBe("column");
});

test("card: selección, arrastre y destinos de drop", async ({ page }) => {
  await page.goto("/preview/card.html", { waitUntil: "networkidle" });
  const card = page.locator(".m3-card").first();
  const secondary = await page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.backgroundColor =
      "var(--md-sys-color-secondary-container)";
    document.body.append(probe);
    const color = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return color;
  });
  await card.evaluate((el) => el.setAttribute("aria-selected", "true"));
  expect(await card.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
    secondary,
  );
  await card.evaluate((el) => {
    el.removeAttribute("aria-selected");
    el.classList.add("m3-card--selected", "m3-card--dragging", "m3-card--drop-target");
  });
  const state = await card.evaluate((el) => {
    const cs = getComputedStyle(el);
    return {
      background: cs.backgroundColor,
      outline: cs.outlineStyle,
    };
  });
  expect(state.background).toBe(secondary);
  await expect
    .poll(async () =>
      Number(await card.evaluate((el) => getComputedStyle(el).opacity)),
    )
    .toBeCloseTo(0.85, 2);
  expect(state.outline).not.toBe("none");
  await card.evaluate((el) => {
    el.classList.remove("m3-card--drop-target");
    el.classList.add("m3-card--drop-invalid");
  });
  expect(
    await card.evaluate((el) => getComputedStyle(el).cursor),
  ).toBe("not-allowed");
});

test("list y chip: la clase dragging aplica la capa del 16 %", async ({
  page,
}) => {
  await page.goto("/preview/list.html", { waitUntil: "networkidle" });
  const row = page.locator(".m3-list__row:is(a, button)").first();
  await row.evaluate((el) => {
    el.closest(".m3-list__item").classList.add("m3-list__item--dragging");
  });
  const listOpacity = () =>
    row.evaluate((el) => Number(getComputedStyle(el, "::before").opacity));
  await expect.poll(listOpacity).toBeCloseTo(0.16, 2);
  await row.hover();
  await expect.poll(listOpacity).toBeCloseTo(0.16, 2);
  const listBox = await row.boundingBox();
  await page.mouse.move(listBox.x + listBox.width / 2, listBox.y + listBox.height / 2);
  await page.mouse.down();
  await expect.poll(listOpacity).toBeCloseTo(0.16, 2);
  await page.mouse.up();
  const secondRow = page.locator(".m3-list__row:is(a, button)").nth(1);
  await secondRow.evaluate((el) => el.classList.add("m3-list__row--dragging"));
  await secondRow.hover();
  await expect
    .poll(async () =>
      Number(
        await secondRow.evaluate((el) => getComputedStyle(el, "::before").opacity),
      ),
    )
    .toBeCloseTo(0.16, 2);

  await page.goto("/preview/chip.html", { waitUntil: "networkidle" });
  const chip = page.locator(".m3-chip:not(:disabled)").first();
  await chip.evaluate((el) => el.classList.add("m3-chip--dragging"));
  const chipOpacity = () =>
    chip.evaluate((el) => Number(getComputedStyle(el, "::before").opacity));
  await expect.poll(chipOpacity).toBeCloseTo(0.16, 2);
  await chip.hover();
  await expect.poll(chipOpacity).toBeCloseTo(0.16, 2);
  const chipBox = await chip.boundingBox();
  await page.mouse.move(chipBox.x + chipBox.width / 2, chipBox.y + chipBox.height / 2);
  await page.mouse.down();
  await expect.poll(chipOpacity).toBeCloseTo(0.16, 2);
  await page.mouse.up();
  await chip.evaluate((el) => {
    el.disabled = true;
  });
  await expect.poll(chipOpacity).toBe(0);
});

test("app bar: icono direccional se espeja en RTL", async ({ page }) => {
  await page.goto("/preview/app-bar.html", { waitUntil: "networkidle" });
  const icon = page.locator(".m3-icon--directional").first();
  await expect(icon).toBeVisible();
  expect(
    await icon.evaluate((el) => getComputedStyle(el).transform),
  ).toBe("none");
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  await expect
    .poll(async () => icon.evaluate((el) => getComputedStyle(el).transform))
    .toBe("matrix(-1, 0, 0, 1, 0, 0)");
});

test("bottom sheet: variante despegada a 16 px con radio completo", async ({
  page,
}) => {
  await page.goto("/preview/bottom-sheet.html", { waitUntil: "networkidle" });
  const sheet = page.locator(".m3-bottom-sheet--detached").first();
  await expect(sheet).toBeAttached();
  const state = await sheet.evaluate((el) => {
    const cs = getComputedStyle(el);
    return {
      marginBlockEnd: cs.marginBlockEnd,
      topLeft: cs.borderTopLeftRadius,
      topRight: cs.borderTopRightRadius,
      bottomLeft: cs.borderBottomLeftRadius,
      bottomRight: cs.borderBottomRightRadius,
      maxInlineSize: cs.maxInlineSize,
    };
  });
  expect(state.marginBlockEnd).toBe("16px");
  expect(state.topLeft).toBe("28px");
  expect(state.topRight).toBe("28px");
  expect(state.bottomLeft).toBe("28px");
  expect(state.bottomRight).toBe("28px");
  expect(state.maxInlineSize).toBe("min(640px, 100%)");
});

test("date picker: modal nativo <dialog> abre en top layer y cierra con Escape", async ({
  page,
}) => {
  await page.goto("/preview/date-picker.html", { waitUntil: "networkidle" });
  const trigger = page.locator('[data-date-picker-open="dp-live"]').first();
  await trigger.scrollIntoViewIfNeeded();
  await trigger.click();
  const dialog = page.locator("dialog.m3-date-picker-modal#dp-live-layer");
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((el) => el.matches(":modal"))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(
        () => document.activeElement?.getAttribute("data-date-picker-open") === "dp-live",
      ),
    )
    .toBe(true);
});

test("date picker: un close() externo del dialog resincroniza y permite reabrir", async ({
  page,
}) => {
  await page.goto("/preview/date-picker.html", { waitUntil: "networkidle" });
  const trigger = page.locator('[data-date-picker-open="dp-live"]').first();
  await trigger.scrollIntoViewIfNeeded();
  await trigger.click();
  const dialog = page.locator("dialog.m3-date-picker-modal#dp-live-layer");
  await expect(dialog).toBeVisible();
  await page.evaluate(() => {
    document.getElementById("dp-live-layer").close();
  });
  await expect(dialog).not.toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => ({
        cls: document.getElementById("dp-live-layer").className,
        expanded: document
          .querySelector('[data-date-picker-open="dp-live"]')
          .getAttribute("aria-expanded"),
        overflow: document.documentElement.style.overflow,
      })),
    )
    .toEqual({
      cls: "m3-date-picker-modal",
      expanded: "false",
      overflow: "",
    });
  await trigger.click();
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((el) => el.matches(":modal"))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
});

test("bottom sheet modal despegada: inset en altura y translate de cierre", async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1000, height: 900 });
  await page.goto("/preview/bottom-sheet.html", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div id="qa-detached-wrap" class="m3-bottom-sheet-container m3-bottom-sheet-container--open">
        <div class="m3-bottom-sheet__scrim" aria-hidden="true"></div>
        <div class="m3-bottom-sheet m3-bottom-sheet--modal m3-bottom-sheet--detached"
             role="dialog" aria-modal="true" aria-label="Prueba">
          <div class="m3-bottom-sheet__content" style="min-block-size:2000px">Contenido</div>
        </div>
      </div>
      <div id="qa-detached-probe" class="m3-bottom-sheet m3-bottom-sheet--modal m3-bottom-sheet--detached"
           style="display:flex; position:fixed; inset-block-start:0; inset-inline-start:0; block-size:200px; inline-size:300px"></div>`,
    );
  });
  await page.waitForTimeout(700);
  const metrics = await page.evaluate(() => {
    const sheet = document.querySelector("#qa-detached-wrap .m3-bottom-sheet");
    const rect = sheet.getBoundingClientRect();
    const probe = document.querySelector("#qa-detached-probe");
    return {
      top: rect.top,
      bottom: rect.bottom,
      viewportHeight: window.innerHeight,
      probeTop: probe.getBoundingClientRect().top,
    };
  });
  // WebKit no resuelve el `calc-size(auto, min(...))` preexistente de la hoja
  // con contenido enorme (también falla en la modal estándar); el inset de
  // altura se comprueba en Chromium/Firefox y el borde inferior en los tres.
  if (browserName !== "webkit") {
    expect(metrics.top).toBeGreaterThanOrEqual(55);
  }
  expect(metrics.bottom).toBeLessThanOrEqual(metrics.viewportHeight - 15);
  expect(metrics.probeTop).toBeCloseTo(216, 0);
});

test("app bar collapse: safe-area superior suma altura y desplaza el título", async ({
  page,
}) => {
  await page.goto("/preview/app-bar.html", { waitUntil: "networkidle" });
  const result = await page.locator(".m3-app-bar--collapse").first().evaluate((el) => {
    el.style.setProperty("--m3-app-bar-safe-top", "40px");
    el.style.setProperty("--m3-app-bar-collapse", "1");
    const header = el.getBoundingClientRect();
    const title = el
      .querySelector(".m3-app-bar__title-group--collapsed")
      .getBoundingClientRect();
    return {
      height: header.height,
      offset: title.top - header.top,
      titleHeight: title.height,
      titleBottom: title.bottom - header.top,
    };
  });
  expect(result.height).toBeCloseTo(104, 0);
  expect(result.offset).toBeCloseTo(40, 0);
  expect(result.titleHeight).toBeCloseTo(64, 0);
  expect(result.titleBottom).toBeLessThanOrEqual(result.height + 0.5);
});

test("carousel: controles visibles al hover/foco y opt-in pinned", async ({
  page,
}) => {
  await page.goto("/preview/carousel.html", { waitUntil: "networkidle" });
  const hero = page.locator(".m3-carousel--hero").first();
  const controls = page
    .locator(".frame:has(.m3-carousel--hero)")
    .locator(".m3-carousel__controls")
    .first();
  await expect(controls).toBeAttached();
  const opacity = () =>
    controls.evaluate((el) => Number(getComputedStyle(el).opacity));
  await controls.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  await expect.poll(opacity).toBe(0);
  await hero.hover();
  await expect.poll(opacity).toBe(1);
  await page.mouse.move(0, 0);
  await expect.poll(opacity).toBe(0);
  await controls.hover();
  await expect.poll(opacity).toBe(1);
  await page.mouse.move(0, 0);
  await expect.poll(opacity).toBe(0);
  const firstControl = controls.locator("a, button").first();
  await firstControl.focus();
  await expect.poll(opacity).toBe(1);
  await firstControl.blur();
  await expect.poll(opacity).toBe(0);
  await hero.evaluate((el) => el.classList.add("m3-carousel--controls-pinned"));
  await expect.poll(opacity).toBe(1);
});

test("colors.css es autocontenido y resuelve los roles de sistema", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.setContent(
    `<!doctype html><base href="http://127.0.0.1:8091/">
     <link rel="stylesheet" href="/src/colors.css">
     <div id="probe" style="color: var(--md-sys-color-primary)"></div>`,
    { waitUntil: "load" },
  );
  await page.waitForFunction(
    () => getComputedStyle(document.querySelector("#probe")).color !== "rgb(0, 0, 0)",
  );
  expect(
    await page
      .locator("#probe")
      .evaluate((el) => getComputedStyle(el).color),
  ).toBe("rgb(111, 78, 161)");
});
