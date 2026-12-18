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
  const context = await browser.newContext({ viewport: { width: 900, height: 700 } });
  t.after(() => context.close());
  const page = await context.newPage();
  if (manual) {
    await page.addInitScript(() => {
      window.__M3_MANUAL_INIT__ = true;
    });
  }
  const route = `/__fixture-${fixtureId++}.html`;
  fixtures.set(
    route,
    `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <link rel="stylesheet" href="/src/index.css" />
  </head>
  <body>${body}</body>
</html>`,
  );
  await page.goto(`${base}${route}`, { waitUntil: "load" });
  return page;
}

const drawerItem = (href, label, current = false) => `
  <li>
    <a class="m3-navigation-drawer__item" href="${href}"${current ? ' aria-current="page"' : ""}>
      <span class="m3-navigation-drawer__indicator">
        <span class="m3-icon" aria-hidden="true">home</span>
        <span class="m3-navigation-drawer__label">${label}</span>
      </span>
    </a>
  </li>`;

test("DOM: drawer dismissible abre/cierra, sincroniza ARIA/inert y destroy-reinit", async (t) => {
  const page = await openFixture(
    t,
    `<div style="display:flex">
      <nav id="dismissible" class="m3-navigation-drawer m3-navigation-drawer--standard m3-navigation-drawer--dismissible"
           data-navigation-drawer-dismissible aria-labelledby="d-title">
        <div class="m3-navigation-drawer__scroll">
          <h3 id="d-title" class="m3-navigation-drawer__headline">Correo</h3>
          <ul class="m3-navigation-drawer__list">${drawerItem("#inbox", "Inicio", true)}</ul>
        </div>
      </nav>
      <div class="content">
        <button id="d-toggle" type="button" data-navigation-drawer-dismissible-toggle="dismissible">Menú</button>
      </div>
    </div>`,
  );

  const state = await page.evaluate(async () => {
    const { initNavigationDrawer, initNavigationDrawers } = await import(
      "/src/behaviors/navigation-drawer.js"
    );
    const root = document.querySelector("#dismissible");
    const toggle = document.querySelector("#d-toggle");
    const drawer = initNavigationDrawer(root);
    const snapshot = () => ({
      open: drawer.isOpen,
      closed: root.classList.contains("m3-navigation-drawer--closed"),
      inert: root.hasAttribute("inert"),
      hidden: root.getAttribute("aria-hidden"),
      expanded: toggle.getAttribute("aria-expanded"),
      focusOnToggle: document.activeElement === toggle,
    });

    const initial = snapshot();
    toggle.focus();
    toggle.click();
    const closed = snapshot();

    // Escape con el foco fuera del panel no cierra el standard dismissible.
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
    );
    const afterOutsideEscape = snapshot();

    // Escape con el foco dentro sí lo cierra y devuelve el foco al disparador.
    toggle.click();
    root.querySelector(".m3-navigation-drawer__item").focus();
    document.activeElement.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
    );
    const afterInsideEscape = snapshot();

    // close({restoreFocus:false}) no mueve el foco al toggle.
    toggle.click();
    root.querySelector(".m3-navigation-drawer__item").focus();
    drawer.close({ restoreFocus: false });
    const afterNoRestore = {
      open: drawer.isOpen,
      focusOnToggle: document.activeElement === toggle,
      focusInsideRoot: root.contains(document.activeElement),
    };

    // destroy() de un dismissible inicialmente abierto restaura estado y ARIA.
    toggle.click();
    drawer.destroy();
    const destroyed = {
      closed: root.classList.contains("m3-navigation-drawer--closed"),
      inert: root.hasAttribute("inert"),
      hidden: root.getAttribute("aria-hidden"),
      expanded: toggle.getAttribute("aria-expanded"),
    };
    const reinstanced = initNavigationDrawer(root);
    const reinit = {
      different: reinstanced !== drawer,
      open: reinstanced.isOpen,
      closed: root.classList.contains("m3-navigation-drawer--closed"),
      inert: root.hasAttribute("inert"),
      expanded: toggle.getAttribute("aria-expanded"),
    };
    const all = initNavigationDrawers();
    reinstanced.destroy();
    return { initial, closed, afterOutsideEscape, afterInsideEscape, afterNoRestore, destroyed, reinit, all: all.length };
  });

  assert.deepEqual(state.initial, {
    open: true,
    closed: false,
    inert: false,
    hidden: null,
    expanded: "true",
    focusOnToggle: false,
  });
  assert.deepEqual(state.closed, {
    open: false,
    closed: true,
    inert: true,
    hidden: "true",
    expanded: "false",
    focusOnToggle: true,
  });
  assert.equal(state.afterOutsideEscape.open, false);
  assert.equal(state.afterInsideEscape.open, false);
  assert.equal(state.afterInsideEscape.focusOnToggle, true);
  assert.deepEqual(state.afterNoRestore, {
    open: false,
    focusOnToggle: false,
    focusInsideRoot: false,
  });
  assert.deepEqual(state.destroyed, {
    closed: false,
    inert: false,
    hidden: null,
    expanded: "true",
  });
  assert.deepEqual(state.reinit, {
    different: true,
    open: true,
    closed: false,
    inert: false,
    expanded: "true",
  });
});

test("DOM: drawer dismissible inicialmente cerrado restaura su estado al destruir", async (t) => {
  const page = await openFixture(
    t,
    `<nav id="closed" class="m3-navigation-drawer m3-navigation-drawer--standard m3-navigation-drawer--dismissible m3-navigation-drawer--closed"
         data-navigation-drawer-dismissible aria-label="Cerrado" inert aria-hidden="true">
       <div class="m3-navigation-drawer__scroll">
         <ul class="m3-navigation-drawer__list">${drawerItem("#a", "Inicio")}</ul>
       </div>
     </nav>
     <button id="closed-toggle" type="button" data-navigation-drawer-dismissible-toggle="closed" aria-expanded="false">Menú</button>`,
  );
  const result = await page.evaluate(async () => {
    const { initNavigationDrawer } = await import("/src/behaviors/navigation-drawer.js");
    const root = document.querySelector("#closed");
    const toggle = document.querySelector("#closed-toggle");
    const drawer = initNavigationDrawer(root);
    const initial = { open: drawer.isOpen, inert: root.hasAttribute("inert"), expanded: toggle.getAttribute("aria-expanded") };
    drawer.destroy();
    return {
      initial,
      destroyed: {
        closed: root.classList.contains("m3-navigation-drawer--closed"),
        inert: root.hasAttribute("inert"),
        hidden: root.getAttribute("aria-hidden"),
        expanded: toggle.getAttribute("aria-expanded"),
      },
    };
  });
  assert.deepEqual(result.initial, { open: false, inert: true, expanded: "false" });
  assert.deepEqual(result.destroyed, {
    closed: true,
    inert: true,
    hidden: "true",
    expanded: "false",
  });
});

test("DOM: swipe LTR/RTL/vertical y Escape en modal; Teclado Space en enlace", async (t) => {
  const modal = `
    <div id="modal" class="m3-navigation-drawer-container" data-navigation-drawer
         data-navigation-drawer-isolate-background="false" data-navigation-drawer-lock-scroll="false">
      <div class="m3-navigation-drawer__scrim" data-navigation-drawer-scrim aria-hidden="true"></div>
      <div class="m3-navigation-drawer m3-navigation-drawer--modal" role="dialog" aria-modal="true" aria-label="Nav" tabindex="-1">
        <div class="m3-navigation-drawer__scroll">
          <a class="m3-navigation-drawer__item" href="#destino">
            <span class="m3-navigation-drawer__indicator"><span class="m3-navigation-drawer__label">Inicio</span></span>
          </a>
        </div>
      </div>
    </div>
    <button id="modal-toggle" type="button" data-navigation-drawer-toggle="modal">Abrir</button>`;
  const page = await openFixture(t, modal);

  const result = await page.evaluate(async () => {
    const { initNavigationDrawer } = await import("/src/behaviors/navigation-drawer.js");
    const draw = document.querySelector("#modal");
    const dialog = draw.querySelector('[role="dialog"]');
    const trigger = document.querySelector("#modal-toggle");
    const drawer = initNavigationDrawer(draw);
    const swipe = (fromX, fromY, toX, toY) => {
      const event = (type, x, y) =>
        dialog.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            pointerId: 7,
            pointerType: "touch",
            isPrimary: true,
            clientX: x,
            clientY: y,
            button: 0,
          }),
        );
      event("pointerdown", fromX, fromY);
      event("pointerup", toX, toY);
    };
    const reopen = () => {
      if (!drawer.isOpen) drawer.open(trigger);
    };

    reopen();
    swipe(300, 200, 180, 205); // LTR: hacia la izquierda cierra
    const ltrClose = !drawer.isOpen;

    reopen();
    swipe(300, 200, 290, 340); // vertical: no cierra
    const verticalStays = drawer.isOpen;

    reopen();
    swipe(180, 200, 300, 205); // LTR: hacia la derecha no cierra
    const wrongDirectionStays = drawer.isOpen;

    document.documentElement.dir = "rtl";
    drawer.close({ restoreFocus: false });
    reopen();
    swipe(180, 200, 300, 205); // RTL: hacia la derecha cierra
    const rtlClose = !drawer.isOpen;

    document.documentElement.dir = "ltr";
    reopen();
    const link = dialog.querySelector("a[href]");
    let clicked = 0;
    link.addEventListener("click", (event) => {
      event.preventDefault();
      clicked += 1;
    });
    link.focus();
    link.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }));
    return { ltrClose, verticalStays, wrongDirectionStays, rtlClose, clicked };
  });

  assert.deepEqual(result, {
    ltrClose: true,
    verticalStays: true,
    wrongDirectionStays: true,
    rtlClose: true,
    clicked: 1,
  });
});

test("DOM: modal aísla el fondo salvo opt-out y restaura al cerrar", async (t) => {
  const page = await openFixture(
    t,
    `<header id="top"><button id="theme" type="button">Tema</button></header>
     <main>
       <div id="embedded" class="m3-navigation-drawer-container m3-navigation-drawer-container--open"
            data-navigation-drawer data-navigation-drawer-isolate-background="false"
            data-navigation-drawer-lock-scroll="false">
         <div class="m3-navigation-drawer__scrim" data-navigation-drawer-scrim aria-hidden="true"></div>
         <div class="m3-navigation-drawer m3-navigation-drawer--modal" role="dialog" aria-modal="true" aria-label="Embebido">
           <div class="m3-navigation-drawer__scroll"><a class="m3-navigation-drawer__item" href="#x">Inicio</a></div>
         </div>
       </div>
       <div id="real" class="m3-navigation-drawer-container"
            data-navigation-drawer data-navigation-drawer-lock-scroll="false">
         <div class="m3-navigation-drawer__scrim" data-navigation-drawer-scrim aria-hidden="true"></div>
         <div class="m3-navigation-drawer m3-navigation-drawer--modal" role="dialog" aria-modal="true" aria-label="Real">
           <div class="m3-navigation-drawer__scroll"><a class="m3-navigation-drawer__item" href="#y">Inicio</a></div>
         </div>
       </div>
     </main>`,
  );
  const result = await page.evaluate(async () => {
    const { initNavigationDrawer } = await import("/src/behaviors/navigation-drawer.js");
    const embedded = initNavigationDrawer(document.querySelector("#embedded"));
    const header = document.querySelector("#top");
    let clicks = 0;
    document.querySelector("#theme").addEventListener("click", () => {
      clicks += 1;
    });
    const embeddedState = {
      headerInert: header.hasAttribute("inert"),
      option: embedded.options.isolateBackground,
    };
    document.querySelector("#theme").focus();
    document.querySelector("#theme").click();
    const themeFocusable = document.activeElement === document.querySelector("#theme");
    embedded.close({ restoreFocus: false });

    const real = initNavigationDrawer(document.querySelector("#real"));
    real.open(document.querySelector("#theme"));
    const isolated = header.hasAttribute("inert");
    real.close();
    return {
      embeddedState,
      themeFocusable,
      clicks,
      isolated,
      released: !header.hasAttribute("inert"),
    };
  });
  assert.deepEqual(result, {
    embeddedState: { headerInert: false, option: false },
    themeFocusable: true,
    clicks: 1,
    isolated: true,
    released: true,
  });
});

test("DOM: rail hide-collapsed contrae con Escape desde disparador externo", async (t) => {
  const page = await openFixture(
    t,
    `<div style="display:flex;block-size:24rem">
       <nav id="rail-hidden" class="m3-navigation-rail m3-navigation-rail--hide-collapsed" aria-label="Oculta">
         <a class="m3-navigation-rail__item" href="#a" aria-current="page">
           <span class="m3-navigation-rail__indicator"><span class="m3-icon" aria-hidden="true">home</span></span>
           <span class="m3-navigation-rail__label">Inicio</span>
         </a>
       </nav>
       <div>
         <button id="rail-toggle" type="button" aria-expanded="false" aria-controls="rail-hidden"
                 data-navigation-rail-toggle>Menú</button>
         <input id="field" aria-label="Campo" />
         <button id="other" type="button">Otro</button>
       </div>
     </div>`,
  );
  const result = await page.evaluate(async () => {
    const { initNavigationRail } = await import("/src/behaviors/navigation-rail.js");
    const rail = document.querySelector("#rail-hidden");
    const toggle = document.querySelector("#rail-toggle");
    const field = document.querySelector("#field");
    const other = document.querySelector("#other");
    const instance = initNavigationRail(rail);
    const pressEscape = (target, init = {}) =>
      target.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true, ...init }),
      );

    toggle.focus();
    toggle.click();
    await new Promise((resolve) => setTimeout(resolve, 400));
    const opened = { expanded: instance.expanded, width: Math.round(rail.getBoundingClientRect().width) };

    // Foco en campo de texto: Escape no contrae.
    field.focus();
    pressEscape(field);
    const afterInputEscape = instance.expanded;

    // Modificadores: Escape no contrae.
    toggle.focus();
    pressEscape(toggle, { altKey: true });
    const afterAltEscape = instance.expanded;

    // Foco en un control ajeno al rail: no se apropiación del Escape.
    other.focus();
    pressEscape(other);
    const afterOtherEscape = instance.expanded;

    // Foco de vuelta en el disparador externo: Escape contrae y conserva foco.
    toggle.focus();
    pressEscape(toggle);
    const afterExternalEscape = {
      expanded: instance.expanded,
      focusOnToggle: document.activeElement === toggle,
      expandedAttr: toggle.getAttribute("aria-expanded"),
    };

    // Foco dentro del rail: Escape contrae y devuelve foco al externo.
    instance.expand();
    rail.querySelector(".m3-navigation-rail__item").focus();
    pressEscape(document.activeElement);
    const afterInsideEscape = {
      expanded: instance.expanded,
      focusOnToggle: document.activeElement === toggle,
    };
    instance.destroy();
    return {
      opened,
      afterInputEscape,
      afterAltEscape,
      afterOtherEscape,
      afterExternalEscape,
      afterInsideEscape,
    };
  });

  assert.equal(result.opened.expanded, true);
  assert.equal(result.opened.width, 260);
  assert.equal(result.afterInputEscape, true);
  assert.equal(result.afterAltEscape, true);
  assert.equal(result.afterOtherEscape, true);
  assert.deepEqual(result.afterExternalEscape, {
    expanded: false,
    focusOnToggle: true,
    expandedAttr: "false",
  });
  assert.deepEqual(result.afterInsideEscape, {
    expanded: false,
    focusOnToggle: true,
  });
});

test("DOM: rail modal hereda aria-labelledby con precedencia y lo restaura", async (t) => {
  const page = await openFixture(
    t,
    `<div id="rail-modal-container" class="m3-navigation-rail-container" data-navigation-rail-modal>
       <div class="m3-navigation-rail__scrim" data-navigation-rail-scrim aria-hidden="true"></div>
       <nav id="rail-modal" class="m3-navigation-rail m3-navigation-rail--expanded m3-navigation-rail--modal"
            aria-labelledby="rail-heading" aria-label="Fallback">
         <h3 id="rail-heading">Principal</h3>
         <a class="m3-navigation-rail__item" href="#a">Inicio</a>
       </nav>
     </div>`,
  );
  const result = await page.evaluate(async () => {
    const { initNavigationRail } = await import("/src/behaviors/navigation-rail.js");
    const container = document.querySelector("#rail-modal-container");
    const instance = initNavigationRail(document.querySelector("#rail-modal"));
    const inherited = {
      labelledby: container.getAttribute("aria-labelledby"),
      label: container.getAttribute("aria-label"),
      role: container.getAttribute("role"),
    };
    instance.destroy();
    return {
      inherited,
      restored: {
        labelledby: container.hasAttribute("aria-labelledby"),
        label: container.hasAttribute("aria-label"),
        role: container.hasAttribute("role"),
      },
    };
  });
  assert.deepEqual(result.inherited, {
    labelledby: "rail-heading",
    label: null,
    role: "dialog",
  });
  assert.deepEqual(result.restored, {
    labelledby: false,
    label: false,
    role: false,
  });
});

test("DOM: preview embebida no inertiza la página; el modal real sí", async (t) => {
  const context = await browser.newContext({ viewport: { width: 1100, height: 900 } });
  t.after(() => context.close());
  const page = await context.newPage();
  await page.goto(`${base}/preview/navigation-drawer.html`, { waitUntil: "networkidle" });

  const embedded = await page.evaluate(() => ({
    topbarInert: document.querySelector(".pv-topbar").hasAttribute("inert"),
    tocInert: document.querySelector(".pv-toc").hasAttribute("inert"),
    themeBefore: document.documentElement.dataset.mode,
    option: document.querySelector("#drawer-open")
      ? true
      : false,
  }));
  assert.equal(embedded.topbarInert, false);
  assert.equal(embedded.tocInert, false);

  // El botón de tema responde con el modal estático abierto.
  await page.locator("[data-pv-theme]").first().click();
  const themeAfter = await page.evaluate(() => document.documentElement.dataset.mode);
  assert.notEqual(themeAfter, embedded.themeBefore);

  // El TOC sigue siendo interactivo (clic en un enlace cambia el hash).
  const firstToc = page.locator("[data-pv-toc] a").first();
  const href = await firstToc.getAttribute("href");
  await firstToc.click();
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(() => location.hash), href);

  // El modal interactivo real (sin opt-out) sigue aislando el fondo.
  await page.keyboard.press("Escape");
  await page.evaluate(async () => {
    const { initNavigationDrawers } = await import("/src/behaviors/navigation-drawer.js");
    const drawer = initNavigationDrawers().find((item) => item.root.id === "drawer-open");
    if (drawer?.isOpen) drawer.close({ restoreFocus: false });
  });
  await page.locator('[data-navigation-drawer-toggle="drawer-interactive"]').click();
  await page.waitForTimeout(100);
  const realIsolated = await page.evaluate(() => {
    const stage = document.querySelector("#drawer-interactive").closest(".stage");
    return stage.querySelector(".stage__content").hasAttribute("inert");
  });
  assert.equal(realIsolated, true);
  await page.keyboard.press("Escape");
});

test("DOM: rail hide-collapsed evita comprimir la etiqueta durante la apertura", async (t) => {
  const page = await openFixture(
    t,
    `<div style="display:flex;block-size:24rem">
       <nav id="rail-anim" class="m3-navigation-rail m3-navigation-rail--hide-collapsed" aria-label="Animada">
         <a class="m3-navigation-rail__item" href="#a" aria-current="page">
           <span class="m3-navigation-rail__indicator"><span class="m3-icon" aria-hidden="true">home</span></span>
           <span class="m3-navigation-rail__label">Inicio</span>
         </a>
       </nav>
       <button id="anim-toggle" type="button" aria-expanded="false" aria-controls="rail-anim"
               data-navigation-rail-toggle>Menú</button>
     </div>`,
  );
  const result = await page.evaluate(async () => {
    const { initNavigationRail } = await import("/src/behaviors/navigation-rail.js");
    const rail = document.querySelector("#rail-anim");
    const toggle = document.querySelector("#anim-toggle");
    const instance = initNavigationRail(rail);
    const style = getComputedStyle(rail);
    const itemStyle = getComputedStyle(rail.querySelector(".m3-navigation-rail__item"));
    const label = rail.querySelector(".m3-navigation-rail__label");
    const before = {
      overflow: style.overflow,
      itemMinInlineSize: itemStyle.minInlineSize,
      labelWidth: Math.round(label.getBoundingClientRect().width),
    };
    toggle.click();
    await new Promise((resolve) => setTimeout(resolve, 90));
    const during = {
      railWidth: Math.round(rail.getBoundingClientRect().width),
      labelWidth: Math.round(label.getBoundingClientRect().width),
      labelHeight: Math.round(label.getBoundingClientRect().height),
    };
    await new Promise((resolve) => setTimeout(resolve, 400));
    const after = {
      railWidth: Math.round(rail.getBoundingClientRect().width),
      labelWidth: Math.round(label.getBoundingClientRect().width),
      labelHeight: Math.round(label.getBoundingClientRect().height),
    };
    instance.destroy();
    return { before, during, after };
  });
  assert.equal(result.before.overflow, "clip");
  assert.notEqual(result.before.itemMinInlineSize, "auto");
  assert.ok(result.during.railWidth > 0 && result.during.railWidth < 260);
  assert.ok(result.during.labelWidth > 30, JSON.stringify(result));
  assert.ok(result.during.labelHeight <= 22, JSON.stringify(result));
  assert.equal(result.after.railWidth, 260);
  assert.ok(result.after.labelWidth > 30);
});

test("DOM: destroy de rail restaura su estado expanded inicial y el scope raíz se inicializa", async (t) => {
  const page = await openFixture(
    t,
    `<div style="display:flex">
       <nav id="rail-std" class="m3-navigation-rail" aria-label="Estándar">
         <a class="m3-navigation-rail__item" href="#inicio" aria-current="page">
           <span class="m3-navigation-rail__indicator"><span class="m3-icon" aria-hidden="true">home</span></span>
           <span class="m3-navigation-rail__label">Inicio</span>
         </a>
       </nav>
       <button id="std-toggle" type="button" data-navigation-rail-toggle
               aria-controls="rail-std" aria-expanded="false">Menú</button>
     </div>
     <nav id="rail-init" class="m3-navigation-rail m3-navigation-rail--expanded" aria-label="Expandido">
       <a class="m3-navigation-rail__item" href="#otro">
         <span class="m3-navigation-rail__indicator"><span class="m3-icon" aria-hidden="true">home</span></span>
         <span class="m3-navigation-rail__label">Otro</span>
       </a>
     </nav>`,
  );
  const result = await page.evaluate(async () => {
    const { initNavigationRail, initNavigationRails } = await import(
      "/src/behaviors/navigation-rail.js"
    );
    const stdRail = document.getElementById("rail-std");
    const stdToggle = document.getElementById("std-toggle");
    const std = initNavigationRail(stdRail);
    std.expand();
    const scopeCount = initNavigationRails(stdRail).length;
    const expandedBefore = stdRail.classList.contains(
      "m3-navigation-rail--expanded",
    );
    const toggleBefore = stdToggle.getAttribute("aria-expanded");
    std.destroy();
    const afterDestroy = {
      expanded: stdRail.classList.contains("m3-navigation-rail--expanded"),
      toggle: stdToggle.getAttribute("aria-expanded"),
    };

    const initialRail = document.getElementById("rail-init");
    const init = initNavigationRail(initialRail);
    init.collapse();
    const collapsed = initialRail.classList.contains(
      "m3-navigation-rail--expanded",
    );
    init.destroy();
    const restored = initialRail.classList.contains(
      "m3-navigation-rail--expanded",
    );
    return {
      scopeCount,
      expandedBefore,
      toggleBefore,
      afterDestroy,
      collapsed,
      restored,
    };
  });
  assert.deepEqual(result, {
    scopeCount: 1,
    expandedBefore: true,
    toggleBefore: "true",
    afterDestroy: { expanded: false, toggle: "false" },
    collapsed: false,
    restored: true,
  });
});
