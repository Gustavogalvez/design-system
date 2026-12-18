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
  ".woff2": "font/woff2",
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
    viewport: { width: 900, height: 900 },
    ...options,
  });
  t.after(() => context.close());
  const page = await context.newPage();
  const route = `/__fixture-${fixtureId++}.html`;
  fixtures.set(
    route,
    `<!doctype html>
<html lang="es" data-mode="light">
  <head>
    <meta charset="utf-8" />
    <link rel="stylesheet" href="/src/index.css" />
    <link rel="stylesheet" href="/src/contrast.css" />
  </head>
  <body>${body}</body>
</html>`,
  );
  await page.goto(`${base}${route}`, { waitUntil: "load" });
  return page;
}

const tab = ({ label = "Etiqueta", selected = false, icon = null, extra = "", attrs = "" } = {}) => `
  <button type="button" class="m3-tabs__tab" role="tab" aria-selected="${selected}" ${attrs}>
    ${icon ? `<span class="m3-tabs__icon"><span class="m3-icon m3-icon--24" aria-hidden="true">${icon}</span></span>` : ""}
    ${label ? `<span class="m3-tabs__label">${label}</span>` : ""}
    ${extra}
    <span class="m3-tabs__indicator" aria-hidden="true"></span>
  </button>`;

test("DOM Tabs: geometría, indicador mínimo y badge en línea", async (t) => {
  const page = await openFixture(
    t,
    `
    <div class="m3-tabs" id="plain">
      <div class="m3-tabs__scroller">
        <div class="m3-tabs__list" role="tablist" aria-label="Primarias">
          ${tab({ label: "Resumen", selected: true })}
          ${tab({ label: "Itinerario" })}
        </div>
      </div>
    </div>

    <div class="m3-tabs" id="stacked">
      <div class="m3-tabs__scroller">
        <div class="m3-tabs__list" role="tablist" aria-label="Con icono">
          ${tab({ label: "Mapa", icon: "map", selected: true })}
          ${tab({ label: "Fotos", icon: "photo_library" })}
        </div>
      </div>
    </div>

    <div class="m3-tabs m3-tabs--scrollable" id="short">
      <div class="m3-tabs__scroller">
        <div class="m3-tabs__list" role="tablist" aria-label="Corta">
          ${tab({ label: "A", selected: true })}
          ${tab({ label: "", icon: "home", attrs: 'aria-label="Inicio"' })}
        </div>
      </div>
    </div>

    <div class="m3-tabs m3-tabs--scrollable" id="short-rtl" dir="rtl">
      <div class="m3-tabs__scroller">
        <div class="m3-tabs__list" role="tablist" aria-label="Corta RTL">
          ${tab({ label: "A", selected: true })}
        </div>
      </div>
    </div>

    <div class="m3-tabs" id="badge">
      <div class="m3-tabs__scroller">
        <div class="m3-tabs__list" role="tablist" aria-label="Badges">
          <button type="button" class="m3-tabs__tab" role="tab" aria-selected="true">
            <span class="m3-tabs__label">Mensajes</span>
            <span class="m3-badge" aria-hidden="true">4</span>
            <span class="m3-tabs__indicator" aria-hidden="true"></span>
          </button>
          <button type="button" class="m3-tabs__tab" role="tab" aria-selected="false">
            <span class="m3-tabs__icon"><span class="m3-icon m3-icon--24" aria-hidden="true">inbox</span></span>
            <span class="m3-tabs__label">Bandeja</span>
            <span class="m3-badge" aria-hidden="true">7</span>
            <span class="m3-tabs__indicator" aria-hidden="true"></span>
          </button>
          <button type="button" class="m3-tabs__tab" role="tab" aria-selected="false">
            <span class="m3-tabs__icon m3-badge-anchor">
              <span class="m3-icon m3-icon--24" aria-hidden="true">notifications</span>
              <span class="m3-badge m3-badge--dot" aria-hidden="true"></span>
            </span>
            <span class="m3-tabs__label">Avisos</span>
            <span class="m3-tabs__indicator" aria-hidden="true"></span>
          </button>
        </div>
      </div>
    </div>

    <div class="m3-tabs m3-tabs--secondary" id="secondary">
      <div class="m3-tabs__scroller">
        <div class="m3-tabs__list" role="tablist" aria-label="Secundarias">
          ${tab({ label: "Todos", selected: true })}
          ${tab({ label: "Sin escala", icon: "luggage" })}
        </div>
      </div>
    </div>
    `,
  );

  // Sin animación de entrada del badge para medir geometría en reposo.
  await page.emulateMedia({ reducedMotion: "reduce" });
  const metrics = await page.evaluate(() => {
    const round = (value) => Math.round(value * 10) / 10;
    const rect = (el) => {
      const r = el.getBoundingClientRect();
      return { left: round(r.left), right: round(r.right), top: round(r.top), width: round(r.width), height: round(r.height) };
    };
    const h = (selector) => rect(document.querySelector(selector)).height;
    const scrollerH = (selector) => rect(document.querySelector(`${selector} .m3-tabs__scroller`)).height;
    const shortTabs = [...document.querySelectorAll("#short .m3-tabs__tab")];
    const badgeTabs = [...document.querySelectorAll("#badge .m3-tabs__tab")];
    return {
      heights: {
        plain: h("#plain .m3-tabs__tab"),
        plainScroller: scrollerH("#plain"),
        stacked: h("#stacked .m3-tabs__tab"),
        stackedScroller: scrollerH("#stacked"),
        secondary: h("#secondary .m3-tabs__tab"),
        secondaryIcon: rect(document.querySelectorAll("#secondary .m3-tabs__tab")[1]).height,
        short: h("#short .m3-tabs__tab"),
      },
      wide: {
        label: rect(document.querySelector("#plain .m3-tabs__label")),
        indicator: rect(document.querySelector("#plain .m3-tabs__indicator")),
      },
      shortLabel: rect(shortTabs[0].querySelector(".m3-tabs__label")),
      shortLabelIndicator: rect(shortTabs[0].querySelector(".m3-tabs__indicator")),
      shortRtlLabel: rect(document.querySelector("#short-rtl .m3-tabs__label")),
      shortRtlIndicator: rect(document.querySelector("#short-rtl .m3-tabs__indicator")),
      shortIcon: rect(shortTabs[1].querySelector(".m3-tabs__icon")),
      iconOnlyIndicator: rect(shortTabs[1].querySelector(".m3-tabs__indicator")),
      inlineBadge: {
        label: rect(badgeTabs[0].querySelector(".m3-tabs__label")),
        badge: rect(badgeTabs[0].querySelector(".m3-badge")),
        indicator: rect(badgeTabs[0].querySelector(".m3-tabs__indicator")),
      },
      stackedBadge: {
        label: rect(badgeTabs[1].querySelector(".m3-tabs__label")),
        badge: rect(badgeTabs[1].querySelector(".m3-badge")),
        indicator: rect(badgeTabs[1].querySelector(".m3-tabs__indicator")),
        icon: rect(badgeTabs[1].querySelector(".m3-tabs__icon")),
      },
      dot: rect(badgeTabs[2].querySelector(".m3-badge--dot")),
      secondaryIndicator: {
        tab: rect(document.querySelector("#secondary .m3-tabs__tab")),
        indicator: rect(document.querySelector("#secondary .m3-tabs__indicator")),
        radius: getComputedStyle(document.querySelector("#secondary .m3-tabs__indicator")).borderRadius,
      },
    };
  });

  assert.equal(metrics.heights.plain, 48);
  assert.equal(metrics.heights.plainScroller, 48);
  assert.equal(metrics.heights.stacked, 64);
  assert.equal(metrics.heights.stackedScroller, 64);
  assert.equal(metrics.heights.secondary, 48);
  assert.equal(metrics.heights.secondaryIcon, 48);
  assert.equal(metrics.heights.short, 48);

  const close = (actual, expected, message) =>
    assert.ok(Math.abs(actual - expected) <= 0.2, `${message}: ${actual} vs ${expected}`);

  // Indicador primario: ancho del contenido − 4 cuando supera 24.
  close(
    metrics.wide.indicator.width,
    Math.round((metrics.wide.label.width - 4) * 10) / 10,
    "ancho del indicador primario",
  );
  // Mínimo M3 de 24 dp: etiqueta de una letra e icono solo.
  assert.equal(metrics.shortLabelIndicator.width, 24);
  assert.equal(metrics.iconOnlyIndicator.width, 24);
  assert.equal(metrics.iconOnlyIndicator.height, 3);
  // El indicador mínimo queda centrado sobre su etiqueta/icono, también en RTL.
  const center = (box) => box.left + box.width / 2;
  close(center(metrics.shortLabelIndicator), center(metrics.shortLabel), "centro etiqueta corta");
  close(center(metrics.shortRtlIndicator), center(metrics.shortRtlLabel), "centro etiqueta corta RTL");
  close(center(metrics.iconOnlyIndicator), center(metrics.shortIcon), "centro icono solo");

  // Badge en línea: el indicador abarca etiqueta + badge con sangría de 2.
  close(metrics.inlineBadge.indicator.left, metrics.inlineBadge.label.left + 2, "borde inicial del indicador con badge");
  close(metrics.inlineBadge.indicator.right, metrics.inlineBadge.badge.right - 2, "borde final del indicador con badge");
  // Con icono apilado, el badge en línea se coloca en la fila de la etiqueta.
  assert.ok(metrics.stackedBadge.badge.left >= metrics.stackedBadge.label.right + 3);
  close(
    metrics.stackedBadge.indicator.right,
    metrics.stackedBadge.badge.right - 2,
    "borde final del indicador con icono y badge",
  );
  assert.equal(metrics.dot.width, 6);
  assert.equal(metrics.dot.height, 6);

  // Secundaria: 2 de alto, todo el ancho de la pestaña, sin radio.
  assert.equal(metrics.secondaryIndicator.indicator.height, 2);
  assert.equal(metrics.secondaryIndicator.indicator.width, metrics.secondaryIndicator.tab.width);
  assert.equal(metrics.secondaryIndicator.radius, "0px");
});

test("DOM Tabs: estados, foco, contraste y reduced-motion", async (t) => {
  const page = await openFixture(
    t,
    `
    <div class="m3-tabs" id="primary">
      <div class="m3-tabs__scroller">
        <div class="m3-tabs__list" role="tablist" aria-label="Primarias">
          <button type="button" class="m3-tabs__tab" role="tab" id="p-active" aria-selected="true">
            <span class="m3-tabs__label">Activa</span><span class="m3-tabs__indicator" aria-hidden="true"></span>
          </button>
          <button type="button" class="m3-tabs__tab" role="tab" id="p-inactive" aria-selected="false">
            <span class="m3-tabs__label">Inactiva</span><span class="m3-tabs__indicator" aria-hidden="true"></span>
          </button>
          <button type="button" class="m3-tabs__tab" role="tab" id="p-disabled" aria-selected="false" aria-disabled="true">
            <span class="m3-tabs__label">Apagada</span><span class="m3-tabs__indicator" aria-hidden="true"></span>
          </button>
        </div>
      </div>
    </div>
    <div class="m3-tabs m3-tabs--secondary" id="secondary">
      <div class="m3-tabs__scroller">
        <div class="m3-tabs__list" role="tablist" aria-label="Secundarias">
          <button type="button" class="m3-tabs__tab" role="tab" id="s-active" aria-selected="true">
            <span class="m3-tabs__label">Activa</span><span class="m3-tabs__indicator" aria-hidden="true"></span>
          </button>
          <button type="button" class="m3-tabs__tab" role="tab" id="s-inactive" aria-selected="false">
            <span class="m3-tabs__label">Inactiva</span><span class="m3-tabs__indicator" aria-hidden="true"></span>
          </button>
        </div>
      </div>
    </div>
    `,
  );

  // El puntero arranca en (0, 0) sobre la primera pestaña: muévelo fuera antes
  // de leer el reposo para que no haya un hover en transición (flake de 0.08).
  await page.mouse.move(899, 899);
  // Las capas de estado parten en 0; espera a que cualquier transición
  // inicial termine antes de leer tokens (evita valores intermedios bajo carga).
  await page.waitForFunction(() => {
    const selectors = [
      "#p-active",
      "#p-inactive",
      "#p-disabled",
      "#s-active",
      "#s-inactive",
    ];
    return selectors.every((selector) => {
      const element = document.querySelector(selector);
      return (
        element &&
        !element.matches(":hover") &&
        Number(getComputedStyle(element, "::before").opacity) === 0
      );
    });
  });

  const tokens = await page.evaluate(() => {
    const resolve = (name) => {
      const probe = document.createElement("span");
      probe.style.color = `var(${name})`;
      document.body.append(probe);
      const value = getComputedStyle(probe).color;
      probe.remove();
      return value;
    };
    const layer = (selector) => {
      const el = document.querySelector(selector);
      const style = getComputedStyle(el, "::before");
      return { opacity: style.opacity, background: style.backgroundColor };
    };
    return {
      colors: {
        primary: resolve("--md-sys-color-primary"),
        onSurface: resolve("--md-sys-color-on-surface"),
        onSurfaceVariant: resolve("--md-sys-color-on-surface-variant"),
        secondary: resolve("--md-sys-color-secondary"),
      },
      rest: {
        pActiveColor: getComputedStyle(document.querySelector("#p-active")).color,
        pInactiveColor: getComputedStyle(document.querySelector("#p-inactive")).color,
        pActiveLayer: layer("#p-active"),
        pInactiveLayer: layer("#p-inactive"),
        sActiveColor: getComputedStyle(document.querySelector("#s-active")).color,
        sInactiveColor: getComputedStyle(document.querySelector("#s-inactive")).color,
        sActiveLayer: layer("#s-active"),
        sInactiveLayer: layer("#s-inactive"),
        pointerFine: matchMedia("(hover: hover) and (pointer: fine)").matches,
      },
    };
  });

  assert.equal(tokens.rest.pointerFine, true);
  assert.equal(tokens.rest.pActiveColor, tokens.colors.primary);
  assert.equal(tokens.rest.pInactiveColor, tokens.colors.onSurfaceVariant);
  assert.equal(tokens.rest.pActiveLayer.background, tokens.colors.primary);
  assert.equal(tokens.rest.pInactiveLayer.background, tokens.colors.onSurface);
  assert.equal(tokens.rest.pActiveLayer.opacity, "0");
  assert.equal(tokens.rest.pInactiveLayer.opacity, "0");
  assert.equal(tokens.rest.sActiveColor, tokens.colors.onSurface);
  assert.equal(tokens.rest.sInactiveColor, tokens.colors.onSurfaceVariant);
  // Secundaria: capa on-surface también en la activa (no primary).
  assert.equal(tokens.rest.sActiveLayer.background, tokens.colors.onSurface);
  assert.equal(tokens.rest.sInactiveLayer.background, tokens.colors.onSurface);

  const readState = (selector) =>
    page.evaluate((sel) => {
      const el = document.querySelector(sel);
      return {
        opacity: getComputedStyle(el, "::before").opacity,
        radius: getComputedStyle(el, "::before").borderRadius,
        color: getComputedStyle(el).color,
      };
    }, selector);

  const waitOpacity = async (selector, expected, radius = null) => {
    await page.waitForFunction(
      ({ sel, value, radiusValue }) => {
        const el = document.querySelector(sel);
        if (!el) return false;
        const style = getComputedStyle(el, "::before");
        if (Math.abs(parseFloat(style.opacity) - value) >= 0.001) {
          return false;
        }
        if (radiusValue !== null && style.borderRadius !== radiusValue) {
          return false;
        }
        return true;
      },
      { sel: selector, value: Number(expected), radiusValue: radius },
      { timeout: 3000 },
    );
    return readState(selector);
  };

  // Hover en inactiva primaria: capa 8 %, texto on-surface.
  await page.hover("#p-inactive");
  let state = await waitOpacity("#p-inactive", 0.08);
  assert.ok(Math.abs(Number(state.opacity) - 0.08) < 0.001, state.opacity);
  assert.equal(state.color, tokens.colors.onSurface);

  // Hover en activa primaria: texto primary, capa primary.
  await page.hover("#p-active");
  state = await waitOpacity("#p-active", 0.08);
  assert.ok(Math.abs(Number(state.opacity) - 0.08) < 0.001, state.opacity);
  assert.equal(state.color, tokens.colors.primary);

  // Hover + foco: gana foco (10 %), con anillo de 3 secondary dentro y radio 12.
  await page.mouse.move(0, 0);
  await page.keyboard.press("Tab");
  await page.hover("#p-active");
  state = await waitOpacity("#p-active", 0.1);
  assert.ok(Math.abs(Number(state.opacity) - 0.1) < 0.001, state.opacity);
  const focusRing = await page.evaluate(() => {
    const el = document.querySelector("#p-active");
    const style = getComputedStyle(el);
    return {
      focused: document.activeElement === el,
      width: style.outlineWidth,
      style: style.outlineStyle,
      color: style.outlineColor,
      offset: style.outlineOffset,
      radius: style.borderRadius,
    };
  });
  assert.equal(focusRing.focused, true);
  assert.equal(focusRing.width, "3px");
  assert.equal(focusRing.style, "solid");
  assert.equal(focusRing.color, tokens.colors.secondary);
  assert.equal(focusRing.offset, "-3px");
  assert.equal(focusRing.radius, "12px");

  // Hover + pulsado: gana pulsado (10 %) y la capa pasa a radio 8.
  const box = await page.locator("#p-inactive").boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  state = await waitOpacity("#p-inactive", 0.1, "8px");
  assert.ok(Math.abs(Number(state.opacity) - 0.1) < 0.001, state.opacity);
  assert.equal(state.radius, "8px");
  await page.mouse.up();

  // Deshabilitada (extensión): sin capa ni cursor de mano.
  await page.hover("#p-disabled");
  state = await waitOpacity("#p-disabled", 0);
  assert.equal(state.opacity, "0");
  assert.equal(
    await page.evaluate(() => getComputedStyle(document.querySelector("#p-disabled")).cursor),
    "default",
  );

  // Secundaria: hover/foco/pulsado pasan el texto a on-surface y capa 10 %.
  await page.mouse.move(0, 0);
  await page.hover("#s-inactive");
  state = await waitOpacity("#s-inactive", 0.08);
  assert.equal(state.color, tokens.colors.onSurface);
  assert.ok(Math.abs(Number(state.opacity) - 0.08) < 0.001, state.opacity);

  // prefers-contrast: more → anillo de 4 dentro del borde.
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.querySelector("#p-active").focus({ focusVisible: true }));
  await page.emulateMedia({ contrast: "more" });
  const contrastRing = await page.evaluate(() => {
    const style = getComputedStyle(document.querySelector("#p-active"));
    return { width: style.outlineWidth, offset: style.outlineOffset };
  });
  assert.equal(contrastRing.width, "4px");
  assert.equal(contrastRing.offset, "-4px");
  await page.emulateMedia({ contrast: "no-preference" });

  // prefers-reduced-motion: también el spring del indicador se apaga.
  await page.emulateMedia({ reducedMotion: "reduce" });
  const motion = await page.evaluate(async () => {
    const indicator = document.querySelector(".m3-tabs__indicator");
    const scroller = document.querySelector(".m3-tabs__scroller");
    const read = () => ({
      indicator: getComputedStyle(indicator, "::before").transitionProperty,
      label: getComputedStyle(document.querySelector(".m3-tabs__label")).transitionProperty,
      scroll: getComputedStyle(scroller).scrollBehavior,
    });
    for (let attempt = 0; attempt < 60; attempt += 1) {
      const value = read();
      if (
        value.indicator === "none" &&
        value.label === "none" &&
        value.scroll === "auto"
      ) {
        return value;
      }
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    return read();
  });
  assert.equal(motion.indicator, "none");
  assert.equal(motion.label, "none");
  assert.equal(motion.scroll, "auto");

  // forced-colors: el divisor no suma altura (48/64) y el foco queda dentro.
  await page.emulateMedia({ reducedMotion: "no-preference", forcedColors: "active" });
  const forced = await page.evaluate(async () => {
    const scroller = document.querySelector("#primary .m3-tabs__scroller");
    const tabEl = document.querySelector("#primary .m3-tabs__tab");
    const read = () => {
      const style = getComputedStyle(scroller);
      return {
        scrollerHeight: scroller.getBoundingClientRect().height,
        tabHeight: tabEl.getBoundingClientRect().height,
        shadow: style.boxShadow,
        focusOffset: getComputedStyle(document.querySelector("#p-active")).outlineOffset,
      };
    };
    for (let attempt = 0; attempt < 60; attempt += 1) {
      const value = read();
      if (
        value.scrollerHeight === 48 &&
        value.tabHeight === 48 &&
        /inset/.test(value.shadow) &&
        value.focusOffset === "-3px"
      ) {
        return value;
      }
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    return read();
  });
  assert.equal(forced.scrollerHeight, 48);
  assert.equal(forced.tabHeight, 48);
  assert.match(forced.shadow, /inset/);
  assert.equal(forced.focusOffset, "-3px");
});

test("DOM Tabs behavior: tablists anidados, deshabilitados y activación automática", async (t) => {
  const page = await openFixture(
    t,
    `
    <div class="m3-tabs" id="nested">
      <div class="m3-tabs__scroller">
        <div class="m3-tabs__list" role="tablist" id="outer-list" aria-label="Exterior">
          <button type="button" class="m3-tabs__tab" role="tab" id="o1" aria-selected="true" aria-controls="op1">
            <span class="m3-tabs__label">Uno</span><span class="m3-tabs__indicator" aria-hidden="true"></span>
          </button>
          <button type="button" class="m3-tabs__tab" role="tab" id="o2" aria-selected="false" aria-controls="op2">
            <span class="m3-tabs__label">Dos</span><span class="m3-tabs__indicator" aria-hidden="true"></span>
          </button>
          <button type="button" class="m3-tabs__tab" role="tab" id="o3" aria-selected="false" aria-disabled="true">
            <span class="m3-tabs__label">Tres</span><span class="m3-tabs__indicator" aria-hidden="true"></span>
          </button>
          <div role="tablist" id="inner-list" aria-label="Interior">
            <button type="button" class="m3-tabs__tab" role="tab" id="i1" aria-selected="true">
              <span class="m3-tabs__label">Interior uno</span><span class="m3-tabs__indicator" aria-hidden="true"></span>
            </button>
            <button type="button" class="m3-tabs__tab" role="tab" id="i2" aria-selected="false">
              <span class="m3-tabs__label">Interior dos</span><span class="m3-tabs__indicator" aria-hidden="true"></span>
            </button>
          </div>
        </div>
      </div>
      <div class="m3-tabs__panel" role="tabpanel" id="op1">Uno</div>
      <div class="m3-tabs__panel" role="tabpanel" id="op2" hidden>Dos</div>
    </div>

    <div class="m3-tabs" id="auto">
      <div class="m3-tabs__scroller">
        <div class="m3-tabs__list" role="tablist" id="auto-list" aria-label="Automático">
          <button type="button" class="m3-tabs__tab" role="tab" id="a1" aria-selected="true">
            <span class="m3-tabs__label">Uno</span><span class="m3-tabs__indicator" aria-hidden="true"></span>
          </button>
          <button type="button" class="m3-tabs__tab" role="tab" id="a2" aria-selected="false">
            <span class="m3-tabs__label">Dos</span><span class="m3-tabs__indicator" aria-hidden="true"></span>
          </button>
        </div>
      </div>
    </div>
    `,
  );

  const result = await page.evaluate(async () => {
    const { initTabs } = await import("/src/behaviors/tabs.js");
    const outerList = document.querySelector("#outer-list");
    const innerList = document.querySelector("#inner-list");
    const outer = initTabs(outerList);
    const inner = initTabs(innerList);
    const events = [];
    outerList.addEventListener("m3-tab-change", (event) => {
      if (event.target !== outerList) return;
      events.push({
        tab: event.detail.tab.id,
        previous: event.detail.previousTab?.id ?? null,
        panel: event.detail.panel?.id ?? null,
        bubbles: event.bubbles,
      });
    });
    const outerTabs = outer.tabs.map((el) => el.id);
    const innerTabs = inner.tabs.map((el) => el.id);
    // Seleccionar el tab interior no debe cambiar el exterior.
    document.querySelector("#i2").click();
    const afterInnerClick = outer.selected?.id;
    outer.select("o2", { focus: false });
    const afterSelect = {
      selected: outer.selected?.id,
      op1Hidden: document.querySelector("#op1").hidden,
      op2Hidden: document.querySelector("#op2").hidden,
      tabIndex: [...outerList.querySelectorAll(':scope > [role="tab"]')].map((el) => el.tabIndex),
    };
    // Deshabilitado: select y flechas lo saltan.
    outer.select("o3", { focus: false });
    const afterDisabledSelect = outer.selected?.id;
    outer.select("o1", { focus: false });
    document.querySelector("#o1").focus();
    document.querySelector("#o1").dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }),
    );
    const afterArrow = document.activeElement?.id;
    // destroy limpia listeners y devuelve el tabindex original (sin roving).
    const destroyed = outer.destroy();
    const afterDestroyTabIndex = [...outerList.querySelectorAll(':scope > [role="tab"]')].map(
      (el) => el.getAttribute("tabindex"),
    );

    // Activación automática (patrón APG): la flecha enfoca y selecciona.
    const autoList = document.querySelector("#auto-list");
    const auto = initTabs(autoList, { activation: "automatic" });
    document.querySelector("#a1").focus();
    document.querySelector("#a1").dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }),
    );
    const autoResult = {
      focused: document.activeElement?.id,
      selected: auto.selected?.id,
    };

    return {
      outerTabs,
      innerTabs,
      afterInnerClick,
      afterSelect,
      afterDisabledSelect,
      afterArrow,
      events,
      destroyed,
      afterDestroyTabIndex,
      autoResult,
    };
  });

  assert.deepEqual(result.outerTabs, ["o1", "o2"]);
  assert.deepEqual(result.innerTabs, ["i1", "i2"]);
  assert.equal(result.afterInnerClick, "o1");
  assert.equal(result.afterSelect.selected, "o2");
  assert.equal(result.afterSelect.op1Hidden, true);
  assert.equal(result.afterSelect.op2Hidden, false);
  assert.deepEqual(result.afterSelect.tabIndex, [-1, 0, -1]);
  assert.equal(result.afterDisabledSelect, "o2");
  // Desde o1 la flecha salta o3 (aria-disabled) y vuelve a o2 por el bucle.
  assert.equal(result.afterArrow, "o2");
  assert.deepEqual(result.events[0], {
    tab: "o2",
    previous: "o1",
    panel: "op2",
    bubbles: true,
  });
  assert.equal(result.destroyed, true);
  assert.deepEqual(result.afterDestroyTabIndex, [null, null, null]);
  assert.deepEqual(result.autoResult, { focused: "a2", selected: "a2" });
});

test("DOM Tabs behavior: swipe opt-in de paneles con dirección y RTL", async (t) => {
  const page = await openFixture(
    t,
    `
    <div class="m3-tabs" id="swipe">
      <div class="m3-tabs__scroller">
        <div class="m3-tabs__list" role="tablist" id="swipe-list" aria-label="Paneles">
          <button type="button" class="m3-tabs__tab" role="tab" id="w1" aria-controls="wp1" aria-selected="true">
            <span class="m3-tabs__label">Uno</span><span class="m3-tabs__indicator" aria-hidden="true"></span>
          </button>
          <button type="button" class="m3-tabs__tab" role="tab" id="w2" aria-controls="wp2" aria-selected="false">
            <span class="m3-tabs__label">Dos</span><span class="m3-tabs__indicator" aria-hidden="true"></span>
          </button>
          <button type="button" class="m3-tabs__tab" role="tab" id="w3" aria-controls="wp3" aria-selected="false">
            <span class="m3-tabs__label">Tres</span><span class="m3-tabs__indicator" aria-hidden="true"></span>
          </button>
        </div>
      </div>
      <div class="m3-tabs__panel" role="tabpanel" id="wp1" aria-labelledby="w1" tabindex="0">
        <button type="button" id="wp1-btn">Acción</button>
      </div>
      <div class="m3-tabs__panel" role="tabpanel" id="wp2" aria-labelledby="w2" tabindex="0" hidden>Dos</div>
      <div class="m3-tabs__panel" role="tabpanel" id="wp3" aria-labelledby="w3" tabindex="0" hidden>Tres</div>
    </div>

    <div class="m3-tabs" id="plain">
      <div class="m3-tabs__scroller">
        <div class="m3-tabs__list" role="tablist" id="plain-list" aria-label="Sin swipe">
          <button type="button" class="m3-tabs__tab" role="tab" id="q1" aria-controls="qp1" aria-selected="true">
            <span class="m3-tabs__label">Uno</span><span class="m3-tabs__indicator" aria-hidden="true"></span>
          </button>
          <button type="button" class="m3-tabs__tab" role="tab" id="q2" aria-controls="qp2" aria-selected="false">
            <span class="m3-tabs__label">Dos</span><span class="m3-tabs__indicator" aria-hidden="true"></span>
          </button>
        </div>
      </div>
      <div class="m3-tabs__panel" role="tabpanel" id="qp1" aria-labelledby="q1">Uno</div>
      <div class="m3-tabs__panel" role="tabpanel" id="qp2" aria-labelledby="q2" hidden>Dos</div>
    </div>
    `,
  );

  const result = await page.evaluate(async () => {
    const { initTabs } = await import("/src/behaviors/tabs.js");
    const swipeList = document.querySelector("#swipe-list");
    const swipeRoot = document.querySelector("#swipe");
    const controller = initTabs(swipeList, { swipe: true });
    const plain = initTabs(document.querySelector("#plain-list"));

    // Gestos que no deben cambiar de pestaña: vertical, corto, empiezan en
    // un control interactivo y con ratón.
    const panel1 = document.querySelector("#wp1");
    const panel2 = document.querySelector("#wp2");
    const touchAction = getComputedStyle(panel1).touchAction;
    const hasClass = swipeRoot.classList.contains("m3-tabs--swipe");
    const fire = (target, type, x, y, pointerType = "touch") =>
      target.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          pointerId: 1,
          pointerType,
          isPrimary: true,
          clientX: x,
          clientY: y,
        }),
      );
    const swipe = (target, from, to, y = 200) => {
      fire(target, "pointerdown", from, y);
      fire(target, "pointermove", (from + to) / 2, y);
      fire(target, "pointermove", to, y);
      fire(target, "pointerup", to, y);
    };

    swipe(panel1, 200, 205, 300);
    const afterVertical = controller.selected?.id;
    swipe(panel1, 200, 170);
    const afterShort = controller.selected?.id;
    swipe(document.querySelector("#wp1-btn"), 300, 180);
    const afterInteractive = controller.selected?.id;
    fire(panel1, "pointerdown", 300, 200, "mouse");
    fire(panel1, "pointerup", 180, 200, "mouse");
    const afterMouse = controller.selected?.id;
    // Empieza horizontal pero termina dominado por el eje vertical: no cambia.
    fire(panel1, "pointerdown", 300, 200);
    fire(panel1, "pointermove", 260, 210);
    fire(panel1, "pointermove", 200, 350);
    fire(panel1, "pointerup", 180, 380);
    const afterDiagonal = controller.selected?.id;

    // Swipe a la izquierda (LTR) → siguiente.
    swipe(panel1, 300, 180);
    const afterLeft = controller.selected?.id;
    // Swipe a la derecha → anterior.
    swipe(panel2, 180, 300);
    const afterRight = controller.selected?.id;
    // En el primero, swipe a la derecha no da la vuelta.
    swipe(panel1, 180, 320);
    const afterEdge = controller.selected?.id;

    // RTL invierte el sentido: dedo a la derecha avanza, a la izquierda
    // retrocede (la primera no da la vuelta).
    swipeRoot.dir = "rtl";
    swipe(document.querySelector("#wp1"), 180, 300);
    const afterRtlRight = controller.selected?.id;
    swipe(document.querySelector("#wp2"), 300, 180);
    const afterRtlLeft = controller.selected?.id;

    // Componente por defecto: el swipe no hace nada.
    swipe(document.querySelector("#qp1"), 300, 180);
    const plainSelected = plain.selected?.id;

    // destroy() retira clase y listeners.
    controller.destroy();
    const classAfterDestroy = swipeRoot.classList.contains("m3-tabs--swipe");
    swipeRoot.dir = "ltr";
    swipe(document.querySelector("#wp1"), 300, 180);
    const selectedAfterDestroy = controller.selected?.id;

    return {
      touchAction,
      hasClass,
      afterVertical,
      afterShort,
      afterInteractive,
      afterMouse,
      afterDiagonal,
      afterLeft,
      afterRight,
      afterEdge,
      afterRtlRight,
      afterRtlLeft,
      plainSelected,
      classAfterDestroy,
      selectedAfterDestroy,
    };
  });

  assert.equal(result.touchAction, "pan-y");
  assert.equal(result.hasClass, true);
  assert.equal(result.afterVertical, "w1");
  assert.equal(result.afterShort, "w1");
  assert.equal(result.afterInteractive, "w1");
  assert.equal(result.afterMouse, "w1");
  assert.equal(result.afterDiagonal, "w1");
  assert.equal(result.afterLeft, "w2");
  assert.equal(result.afterRight, "w1");
  assert.equal(result.afterEdge, "w1");
  assert.equal(result.afterRtlRight, "w2");
  assert.equal(result.afterRtlLeft, "w1");
  assert.equal(result.plainSelected, "q1");
  assert.equal(result.classAfterDestroy, false);
  assert.equal(result.selectedAfterDestroy, "w1");
});

test("DOM Tabs behavior: swipe y touch-action solo en paneles propios del tablist", async (t) => {
  const page = await openFixture(
    t,
    `
    <div class="m3-tabs" id="outer-solo">
      <div class="m3-tabs__scroller">
        <div class="m3-tabs__list" role="tablist" id="outer-solo-list" aria-label="Exterior solo">
          <button type="button" class="m3-tabs__tab" role="tab" id="os1" aria-controls="os-p1" aria-selected="true">
            <span class="m3-tabs__label">Ext 1</span><span class="m3-tabs__indicator" aria-hidden="true"></span>
          </button>
          <button type="button" class="m3-tabs__tab" role="tab" id="os2" aria-controls="os-p2" aria-selected="false">
            <span class="m3-tabs__label">Ext 2</span><span class="m3-tabs__indicator" aria-hidden="true"></span>
          </button>
        </div>
      </div>
      <div class="m3-tabs__panel" role="tabpanel" id="os-p1" aria-labelledby="os1" tabindex="0">
        <p id="outer-a-text">Panel exterior</p>
        <div class="m3-tabs" id="inner-plain">
          <div class="m3-tabs__scroller">
            <div class="m3-tabs__list" role="tablist" id="inner-plain-list" aria-label="Interior sin swipe">
              <button type="button" class="m3-tabs__tab" role="tab" id="ip-1" aria-controls="ipa-1" aria-selected="true">
                <span class="m3-tabs__label">Int 1</span><span class="m3-tabs__indicator" aria-hidden="true"></span>
              </button>
              <button type="button" class="m3-tabs__tab" role="tab" id="ip-2" aria-controls="ipa-2" aria-selected="false">
                <span class="m3-tabs__label">Int 2</span><span class="m3-tabs__indicator" aria-hidden="true"></span>
              </button>
            </div>
          </div>
          <div class="m3-tabs__panel" role="tabpanel" id="ipa-1" aria-labelledby="ip-1" tabindex="0">Interior uno</div>
          <div class="m3-tabs__panel" role="tabpanel" id="ipa-2" aria-labelledby="ip-2" tabindex="0" hidden>Interior dos</div>
        </div>
      </div>
      <div class="m3-tabs__panel" role="tabpanel" id="os-p2" aria-labelledby="os2" tabindex="0" hidden>Exterior dos</div>
    </div>

    <div class="m3-tabs" id="outer-swipe">
      <div class="m3-tabs__scroller">
        <div class="m3-tabs__list" role="tablist" id="outer-swipe-list" aria-label="Exterior con swipe">
          <button type="button" class="m3-tabs__tab" role="tab" id="ows1" aria-controls="ows-p1" aria-selected="true">
            <span class="m3-tabs__label">Ext A</span><span class="m3-tabs__indicator" aria-hidden="true"></span>
          </button>
          <button type="button" class="m3-tabs__tab" role="tab" id="ows2" aria-controls="ows-p2" aria-selected="false">
            <span class="m3-tabs__label">Ext B</span><span class="m3-tabs__indicator" aria-hidden="true"></span>
          </button>
        </div>
      </div>
      <div class="m3-tabs__panel" role="tabpanel" id="ows-p1" aria-labelledby="ows1" tabindex="0">
        <p id="outer-b-text">Panel exterior</p>
        <div class="m3-tabs" id="inner-swipe">
          <div class="m3-tabs__scroller">
            <div class="m3-tabs__list" role="tablist" id="inner-swipe-list" aria-label="Interior con swipe">
              <button type="button" class="m3-tabs__tab" role="tab" id="is1" aria-controls="is-p1" aria-selected="true">
                <span class="m3-tabs__label">Int A</span><span class="m3-tabs__indicator" aria-hidden="true"></span>
              </button>
              <button type="button" class="m3-tabs__tab" role="tab" id="is2" aria-controls="is-p2" aria-selected="false">
                <span class="m3-tabs__label">Int B</span><span class="m3-tabs__indicator" aria-hidden="true"></span>
              </button>
            </div>
          </div>
          <div class="m3-tabs__panel" role="tabpanel" id="is-p1" aria-labelledby="is1" tabindex="0">Interior A</div>
          <div class="m3-tabs__panel" role="tabpanel" id="is-p2" aria-labelledby="is2" tabindex="0" hidden>Interior B</div>
        </div>
      </div>
      <div class="m3-tabs__panel" role="tabpanel" id="ows-p2" aria-labelledby="ows2" tabindex="0" hidden>Exterior B</div>
    </div>
    `,
  );

  const result = await page.evaluate(async () => {
    const { initTabs } = await import("/src/behaviors/tabs.js");
    const outerSolo = initTabs(document.querySelector("#outer-solo-list"), { swipe: true });
    const outerSwipe = initTabs(document.querySelector("#outer-swipe-list"), { swipe: true });
    const innerSwipe = initTabs(document.querySelector("#inner-swipe-list"), { swipe: true });

    const fire = (target, type, x, y) =>
      target.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          pointerId: 1,
          pointerType: "touch",
          isPrimary: true,
          clientX: x,
          clientY: y,
        }),
      );
    const swipeLeft = (target) => {
      fire(target, "pointerdown", 300, 200);
      fire(target, "pointermove", 240, 200);
      fire(target, "pointerup", 180, 200);
    };
    const touchAction = {
      outerSoloPanel: getComputedStyle(document.querySelector("#os-p1")).touchAction,
      innerPlainPanel: getComputedStyle(document.querySelector("#ipa-1")).touchAction,
      outerSwipePanel: getComputedStyle(document.querySelector("#ows-p1")).touchAction,
      innerSwipePanel: getComputedStyle(document.querySelector("#is-p1")).touchAction,
    };

    // Solo exterior con swipe: gesto en el panel interior no cambia el exterior.
    swipeLeft(document.querySelector("#ipa-1"));
    const afterInnerPlainSwipe = outerSolo.selected?.id;

    // Gesto en el panel propio del exterior sí cambia el exterior.
    swipeLeft(document.querySelector("#outer-a-text"));
    const afterOuterSoloSwipe = outerSolo.selected?.id;

    // Ambos con swipe: el gesto interior cambia solo el conjunto interior.
    swipeLeft(document.querySelector("#is-p1"));
    const afterInnerSwipe = {
      inner: innerSwipe.selected?.id,
      outer: outerSwipe.selected?.id,
    };

    // Gesto en el panel exterior cambia solo el exterior.
    swipeLeft(document.querySelector("#outer-b-text"));
    const afterOuterSwipe = {
      inner: innerSwipe.selected?.id,
      outer: outerSwipe.selected?.id,
    };

    return {
      touchAction,
      afterInnerPlainSwipe,
      afterOuterSoloSwipe,
      afterInnerSwipe,
      afterOuterSwipe,
    };
  });

  assert.equal(result.touchAction.outerSoloPanel, "pan-y");
  assert.equal(result.touchAction.innerPlainPanel, "auto");
  assert.equal(result.touchAction.outerSwipePanel, "pan-y");
  assert.equal(result.touchAction.innerSwipePanel, "pan-y");
  assert.equal(result.afterInnerPlainSwipe, "os1");
  assert.equal(result.afterOuterSoloSwipe, "os2");
  assert.deepEqual(result.afterInnerSwipe, { inner: "is2", outer: "ows1" });
  assert.deepEqual(result.afterOuterSwipe, { inner: "is2", outer: "ows2" });
});
