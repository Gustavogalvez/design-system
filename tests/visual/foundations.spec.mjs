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
  const row = page.locator(".m3-list__row").first();
  await row.evaluate((el) => {
    el.closest(".m3-list__item").classList.add("m3-list__item--dragging");
  });
  await expect
    .poll(async () =>
      Number(await row.evaluate((el) => getComputedStyle(el, "::before").opacity)),
    )
    .toBeCloseTo(0.16, 2);
  await page.goto("/preview/chip.html", { waitUntil: "networkidle" });
  const chip = page.locator(".m3-chip").first();
  await chip.evaluate((el) => el.classList.add("m3-chip--dragging"));
  await expect
    .poll(async () =>
      Number(
        await chip.evaluate((el) => getComputedStyle(el, "::before").opacity),
      ),
    )
    .toBeCloseTo(0.16, 2);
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
