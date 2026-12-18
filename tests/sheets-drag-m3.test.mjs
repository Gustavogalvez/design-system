import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";
import { chromium } from "@playwright/test";
import { createBrowserTest, hasChromium } from "./_chromium-test.mjs";

const browserTest = createBrowserTest(test);

const read = (file) =>
  readFileSyncCompat(file);

function readFileSyncCompat(file) {
  return readFile(new URL(`../${file}`, import.meta.url), "utf8");
}

const rootDir = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const sheetsCss = await read("src/components/bottom-sheet.css");
const sideCss = await read("src/components/side-sheet.css");
const handleCss = await read("src/components/drag-handle.css");
const bottomPreview = await read("preview/bottom-sheet.html");
const sidePreview = await read("preview/side-sheet.html");
const handlePreview = await read("preview/drag-handle.html");

test("bottom sheet: handle de 48 × 48, opacidad 0.4 y mínimo de 184", () => {
  assert.match(sheetsCss, /--m3-bottom-sheet-handle-area:\s*48px/);
  assert.match(sheetsCss, /--m3-bottom-sheet-handle-target:\s*48px/);
  assert.match(sheetsCss, /--m3-bottom-sheet-handle-opacity:\s*0\.4/);
  assert.match(sheetsCss, /--m3-bottom-sheet-min-block-size:\s*184px/);
  assert.match(
    sheetsCss,
    /\.m3-bottom-sheet__handle-bar\s*\{[^}]*background:\s*color-mix\(/s,
  );
  assert.match(
    sheetsCss,
    /\.m3-bottom-sheet__handle-bar\s*\{[^}]*var\(--m3-bottom-sheet-handle-opacity\)/s,
  );
  assert.match(
    sheetsCss,
    /@media \(forced-colors: active\)\s*\{[\s\S]*\.m3-bottom-sheet__handle-bar\s*\{[^}]*background:\s*CanvasText/s,
  );
});

test("bottom sheet: standard respeta 56 px laterales por encima de 640 px", () => {
  assert.match(
    sheetsCss,
    /@media \(width > 640px\)\s*\{[\s\S]*\.m3-bottom-sheet--standard\s*\{[^}]*max-block-size:\s*calc\(100dvh - 56px\)/s,
  );
  assert.match(
    sheetsCss,
    /--m3-bottom-sheet-handle-opacity:\s*0\.4/,
  );
  assert.match(
    sheetsCss,
    /@media \(prefers-contrast: more\)\s*\{[\s\S]*--m3-bottom-sheet-handle-opacity:\s*1/s,
  );
  assert.match(
    sheetsCss,
    /\.m3-bottom-sheet--standard\s*\{[^}]*max-block-size:\s*calc\(100dvh - 72px\)/s,
  );
  assert.match(
    sheetsCss,
    /@media \(width > 640px\)\s*\{[\s\S]*\.m3-bottom-sheet--standard\s*\{[^}]*max-inline-size:\s*min\([\s\S]*100dvw - 112px/s,
  );
});

test("bottom sheet: reduce movimiento y mantiene el arrastre sin transición", () => {
  assert.match(sheetsCss, /\.m3-bottom-sheet--modal\.m3-bottom-sheet--dragging\s*\{[^}]*transition:\s*none/s);
  assert.match(
    sheetsCss,
    /@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*\.m3-bottom-sheet--modal,[\s\S]*translate:\s*none/s,
  );
});

test("side sheet: variante detached con margen y radio de 16 px", () => {
  assert.match(sideCss, /--m3-side-sheet-detached-inset:\s*var\(--space-4\)/);
  assert.match(
    sideCss,
    /\.m3-side-sheet--detached\s*\{[^}]*margin:\s*var\(--m3-side-sheet-detached-inset\)/s,
  );
  assert.match(
    sideCss,
    /\.m3-side-sheet--detached\s*\{[^}]*border-radius:\s*var\(--md-sys-shape-corner-large\)/s,
  );
  assert.match(
    sideCss,
    /\.m3-side-sheet--detached\s*\{[^}]*block-size:\s*calc\(100% - 2 \* var\(--m3-side-sheet-detached-inset\)\)/s,
  );
  assert.match(
    sideCss,
    /\.m3-side-sheet--standard\.m3-side-sheet--detached\s*\{[^}]*--m3-side-sheet-divider:\s*0 0 0 1px var\(--md-sys-color-outline-variant\)/s,
  );
  assert.match(
    sideCss,
    /\.m3-side-sheet--modal\.m3-side-sheet--detached\s*\{[^}]*--m3-side-sheet-shift:\s*calc\(100% \+ var\(--m3-side-sheet-detached-inset\)\)/s,
  );
  assert.match(
    sideCss,
    /:dir\(rtl\) \.m3-side-sheet--modal\.m3-side-sheet--detached,[\s\S]*?--m3-side-sheet-shift:\s*calc\(-100% - var\(--m3-side-sheet-detached-inset\)\)/s,
  );
  assert.match(
    sideCss,
    /@media \(forced-colors: active\)\s*\{[\s\S]*\.m3-side-sheet--detached\s*\{[^}]*border:\s*1px solid CanvasText/s,
  );
});

test("inert del fondo: helper compartido exportado y usado por ambas hojas", async () => {
  const shared = await read("src/behaviors/_shared.js");
  const bottomJs = await read("src/behaviors/bottom-sheet.js");
  const sideJs = await read("src/behaviors/side-sheet.js");
  for (const name of [
    "retainInert",
    "releaseInert",
    "inertBackground",
    "releaseBackground",
  ]) {
    assert.match(shared, new RegExp(`export function ${name}\\(`));
  }
  assert.match(shared, /const inertCounts = new WeakMap\(\)/);
  assert.match(shared, /entry\.count \+= 1/);
  assert.match(shared, /entry\.count > 0/);
  assert.match(bottomJs, /inertBackground/);
  assert.match(sideJs, /inertBackground/);
  assert.doesNotMatch(bottomJs, /inertSibling/);
  assert.doesNotMatch(sideJs, /inertSibling/);
});

test("drag handle: comparte 32 × 4 y opacidad 0.4 con la hoja", () => {
  assert.match(handleCss, /--m3-drag-handle-width:\s*32px/);
  assert.match(handleCss, /--m3-drag-handle-height:\s*4px/);
  assert.match(handleCss, /--m3-drag-handle-margin:\s*22px/);
  assert.match(handleCss, /--m3-drag-handle-opacity:\s*0\.4/);
  assert.match(handleCss, /background:\s*color-mix\(/);
  assert.match(
    handleCss,
    /@media \(prefers-contrast: more\)\s*\{[\s\S]*--m3-drag-handle-opacity:\s*1/s,
  );
  assert.match(
    handleCss,
    /@media \(forced-colors: active\)\s*\{[\s\S]*\.m3-drag-handle\s*\{[^}]*background:\s*CanvasText/s,
  );
});

test("previews documentan detached, handle de 48 y cierre por arrastre", () => {
  assert.match(sidePreview, /m3-side-sheet--standard m3-side-sheet--detached/);
  assert.match(sidePreview, /m3-side-sheet--modal m3-side-sheet--detached/);
  assert.match(bottomPreview, /arrastr[^<]*hacia abajo|arrastrar[^<]*abajo/i);
  assert.match(handlePreview, /opacidad|40\s*%/i);
});

/* --- Comportamiento real en Chromium ------------------------------------- */

const fixtures = new Map();
let fixtureId = 0;
let server;
let browser;
let base;

const MIME = {
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
};

before(async () => {
  server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://127.0.0.1");
      if (fixtures.has(url.pathname)) {
        res.writeHead(200, { "content-type": MIME[".html"] ?? "text/html; charset=utf-8" });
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

async function openFixture(t, body) {
  const context = await browser.newContext({ viewport: { width: 900, height: 700 } });
  t.after(() => context.close());
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.__M3_MANUAL_INIT__ = true;
  });
  const route = `/__fixture-${fixtureId++}.html`;
  fixtures.set(
    route,
    `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <link rel="stylesheet" href="/src/index.css" />
  </head>
  <body>${body}</body>
</html>`,
  );
  await page.goto(`${base}${route}`, { waitUntil: "networkidle" });
  return page;
}

const BOTTOM_FIXTURE = `
  <button id="outside" type="button">Fuera</button>
  <main id="app">
    <button id="open-sheet" type="button">Abrir hoja</button>
    <p>Contenido de fondo</p>
  </main>
  <div class="m3-bottom-sheet-container" id="sheet" data-bottom-sheet>
    <div class="m3-bottom-sheet__scrim" data-bottom-sheet-scrim aria-hidden="true"></div>
    <div class="m3-bottom-sheet m3-bottom-sheet--modal" role="dialog"
         aria-modal="true" aria-labelledby="sheet-title" tabindex="-1">
      <button class="m3-bottom-sheet__handle" type="button"
              data-bottom-sheet-handle aria-label="Cambiar altura de la hoja"
              aria-expanded="false">
        <span class="m3-bottom-sheet__handle-bar"></span>
      </button>
      <div class="m3-bottom-sheet__header">
        <h2 class="m3-bottom-sheet__headline" id="sheet-title">Acciones</h2>
        <button class="m3-bottom-sheet__close" type="button"
                data-bottom-sheet-close aria-label="Cerrar">
          <span class="m3-icon" aria-hidden="true">close</span>
        </button>
      </div>
      <div class="m3-bottom-sheet__content" style="min-block-size: 600px">Contenido largo</div>
    </div>
  </div>
`;

browserTest("bottom sheet: el arrastre abajo desde la replegada cierra y devuelve foco", async (t) => {
  const page = await openFixture(t, BOTTOM_FIXTURE);
  await page.evaluate(async () => {
    const { initBottomSheet } = await import("/src/behaviors/bottom-sheet.js");
    const root = document.getElementById("sheet");
    window.__sheet = initBottomSheet(root);
    window.__sheet.open(document.getElementById("open-sheet"));
  });
  await page.waitForTimeout(600);

  const state = await page.evaluate(() => ({
    open: document.getElementById("sheet").classList.contains(
      "m3-bottom-sheet-container--open",
    ),
    appInert: document.getElementById("app").inert,
    outsideInert: document.getElementById("outside").inert,
    focusInDialog: document
      .querySelector('[role="dialog"]')
      .contains(document.activeElement),
    handle: (() => {
      const rect = document
        .querySelector("[data-bottom-sheet-handle]")
        .getBoundingClientRect();
      return { width: rect.width, height: rect.height };
    })(),
  }));
  assert.equal(state.open, true);
  assert.equal(state.appInert, true);
  assert.equal(state.outsideInert, true);
  assert.equal(state.focusInDialog, true);
  assert.deepEqual(state.handle, { width: 48, height: 48 });

  const handle = page.locator("[data-bottom-sheet-handle]");
  const startHeight = await page
    .locator("#sheet [role='dialog']")
    .evaluate((element) => element.getBoundingClientRect().height);
  const box = await handle.boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 90, { steps: 6 });
  const draggedHeight = await page
    .locator("#sheet [role='dialog']")
    .evaluate((element) => element.getBoundingClientRect().height);
  assert.ok(
    draggedHeight < startHeight - 40,
    `el arrastre debe encoger la hoja (${draggedHeight} vs ${startHeight})`,
  );
  await page.mouse.up();
  const exiting = await page.evaluate(() => {
    const dialog = document.querySelector("#sheet [role='dialog']");
    const style = getComputedStyle(dialog);
    return {
      open: document.getElementById("sheet").classList.contains(
        "m3-bottom-sheet-container--open",
      ),
      display: style.display,
      height: dialog.getBoundingClientRect().height,
      blockSize: dialog.style.blockSize,
      maxBlockSize: dialog.style.maxBlockSize,
      dragging: dialog.classList.contains("m3-bottom-sheet--dragging"),
    };
  });
  assert.equal(exiting.open, false);
  assert.equal(exiting.display, "flex");
  assert.equal(exiting.dragging, false);
  assert.ok(
    Math.abs(exiting.height - draggedHeight) < 2,
    `la altura soltada debe conservarse al salir (${exiting.height} vs ${draggedHeight})`,
  );
  assert.notEqual(exiting.blockSize, "");
  assert.notEqual(exiting.maxBlockSize, "");
  await page.waitForTimeout(700);

  const closed = await page.evaluate(() => {
    const dialog = document.querySelector("#sheet [role='dialog']");
    return {
      open: document.getElementById("sheet").classList.contains(
        "m3-bottom-sheet-container--open",
      ),
      appInert: document.getElementById("app").inert,
      focusId: document.activeElement?.id,
      blockSize: dialog.style.blockSize,
      maxBlockSize: dialog.style.maxBlockSize,
    };
  });
  assert.deepEqual(closed, {
    open: false,
    appInert: false,
    focusId: "open-sheet",
    blockSize: "",
    maxBlockSize: "",
  });

  /* Reabrir no hereda la supresión del clic del gesto anterior. */
  await page.evaluate(() => {
    window.__sheet.open(document.getElementById("open-sheet"));
  });
  await page.waitForTimeout(600);
  await page.locator("[data-bottom-sheet-handle]").click();
  assert.equal(
    await page
      .locator("[data-bottom-sheet-handle]")
      .getAttribute("aria-expanded"),
    "true",
  );
});

browserTest("bottom sheet: desde expandida un arrastre abajo colapsa primero, no cierra", async (t) => {
  const page = await openFixture(t, BOTTOM_FIXTURE);
  await page.evaluate(async () => {
    const { initBottomSheet } = await import("/src/behaviors/bottom-sheet.js");
    const root = document.getElementById("sheet");
    window.__sheet = initBottomSheet(root);
    window.__sheet.open(document.getElementById("open-sheet"));
    window.__sheet.toggleExpanded(true);
  });
  await page.waitForTimeout(650);

  const handle = page.locator("[data-bottom-sheet-handle]");
  let box = await handle.boundingBox();
  let x = box.x + box.width / 2;
  let y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 90, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(700);

  const afterCollapse = await page.evaluate(() => ({
    open: document.getElementById("sheet").classList.contains(
      "m3-bottom-sheet-container--open",
    ),
    expanded: document
      .querySelector('[role="dialog"]')
      .classList.contains("m3-bottom-sheet--expanded"),
    ariaExpanded: document
      .querySelector("[data-bottom-sheet-handle]")
      .getAttribute("aria-expanded"),
  }));
  assert.deepEqual(afterCollapse, {
    open: true,
    expanded: false,
    ariaExpanded: "false",
  });

  box = await handle.boundingBox();
  x = box.x + box.width / 2;
  y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 90, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(700);

  assert.equal(
    await page.evaluate(() =>
      document
        .getElementById("sheet")
        .classList.contains("m3-bottom-sheet-container--open"),
    ),
    false,
  );
});

const SIDE_FIXTURE = `
  <button id="side-open" type="button">Abrir lateral</button>
  <main id="side-app"><p>Contenido principal</p></main>
  <div class="m3-side-sheet-container" id="side" data-side-sheet>
    <div class="m3-side-sheet__scrim" data-side-sheet-scrim aria-hidden="true"></div>
    <div class="m3-side-sheet m3-side-sheet--modal m3-side-sheet--detached"
         role="dialog" aria-modal="true" aria-label="Lateral" tabindex="-1">
      <header class="m3-side-sheet__header">
        <div class="m3-side-sheet__heading">
          <h2 class="m3-side-sheet__title">Título</h2>
        </div>
        <button class="m3-side-sheet__icon-button" type="button"
                data-side-sheet-close aria-label="Cerrar hoja">
          <span class="m3-icon" aria-hidden="true">close</span>
        </button>
      </header>
      <div class="m3-side-sheet__content">Contenido</div>
    </div>
  </div>
`;

browserTest("side sheet: detached mide 16 px de margen, radio 16 e inertiza el fondo", async (t) => {
  const page = await openFixture(t, SIDE_FIXTURE);
  await page.evaluate(async () => {
    const { initSideSheet } = await import("/src/behaviors/side-sheet.js");
    const root = document.getElementById("side");
    window.__side = initSideSheet(root);
    window.__side.open(document.getElementById("side-open"));
  });
  await page.waitForTimeout(550);

  const opened = await page.evaluate(() => {
    const root = document.getElementById("side");
    const sheet = root.querySelector('[role="dialog"]');
    const style = getComputedStyle(sheet);
    const rect = sheet.getBoundingClientRect();
    return {
      open: root.classList.contains("m3-side-sheet-container--open"),
      appInert: document.getElementById("side-app").inert,
      focusInDialog: sheet.contains(document.activeElement),
      marginBlockStart: style.marginBlockStart,
      marginBlockEnd: style.marginBlockEnd,
      marginInlineEnd: style.marginInlineEnd,
      radius: [
        style.borderTopLeftRadius,
        style.borderTopRightRadius,
        style.borderBottomLeftRadius,
        style.borderBottomRightRadius,
      ].join(" "),
      rect: {
        top: Math.round(rect.top),
        bottom: Math.round(rect.bottom),
        right: Math.round(rect.right),
        width: Math.round(rect.width),
      },
    };
  });
  assert.equal(opened.open, true);
  assert.equal(opened.appInert, true);
  assert.equal(opened.focusInDialog, true);
  assert.equal(opened.marginBlockStart, "16px");
  assert.equal(opened.marginBlockEnd, "16px");
  assert.equal(opened.marginInlineEnd, "16px");
  assert.equal(opened.radius, "16px 16px 16px 16px");
  assert.deepEqual(opened.rect, { top: 16, bottom: 684, right: 884, width: 320 });

  /* El desplazamiento de la modal detached suma el inset: la geometría final
     de salida (y del `@starting-style` de entrada) queda fuera del viewport. */
  const ltrOffscreen = await page.evaluate(() => {
    const sheet = document.querySelector("#side [role='dialog']");
    const shift = getComputedStyle(sheet)
      .getPropertyValue("--m3-side-sheet-shift")
      .trim();
    const previous = {
      transition: sheet.style.transition,
      display: sheet.style.display,
      translate: sheet.style.translate,
    };
    sheet.style.transition = "none";
    sheet.style.display = "flex";
    sheet.style.translate = "var(--m3-side-sheet-shift)";
    const rect = sheet.getBoundingClientRect();
    Object.assign(sheet.style, previous);
    sheet.style.removeProperty("translate");
    if (!previous.display) sheet.style.removeProperty("display");
    return {
      shift,
      left: rect.left,
      right: rect.right,
      width: rect.width,
      viewport: window.innerWidth,
    };
  });
  assert.match(ltrOffscreen.shift, /100%/);
  assert.match(ltrOffscreen.shift, /16px/);
  assert.ok(ltrOffscreen.left >= ltrOffscreen.viewport - 0.5);
  assert.ok(ltrOffscreen.right >= ltrOffscreen.left + ltrOffscreen.width - 0.5);

  await page.keyboard.press("Escape");
  const closed = await page.evaluate(() => ({
    open: document.getElementById("side").classList.contains(
      "m3-side-sheet-container--open",
    ),
    appInert: document.getElementById("side-app").inert,
    focusId: document.activeElement?.id,
  }));
  assert.deepEqual(closed, { open: false, appInert: false, focusId: "side-open" });

  await page.waitForTimeout(600);
  const settled = await page.evaluate(() => ({
    inert: document.getElementById("side").inert,
    ariaHidden: document.getElementById("side").getAttribute("aria-hidden"),
  }));
  assert.deepEqual(settled, { inert: true, ariaHidden: "true" });
});

const RTL_SIDE_FIXTURE = `
  <button id="rtl-open" type="button">Abrir RTL</button>
  <main id="rtl-app" dir="rtl">
    <div id="rtl-shell" style="display:flex;justify-content:flex-end;block-size:300px;inline-size:800px">
      <div class="m3-side-sheet m3-side-sheet--standard m3-side-sheet--detached"
           role="dialog" aria-label="Estándar RTL">
        <div class="m3-side-sheet__content">Contenido RTL</div>
      </div>
    </div>
  </main>
  <div class="m3-side-sheet-container" id="side-rtl" data-side-sheet dir="rtl">
    <div class="m3-side-sheet__scrim" data-side-sheet-scrim aria-hidden="true"></div>
    <div class="m3-side-sheet m3-side-sheet--modal m3-side-sheet--detached"
         role="dialog" aria-modal="true" aria-label="Lateral RTL" tabindex="-1">
      <header class="m3-side-sheet__header">
        <div class="m3-side-sheet__heading">
          <h2 class="m3-side-sheet__title">Título RTL</h2>
        </div>
        <button class="m3-side-sheet__icon-button" type="button"
                data-side-sheet-close aria-label="Cerrar hoja">
          <span class="m3-icon" aria-hidden="true">close</span>
        </button>
      </header>
      <div class="m3-side-sheet__content">Contenido</div>
    </div>
  </div>
`;

browserTest("side sheet: detached RTL conserva contorno completo y sale fuera del viewport", async (t) => {
  const page = await openFixture(t, RTL_SIDE_FIXTURE);
  const standard = await page.evaluate(() => {
    const sheet = document.querySelector("#rtl-shell .m3-side-sheet--standard");
    const shell = document.getElementById("rtl-shell");
    const style = getComputedStyle(sheet);
    const rect = sheet.getBoundingClientRect();
    const shellRect = shell.getBoundingClientRect();
    return {
      boxShadow: style.boxShadow,
      radius: [
        style.borderTopLeftRadius,
        style.borderTopRightRadius,
        style.borderBottomLeftRadius,
        style.borderBottomRightRadius,
      ].join(" "),
      width: Math.round(rect.width),
      leftGap: Math.round(rect.left - shellRect.left),
      rightGap: Math.round(shellRect.right - rect.right),
      topGap: Math.round(rect.top - shellRect.top),
      bottomGap: Math.round(shellRect.bottom - rect.bottom),
    };
  });
  assert.doesNotMatch(standard.boxShadow, /inset/);
  assert.match(standard.boxShadow, /1px/);
  assert.equal(standard.radius, "16px 16px 16px 16px");
  assert.equal(standard.width, 320);
  assert.equal(standard.leftGap, 16);
  assert.equal(standard.topGap, 16);
  assert.equal(standard.bottomGap, 16);
  assert.ok(standard.rightGap > 16);

  await page.evaluate(async () => {
    const { initSideSheet } = await import("/src/behaviors/side-sheet.js");
    const root = document.getElementById("side-rtl");
    window.__sideRtl = initSideSheet(root);
    window.__sideRtl.open(document.getElementById("rtl-open"));
  });
  await page.waitForTimeout(550);

  const opened = await page.evaluate(() => {
    const root = document.getElementById("side-rtl");
    const sheet = root.querySelector('[role="dialog"]');
    const rect = sheet.getBoundingClientRect();
    const shift = getComputedStyle(sheet)
      .getPropertyValue("--m3-side-sheet-shift")
      .trim();
    return {
      open: root.classList.contains("m3-side-sheet-container--open"),
      left: Math.round(rect.left),
      right: Math.round(rect.right),
      top: Math.round(rect.top),
      bottom: Math.round(rect.bottom),
      shift,
    };
  });
  assert.equal(opened.open, true);
  assert.deepEqual(
    { left: opened.left, right: opened.right, top: opened.top, bottom: opened.bottom },
    { left: 16, right: 336, top: 16, bottom: 684 },
  );
  assert.match(opened.shift, /-100%/);
  assert.match(opened.shift, /16px/);

  const rtlOffscreen = await page.evaluate(() => {
    const sheet = document.querySelector("#side-rtl [role='dialog']");
    const previous = {
      transition: sheet.style.transition,
      display: sheet.style.display,
      translate: sheet.style.translate,
    };
    sheet.style.transition = "none";
    sheet.style.display = "flex";
    sheet.style.translate = "var(--m3-side-sheet-shift)";
    const rect = sheet.getBoundingClientRect();
    Object.assign(sheet.style, previous);
    sheet.style.removeProperty("translate");
    if (!previous.display) sheet.style.removeProperty("display");
    return { left: rect.left, right: rect.right, width: rect.width };
  });
  assert.ok(rtlOffscreen.right <= 0.5);
  assert.ok(rtlOffscreen.left <= -rtlOffscreen.width + 0.5);

  await page.keyboard.press("Escape");
  await page.waitForTimeout(50);
  const closed = await page.evaluate(() => ({
    open: document.getElementById("side-rtl").classList.contains(
      "m3-side-sheet-container--open",
    ),
    focusId: document.activeElement?.id,
  }));
  assert.deepEqual(closed, { open: false, focusId: "rtl-open" });
});

const STACK_FIXTURE = `
  <main id="stack-app"><p>Fondo apilado</p></main>
  <p id="pre-inert" inert>Ya inerte antes de abrir</p>
  <div class="m3-bottom-sheet-container" id="stack-bottom" data-bottom-sheet>
    <div class="m3-bottom-sheet__scrim" data-bottom-sheet-scrim aria-hidden="true"></div>
    <div class="m3-bottom-sheet m3-bottom-sheet--modal" role="dialog"
         aria-modal="true" aria-label="Hoja inferior" tabindex="-1">
      <button class="m3-bottom-sheet__handle" type="button"
              data-bottom-sheet-handle aria-label="Cambiar altura"
              aria-expanded="false">
        <span class="m3-bottom-sheet__handle-bar"></span>
      </button>
      <div class="m3-bottom-sheet__header">
        <h2 class="m3-bottom-sheet__headline">Inferior</h2>
      </div>
      <div class="m3-bottom-sheet__content">Contenido</div>
    </div>
  </div>
  <div class="m3-side-sheet-container" id="stack-side" data-side-sheet>
    <div class="m3-side-sheet__scrim" data-side-sheet-scrim aria-hidden="true"></div>
    <div class="m3-side-sheet m3-side-sheet--modal" role="dialog"
         aria-modal="true" aria-label="Lateral" tabindex="-1">
      <header class="m3-side-sheet__header">
        <div class="m3-side-sheet__heading">
          <h2 class="m3-side-sheet__title">Lateral</h2>
        </div>
      </header>
      <div class="m3-side-sheet__content">Contenido</div>
    </div>
  </div>
`;

browserTest("overlays apilados: bottom + side comparten el contador de inert del fondo", async (t) => {
  const page = await openFixture(t, STACK_FIXTURE);
  const opened = await page.evaluate(async () => {
    const [{ initBottomSheet }, { initSideSheet }] = await Promise.all([
      import("/src/behaviors/bottom-sheet.js"),
      import("/src/behaviors/side-sheet.js"),
    ]);
    window.__bottom = initBottomSheet(document.getElementById("stack-bottom"));
    window.__side = initSideSheet(document.getElementById("stack-side"));
    window.__bottom.open(document.getElementById("stack-app"));
    window.__side.open(document.getElementById("stack-app"));
    return {
      appInert: document.getElementById("stack-app").inert,
      preInert: document.getElementById("pre-inert").inert,
      bottomRootInert: document.getElementById("stack-bottom").inert,
      sideRootInert: document.getElementById("stack-side").inert,
    };
  });
  assert.deepEqual(opened, {
    appInert: true,
    preInert: true,
    bottomRootInert: false,
    sideRootInert: false,
  });

  /* Cerrar la primera capa no libera el fondo mientras la segunda sigue
     abierta; el `inert` preexistente se conserva al cerrar la última. */
  const afterFirstClose = await page.evaluate(() => {
    window.__bottom.close({ restoreFocus: false });
    return {
      appInert: document.getElementById("stack-app").inert,
      preInert: document.getElementById("pre-inert").inert,
      sideOpen: document.getElementById("stack-side").classList.contains(
        "m3-side-sheet-container--open",
      ),
      sideRootInert: document.getElementById("stack-side").inert,
    };
  });
  assert.deepEqual(afterFirstClose, {
    appInert: true,
    preInert: true,
    sideOpen: true,
    sideRootInert: false,
  });

  const afterSecondClose = await page.evaluate(() => {
    window.__side.close({ restoreFocus: false });
    return {
      appInert: document.getElementById("stack-app").inert,
      preInert: document.getElementById("pre-inert").inert,
      preHasAttribute: document
        .getElementById("pre-inert")
        .hasAttribute("inert"),
    };
  });
  assert.deepEqual(afterSecondClose, {
    appInert: false,
    preInert: true,
    preHasAttribute: true,
  });
});

browserTest("overlays apilados: Escape y Tab atienden solo a la capa superior", async (t) => {
  const page = await openFixture(t, STACK_FIXTURE);
  await page.evaluate(async () => {
    const [{ initBottomSheet }, { initSideSheet }] = await Promise.all([
      import("/src/behaviors/bottom-sheet.js"),
      import("/src/behaviors/side-sheet.js"),
    ]);
    window.__bottom = initBottomSheet(document.getElementById("stack-bottom"));
    window.__side = initSideSheet(document.getElementById("stack-side"));
    window.__bottom.open(document.getElementById("stack-app"));
    window.__side.open(document.getElementById("stack-app"));
  });

  await page.keyboard.press("Escape");
  const afterFirstEscape = await page.evaluate(() => ({
    bottom: window.__bottom.isOpen,
    side: window.__side.isOpen,
    focusedInSide: document
      .getElementById("stack-side")
      .contains(document.activeElement),
  }));
  assert.equal(afterFirstEscape.bottom, true);
  assert.equal(afterFirstEscape.side, false);

  await page.evaluate(() => {
    window.__side.open(document.getElementById("stack-app"));
  });
  const beforeTab = await page.evaluate(() => ({
    focusedInSide: document
      .getElementById("stack-side")
      .contains(document.activeElement),
  }));
  assert.equal(beforeTab.focusedInSide, true);
  await page.keyboard.press("Tab");
  const afterTab = await page.evaluate(() => ({
    side: window.__side.isOpen,
    bottom: window.__bottom.isOpen,
    focusedInSide: document
      .getElementById("stack-side")
      .contains(document.activeElement),
    focusedInBottom: document
      .getElementById("stack-bottom")
      .contains(document.activeElement),
  }));
  assert.deepEqual(afterTab, {
    side: true,
    bottom: true,
    focusedInSide: true,
    focusedInBottom: false,
  });

  await page.keyboard.press("Escape");
  const afterSecondEscape = await page.evaluate(() => ({
    bottom: window.__bottom.isOpen,
    side: window.__side.isOpen,
  }));
  assert.deepEqual(afterSecondEscape, { bottom: true, side: false });
  await page.keyboard.press("Escape");
  assert.equal(
    await page.evaluate(() => window.__bottom.isOpen),
    false,
  );
});

browserTest("inert del fondo no alcanza un dialog modal ni la región de snackbar", async (t) => {
  const page = await openFixture(
    t,
    `${BOTTOM_FIXTURE}
     <dialog id="top-dialog" aria-label="Diálogo superior">
       <button id="dialog-ok" type="button">Aceptar</button>
     </dialog>
     <div class="m3-snackbar-region" id="snack-region" data-m3-snackbar>
       <div class="m3-snackbar" role="status" aria-live="polite" hidden>
         <p class="m3-snackbar__text"><span class="m3-snackbar__message"></span></p>
         <button class="m3-snackbar__action" type="button" hidden>
           <span class="m3-snackbar__action-label"></span>
         </button>
         <button class="m3-snackbar__close" type="button" aria-label="Cerrar" hidden>
           <span class="m3-icon" aria-hidden="true">close</span>
         </button>
       </div>
     </div>`,
  );
  const result = await page.evaluate(async () => {
    const [{ initBottomSheet, initBottomSheets }, { initAllSnackbars }] =
      await Promise.all([
        import("/src/behaviors/bottom-sheet.js"),
        import("/src/behaviors/snackbar.js"),
      ]);
    const sheet = initBottomSheet(document.getElementById("sheet"));
    window.__sheet = sheet;
    const snackbars = initAllSnackbars(
      document.getElementById("snack-region"),
    );
    const snackbar = snackbars[0];
    window.__snackbar = snackbar;
    const snackbarScopeCount = snackbars.length;
    const dialog = document.getElementById("top-dialog");
    const region = document.getElementById("snack-region");
    sheet.open(document.getElementById("open-sheet"));
    const opened = {
      dialogInert: dialog.inert,
      regionInert: region.inert,
      dialogHasInertAttr: dialog.hasAttribute("inert"),
    };
    const scopeCount = initBottomSheets(document.getElementById("sheet")).length;
    const snackbarShow = snackbar
      .show({ message: "Guardado", actionLabel: "Deshacer", timeout: 0 })
      .focus();
    const snackbarFocused =
      document.activeElement === region.querySelector(".m3-snackbar__action");
    dialog.showModal();
    const dialogState = {
      open: dialog.open,
      inert: dialog.inert,
      focusedInside: dialog.contains(document.activeElement),
    };
    return {
      opened,
      dialogState,
      sheetOpen: sheet.isOpen,
      scopeCount,
      snackbarScopeCount,
      snackbarShow,
      snackbarFocused,
    };
  });
  assert.deepEqual(result.opened, {
    dialogInert: false,
    regionInert: false,
    dialogHasInertAttr: false,
  });
  assert.deepEqual(result.dialogState, {
    open: true,
    inert: false,
    focusedInside: true,
  });
  assert.equal(result.sheetOpen, true);
  assert.equal(result.scopeCount, 1);
  assert.equal(result.snackbarScopeCount, 1);
  assert.equal(result.snackbarShow, true);
  assert.equal(result.snackbarFocused, true);

  await page.keyboard.press("Escape");
  const afterEscape = await page.evaluate(() => ({
    dialogOpen: document.getElementById("top-dialog").open,
    sheetOpen: window.__sheet.isOpen,
  }));
  assert.equal(afterEscape.dialogOpen, false);
  assert.equal(afterEscape.sheetOpen, true);

  // Escape con foco en la snackbar la oculta sin cerrar la hoja de detrás.
  const snackbarBefore = await page.evaluate(() => ({
    focused: window.__snackbar.focus(),
    visible: document
      .querySelector("#snack-region .m3-snackbar")
      .classList.contains("m3-snackbar--open"),
  }));
  assert.deepEqual(snackbarBefore, { focused: true, visible: true });
  await page.keyboard.press("Tab");
  const afterSnackbarTab = await page.evaluate(() => ({
    inSnackbar: document
      .getElementById("snack-region")
      .contains(document.activeElement),
    isClose:
      document.activeElement ===
      document
        .getElementById("snack-region")
        .querySelector(".m3-snackbar__close"),
    sheetOpen: window.__sheet.isOpen,
  }));
  assert.deepEqual(afterSnackbarTab, {
    inSnackbar: true,
    isClose: true,
    sheetOpen: true,
  });
  await page.keyboard.press("Escape");
  const afterSnackbarEscape = await page.evaluate(() => ({
    visible: document
      .querySelector("#snack-region .m3-snackbar")
      .classList.contains("m3-snackbar--open"),
    sheetOpen: window.__sheet.isOpen,
  }));
  assert.deepEqual(afterSnackbarEscape, { visible: false, sheetOpen: true });

  // Tras el último control de la snackbar, Tab vuelve al primer control de la
  // capa modal en vez de escapar a body.
  await page.evaluate(() => {
    window.__snackbar.show({
      message: "Otra",
      actionLabel: "Deshacer",
      timeout: 0,
    });
    window.__snackbar.focus();
  });
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const cycle = await page.evaluate(() => {
    const sheetDialog = document.querySelector("#sheet [role='dialog']");
    return {
      inSheet: sheetDialog.contains(document.activeElement),
      inSnackbar: document
        .getElementById("snack-region")
        .contains(document.activeElement),
      isBody: document.activeElement === document.body,
    };
  });
  assert.deepEqual(cycle, {
    inSheet: true,
    inSnackbar: false,
    isBody: false,
  });
});

browserTest("bottom sheet nacida abierta reclama el foco y el scope raíz se inicializa", async (t) => {
  const fixture = BOTTOM_FIXTURE.replace(
    'class="m3-bottom-sheet-container" id="sheet"',
    'class="m3-bottom-sheet-container m3-bottom-sheet-container--open" id="sheet-open"',
  );
  const page = await openFixture(t, fixture);
  const result = await page.evaluate(async () => {
    const { initBottomSheets } = await import("/src/behaviors/bottom-sheet.js");
    const root = document.getElementById("sheet-open");
    const sheets = initBottomSheets(root);
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
    const dialog = root.querySelector('[role="dialog"]');
    return {
      count: sheets.length,
      isOpen: sheets[0]?.isOpen,
      focusedInside: dialog.contains(document.activeElement),
      focusedBody: document.activeElement === document.body,
      sameScope: initBottomSheets(root).length,
    };
  });
  assert.deepEqual(result, {
    count: 1,
    isOpen: true,
    focusedInside: true,
    focusedBody: false,
    sameScope: 1,
  });
});
