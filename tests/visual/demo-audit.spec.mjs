import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import {
  columnRange,
  countDifferentPixels,
  decodePng,
  matchesColor,
  parseRgb,
} from "./png.mjs";

function progressCssWithout(marker) {
  let css = readFileSync(
    new URL("../../src/components/progress.css", import.meta.url),
    "utf8",
  );
  while (true) {
    const start = css.indexOf(marker);
    if (start < 0) break;
    let depth = 0;
    let end = -1;
    for (let index = css.indexOf("{", start); index < css.length; index++) {
      if (css[index] === "{") depth += 1;
      else if (css[index] === "}") {
        depth -= 1;
        if (depth === 0) {
          end = index + 1;
          break;
        }
      }
    }
    if (end < 0) throw new Error(`bloque sin cerrar para ${marker}`);
    css = css.slice(0, start) + css.slice(end);
  }
  return css;
}

function ringCoverage(image, radius, activeRgb, trackRgb) {
  const total = 720;
  const cx = image.width / 2;
  const cy = image.height / 2;
  let active = 0;
  let track = 0;
  let other = 0;
  for (let index = 0; index < total; index++) {
    const angle = (index / total) * 2 * Math.PI - Math.PI / 2;
    const x = Math.min(
      image.width - 1,
      Math.max(0, Math.round(cx + radius * Math.cos(angle))),
    );
    const y = Math.min(
      image.height - 1,
      Math.max(0, Math.round(cy + radius * Math.sin(angle))),
    );
    const pixel = image.at(x, y);
    if (matchesColor(pixel, activeRgb)) active += 1;
    else if (matchesColor(pixel, trackRgb)) track += 1;
    else other += 1;
  }
  return {
    activeDeg: active / 2,
    trackDeg: track / 2,
    otherDeg: other / 2,
  };
}

function wavyRingCoverage(image, activeRgb, trackRgb) {
  const total = 720;
  const cx = image.width / 2;
  const cy = image.height / 2;
  let active = 0;
  let track = 0;
  for (let index = 0; index < total; index++) {
    const angle = (index / total) * 2 * Math.PI - Math.PI / 2;
    let hasActive = false;
    for (let radius = 16.5; radius <= 24.5; radius += 0.5) {
      const x = Math.round(cx + radius * Math.cos(angle));
      const y = Math.round(cy + radius * Math.sin(angle));
      if (x < 0 || y < 0 || x >= image.width || y >= image.height) continue;
      if (matchesColor(image.at(x, y), activeRgb)) {
        hasActive = true;
        break;
      }
    }
    if (hasActive) active += 1;
    let hasTrack = false;
    for (let radius = 20.5; radius <= 23.5; radius += 0.5) {
      const x = Math.round(cx + radius * Math.cos(angle));
      const y = Math.round(cy + radius * Math.sin(angle));
      if (x < 0 || y < 0 || x >= image.width || y >= image.height) continue;
      if (matchesColor(image.at(x, y), trackRgb)) {
        hasTrack = true;
        break;
      }
    }
    if (hasTrack) track += 1;
  }
  return { activeDeg: active / 2, trackDeg: track / 2 };
}

function ringArcOccupancy(image, activeRgb, trackRgb, tolerance = 14) {
  const cx = image.width / 2;
  const cy = image.height / 2;
  const active = new Set();
  const track = new Set();
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const radius = Math.hypot(dx, dy);
      if (radius < image.width * 0.16 || radius > image.width * 0.56) {
        continue;
      }
      const pixel = image.at(x, y);
      const angle = Math.floor(
        ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360,
      );
      if (matchesColor(pixel, activeRgb, tolerance)) active.add(angle);
      else if (matchesColor(pixel, trackRgb, tolerance)) track.add(angle);
    }
  }
  let overlap = 0;
  for (const angle of active) if (track.has(angle)) overlap += 1;
  return {
    active: active.size,
    track: track.size,
    overlap,
    gap: 360 - new Set([...active, ...track]).size,
  };
}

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
  browserName,
}) => {
  test.setTimeout(60_000);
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
  await expect(page.locator("#pv-embedded")).toHaveAttribute("aria-busy", "true");
  await expect(page.locator("#pv-embedded progress")).toHaveAttribute(
    "aria-hidden",
    "true",
  );
  await expect(
    page.getByRole("button", { name: "Guardando…", exact: true }),
  ).toHaveCount(1);
  expect(
    await page
      .locator(".m3-progress--wavy .m3-progress__track")
      .first()
      .evaluate((element) => getComputedStyle(element).animationName),
  ).toContain("m3-progress-wave");
  const progress = await page.evaluate(() => {
    const rect = (element) => {
      const box = element.getBoundingClientRect();
      return { width: box.width, height: box.height };
    };
    const style = (element, pseudo) => getComputedStyle(element, pseudo);
    const firstLinear = document.querySelector(".m3-progress--linear");
    const wavy = document.querySelector(".m3-progress--linear.m3-progress--wavy");
    const wavyTrack = wavy.querySelector(".m3-progress__track");
    const wavyBar = wavy.querySelector(".m3-progress__bar");
    const wavyStop = wavy.querySelector(".m3-progress__stop");
    const wavyInd = document
      .querySelector("#pv-wavy-ind")
      .closest(".m3-progress");
    const wavyThick = document
      .querySelector("#pv-wavy-thick-60")
      .closest(".m3-progress");
    const flatInd = document
      .querySelector("#pv-linear-ind")
      .closest(".m3-progress");
    const flatIndTrack = flatInd.querySelector(".m3-progress__track");
    const circularWavy = document.querySelector(
      ".m3-progress--circular.m3-progress--wavy",
    );
    const embedded = document.querySelector("#pv-embedded .m3-progress--circular");
    const embeddedButton = embedded.closest("button");
    const embeddedTrack = embedded.querySelector(".m3-progress__ring-track");
    const embeddedActive = embedded.querySelector(".m3-progress__ring-active");
    return {
      attrSupport: CSS.supports(
        "width",
        "calc(attr(value type(<number>)) * 1%)",
      ),
      inset: style(firstLinear).paddingInlineStart,
      wavyTrackHeight: rect(wavyTrack).height,
      wavyBarHeight: rect(wavyBar).height,
      wavyTrackMask: style(wavyTrack).maskImage,
      wavyBarMask: style(wavyBar).maskImage,
      wavyBarBackground: style(wavyBar).backgroundImage,
      wavyP: style(wavyBar).getPropertyValue("--m3-progress-linear-p"),
      wavyStopDisplay: style(wavyStop).display,
      wavyStop: rect(wavyStop),
      wavyIndStopDisplay: style(
        wavyInd.querySelector(".m3-progress__stop"),
      ).display,
      wavyThickHeight: rect(
        wavyThick.querySelector(".m3-progress__track"),
      ).height,
      wavyThickStop: rect(wavyThick.querySelector(".m3-progress__stop")),
      wavyCircularTrackTag: circularWavy
        .querySelector(".m3-progress__ring-track")
        .tagName.toLowerCase(),
      wavyCircularTrackRadius: circularWavy
        .querySelector(".m3-progress__ring-track")
        .getAttribute("r"),
      wavyCircularActiveTag: circularWavy
        .querySelector(".m3-progress__ring-active")
        .tagName.toLowerCase(),
      wavyRingFactor: parseFloat(
        style(circularWavy).getPropertyValue("--m3-progress-ring-factor"),
      ),
      flatIndBeforeMask: style(flatIndTrack, "::before").maskImage,
      flatIndTrackAnimation: style(flatIndTrack).animationName,
      flatIndActiveAnimation: style(flatIndTrack, "::after").animationName,
      embeddedButtonColor: style(embeddedButton).color,
      embeddedTrackStroke: style(embeddedTrack).stroke,
      embeddedActiveStroke: style(embeddedActive).stroke,
    };
  });
  expect(progress.attrSupport).toBe(true);
  const geometryStyle = await page.addStyleTag({
    content: `
      #pv-linear-25,
      #pv-linear-25::-webkit-progress-value,
      #pv-wavy-thick-60,
      #pv-wavy-thick-60::-webkit-progress-value { transition: none !important; }
      #pv-linear-25::-moz-progress-bar,
      #pv-wavy-thick-60::-moz-progress-bar { transition: none !important; }
    `,
  });
  const flatGeometry = await page.evaluate(async () => {
    const bar = document.querySelector("#pv-linear-25");
    bar.closest(".m3-progress").style.setProperty("--m3-progress-thickness", "8px");
    bar
      .closest(".m3-progress__track")
      .querySelector(".m3-progress__stop").style.visibility = "hidden";
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
    const style = getComputedStyle(bar);
    return {
      active: style.color,
      track: style.backgroundImage
        .match(/rgba?\([^)]+\)/g)
        .find((color) => !/^rgba?\(0,\s*0,\s*0,\s*0\)$/.test(color)),
      height: bar.getBoundingClientRect().height,
    };
  });
  expect(flatGeometry.height).toBe(8);
  const flatActiveRgb = parseRgb(flatGeometry.active);
  const flatTrackRgb = parseRgb(flatGeometry.track);
  const flatAt = async (value, dir = "ltr") => {
    await page.evaluate(
      async ({ value, dir }) => {
        document.documentElement.dir = dir;
        const bar = document.querySelector("#pv-linear-25");
        bar.setAttribute("value", value);
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );
      },
      { value, dir },
    );
    return decodePng(await page.locator("#pv-linear-25").screenshot());
  };
  const measureFlat = (image) => {
    const active = columnRange(image, flatActiveRgb);
    const track = columnRange(image, flatTrackRgb);
    const columnHeight = (rgb, x) => {
      let count = 0;
      for (let y = 0; y < image.height; y++) {
        if (matchesColor(image.at(x, y), rgb, 30)) count += 1;
      }
      return count;
    };
    let trackPixels = 0;
    for (let y = 0; y < image.height; y++) {
      for (let x = 0; x < image.width; x++) {
        if (matchesColor(image.at(x, y), flatTrackRgb, 30)) trackPixels += 1;
      }
    }
    return {
      width: image.width,
      active,
      track,
      trackPixels,
      trackHeight: (x) => columnHeight(flatTrackRgb, x),
    };
  };
  const flat25 = measureFlat(await flatAt("25"));
  expect(flat25.active.min).toBeLessThanOrEqual(1);
  expect(flat25.active.max).toBeGreaterThan(flat25.width * 0.18);
  expect(flat25.active.max).toBeLessThan(flat25.width * 0.32);
  const flat25Gap = flat25.track.min - flat25.active.max - 1;
  expect(flat25Gap).toBeGreaterThanOrEqual(2);
  expect(flat25Gap).toBeLessThanOrEqual(6);
  const flat25Middle = flat25.trackHeight(
    Math.min(flat25.width - 1, flat25.track.min + 12),
  );
  expect(flat25Middle).toBeGreaterThanOrEqual(7);
  expect(flat25.trackHeight(flat25.track.min + 1)).toBeLessThanOrEqual(
    flat25Middle - 1,
  );
  expect(flat25.trackHeight(flat25.track.max - 1)).toBeLessThanOrEqual(
    flat25Middle - 1,
  );
  const flatZero = measureFlat(await flatAt("0"));
  expect(flatZero.track.min).toBeLessThanOrEqual(1);
  expect(flatZero.track.max).toBeGreaterThanOrEqual(flatZero.width - 2);
  const flatZeroMiddle = flatZero.trackHeight(
    Math.min(flatZero.width - 1, flatZero.track.min + 12),
  );
  expect(flatZeroMiddle).toBeGreaterThanOrEqual(7);
  const flatNearFull = measureFlat(await flatAt("97"));
  expect(flatNearFull.active.max).toBeGreaterThan(flatNearFull.width * 0.9);
  const flatNearFullGap =
    flatNearFull.track.min - flatNearFull.active.max - 1;
  expect(flatNearFullGap).toBeGreaterThanOrEqual(2);
  expect(flatNearFullGap).toBeLessThanOrEqual(6);
  const flatFull = measureFlat(await flatAt("100"));
  expect(flatFull.trackPixels).toBe(0);
  const flatRtlGeometry = measureFlat(await flatAt("25", "rtl"));
  expect(flatRtlGeometry.active.max).toBeGreaterThanOrEqual(
    flatRtlGeometry.width - 2,
  );
  expect(flatRtlGeometry.active.min).toBeGreaterThan(
    flatRtlGeometry.width * 0.68,
  );
  expect(flatRtlGeometry.track.min).toBeLessThanOrEqual(1);
  expect(flatRtlGeometry.track.max).toBeLessThan(flatRtlGeometry.active.min);
  const flatRtlGeometryGap =
    flatRtlGeometry.active.min - flatRtlGeometry.track.max - 1;
  expect(flatRtlGeometryGap).toBeGreaterThanOrEqual(2);
  expect(flatRtlGeometryGap).toBeLessThanOrEqual(6);
  const flatRtlGeometryMiddle = flatRtlGeometry.trackHeight(
    Math.min(flatRtlGeometry.width - 1, flatRtlGeometry.track.min + 12),
  );
  expect(flatRtlGeometryMiddle).toBeGreaterThanOrEqual(7);
  expect(
    flatRtlGeometry.trackHeight(flatRtlGeometry.track.min + 1),
  ).toBeLessThanOrEqual(flatRtlGeometryMiddle - 1);
  expect(
    flatRtlGeometry.trackHeight(flatRtlGeometry.track.max - 1),
  ).toBeLessThanOrEqual(flatRtlGeometryMiddle - 1);
  const wavyFull = await page.evaluate(async () => {
    document.documentElement.dir = "ltr";
    const bar = document.querySelector("#pv-wavy-thick-60");
    bar.setAttribute("value", "100");
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
    const style = getComputedStyle(bar);
    return style.backgroundImage
      .match(/rgba?\([^)]+\)/g)
      .find((color) => !/^rgba?\(0,\s*0,\s*0,\s*0\)$/.test(color));
  });
  const wavyFullImage = decodePng(
    await page.locator("#pv-wavy-thick-60").screenshot(),
  );
  const wavyFullRgb = parseRgb(wavyFull);
  let wavyFullTrackPixels = 0;
  for (let y = 0; y < wavyFullImage.height; y++) {
    for (let x = 0; x < wavyFullImage.width; x++) {
      if (matchesColor(wavyFullImage.at(x, y), wavyFullRgb, 14)) {
        wavyFullTrackPixels += 1;
      }
    }
  }
  expect(wavyFullTrackPixels).toBe(0);
  await page.evaluate(async () => {
    document.documentElement.dir = "ltr";
    const bar = document.querySelector("#pv-linear-25");
    const root = bar.closest(".m3-progress");
    root.style.removeProperty("--m3-progress-thickness");
    root.style.setProperty("--m3-progress-height", "8px");
    bar.setAttribute("value", "25");
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  });
  const flatHeightImage = decodePng(
    await page.locator("#pv-linear-25").screenshot(),
  );
  expect(Math.abs(flatHeightImage.height - 8)).toBeLessThanOrEqual(1);
  const flatHeightMeasure = measureFlat(flatHeightImage);
  const flatHeightMiddle = flatHeightMeasure.trackHeight(
    Math.min(flatHeightImage.width - 1, flatHeightMeasure.track.min + 12),
  );
  expect(flatHeightMiddle).toBeGreaterThanOrEqual(7);
  let flatHeightActive = 0;
  const flatHeightActiveColumn = flatHeightMeasure.active.max - 4;
  for (let y = 0; y < flatHeightImage.height; y++) {
    if (
      matchesColor(
        flatHeightImage.at(flatHeightActiveColumn, y),
        flatActiveRgb,
        30,
      )
    ) {
      flatHeightActive += 1;
    }
  }
  expect(flatHeightActive).toBeGreaterThanOrEqual(7);
  const flatHeightGap =
    flatHeightMeasure.track.min - flatHeightMeasure.active.max - 1;
  expect(flatHeightGap).toBeGreaterThanOrEqual(2);
  expect(flatHeightGap).toBeLessThanOrEqual(6);
  await page.evaluate(async () => {
    const bar = document.querySelector("#pv-linear-25");
    const root = bar.closest(".m3-progress");
    root.style.removeProperty("--m3-progress-height");
    root.style.setProperty("--m3-progress-gradient-direction", "to left");
    bar.setAttribute("value", "25");
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  });
  expect(
    await page.evaluate(
      () => getComputedStyle(document.querySelector("#pv-linear-25")).backgroundImage,
    ),
  ).toContain("to right");
  const forcedDirectionImage = decodePng(
    await page.locator("#pv-linear-25").screenshot(),
  );
  const forcedDirectionMeasure = measureFlat(forcedDirectionImage);
  expect(forcedDirectionMeasure.active.min).toBeLessThanOrEqual(1);
  expect(forcedDirectionMeasure.track.max).toBeGreaterThanOrEqual(
    forcedDirectionMeasure.width - 2,
  );
  const forcedDirectionGap =
    forcedDirectionMeasure.track.min - forcedDirectionMeasure.active.max - 1;
  expect(forcedDirectionGap).toBeGreaterThanOrEqual(2);
  expect(forcedDirectionGap).toBeLessThanOrEqual(6);
  await page.evaluate(async () => {
    document.documentElement.dir = "ltr";
    const bar = document.querySelector("#pv-linear-25");
    bar.setAttribute("value", "25");
    const root = bar.closest(".m3-progress");
    root.style.removeProperty("--m3-progress-thickness");
    root.style.removeProperty("--m3-progress-height");
    root.style.removeProperty("--m3-progress-gradient-direction");
    const stop = bar
      .closest(".m3-progress__track")
      .querySelector(".m3-progress__stop");
    stop.style.visibility = "";
    document.querySelector("#pv-wavy-thick-60").setAttribute("value", "60");
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  });
  await geometryStyle.evaluate((element) => element.remove());
  expect(progress.inset).toBe("4px");
  expect(progress.wavyTrackHeight).toBe(10);
  expect(progress.wavyBarHeight).toBe(10);
  expect(progress.wavyTrackMask).toBe("none");
  expect(progress.wavyBarMask).toBe("none");
  expect(progress.wavyBarBackground).toContain("linear-gradient");
  expect(progress.wavyP).toMatch(/60|0\.6/);
  expect(progress.wavyStopDisplay).not.toBe("none");
  expect(progress.wavyStop).toEqual({ width: 4, height: 4 });
  expect(progress.wavyIndStopDisplay).toBe("none");
  expect(progress.wavyThickHeight).toBe(14);
  expect(progress.wavyThickStop).toEqual({ width: 4, height: 4 });
  expect(progress.wavyCircularTrackTag).toBe("circle");
  expect(progress.wavyCircularTrackRadius).toBe("22");
  expect(progress.wavyCircularActiveTag).toBe("path");
  expect(progress.wavyRingFactor).toBeCloseTo((22 * 2) / 48, 5);
  const ringGap = await page.evaluate(() => {
    const root = document.querySelector(
      ".m3-progress--circular.m3-progress--wavy",
    );
    const track = root.querySelector(".m3-progress__ring-track");
    const svg = track.ownerSVGElement;
    const style = getComputedStyle(root);
    const box = svg.getBoundingClientRect();
    const viewBox = svg.viewBox.baseVal;
    const scale = box.width / viewBox.width;
    const radius = Number(track.getAttribute("r")) * scale;
    const size = parseFloat(style.getPropertyValue("--m3-progress-size"));
    const thickness = parseFloat(
      getComputedStyle(track).getPropertyValue("--m3-progress-thickness"),
    );
    const factor = parseFloat(
      style.getPropertyValue("--m3-progress-ring-factor"),
    );
    const ringThickness = (thickness * size) / 48;
    const gapUnits = ((4 + ringThickness) / (3.1416 * factor * size)) * 100;
    const circumference = 2 * Math.PI * radius;
    return {
      circumference,
      visibleGap: (gapUnits / 100) * circumference - ringThickness * scale,
    };
  });
  expect(ringGap.circumference).toBeCloseTo(2 * Math.PI * 22, 1);
  expect(ringGap.visibleGap).toBeCloseTo(4, 1);
  const flatRoot = page.locator(".m3-progress--circular").first();
  const flatColors = await flatRoot.evaluate((root) => ({
    active: getComputedStyle(root.querySelector(".m3-progress__ring-active")).stroke,
    track: getComputedStyle(root.querySelector(".m3-progress__ring-track")).stroke,
  }));
  const flatImage = decodePng(await flatRoot.screenshot());
  const flatMeasured = ringCoverage(
    flatImage,
    18,
    parseRgb(flatColors.active),
    parseRgb(flatColors.track),
  );
  expect(flatMeasured.activeDeg).toBeGreaterThan(85);
  expect(flatMeasured.activeDeg).toBeLessThan(115);
  expect(flatMeasured.trackDeg).toBeGreaterThan(200);
  expect(flatMeasured.trackDeg).toBeLessThan(260);
  const flatGapPx =
    ((flatMeasured.otherDeg / 360) * 2 * Math.PI * 18) / 2;
  expect(flatGapPx).toBeGreaterThan(3);
  expect(flatGapPx).toBeLessThan(6.5);
  const wavyRoot = page.locator(
    ".m3-progress--circular.m3-progress--wavy",
  ).first();
  const wavyColors = await wavyRoot.evaluate((root) => ({
    active: getComputedStyle(root.querySelector(".m3-progress__ring-active")).stroke,
    track: getComputedStyle(root.querySelector(".m3-progress__ring-track")).stroke,
  }));
  const wavyRingImage = decodePng(await wavyRoot.screenshot());
  const wavyRing = wavyRingCoverage(
    wavyRingImage,
    parseRgb(wavyColors.active),
    parseRgb(wavyColors.track),
  );
  expect(wavyRing.activeDeg).toBeGreaterThan(115);
  expect(wavyRing.activeDeg).toBeLessThan(160);
  expect(wavyRing.trackDeg).toBeGreaterThan(180);
  expect(wavyRing.trackDeg).toBeLessThan(240);
  const wavyIndeterminateRoot = page
    .locator(".m3-progress--circular.m3-progress--wavy")
    .nth(1);
  const indeterminateRingColors = await wavyIndeterminateRoot.evaluate((root) => {
    const active = root.querySelector(".m3-progress__ring-active");
    const track = root.querySelector(".m3-progress__ring-track");
    [...active.getAnimations(), ...track.getAnimations()].forEach((animation) => {
      animation.pause();
      animation.currentTime = 1000;
    });
    return {
      active: getComputedStyle(active).stroke,
      track: getComputedStyle(track).stroke,
    };
  });
  const indeterminateRingImage = decodePng(
    await wavyIndeterminateRoot.screenshot(),
  );
  const indeterminateOccupancy = ringArcOccupancy(
    indeterminateRingImage,
    parseRgb(indeterminateRingColors.active),
    parseRgb(indeterminateRingColors.track),
  );
  expect(indeterminateOccupancy.active).toBeGreaterThan(150);
  expect(indeterminateOccupancy.track).toBeGreaterThan(60);
  expect(indeterminateOccupancy.track).toBeLessThan(180);
  expect(indeterminateOccupancy.overlap).toBeLessThanOrEqual(2);
  expect(indeterminateOccupancy.gap).toBeGreaterThanOrEqual(20);
  const setIndeterminateTime = (currentTime) =>
    wavyIndeterminateRoot.evaluate(
      (root, time) => {
        root
          .querySelectorAll(
            ".m3-progress__ring-active, .m3-progress__ring-track",
          )
          .forEach((element) =>
            element.getAnimations().forEach((animation) => {
              animation.pause();
              animation.currentTime = time;
            }),
          );
      },
      currentTime,
    );
  await setIndeterminateTime(0);
  const seamStart = decodePng(await wavyIndeterminateRoot.screenshot());
  await setIndeterminateTime(2000);
  const seamEnd = decodePng(await wavyIndeterminateRoot.screenshot());
  expect(countDifferentPixels(seamStart, seamEnd)).toBe(0);
  await wavyIndeterminateRoot.evaluate((root) => {
    root
      .querySelectorAll(
        ".m3-progress__ring-active, .m3-progress__ring-track",
      )
      .forEach((element) =>
        element
          .getAnimations()
          .forEach((animation) => animation.play()),
      );
  });
  const phase = await page.evaluate(() => {
    const read = (selector, name) => {
      const track = document.querySelector(selector).closest(".m3-progress__track");
      const animation = track
        .getAnimations()
        .find((item) => item.animationName === name);
      animation.pause();
      animation.currentTime = 500;
      const value = parseFloat(
        getComputedStyle(track).getPropertyValue("--m3-progress-wave-phase"),
      );
      animation.play();
      return value;
    };
    return {
      determinate: read(".m3-progress--wavy .m3-progress__track", "m3-progress-wave"),
      indeterminate: read("#pv-wavy-ind", "m3-progress-wave-indeterminate"),
    };
  });
  expect(phase.determinate).toBeCloseTo(-20, 0);
  expect(phase.indeterminate).toBeCloseTo(-10, 0);
  const phaseAt = async (time) => {
    await page.evaluate((currentTime) => {
      const track = document.querySelector(
        ".m3-progress--wavy .m3-progress__track",
      );
      const animation = track
        .getAnimations()
        .find((item) => item.animationName === "m3-progress-wave");
      animation.pause();
      animation.currentTime = currentTime;
    }, time);
    return decodePng(
      await page
        .locator(".m3-progress--wavy .m3-progress__bar")
        .first()
        .screenshot(),
    );
  };
  const phaseStart = await phaseAt(0);
  const phaseHalf = await phaseAt(500);
  await page.evaluate(() => {
    const track = document.querySelector(".m3-progress--wavy .m3-progress__track");
    track
      .getAnimations()
      .find((item) => item.animationName === "m3-progress-wave")
      .play();
  });
  expect(countDifferentPixels(phaseStart, phaseHalf)).toBeGreaterThan(80);
  const rtl = await page.evaluate(() => {
    document.documentElement.dir = "rtl";
    const wavyBar = document.querySelector(
      ".m3-progress--linear.m3-progress--wavy .m3-progress__bar",
    );
    const indTrack = document.querySelector("#pv-linear-ind").closest(".m3-progress__track");
    const flatBar = document.querySelector("#pv-linear-25");
    const result = {
      wavyBar: getComputedStyle(wavyBar).backgroundImage,
      flatBar: getComputedStyle(flatBar).backgroundImage,
      indMask: getComputedStyle(indTrack, "::before").maskImage,
    };
    document.documentElement.dir = "ltr";
    return result;
  });
  expect(rtl.wavyBar).toContain("to left");
  expect(rtl.flatBar).toContain("to left");
  expect(rtl.indMask).toContain("to left");
  const rtlColors = await page.evaluate(() => {
    document.documentElement.dir = "rtl";
    const track = document
      .querySelector("#pv-wavy-60")
      .closest(".m3-progress__track");
    track.querySelector(".m3-progress__stop").style.visibility = "hidden";
    const bar = document.querySelector("#pv-wavy-60");
    const style = getComputedStyle(bar);
    return {
      active: style.color,
      track: style.backgroundImage.match(/rgba?\([^)]+\)/g).find((color) => !/^rgba?\(0,\s*0,\s*0,\s*0\)$/.test(color)),
    };
  });
  const rtlBar = decodePng(
    await page.locator("#pv-wavy-60").screenshot(),
  );
  const rtlActive = columnRange(rtlBar, parseRgb(rtlColors.active));
  const rtlTrack = columnRange(rtlBar, parseRgb(rtlColors.track));
  expect(rtlTrack.min).toBeLessThanOrEqual(2);
  expect(rtlTrack.max).toBeLessThan(rtlBar.width * 0.45);
  expect(rtlActive.min).toBeGreaterThan(rtlBar.width * 0.35);
  expect(rtlActive.max).toBeGreaterThanOrEqual(rtlBar.width - 2);
  const rtlGap = rtlActive.min - rtlTrack.max - 1;
  expect(rtlGap).toBeGreaterThanOrEqual(2);
  expect(rtlGap).toBeLessThanOrEqual(6);
  const flatRtl = await page.evaluate(() => {
    const track = document
      .querySelector("#pv-linear-ind")
      .closest(".m3-progress__track");
    const animation = track
      .getAnimations()
      .find((item) => item.animationName === "m3-progress-linear-indeterminate");
    animation.pause();
    animation.currentTime = 0;
    return {
      active: getComputedStyle(track, "::after").backgroundColor,
      track: getComputedStyle(track, "::before").backgroundColor,
    };
  });
  const flatTrackLocator = page.locator(".m3-progress__track:has(#pv-linear-ind)");
  const flatStartImage = decodePng(await flatTrackLocator.screenshot());
  const flatStartTrack = columnRange(flatStartImage, parseRgb(flatRtl.track));
  expect(flatStartTrack.min).toBeLessThanOrEqual(2);
  expect(flatStartTrack.max).toBeGreaterThanOrEqual(flatStartImage.width - 2);
  await page.evaluate(() => {
    const track = document
      .querySelector("#pv-linear-ind")
      .closest(".m3-progress__track");
    track
      .getAnimations()
      .find((item) => item.animationName === "m3-progress-linear-indeterminate")
      .currentTime = 1500;
  });
  const flatRtlImage = decodePng(await flatTrackLocator.screenshot());
  const flatRtlActive = columnRange(flatRtlImage, parseRgb(flatRtl.active));
  const flatRtlTrack = columnRange(flatRtlImage, parseRgb(flatRtl.track));
  expect(flatRtlActive.min).toBeLessThanOrEqual(2);
  expect(flatRtlActive.max).toBeLessThan(flatRtlTrack.min);
  expect(flatRtlTrack.max).toBeGreaterThanOrEqual(flatRtlImage.width - 3);
  const flatRtlGap = flatRtlTrack.min - flatRtlActive.max - 1;
  expect(flatRtlGap).toBeGreaterThanOrEqual(2);
  expect(flatRtlGap).toBeLessThanOrEqual(6);
  await page.evaluate(() => {
    const track = document
      .querySelector("#pv-linear-ind")
      .closest(".m3-progress__track");
    track
      .getAnimations()
      .find((item) => item.animationName === "m3-progress-linear-indeterminate")
      .play();
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const reducedCircular = await page.evaluate(() => {
    const root = document.querySelector(
      ".m3-progress--circular:has(> progress:indeterminate)",
    );
    return {
      track: getComputedStyle(
        root.querySelector(".m3-progress__ring-track"),
      ).animationName,
      active: getComputedStyle(
        root.querySelector(".m3-progress__ring-active"),
      ).animationName,
    };
  });
  expect(reducedCircular).toEqual({
    track: "none",
    active: "m3-progress-pulse",
  });
  await page.evaluate(async () => {
    document.documentElement.dir = "ltr";
    const wavyTrack = document
      .querySelector("#pv-wavy-60")
      .closest(".m3-progress__track");
    wavyTrack.querySelector(".m3-progress__stop").style.visibility = "";
    document.querySelector("#pv-wavy-60").setAttribute("value", "0");
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  });
  const zeroColors = await page.evaluate(() => {
    const style = getComputedStyle(document.querySelector("#pv-wavy-60"));
    return style.backgroundImage.match(/rgba?\([^)]+\)/g).find((color) => !/^rgba?\(0,\s*0,\s*0,\s*0\)$/.test(color));
  });
  const zeroBar = decodePng(await page.locator("#pv-wavy-60").screenshot());
  const zeroPixel = zeroBar.at(1, Math.floor(zeroBar.height / 2));
  const zeroTrack = parseRgb(zeroColors);
  expect(
    zeroTrack.every(
      (channel, index) => Math.abs(zeroPixel[index] - channel) <= 14,
    ),
  ).toBe(true);
  await page.evaluate(() => {
    document.querySelector("#pv-wavy-60").setAttribute("value", "60");
  });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  expect(progress.flatIndBeforeMask).toContain("linear-gradient");
  expect(progress.flatIndTrackAnimation).toContain(
    "m3-progress-linear-indeterminate",
  );
  expect(progress.flatIndActiveAnimation).toBe("none");
  expect(progress.embeddedTrackStroke).toBe("rgba(0, 0, 0, 0)");
  expect(progress.embeddedActiveStroke).toBe(progress.embeddedButtonColor);
  const normalStopBackground = await page.evaluate(
    () =>
      getComputedStyle(
        document
          .querySelector("#pv-linear-25")
          .closest(".m3-progress__track")
          .querySelector(".m3-progress__stop"),
      ).backgroundColor,
  );
  await page.emulateMedia({ forcedColors: "active" });
  const forcedEmbedded = await page.evaluate(() => {
    const embedded = document.querySelector(
      "#pv-embedded .m3-progress--circular",
    );
    const regular = document.querySelector(
      ".m3-progress--circular",
    );
    const bar = document.querySelector("#pv-linear-25");
    const wavy = document.querySelector("#pv-wavy-60");
    const indTrack = document
      .querySelector("#pv-linear-ind")
      .closest(".m3-progress__track");
    const stop = bar
      .closest(".m3-progress__track")
      .querySelector(".m3-progress__stop");
    return {
      embeddedTrack: getComputedStyle(
        embedded.querySelector(".m3-progress__ring-track"),
      ).stroke,
      embeddedActive: getComputedStyle(
        embedded.querySelector(".m3-progress__ring-active"),
      ).stroke,
      regularTrack: getComputedStyle(
        regular.querySelector(".m3-progress__ring-track"),
      ).stroke,
      regularActive: getComputedStyle(
        regular.querySelector(".m3-progress__ring-active"),
      ).stroke,
      stopBg: getComputedStyle(stop).backgroundColor,
      barBg: getComputedStyle(bar).backgroundColor,
      barImg: getComputedStyle(bar).backgroundImage,
      barBorder: getComputedStyle(bar).borderTopColor,
      wavyBg: getComputedStyle(wavy).backgroundColor,
      wavyImg: getComputedStyle(wavy).backgroundImage,
      indBefore: getComputedStyle(indTrack, "::before").backgroundColor,
      indAfter: getComputedStyle(indTrack, "::after").backgroundColor,
      mozActive: getComputedStyle(bar, "::-moz-progress-bar").backgroundColor,
    };
  });
  expect(forcedEmbedded.embeddedTrack).toMatch(
    /rgba?\(0, 0, 0, 0\)|transparent/,
  );
  expect(forcedEmbedded.regularTrack).not.toMatch(
    /rgba?\(0, 0, 0, 0\)|transparent/,
  );
  expect(forcedEmbedded.regularActive).not.toMatch(
    /rgba?\(0, 0, 0, 0\)|transparent/,
  );
  expect(forcedEmbedded.regularActive).not.toBe(forcedEmbedded.regularTrack);
  expect(forcedEmbedded.embeddedActive).not.toMatch(
    /rgba?\(0, 0, 0, 0\)|transparent/,
  );
  expect(forcedEmbedded.stopBg).not.toBe(normalStopBackground);
  expect(forcedEmbedded.stopBg).not.toMatch(
    /rgba?\(0, 0, 0, 0\)|transparent/,
  );
  expect(forcedEmbedded.barImg).toBe("none");
  expect(forcedEmbedded.wavyImg).toBe("none");
  expect(forcedEmbedded.barBg).not.toMatch(
    /rgba?\(0, 0, 0, 0\)|transparent/,
  );
  expect(forcedEmbedded.wavyBg).not.toMatch(
    /rgba?\(0, 0, 0, 0\)|transparent/,
  );
  expect(forcedEmbedded.barBorder).not.toBe(forcedEmbedded.barBg);
  expect(forcedEmbedded.indBefore).not.toMatch(
    /rgba?\(0, 0, 0, 0\)|transparent/,
  );
  expect(forcedEmbedded.indAfter).not.toMatch(
    /rgba?\(0, 0, 0, 0\)|transparent/,
  );
  expect(forcedEmbedded.indBefore).not.toBe(forcedEmbedded.indAfter);
  const forcedStopRgb = parseRgb(forcedEmbedded.stopBg);
  if (browserName === "firefox") {
    expect(parseRgb(forcedEmbedded.mozActive)).toEqual(forcedStopRgb);
  }
  const forcedBarImage = decodePng(
    await page.locator("#pv-linear-25").screenshot(),
  );
  const forcedBarBgRgb = parseRgb(forcedEmbedded.barBg);
  const forcedStopAlpha = Number(
    forcedEmbedded.stopBg.match(/^rgba\([^)]*,\s*([\d.]+)\)$/)?.[1] ?? 1,
  );
  const forcedActiveRgb = forcedStopRgb.map((value, index) =>
    Math.round(
      value * forcedStopAlpha + forcedBarBgRgb[index] * (1 - forcedStopAlpha),
    ),
  );
  const forcedMidRow = Math.floor(forcedBarImage.height / 2);
  expect(
    matchesColor(
      forcedBarImage.at(Math.floor(forcedBarImage.width * 0.1), forcedMidRow),
      forcedActiveRgb,
      30,
    ),
  ).toBe(true);
  expect(
    matchesColor(
      forcedBarImage.at(Math.floor(forcedBarImage.width * 0.8), forcedMidRow),
      forcedBarBgRgb,
      30,
    ),
  ).toBe(true);
  await page.emulateMedia({ forcedColors: "none" });
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(
    await page
      .locator(".m3-progress--wavy .m3-progress__track")
      .first()
      .evaluate((element) => getComputedStyle(element).animationName),
  ).toBe("none");
  expect(
    await page.evaluate(() => {
      const track = document.querySelector("#pv-linear-ind").closest(".m3-progress__track");
      return {
        track: getComputedStyle(track).animationName,
        active: getComputedStyle(track, "::after").animationName,
      };
    }),
  ).toEqual({ track: "none", active: "m3-progress-pulse" });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 600, height: 900 });
  const transition = await page.evaluate(() => {
    const style = getComputedStyle(document.querySelector("#pv-wavy-60"));
    const flatStyle = getComputedStyle(document.querySelector("#pv-linear-25"));
    return {
      webkitProgress: CSS.supports("selector(::-webkit-progress-value)"),
      property: style.transitionProperty,
      duration: style.transitionDuration,
      flatProperty: flatStyle.transitionProperty,
      flatDuration: flatStyle.transitionDuration,
    };
  });
  if (transition.webkitProgress) {
    expect(transition.property).toContain("--m3-progress-linear-ratio");
    expect(parseFloat(transition.duration)).toBeGreaterThan(0);
    expect(transition.flatProperty).toContain("--m3-progress-linear-ratio");
    expect(parseFloat(transition.flatDuration)).toBeGreaterThan(0);
    const smoothStyle = await page.addStyleTag({
      content: `
        #pv-wavy-60 { transition: none !important; }
        #pv-wavy-60::-webkit-progress-value { transition: none !important; }
      `,
    });
    await page.evaluate(async () => {
      document.querySelector("#pv-wavy-60").setAttribute("value", "20");
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
    });
    await smoothStyle.evaluate((element) => {
      element.textContent = `
        #pv-wavy-60 { transition-property: --m3-progress-linear-ratio !important; transition-duration: 30s !important; transition-timing-function: linear !important; transition-delay: 0s !important; }
        #pv-wavy-60::-webkit-progress-value { transition-property: width !important; transition-duration: 30s !important; transition-timing-function: linear !important; transition-delay: 0s !important; }
      `;
    });
    const midRatio = await page.evaluate(async () => {
      const bar = document.querySelector("#pv-wavy-60");
      bar.setAttribute("value", "80");
      await new Promise((resolve) => setTimeout(resolve, 500));
      return parseFloat(
        getComputedStyle(bar).getPropertyValue("--m3-progress-linear-ratio"),
      );
    });
    expect(midRatio).toBeGreaterThan(0.2005);
    expect(midRatio).toBeLessThan(0.45);
    if (browserName === "chromium") {
      // En WebKit la sincronización de estilos de Playwright al capturar
      // termina la transición del elemento; el píxel real se mide en Chromium.
      await page.evaluate(() => {
        const track = document
          .querySelector("#pv-wavy-60")
          .closest(".m3-progress__track");
        track.querySelector(".m3-progress__stop").style.visibility = "hidden";
      });
      const midColors = await page.evaluate(() => {
        const bar = document.querySelector("#pv-wavy-60");
        const style = getComputedStyle(bar);
        return {
          active: style.color,
          track: style.backgroundImage.match(/rgba?\([^)]+\)/g).find((color) => !/^rgba?\(0,\s*0,\s*0,\s*0\)$/.test(color)),
        };
      });
      const midBar = decodePng(
        await page.locator("#pv-wavy-60").screenshot(),
      );
      const midActive = columnRange(midBar, parseRgb(midColors.active));
      const midTrack = columnRange(midBar, parseRgb(midColors.track));
      expect(midActive.max).toBeGreaterThan(midBar.width * 0.15);
      expect(midActive.max).toBeLessThan(midBar.width * 0.75);
      const midGap = midTrack.min - midActive.max - 1;
      expect(midGap).toBeGreaterThanOrEqual(1);
      expect(midGap).toBeLessThanOrEqual(7);
    }
    await smoothStyle.evaluate((element) => element.remove());
  } else {
    expect(transition.property).not.toContain("--m3-progress-linear-ratio");
    expect(parseFloat(transition.duration)).toBe(0);
    expect(transition.flatProperty).not.toContain("--m3-progress-linear-ratio");
    expect(parseFloat(transition.flatDuration)).toBe(0);
    await page.evaluate(async () => {
      const bar = document.querySelector("#pv-wavy-60");
      const track = bar.closest(".m3-progress__track");
      track.querySelector(".m3-progress__stop").style.visibility = "hidden";
      bar.setAttribute("value", "20");
      await new Promise((resolve) => setTimeout(resolve, 600));
      bar.setAttribute("value", "80");
    });
    const jumpedColors = await page.evaluate(() => {
      const bar = document.querySelector("#pv-wavy-60");
      const style = getComputedStyle(bar);
      return {
        active: style.color,
        track: style.backgroundImage.match(/rgba?\([^)]+\)/g).find((color) => !/^rgba?\(0,\s*0,\s*0,\s*0\)$/.test(color)),
      };
    });
    const jumpedBar = decodePng(
      await page.locator("#pv-wavy-60").screenshot(),
    );
    const jumpedActive = columnRange(jumpedBar, parseRgb(jumpedColors.active));
    const jumpedTrack = columnRange(jumpedBar, parseRgb(jumpedColors.track));
    expect(jumpedActive.max).toBeGreaterThan(jumpedBar.width * 0.7);
    const jumpedGap = jumpedTrack.min - jumpedActive.max - 1;
    expect(jumpedGap).toBeGreaterThanOrEqual(2);
    expect(jumpedGap).toBeLessThanOrEqual(6);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  const smallMax = await page.evaluate(async () => {
    const bar = document.querySelector("#pv-wavy-60");
    const track = bar.closest(".m3-progress__track");
    track.querySelector(".m3-progress__stop").style.visibility = "hidden";
    bar.setAttribute("max", "0.5");
    bar.setAttribute("value", "0.25");
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
    const style = getComputedStyle(bar);
    return {
      ratio: parseFloat(style.getPropertyValue("--m3-progress-linear-ratio")),
      active: style.color,
      track: style.backgroundImage.match(/rgba?\([^)]+\)/g).find((color) => !/^rgba?\(0,\s*0,\s*0,\s*0\)$/.test(color)),
    };
  });
  expect(smallMax.ratio).toBeCloseTo(0.5, 2);
  const smallBar = decodePng(await page.locator("#pv-wavy-60").screenshot());
  const smallActive = columnRange(smallBar, parseRgb(smallMax.active));
  const smallTrack = columnRange(smallBar, parseRgb(smallMax.track));
  expect(smallActive.max).toBeLessThan(smallBar.width * 0.55);
  expect(smallTrack.min).toBeGreaterThan(smallActive.max);
  const smallGap = smallTrack.min - smallActive.max - 1;
  expect(smallGap).toBeGreaterThanOrEqual(2);
  expect(smallGap).toBeLessThanOrEqual(6);
  const maxCases = await page.evaluate(async () => {
    const bar = document.querySelector("#pv-wavy-60");
    const cases = [
      { max: "0.5", value: "0.25" },
      { max: "0.25", value: "0.5" },
      { max: "0", value: "0.5" },
      { max: "-2", value: "0.5" },
      { max: null, value: "0.5" },
      { max: "abc", value: "0.5" },
      { max: "7", value: "3.5" },
    ];
    const results = [];
    for (const item of cases) {
      if (item.max === null) bar.removeAttribute("max");
      else bar.setAttribute("max", item.max);
      bar.setAttribute("value", item.value);
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      results.push({
        max: item.max,
        value: item.value,
        ratio: parseFloat(
          getComputedStyle(bar).getPropertyValue("--m3-progress-linear-ratio"),
        ),
        native: bar.position,
      });
    }
    bar.setAttribute("max", "100");
    bar.setAttribute("value", "60");
    return results;
  });
  for (const item of maxCases) {
    expect(item.ratio, JSON.stringify(item)).toBeCloseTo(item.native, 2);
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  if (transition.webkitProgress) {
    await page.addStyleTag({
      content: `
        #pv-wavy-ind { transition-property: --m3-progress-linear-ratio !important; transition-duration: 10s !important; transition-timing-function: linear !important; transition-delay: 0s !important; }
        #pv-wavy-ind::-webkit-progress-value { transition-property: width !important; transition-duration: 10s !important; transition-timing-function: linear !important; transition-delay: 0s !important; }
      `,
    });
  }
  await page.evaluate(() => {
    document.querySelector("#pv-wavy-ind").setAttribute("value", "60");
    const track = document
      .querySelector("#pv-wavy-ind")
      .closest(".m3-progress__track");
    track.querySelector(".m3-progress__stop").style.visibility = "hidden";
  });
  if (transition.webkitProgress) {
    const stateRatio = await page.evaluate(async () => {
      await new Promise((resolve) => setTimeout(resolve, 300));
      return parseFloat(
        getComputedStyle(
          document.querySelector("#pv-wavy-ind"),
        ).getPropertyValue("--m3-progress-linear-ratio"),
      );
    });
    expect(stateRatio).toBeGreaterThan(0.002);
    expect(stateRatio).toBeLessThan(0.35);
    if (browserName === "chromium") {
      const stateColors = await page.evaluate(() => {
        const bar = document.querySelector("#pv-wavy-ind");
        const style = getComputedStyle(bar);
        return {
          active: style.color,
          track: style.backgroundImage.match(/rgba?\([^)]+\)/g).find((color) => !/^rgba?\(0,\s*0,\s*0,\s*0\)$/.test(color)),
        };
      });
      const stateBar = decodePng(
        await page.locator("#pv-wavy-ind").screenshot(),
      );
      const stateActive = columnRange(stateBar, parseRgb(stateColors.active));
      const stateTrack = columnRange(stateBar, parseRgb(stateColors.track));
      expect(stateActive.max).toBeLessThan(stateBar.width * 0.4);
      const stateGap = stateTrack.min - stateActive.max - 1;
      expect(stateGap).toBeGreaterThanOrEqual(1);
      expect(stateGap).toBeLessThanOrEqual(7);
    }
    if (browserName === "webkit") {
      await page.addStyleTag({
        content: `
          #pv-linear-ind { transition: none !important; }
          #pv-linear-ind::-webkit-progress-value { transition-property: width !important; transition-duration: 10s !important; transition-timing-function: linear !important; transition-delay: 0s !important; }
        `,
      });
      const flatActiveColor = await page.evaluate(() => {
        const bar = document.querySelector("#pv-linear-ind");
        bar
          .closest(".m3-progress__track")
          .querySelector(".m3-progress__stop").style.visibility = "hidden";
        bar.setAttribute("value", "60");
        return getComputedStyle(bar).color;
      });
      await page.evaluate(
        () => new Promise((resolve) => setTimeout(resolve, 300)),
      );
      const flatStateBar = decodePng(
        await page.locator("#pv-linear-ind").screenshot(),
      );
      const flatStateActive = columnRange(
        flatStateBar,
        parseRgb(flatActiveColor),
      );
      expect(flatStateActive.max).toBeGreaterThan(0);
      expect(flatStateActive.max).toBeLessThan(flatStateBar.width * 0.4);
    }
  } else {
    expect(
      await page.evaluate(() =>
        parseFloat(
          getComputedStyle(
            document.querySelector("#pv-wavy-ind"),
          ).getPropertyValue("--m3-progress-linear-ratio"),
        ),
      ),
    ).toBeCloseTo(0.6, 2);
    const jumpedStateColors = await page.evaluate(() => {
      const bar = document.querySelector("#pv-wavy-ind");
      const style = getComputedStyle(bar);
      return {
        active: style.color,
        track: style.backgroundImage.match(/rgba?\([^)]+\)/g).find((color) => !/^rgba?\(0,\s*0,\s*0,\s*0\)$/.test(color)),
      };
    });
    const jumpedStateBar = decodePng(
      await page.locator("#pv-wavy-ind").screenshot(),
    );
    const jumpedStateActive = columnRange(
      jumpedStateBar,
      parseRgb(jumpedStateColors.active),
    );
    const jumpedStateTrack = columnRange(
      jumpedStateBar,
      parseRgb(jumpedStateColors.track),
    );
    expect(jumpedStateActive.max).toBeGreaterThan(jumpedStateBar.width * 0.5);
    const jumpedStateGap =
      jumpedStateTrack.min - jumpedStateActive.max - 1;
    expect(jumpedStateGap).toBeGreaterThanOrEqual(2);
    expect(jumpedStateGap).toBeLessThanOrEqual(6);
  }
  const circularActiveColor = await page.evaluate(() => {
    const root = document.querySelector(".m3-progress--circular");
    root.style.setProperty("--m3-progress-value", "20");
    return getComputedStyle(root.querySelector(".m3-progress__ring-active"))
      .stroke;
  });
  await page.waitForTimeout(600);
  await page.addStyleTag({
    content: `
      .m3-progress--circular .m3-progress__ring-active { transition-duration: 10s !important; transition-timing-function: linear !important; }
    `,
  });
  await page.evaluate(() => {
    document
      .querySelector(".m3-progress--circular")
      .style.setProperty("--m3-progress-value", "0");
  });
  await page.evaluate(
    () => new Promise((resolve) => setTimeout(resolve, 200)),
  );
  const circularMid = await page.evaluate(() => {
    const root = document.querySelector(".m3-progress--circular");
    const active = root.querySelector(".m3-progress__ring-active");
    return {
      opacity: parseFloat(getComputedStyle(active).opacity),
      dash: getComputedStyle(active).strokeDasharray,
    };
  });
  expect(circularMid.opacity).toBeGreaterThan(0.1);
  expect(circularMid.opacity).toBeLessThan(0.99);
  expect(circularMid.dash).not.toBe("0px, 100px");
  if (browserName === "chromium") {
    const circularImage = decodePng(
      await page.locator(".m3-progress--circular").first().screenshot(),
    );
    const circularPixels = columnRange(
      circularImage,
      parseRgb(circularActiveColor),
      50,
    );
    expect(circularPixels.max).toBeGreaterThanOrEqual(0);
  }
  await page.route("**/progress.css", (route) =>
    route.fulfill({
      status: 200,
      contentType: "text/css",
      body: progressCssWithout("\n@supports (width: calc(attr(value"),
    }),
  );
  await page.reload({ waitUntil: "networkidle" });
  const fallback = await page.evaluate(() => {
    const bar = document.querySelector("#pv-wavy-60");
    const track = bar.closest(".m3-progress__track");
    for (const animation of track.getAnimations()) {
      animation.pause();
      animation.currentTime = 0;
    }
    return {
      mask: getComputedStyle(bar).maskImage,
      height: track.getBoundingClientRect().height,
      stop: getComputedStyle(track.querySelector(".m3-progress__stop")).display,
      active: getComputedStyle(bar).color,
      overflow:
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    };
  });
  expect(fallback.mask).toContain("url(");
  expect(fallback.height).toBe(10);
  expect(fallback.stop).not.toBe("none");
  expect(fallback.overflow).toBeLessThanOrEqual(0);
  const fallbackBar = decodePng(
    await page.locator("#pv-wavy-60").screenshot(),
  );
  const fallbackActive = parseRgb(fallback.active);
  const fallbackTops = [];
  for (let x = 5; x < Math.min(45, fallbackBar.width); x++) {
    for (let y = 0; y < fallbackBar.height; y++) {
      if (matchesColor(fallbackBar.at(x, y), fallbackActive, 14)) {
        fallbackTops.push(y);
        break;
      }
    }
  }
  expect(fallbackTops.length).toBeGreaterThan(20);
  expect(Math.max(...fallbackTops) - Math.min(...fallbackTops)).toBeGreaterThanOrEqual(2);
  await page.unroute("**/progress.css");
  await page.route("**/progress.css", (route) =>
    route.fulfill({
      status: 200,
      contentType: "text/css",
      body: progressCssWithout("\n@property "),
    }),
  );
  await page.reload({ waitUntil: "networkidle" });
  const noProperty = await page.evaluate(() => {
    const track = document
      .querySelector("#pv-linear-ind")
      .closest(".m3-progress__track");
    const wavyDet = document.querySelector(
      ".m3-progress--linear.m3-progress--wavy .m3-progress__track",
    );
    const wavyInd = document
      .querySelector("#pv-wavy-ind")
      .closest(".m3-progress__track");
    return {
      active: getComputedStyle(track, "::after").backgroundColor,
      track: getComputedStyle(track, "::before").backgroundColor,
      trackAnimation: getComputedStyle(track).animationName,
      activeAnimation: getComputedStyle(track, "::after").animationName,
      wavyDetAnimation: getComputedStyle(wavyDet).animationName,
      wavyIndAnimation: getComputedStyle(wavyInd).animationName,
      wavyIndActiveAnimation: getComputedStyle(wavyInd, "::after").animationName,
    };
  });
  expect(noProperty.trackAnimation).toBe("none");
  expect(noProperty.activeAnimation).toBe("m3-progress-pulse");
  expect(noProperty.wavyDetAnimation).toBe("none");
  expect(noProperty.wavyIndAnimation).not.toMatch(
    /m3-progress-(linear-indeterminate|wave)/,
  );
  expect(noProperty.wavyIndActiveAnimation).toBe("m3-progress-pulse");
  const noPropertyTrack = parseRgb(noProperty.track);
  const noPropertyActiveRgb = parseRgb(noProperty.active);
  for (const wait of [0, 1500]) {
    if (wait) await page.waitForTimeout(wait);
    const noPropertyImage = decodePng(
      await page.locator(".m3-progress__track:has(#pv-linear-ind)").screenshot(),
    );
    const noPropertyActive = columnRange(
      noPropertyImage,
      noPropertyActiveRgb,
      65,
    );
    expect(noPropertyActive.min).toBeGreaterThanOrEqual(
      noPropertyImage.width * 0.25,
    );
    expect(noPropertyActive.max).toBeLessThanOrEqual(
      noPropertyImage.width * 0.75,
    );
    expect(noPropertyActive.max - noPropertyActive.min).toBeGreaterThan(
      noPropertyImage.width * 0.3,
    );
    const noPropertyRow = Math.floor(noPropertyImage.height / 2);
    expect(
      matchesColor(
        noPropertyImage.at(3, noPropertyRow),
        noPropertyTrack,
        14,
      ),
    ).toBe(true);
    expect(
      matchesColor(
        noPropertyImage.at(noPropertyImage.width - 4, noPropertyRow),
        noPropertyTrack,
        14,
      ),
    ).toBe(true);
  }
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
