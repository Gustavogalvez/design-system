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
  const route = `/__nav-fixture-${fixtureId++}.html`;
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

const NAV_LABELS = ["Inicio", "Buscar", "Perfil"];

function navigationBarMarkup({
  id,
  attrs = "",
  scrollHide = false,
  activeIndex = 0,
} = {}) {
  const items = NAV_LABELS.map((label, index) => {
    const current = index === activeIndex ? ' aria-current="page"' : "";
    const filled = index === activeIndex ? " m3-icon--filled" : "";
    return `
      <li class="m3-navigation-bar__item">
        <a class="m3-navigation-bar__destination" href="#dest-${id}-${index}"${current}>
          <span class="m3-navigation-bar__icon">
            <span class="m3-badge-anchor">
              <span class="m3-icon m3-icon--24${filled}" aria-hidden="true">home</span>
            </span>
          </span>
          <span class="m3-navigation-bar__label">${label}</span>
        </a>
      </li>`;
  }).join("");
  const classes = [
    "m3-navigation-bar",
    scrollHide ? "m3-navigation-bar--scroll-hide" : "",
  ]
    .filter(Boolean)
    .join(" ");
  return `
    <nav id="${id}" class="${classes}" aria-label="Principal" ${attrs}>
      <ul class="m3-navigation-bar__list">${items}</ul>
    </nav>`;
}

test("DOM: navigation bar teclado LTR/RTL, Space, reselección y geometría", async (t) => {
  const page = await openFixture(
    t,
    `<main id="nav-scroller" style="height: 200px; overflow: auto">
       <div style="height: 800px"></div>
     </main>
     ${navigationBarMarkup({
       id: "nav-ltr",
       attrs: 'data-m3-navigation-bar-scroll="#nav-scroller"',
     })}
     <div dir="rtl" lang="ar">${navigationBarMarkup({ id: "nav-rtl" })}</div>
     <button id="outside" type="button">Fuera</button>`,
  );

  const setup = await page.evaluate(async () => {
    const { initNavigationBar } = await import(
      "/src/behaviors/navigation-bar.js"
    );
    const ltr = document.querySelector("#nav-ltr");
    const rtl = document.querySelector("#nav-rtl");
    const first = initNavigationBar(ltr);
    const second = initNavigationBar(ltr);
    const rtlController = initNavigationBar(rtl);
    window.__controllers = { ltr: first, rtl: rtlController };
    return { idempotent: first === second };
  });
  assert.equal(setup.idempotent, true);

  const geometry = await page.evaluate(() => {
    const nav = document.querySelector("#nav-ltr");
    const active = nav.querySelector('[aria-current="page"]');
    const icon = active.querySelector(".m3-navigation-bar__icon");
    const label = active.querySelector(".m3-navigation-bar__label");
    const inactiveLabel = nav.querySelector(
      '.m3-navigation-bar__destination:not([aria-current="page"]) .m3-navigation-bar__label',
    );
    const iconBox = icon.getBoundingClientRect();
    return {
      height: nav.getBoundingClientRect().height,
      shadow: getComputedStyle(nav).boxShadow,
      pillWidth: getComputedStyle(active, "::before").inlineSize,
      pillHeight: getComputedStyle(active, "::before").blockSize,
      icon: [iconBox.width, iconBox.height],
      paddingTop: getComputedStyle(active).paddingTop,
      paddingBottom: getComputedStyle(active).paddingBottom,
      labelLine: getComputedStyle(label).lineHeight,
      activeWeight: getComputedStyle(label).fontWeight,
      inactiveWeight: getComputedStyle(inactiveLabel).fontWeight,
    };
  });
  assert.equal(geometry.height, 64);
  assert.equal(geometry.shadow, "none");
  assert.equal(geometry.pillWidth, "56px");
  assert.equal(geometry.pillHeight, "32px");
  assert.deepEqual(geometry.icon, [56, 32]);
  assert.equal(geometry.paddingTop, "6px");
  assert.equal(geometry.paddingBottom, "6px");
  assert.equal(geometry.labelLine, "16px");
  assert.equal(geometry.activeWeight, "700");
  assert.equal(geometry.inactiveWeight, "500");

  // Foco y teclado en LTR: flechas, Home/End y Space.
  await page.evaluate(() => {
    const nav = document.querySelector("#nav-ltr");
    const links = [...nav.querySelectorAll(".m3-navigation-bar__destination")];
    links[1].addEventListener("click", (event) => {
      event.preventDefault();
      window.__spaceClicks = (window.__spaceClicks ?? 0) + 1;
    });
    links[0].focus();
  });
  await page.keyboard.press("ArrowRight");
  assert.equal(
    await page.evaluate(() =>
      document
        .querySelector("#nav-ltr")
        .querySelectorAll(".m3-navigation-bar__destination")[1]
        .matches(":focus"),
    ),
    true,
  );
  await page.keyboard.press("End");
  assert.equal(
    await page.evaluate(() =>
      document
        .querySelector("#nav-ltr")
        .querySelectorAll(".m3-navigation-bar__destination")[2]
        .matches(":focus"),
    ),
    true,
  );
  await page.keyboard.press("Home");
  assert.equal(
    await page.evaluate(() =>
      document
        .querySelector("#nav-ltr")
        .querySelectorAll(".m3-navigation-bar__destination")[0]
        .matches(":focus"),
    ),
    true,
  );
  // Space activa el enlace no activo y no desplaza la página.
  await page.evaluate(() => {
    document
      .querySelector("#nav-ltr")
      .querySelectorAll(".m3-navigation-bar__destination")[1]
      .focus();
  });
  await page.keyboard.press("Space");
  assert.equal(await page.evaluate(() => window.__spaceClicks), 1);

  // RTL: ArrowRight retrocede y ArrowLeft avanza en el orden DOM.
  await page.evaluate(() => {
    document
      .querySelector("#nav-rtl")
      .querySelectorAll(".m3-navigation-bar__destination")[1]
      .focus();
  });
  await page.keyboard.press("ArrowRight");
  assert.equal(
    await page.evaluate(() =>
      document
        .querySelector("#nav-rtl")
        .querySelectorAll(".m3-navigation-bar__destination")[0]
        .matches(":focus"),
    ),
    true,
  );
  await page.keyboard.press("ArrowLeft");
  assert.equal(
    await page.evaluate(() =>
      document
        .querySelector("#nav-rtl")
        .querySelectorAll(".m3-navigation-bar__destination")[1]
        .matches(":focus"),
    ),
    true,
  );

  // Reseleccionar el destino activo sube el contenedor declarado al inicio.
  await page.emulateMedia({ reducedMotion: "reduce" });
  const scrollBefore = await page.evaluate(() => {
    const scroller = document.querySelector("#nav-scroller");
    scroller.scrollTop = 240;
    return scroller.scrollTop;
  });
  assert.ok(scrollBefore > 0);
  await page.evaluate(() => {
    document
      .querySelector('#nav-ltr [aria-current="page"]')
      .click();
  });
  await page.waitForFunction(
    () => document.querySelector("#nav-scroller").scrollTop === 0,
  );

  // destroy() quita listeners; reinit crea una instancia nueva.
  const lifecycle = await page.evaluate(async () => {
    const { initNavigationBar } = await import(
      "/src/behaviors/navigation-bar.js"
    );
    const nav = document.querySelector("#nav-ltr");
    const current = window.__controllers.ltr;
    current.destroy();
    const links = [...nav.querySelectorAll(".m3-navigation-bar__destination")];
    links[0].focus();
    links[0].dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowRight",
        bubbles: true,
        cancelable: true,
      }),
    );
    const stayedAfterDestroy = document.activeElement === links[0];
    const reinit = initNavigationBar(nav);
    const fresh = reinit !== current;
    reinit.destroy();
    window.__controllers.rtl.destroy();
    return { stayedAfterDestroy, fresh };
  });
  assert.equal(lifecycle.stayedAfterDestroy, true);
  assert.equal(lifecycle.fresh, true);
});

test("DOM: scroll-hide con contenedor hermano declarativo, foco pineado y selector inválido", async (t) => {
  const page = await openFixture(
    t,
    `<main id="sibling-scroll" style="height: 200px; overflow: auto">
       <div style="height: 900px"></div>
     </main>
     ${navigationBarMarkup({
       id: "nav-sibling",
       scrollHide: true,
       attrs: 'data-m3-navigation-bar-scroll="#sibling-scroll"',
     })}
     <button id="outside" type="button">Fuera</button>
     <div id="fallback-wrap" style="height: 160px; overflow: auto">
       <div style="height: 900px"></div>
       ${navigationBarMarkup({
         id: "nav-invalid",
         scrollHide: true,
         attrs: 'data-m3-navigation-bar-scroll="##selector-invalido["',
       })}
     </div>`,
  );

  const setup = await page.evaluate(async () => {
    const { initNavigationBar } = await import(
      "/src/behaviors/navigation-bar.js"
    );
    const sibling = document.querySelector("#nav-sibling");
    const invalid = document.querySelector("#nav-invalid");
    let error = null;
    let controller;
    let invalidController;
    try {
      controller = initNavigationBar(sibling);
      invalidController = initNavigationBar(invalid);
    } catch (caught) {
      error = caught.message;
    }
    window.__scrollControllers = { controller, invalidController };
    return { error, hasController: Boolean(controller) };
  });
  assert.equal(setup.error, null);
  assert.equal(setup.hasController, true);

  const scrollState = await page.evaluate(async () => {
    const scroller = document.querySelector("#sibling-scroll");
    const nav = document.querySelector("#nav-sibling");
    scroller.scrollTop = 140;
    scroller.dispatchEvent(new Event("scroll"));
    const hiddenDown = nav.classList.contains("m3-navigation-bar--hidden");
    scroller.scrollTop = 60;
    scroller.dispatchEvent(new Event("scroll"));
    const hiddenUp = nav.classList.contains("m3-navigation-bar--hidden");
    scroller.scrollTop = 160;
    scroller.dispatchEvent(new Event("scroll"));
    const hiddenAgain = nav.classList.contains("m3-navigation-bar--hidden");
    nav.querySelector(".m3-navigation-bar__destination").focus();
    const hiddenFocused = nav.classList.contains("m3-navigation-bar--hidden");
    document.querySelector("#outside").focus();
    scroller.scrollTop = 260;
    scroller.dispatchEvent(new Event("scroll"));
    const hiddenAfterBlur = nav.classList.contains("m3-navigation-bar--hidden");

    // Selector inválido: se ignora y cae al ancestro desplazable.
    const fallback = document.querySelector("#fallback-wrap");
    const invalidNav = document.querySelector("#nav-invalid");
    fallback.scrollTop = 160;
    fallback.dispatchEvent(new Event("scroll"));
    const invalidHidden = invalidNav.classList.contains(
      "m3-navigation-bar--hidden",
    );

    window.__scrollControllers.controller.destroy();
    const hiddenAfterDestroy = nav.classList.contains(
      "m3-navigation-bar--hidden",
    );
    scroller.scrollTop = 320;
    scroller.dispatchEvent(new Event("scroll"));
    const hiddenAfterDestroyScroll = nav.classList.contains(
      "m3-navigation-bar--hidden",
    );
    window.__scrollControllers.invalidController.destroy();
    return {
      hiddenDown,
      hiddenUp,
      hiddenAgain,
      hiddenFocused,
      hiddenAfterBlur,
      invalidHidden,
      hiddenAfterDestroy,
      hiddenAfterDestroyScroll,
    };
  });

  assert.deepEqual(scrollState, {
    hiddenDown: true,
    hiddenUp: false,
    hiddenAgain: true,
    hiddenFocused: false,
    hiddenAfterBlur: true,
    invalidHidden: true,
    hiddenAfterDestroy: false,
    hiddenAfterDestroyScroll: false,
  });
});

test("DOM: auto-init de navigation bar con script module y contenedor hermano", async (t) => {
  const page = await openFixture(
    t,
    `<main id="auto-scroll" style="height: 200px; overflow: auto">
       <div style="height: 900px"></div>
     </main>
     ${navigationBarMarkup({
       id: "nav-auto",
       scrollHide: true,
       attrs: 'data-m3-navigation-bar-scroll="#auto-scroll"',
     })}
     <script type="module">
       import "/src/behaviors/navigation-bar.js";
       window.__navAutoReady = true;
     </script>`,
    { manual: false },
  );
  await page.waitForFunction(() => window.__navAutoReady === true);
  const auto = await page.evaluate(async () => {
    const scroller = document.querySelector("#auto-scroll");
    const nav = document.querySelector("#nav-auto");
    const link = nav.querySelectorAll(".m3-navigation-bar__destination")[1];
    let clicks = 0;
    link.addEventListener("click", (event) => {
      event.preventDefault();
      clicks += 1;
    });
    link.focus();
    link.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: " ",
        bubbles: true,
        cancelable: true,
      }),
    );
    link.blur();
    scroller.scrollTop = 180;
    scroller.dispatchEvent(new Event("scroll"));
    const hiddenDown = nav.classList.contains("m3-navigation-bar--hidden");
    scroller.scrollTop = 80;
    scroller.dispatchEvent(new Event("scroll"));
    const hiddenUp = nav.classList.contains("m3-navigation-bar--hidden");
    return { clicks, hiddenDown, hiddenUp };
  });
  assert.deepEqual(auto, { clicks: 1, hiddenDown: true, hiddenUp: false });
});

test("DOM: bottom app bar scroll-hide con contenedor hermano declarativo", async (t) => {
  const page = await openFixture(
    t,
    `<main id="bab-scroll" style="height: 200px; overflow: auto">
       <div style="height: 900px"></div>
     </main>
     <nav
       id="bab-demo"
       class="m3-bottom-app-bar m3-bottom-app-bar--scroll-hide"
       data-m3-bottom-app-bar-scroll="#bab-scroll"
       aria-label="Acciones"
     >
       <div class="m3-bottom-app-bar__actions">
         <button class="m3-icon-button" type="button" aria-label="Compartir">
           <span class="m3-icon" aria-hidden="true">share</span>
         </button>
       </div>
       <button class="m3-fab m3-bottom-app-bar__fab" type="button" aria-label="Crear">
         <span class="m3-icon" aria-hidden="true">add</span>
       </button>
     </nav>
     <button id="bab-outside" type="button">Fuera</button>`,
  );
  const state = await page.evaluate(async () => {
    const { initBottomAppBar } = await import(
      "/src/behaviors/bottom-app-bar.js"
    );
    const scroller = document.querySelector("#bab-scroll");
    const bar = document.querySelector("#bab-demo");
    const controller = initBottomAppBar(bar);
    const same = initBottomAppBar(bar) === controller;
    scroller.scrollTop = 160;
    scroller.dispatchEvent(new Event("scroll"));
    const hiddenDown = bar.classList.contains("m3-bottom-app-bar--hidden");
    scroller.scrollTop = 70;
    scroller.dispatchEvent(new Event("scroll"));
    const hiddenUp = bar.classList.contains("m3-bottom-app-bar--hidden");
    scroller.scrollTop = 190;
    scroller.dispatchEvent(new Event("scroll"));
    bar.querySelector("button").focus();
    const hiddenFocused = bar.classList.contains("m3-bottom-app-bar--hidden");
    document.querySelector("#bab-outside").focus();
    scroller.scrollTop = 280;
    scroller.dispatchEvent(new Event("scroll"));
    const hiddenBlur = bar.classList.contains("m3-bottom-app-bar--hidden");
    controller.destroy();
    const hiddenDestroy = bar.classList.contains("m3-bottom-app-bar--hidden");
    return { same, hiddenDown, hiddenUp, hiddenFocused, hiddenBlur, hiddenDestroy };
  });
  assert.deepEqual(state, {
    same: true,
    hiddenDown: true,
    hiddenUp: false,
    hiddenFocused: false,
    hiddenBlur: true,
    hiddenDestroy: false,
  });
});

test("DOM: navigation bar horizontal a 200 % no recorta la etiqueta en vertical", async (t) => {
  const page = await openFixture(
    t,
    `<div style="inline-size: 720px">
      <nav id="nav-horizontal" class="m3-navigation-bar m3-navigation-bar--horizontal" aria-label="Horizontal">
        <ul class="m3-navigation-bar__list">
          <li class="m3-navigation-bar__item">
            <a class="m3-navigation-bar__destination" href="#h1" aria-current="page">
              <span class="m3-navigation-bar__icon"><span class="m3-icon m3-icon--24" aria-hidden="true">home</span></span>
              <span class="m3-navigation-bar__label">Inicio</span>
            </a>
          </li>
          <li class="m3-navigation-bar__item">
            <a class="m3-navigation-bar__destination" href="#h2">
              <span class="m3-navigation-bar__icon"><span class="m3-icon m3-icon--24" aria-hidden="true">search</span></span>
              <span class="m3-navigation-bar__label">Buscar</span>
            </a>
          </li>
        </ul>
      </nav>
    </div>`,
  );
  const result = await page.evaluate(() => {
    document.documentElement.style.fontSize = "32px";
    const label = document.querySelector(
      "#nav-horizontal .m3-navigation-bar__label",
    );
    const style = getComputedStyle(label);
    return {
      fontSize: parseFloat(style.fontSize),
      lineHeight: parseFloat(style.lineHeight),
      clientHeight: label.clientHeight,
      scrollHeight: label.scrollHeight,
      overflow: style.overflow,
    };
  });
  assert.ok(result.fontSize >= 20, `font-size=${result.fontSize}`);
  assert.ok(
    result.lineHeight >= result.fontSize * 1.25,
    `line-height=${result.lineHeight} para ${result.fontSize}px`,
  );
  assert.equal(result.overflow, "hidden");
  assert.ok(
    result.scrollHeight <= result.clientHeight + 1,
    `recorte vertical: ${result.scrollHeight} > ${result.clientHeight}`,
  );
});

test("DOM: nav bar conserva scroll horizontal al reseleccionar y foco inicial pinado en ambas barras", async (t) => {
  const page = await openFixture(
    t,
    `<main id="nav-scroller" style="inline-size: 320px; block-size: 200px; overflow: auto">
       <div style="inline-size: 1200px; block-size: 800px">
         <nav id="nav-horizontal" class="m3-navigation-bar m3-navigation-bar--horizontal m3-navigation-bar--scroll-hide" aria-label="Horizontal">
           <ul class="m3-navigation-bar__list">
             <li class="m3-navigation-bar__item">
               <a class="m3-navigation-bar__destination" href="#h1" id="h1" aria-current="page">
                 <span class="m3-navigation-bar__label">Inicio</span>
               </a>
             </li>
             <li class="m3-navigation-bar__item">
               <a class="m3-navigation-bar__destination" href="#h2" id="h2">
                 <span class="m3-navigation-bar__label">Buscar</span>
               </a>
             </li>
           </ul>
         </nav>
       </div>
     </main>
     <main id="pin-scroller" style="block-size: 200px; overflow: auto"><div style="block-size: 800px"></div></main>
     <nav id="nav-pinned" class="m3-navigation-bar m3-navigation-bar--scroll-hide" aria-label="Pinada">
       <ul class="m3-navigation-bar__list">
         <li class="m3-navigation-bar__item">
           <a class="m3-navigation-bar__destination" href="#p1" id="p1" aria-current="page">
             <span class="m3-navigation-bar__label">Uno</span>
           </a>
         </li>
       </ul>
     </nav>
     <main id="bab-scroller" style="block-size: 200px; overflow: auto"><div style="block-size: 800px"></div></main>
     <nav id="bab" class="m3-bottom-app-bar m3-bottom-app-bar--scroll-hide" aria-label="Acciones">
       <div class="m3-bottom-app-bar__actions">
         <button id="bab-btn" class="m3-icon-button" type="button" aria-label="Compartir">
           <span class="m3-icon" aria-hidden="true">share</span>
         </button>
       </div>
       <button class="m3-fab m3-bottom-app-bar__fab" type="button" aria-label="Crear">
         <span class="m3-icon" aria-hidden="true">add</span>
       </button>
     </nav>`,
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  const result = await page.evaluate(async () => {
    const { initNavigationBar } = await import(
      "/src/behaviors/navigation-bar.js"
    );
    const { initBottomAppBar } = await import(
      "/src/behaviors/bottom-app-bar.js"
    );

    const navScroller = document.getElementById("nav-scroller");
    navScroller.scrollTop = 200;
    navScroller.scrollLeft = 300;
    const navHorizontal = initNavigationBar(
      document.getElementById("nav-horizontal"),
    );
    document.getElementById("h1").click();
    const horizontal = {
      top: navScroller.scrollTop,
      left: navScroller.scrollLeft,
    };

    const pinScroller = document.getElementById("pin-scroller");
    document.getElementById("p1").focus();
    const navPinned = initNavigationBar(
      document.getElementById("nav-pinned"),
      { scrollContainer: pinScroller },
    );
    pinScroller.scrollTop = 160;
    pinScroller.dispatchEvent(new Event("scroll"));
    const navPinnedState = {
      hidden: document
        .getElementById("nav-pinned")
        .classList.contains("m3-navigation-bar--hidden"),
      active: document.activeElement?.id,
    };

    const babScroller = document.getElementById("bab-scroller");
    document.getElementById("bab-btn").focus();
    const bab = initBottomAppBar(document.getElementById("bab"), {
      scrollContainer: babScroller,
    });
    babScroller.scrollTop = 160;
    babScroller.dispatchEvent(new Event("scroll"));
    const babPinnedState = {
      hidden: document
        .getElementById("bab")
        .classList.contains("m3-bottom-app-bar--hidden"),
      active: document.activeElement?.id,
    };

    navHorizontal.destroy();
    navPinned.destroy();
    bab.destroy();
    return { horizontal, navPinnedState, babPinnedState };
  });
  assert.deepEqual(result, {
    horizontal: { top: 0, left: 300 },
    navPinnedState: { hidden: false, active: "p1" },
    babPinnedState: { hidden: false, active: "bab-btn" },
  });
});
