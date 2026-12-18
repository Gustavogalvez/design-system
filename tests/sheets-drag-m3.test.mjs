import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";
import { chromium } from "@playwright/test";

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
    /\.m3-side-sheet--detached\s*\{[^}]*--m3-side-sheet-divider:\s*0 0 0 1px var\(--md-sys-color-outline-variant\)/s,
  );
  assert.match(
    sideCss,
    /@media \(forced-colors: active\)\s*\{[\s\S]*\.m3-side-sheet--detached\s*\{[^}]*border:\s*1px solid CanvasText/s,
  );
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
  browser = await chromium.launch();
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

test("bottom sheet: el arrastre abajo desde la replegada cierra y devuelve foco", async (t) => {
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
  const box = await handle.boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 90, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(700);

  const closed = await page.evaluate(() => ({
    open: document.getElementById("sheet").classList.contains(
      "m3-bottom-sheet-container--open",
    ),
    appInert: document.getElementById("app").inert,
    focusId: document.activeElement?.id,
  }));
  assert.deepEqual(closed, { open: false, appInert: false, focusId: "open-sheet" });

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

test("bottom sheet: desde expandida un arrastre abajo colapsa primero, no cierra", async (t) => {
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

test("side sheet: detached mide 16 px de margen, radio 16 e inertiza el fondo", async (t) => {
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
