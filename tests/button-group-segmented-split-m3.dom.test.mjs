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

async function openFixture(t, body, { manual = true } = {}) {
  const context = await browser.newContext({
    viewport: { width: 900, height: 700 },
  });
  t.after(() => context.close());
  const page = await context.newPage();
  if (manual) {
    await page.addInitScript(() => {
      window.__M3_MANUAL_INIT__ = true;
    });
  }
  const route = `/__bgss-fixture-${fixtureId++}.html`;
  fixtures.set(
    route,
    `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <link rel="stylesheet" href="/src/index.css" />
    <style>
      *, *::before, *::after {
        transition: none !important;
        animation: none !important;
      }
      body { margin: 120px; }
    </style>
  </head>
  <body>${body}</body>
</html>`,
  );
  await page.goto(`${base}${route}`, { waitUntil: "load" });
  return page;
}

test("DOM: button group roving, flechas, Home/End, Espacio y destroy", async (t) => {
  const page = await openFixture(
    t,
    `<div id="group" class="m3-button-group m3-button-group--connected"
        role="group" aria-label="Prueba" data-m3-button-group data-select="single">
      <button class="m3-button m3-button--tonal" type="button" aria-pressed="true"><span class="m3-button__label">Uno</span></button>
      <button class="m3-button m3-button--tonal" type="button" disabled><span class="m3-button__label">Dos</span></button>
      <button class="m3-button m3-button--tonal" type="button" aria-pressed="false"><span class="m3-button__label">Tres</span></button>
      <button class="m3-button m3-button--tonal" type="button" aria-pressed="false"><span class="m3-button__label">Cuatro</span></button>
    </div>`,
  );
  const initial = await page.evaluate(async () => {
    const mod = await import("/src/behaviors/button-group.js?m3dom=1");
    const root = document.getElementById("group");
    window.__bg = mod.initButtonGroup(root);
    const buttons = [...root.querySelectorAll(":scope > .m3-button")];
    return buttons.map((button) => button.getAttribute("tabindex"));
  });
  assert.deepEqual(initial, ["0", "-1", "-1", "-1"]);

  const buttons = page.locator("#group > .m3-button");
  await buttons.nth(0).focus();
  await page.keyboard.press("ArrowRight");
  assert.equal(await buttons.nth(2).evaluate((el) => el === document.activeElement), true);
  await page.keyboard.press("ArrowRight");
  assert.equal(await buttons.nth(3).evaluate((el) => el === document.activeElement), true);
  await page.keyboard.press("ArrowRight");
  assert.equal(await buttons.nth(0).evaluate((el) => el === document.activeElement), true);
  await page.keyboard.press("End");
  assert.equal(await buttons.nth(3).evaluate((el) => el === document.activeElement), true);
  await page.keyboard.press("Home");
  assert.equal(await buttons.nth(0).evaluate((el) => el === document.activeElement), true);

  const tabs = await buttons.evaluateAll((nodes) =>
    nodes.map((node) => node.getAttribute("tabindex")),
  );
  assert.deepEqual(tabs, ["0", "-1", "-1", "-1"]);

  await buttons.nth(2).focus();
  await page.keyboard.press("Space");
  assert.equal(await buttons.nth(2).getAttribute("aria-pressed"), "true");
  assert.equal(await buttons.nth(0).getAttribute("aria-pressed"), "false");

  await page.evaluate(() => {
    document.getElementById("group").dir = "rtl";
  });
  await buttons.nth(0).focus();
  await page.keyboard.press("ArrowLeft");
  assert.equal(await buttons.nth(2).evaluate((el) => el === document.activeElement), true);

  const restored = await page.evaluate(() => {
    window.__bg.destroy();
    return [...document.querySelectorAll("#group > .m3-button")].map((button) =>
      button.getAttribute("tabindex"),
    );
  });
  assert.deepEqual(restored, [null, null, null, null]);
});

test("DOM: overflow refleja la selección en el menú y la actualiza", async (t) => {
  const page = await openFixture(
    t,
    `<div style="inline-size: 230px">
      <div id="group" class="m3-button-group m3-button-group--connected"
           role="group" aria-label="Acciones" data-m3-button-group
           data-overflow="auto" data-select="multiple">
        <button class="m3-button m3-button--tonal" type="button" aria-pressed="false"><span class="m3-button__label">Compartir</span></button>
        <button class="m3-button m3-button--tonal" type="button" aria-pressed="false"><span class="m3-button__label">Editar</span></button>
        <button class="m3-button m3-button--tonal" type="button" aria-pressed="false"><span class="m3-button__label">Mover</span></button>
        <button class="m3-button m3-button--tonal" type="button" aria-pressed="false"><span class="m3-button__label">Copiar</span></button>
        <button class="m3-button m3-button--tonal" type="button" aria-pressed="true"><span class="m3-button__label">Archivar</span></button>
      </div>
    </div>`,
  );
  await page.evaluate(async () => {
    const mod = await import("/src/behaviors/button-group.js?m3dom=2");
    window.__bg = mod.initButtonGroup(document.getElementById("group"));
  });
  await page.waitForFunction(
    () =>
      document.querySelectorAll("#group .m3-button-group__item--overflowed")
        .length > 0,
  );
  const state = await page.evaluate(() => {
    const items = [...document.querySelectorAll("#group .m3-menu .m3-menu__item")];
    const item = items.find((candidate) =>
      candidate.textContent.includes("Archivar"),
    );
    const source = [...document.querySelectorAll("#group > .m3-button")].find(
      (button) => button.textContent.includes("Archivar"),
    );
    const before = {
      hidden: source.classList.contains("m3-button-group__item--overflowed"),
      role: item.getAttribute("role"),
      checked: item.getAttribute("aria-checked"),
    };
    item.click();
    return {
      before,
      after: {
        pressed: source.getAttribute("aria-pressed"),
        checked: item.getAttribute("aria-checked"),
      },
    };
  });
  assert.deepEqual(state.before, {
    hidden: true,
    role: "menuitemcheckbox",
    checked: "true",
  });
  assert.deepEqual(state.after, { pressed: "false", checked: "false" });
  await page.evaluate(() => window.__bg.destroy());
});

test("DOM: overflow mide anchos intrínsecos a 330 px sin encoger ni partir etiquetas", async (t) => {
  const page = await openFixture(
    t,
    `<div style="inline-size: 330px">
      <div id="group-wide" class="m3-button-group m3-button-group--connected"
           role="group" aria-label="Acciones" data-m3-button-group
           data-overflow="auto" data-select="multiple">
        <button class="m3-button m3-button--tonal" type="button" aria-pressed="false"><span class="m3-button__label">Compartir</span></button>
        <button class="m3-button m3-button--tonal" type="button" aria-pressed="false"><span class="m3-button__label">Editar</span></button>
        <button class="m3-button m3-button--tonal" type="button" aria-pressed="false"><span class="m3-button__label">Mover</span></button>
        <button class="m3-button m3-button--tonal" type="button" aria-pressed="false"><span class="m3-button__label">Copiar</span></button>
        <button class="m3-button m3-button--tonal" type="button" aria-pressed="true"><span class="m3-button__label">Archivar</span></button>
      </div>
    </div>`,
  );
  await page.evaluate(async () => {
    const mod = await import("/src/behaviors/button-group.js?m3dom=wide");
    window.__bgWide = mod.initButtonGroup(document.getElementById("group-wide"));
  });
  await page.waitForFunction(
    () =>
      document.querySelectorAll("#group-wide .m3-button-group__item--overflowed")
        .length > 0,
  );
  const state = await page.evaluate(() => {
    const root = document.getElementById("group-wide");
    const overflow = root.querySelector(".m3-button-group__overflow");
    const visible = [...root.querySelectorAll(":scope > .m3-button")].filter(
      (button) => !button.classList.contains("m3-button-group__item--overflowed"),
    );
    const menuItems = [...root.querySelectorAll(".m3-menu .m3-menu__item")].map(
      (item) => item.textContent.trim(),
    );
    return {
      overflowHidden: overflow.hidden,
      overflowed: root.querySelectorAll(".m3-button-group__item--overflowed")
        .length,
      visibleHeights: visible.map(
        (button) => Math.round(button.getBoundingClientRect().height),
      ),
      visibleLabelsOneLine: visible.every((button) => {
        const label = button.querySelector(".m3-button__label");
        return label.getBoundingClientRect().height <= 20;
      }),
      menuItems,
    };
  });
  assert.equal(state.overflowHidden, false);
  assert.ok(state.overflowed > 0, "debe ocultar al menos un botón");
  assert.ok(state.visibleHeights.length > 0);
  assert.ok(
    state.visibleHeights.every((height) => height === 40),
    `alturas visibles: ${state.visibleHeights.join(",")}`,
  );
  assert.equal(state.visibleLabelsOneLine, true);
  assert.ok(state.menuItems.length === state.overflowed);
  await page.evaluate(() => window.__bgWide.destroy());
});

test("DOM: data-auto-lines marca extremos de cada fila y reacciona al ancho", async (t) => {
  const page = await openFixture(
    t,
    `<div id="frame" style="inline-size: 260px">
      <div id="group" class="m3-button-group m3-button-group--connected"
           role="group" aria-label="Filas" data-m3-button-group data-auto-lines>
        ${[1, 2, 3, 4, 5]
          .map(
            (n) =>
              `<button class="m3-button m3-button--outlined" type="button" style="inline-size:120px"><span class="m3-button__label">${n}</span></button>`,
          )
          .join("")}
      </div>
    </div>`,
  );
  await page.evaluate(async () => {
    const mod = await import("/src/behaviors/button-group.js?m3dom=3");
    window.__bg = mod.initButtonGroup(document.getElementById("group"));
  });
  await page.waitForFunction(() => document.querySelectorAll("#group > .m3-button").length === 5);
  const read = () =>
    page.evaluate(() =>
      [...document.querySelectorAll("#group > .m3-button")].map((button) => ({
        start: button.classList.contains("m3-button-group__item--line-start"),
        end: button.classList.contains("m3-button-group__item--line-end"),
      })),
    );
  await page.waitForFunction(() => {
    const buttons = [...document.querySelectorAll("#group > .m3-button")];
    return buttons[1]?.classList.contains("m3-button-group__item--line-end");
  });
  assert.deepEqual(await read(), [
    { start: true, end: false },
    { start: false, end: true },
    { start: true, end: false },
    { start: false, end: true },
    { start: true, end: true },
  ]);
  await page.evaluate(() => {
    document.getElementById("frame").style.inlineSize = "700px";
  });
  await page.waitForFunction(() => {
    const last = document.querySelector("#group > .m3-button:last-child");
    return (
      last.classList.contains("m3-button-group__item--line-end") &&
      !last.classList.contains("m3-button-group__item--line-start")
    );
  });
  assert.deepEqual(await read(), [
    { start: true, end: false },
    { start: false, end: false },
    { start: false, end: false },
    { start: false, end: false },
    { start: false, end: true },
  ]);
  const restored = await page.evaluate(() => {
    window.__bg.destroy();
    return [...document.querySelectorAll("#group > .m3-button")].map(
      (button) =>
        button.classList.contains("m3-button-group__item--line-start") ||
        button.classList.contains("m3-button-group__item--line-end"),
    );
  });
  assert.deepEqual(restored, [false, false, false, false, false]);
});

test("DOM: segmented enfoca primero el primer segmento aunque otro esté seleccionado", async (t) => {
  const page = await openFixture(
    t,
    `<div id="group" class="m3-segmented-button" role="group" aria-label="Ordenar por">
      <button class="m3-segmented-button__segment" type="button" aria-pressed="false">Relevancia</button>
      <button class="m3-segmented-button__segment" type="button" aria-pressed="true">Distancia</button>
      <button class="m3-segmented-button__segment" type="button" aria-pressed="false">Precio</button>
    </div>`,
  );
  const result = await page.evaluate(async () => {
    const mod = await import("/src/behaviors/segmented-button.js?m3dom=1");
    const root = document.getElementById("group");
    const ctrl = mod.initSegmentedButton(root);
    const segments = [...root.querySelectorAll(".m3-segmented-button__segment")];
    const initial = segments.map((segment) => segment.getAttribute("tabindex"));
    segments[0].focus();
    segments[0].dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowRight",
        bubbles: true,
        cancelable: true,
      }),
    );
    const afterArrow = {
      focus: document.activeElement?.textContent,
      pressed: segments.map((segment) =>
        segment.getAttribute("aria-pressed"),
      ),
    };
    ctrl.destroy();
    return { initial, afterArrow };
  });
  assert.deepEqual(result.initial, ["0", "-1", "-1"]);
  assert.deepEqual(result.afterArrow, {
    focus: "Distancia",
    pressed: ["false", "true", "false"],
  });
});

test("DOM: button group connected cuadrado e icon buttons comparten radios", async (t) => {
  const page = await openFixture(
    t,
    `<div id="square" class="m3-button-group m3-button-group--connected" role="group" aria-label="Cuadrado">
      <button class="m3-button m3-button--filled m3-button--square m3-button--sm" type="button"><span class="m3-button__label">A</span></button>
      <button class="m3-button m3-button--filled m3-button--square m3-button--sm" type="button"><span class="m3-button__label">B</span></button>
    </div>
    <div id="icons" class="m3-button-group m3-button-group--connected" role="group" aria-label="Iconos" style="margin-top: 24px">
      <button class="m3-icon-button m3-icon-button--filled" type="button" aria-label="A"><span class="m3-icon" aria-hidden="true">star</span></button>
      <button class="m3-icon-button m3-icon-button--filled" type="button" aria-label="B"><span class="m3-icon" aria-hidden="true">star</span></button>
    </div>`,
  );
  const state = await page.evaluate(() => {
    const square = [...document.querySelectorAll("#square > .m3-button")];
    const icons = [...document.querySelectorAll("#icons > .m3-icon-button")];
    const sqStyles = square.map((button) => getComputedStyle(button));
    const icStyles = icons.map((button) => getComputedStyle(button));
    return {
      square: sqStyles.map((style) => ({
        start: style.borderStartStartRadius,
        end: style.borderStartEndRadius,
      })),
      icons: icStyles.map((style) => ({
        start: style.borderStartStartRadius,
        end: style.borderStartEndRadius,
        width: style.width,
      })),
      iconRect: icons[0].getBoundingClientRect().width,
    };
  });
  assert.deepEqual(state.square, [
    { start: "4px", end: "4px" },
    { start: "4px", end: "4px" },
  ]);
  assert.deepEqual(state.icons, [
    { start: "20px", end: "8px", width: "48px" },
    { start: "8px", end: "20px", width: "48px" },
  ]);
  assert.equal(state.iconRect, 48);
});

test("DOM: split button foco morpha la esquina interior y el principal llega a 48", async (t) => {
  const page = await openFixture(
    t,
    `<div id="split" class="m3-split-button m3-split-button--filled m3-split-button--sm" role="group">
      <button class="m3-button m3-split-button__main" type="button"><span class="m3-button__label">A</span></button>
      <button class="m3-split-button__toggle" type="button" aria-label="Más opciones"><span class="m3-icon" aria-hidden="true">expand_more</span></button>
    </div>`,
  );
  const read = () =>
    page.evaluate(() => {
      const main = document.querySelector(".m3-split-button__main");
      const toggle = document.querySelector(".m3-split-button__toggle");
      const mainStyle = getComputedStyle(main);
      const toggleStyle = getComputedStyle(toggle);
      const mainBox = main.getBoundingClientRect();
      const toggleBox = toggle.getBoundingClientRect();
      const centerX = mainBox.left + mainBox.width / 2;
      const toggleX = toggleBox.left + toggleBox.width / 2;
      const hit = (x, y) => {
        const target = document.elementFromPoint(x, y);
        return target === main || main.contains(target)
          ? "main"
          : target === toggle || toggle.contains(target)
            ? "toggle"
            : "other";
      };
      return {
        mainWidth: mainBox.width,
        mainInner: mainStyle.borderStartEndRadius,
        mainOuter: mainStyle.borderStartStartRadius,
        toggleInner: toggleStyle.borderStartStartRadius,
        toggleOuter: toggleStyle.borderStartEndRadius,
        mainAbove: hit(centerX, mainBox.top - 6),
        toggleBelow: hit(toggleX, toggleBox.bottom + 6),
      };
    });
  const rest = await read();
  assert.equal(rest.mainWidth >= 48, true);
  assert.equal(rest.mainInner, "4px");
  assert.equal(rest.mainOuter, "16px");
  assert.equal(rest.toggleInner, "4px");
  assert.equal(rest.toggleOuter, "16px");
  assert.equal(rest.mainAbove, "main");
  assert.equal(rest.toggleBelow, "toggle");

  await page.keyboard.press("Tab");
  const focusedMain = await read();
  assert.equal(focusedMain.mainInner, "8px");
  assert.equal(focusedMain.mainOuter, "16px");
  await page.keyboard.press("Tab");
  const focusedToggle = await read();
  assert.equal(focusedToggle.mainInner, "4px");
  assert.equal(focusedToggle.toggleInner, "8px");
  assert.equal(focusedToggle.toggleOuter, "16px");
});

test("DOM: split elevated sube de elevación en hover", async (t) => {
  const page = await openFixture(
    t,
    `<div class="m3-split-button m3-split-button--elevated" role="group">
      <button class="m3-button m3-split-button__main" type="button"><span class="m3-button__label">Responder</span></button>
      <button class="m3-split-button__toggle" type="button" aria-label="Más opciones"><span class="m3-icon" aria-hidden="true">expand_more</span></button>
    </div>`,
  );
  const shadow = () =>
    page.evaluate(() => {
      const main = document.querySelector(".m3-split-button__main");
      const toggle = document.querySelector(".m3-split-button__toggle");
      return {
        main: getComputedStyle(main).boxShadow,
        toggle: getComputedStyle(toggle).boxShadow,
      };
    });
  const before = await shadow();
  await page.hover(".m3-split-button__main");
  const mainHover = await shadow();
  assert.notEqual(mainHover.main, before.main);
  assert.equal(mainHover.toggle, before.toggle);
  await page.hover(".m3-split-button__toggle");
  const toggleHover = await shadow();
  assert.notEqual(toggleHover.toggle, before.toggle);
  assert.notEqual(toggleHover.toggle, "none");
});

test("DOM: overflow sincroniza aria-checked sin data-select y ante cambios externos", async (t) => {
  const page = await openFixture(
    t,
    `<div style="inline-size: 230px">
      <div id="group" class="m3-button-group m3-button-group--connected"
           role="group" aria-label="Acciones" data-m3-button-group
           data-overflow="auto">
        <button class="m3-button m3-button--tonal" type="button" aria-pressed="false"><span class="m3-button__label">Compartir</span></button>
        <button class="m3-button m3-button--tonal" type="button" aria-pressed="false"><span class="m3-button__label">Editar</span></button>
        <button class="m3-button m3-button--tonal" type="button" aria-pressed="false"><span class="m3-button__label">Mover</span></button>
        <button class="m3-button m3-button--tonal" type="button" aria-pressed="false"><span class="m3-button__label">Copiar</span></button>
        <button class="m3-button m3-button--tonal" type="button" aria-pressed="false"><span class="m3-button__label">Archivar</span></button>
      </div>
    </div>`,
  );
  const initial = await page.evaluate(async () => {
    const mod = await import("/src/behaviors/button-group.js?m3dom=4");
    const root = document.getElementById("group");
    const source = [...root.querySelectorAll(":scope > .m3-button")].at(-1);
    /* Consumidor sin data-select: mantiene aria-pressed en su click. */
    source.addEventListener("click", () => {
      source.setAttribute(
        "aria-pressed",
        source.getAttribute("aria-pressed") === "true" ? "false" : "true",
      );
    });
    window.__bg = mod.initButtonGroup(root);
    return source.getAttribute("aria-pressed");
  });
  assert.equal(initial, "false");
  await page.waitForFunction(
    () =>
      document.querySelectorAll("#group .m3-button-group__item--overflowed")
        .length > 0,
  );
  const state = await page.evaluate(() => {
    const item = [...document.querySelectorAll("#group .m3-menu .m3-menu__item")].find(
      (candidate) => candidate.textContent.includes("Archivar"),
    );
    const source = [...document.querySelectorAll("#group > .m3-button")].at(-1);
    const before = {
      role: item.getAttribute("role"),
      checked: item.getAttribute("aria-checked"),
    };
    item.click();
    const afterClick = {
      pressed: source.getAttribute("aria-pressed"),
      checked: item.getAttribute("aria-checked"),
    };
    source.setAttribute("aria-pressed", "false");
    return { before, afterClick };
  });
  assert.deepEqual(state.before, {
    role: "menuitemcheckbox",
    checked: "false",
  });
  assert.deepEqual(state.afterClick, { pressed: "true", checked: "true" });
  await page.waitForFunction(() => {
    const item = [...document.querySelectorAll("#group .m3-menu .m3-menu__item")].find(
      (candidate) => candidate.textContent.includes("Archivar"),
    );
    return item?.getAttribute("aria-checked") === "false";
  });
  await page.evaluate(() => window.__bg.destroy());
});

test("DOM: roving mantiene una parada de Tab si el activo se deshabilita o se añade", async (t) => {
  const page = await openFixture(
    t,
    `<button id="before" type="button">Antes</button>
    <div id="group" class="m3-button-group" role="group" aria-label="Dinámico" data-m3-button-group>
      <button class="m3-button m3-button--tonal" type="button"><span class="m3-button__label">A</span></button>
      <button class="m3-button m3-button--tonal" type="button"><span class="m3-button__label">B</span></button>
      <button class="m3-button m3-button--tonal" type="button"><span class="m3-button__label">C</span></button>
      <button class="m3-button m3-button--tonal" type="button"><span class="m3-button__label">D</span></button>
    </div>
    <button id="after" type="button">Después</button>`,
  );
  await page.evaluate(async () => {
    const mod = await import("/src/behaviors/button-group.js?m3dom=5");
    window.__bg = mod.initButtonGroup(document.getElementById("group"));
  });
  const tabs = () =>
    page.evaluate(() =>
      [...document.querySelectorAll("#group > .m3-button")].map(
        (button) => button.getAttribute("tabindex"),
      ),
    );
  assert.deepEqual(await tabs(), ["0", "-1", "-1", "-1"]);

  await page.evaluate(() => {
    document.querySelector("#group > .m3-button").disabled = true;
  });
  await page.waitForFunction(
    () => document.querySelectorAll("#group > .m3-button")[1]?.tabIndex === 0,
  );
  assert.deepEqual(await tabs(), ["-1", "0", "-1", "-1"]);

  await page.locator("#before").focus();
  await page.keyboard.press("Tab");
  assert.equal(
    await page.evaluate(
      () =>
        document.activeElement ===
        document.querySelectorAll("#group > .m3-button")[1],
    ),
    true,
  );

  await page.evaluate(() => {
    document
      .querySelectorAll("#group > .m3-button")[1]
      .setAttribute("aria-disabled", "true");
  });
  await page.waitForFunction(
    () => document.querySelectorAll("#group > .m3-button")[2]?.tabIndex === 0,
  );
  await page.evaluate(() => {
    document.querySelectorAll("#group > .m3-button")[2].hidden = true;
  });
  await page.waitForFunction(
    () => document.querySelectorAll("#group > .m3-button")[3]?.tabIndex === 0,
  );
  await page.evaluate(() => {
    const group = document.getElementById("group");
    group.insertAdjacentHTML(
      "beforeend",
      `<button class="m3-button m3-button--tonal" type="button"><span class="m3-button__label">E</span></button>`,
    );
    const items = group.querySelectorAll(":scope > .m3-button");
    items[3].disabled = true;
  });
  await page.waitForFunction(
    () =>
      document.querySelectorAll("#group > .m3-button")[4]?.tabIndex === 0,
  );
  assert.deepEqual(await tabs(), ["-1", "-1", "-1", "-1", "0"]);

  const restored = await page.evaluate(() => {
    window.__bg.destroy();
    return [...document.querySelectorAll("#group > .m3-button")].map(
      (button) => button.getAttribute("tabindex"),
    );
  });
  assert.deepEqual(restored, [null, null, null, null, null]);
});

test("DOM: segmented foco secondary y estilos computados de aria-disabled", async (t) => {
  const page = await openFixture(
    t,
    `<div id="group" class="m3-segmented-button" role="group" aria-label="Estilos">
      <button class="m3-segmented-button__segment" type="button" aria-pressed="true">Sel</button>
      <button class="m3-segmented-button__segment" type="button" disabled aria-pressed="false">Dis</button>
      <button class="m3-segmented-button__segment" type="button" aria-disabled="true" aria-pressed="false">Aria</button>
      <button class="m3-segmented-button__segment" type="button" disabled aria-pressed="true">SelDis</button>
      <button class="m3-segmented-button__segment" type="button" aria-disabled="true" aria-pressed="true">SelAria</button>
    </div>`,
  );
  await page.keyboard.press("Tab");
  const result = await page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.color = "var(--md-sys-color-secondary)";
    document.body.append(probe);
    const secondary = getComputedStyle(probe).color;
    probe.remove();
    const segments = [
      ...document.querySelectorAll(".m3-segmented-button__segment"),
    ];
    const style = (index) => {
      const computed = getComputedStyle(segments[index]);
      return {
        color: computed.color,
        background: computed.backgroundColor,
        border: computed.borderColor,
        cursor: computed.cursor,
      };
    };
    const focused = getComputedStyle(segments[0]);
    return {
      focused: segments[0] === document.activeElement,
      outlineColor: focused.outlineColor,
      outlineWidth: focused.outlineWidth,
      outlineOffset: focused.outlineOffset,
      secondary,
      disabled: style(1),
      ariaDisabled: style(2),
      selectedDisabled: style(3),
      selectedAriaDisabled: style(4),
    };
  });
  assert.equal(result.focused, true);
  assert.equal(result.outlineColor, result.secondary);
  assert.equal(result.outlineWidth, "3px");
  assert.equal(result.outlineOffset, "2px");
  assert.deepEqual(result.ariaDisabled, result.disabled);
  assert.deepEqual(result.selectedAriaDisabled, result.selectedDisabled);
  assert.equal(result.disabled.cursor, "not-allowed");
  assert.equal(result.ariaDisabled.cursor, "not-allowed");
});

test("DOM: modificadores de teclado no mueven button group ni segmented", async (t) => {
  const page = await openFixture(
    t,
    `<div id="bg" class="m3-button-group m3-button-group--connected"
           role="group" aria-label="Acciones" data-m3-button-group data-select="single">
        <button class="m3-button m3-button--tonal" type="button" aria-pressed="true" id="bg-a">A</button>
        <button class="m3-button m3-button--tonal" type="button" aria-pressed="false" id="bg-b">B</button>
      </div>
      <div id="seg" class="m3-segmented-button" role="group" aria-label="Vista">
        <button class="m3-segmented-button__segment" type="button" aria-pressed="true" id="seg-x">X</button>
        <button class="m3-segmented-button__segment" type="button" aria-pressed="false" id="seg-y">Y</button>
      </div>`,
  );
  const result = await page.evaluate(async () => {
    const { initButtonGroup } = await import(
      "/src/behaviors/button-group.js?m3dom=mods"
    );
    const { initSegmentedButton } = await import(
      "/src/behaviors/segmented-button.js?m3dom=mods"
    );
    const bg = document.getElementById("bg");
    const seg = document.getElementById("seg");
    const bgController = initButtonGroup(bg);
    const segController = initSegmentedButton(seg);
    const fire = (target, key, mods = {}) => {
      const event = new KeyboardEvent("keydown", {
        key,
        bubbles: true,
        cancelable: true,
        ...mods,
      });
      target.dispatchEvent(event);
      return event.defaultPrevented;
    };
    document.getElementById("bg-a").focus();
    const bgAlt = {
      prevented: fire(document.getElementById("bg-a"), "ArrowRight", {
        altKey: true,
      }),
      active: document.activeElement?.id,
    };
    const bgCtrl = {
      prevented: fire(document.getElementById("bg-a"), "Home", {
        ctrlKey: true,
      }),
      active: document.activeElement?.id,
    };
    const bgNormal = fire(document.getElementById("bg-a"), "ArrowRight");
    const afterNormal = document.activeElement?.id;
    document.getElementById("seg-x").focus();
    const segCtrl = {
      prevented: fire(document.getElementById("seg-x"), "End", {
        ctrlKey: true,
      }),
      active: document.activeElement?.id,
    };
    const segMeta = {
      prevented: fire(document.getElementById("seg-x"), "ArrowRight", {
        metaKey: true,
      }),
      active: document.activeElement?.id,
    };
    const segNormal = fire(document.getElementById("seg-x"), "End");
    const segAfterNormal = document.activeElement?.id;
    bgController.destroy();
    segController.destroy();
    return {
      bgAlt,
      bgCtrl,
      bgNormal,
      afterNormal,
      segCtrl,
      segMeta,
      segNormal,
      segAfterNormal,
    };
  });
  assert.deepEqual(result, {
    bgAlt: { prevented: false, active: "bg-a" },
    bgCtrl: { prevented: false, active: "bg-a" },
    bgNormal: true,
    afterNormal: "bg-b",
    segCtrl: { prevented: false, active: "seg-x" },
    segMeta: { prevented: false, active: "seg-x" },
    segNormal: true,
    segAfterNormal: "seg-y",
  });
});

test("DOM: ButtonGroup.destroy es idempotente y conserva clases de auto-lines originales", async (t) => {
  const page = await openFixture(
    t,
    `<div id="bg-lines" class="m3-button-group m3-button-group--connected"
           role="group" aria-label="Líneas" data-m3-button-group data-auto-lines>
        <button class="m3-button m3-button--tonal m3-button-group__item--line-start" type="button">A</button>
        <button class="m3-button m3-button--tonal" type="button">B</button>
        <button class="m3-button m3-button--tonal m3-button-group__item--line-end" type="button">C</button>
      </div>`,
  );
  const result = await page.evaluate(async () => {
    const { initButtonGroup } = await import(
      "/src/behaviors/button-group.js?m3dom=dbl"
    );
    const root = document.getElementById("bg-lines");
    const controller = initButtonGroup(root);
    controller.destroy();
    controller.destroy();
    const buttons = [...root.querySelectorAll(":scope > .m3-button")];
    return buttons.map((button) => ({
      start: button.classList.contains("m3-button-group__item--line-start"),
      end: button.classList.contains("m3-button-group__item--line-end"),
    }));
  });
  assert.deepEqual(result, [
    { start: true, end: false },
    { start: false, end: false },
    { start: false, end: true },
  ]);
});
