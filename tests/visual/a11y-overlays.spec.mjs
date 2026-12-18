import { expect, test } from "@playwright/test";
import { expectNoSeriousViolations } from "./_axe.mjs";

// Los overlays se abren con su controlador público, se comprueba foco
// atrapado + axe + Escape + retorno de foco. Es el contrato de teclado que
// los unitarios no cubren y que la auditoría estática no puede ver.

test("diálogo nativo: foco atrapado y Escape", async ({ page }, testInfo) => {
  await page.goto("/preview/dialog.html", { waitUntil: "networkidle" });
  const opener = page.getByRole("button", { name: "Abrir como modal" }).first();
  await opener.click();
  const dialog = page.locator("dialog:modal");
  await expect(dialog).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => Boolean(document.activeElement?.closest("dialog"))))
    .toBe(true);
  await expectNoSeriousViolations(page, testInfo);
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() =>
        (document.activeElement?.textContent ?? "").includes("Abrir como modal"),
      ),
    )
    .toBe(true);
});

test("menú: abre con foco, Escape cierra y devuelve el foco", async ({ page }, testInfo) => {
  await page.goto("/preview/menu.html", { waitUntil: "networkidle" });
  const opened = await page.evaluate(async () => {
    const { initAllMenus } = await import("/src/behaviors/menu.js");
    const menus = initAllMenus(document);
    // La preview abre varios menús al cargar; se cierran para que Escape
    // actúe solo sobre el que se prueba.
    for (const candidate of menus) {
      if (candidate.isOpen) candidate.close({ returnFocus: false });
    }
    const menu =
      menus.find(
        (candidate) => candidate.trigger.offsetParent !== null,
      ) ?? menus[0];
    window.__menuAbierto = menu;
    menu.open({ focus: true });
    return {
      isOpen: menu.isOpen,
      focusInMenu: menu.menu.contains(document.activeElement),
    };
  });
  expect(opened.isOpen).toBe(true);
  expect(
    await page.evaluate(() =>
      window.__menuAbierto.trigger.getAttribute("aria-expanded"),
    ),
  ).toBe("true");
  await expect
    .poll(() =>
      page.evaluate(() =>
        window.__menuAbierto.menu.contains(document.activeElement),
      ),
    )
    .toBe(true);
  await expectNoSeriousViolations(page, testInfo);
  await page.keyboard.press("Escape");
  await expect
    .poll(() => page.evaluate(() => window.__menuAbierto.isOpen))
    .toBe(false);
  expect(
    await page.evaluate(() =>
      window.__menuAbierto.trigger.getAttribute("aria-expanded"),
    ),
  ).toBe("false");
  await expect
    .poll(() =>
      page.evaluate(
        () => document.activeElement === window.__menuAbierto.trigger,
      ),
    )
    .toBe(true);
});

async function expectFocusCycle(page, getDialog, presses = 15) {
  for (let i = 0; i < presses; i += 1) {
    await page.keyboard.press("Tab");
    const inside = await page.evaluate(getDialog);
    expect(inside).toBe(true);
  }
}

test("bottom sheet: foco atrapado, Escape y retorno", async ({ page }, testInfo) => {
  await page.goto("/preview/bottom-sheet.html", { waitUntil: "networkidle" });
  const opened = await page.evaluate(async () => {
    const { initBottomSheets } = await import(
      "/src/behaviors/bottom-sheet.js"
    );
    const sheet =
      initBottomSheets().find(
        (candidate) => candidate.root.id === "hoja-viva",
      ) ?? initBottomSheets()[0];
    const opener = document.querySelector(
      '[data-bottom-sheet-toggle="hoja-viva"]',
    );
    window.__hojaAbierta = sheet;
    window.__hojaOpener = opener;
    sheet.open(opener);
    return {
      isOpen: sheet.isOpen,
      focusInSheet: sheet.dialog.contains(document.activeElement),
    };
  });
  expect(opened).toEqual({ isOpen: true, focusInSheet: true });
  await expectNoSeriousViolations(page, testInfo);
  await expectFocusCycle(page, () =>
    window.__hojaAbierta.dialog.contains(document.activeElement),
  );
  await page.keyboard.press("Escape");
  await expect
    .poll(() => page.evaluate(() => window.__hojaAbierta.isOpen))
    .toBe(false);
  await expect
    .poll(() =>
      page.evaluate(
        () => document.activeElement === window.__hojaOpener,
      ),
    )
    .toBe(true);
});

test("side sheet: foco atrapado, Escape y retorno", async ({ page }, testInfo) => {
  await page.goto("/preview/side-sheet.html", { waitUntil: "networkidle" });
  const opened = await page.evaluate(async () => {
    const { initSideSheets } = await import("/src/behaviors/side-sheet.js");
    const sheets = initSideSheets();
    const sheet =
      sheets.find((candidate) => candidate.root.id === "sheet-compose") ??
      sheets[0];
    const opener = document.querySelector('[data-side-sheet-toggle="sheet-compose"]');
    window.__hojaLateral = sheet;
    window.__hojaLateralOpener = opener;
    sheet.open(opener);
    return {
      isOpen: sheet.isOpen,
      focusInSheet: sheet.dialog.contains(document.activeElement),
    };
  });
  expect(opened).toEqual({ isOpen: true, focusInSheet: true });
  await expectNoSeriousViolations(page, testInfo);
  await expectFocusCycle(page, () =>
    window.__hojaLateral.dialog.contains(document.activeElement),
  );
  await page.keyboard.press("Escape");
  await expect
    .poll(() => page.evaluate(() => window.__hojaLateral.isOpen))
    .toBe(false);
  await expect
    .poll(() =>
      page.evaluate(
        () => document.activeElement === window.__hojaLateralOpener,
      ),
    )
    .toBe(true);
});

test("date picker modal: foco, axe, Escape y retorno", async ({ page }, testInfo) => {
  await page.goto("/preview/date-picker.html", { waitUntil: "networkidle" });
  const opened = await page.evaluate(async () => {
    const { initDatePickers } = await import("/src/behaviors/date-picker.js");
    const picker = initDatePickers().find(
      (candidate) => candidate.root.id === "dp-live",
    );
    const opener = document.querySelector('[data-date-picker-open="dp-live"]');
    window.__calendario = picker;
    window.__calendarioOpener = opener;
    picker.open(opener);
    return {
      isOpen: picker.isOpen,
      focusInPicker: picker.root.contains(document.activeElement),
    };
  });
  expect(opened).toEqual({ isOpen: true, focusInPicker: true });
  // F-06: el nombre largo de cada día va en la celda `columnheader`; `abbr`
  // no admite `aria-label` y axe lo marca como atributo prohibido.
  const weekdays = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        '#dp-live [data-date-picker-weekdays] [role="columnheader"]',
      ),
    ]
      .slice(0, 7)
      .map((cell) => ({
        name: cell.getAttribute("aria-label"),
        abbr: cell.querySelector("abbr")?.getAttribute("aria-label") ?? null,
        title: cell.querySelector("abbr")?.getAttribute("title") ?? null,
      })),
  );
  expect(weekdays).toHaveLength(7);
  for (const weekday of weekdays) {
    expect(weekday.name).toBeTruthy();
    expect(weekday.abbr).toBeNull();
    expect(weekday.title).toBe(weekday.name);
  }
  await expectNoSeriousViolations(page, testInfo);
  await page.keyboard.press("Escape");
  await expect
    .poll(() => page.evaluate(() => window.__calendario.isOpen))
    .toBe(false);
  await expect
    .poll(() =>
      page.evaluate(
        () => document.activeElement === window.__calendarioOpener,
      ),
    )
    .toBe(true);
});

test("búsqueda: foco en el campo, axe, Escape y retorno", async ({ page }, testInfo) => {
  await page.goto("/preview/search.html", { waitUntil: "networkidle" });
  const opened = await page.evaluate(async () => {
    const { initAllSearches } = await import("/src/behaviors/search.js");
    const search = initAllSearches(document).find(
      (candidate) => candidate.view.id === "search-modal",
    );
    const opener = document.querySelector(
      'button[data-m3-search-open="search-modal"]',
    );
    window.__busqueda = search;
    window.__busquedaOpener = opener;
    search.open(opener);
    return {
      isOpen: search.isOpen,
      focusInView: search.view.contains(document.activeElement),
    };
  });
  expect(opened.isOpen).toBe(true);
  await expect
    .poll(() =>
      page.evaluate(() =>
        window.__busqueda.view.contains(document.activeElement),
      ),
    )
    .toBe(true);
  await expectNoSeriousViolations(page, testInfo);
  const input = page.locator("#search-modal input[type='search']");
  await input.fill("registros de auditoría");
  await page.keyboard.press("Escape");
  await expect
    .poll(() => page.evaluate(() => window.__busqueda.isOpen))
    .toBe(false);
  await expect
    .poll(() =>
      page.evaluate(
        () => document.activeElement === window.__busquedaOpener,
      ),
    )
    .toBe(true);
  // El texto escrito se conserva en la vista oculta y el foco ya no queda
  // dentro del diálogo cerrado.
  expect(await input.inputValue()).toBe("registros de auditoría");
  expect(
    await page.evaluate(() => ({
      closed: document.querySelector("#search-modal").open,
      focusInView: window.__busqueda.view.contains(document.activeElement),
    })),
  ).toEqual({ closed: false, focusInView: false });
});

test("teclado: orden de tabulación de página completa con Tab y Shift+Tab", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto("/preview/canonical.html", { waitUntil: "networkidle" });
  const describe = () =>
    page.evaluate(() => {
      const active = document.activeElement;
      if (!active || active === document.body) return "BODY";
      return (
        active.id ||
        active.getAttribute("aria-label") ||
        (active.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 48)
      );
    });
  const stops = await page.evaluate(() => {
    const selector =
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    return [...document.querySelectorAll(selector)]
      .filter(
        (element) =>
          element.getClientRects().length > 0 &&
          getComputedStyle(element).visibility !== "hidden" &&
          !element.closest("dialog:not([open])"),
      )
      .map(
        (element) =>
          element.id ||
          element.getAttribute("aria-label") ||
          (element.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 48),
      );
  });
  expect(stops.length).toBeGreaterThanOrEqual(10);
  await page.evaluate(() => document.activeElement?.blur());
  const forward = [];
  for (let index = 0; index < stops.length; index += 1) {
    await page.keyboard.press("Tab");
    forward.push(await describe());
  }
  expect(forward).toEqual(stops);
  expect(await describe()).toBe(stops.at(-1));
  for (let index = stops.length - 2; index >= 0; index -= 1) {
    await page.keyboard.press("Shift+Tab");
    expect(await describe()).toBe(stops[index]);
  }
  await page.keyboard.press("Shift+Tab");
  expect(await describe()).toBe("BODY");
});

test("time picker modal: foco, axe, Escape y retorno", async ({ page }, testInfo) => {
  await page.goto("/preview/time-picker.html#estatico", {
    waitUntil: "networkidle",
  });
  const opener = page.locator("[data-open-modal]");
  await opener.click();
  const dialog = page.locator("#tp7-dialog[open]");
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAccessibleName("Hora de la entrega");
  await expect
    .poll(() =>
      page.evaluate(() =>
        Boolean(document.activeElement?.closest("#tp7-dialog")),
      ),
    )
    .toBe(true);
  await expectNoSeriousViolations(page, testInfo);
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() =>
        document.activeElement?.hasAttribute("data-open-modal"),
      ),
    )
    .toBe(true);
});
