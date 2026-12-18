import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, test as nodeTest } from "node:test";
import { chromium } from "@playwright/test";
import { createBrowserTest, hasChromium } from "./_chromium-test.mjs";

const test = createBrowserTest(nodeTest);

const rootDir = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const fixtures = new Map();
let fixtureId = 0;
let server;
let browser;
let base;

const MIME = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".svg": "image/svg+xml",
};

before(async () => {
  server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://127.0.0.1");
      if (fixtures.has(url.pathname)) {
        res.writeHead(200, { "content-type": MIME[".html"] });
        res.end(fixtures.get(url.pathname));
        return;
      }
      const file = path.resolve(rootDir, `.${decodeURIComponent(url.pathname)}`);
      if (!file.startsWith(rootDir)) {
        res.writeHead(403).end();
        return;
      }
      const body = await readFile(file);
      res.writeHead(200, {
        "content-type": MIME[path.extname(file)] ?? "application/octet-stream",
      });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  if (hasChromium()) browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
  await new Promise((resolve) => server?.close(resolve));
});

async function openFixture(t, body, options = {}) {
  const {
    width = 900,
    height = 700,
    noMotion = true,
    bodyStyle = "margin: 100px;",
  } = options;
  const context = await browser.newContext({ viewport: { width, height } });
  t.after(() => context.close());
  const page = await context.newPage();
  const route = `/__fab-fixture-${fixtureId++}.html`;
  fixtures.set(
    route,
    `<!doctype html>
<html lang="es" data-mode="light">
  <head>
    <meta charset="utf-8" />
    <link rel="stylesheet" href="/src/index.css" />
    <style>
      ${
        noMotion
          ? `*, *::before, *::after {
        transition: none !important;
        animation: none !important;
      }`
          : ""
      }
      body { ${bodyStyle} }
    </style>
  </head>
  <body>${body}</body>
</html>`,
  );
  await page.goto(`${base}${route}`, { waitUntil: "load" });
  return page;
}

async function resolveToken(page, tokenName) {
  return page.evaluate((name) => {
    const probe = document.createElement("span");
    probe.style.color = `var(${name})`;
    document.body.append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  }, tokenName);
}

const icon = (name, classes = "m3-icon") =>
  `<span class="${classes}" aria-hidden="true">${name}</span>`;

test("FAB: geometría, target 48, estados, foco y forced-colors", async (t) => {
  const page = await openFixture(
    t,
    `
    <button id="fab-small" class="m3-fab m3-fab--small" type="button" aria-label="Pequeño">${icon("add")}</button>
    <button id="fab-base" class="m3-fab" type="button" aria-label="Base">${icon("add")}</button>
    <button id="fab-medium" class="m3-fab m3-fab--medium" type="button" aria-label="Mediano">${icon("add")}</button>
    <button id="fab-large" class="m3-fab m3-fab--large" type="button" aria-label="Grande">${icon("add")}</button>
    <button id="fab-disabled" class="m3-fab" type="button" aria-label="Deshabilitado" disabled>${icon("add")}</button>
    `,
    {
      width: 900,
      height: 600,
      bodyStyle:
        "margin: 100px; display: flex; flex-wrap: wrap; gap: 72px; align-items: center;",
    },
  );

  const metrics = await page.evaluate(() => {
    const read = (id) => {
      const element = document.getElementById(id);
      const style = getComputedStyle(element);
      const iconElement = element.querySelector(".m3-icon");
      return {
        width: element.getBoundingClientRect().width,
        height: element.getBoundingClientRect().height,
        radius: style.borderRadius,
        iconSize: getComputedStyle(iconElement).fontSize,
        boxShadow: style.boxShadow,
        cursor: style.cursor,
      };
    };
    const small = document.getElementById("fab-small").getBoundingClientRect();
    const hit = document.elementFromPoint(
      small.left - 2,
      small.top + small.height / 2,
    );
    return {
      small: read("fab-small"),
      base: read("fab-base"),
      medium: read("fab-medium"),
      large: read("fab-large"),
      disabled: read("fab-disabled"),
      hitId: hit?.closest("button")?.id ?? null,
    };
  });

  assert.deepEqual(
    {
      width: metrics.small.width,
      height: metrics.small.height,
      radius: metrics.small.radius,
      iconSize: metrics.small.iconSize,
    },
    { width: 40, height: 40, radius: "12px", iconSize: "24px" },
  );
  assert.deepEqual(
    {
      width: metrics.base.width,
      height: metrics.base.height,
      radius: metrics.base.radius,
      iconSize: metrics.base.iconSize,
    },
    { width: 56, height: 56, radius: "16px", iconSize: "24px" },
  );
  assert.deepEqual(
    {
      width: metrics.medium.width,
      height: metrics.medium.height,
      radius: metrics.medium.radius,
      iconSize: metrics.medium.iconSize,
    },
    { width: 80, height: 80, radius: "20px", iconSize: "28px" },
  );
  assert.deepEqual(
    {
      width: metrics.large.width,
      height: metrics.large.height,
      radius: metrics.large.radius,
      iconSize: metrics.large.iconSize,
    },
    { width: 96, height: 96, radius: "28px", iconSize: "36px" },
  );
  assert.equal(metrics.hitId, "fab-small", "el target del small debe llegar a 48");
  assert.notEqual(metrics.base.boxShadow, "none");
  assert.equal(metrics.disabled.boxShadow, "none");
  assert.equal(metrics.disabled.cursor, "not-allowed");

  const onSurface = await resolveToken(page, "--md-sys-color-on-surface");
  await page.keyboard.press("Tab");
  const focus = await page.evaluate(() => {
    const active = document.activeElement;
    const style = getComputedStyle(active);
    return {
      id: active.id,
      width: style.outlineWidth,
      style: style.outlineStyle,
      offset: style.outlineOffset,
      color: style.outlineColor,
    };
  });
  assert.equal(focus.id, "fab-small");
  assert.equal(focus.width, "3px");
  assert.equal(focus.style, "solid");
  assert.equal(focus.offset, "2px");
  assert.equal(focus.color, onSurface);

  await page.hover("#fab-base");
  const hover = await page.evaluate(() => {
    const element = document.getElementById("fab-base");
    return {
      state: getComputedStyle(element, "::before").opacity,
      shadow: getComputedStyle(element).boxShadow,
    };
  });
  assert.ok(Math.abs(Number(hover.state) - 0.08) < 0.005);
  assert.notEqual(hover.shadow, metrics.base.boxShadow);

  await page.mouse.down();
  const pressed = await page.evaluate(() => {
    const element = document.getElementById("fab-base");
    return {
      state: getComputedStyle(element, "::before").opacity,
      shadow: getComputedStyle(element).boxShadow,
    };
  });
  await page.mouse.up();
  assert.ok(Math.abs(Number(pressed.state) - 0.1) < 0.005);
  assert.equal(pressed.shadow, metrics.base.boxShadow);

  await page.emulateMedia({ forcedColors: "active" });
  const forced = await page.evaluate(() => {
    const element = document.getElementById("fab-base");
    const style = getComputedStyle(element);
    const probe = document.createElement("span");
    probe.style.backgroundColor = "ButtonFace";
    document.body.append(probe);
    const buttonFace = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return {
      borderWidth: style.borderTopWidth,
      shadow: style.boxShadow,
      beforeDisplay: getComputedStyle(element, "::before").display,
      background: style.backgroundColor,
      buttonFace,
    };
  });
  assert.equal(forced.borderWidth, "1px");
  assert.equal(forced.shadow, "none");
  assert.equal(forced.beforeDisplay, "none");
  assert.equal(forced.background, forced.buttonFace);
});

test("Extended FAB: tallas, tipografía, colapso, foco, disabled y reduced-motion", async (t) => {
  const page = await openFixture(
    t,
    `
    <button id="ext-base" class="m3-extended-fab" type="button" aria-label="Crear un aviso">${icon("add", "m3-icon m3-extended-fab__icon")}<span class="m3-extended-fab__label">Crear</span></button>
    <button id="ext-medium" class="m3-extended-fab m3-extended-fab--medium" type="button">${icon("edit", "m3-icon m3-extended-fab__icon")}<span class="m3-extended-fab__label">Editar</span></button>
    <button id="ext-large" class="m3-extended-fab m3-extended-fab--large" type="button">${icon("send", "m3-icon m3-extended-fab__icon")}<span class="m3-extended-fab__label">Enviar</span></button>
    <button id="ext-collapsed" class="m3-extended-fab m3-extended-fab--collapsed" type="button" aria-label="Crear un aviso">${icon("add", "m3-icon m3-extended-fab__icon")}<span class="m3-extended-fab__label">Crear</span></button>
    <button id="ext-disabled" class="m3-extended-fab" type="button" disabled>${icon("add", "m3-icon m3-extended-fab__icon")}<span class="m3-extended-fab__label">Crear</span></button>
    `,
    {
      width: 900,
      height: 700,
      noMotion: false,
      bodyStyle:
        "margin: 100px; display: flex; flex-wrap: wrap; gap: 40px; align-items: center;",
    },
  );

  const metrics = await page.evaluate(() => {
    const read = (id) => {
      const element = document.getElementById(id);
      const style = getComputedStyle(element);
      const iconElement = element.querySelector(".m3-icon");
      const label = element.querySelector(".m3-extended-fab__label");
      const labelStyle = getComputedStyle(label);
      return {
        width: element.getBoundingClientRect().width,
        height: element.getBoundingClientRect().height,
        radius: style.borderRadius,
        paddingLeft: style.paddingLeft,
        paddingRight: style.paddingRight,
        columnGap: style.columnGap,
        iconSize: getComputedStyle(iconElement).fontSize,
        fontSize: style.fontSize,
        lineHeight: style.lineHeight,
        fontWeight: style.fontWeight,
        labelWidth: label.getBoundingClientRect().width,
        labelVisibility: labelStyle.visibility,
        labelFontSize: labelStyle.fontSize,
        labelLineHeight: labelStyle.lineHeight,
        labelFontWeight: labelStyle.fontWeight,
        boxShadow: style.boxShadow,
        cursor: style.cursor,
      };
    };
    return {
      base: read("ext-base"),
      medium: read("ext-medium"),
      large: read("ext-large"),
      collapsed: read("ext-collapsed"),
      disabled: read("ext-disabled"),
    };
  });

  assert.equal(metrics.base.height, 56);
  assert.equal(metrics.base.radius, "16px");
  assert.equal(metrics.base.paddingLeft, "16px");
  assert.equal(metrics.base.paddingRight, "16px");
  assert.equal(metrics.base.columnGap, "8px");
  assert.equal(metrics.base.iconSize, "24px");
  assert.equal(metrics.base.fontSize, "16px");
  assert.equal(metrics.base.lineHeight, "24px");
  assert.equal(metrics.base.fontWeight, "500");

  assert.equal(metrics.medium.height, 80);
  assert.equal(metrics.medium.radius, "20px");
  assert.equal(metrics.medium.paddingLeft, "26px");
  assert.equal(metrics.medium.paddingRight, "26px");
  assert.equal(metrics.medium.columnGap, "12px");
  assert.equal(metrics.medium.iconSize, "28px");
  assert.equal(metrics.medium.fontSize, "22px");
  assert.equal(metrics.medium.lineHeight, "28px");
  assert.equal(metrics.medium.fontWeight, "400");

  assert.equal(metrics.large.height, 96);
  assert.equal(metrics.large.radius, "28px");
  assert.equal(metrics.large.paddingLeft, "28px");
  assert.equal(metrics.large.paddingRight, "28px");
  assert.equal(metrics.large.columnGap, "16px");
  assert.equal(metrics.large.iconSize, "36px");
  assert.equal(metrics.large.fontSize, "24px");
  assert.equal(metrics.large.lineHeight, "32px");
  assert.equal(metrics.large.fontWeight, "400");

  assert.equal(metrics.collapsed.width, 56);
  assert.equal(metrics.collapsed.height, 56);
  assert.equal(metrics.collapsed.labelWidth, 0);
  assert.equal(metrics.collapsed.labelVisibility, "hidden");
  assert.equal(metrics.disabled.boxShadow, "none");
  assert.equal(metrics.disabled.cursor, "not-allowed");

  const onSurface = await resolveToken(page, "--md-sys-color-on-surface");
  await page.keyboard.press("Tab");
  const focus = await page.evaluate(() => {
    const active = document.activeElement;
    const style = getComputedStyle(active);
    return {
      id: active.id,
      outlineColor: style.outlineColor,
      outlineWidth: style.outlineWidth,
      outlineOffset: style.outlineOffset,
    };
  });
  assert.equal(focus.id, "ext-base");
  assert.equal(focus.outlineColor, onSurface);
  assert.equal(focus.outlineWidth, "3px");
  assert.equal(focus.outlineOffset, "2px");

  await page.emulateMedia({ reducedMotion: "reduce" });
  const reduced = await page.evaluate(() => {
    const button = document.getElementById("ext-base");
    const label = button.querySelector(".m3-extended-fab__label");
    /* base.css fuerza 1ms !important en todo el documento con movimiento
       reducido; cualquier valor ≤ 1ms y sin retardo es cambio instantáneo. */
    const instant = (style) => {
      const seconds = (value) =>
        value
          .split(",")
          .map((part) => part.trim())
          .map((part) =>
            part.endsWith("ms") ? parseFloat(part) / 1000 : parseFloat(part),
          );
      return (
        seconds(style.transitionDuration).every((value) => value <= 0.001) &&
        seconds(style.transitionDelay).every((value) => value === 0)
      );
    };
    return {
      matches: matchMedia("(prefers-reduced-motion: reduce)").matches,
      button: instant(getComputedStyle(button)),
      label: instant(getComputedStyle(label)),
    };
  });
  assert.deepEqual(reduced, { matches: true, button: true, label: true });

  await page.emulateMedia({ reducedMotion: "no-preference", forcedColors: "active" });
  const forced = await page.evaluate(() => {
    const element = document.getElementById("ext-base");
    const disabled = document.getElementById("ext-disabled");
    const style = getComputedStyle(element);
    const probe = document.createElement("span");
    probe.style.backgroundColor = "ButtonFace";
    probe.style.color = "GrayText";
    document.body.append(probe);
    const system = getComputedStyle(probe);
    const colors = {
      buttonFace: system.backgroundColor,
      grayText: system.color,
    };
    probe.remove();
    return {
      borderWidth: style.borderTopWidth,
      shadow: style.boxShadow,
      background: style.backgroundColor,
      beforeDisplay: getComputedStyle(element, "::before").display,
      disabledColor: getComputedStyle(disabled).color,
      colors,
    };
  });
  assert.equal(forced.borderWidth, "1px");
  assert.equal(forced.shadow, "none");
  assert.equal(forced.background, forced.colors.buttonFace);
  assert.equal(forced.beforeDisplay, "none");
  assert.equal(forced.disabledColor, forced.colors.grayText);
});

test("FAB menu: ítems Title Medium, icono 20 y aria-disabled", async (t) => {
  const menuItem = (id, label, attrs = "", glyph = "link") => `
    <button id="${id}" class="m3-fab-menu__item" type="button" role="menuitem" ${attrs}>
      ${icon(glyph, "m3-icon m3-fab-menu__item-icon")}
      <span class="m3-fab-menu__label">${label}</span>
    </button>`;

  const page = await openFixture(
    t,
    `
    <div class="m3-fab-menu m3-fab-menu--open">
      <div class="m3-fab-menu__list" role="menu" aria-label="Compartir">
        ${menuItem("item-a", "Copiar enlace")}
        ${menuItem("item-aria", "Imprimir", 'aria-disabled="true"', "print")}
        ${menuItem("item-dis", "Bloqueado", "disabled", "lock")}
      </div>
      <button id="trigger" class="m3-fab-menu__trigger" type="button" aria-label="Compartir" aria-haspopup="menu" aria-expanded="true">
        ${icon("add", "m3-icon m3-fab-menu__trigger-icon")}
      </button>
    </div>
    <div style="display: flex; gap: 16px; margin-block-start: 320px">
      <button id="trigger-aria" class="m3-fab-menu__trigger" type="button" aria-label="Compartir" aria-disabled="true">${icon("add", "m3-icon m3-fab-menu__trigger-icon")}</button>
      <button id="trigger-dis" class="m3-fab-menu__trigger" type="button" aria-label="Compartir" disabled>${icon("add", "m3-icon m3-fab-menu__trigger-icon")}</button>
    </div>
    `,
    { width: 700, height: 700, bodyStyle: "margin: 100px;" },
  );

  const metrics = await page.evaluate(() => {
    const item = document.getElementById("item-a");
    const itemStyle = getComputedStyle(item);
    const label = item.querySelector(".m3-fab-menu__label");
    const itemIcon = item.querySelector(".m3-fab-menu__item-icon");
    const ariaItem = document.getElementById("item-aria");
    const disabledItem = document.getElementById("item-dis");
    const trigger = document.getElementById("trigger");
    const triggerStyle = getComputedStyle(trigger);
    const triggerIcon = trigger.querySelector(".m3-fab-menu__trigger-icon");
    const triggerAria = document.getElementById("trigger-aria");
    const triggerDisabled = document.getElementById("trigger-dis");
    return {
      item: {
        height: item.getBoundingClientRect().height,
        fontSize: itemStyle.fontSize,
        lineHeight: itemStyle.lineHeight,
        fontWeight: itemStyle.fontWeight,
        paddingLeft: itemStyle.paddingLeft,
        paddingRight: itemStyle.paddingRight,
        columnGap: itemStyle.columnGap,
        labelFontSize: getComputedStyle(label).fontSize,
        iconSize: getComputedStyle(itemIcon).fontSize,
      },
      ariaItemColor: getComputedStyle(ariaItem).color,
      disabledItemColor: getComputedStyle(disabledItem).color,
      ariaItemCursor: getComputedStyle(ariaItem).cursor,
      trigger: {
        width: trigger.getBoundingClientRect().width,
        height: trigger.getBoundingClientRect().height,
        iconSize: getComputedStyle(triggerIcon).fontSize,
        iconVariation: getComputedStyle(triggerIcon).fontVariationSettings,
        radius: triggerStyle.borderRadius,
      },
      triggerAria: {
        color: getComputedStyle(triggerAria).color,
        background: getComputedStyle(triggerAria).backgroundColor,
        shadow: getComputedStyle(triggerAria).boxShadow,
        cursor: getComputedStyle(triggerAria).cursor,
      },
      triggerDisabled: {
        color: getComputedStyle(triggerDisabled).color,
        background: getComputedStyle(triggerDisabled).backgroundColor,
      },
    };
  });

  assert.equal(metrics.item.height, 56);
  assert.equal(metrics.item.fontSize, "16px");
  assert.equal(metrics.item.lineHeight, "24px");
  assert.equal(metrics.item.fontWeight, "500");
  assert.equal(metrics.item.labelFontSize, "16px");
  assert.equal(metrics.item.paddingLeft, "24px");
  assert.equal(metrics.item.paddingRight, "24px");
  assert.equal(metrics.item.columnGap, "8px");
  assert.equal(metrics.item.iconSize, "24px");

  assert.equal(metrics.ariaItemColor, metrics.disabledItemColor);
  assert.equal(metrics.ariaItemCursor, "not-allowed");
  assert.equal(metrics.trigger.width, 56);
  assert.equal(metrics.trigger.height, 56);
  assert.equal(metrics.trigger.iconSize, "20px");
  assert.match(metrics.trigger.iconVariation, /"FILL"\s+1/);
  assert.match(metrics.trigger.iconVariation, /"wght"\s+400/);
  assert.match(metrics.trigger.iconVariation, /"GRAD"\s+-?\d+/);
  assert.match(metrics.trigger.iconVariation, /"opsz"\s+20/);
  assert.equal(metrics.triggerAria.color, metrics.triggerDisabled.color);
  assert.equal(metrics.triggerAria.background, metrics.triggerDisabled.background);
  assert.equal(metrics.triggerAria.shadow, "none");
  assert.equal(metrics.triggerAria.cursor, "not-allowed");

  await page.hover("#item-aria");
  const hovered = await page.evaluate(() => {
    const element = document.getElementById("item-aria");
    return {
      state: getComputedStyle(element, "::before").opacity,
      shadow: getComputedStyle(element).boxShadow,
    };
  });
  assert.equal(hovered.state, "0");
  assert.equal(hovered.shadow, "none");

  await page.emulateMedia({ forcedColors: "active" });
  const forced = await page.evaluate(() => {
    const item = getComputedStyle(document.getElementById("item-aria"));
    const trigger = getComputedStyle(document.getElementById("trigger-aria"));
    const probe = document.createElement("span");
    probe.style.color = "GrayText";
    document.body.append(probe);
    const grayText = getComputedStyle(probe).color;
    probe.remove();
    return {
      itemColor: item.color,
      itemBorder: item.borderTopColor,
      triggerColor: trigger.color,
      triggerBorder: trigger.borderTopColor,
      grayText,
    };
  });
  assert.equal(forced.itemColor, forced.grayText);
  assert.equal(forced.itemBorder, forced.grayText);
  assert.equal(forced.triggerColor, forced.grayText);
  assert.equal(forced.triggerBorder, forced.grayText);
});

test("FAB menu behavior: foco inicial, flechas, selección, Escape y Tab", async (t) => {
  const page = await openFixture(
    t,
    `
    <div class="m3-fab-menu" data-fab-menu id="menu">
      <div class="m3-fab-menu__list" role="menu">
        <button class="m3-fab-menu__item" type="button" role="menuitem" data-value="a" id="item-a">${icon("link", "m3-icon m3-fab-menu__item-icon")}<span class="m3-fab-menu__label">A</span></button>
        <button class="m3-fab-menu__item" type="button" role="menuitem" data-value="b" aria-disabled="true" id="item-b">${icon("mail", "m3-icon m3-fab-menu__item-icon")}<span class="m3-fab-menu__label">B</span></button>
        <button class="m3-fab-menu__item" type="button" role="menuitem" data-value="c" id="item-c">${icon("send", "m3-icon m3-fab-menu__item-icon")}<span class="m3-fab-menu__label">C</span></button>
      </div>
      <button class="m3-fab-menu__trigger" type="button" id="trigger" aria-label="Acciones" aria-haspopup="menu" aria-expanded="false">${icon("add", "m3-icon m3-fab-menu__trigger-icon")}</button>
    </div>
    <button id="outside" type="button">Fuera</button>
    `,
    { width: 900, height: 700, bodyStyle: "margin: 120px;" },
  );

  const setup = await page.evaluate(async () => {
    const { initFabMenus } = await import("/src/behaviors/fab-menu.js");
    const [menu] = initFabMenus();
    window.__menu = menu;
    window.__events = [];
    menu.root.addEventListener("fab-menu:open", () =>
      window.__events.push("open"),
    );
    menu.root.addEventListener("fab-menu:close", () =>
      window.__events.push("close"),
    );
    menu.root.addEventListener("fab-menu:select", (event) =>
      window.__events.push(`select:${event.detail.value}`),
    );
    return { initialFocus: menu.options.initialFocus };
  });
  assert.equal(setup.initialFocus, "first-item");

  await page.click("#trigger");
  assert.equal(await page.evaluate(() => window.__menu.isOpen), true);
  assert.equal(
    await page.evaluate(() =>
      document.getElementById("trigger").getAttribute("aria-expanded"),
    ),
    "true",
  );
  assert.equal(
    await page.evaluate(() => window.__menu.list.inert),
    false,
  );
  assert.equal(await page.evaluate(() => document.activeElement.id), "item-a");

  await page.keyboard.press("ArrowDown");
  assert.equal(await page.evaluate(() => document.activeElement.id), "item-c");
  await page.keyboard.press("ArrowDown");
  assert.equal(await page.evaluate(() => document.activeElement.id), "item-a");
  await page.keyboard.press("ArrowUp");
  assert.equal(await page.evaluate(() => document.activeElement.id), "item-c");
  await page.keyboard.press("Home");
  assert.equal(await page.evaluate(() => document.activeElement.id), "item-a");
  await page.keyboard.press("End");
  assert.equal(await page.evaluate(() => document.activeElement.id), "item-c");

  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => window.__menu.isOpen), false);
  assert.equal(
    await page.evaluate(() => window.__menu.list.inert),
    true,
  );
  assert.equal(await page.evaluate(() => document.activeElement.id), "trigger");
  assert.deepEqual(await page.evaluate(() => window.__events), [
    "open",
    "close",
    "select:c",
  ]);

  await page.click("#trigger");
  await page.keyboard.press("Escape");
  assert.equal(await page.evaluate(() => window.__menu.isOpen), false);
  assert.equal(await page.evaluate(() => document.activeElement.id), "trigger");

  await page.click("#trigger");
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => window.__menu.isOpen), false);
  assert.equal(await page.evaluate(() => document.activeElement.id), "outside");
});

test("FAB menu behavior: initialFocus trigger y disparador aria-disabled", async (t) => {
  const page = await openFixture(
    t,
    `
    <div class="m3-fab-menu" data-fab-menu data-fab-menu-initial-focus="trigger" id="menu">
      <div class="m3-fab-menu__list" role="menu">
        <button class="m3-fab-menu__item" type="button" role="menuitem" id="item-a">${icon("link", "m3-icon m3-fab-menu__item-icon")}<span class="m3-fab-menu__label">A</span></button>
        <button class="m3-fab-menu__item" type="button" role="menuitem" id="item-b">${icon("mail", "m3-icon m3-fab-menu__item-icon")}<span class="m3-fab-menu__label">B</span></button>
      </div>
      <button class="m3-fab-menu__trigger" type="button" id="trigger" aria-label="Acciones" aria-haspopup="menu" aria-expanded="false">${icon("add", "m3-icon m3-fab-menu__trigger-icon")}</button>
    </div>
    <div class="m3-fab-menu" data-fab-menu id="disabled-menu" style="margin-block-start: 120px">
      <div class="m3-fab-menu__list" role="menu">
        <button class="m3-fab-menu__item" type="button" role="menuitem" id="d-item">${icon("link", "m3-icon m3-fab-menu__item-icon")}<span class="m3-fab-menu__label">A</span></button>
      </div>
      <button class="m3-fab-menu__trigger" type="button" id="disabled-trigger" aria-label="No disponible" aria-haspopup="menu" aria-expanded="false" aria-disabled="true">${icon("add", "m3-icon m3-fab-menu__trigger-icon")}</button>
    </div>
    `,
    { width: 900, height: 700, bodyStyle: "margin: 120px;" },
  );

  const setup = await page.evaluate(async () => {
    const { initFabMenus } = await import("/src/behaviors/fab-menu.js");
    const menus = initFabMenus();
    window.__menus = menus;
    return menus.map((menu) => ({
      initialFocus: menu.options.initialFocus,
      id: menu.root.id,
    }));
  });
  assert.deepEqual(setup, [
    { initialFocus: "trigger", id: "menu" },
    { initialFocus: "first-item", id: "disabled-menu" },
  ]);

  await page.click("#trigger");
  assert.equal(await page.evaluate(() => window.__menus[0].isOpen), true);
  assert.equal(await page.evaluate(() => document.activeElement.id), "trigger");
  assert.equal(
    await page.evaluate(() => window.__menus[0].list.inert),
    false,
  );
  await page.keyboard.press("Escape");
  assert.equal(await page.evaluate(() => window.__menus[0].isOpen), false);

  /* Playwright trata `aria-disabled` como no accionable; el clic real lo
     simulamos con el método nativo del botón. */
  await page.evaluate(() => document.getElementById("disabled-trigger").click());
  assert.equal(await page.evaluate(() => window.__menus[1].isOpen), false);
  assert.equal(
    await page.evaluate(() =>
      document.getElementById("disabled-trigger").getAttribute("aria-expanded"),
    ),
    "false",
  );
  assert.equal(
    await page.evaluate(() => window.__menus[1].open().isOpen),
    false,
  );

  await page.evaluate(() =>
    document.getElementById("disabled-trigger").removeAttribute("aria-disabled"),
  );
  await page.click("#disabled-trigger");
  assert.equal(await page.evaluate(() => window.__menus[1].isOpen), true);
  assert.equal(await page.evaluate(() => document.activeElement.id), "d-item");
});

test("FAB menu behavior: initialFocus trigger alcanza y activa ítems con teclado", async (t) => {
  const page = await openFixture(
    t,
    `
    <div class="m3-fab-menu" data-fab-menu data-fab-menu-initial-focus="trigger" id="menu">
      <div class="m3-fab-menu__list" role="menu">
        <button class="m3-fab-menu__item" type="button" role="menuitem" data-value="a" id="item-a">${icon("link", "m3-icon m3-fab-menu__item-icon")}<span class="m3-fab-menu__label">A</span></button>
        <button class="m3-fab-menu__item" type="button" role="menuitem" data-value="b" aria-disabled="true" id="item-b">${icon("mail", "m3-icon m3-fab-menu__item-icon")}<span class="m3-fab-menu__label">B</span></button>
        <button class="m3-fab-menu__item" type="button" role="menuitem" data-value="c" id="item-c">${icon("send", "m3-icon m3-fab-menu__item-icon")}<span class="m3-fab-menu__label">C</span></button>
      </div>
      <button class="m3-fab-menu__trigger" type="button" id="trigger" aria-label="Acciones" aria-haspopup="menu" aria-expanded="false">${icon("add", "m3-icon m3-fab-menu__trigger-icon")}</button>
    </div>
    <button id="outside" type="button">Fuera</button>
    `,
    { width: 900, height: 700, bodyStyle: "margin: 120px;" },
  );

  await page.evaluate(async () => {
    const { initFabMenus } = await import("/src/behaviors/fab-menu.js");
    const [menu] = initFabMenus();
    window.__menu = menu;
    window.__events = [];
    menu.root.addEventListener("fab-menu:open", () =>
      window.__events.push("open"),
    );
    menu.root.addEventListener("fab-menu:close", () =>
      window.__events.push("close"),
    );
    menu.root.addEventListener("fab-menu:select", (event) =>
      window.__events.push(`select:${event.detail.value}`),
    );
  });

  const activeId = () => page.evaluate(() => document.activeElement.id);
  const isOpen = () => page.evaluate(() => window.__menu.isOpen);

  await page.click("#trigger");
  assert.equal(await activeId(), "trigger");
  await page.keyboard.press("ArrowDown");
  assert.equal(await activeId(), "item-a");
  assert.equal(await isOpen(), true);
  await page.keyboard.press("ArrowUp");
  assert.equal(await activeId(), "item-c");
  await page.keyboard.press("Escape");
  assert.equal(await activeId(), "trigger");

  await page.click("#trigger");
  await page.keyboard.press("ArrowUp");
  assert.equal(await activeId(), "item-c");
  await page.keyboard.press("Escape");

  await page.click("#trigger");
  await page.keyboard.press("Home");
  assert.equal(await activeId(), "item-a");
  await page.keyboard.press("End");
  assert.equal(await activeId(), "item-c");
  await page.keyboard.press("Enter");
  assert.equal(await isOpen(), false);
  assert.equal(await activeId(), "trigger");
  assert.deepEqual(await page.evaluate(() => window.__events.slice(-3)), [
    "open",
    "close",
    "select:c",
  ]);

  await page.click("#trigger");
  await page.keyboard.press("End");
  assert.equal(await activeId(), "item-c");
  await page.keyboard.press("Escape");

  await page.click("#trigger");
  await page.keyboard.press("Tab");
  assert.equal(await activeId(), "item-a");
  assert.equal(await isOpen(), true);
  await page.keyboard.press("Tab");
  assert.equal(await isOpen(), false);
  assert.equal(await activeId(), "outside");
});

test("FAB menu behavior: abrir dentro de un ancestro oculto no fija tope 0", async (t) => {
  const page = await openFixture(
    t,
    `
    <div id="wrap" style="display: none">
      <div class="m3-fab-menu" data-fab-menu id="menu" style="position: fixed; inset-block-start: 40px; inset-inline-end: 16px">
        <div class="m3-fab-menu__list" role="menu" aria-label="Compartir">
          <button class="m3-fab-menu__item" type="button" role="menuitem" id="item-a">${icon("link", "m3-icon m3-fab-menu__item-icon")}<span class="m3-fab-menu__label">Copiar enlace</span></button>
          <button class="m3-fab-menu__item" type="button" role="menuitem" id="item-b">${icon("mail", "m3-icon m3-fab-menu__item-icon")}<span class="m3-fab-menu__label">Correo</span></button>
        </div>
        <button id="trigger" class="m3-fab-menu__trigger" type="button" aria-label="Compartir" aria-haspopup="menu" aria-expanded="false">${icon("add", "m3-icon m3-fab-menu__trigger-icon")}</button>
      </div>
    </div>
    <button id="show" type="button">Mostrar</button>
    `,
    { width: 600, height: 400, bodyStyle: "margin: 0;" },
  );

  const hidden = await page.evaluate(async () => {
    const { initFabMenus } = await import("/src/behaviors/fab-menu.js");
    const [menu] = initFabMenus();
    window.__menu = menu;
    menu.open();
    const root = document.getElementById("menu");
    return {
      isOpen: menu.isOpen,
      below: root.classList.contains("m3-fab-menu--below"),
      available: root.style.getPropertyValue(
        "--m3-fab-menu-available-block-size",
      ),
      expanded: document
        .getElementById("trigger")
        .getAttribute("aria-expanded"),
    };
  });
  assert.deepEqual(hidden, {
    isOpen: true,
    below: false,
    available: "",
    expanded: "true",
  });

  const shown = await page.evaluate(() => {
    document.getElementById("wrap").style.display = "block";
    const root = document.getElementById("menu");
    const list = document.querySelector(".m3-fab-menu__list");
    const rect = list.getBoundingClientRect();
    const style = getComputedStyle(list);
    return {
      below: root.classList.contains("m3-fab-menu--below"),
      available: root.style.getPropertyValue(
        "--m3-fab-menu-available-block-size",
      ),
      height: rect.height,
      maxBlockSize: style.maxBlockSize,
      visibility: style.visibility,
    };
  });
  assert.equal(shown.below, false);
  assert.equal(shown.available, "");
  assert.ok(shown.height > 100, `altura inesperada: ${shown.height}`);
  assert.notEqual(shown.maxBlockSize, "0px");
  assert.equal(shown.visibility, "visible");
});

test("FAB menu: anclaje fijo con FAB mediano/grande y márgenes 16/24", async (t) => {
  const page = await openFixture(
    t,
    `
    <div id="menu" class="m3-fab-menu m3-fab-menu--fixed m3-fab-menu--open">
      <div class="m3-fab-menu__list" role="menu" aria-label="Compartir">
        <button class="m3-fab-menu__item" type="button" role="menuitem">${icon("link", "m3-icon m3-fab-menu__item-icon")}<span class="m3-fab-menu__label">Copiar</span></button>
        <button class="m3-fab-menu__item" type="button" role="menuitem">${icon("mail", "m3-icon m3-fab-menu__item-icon")}<span class="m3-fab-menu__label">Correo</span></button>
      </div>
      <button id="trigger" class="m3-fab-menu__trigger" type="button" aria-label="Compartir" aria-haspopup="menu" aria-expanded="true">${icon("add", "m3-icon m3-fab-menu__trigger-icon")}</button>
    </div>
    `,
    { width: 900, height: 700, bodyStyle: "margin: 0;" },
  );

  const geometry = () =>
    page.evaluate(() => {
      const trigger = document
        .getElementById("trigger")
        .getBoundingClientRect();
      const list = document.querySelector(".m3-fab-menu__list").getBoundingClientRect();
      const lastItem = document
        .querySelector(".m3-fab-menu__item:last-child")
        .getBoundingClientRect();
      return {
        right: trigger.right,
        bottom: trigger.bottom,
        gap: trigger.top - lastItem.bottom,
        listBottom: list.bottom,
        triggerTop: trigger.top,
      };
    });

  let state = await geometry();
  assert.ok(Math.abs(state.right - (900 - 16)) <= 1);
  assert.ok(Math.abs(state.bottom - (700 - 16)) <= 1);
  assert.ok(Math.abs(state.gap - 8) <= 1);

  await page.evaluate(() => document.getElementById("menu").classList.add("m3-fab-menu--fab-medium"));
  state = await geometry();
  assert.ok(Math.abs(state.right - (900 - 16)) <= 1);
  assert.ok(Math.abs(state.bottom - (700 - (16 + 80 - 56))) <= 1);

  await page.evaluate(() => {
    const menu = document.getElementById("menu");
    menu.classList.remove("m3-fab-menu--fab-medium");
    menu.classList.add("m3-fab-menu--fab-large");
  });
  state = await geometry();
  assert.ok(Math.abs(state.bottom - (700 - (16 + 96 - 56))) <= 1);

  await page.setViewportSize({ width: 1300, height: 700 });
  state = await geometry();
  assert.ok(Math.abs(state.right - (1300 - 24)) <= 1);
  assert.ok(Math.abs(state.bottom - (700 - (24 + 96 - 56))) <= 1);

  await page.evaluate(() => {
    const menu = document.getElementById("menu");
    menu.classList.remove("m3-fab-menu--fab-large");
    menu.classList.add("m3-fab-menu--fab-medium");
  });
  state = await geometry();
  assert.ok(Math.abs(state.right - (1300 - 24)) <= 1);
  assert.ok(Math.abs(state.bottom - (700 - (24 + 80 - 56))) <= 1);
});

test("FAB menu behavior: alto disponible acota y voltea la lista en ventanas bajas", async (t) => {
  const items = Array.from(
    { length: 6 },
    (_, index) =>
      `<button class="m3-fab-menu__item" type="button" role="menuitem">${icon("link", "m3-icon m3-fab-menu__item-icon")}<span class="m3-fab-menu__label">Acción ${index + 1}</span></button>`,
  ).join("");

  const page = await openFixture(
    t,
    `
    <div id="menu" class="m3-fab-menu" data-fab-menu style="position: fixed; inset-block-start: 150px; inset-inline-end: 16px">
      <div class="m3-fab-menu__list" role="menu" aria-label="Seis acciones">${items}</div>
      <button id="trigger" class="m3-fab-menu__trigger" type="button" aria-label="Seis acciones" aria-haspopup="menu" aria-expanded="false">${icon("add", "m3-icon m3-fab-menu__trigger-icon")}</button>
    </div>
    `,
    { width: 600, height: 400, bodyStyle: "margin: 0;" },
  );

  await page.evaluate(async () => {
    const { initFabMenus } = await import("/src/behaviors/fab-menu.js");
    const [menu] = initFabMenus();
    window.__menu = menu;
  });
  await page.click("#trigger");

  const below = await page.evaluate(() => {
    const menu = document.getElementById("menu");
    const list = document.querySelector(".m3-fab-menu__list");
    const trigger = document.getElementById("trigger").getBoundingClientRect();
    const rect = list.getBoundingClientRect();
    const style = getComputedStyle(list);
    return {
      below: menu.classList.contains("m3-fab-menu--below"),
      available: menu.style.getPropertyValue("--m3-fab-menu-available-block-size"),
      top: rect.top,
      bottom: rect.bottom,
      height: rect.height,
      triggerBottom: trigger.bottom,
      overflow: style.overflowBlock,
      scrollable: list.scrollHeight > list.clientHeight,
    };
  });
  assert.equal(below.below, true);
  assert.equal(below.available, "186px");
  assert.ok(below.top >= below.triggerBottom - 1);
  assert.ok(below.bottom <= 400 - 8 + 1);
  assert.ok(below.height <= 187);
  assert.equal(below.overflow, "auto");
  assert.equal(below.scrollable, true);

  const above = await page.evaluate(() => {
    const menu = window.__menu;
    menu.close();
    const root = document.getElementById("menu");
    root.style.insetBlockStart = "220px";
    menu.open();
    const list = document.querySelector(".m3-fab-menu__list");
    const trigger = document.getElementById("trigger").getBoundingClientRect();
    const rect = list.getBoundingClientRect();
    return {
      below: root.classList.contains("m3-fab-menu--below"),
      available: root.style.getPropertyValue("--m3-fab-menu-available-block-size"),
      top: rect.top,
      bottom: rect.bottom,
      height: rect.height,
      triggerTop: trigger.top,
    };
  });
  assert.equal(above.below, false);
  assert.equal(above.available, "212px");
  assert.ok(above.top >= 8 - 1);
  assert.ok(above.bottom <= above.triggerTop + 1);
  assert.ok(above.height <= 213);

  const destroyed = await page.evaluate(() => {
    const menu = window.__menu;
    const root = document.getElementById("menu");
    menu.destroy();
    return {
      available: root.style.getPropertyValue("--m3-fab-menu-available-block-size"),
      below: root.classList.contains("m3-fab-menu--below"),
      open: root.classList.contains("m3-fab-menu--open"),
      expanded: document
        .getElementById("trigger")
        .getAttribute("aria-expanded"),
    };
  });
  assert.deepEqual(destroyed, {
    available: "",
    below: false,
    open: false,
    expanded: "false",
  });
});

test("FAB menu dentro de bottom sheet: Escape cierra solo el menú y el scope raíz inicializa", async (t) => {
  const page = await openFixture(
    t,
    `
    <button id="open-sheet" type="button">Abrir hoja</button>
    <div class="m3-bottom-sheet-container" id="sheet" data-bottom-sheet>
      <div class="m3-bottom-sheet__scrim" data-bottom-sheet-scrim aria-hidden="true"></div>
      <div class="m3-bottom-sheet m3-bottom-sheet--modal" role="dialog" aria-modal="true" aria-labelledby="sheet-title" tabindex="-1">
        <button class="m3-bottom-sheet__handle" type="button" data-bottom-sheet-handle aria-label="Cambiar altura" aria-expanded="false">
          <span class="m3-bottom-sheet__handle-bar"></span>
        </button>
        <div class="m3-bottom-sheet__header">
          <h2 class="m3-bottom-sheet__headline" id="sheet-title">Acciones</h2>
          <button class="m3-bottom-sheet__close" type="button" data-bottom-sheet-close aria-label="Cerrar">${icon("close")}</button>
        </div>
        <div class="m3-bottom-sheet__content" style="min-block-size: 320px">
          <div class="m3-fab-menu" data-fab-menu id="fab-menu">
            <div class="m3-fab-menu__list" role="menu">
              <button class="m3-fab-menu__item" type="button" role="menuitem" data-value="a" id="nested-item-a">${icon("link", "m3-icon m3-fab-menu__item-icon")}<span class="m3-fab-menu__label">A</span></button>
              <button class="m3-fab-menu__item" type="button" role="menuitem" data-value="b" id="nested-item-b">${icon("mail", "m3-icon m3-fab-menu__item-icon")}<span class="m3-fab-menu__label">B</span></button>
            </div>
            <button class="m3-fab-menu__trigger" type="button" id="nested-trigger" aria-label="Acciones de la hoja" aria-haspopup="menu" aria-expanded="false">${icon("add", "m3-icon m3-fab-menu__trigger-icon")}</button>
          </div>
          <button id="sheet-action" type="button">Acción</button>
        </div>
      </div>
    </div>
    `,
    { width: 900, height: 700, bodyStyle: "margin: 24px;" },
  );
  const before = await page.evaluate(async () => {
    const [{ initBottomSheet }, { initFabMenu, initFabMenus }] =
      await Promise.all([
        import("/src/behaviors/bottom-sheet.js"),
        import("/src/behaviors/fab-menu.js"),
      ]);
    const sheet = initBottomSheet(document.getElementById("sheet"));
    const menu = initFabMenu(document.getElementById("fab-menu"));
    window.__nestedSheet = sheet;
    window.__nestedMenu = menu;
    const scoped = initFabMenus(document.getElementById("fab-menu"));
    sheet.open(document.getElementById("open-sheet"));
    document.getElementById("nested-trigger").click();
    return {
      sheetOpen: sheet.isOpen,
      menuOpen: menu.isOpen,
      active: document.activeElement?.id,
      scopeCount: scoped.length,
      sameScope: scoped[0] === menu,
    };
  });
  assert.deepEqual(before, {
    sheetOpen: true,
    menuOpen: true,
    active: "nested-item-a",
    scopeCount: 1,
    sameScope: true,
  });

  await page.keyboard.press("Escape");
  const afterMenuEscape = await page.evaluate(() => ({
    sheetOpen: window.__nestedSheet.isOpen,
    menuOpen: window.__nestedMenu.isOpen,
    active: document.activeElement?.id,
  }));
  assert.deepEqual(afterMenuEscape, {
    sheetOpen: true,
    menuOpen: false,
    active: "nested-trigger",
  });

  await page.keyboard.press("Escape");
  const afterSheetEscape = await page.evaluate(() => ({
    sheetOpen: window.__nestedSheet.isOpen,
    menuOpen: window.__nestedMenu.isOpen,
  }));
  assert.deepEqual(afterSheetEscape, { sheetOpen: false, menuOpen: false });
});

test("FAB menu dentro de dialog modal: flechas, Escape y valor sin data-value", async (t) => {
  const page = await openFixture(
    t,
    `
    <dialog id="lower-dialog" aria-label="Diálogo inferior"><p>Inferior</p></dialog>
    <dialog id="host-dialog" aria-label="Diálogo anfitrión" style="padding: 120px">
      <div class="m3-fab-menu" data-fab-menu id="dlg-menu">
        <div class="m3-fab-menu__list" role="menu">
          <button class="m3-fab-menu__item" type="button" role="menuitem" id="dlg-item-a">${icon("link", "m3-icon m3-fab-menu__item-icon")}<span class="m3-fab-menu__label">Copiar enlace</span></button>
          <button class="m3-fab-menu__item" type="button" role="menuitem" id="dlg-item-b">${icon("mail", "m3-icon m3-fab-menu__item-icon")}<span class="m3-fab-menu__label">Enviar por correo</span></button>
        </div>
        <button class="m3-fab-menu__trigger" type="button" id="dlg-trigger" aria-label="Acciones" aria-haspopup="menu" aria-expanded="false">${icon("add", "m3-icon m3-fab-menu__trigger-icon")}</button>
      </div>
    </dialog>
    `,
    { width: 900, height: 700, bodyStyle: "margin: 20px;" },
  );
  const setup = await page.evaluate(async () => {
    const lower = document.getElementById("lower-dialog");
    lower.showModal();
    const dialog = document.getElementById("host-dialog");
    dialog.showModal();
    const { initFabMenu } = await import("/src/behaviors/fab-menu.js");
    const menu = initFabMenu(document.getElementById("dlg-menu"));
    window.__dlgHost = dialog;
    window.__dlgLower = lower;
    window.__dlgMenu = menu;
    window.__dlgValues = [];
    document
      .getElementById("dlg-menu")
      .addEventListener("fab-menu:select", (event) => {
        window.__dlgValues.push(event.detail.value);
      });
    document.getElementById("dlg-trigger").click();
    return {
      dialogOpen: dialog.open,
      lowerOpen: lower.open,
      menuOpen: menu.isOpen,
      active: document.activeElement?.id,
    };
  });
  assert.deepEqual(setup, {
    dialogOpen: true,
    lowerOpen: true,
    menuOpen: true,
    active: "dlg-item-a",
  });

  await page.keyboard.press("ArrowDown");
  const afterArrow = await page.evaluate(() => document.activeElement?.id);
  assert.equal(afterArrow, "dlg-item-b");
  await page.keyboard.press("Home");
  assert.equal(
    await page.evaluate(() => document.activeElement?.id),
    "dlg-item-a",
  );

  await page.keyboard.press("Enter");
  const selected = await page.evaluate(() => ({
    menuOpen: window.__dlgMenu.isOpen,
    dialogOpen: window.__dlgHost.open,
    active: document.activeElement?.id,
    values: window.__dlgValues,
  }));
  assert.deepEqual(selected, {
    menuOpen: false,
    dialogOpen: true,
    active: "dlg-trigger",
    values: ["Copiar enlace"],
  });

  await page.click("#dlg-trigger");
  assert.equal(await page.evaluate(() => window.__dlgMenu.isOpen), true);
  await page.keyboard.press("Escape");
  const afterMenuEscape = await page.evaluate(() => ({
    menuOpen: window.__dlgMenu.isOpen,
    dialogOpen: window.__dlgHost.open,
    active: document.activeElement?.id,
  }));
  assert.deepEqual(afterMenuEscape, {
    menuOpen: false,
    dialogOpen: true,
    active: "dlg-trigger",
  });

  await page.keyboard.press("Escape");
  assert.equal(
    await page.evaluate(() => window.__dlgHost.open),
    false,
  );
});
