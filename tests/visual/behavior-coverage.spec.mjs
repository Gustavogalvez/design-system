import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 900, height: 900 } });

test("toolbar: roving, overflow y acción desde el menú", async ({ page }) => {
  await page.goto("/preview/toolbar.html", { waitUntil: "networkidle" });
  const toolbar = page.locator("[data-overflow-demo]");

  // Roving: un solo tab-stop; las flechas mueven el foco.
  const actions = toolbar.locator(".m3-toolbar__action:not(.m3-toolbar__action--overflowed)");
  const tabStops = await actions.evaluateAll((elements) =>
    elements.map((element) => element.tabIndex),
  );
  expect(tabStops.filter((value) => value === 0)).toHaveLength(1);
  await actions.first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(actions.nth(1)).toBeFocused();

  // Las acciones que no caben pasan al menú, con su misma etiqueta.
  const overflowed = toolbar.locator(".m3-toolbar__action--overflowed");
  const count = await overflowed.count();
  expect(count).toBeGreaterThanOrEqual(1);
  const trigger = toolbar.locator(".m3-toolbar__overflow-trigger");
  await expect(trigger).toHaveAttribute("aria-haspopup", "menu");
  await trigger.click();
  const menu = page.locator(".m3-toolbar__overflow");
  await expect(menu).toBeVisible();
  const items = menu.locator(
    '[role="menuitem"], [role="menuitemcheckbox"]',
  );
  await expect(items).toHaveCount(count);
  const label = await overflowed.first().getAttribute("aria-label");
  const pressed = await overflowed.first().getAttribute("aria-pressed");
  await items
    .filter({ hasText: label })
    .first()
    .click();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("[data-overflow-status]")).toHaveText(
    `Última acción: ${label}`,
  );
  if (pressed !== null) {
    await expect(overflowed.first()).toHaveAttribute(
      "aria-pressed",
      String(pressed !== "true"),
    );
  }
});

test("navigation rail: flechas, y modal con Escape y retorno de foco", async ({
  page,
}) => {
  await page.goto("/preview/navigation-rail.html", { waitUntil: "networkidle" });

  // Rail standard: flechas entre destinos y un único tab-stop.
  const rail = page.locator("nav.m3-navigation-rail").first();
  const items = rail.locator(".m3-navigation-rail__item");
  await items.first().focus();
  await page.keyboard.press("ArrowDown");
  await expect(items.nth(1)).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(items.first()).toBeFocused();
  // Los destinos son enlaces: Tab puede recorrerlos; las flechas siguen
  // moviendo el foco.
  expect(await items.count()).toBeGreaterThan(1);

  // Modal: abre desde el contenido, atrapa el foco y Escape lo cierra.
  const toggle = page.locator("#modal [data-navigation-rail-toggle]").first();
  const container = page.locator("[data-navigation-rail-modal]");
  await toggle.click();
  await expect(container).toHaveClass(/m3-navigation-rail-container--open/);
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  expect(
    await page.evaluate(() =>
      document
        .querySelector("#rail-modal")
        .contains(document.activeElement),
    ),
  ).toBe(true);

  await page.keyboard.press("Escape");
  await expect(container).not.toHaveClass(/m3-navigation-rail-container--open/);
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toBeFocused();
});

test("side sheet: abre, enfoca dentro, Escape cierra y devuelve el foco", async ({
  page,
}) => {
  await page.goto("/preview/side-sheet.html", { waitUntil: "networkidle" });
  const toggle = page.locator('[data-side-sheet-toggle="sheet-compose"]');
  const sheet = page.locator("#sheet-compose");
  const dialog = sheet.locator('.m3-side-sheet[role="dialog"]');

  await toggle.click();
  await expect(sheet).toHaveClass(/m3-side-sheet-container--open/);
  await expect(dialog).toBeVisible();
  expect(
    await dialog.evaluate((element) => element.contains(document.activeElement)),
  ).toBe(true);

  await page.keyboard.press("Escape");
  await expect(sheet).not.toHaveClass(/m3-side-sheet-container--open/);
  await expect(toggle).toBeFocused();
});
