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
  const context = await browser.newContext({
    viewport: options.viewport ?? { width: 900, height: 700 },
    reducedMotion: options.reducedMotion,
  });
  t.after(() => context.close());
  const page = await context.newPage();
  const route = `/__feedback-fixture-${fixtureId++}.html`;
  fixtures.set(
    route,
    `<!doctype html>
<html lang="es" data-mode="${options.mode ?? "dark"}">
  <head>
    <meta charset="utf-8" />
    <link rel="stylesheet" href="/src/index.css" />
    <style>
      body { margin: 0; padding: 120px; }
      ${options.styles ?? ""}
    </style>
  </head>
  <body>${body}</body>
</html>`,
  );
  await page.goto(`${base}${route}`, { waitUntil: "load" });
  return page;
}

test("DOM divider: 1px, inset 16/0, middle 16/16, spaced 8 y vertical con insets", async (t) => {
  const page = await openFixture(
    t,
    `
    <div style="inline-size: 400px">
      <hr class="m3-divider" id="full" />
      <hr class="m3-divider m3-divider--inset" id="inset" />
      <hr class="m3-divider m3-divider--middle-inset" id="middle" />
      <hr class="m3-divider m3-divider--spaced" id="spaced" />
      <hr class="m3-divider m3-divider--inset m3-divider--spaced" id="spaced-inset" />
      <hr class="m3-divider" id="hidden" hidden />
    </div>
    <div style="display: flex; block-size: 120px; align-items: stretch; inline-size: 300px">
      <div class="m3-divider m3-divider--vertical" id="vertical" role="separator" aria-orientation="vertical"></div>
      <div class="m3-divider m3-divider--vertical m3-divider--inset" id="vertical-inset" role="separator" aria-orientation="vertical"></div>
      <div class="m3-divider m3-divider--vertical m3-divider--middle-inset" id="vertical-middle" role="separator" aria-orientation="vertical"></div>
    </div>
    <button type="button" id="focusable">Foco</button>
    `,
  );

  const result = await page.evaluate(() => {
    const read = (id) => {
      const element = document.getElementById(id);
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return {
        display: style.display,
        borderTopWidth: style.borderTopWidth,
        borderTopStyle: style.borderTopStyle,
        borderTopColor: style.borderTopColor,
        borderBottomWidth: style.borderBottomWidth,
        borderLeftWidth: style.borderLeftWidth,
        borderLeftStyle: style.borderLeftStyle,
        marginTop: style.marginTop,
        marginBottom: style.marginBottom,
        marginLeft: style.marginLeft,
        marginRight: style.marginRight,
        pointerEvents: style.pointerEvents,
        boxShadow: style.boxShadow,
        borderRadius: style.borderTopLeftRadius,
        width: rect.width,
        height: rect.height,
      };
    };
    return {
      full: read("full"),
      inset: read("inset"),
      middle: read("middle"),
      spaced: read("spaced"),
      spacedInset: read("spaced-inset"),
      hidden: read("hidden"),
      vertical: read("vertical"),
      verticalInset: read("vertical-inset"),
      verticalMiddle: read("vertical-middle"),
      outlineVariant: (() => {
        const probe = document.createElement("span");
        probe.style.color = "var(--md-sys-color-outline-variant)";
        document.body.append(probe);
        const value = getComputedStyle(probe).color;
        probe.remove();
        return value;
      })(),
      focusables: [...document.querySelectorAll("a[href], button, input, select, textarea, [tabindex]")]
        .filter((element) => element.id !== "focusable").length,
    };
  });

  assert.equal(result.full.borderTopWidth, "1px");
  assert.equal(result.full.borderTopStyle, "solid");
  assert.equal(result.full.borderTopColor, result.outlineVariant);
  assert.equal(result.full.borderBottomWidth, "0px");
  assert.equal(result.full.marginTop, "0px");
  assert.equal(result.full.boxShadow, "none");
  assert.equal(result.full.borderRadius, "0px");
  assert.equal(result.full.pointerEvents, "none");
  assert.equal(Math.round(result.full.width), 400);

  assert.equal(result.inset.marginLeft, "16px");
  assert.equal(result.inset.marginRight, "0px");
  assert.equal(Math.round(result.inset.width), 384);
  assert.equal(result.middle.marginLeft, "16px");
  assert.equal(result.middle.marginRight, "16px");
  assert.equal(Math.round(result.middle.width), 368);
  assert.equal(result.spaced.marginTop, "8px");
  assert.equal(result.spaced.marginBottom, "8px");
  assert.equal(result.spacedInset.marginTop, "8px");
  assert.equal(result.spacedInset.marginBottom, "8px");
  assert.equal(result.spacedInset.marginLeft, "16px");
  assert.equal(result.spacedInset.marginRight, "0px");
  assert.equal(result.hidden.display, "none");

  assert.equal(result.vertical.borderLeftWidth, "1px");
  assert.equal(result.vertical.borderLeftStyle, "solid");
  assert.equal(result.vertical.borderTopWidth, "0px");
  assert.equal(result.vertical.height, 120);
  assert.equal(result.verticalInset.marginTop, "16px");
  assert.equal(result.verticalInset.marginBottom, "0px");
  assert.equal(result.verticalInset.height, 104);
  assert.equal(result.verticalMiddle.marginTop, "16px");
  assert.equal(result.verticalMiddle.marginBottom, "16px");
  assert.equal(result.verticalMiddle.height, 88);
  assert.equal(result.focusables, 0);
});

test("DOM tooltip: plain 320/56, rich 12, acciones interactivas y aria-disabled oculto", async (t) => {
  const longText =
    "El informe de noviembre está listo y se enviará al equipo en cuanto termine la revisión de la carpeta compartida con todos los documentos adjuntos.";
  const page = await openFixture(
    t,
    `
    <span class="m3-tooltip-anchor">
      <button id="aria-disabled-trigger" type="button" aria-label="Deshabilitado" aria-disabled="true" aria-describedby="tt-ad">Acción</button>
      <span class="m3-tooltip m3-tooltip--top" role="tooltip" id="tt-ad">No disponible</span>
    </span>
    <span class="m3-tooltip-anchor" style="margin-inline-start: 80px">
      <button id="plain-trigger" type="button" aria-label="Corto" aria-describedby="tt-plain">Corto</button>
      <span class="m3-tooltip m3-tooltip--open" role="tooltip" id="tt-plain">Corto</span>
    </span>
    <span class="m3-tooltip-anchor" style="margin-inline-start: 80px">
      <button type="button" aria-label="Largo" aria-describedby="tt-long">Largo</button>
      <span class="m3-tooltip m3-tooltip--open" role="tooltip" id="tt-long">${longText}</span>
    </span>
    <span class="m3-tooltip-anchor" style="margin-inline-start: 80px">
      <button type="button" aria-label="Largo con flecha" aria-describedby="tt-long-arrow">Largo flecha</button>
      <span class="m3-tooltip m3-tooltip--open m3-tooltip--arrow" role="tooltip" id="tt-long-arrow">${longText}</span>
    </span>
    <span class="m3-tooltip-anchor" style="margin-inline-start: 80px">
      <button type="button" aria-label="Oculto" aria-describedby="tt-hidden">Oculto</button>
      <span class="m3-tooltip" role="tooltip" id="tt-hidden" hidden>No ocupa layout</span>
    </span>
    <span class="m3-tooltip-anchor" style="margin-inline-start: 80px">
      <button type="button" aria-label="Rico" aria-describedby="tt-rich">Rico</button>
      <span class="m3-tooltip m3-tooltip--rich m3-tooltip--open" role="tooltip" id="tt-rich">
        <span class="m3-tooltip__subhead">Atajos</span>
        <span class="m3-tooltip__text">K abre la búsqueda.</span>
      </span>
    </span>
    <span class="m3-tooltip-anchor" style="margin-inline-start: 80px">
      <button type="button" aria-label="Interactivo" aria-describedby="tt-interactive">Interactivo</button>
      <span class="m3-tooltip m3-tooltip--rich m3-tooltip--interactive m3-tooltip--open" role="tooltip" id="tt-interactive">
        <span class="m3-tooltip__subhead">Nueva función</span>
        <span class="m3-tooltip__text">Puedes probarla ahora.</span>
        <span class="m3-tooltip__actions">
          <button class="m3-tooltip__action" type="button" id="rich-action">Probar</button>
          <button class="m3-tooltip__action" type="button">Más tarde</button>
        </span>
      </span>
    </span>
    `,
    { styles: ".m3-tooltip-anchor { margin-block: 24px; } .m3-tooltip--open { transition: none !important; }" },
  );

  const geometry = await page.evaluate(() => {
    const read = (id) => {
      const element = document.getElementById(id);
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return {
        maxInlineSize: style.maxInlineSize,
        width: rect.width,
        height: rect.height,
        webkitLineClamp: style.getPropertyValue("-webkit-line-clamp"),
        overflow: style.overflow,
        borderRadius: style.borderTopLeftRadius,
        paddingTop: style.paddingTop,
        paddingBottom: style.paddingBottom,
        paddingLeft: style.paddingLeft,
        paddingRight: style.paddingRight,
        pointerEvents: style.pointerEvents,
        visibility: style.visibility,
        display: style.display,
      };
    };
    const action = document.getElementById("rich-action");
    const actionStyle = getComputedStyle(action);
    const actionsStyle = getComputedStyle(action.parentElement);
    const probe = document.createElement("span");
    probe.style.color = "var(--md-sys-color-primary)";
    document.body.append(probe);
    const primary = getComputedStyle(probe).color;
    probe.remove();
    const arrowBefore = getComputedStyle(
      document.getElementById("tt-long-arrow"),
      "::before",
    );
    return {
      plain: read("tt-plain"),
      long: read("tt-long"),
      longArrow: read("tt-long-arrow"),
      arrowContent: arrowBefore.content,
      arrowBorder: arrowBefore.borderTopColor,
      hidden: read("tt-hidden"),
      hiddenRect: (() => {
        const rect = document.getElementById("tt-hidden").getBoundingClientRect();
        return { width: rect.width, height: rect.height };
      })(),
      rich: read("tt-rich"),
      interactive: read("tt-interactive"),
      action: {
        height: action.getBoundingClientRect().height,
        color: actionStyle.color,
        radius: actionStyle.borderTopLeftRadius,
        fontSize: actionStyle.fontSize,
        fontWeight: actionStyle.fontWeight,
      },
      actionsDisplay: actionsStyle.display,
      primary,
    };
  });

  assert.equal(geometry.plain.maxInlineSize, "320px");
  assert.ok(geometry.plain.width <= 320, `plain width ${geometry.plain.width}`);
  assert.equal(geometry.long.webkitLineClamp, "3");
  assert.equal(geometry.long.overflow, "visible");
  assert.ok(geometry.long.height <= 56.5, `plain long height ${geometry.long.height}`);
  assert.ok(geometry.long.width <= 320.5);
  assert.equal(geometry.longArrow.webkitLineClamp, "3");
  assert.ok(
    geometry.longArrow.height <= 56.5,
    `plain arrow long height ${geometry.longArrow.height}`,
  );
  assert.ok(geometry.longArrow.width <= 320.5);
  assert.notEqual(geometry.arrowContent, "none");
  assert.notEqual(geometry.arrowBorder, "rgba(0, 0, 0, 0)");
  assert.equal(geometry.hidden.display, "none");
  assert.equal(geometry.hidden.width, 0);
  assert.equal(geometry.hidden.height, 0);
  assert.equal(geometry.hiddenRect.width, 0);
  assert.equal(geometry.hiddenRect.height, 0);
  assert.equal(geometry.rich.borderRadius, "12px");
  assert.equal(geometry.rich.paddingTop, "12px");
  assert.equal(geometry.rich.paddingBottom, "8px");
  assert.equal(geometry.rich.paddingLeft, "16px");
  assert.equal(geometry.rich.paddingRight, "16px");
  assert.equal(geometry.rich.pointerEvents, "none");
  assert.equal(geometry.interactive.pointerEvents, "auto");
  assert.equal(geometry.actionsDisplay, "flex");
  assert.equal(geometry.action.height, 40);
  assert.equal(geometry.action.color, geometry.primary);
  assert.equal(geometry.action.fontSize, "14px");
  assert.equal(geometry.action.fontWeight, "500");

  // Hover en la acción: capa de estado al 8 %.
  await page.hover("#rich-action");
  await page.waitForTimeout(200);
  const hoverOpacity = await page
    .locator("#rich-action")
    .evaluate((element) => getComputedStyle(element, "::before").opacity);
  assert.equal(hoverOpacity, "0.08");

  // Un disparador con aria-disabled no muestra el tooltip ni con hover ni con foco.
  await page.hover("#aria-disabled-trigger");
  await page.waitForTimeout(400);
  assert.equal(
    await page
      .locator("#tt-ad")
      .evaluate((element) => getComputedStyle(element).visibility),
    "hidden",
  );
  await page.mouse.move(0, 0);
  await page.keyboard.press("Tab");
  const focused = await page.evaluate(() => document.activeElement?.id);
  assert.equal(focused, "aria-disabled-trigger");
  assert.equal(
    await page
      .locator("#tt-ad")
      .evaluate((element) => getComputedStyle(element).visibility),
    "hidden",
  );
});

test("DOM tooltip behavior: ajuste en saltos de 8 px y dentro del viewport", async (t) => {
  const page = await openFixture(
    t,
    `
    <div style="position: fixed; inset-inline-start: 4px; inset-block-start: 260px">
      <span class="m3-tooltip-anchor" id="left-anchor">
        <button type="button" aria-label="Izquierda" aria-describedby="tt-left">Izq</button>
        <span class="m3-tooltip m3-tooltip--top" role="tooltip" id="tt-left">Etiqueta a la izquierda</span>
      </span>
    </div>
    <div style="position: fixed; inset-inline-end: 4px; inset-block-start: 260px">
      <span class="m3-tooltip-anchor" id="right-anchor">
        <button type="button" aria-label="Derecha" aria-describedby="tt-right">Der</button>
        <span class="m3-tooltip m3-tooltip--top" role="tooltip" id="tt-right">Etiqueta a la derecha</span>
      </span>
    </div>
    `,
    {
      viewport: { width: 800, height: 600 },
      styles: "body { padding: 0; } .m3-tooltip { transition: none !important; }",
    },
  );

  const geometry = await page.evaluate(async () => {
    const { initTooltip } = await import("/src/behaviors/tooltip.js");
    const left = initTooltip(document.getElementById("left-anchor"));
    const right = initTooltip(document.getElementById("right-anchor"));
    left.show();
    right.show();
    const read = (instance) => {
      const tip = instance.tooltip;
      const rect = tip.getBoundingClientRect();
      return {
        side: tip.dataset.side,
        shiftX: tip.style.getPropertyValue("--m3-tooltip-shift-x"),
        left: rect.left,
        right: rect.right,
        top: rect.top,
        bottom: rect.bottom,
      };
    };
    return {
      left: read(left),
      right: read(right),
      vw: document.documentElement.clientWidth,
      vh: document.documentElement.clientHeight,
    };
  });

  for (const item of [geometry.left, geometry.right]) {
    assert.equal(item.side, "top");
    const shift = parseFloat(item.shiftX);
    assert.ok(shift % 8 === 0, `shift ${item.shiftX} no es múltiplo de 8`);
    assert.ok(item.left >= 7.9, `left ${item.left}`);
    assert.ok(item.right <= geometry.vw - 7.9, `right ${item.right}`);
    assert.ok(item.top >= 7.9, `top ${item.top}`);
    assert.ok(item.bottom <= geometry.vh - 7.9, `bottom ${item.bottom}`);
  }
  assert.notEqual(parseFloat(geometry.left.shiftX), 0);
  assert.notEqual(parseFloat(geometry.right.shiftX), 0);
});

test("DOM tooltip behavior: rich persistente por clic y rich interactivo con acciones", async (t) => {
  const page = await openFixture(
    t,
    `
    <span class="m3-tooltip-anchor" id="persist-anchor">
      <button id="persist-trigger" type="button" aria-label="Nueva función" aria-describedby="tt-persist">Nueva</button>
      <span class="m3-tooltip m3-tooltip--rich m3-tooltip--interactive m3-tooltip--persistent m3-tooltip--bottom"
            role="tooltip" id="tt-persist">
        <span class="m3-tooltip__subhead">Nueva función</span>
        <span class="m3-tooltip__text">Pruébala desde aquí.</span>
        <span class="m3-tooltip__actions">
          <button class="m3-tooltip__action" type="button" id="persist-action">Probar</button>
        </span>
      </span>
    </span>
    <button id="outside" type="button" style="margin-inline-start: 120px">Fuera</button>
    <span class="m3-tooltip-anchor" id="interactive-anchor" style="display: flex; margin-block-start: 200px">
      <button id="interactive-trigger" type="button" aria-label="Ayuda" aria-describedby="tt-interactive-bhv">Ayuda</button>
      <span class="m3-tooltip m3-tooltip--rich m3-tooltip--interactive m3-tooltip--bottom"
            role="tooltip" id="tt-interactive-bhv">
        <span class="m3-tooltip__subhead">Ayuda</span>
        <span class="m3-tooltip__text">Datos adicionales.</span>
        <span class="m3-tooltip__actions">
          <button class="m3-tooltip__action" type="button" id="interactive-action">Detalle</button>
        </span>
      </span>
    </span>
    `,
    {
      styles:
        "body { padding: 140px 80px; } .m3-tooltip { transition: none !important; } .m3-tooltip-anchor:hover > .m3-tooltip { transition: none !important; }",
    },
  );

  const setup = await page.evaluate(async () => {
    window.__persistClicks = 0;
    window.__interactiveClicks = 0;
    document
      .getElementById("persist-action")
      .addEventListener("click", () => (window.__persistClicks += 1));
    document
      .getElementById("interactive-action")
      .addEventListener("click", () => (window.__interactiveClicks += 1));
    const { initTooltip } = await import("/src/behaviors/tooltip.js");
    window.__persist = initTooltip(document.getElementById("persist-anchor"));
    window.__interactive = initTooltip(document.getElementById("interactive-anchor"));
    return {
      persist: window.__persist.isVisible,
      interactivePersistent: document
        .getElementById("tt-persist")
        .classList.contains("m3-tooltip--persistent"),
    };
  });
  assert.equal(setup.persist, false);
  assert.equal(setup.interactivePersistent, true);

  // El hover no dispara el rich persistente.
  await page.hover("#persist-trigger");
  await page.waitForTimeout(450);
  assert.equal(
    await page
      .locator("#tt-persist")
      .evaluate((element) => getComputedStyle(element).visibility),
    "hidden",
  );

  // El clic en el disparador lo abre y permanece hasta interactuar fuera.
  await page.click("#persist-trigger");
  await page.waitForFunction(
    () => getComputedStyle(document.getElementById("tt-persist")).visibility === "visible",
  );
  // Pulsar el texto no enfocable de dentro provoca focusout con relatedTarget
  // nulo; no debe cerrar la burbuja persistente.
  await page.click("#tt-persist .m3-tooltip__text");
  await page.waitForTimeout(100);
  assert.equal(
    await page
      .locator("#tt-persist")
      .evaluate((element) => getComputedStyle(element).visibility),
    "visible",
  );
  await page.click("#persist-action");
  assert.equal(await page.evaluate(() => window.__persistClicks), 1);
  assert.equal(
    await page
      .locator("#tt-persist")
      .evaluate((element) => getComputedStyle(element).visibility),
    "visible",
  );
  await page.click("#outside");
  await page.waitForFunction(
    () => getComputedStyle(document.getElementById("tt-persist")).visibility === "hidden",
    undefined,
    { timeout: 1000 },
  );

  // Transitorio interactivo: el hover abre, moverse a la acción lo mantiene y
  // el clic en la acción no lo cierra antes de tiempo.
  await page.hover("#interactive-trigger");
  await page.waitForFunction(
    () =>
      getComputedStyle(document.getElementById("tt-interactive-bhv")).visibility ===
      "visible",
    undefined,
    { timeout: 1500 },
  );
  await page.hover("#interactive-action");
  await page.waitForTimeout(100);
  assert.equal(
    await page
      .locator("#tt-interactive-bhv")
      .evaluate((element) => getComputedStyle(element).visibility),
    "visible",
  );
  await page.click("#interactive-action");
  assert.equal(await page.evaluate(() => window.__interactiveClicks), 1);
  assert.equal(
    await page
      .locator("#tt-interactive-bhv")
      .evaluate((element) => getComputedStyle(element).visibility),
    "visible",
  );
});

test("DOM snackbar behavior: Escape con foco, Alt+G, retorno de foco y replace", async (t) => {
  const page = await openFixture(
    t,
    `
    <button id="trigger" type="button">Abrir</button>
    <button id="other" type="button" style="margin-inline-start: 24px">Otro</button>
    <div class="m3-snackbar-region" id="region">
      <div class="m3-snackbar" role="status" aria-live="polite" aria-atomic="true" hidden>
        <p class="m3-snackbar__text"><span class="m3-snackbar__message"></span></p>
        <button class="m3-snackbar__action" type="button" hidden>
          <span class="m3-snackbar__action-label"></span>
        </button>
        <button class="m3-snackbar__close" type="button" aria-label="Cerrar" hidden>
          <span class="m3-icon m3-snackbar__icon" aria-hidden="true">close</span>
        </button>
      </div>
    </div>
    `,
    { styles: "body { padding: 24px; }" },
  );

  await page.evaluate(async () => {
    const { initSnackbar } = await import("/src/behaviors/snackbar.js");
    window.__snackbar = initSnackbar(document.getElementById("region"));
    window.__actionCount = 0;
    window.__oldActionCount = 0;
  });

  const bar = page.locator("#region .m3-snackbar");

  // Escape solo descarta si el foco está dentro de la snackbar.
  await page.focus("#trigger");
  await page.evaluate(() => {
    window.__snackbar.show({
      message: "Uno",
      actionLabel: "Deshacer",
      timeout: 0,
      onAction: () => (window.__actionCount += 1),
    });
  });
  await bar.waitFor({ state: "visible" });
  await page.focus("#other");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(100);
  assert.equal(await bar.isVisible(), true);
  await page.locator("#region .m3-snackbar__action").focus();
  await page.keyboard.press("Escape");
  await page.waitForFunction(
    () => document.querySelector("#region .m3-snackbar").hidden === true,
    undefined,
    { timeout: 1500 },
  );
  assert.equal(await page.evaluate(() => document.activeElement?.id), "trigger");

  // Alt+G lleva el foco a la acción; activarla devuelve el foco al disparador.
  await page.focus("#trigger");
  await page.evaluate(() => {
    window.__snackbar.show({
      message: "Dos",
      actionLabel: "Deshacer",
      timeout: 0,
      onAction: () => (window.__actionCount += 1),
    });
  });
  await bar.waitFor({ state: "visible" });
  await page.focus("#other");
  await page.keyboard.press("Alt+g");
  assert.equal(
    await page.evaluate(() => document.activeElement?.className),
    "m3-snackbar__action",
  );
  await page.keyboard.press("Enter");
  await page.waitForFunction(
    () => document.querySelector("#region .m3-snackbar").hidden === true,
    undefined,
    { timeout: 1500 },
  );
  assert.equal(await page.evaluate(() => window.__actionCount), 1);
  assert.equal(await page.evaluate(() => document.activeElement?.id), "trigger");

  // Sin acción visible, Alt+G no roba el foco.
  await page.focus("#other");
  await page.evaluate(() => {
    window.__snackbar.show({ message: "Simple", timeout: 0 });
  });
  await bar.waitFor({ state: "visible" });
  await page.keyboard.press("Alt+g");
  assert.equal(await page.evaluate(() => document.activeElement?.id), "other");
  await page.evaluate(() => window.__snackbar.hide());
  await page.waitForFunction(
    () => document.querySelector("#region .m3-snackbar").hidden === true,
    undefined,
    { timeout: 1500 },
  );

  // replace() cambia la información en el sitio, sin cola ni salida previa.
  const replaced = await page.evaluate(() => {
    window.__snackbar.show({ message: "Vieja", timeout: 0, onAction: () => (window.__oldActionCount += 1) });
    window.__snackbar.replace({
      message: "Nueva",
      actionLabel: "Rehacer",
      timeout: 0,
    });
    const bar = document.querySelector("#region .m3-snackbar");
    return {
      message: bar.querySelector(".m3-snackbar__message").textContent,
      action: bar.querySelector(".m3-snackbar__action-label").textContent,
      open: bar.classList.contains("m3-snackbar--open"),
      hidden: bar.hidden,
      queue: window.__snackbar.queue.length,
      isOpen: window.__snackbar.isOpen,
      isExiting: window.__snackbar.isExiting,
    };
  });
  assert.equal(replaced.message, "Nueva");
  assert.equal(replaced.action, "Rehacer");
  assert.equal(replaced.open, true);
  assert.equal(replaced.hidden, false);
  assert.equal(replaced.queue, 0);
  assert.equal(replaced.isOpen, true);
  assert.equal(replaced.isExiting, false);
  assert.equal(await page.evaluate(() => window.__oldActionCount), 0);

  // replace() mientras la barra sale la muestra de nuevo de inmediato.
  const replacedWhileExiting = await page.evaluate(() => {
    window.__snackbar.hide();
    window.__snackbar.replace({ message: "Inmediata", timeout: 0 });
    const bar = document.querySelector("#region .m3-snackbar");
    return {
      message: bar.querySelector(".m3-snackbar__message").textContent,
      open: bar.classList.contains("m3-snackbar--open"),
      hidden: bar.hidden,
      isExiting: window.__snackbar.isExiting,
      isOpen: window.__snackbar.isOpen,
    };
  });
  assert.equal(replacedWhileExiting.message, "Inmediata");
  assert.equal(replacedWhileExiting.open, true);
  assert.equal(replacedWhileExiting.hidden, false);
  assert.equal(replacedWhileExiting.isExiting, false);
  assert.equal(replacedWhileExiting.isOpen, true);
});

test("DOM snackbar: replace respeta pausa por foco y puntero dentro", async (t) => {
  const page = await openFixture(
    t,
    `
    <button id="trigger" type="button">Abrir</button>
    <button id="other" type="button" style="margin-inline-start: 24px">Otro</button>
    <div class="m3-snackbar-region" id="region">
      <div class="m3-snackbar" role="status" aria-live="polite" aria-atomic="true" hidden>
        <p class="m3-snackbar__text"><span class="m3-snackbar__message"></span></p>
        <button class="m3-snackbar__action" type="button" hidden>
          <span class="m3-snackbar__action-label"></span>
        </button>
        <button class="m3-snackbar__close" type="button" aria-label="Cerrar" hidden>
          <span class="m3-icon m3-snackbar__icon" aria-hidden="true">close</span>
        </button>
      </div>
    </div>
    `,
    { styles: "body { padding: 24px; }" },
  );

  await page.evaluate(async () => {
    const { initSnackbar } = await import("/src/behaviors/snackbar.js");
    window.__snackbar = initSnackbar(document.getElementById("region"));
  });
  const bar = page.locator("#region .m3-snackbar");

  // Foco dentro: replace() no arranca el temporizador; vuelve a correr al salir.
  await page.focus("#trigger");
  await page.evaluate(() => {
    window.__snackbar.show({
      message: "Base",
      actionLabel: "Acción",
      timeout: 0,
    });
  });
  await bar.waitFor({ state: "visible" });
  await page.locator("#region .m3-snackbar__action").focus();
  await page.evaluate(() => {
    window.__snackbar.replace({
      message: "Con foco",
      actionLabel: "Acción 2",
      timeout: 150,
    });
  });
  await page.waitForTimeout(350);
  assert.equal(await bar.isVisible(), true);
  assert.equal(
    await page.locator("#region .m3-snackbar__message").textContent(),
    "Con foco",
  );
  await page.focus("#other");
  await page.waitForFunction(
    () => document.querySelector("#region .m3-snackbar").hidden === true,
    undefined,
    { timeout: 2000 },
  );

  // Puntero dentro: replace() espera al pointerleave para descontar el tiempo.
  await page.focus("#trigger");
  await page.evaluate(() => {
    window.__snackbar.show({
      message: "Base 2",
      actionLabel: "Acción",
      timeout: 0,
    });
  });
  await bar.waitFor({ state: "visible" });
  await bar.dispatchEvent("pointerenter");
  await page.evaluate(() => {
    window.__snackbar.replace({
      message: "Con puntero",
      actionLabel: "Acción 3",
      timeout: 150,
    });
  });
  await page.waitForTimeout(350);
  assert.equal(await bar.isVisible(), true);
  await bar.dispatchEvent("pointerleave");
  await page.waitForFunction(
    () => document.querySelector("#region .m3-snackbar").hidden === true,
    undefined,
    { timeout: 2000 },
  );
});

test("DOM snackbar: prefers-contrast mantiene el anillo inverso legible", async (t) => {
  const page = await openFixture(
    t,
    `
    <div class="m3-snackbar-region">
      <div class="m3-snackbar m3-snackbar--open" role="status" aria-live="polite" aria-atomic="true">
        <p class="m3-snackbar__text"><span class="m3-snackbar__message">Mensaje</span></p>
        <button class="m3-snackbar__action" type="button"><span class="m3-snackbar__action-label">Deshacer</span></button>
        <button class="m3-snackbar__close" type="button" aria-label="Cerrar">
          <span class="m3-icon m3-snackbar__icon" aria-hidden="true">close</span>
        </button>
      </div>
    </div>
    <div class="m3-snackbar" style="display: none">
      <button class="m3-snackbar__action" type="button" id="disabled-action" disabled>
        <span class="m3-snackbar__action-label">No disponible</span>
      </button>
    </div>
    `,
    {
      styles: "body { padding: 24px; } .m3-snackbar { transition: none !important; }",
    },
  );

  await page.emulateMedia({ contrast: "more" });
  await page.keyboard.press("Tab");
  const contrast = await page.evaluate(() => {
    const action = document.querySelector(".m3-snackbar__action");
    const close = document.querySelector(".m3-snackbar__close");
    const style = getComputedStyle(action);
    const probeColor = (token) => {
      const p = document.createElement("span");
      p.style.color = `var(${token})`;
      document.body.append(p);
      const value = getComputedStyle(p).color;
      p.remove();
      return value;
    };
    const disabled = document.getElementById("disabled-action");
    const mix = document.createElement("span");
    mix.style.color =
      "color-mix(in oklab, var(--md-sys-color-inverse-primary) 38%, transparent)";
    document.body.append(mix);
    const expectedDisabled = getComputedStyle(mix).color;
    mix.remove();
    return {
      focused: document.activeElement === action,
      outlineColor: style.outlineColor,
      outlineWidth: style.outlineWidth,
      outlineOffset: style.outlineOffset,
      inversePrimary: probeColor("--md-sys-color-inverse-primary"),
      closeInverse: probeColor("--md-sys-color-inverse-on-surface"),
      closeOutline: getComputedStyle(close).outlineColor,
      disabledAction: getComputedStyle(disabled).color,
      expectedDisabled,
    };
  });

  assert.equal(contrast.focused, true);
  assert.equal(contrast.outlineWidth, "4px");
  assert.equal(contrast.outlineColor, contrast.inversePrimary);
  assert.equal(contrast.outlineOffset, "-1px");
  assert.equal(contrast.disabledAction, contrast.expectedDisabled);
  assert.notEqual(contrast.disabledAction, contrast.inversePrimary);

  await page.emulateMedia({ contrast: "no-preference", forcedColors: "active" });
  // El botón transiciona `color` (150 ms) al cambiar el modo de color.
  await page.waitForTimeout(300);
  const forced = await page.evaluate(() => {
    const system = (property, keyword) => {
      const probe = document.createElement("span");
      if (property === "color") probe.style.color = keyword;
      else probe.style.backgroundColor = keyword;
      document.body.append(probe);
      const value = getComputedStyle(probe)[property];
      probe.remove();
      return value;
    };
    const bar = document.querySelector(".m3-snackbar");
    const action = document.querySelector(".m3-snackbar__action");
    const close = document.querySelector(".m3-snackbar__close");
    return {
      background: getComputedStyle(bar).backgroundColor,
      color: getComputedStyle(bar).color,
      action: getComputedStyle(action).color,
      close: getComputedStyle(close).color,
      expected: {
        background: system("backgroundColor", "Canvas"),
        color: system("color", "CanvasText"),
        action: system("color", "LinkText"),
        close: system("color", "ButtonText"),
      },
    };
  });
  assert.equal(forced.background, forced.expected.background);
  assert.equal(forced.color, forced.expected.color);
  assert.equal(forced.action, forced.expected.action);
  assert.equal(forced.close, forced.expected.close);
});
