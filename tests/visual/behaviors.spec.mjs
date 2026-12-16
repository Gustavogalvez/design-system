import { expect, test } from "@playwright/test";

// F-02: un caso de teclado/ARIA por behavior sin cobertura. Los overlays
// (menu, bottom/side sheet, date picker, búsqueda y time picker) ya tienen su
// spec; aquí van los 9 restantes.

test("tabs: flechas, Home/End y aria-selected", async ({ page }) => {
  await page.goto("/preview/tabs.html", { waitUntil: "networkidle" });
  // El conjunto con data-m3-tabs usa activación manual (flechas mueven el
  // foco; Enter/Espacio seleccionan), como el patrón APG.
  const tablist = page.locator("[data-m3-tabs]").first();
  const tabs = tablist.getByRole("tab");
  await tabs.first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(tabs.nth(1)).toBeFocused();
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "false");
  await page.keyboard.press("Enter");
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(tabs.first()).toHaveAttribute("aria-selected", "false");
  await page.keyboard.press("End");
  await expect(tabs.last()).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(tabs.last()).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Home");
  await expect(tabs.first()).toBeFocused();
});

test("carousel: el foco centra la tarjeta", async ({ page }) => {
  await page.goto("/preview/carousel.html", { waitUntil: "networkidle" });
  const carousel = page.locator(".m3-carousel").first();
  const links = carousel.locator(".m3-carousel__link");
  await links.nth(4).focus();
  await expect
    .poll(async () => {
      return carousel.evaluate((root) => {
        const scroller = root.querySelector(".m3-carousel__scroller");
        const link = root.querySelectorAll(".m3-carousel__link")[4];
        const view = scroller.getBoundingClientRect();
        const item = link.getBoundingClientRect();
        return Math.abs(
          (view.left + view.right) / 2 - (item.left + item.right) / 2,
        );
      });
    })
    .toBeLessThan(8);
});

test("fab menu: abre con aria-expanded, Escape cierra", async ({ page }) => {
  await page.goto("/preview/fab-menu.html", { waitUntil: "networkidle" });
  const opened = await page.evaluate(async () => {
    const { initFabMenus } = await import("/src/behaviors/fab-menu.js");
    const menus = initFabMenus();
    const menu = menus.find((candidate) => !candidate.isOpen) ?? menus[0];
    window.__fab = menu;
    menu.open();
    return {
      open: menu.isOpen,
      expanded: menu.trigger.getAttribute("aria-expanded"),
      focusInList: menu.list.contains(document.activeElement),
    };
  });
  expect(opened).toEqual({ open: true, expanded: "true", focusInList: true });
  await page.keyboard.press("Escape");
  await expect
    .poll(() => page.evaluate(() => window.__fab.isOpen))
    .toBe(false);
  expect(
    await page.evaluate(() =>
      window.__fab.trigger.getAttribute("aria-expanded"),
    ),
  ).toBe("false");
});

test("navigation drawer: abre con foco, Escape y retorno", async ({ page }) => {
  await page.goto("/preview/navigation-drawer.html", {
    waitUntil: "networkidle",
  });
  const opened = await page.evaluate(async () => {
    const { initNavigationDrawers } = await import(
      "/src/behaviors/navigation-drawer.js"
    );
    const drawers = initNavigationDrawers();
    const drawer =
      drawers.find((candidate) => candidate.root.id === "drawer-open") ??
      drawers[0];
    if (drawer.isOpen) drawer.close({ restoreFocus: false });
    const opener = document.querySelector(
      '[data-navigation-drawer-toggle="drawer-open"]',
    );
    window.__drawer = drawer;
    window.__drawerOpener = opener;
    drawer.open(opener);
    return {
      open: drawer.isOpen,
      focusInDialog: drawer.dialog.contains(document.activeElement),
    };
  });
  expect(opened).toEqual({ open: true, focusInDialog: true });
  await page.keyboard.press("Escape");
  await expect
    .poll(() => page.evaluate(() => window.__drawer.isOpen))
    .toBe(false);
  await expect
    .poll(() =>
      page.evaluate(
        () => document.activeElement === window.__drawerOpener,
      ),
    )
    .toBe(true);
});

test("navigation rail: expande, aria-expanded y Escape", async ({ page }) => {
  await page.goto("/preview/navigation-rail.html", {
    waitUntil: "networkidle",
  });
  const opened = await page.evaluate(async () => {
    const { initNavigationRails } = await import(
      "/src/behaviors/navigation-rail.js"
    );
    const rails = initNavigationRails();
    const rail =
      rails.find((candidate) => candidate.root.closest("#menu")) ?? rails[0];
    const toggle = rail.root.querySelector("[data-navigation-rail-toggle]");
    window.__rail = rail;
    window.__railToggle = toggle;
    toggle.focus();
    toggle.click();
    return {
      expanded: rail.expanded,
      aria: toggle.getAttribute("aria-expanded"),
    };
  });
  expect(opened).toEqual({ expanded: true, aria: "true" });
  await page.keyboard.press("Escape");
  await expect
    .poll(() => page.evaluate(() => window.__rail.expanded))
    .toBe(false);
  expect(
    await page.evaluate(() =>
      window.__railToggle.getAttribute("aria-expanded"),
    ),
  ).toBe("false");
  expect(
    await page.evaluate(
      () => document.activeElement === window.__railToggle,
    ),
  ).toBe(true);
});

test("toolbar: roving con flechas, Home y End", async ({ page }) => {
  await page.goto("/preview/toolbar.html", { waitUntil: "networkidle" });
  const toolbar = page.locator('[role="toolbar"]').first();
  const actions = toolbar.locator(".m3-toolbar__action");
  await actions.first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(actions.nth(1)).toBeFocused();
  await page.keyboard.press("End");
  await expect(actions.last()).toBeFocused();
  await page.keyboard.press("Home");
  await expect(actions.first()).toBeFocused();
});

test("tooltip: show/Escape y aria-describedby", async ({ page }) => {
  await page.goto("/preview/tooltip.html", { waitUntil: "networkidle" });
  const state = await page.evaluate(async () => {
    const { initAllTooltips } = await import("/src/behaviors/tooltip.js");
    const tooltip = initAllTooltips(document)[0];
    tooltip.trigger.focus();
    tooltip.show();
    return {
      visible: tooltip.isVisible,
      visibleClass: tooltip.anchor.classList.contains(
        "m3-tooltip-anchor--visible",
      ),
      role: tooltip.tooltip.getAttribute("role"),
      describedby: tooltip.trigger.getAttribute("aria-describedby"),
      tooltipId: tooltip.tooltip.id,
    };
  });
  expect(state.visible).toBe(true);
  expect(state.visibleClass).toBe(true);
  expect(state.role).toBe("tooltip");
  expect(state.describedby).toBe(state.tooltipId);
  await page.keyboard.press("Escape");
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const { initAllTooltips } = await import(
          "/src/behaviors/tooltip.js"
        );
        return initAllTooltips(document)[0].isVisible;
      }),
    )
    .toBe(false);
  const classes = await page.evaluate(async () => {
    const { initAllTooltips } = await import("/src/behaviors/tooltip.js");
    const anchor = initAllTooltips(document)[0].anchor;
    return {
      visible: anchor.classList.contains("m3-tooltip-anchor--visible"),
      dismissed: anchor.classList.contains("m3-tooltip-anchor--dismissed"),
    };
  });
  expect(classes).toEqual({ visible: false, dismissed: true });
});

test("truncation: copia el texto recortado a title", async ({ page }) => {
  await page.goto("/preview/typography.html", { waitUntil: "networkidle" });
  const title = await page.evaluate(async () => {
    const element = document.createElement("div");
    element.id = "corte";
    element.setAttribute("data-m3-truncation", "");
    element.style.cssText =
      "inline-size:80px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
    element.textContent = "Texto muy largo que no cabe en la caja";
    document.body.append(element);
    const { initTruncation } = await import("/src/behaviors/truncation.js");
    initTruncation(element).refresh();
    return element.getAttribute("title");
  });
  expect(title).toBe("Texto muy largo que no cabe en la caja");
});

test("disabled: aria-disabled sale del tab order y vuelve", async ({ page }) => {
  await page.goto("/preview/toolbar.html", { waitUntil: "networkidle" });
  const state = await page.evaluate(async () => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "No disponible";
    button.tabIndex = 0;
    button.setAttribute("aria-disabled", "true");
    document.body.append(button);
    const { initAllDisabled } = await import("/src/behaviors/disabled.js");
    initAllDisabled();
    const disabled = button.getAttribute("tabindex");
    button.removeAttribute("aria-disabled");
    await new Promise((resolve) => requestAnimationFrame(resolve));
    return { disabled, restored: button.getAttribute("tabindex") };
  });
  expect(state).toEqual({ disabled: "-1", restored: "0" });
});

test("app-bar: el scroll colapsa y actualiza aria-hidden", async ({ page }) => {
  await page.goto("/preview/app-bar.html", { waitUntil: "networkidle" });
  const scroller = page
    .locator("[data-m3-app-bar-scroll]")
    .filter({ has: page.locator(".m3-app-bar--collapse") })
    .first();
  const bar = scroller.locator("[data-m3-app-bar]").first();
  const expanded = bar.locator(".m3-app-bar__title-group--expanded");
  const collapsed = bar.locator(".m3-app-bar__title-group--collapsed");
  await expect(expanded).toHaveAttribute("aria-hidden", "false");
  await expect(collapsed).toHaveAttribute("aria-hidden", "true");

  await scroller.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
    element.dispatchEvent(new Event("scroll"));
  });
  await expect
    .poll(() => bar.evaluate((element) => element.hasAttribute("data-m3-app-bar-collapsed")))
    .toBe(true);
  await expect(expanded).toHaveAttribute("aria-hidden", "true");
  await expect(collapsed).toHaveAttribute("aria-hidden", "false");

  await scroller.evaluate((element) => {
    element.scrollTop = 0;
    element.dispatchEvent(new Event("scroll"));
  });
  await expect
    .poll(() => bar.evaluate((element) => element.hasAttribute("data-m3-app-bar-collapsed")))
    .toBe(false);
  await expect(expanded).toHaveAttribute("aria-hidden", "false");
  await expect(collapsed).toHaveAttribute("aria-hidden", "true");
});

test("button-group: Space/Enter actualizan aria-pressed", async ({ page }) => {
  await page.goto("/preview/button-group.html", { waitUntil: "networkidle" });
  const group = page
    .locator('[data-m3-button-group][data-select="single"]')
    .first();
  const buttons = group.getByRole("button");
  await buttons.nth(1).focus();
  await page.keyboard.press("Space");
  await expect(buttons.nth(1)).toHaveAttribute("aria-pressed", "true");
  await expect(buttons.first()).toHaveAttribute("aria-pressed", "false");

  await buttons.nth(2).focus();
  await page.keyboard.press("Enter");
  await expect(buttons.nth(2)).toHaveAttribute("aria-pressed", "true");
  await expect(buttons.nth(1)).toHaveAttribute("aria-pressed", "false");
});

test("navigation rail modal: abre con foco y cierra con Escape", async ({
  page,
}) => {
  await page.goto("/preview/navigation-rail.html", { waitUntil: "networkidle" });
  const trigger = page
    .locator('[data-navigation-rail-toggle][aria-controls="rail-modal"]')
    .first();
  await trigger.click();
  const estado = () =>
    page.evaluate(() => ({
      abierto: document
        .querySelector("[data-navigation-rail-modal]")
        ?.getAttribute("aria-hidden"),
      navInert: document.querySelector("#rail-modal")?.hasAttribute("inert"),
      focoDentro:
        document.activeElement?.closest("#rail-modal") !== null,
      focoEnDisparador:
        document.activeElement ===
        document.querySelector(
          '[data-navigation-rail-toggle][aria-controls="rail-modal"]',
        ),
    }));

  await expect.poll(async () => (await estado()).focoDentro).toBe(true);
  expect(await estado()).toMatchObject({
    abierto: "false",
    navInert: false,
  });

  await page.keyboard.press("Escape");
  await expect
    .poll(async () => (await estado()).abierto)
    .toBe("true");
  await expect
    .poll(async () => (await estado()).focoEnDisparador)
    .toBe(true);
  expect((await estado()).navInert).toBe(true);
});

test("segmented button: roving tabindex, flechas, Home/End y RTL", async ({
  page,
}) => {
  await page.goto("/preview/segmented-button.html", { waitUntil: "networkidle" });
  const group = page.locator('[data-selection="single"]').first();
  const segments = group.locator(".m3-segmented-button__segment");
  const tabStops = () =>
    segments.evaluateAll((nodes) => nodes.map((node) => node.tabIndex));
  expect(await tabStops()).toEqual([0, -1, -1]);
  await segments.first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(segments.nth(1)).toBeFocused();
  expect(await tabStops()).toEqual([-1, 0, -1]);
  // La flecha mueve foco y parada de tabulación, no la selección.
  await expect(segments.first()).toHaveAttribute("aria-pressed", "true");
  await expect(segments.nth(1)).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("End");
  await expect(segments.nth(2)).toBeFocused();
  expect(await tabStops()).toEqual([-1, -1, 0]);
  await page.keyboard.press("Home");
  await expect(segments.first()).toBeFocused();
  expect(await tabStops()).toEqual([0, -1, -1]);
  await group.evaluate((node) => {
    node.dir = "rtl";
  });
  await segments.first().focus();
  await page.keyboard.press("ArrowLeft");
  await expect(segments.nth(1)).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(segments.first()).toBeFocused();
  await segments.nth(2).click();
  expect(await tabStops()).toEqual([-1, -1, 0]);
});

test("segmented button: init idempotente, destroy restaura y omite deshabilitados", async ({
  page,
}) => {
  await page.goto("/preview/segmented-button.html", { waitUntil: "networkidle" });
  const result = await page.evaluate(async () => {
    window.__M3_MANUAL_INIT__ = true;
    const mod = await import("/src/behaviors/segmented-button.js?manual=1");
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div id="qa-seg-dyn" class="m3-segmented-button" role="group" aria-label="Prueba">
        <button class="m3-segmented-button__segment" type="button" aria-pressed="true">A</button>
        <button class="m3-segmented-button__segment" type="button" disabled>B</button>
        <button class="m3-segmented-button__segment" type="button" aria-disabled="true">C</button>
        <button class="m3-segmented-button__segment" type="button">D</button>
      </div>`,
    );
    const group = document.querySelector("#qa-seg-dyn");
    const ctrl = mod.initSegmentedButton(group);
    const same = mod.initSegmentedButton(group) === ctrl;
    const buttons = [...group.querySelectorAll("button")];
    const initialTabs = buttons.map((button) => button.getAttribute("tabindex"));
    buttons[0].focus();
    buttons[0].dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowRight",
        bubbles: true,
        cancelable: true,
      }),
    );
    const afterArrow = {
      focus: document.activeElement?.textContent,
      tabs: buttons.map((button) => button.getAttribute("tabindex")),
    };
    ctrl.destroy();
    const restored = buttons.map((button) => button.getAttribute("tabindex"));
    const fresh = mod.initSegmentedButton(group);
    const reinit = fresh !== ctrl;
    fresh.destroy();
    return { same, initialTabs, afterArrow, restored, reinit };
  });
  expect(result).toEqual({
    same: true,
    initialTabs: ["0", "-1", "-1", "-1"],
    afterArrow: { focus: "D", tabs: ["-1", "-1", "-1", "0"] },
    restored: [null, null, null, null],
    reinit: true,
  });
});

test("icon-button: FILL 1 por defecto y alterna con aria-pressed", async ({
  page,
}) => {
  await page.goto("/preview/icon-button.html", { waitUntil: "networkidle" });
  const fills = await page.evaluate(() => {
    const fill = (pressed) => {
      const button = document.createElement("button");
      button.className = "m3-icon-button";
      button.type = "button";
      if (pressed !== null) button.setAttribute("aria-pressed", String(pressed));
      const icon = document.createElement("span");
      icon.className = "m3-icon";
      icon.textContent = "add";
      button.append(icon);
      document.body.append(button);
      const value = getComputedStyle(icon).fontVariationSettings.match(
        /"FILL"\s+([^,]+)/,
      )?.[1];
      button.remove();
      return value;
    };
    return { base: fill(null), off: fill(false), on: fill(true) };
  });
  expect(fills).toEqual({ base: "1", off: "0", on: "1" });
});
