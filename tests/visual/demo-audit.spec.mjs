import { expect, test } from "@playwright/test";

test("canonical: supporting pane conserva altura y no solapa en compacto", async ({
  page,
}) => {
  await page.goto("/preview/canonical.html", { waitUntil: "networkidle" });
  for (const width of [320, 600, 839]) {
    await page.setViewportSize({ width, height: 900 });
    const metrics = await page.evaluate(() => {
      const panes = document.querySelector(".demo-panes--supporting");
      const primary = panes.querySelector(".demo-primary").getBoundingClientRect();
      const support = panes.querySelector(".demo-supporting").getBoundingClientRect();
      const body = panes.querySelector(".demo-body").getBoundingClientRect();
      return {
        primaryHeight: Math.round(primary.height),
        primaryBottom: primary.bottom,
        supportTop: support.top,
        bodyHeight: Math.round(body.height),
        bodyBottom: body.bottom,
      };
    });
    expect(metrics.primaryHeight, `ancho ${width}`).toBeGreaterThan(120);
    expect(metrics.bodyHeight, `ancho ${width}`).toBeGreaterThan(40);
    expect(metrics.supportTop, `ancho ${width}`).toBeGreaterThanOrEqual(
      metrics.primaryBottom - 1,
    );
    expect(metrics.bodyBottom, `ancho ${width}`).toBeLessThanOrEqual(
      metrics.primaryBottom + 1,
    );
  }
});

test("motion: cajas dentro del track en RTL y Repetir/Standard funcionan", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/preview/motion.html", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  const state = () =>
    page.evaluate(() => {
      const track = document
        .querySelector("[data-motion-demo] .track")
        .getBoundingClientRect();
      const boxes = [...document.querySelectorAll("[data-motion-demo] .box")].map(
        (box) => {
          const rect = box.getBoundingClientRect();
          return {
            left: rect.left,
            right: rect.right,
            inside: rect.left >= track.left - 1 && rect.right <= track.right + 1,
          };
        },
      );
      return {
        boxes,
        scheme: document.documentElement.dataset.motionScheme ?? null,
        pressed: document
          .querySelector("[data-motion-standard]")
          .getAttribute("aria-pressed"),
      };
    });

  const replay = page.locator("[data-motion-replay]");
  await replay.click();
  await page.waitForTimeout(120);
  const moving = await state();
  expect(moving.boxes.every((box) => box.inside)).toBe(true);
  await page.waitForTimeout(800);
  const final = await state();

  // Repetir vuelve a arrancar del estado inicial, no del final.
  await replay.click();
  await page.waitForTimeout(60);
  const restarted = await state();
  expect(restarted.boxes.every((box) => box.inside)).toBe(true);
  expect(
    restarted.boxes.some(
      (box, index) => Math.abs(box.left - final.boxes[index].left) > 4,
    ),
  ).toBe(true);

  expect(moving.pressed).toBe("false");
  const standard = page.locator("[data-motion-standard]");
  await standard.click();
  expect((await state()).scheme).toBe("standard");
  expect((await state()).pressed).toBe("true");
  await standard.click();
  expect((await state()).scheme).toBeNull();
  expect((await state()).pressed).toBe("false");

  await page.evaluate(() => {
    document.documentElement.dir = "ltr";
  });
  await replay.click();
  await page.waitForTimeout(120);
  expect((await state()).boxes.every((box) => box.inside)).toBe(true);
});

test("drag-handle y densidad: radio, targets y segmentos interactivos", async ({
  page,
}) => {
  await page.goto("/preview/drag-handle.html", { waitUntil: "networkidle" });
  expect(
    await page.locator(".sheet").first().evaluate((element) => {
      const style = getComputedStyle(element);
      return parseFloat(style.borderStartStartRadius) > 10;
    }),
  ).toBe(true);

  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto("/preview/density.html", { waitUntil: "networkidle" });
  expect(
    await page
      .locator("#densidad-nombre")
      .evaluate((element) => element.closest(".m3-field").getBoundingClientRect().width),
  ).toBeLessThanOrEqual(481);
  const group = page.locator(".m3-segmented-button[data-selection]").first();
  await group.getByRole("button", { name: "Recientes" }).click();
  await expect(group.getByRole("button", { name: "Recientes" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(group.getByRole("button", { name: "Relevancia" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  // Roving: el behavior deja un solo tab stop y las flechas mueven el foco.
  await group.getByRole("button", { name: "Recientes" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(group.getByRole("button", { name: "Populares" })).toBeFocused();

  await page.setViewportSize({ width: 320, height: 800 });
  expect(
    await page.locator("#densidad").evaluate((element) => element.getBoundingClientRect().height),
  ).toBeGreaterThanOrEqual(48);
});

test("shell: TOC alineado, compacto sin tapar el título y topbar al 200 %", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto("/preview/menu.html", { waitUntil: "networkidle" });
  const align = await page.evaluate(() => {
    const toc = document.querySelector("[data-pv-toc]").getBoundingClientRect();
    const tocPadding = parseFloat(
      getComputedStyle(document.querySelector("[data-pv-toc]")).paddingInlineStart,
    );
    const title = document.querySelector("main h1").getBoundingClientRect();
    return Math.abs(toc.left + tocPadding - title.left);
  });
  expect(align).toBeLessThanOrEqual(2);

  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/preview/carousel.html", { waitUntil: "networkidle" });
  await page.addStyleTag({ content: "html{font-size:200% !important}" });
  await page.waitForTimeout(120);
  expect(
    await page.locator("main h1").evaluate((element) => element.getBoundingClientRect().top),
  ).toBeLessThan(800);

  await page.setViewportSize({ width: 600, height: 900 });
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  const bigText = await page.addStyleTag({
    content: "html{font-size:200% !important}",
  });
  await expect
    .poll(async () => {
      const bar = await page.evaluate(() => ({
        height: document.querySelector(".pv-topbar").getBoundingClientRect().height,
        padding: parseFloat(
          getComputedStyle(document.documentElement).scrollPaddingBlockStart,
        ),
      }));
      return bar.height > 70 && bar.padding >= bar.height - 1;
    })
    .toBe(true);
  await bigText.evaluate((element) => element.remove());
  await expect
    .poll(() =>
      page.evaluate(() => ({
        height: document.querySelector(".pv-topbar").getBoundingClientRect().height,
        padding: parseFloat(
          getComputedStyle(document.documentElement).scrollPaddingBlockStart,
        ),
      })),
    )
    .toEqual({ height: 64, padding: 72 });
});

test("galería y portada: título, targets, safe areas y rutas accesibles", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/gallery.html", { waitUntil: "networkidle" });
  await page.addStyleTag({ content: "html{font-size:200% !important}" });
  await page.waitForTimeout(120);
  const gallery = await page.evaluate(() => {
    const title = document.querySelector(".list-brand h1");
    const home = document.querySelector(".list-home").getBoundingClientRect();
    return {
      titleClipped: title.scrollWidth > title.clientWidth + 1,
      titleWidth: Math.round(title.getBoundingClientRect().width),
      homeWidth: Math.round(home.width),
      homeHeight: Math.round(home.height),
      viewportFit: document
        .querySelector('meta[name="viewport"]')
        .content.includes("viewport-fit=cover"),
    };
  });
  expect(gallery.titleClipped).toBe(false);
  expect(gallery.titleWidth).toBeGreaterThan(160);
  expect(gallery.homeWidth).toBeGreaterThanOrEqual(44);
  expect(gallery.homeHeight).toBeGreaterThanOrEqual(44);
  expect(gallery.viewportFit).toBe(true);

  await page.setViewportSize({ width: 420, height: 800 });
  await page.reload({ waitUntil: "networkidle" });
  await page.addStyleTag({ content: "html{font-size:200% !important}" });
  await page.waitForTimeout(120);
  expect(
    await page
      .locator(".list-brand h1")
      .evaluate((title) => title.scrollWidth <= title.clientWidth + 1),
  ).toBe(true);

  await page.goto("/preview.html", { waitUntil: "networkidle" });
  for (const href of [
    "./preview/typography.html",
    "./preview/density.html",
    "./preview/schemes.html",
    "./preview/motion.html",
  ]) {
    await expect(page.locator(`footer a[href="${href}"]`)).toHaveCount(1);
  }
});

test("menú y tabs: auto-open alineado, Escape del foco y tab inicial visible", async ({
  page,
}) => {
  await page.setViewportSize({ width: 600, height: 900 });
  await page.goto("/preview/menu.html", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
  const gap = await page.evaluate(() => {
    const trigger = document
      .querySelector('[aria-controls="menu-acciones"]')
      .getBoundingClientRect();
    const menu = document.querySelector("#menu-acciones").getBoundingClientRect();
    return Math.min(
      Math.abs(menu.top - trigger.bottom),
      Math.abs(trigger.top - menu.bottom),
    );
  });
  expect(gap).toBeLessThanOrEqual(16);

  const item = page.locator("#menu-acciones [role='menuitem']").first();
  await item.focus();
  await page.keyboard.press("Escape");
  await expect(page.locator("#menu-acciones")).toBeHidden();
  await expect(page.locator("#menu-acciones")).not.toHaveAttribute(
    "data-m3-menu-open",
    "",
  );
  const openMenus = await page.evaluate(
    () => document.querySelectorAll(".m3-menu:popover-open").length,
  );
  expect(openMenus).toBeGreaterThan(0);
  await expect(page.locator("#menu-320")).toHaveJSProperty("popover", "manual");

  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/preview/tabs.html", { waitUntil: "networkidle" });
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await page.addStyleTag({ content: "html{font-size:200% !important}" });
  const visible = async () =>
    page.evaluate(() => {
      const scroller = document.querySelector(
        ".m3-tabs--scrollable .m3-tabs__scroller",
      );
      const selected = scroller.querySelector(
        '[role="tab"][aria-selected="true"]',
      );
      const a = scroller.getBoundingClientRect();
      const b = selected.getBoundingClientRect();
      return {
        fullyVisible: b.left >= a.left - 1 && b.right <= a.right + 1,
        overlap: Math.min(a.right, b.right) - Math.max(a.left, b.left),
        rtlConnected: Boolean(
          document.querySelector(
            '.frame[dir="rtl"] [role="tablist"][data-m3-tabs]',
          ),
        ),
        scrollY: window.scrollY,
      };
    });
  await expect.poll(async () => (await visible()).fullyVisible).toBe(true);
  const tabs = await visible();
  expect(tabs.overlap).toBeGreaterThan(0);
  expect(tabs.rtlConnected).toBe(true);
  expect(tabs.scrollY).toBe(0);
});

test("time picker: 200 % sin solapes, modal revierte y etiquetas RTL", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/preview/time-picker.html#estatico", {
    waitUntil: "networkidle",
  });
  await page.addStyleTag({ content: "html{font-size:200% !important}" });
  await expect
    .poll(() =>
      page.evaluate(() =>
        [...document.querySelectorAll(".m3-time-picker__scroll-option")].every(
          (option) =>
            option
              .getAnimations()
              .every((animation) => animation.playState === "finished"),
        ),
      ),
    )
    .toBe(true);
  const geometry = await page.evaluate(() => {
    const overlapIn = (root) => {
      const view = root.querySelector(".m3-time-picker__view:not([hidden])");
      const items = [
        ...view.querySelectorAll(
          ".m3-time-picker__selector > *",
        ),
      ]
        .filter((element) => element.getBoundingClientRect().width > 0)
        .map((element) => element.getBoundingClientRect());
      let overlaps = 0;
      for (let i = 0; i < items.length; i += 1) {
        for (let j = i + 1; j < items.length; j += 1) {
          const dx =
            Math.min(items[i].right, items[j].right) -
            Math.max(items[i].left, items[j].left);
          const dy =
            Math.min(items[i].bottom, items[j].bottom) -
            Math.max(items[i].top, items[j].top);
          if (dx > 1 && dy > 1) overlaps += 1;
        }
      }
      const first = items[0];
      const box = view.getBoundingClientRect();
      return {
        overlaps,
        startVisible: first ? first.left >= box.left - 1 : true,
        scrollable: view.scrollWidth > view.clientWidth + 1,
      };
    };
    const dial = overlapIn(document.querySelector("#tp1"));
    const buttons = [
      ...document.querySelectorAll("#tp1 .m3-time-picker__time"),
    ].filter((button) => button.offsetParent !== null);
    const clipped = buttons.some(
      (button) => button.scrollWidth > button.clientWidth + 1,
    );
    const scroll = document.querySelector("#tp-scroll");
    const selected = scroll?.querySelector(
      '[role="option"][aria-selected="true"]',
    );
    const list = selected?.closest('[role="listbox"]');
    const selectedRect = selected?.getBoundingClientRect();
    const listRect = list?.getBoundingClientRect();
    return {
      dial,
      clipped,
      scrollSelectedHeight: selectedRect?.height ?? 0,
      scrollFont: selected ? parseFloat(getComputedStyle(selected).fontSize) : 0,
      scrollClipped: selected ? selected.scrollHeight > selected.clientHeight + 1 : false,
      scrollVisible:
        Boolean(selectedRect && listRect) &&
        selectedRect.top >= listRect.top - 1 &&
        selectedRect.bottom <= listRect.bottom + 1,
    };
  });
  expect(geometry.dial.overlaps).toBe(0);
  expect(geometry.dial.startVisible).toBe(true);
  expect(geometry.dial.scrollable).toBe(true);
  expect(geometry.clipped).toBe(false);
  expect(geometry.scrollSelectedHeight).toBeGreaterThan(geometry.scrollFont);
  expect(geometry.scrollClipped).toBe(false);
  expect(geometry.scrollVisible).toBe(true);

  // Vista de entrada a 200 %: sin solapes y con scroll interno accesible.
  await page.locator("#tp1 [data-m3-time-picker-toggle]").click();
  const inputView = await page.evaluate(() => {
    const view = document.querySelector(
      "#tp1 .m3-time-picker__view--input",
    );
    const box = view.getBoundingClientRect();
    const items = [
      ...view.querySelectorAll(".m3-time-picker__selector > *"),
    ]
      .map((element) => element.getBoundingClientRect())
      .filter((rect) => rect.width > 0);
    let overlaps = 0;
    for (let i = 0; i < items.length; i += 1) {
      for (let j = i + 1; j < items.length; j += 1) {
        const dx =
          Math.min(items[i].right, items[j].right) -
          Math.max(items[i].left, items[j].left);
        const dy =
          Math.min(items[i].bottom, items[j].bottom) -
          Math.max(items[i].top, items[j].top);
        if (dx > 1 && dy > 1) overlaps += 1;
      }
    }
    return {
      overlaps,
      startVisible: items[0].left >= box.left - 1,
      scrollable: view.scrollWidth > view.clientWidth + 1,
      overflowX: getComputedStyle(view).overflowX,
    };
  });
  expect(inputView.overlaps).toBe(0);
  expect(inputView.startVisible).toBe(true);
  expect(inputView.scrollable).toBe(true);
  expect(inputView.overflowX).toBe("auto");
  await page.emulateMedia({ reducedMotion: "no-preference" });

  const opener = page.locator("[data-open-modal]");
  await expect(opener).toHaveAttribute("aria-haspopup", "dialog");
  await expect(opener).toHaveAttribute("aria-controls", "tp7-dialog");
  await opener.click();
  await page.locator('#tp7 [data-m3-time-picker-field="hour"]').click();
  await page.locator("#tp7 [data-m3-time-picker-number]").nth(3).click();
  await page
    .locator("#tp7-dialog button")
    .filter({ hasText: "Cancelar" })
    .click();
  await expect(opener).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#tp7")).toHaveAttribute("data-value", "19:30");
  await expect(page.locator('[data-status="tp7"]')).toHaveText("19:30 · PM");

  await opener.click();
  await expect(opener).toHaveAttribute("aria-expanded", "true");
  await page.locator('#tp7 [data-m3-time-picker-field="hour"]').click();
  await page.locator("#tp7 [data-m3-time-picker-number]").nth(3).click();
  await page
    .locator("#tp7-dialog button")
    .filter({ hasText: "OK" })
    .click();
  await expect(page.locator("#tp7")).toHaveAttribute("data-value", "15:30");
  await expect(page.locator('[data-status="tp7"]')).toHaveText("15:30 · PM");

  const labels = await page.evaluate(() => ({
    hour: document
      .querySelector("#tp5 [data-m3-time-picker-field='hour']")
      .getAttribute("aria-label"),
    dial: document
      .querySelector("#tp5 [data-m3-time-picker-dial]")
      .getAttribute("aria-label"),
  }));
  expect(labels.hour).toContain("ساعة");
  expect(labels.dial).toContain("قرص");
});

test("formularios: Search cabe a 320 y field tonal enfoca en primario", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/preview/search.html", { waitUntil: "networkidle" });
  const clipped = await page.evaluate(() => {
    const measure = (style, text) => {
      const span = document.createElement("span");
      span.textContent = text;
      span.style.cssText = `position:absolute;visibility:hidden;white-space:pre;font-family:${style.fontFamily};font-size:${style.fontSize};font-weight:${style.fontWeight};font-style:${style.fontStyle};letter-spacing:${style.letterSpacing};`;
      document.body.append(span);
      const width = span.getBoundingClientRect().width;
      span.remove();
      return width;
    };
    return [...document.querySelectorAll("input.m3-search__input")].flatMap(
      (input) => {
        if (input.offsetParent === null) return [];
        const style = getComputedStyle(input);
        const text = input.value || input.placeholder || "";
        const textWidth = measure(style, text);
        const contentWidth =
          input.clientWidth -
          parseFloat(style.paddingInlineStart) -
          parseFloat(style.paddingInlineEnd);
        return textWidth > contentWidth + 1
          ? [{ id: input.id, text, textWidth, contentWidth }]
          : [];
      },
    );
  });
  expect(clipped).toEqual([]);

  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto("/preview/field.html", { waitUntil: "networkidle" });
  await page.locator("#exp-tonal-outlined").focus();
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const input = document.querySelector("#exp-tonal-outlined");
          const probe = document.createElement("span");
          probe.style.color = "var(--md-sys-color-primary)";
          document.body.append(probe);
          const primary = getComputedStyle(probe).color;
          probe.remove();
          return getComputedStyle(input).borderTopColor === primary;
        }),
      { timeout: 2000 },
    )
    .toBe(true);
});

test("toolbar, nav bar, tooltip y progress: geometría y movimiento", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/preview/toolbar.html", { waitUntil: "networkidle" });
  const toolbar = await page.evaluate(() => {
    const vertical = document.querySelector(".m3-toolbar--vertical");
    const horizontal = [...document.querySelectorAll(".m3-toolbar__center")]
      .map((center) => {
        const action = [...center.querySelectorAll(".m3-toolbar__action")].at(-1);
        return {
          actionRight: action?.getBoundingClientRect().right ?? 0,
          centerRight: center.getBoundingClientRect().right,
        };
      })
      .filter((value) => value.actionRight > 0);
    return {
      verticalHeight: Math.round(vertical.getBoundingClientRect().height),
      verticalWidth: Math.round(vertical.getBoundingClientRect().width),
      verticalRadius: parseFloat(getComputedStyle(vertical).borderTopLeftRadius),
      horizontal,
    };
  });
  expect(toolbar.verticalWidth).toBe(64);
  expect(toolbar.verticalHeight).toBe(168);
  expect(toolbar.verticalRadius).toBeGreaterThan(20);
  expect(toolbar.horizontal.length).toBeGreaterThan(0);
  for (const center of toolbar.horizontal) {
    expect(center.actionRight).toBeLessThanOrEqual(center.centerRight + 1);
  }

  await page.goto("/preview/navigation-bar.html", { waitUntil: "networkidle" });
  const ring = await page.evaluate(() => {
    const destination = document.querySelector(".m3-navigation-bar__destination");
    destination.focus();
    return getComputedStyle(
      destination.querySelector(".m3-navigation-bar__icon"),
    ).outlineOffset;
  });
  expect(ring).toBe("-3px");

  await page.goto("/preview/tooltip.html", { waitUntil: "networkidle" });
  expect(
    await page
      .locator(".m3-tooltip")
      .first()
      .evaluate((element) => getComputedStyle(element).minInlineSize),
  ).toBe("40px");
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  const center = await page.evaluate(() => {
    const rect = document
      .querySelector(".edge-slot--top")
      .getBoundingClientRect();
    return { center: rect.left + rect.width / 2, viewport: innerWidth / 2 };
  });
  expect(Math.abs(center.center - center.viewport)).toBeLessThanOrEqual(2);

  await page.goto("/preview/progress.html", { waitUntil: "networkidle" });
  expect(
    await page
      .locator(".m3-progress--wavy .m3-progress__track")
      .first()
      .evaluate((element) => getComputedStyle(element).animationName),
  ).toContain("m3-progress-wave");
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(
    await page
      .locator(".m3-progress--wavy .m3-progress__track")
      .first()
      .evaluate((element) => getComputedStyle(element).animationName),
  ).toBe("none");
});

test("hojas: maquetas estáticas inertes, standard anclada y viva interactiva", async ({
  page,
}) => {
  await page.setViewportSize({ width: 600, height: 900 });
  await page.goto("/preview/side-sheet.html", { waitUntil: "networkidle" });
  const staticSheet = page.locator("#sheet-share");
  await expect(staticSheet).toHaveAttribute("inert", "");
  await expect(staticSheet).toHaveAttribute("aria-hidden", "true");
  expect(
    await staticSheet.evaluate((element) => element.contains(document.activeElement)),
  ).toBe(false);
  const anchor = await page.evaluate(() => {
    const shell = document.querySelector(".shell").getBoundingClientRect();
    const sheet = document
      .querySelector(".shell > .m3-side-sheet")
      .getBoundingClientRect();
    return { shellRight: shell.right, sheetRight: sheet.right };
  });
  expect(Math.abs(anchor.shellRight - anchor.sheetRight)).toBeLessThanOrEqual(2);
  await page.goto("/preview/navigation-drawer.html", {
    waitUntil: "networkidle",
  });
  expect(
    await page.evaluate(() => {
      const open = document.querySelector(
        ".m3-navigation-drawer-container--open .m3-navigation-drawer[role='dialog']",
      );
      return Boolean(open?.contains(document.activeElement));
    }),
  ).toBe(true);

  await page.goto("/preview/bottom-sheet.html", { waitUntil: "networkidle" });
  const staticBottom = page.locator(
    ".m3-bottom-sheet-container--open:not([data-bottom-sheet])",
  );
  expect(await staticBottom.count()).toBeGreaterThan(0);
  for (const element of await staticBottom.all()) {
    await expect(element).toHaveAttribute("inert", "");
    await expect(element).toHaveAttribute("aria-hidden", "true");
  }
});

test("mobile: shells con drawer o rail contienen sus hijos apilados sin solapes", async ({
  page,
}) => {
  test.setTimeout(60_000);
  for (const width of [320, 360, 390, 430, 480, 481, 600, 640]) {
    await page.setViewportSize({ width, height: 844 });
    for (const file of [
      "/preview/navigation-drawer.html",
      "/preview/navigation-rail.html",
    ]) {
      await page.goto(file, { waitUntil: "networkidle" });
      const failures = await page.evaluate(() => {
        const shells = [
          ...document.querySelectorAll(
            ".shell:has(> .m3-navigation-drawer), .shell:has(> .m3-navigation-rail)",
          ),
        ];
        const visible = (element) => {
          const style = getComputedStyle(element);
          const rect = element.getBoundingClientRect();
          return (
            style.display !== "none" &&
            style.visibility !== "hidden" &&
            rect.width > 0 &&
            rect.height > 0
          );
        };
        const result = [];
        for (const shell of shells) {
          if (!visible(shell)) continue;
          const shellRect = shell.getBoundingClientRect();
          const children = [...shell.children].filter(visible);
          const rects = children.map((child) => ({
            tag: child.tagName.toLowerCase(),
            class: String(child.className || ""),
            rect: child.getBoundingClientRect(),
          }));
          for (const item of rects) {
            const { rect } = item;
            if (
              rect.top < shellRect.top - 2 ||
              rect.bottom > shellRect.bottom + 2 ||
              rect.left < shellRect.left - 2 ||
              rect.right > shellRect.right + 2
            ) {
              result.push({
                shell: String(shell.className),
                error: "hijo fuera de la cáscara",
                child: `${item.tag}.${item.class}`,
                shellRect: shellRect.toJSON(),
                childRect: rect.toJSON(),
              });
            }
          }
          for (const next of [
            shell.nextElementSibling,
            shell.parentElement?.nextElementSibling,
          ]) {
            if (!next || !visible(next)) continue;
            const nextRect = next.getBoundingClientRect();
            const overlapX =
              Math.min(shellRect.right, nextRect.right) -
              Math.max(shellRect.left, nextRect.left);
            if (overlapX > 1 && nextRect.top < shellRect.bottom - 2) {
              result.push({
                shell: String(shell.className),
                error: "contenido siguiente solapado",
                next: `${next.tagName.toLowerCase()}.${String(next.className || "")}`,
                shellRect: shellRect.toJSON(),
                nextRect: nextRect.toJSON(),
              });
            }
          }
          for (let i = 0; i < rects.length; i += 1) {
            for (let j = i + 1; j < rects.length; j += 1) {
              const a = rects[i].rect;
              const b = rects[j].rect;
              const dx = Math.min(a.right, b.right) - Math.max(a.left, b.left);
              const dy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
              if (dx > 1 && dy > 1) {
                result.push({
                  shell: String(shell.className),
                  error: "hijos solapados",
                  a: `${rects[i].tag}.${rects[i].class}`,
                  b: `${rects[j].tag}.${rects[j].class}`,
                });
              }
            }
          }
        }
        return result;
      });
      expect(failures, `${file} a ${width}px`).toEqual([]);
    }
  }
});
