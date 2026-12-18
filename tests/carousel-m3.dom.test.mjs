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
  const route = `/__carousel-fixture-${fixtureId++}.html`;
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

const item = ({ id, href = `#${id}`, extra = "", attrs = "" } = {}) => `
  <li class="m3-carousel__item" id="${id}" ${attrs}>
    <a class="m3-carousel__link" href="${href}" ${extra}>${id}</a>
  </li>`;

const carousel = ({
  id,
  variant = "",
  style = "",
  dir = "",
  items = "",
  extra = "",
} = {}) => `
  <div class="m3-carousel ${variant}" id="${id}" ${dir ? `dir="${dir}"` : ""}
       role="region" aria-roledescription="carrusel" aria-label="Prueba ${id}"
       style="${style}">
    <ul class="m3-carousel__scroller" role="list">
      ${items}
    </ul>
    ${extra}
  </div>`;

test("DOM Carousel: snap por variante, punto pequeño dinámico y pie al final", async (t) => {
  const page = await openFixture(
    t,
    `
    ${carousel({
      id: "hero",
      variant: "m3-carousel--hero",
      style: "inline-size:412px",
      items: item({ id: "h-1" }) + item({ id: "h-2" }),
    })}
    ${carousel({
      id: "uncontained",
      variant: "m3-carousel--uncontained",
      items: item({ id: "u-1" }) + item({ id: "u-2" }),
    })}
    ${carousel({
      id: "aspect",
      variant: "m3-carousel--multi-aspect",
      items: item({ id: "a-1" }),
    })}
    ${carousel({
      id: "narrow",
      variant: "m3-carousel--multi-browse",
      style: "inline-size:320px",
      items: `
        <li class="m3-carousel__item m3-carousel__item--small" id="n-small">
          <a class="m3-carousel__link" href="#ns">Pequeño</a>
        </li>`,
    })}
    ${carousel({
      id: "wide",
      variant: "m3-carousel--multi-browse",
      style: "inline-size:412px",
      items: `
        <li class="m3-carousel__item m3-carousel__item--small" id="w-small">
          <a class="m3-carousel__link" href="#ws">Pequeño</a>
        </li>`,
    })}
    <div class="m3-carousel__footer" id="footer">
      <a class="m3-button m3-button--text" href="#all">Ver todo</a>
    </div>
    <div dir="rtl">
      <div class="m3-carousel__footer" id="footer-rtl">
        <a class="m3-button m3-button--text" href="#all">Ver todo</a>
      </div>
    </div>
    <div class="m3-carousel__footer m3-carousel__footer--start" id="footer-start">
      <a class="m3-button m3-button--text" href="#all">Ver todo</a>
    </div>
    `,
  );
  const result = await page.evaluate(() => {
    const snap = (id) =>
      getComputedStyle(
        document.querySelector(`#${id} .m3-carousel__scroller`),
      ).scrollSnapType;
    const footer = (id) => {
      const node = document.getElementById(id);
      const style = getComputedStyle(node);
      const link = node.querySelector("a").getBoundingClientRect();
      const box = node.getBoundingClientRect();
      return {
        display: style.display,
        justify: style.justifyContent,
        left: style.paddingLeft,
        right: style.paddingRight,
        top: style.paddingTop,
        linkLeft: Math.round(link.left - box.left),
        linkRight: Math.round(box.right - link.right),
      };
    };
    return {
      hero: snap("hero"),
      uncontained: snap("uncontained"),
      aspect: snap("aspect"),
      narrowSmall: document
        .getElementById("n-small")
        .getBoundingClientRect().width,
      wideSmall: document
        .getElementById("w-small")
        .getBoundingClientRect().width,
      footer: footer("footer"),
      footerRtl: footer("footer-rtl"),
      footerStart: footer("footer-start"),
    };
  });

  assert.equal(result.hero, "x mandatory");
  assert.equal(result.uncontained, "none");
  assert.equal(result.aspect, "none");
  assert.ok(
    Math.abs(result.narrowSmall - 48) < 0.5,
    `pequeño angosto = ${result.narrowSmall}`,
  );
  assert.ok(
    Math.abs(result.wideSmall - 56) < 0.5,
    `pequeño ancho = ${result.wideSmall}`,
  );
  assert.equal(result.footer.display, "flex");
  assert.equal(result.footer.left, "16px");
  assert.equal(result.footer.right, "4px");
  assert.equal(result.footer.top, "4px");
  assert.ok(result.footer.linkRight <= 5, `pie final: ${result.footer.linkRight}`);
  assert.ok(result.footer.linkLeft > 500, `pie al final: ${result.footer.linkLeft}`);
  assert.equal(result.footerRtl.left, "4px");
  assert.equal(result.footerRtl.right, "16px");
  assert.equal(result.footerRtl.top, "4px");
  assert.ok(
    result.footerRtl.linkLeft <= 5,
    `pie RTL al final (izquierda): ${result.footerRtl.linkLeft}`,
  );
  assert.equal(result.footerStart.left, "16px");
  assert.equal(result.footerStart.right, "16px");
  assert.equal(result.footerStart.top, "4px");
  assert.ok(
    result.footerStart.linkLeft <= 17,
    `pie inicio: ${result.footerStart.linkLeft}`,
  );
});

test("DOM Carousel: full-screen apila en vertical con 16 px entre tarjetas", async (t) => {
  const page = await openFixture(
    t,
    carousel({
      id: "fs",
      variant: "m3-carousel--full-screen",
      style: "inline-size:412px; --m3-carousel-full-screen-block-size:420px",
      items:
        item({ id: "fs-1" }) + item({ id: "fs-2" }) + item({ id: "fs-3" }),
    }),
  );
  const result = await page.evaluate(() => {
    const scroller = document.querySelector("#fs .m3-carousel__scroller");
    const style = getComputedStyle(scroller);
    const items = [...scroller.querySelectorAll(".m3-carousel__item")];
    const rects = items.map((node) => node.getBoundingClientRect());
    const before = scroller.scrollTop;
    scroller.scrollTo({ top: scroller.scrollHeight, behavior: "instant" });
    return {
      flexDirection: style.flexDirection,
      overflowX: style.overflowX,
      overflowY: style.overflowY,
      snapType: style.scrollSnapType,
      rowGap: style.rowGap,
      padding: [
        style.paddingTop,
        style.paddingRight,
        style.paddingBottom,
        style.paddingLeft,
      ],
      widths: rects.map((rect) => Math.round(rect.width)),
      heights: rects.map((rect) => Math.round(rect.height)),
      gap: Math.round(rects[1].top - rects[0].top - rects[0].height),
      scrollHeight: scroller.scrollHeight,
      clientHeight: scroller.clientHeight,
      scrollWidth: scroller.scrollWidth,
      clientWidth: scroller.clientWidth,
      before,
      after: scroller.scrollTop,
    };
  });

  assert.equal(result.flexDirection, "column");
  assert.equal(result.overflowX, "hidden");
  assert.equal(result.overflowY, "auto");
  assert.equal(result.snapType, "y mandatory");
  assert.equal(result.rowGap, "16px");
  assert.deepEqual(result.padding, ["0px", "0px", "0px", "0px"]);
  assert.deepEqual(result.widths, [412, 412, 412]);
  assert.deepEqual(result.heights, [420, 420, 420]);
  assert.equal(result.gap, 16);
  assert.equal(result.scrollHeight, 3 * 420 + 2 * 16);
  assert.equal(result.scrollWidth, result.clientWidth);
  assert.equal(result.before, 0);
  assert.ok(result.after > 0, "debe poder desplazarse en vertical");
});

test("DOM Carousel: movimiento reducido elimina padding lateral y parallax", async (t) => {
  const page = await openFixture(
    t,
    carousel({
      id: "rm",
      variant: "m3-carousel--hero",
      style: "inline-size:412px",
      items: item({ id: "r-1" }) + item({ id: "r-2" }),
    }),
    { reducedMotion: "reduce" },
  );
  const result = await page.evaluate(() => {
    const scroller = document.querySelector("#rm .m3-carousel__scroller");
    const style = getComputedStyle(scroller);
    return {
      paddingLeft: style.paddingLeft,
      paddingRight: style.paddingRight,
      scrollPaddingLeft: style.scrollPaddingLeft,
      scrollPaddingRight: style.scrollPaddingRight,
      scrollBehavior: style.scrollBehavior,
      animations: [...document.querySelectorAll("#rm .m3-carousel__media")].flatMap(
        (node) => node.getAnimations().map((animation) => animation.animationName),
      ),
    };
  });

  assert.equal(result.paddingLeft, "0px");
  assert.equal(result.paddingRight, "0px");
  assert.equal(result.scrollPaddingLeft, "0px");
  assert.equal(result.scrollPaddingRight, "0px");
  assert.equal(result.scrollBehavior, "auto");
  assert.ok(!result.animations.includes("m3-carousel-parallax"));
});

test("DOM Carousel: flechas navegan entre elementos (horizontal, RTL y full-screen)", async (t) => {
  const page = await openFixture(
    t,
    `
    ${carousel({
      id: "kb",
      style: "inline-size:400px",
      items:
        item({ id: "k-1" }) +
        item({ id: "k-2", attrs: 'aria-disabled="true"' }) +
        item({ id: "k-3" }),
    })}
    ${carousel({
      id: "kb-rtl",
      dir: "rtl",
      style: "inline-size:400px",
      items: item({ id: "kr-1" }) + item({ id: "kr-2" }),
    })}
    ${carousel({
      id: "kb-fs",
      variant: "m3-carousel--full-screen",
      style: "inline-size:400px; --m3-carousel-full-screen-block-size:300px",
      items: item({ id: "kf-1" }) + item({ id: "kf-2" }),
    })}
    `,
  );

  await page.evaluate(async () => {
    await import("/src/behaviors/carousel.js");
  });
  await page.locator("#kb .m3-carousel__link").first().focus();
  await page.keyboard.press("ArrowRight");
  assert.equal(
    await page.evaluate(() => document.activeElement.getAttribute("href")),
    "#k-3",
    "debe saltar el elemento deshabilitado",
  );
  await page.keyboard.press("ArrowLeft");
  assert.equal(
    await page.evaluate(() => document.activeElement.getAttribute("href")),
    "#k-1",
  );
  await page.keyboard.press("ArrowUp");
  assert.equal(
    await page.evaluate(() => document.activeElement.getAttribute("href")),
    "#k-1",
    "arriba/abajo no se capturan en horizontal",
  );

  await page.locator("#kb-rtl .m3-carousel__link").first().focus();
  await page.keyboard.press("ArrowLeft");
  assert.equal(
    await page.evaluate(() => document.activeElement.getAttribute("href")),
    "#kr-2",
    "en RTL la flecha izquierda avanza",
  );

  await page.locator("#kb-fs .m3-carousel__link").first().focus();
  await page.keyboard.press("ArrowDown");
  assert.equal(
    await page.evaluate(() => document.activeElement.getAttribute("href")),
    "#kf-2",
  );
  await page.keyboard.press("ArrowUp");
  assert.equal(
    await page.evaluate(() => document.activeElement.getAttribute("href")),
    "#kf-1",
  );
});

test("DOM Carousel: cada enlace describe su posición y destroy lo restaura", async (t) => {
  const page = await openFixture(
    t,
    carousel({
      id: "pos",
      style: "inline-size:400px",
      items: `
        <li class="m3-carousel__item">
          <a class="m3-carousel__link" href="#p-1" aria-describedby="extra">Uno</a>
        </li>
        <li class="m3-carousel__item">
          <a class="m3-carousel__link" href="#p-2" aria-label="Solo etiqueta">Dos</a>
        </li>
        <li class="m3-carousel__item">
          <a class="m3-carousel__link" href="#p-3">Tres</a>
        </li>
        <span id="extra">Extra</span>`,
    }),
  );
  const result = await page.evaluate(async () => {
    const { initCarousel } = await import("/src/behaviors/carousel.js");
    const root = document.getElementById("pos");
    const controller = initCarousel(root);
    const links = [...root.querySelectorAll(".m3-carousel__link")];
    const read = () =>
      links.map((link) => {
        const ids = (link.getAttribute("aria-describedby") || "")
          .split(/\s+/)
          .filter(Boolean);
        return {
          ids,
          texts: ids.map(
            (id) => document.getElementById(id)?.textContent ?? null,
          ),
        };
      });
    const during = read();
    const spansDuring = root.querySelectorAll(".m3-carousel__position").length;
    controller.destroy();
    return {
      during,
      spansDuring,
      after: read(),
      spansAfter: root.querySelectorAll(".m3-carousel__position").length,
    };
  });

  assert.deepEqual(
    result.during.map((entry) => entry.texts),
    [["Extra", "1 de 3"], ["2 de 3"], ["3 de 3"]],
  );
  assert.equal(result.spansDuring, 3);
  assert.deepEqual(result.after[0].ids, ["extra"]);
  assert.deepEqual(result.after[1].ids, []);
  assert.deepEqual(result.after[2].ids, []);
  assert.equal(result.spansAfter, 0);
});

test("DOM Carousel: clic en un punto desplaza el scroller sin saltar la página", async (t) => {
  const page = await openFixture(
    t,
    `
    <div style="block-size:1600px"></div>
    ${carousel({
      id: "dots",
      style: "inline-size:220px",
      items: item({ id: "d-1" }) + item({ id: "d-2" }),
      extra: `
        <div class="m3-carousel__dots" role="group" aria-label="Posiciones">
          <a class="m3-carousel__dot" href="#d-1" aria-current="true" aria-label="1">
            <span class="m3-carousel__dot-mark" aria-hidden="true"></span>
          </a>
          <a class="m3-carousel__dot" href="#d-2" aria-label="2">
            <span class="m3-carousel__dot-mark" aria-hidden="true"></span>
          </a>
        </div>`,
    })}
    <div style="block-size:1600px"></div>
    `,
  );
  const result = await page.evaluate(async () => {
    const { initCarousel } = await import("/src/behaviors/carousel.js");
    const root = document.getElementById("dots");
    initCarousel(root);
    const scroller = root.querySelector(".m3-carousel__scroller");
    const dot = root.querySelectorAll(".m3-carousel__dot")[1];
    const rootTop = root.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: rootTop + 60, behavior: "instant" });
    const beforeY = window.scrollY;
    let prevented = false;
    document.addEventListener(
      "click",
      (event) => {
        prevented = event.defaultPrevented;
      },
      { once: true },
    );
    dot.click();
    await new Promise((resolve) => setTimeout(resolve, 700));
    return {
      prevented,
      hash: location.hash,
      scrollLeft: scroller.scrollLeft,
      current: [...root.querySelectorAll(".m3-carousel__dot")].findIndex(
        (node) => node.getAttribute("aria-current") === "true",
      ),
      beforeY,
      afterY: window.scrollY,
    };
  });

  assert.equal(result.prevented, true);
  assert.equal(result.hash, "#d-2");
  assert.ok(result.scrollLeft > 50, `scrollLeft = ${result.scrollLeft}`);
  assert.equal(result.current, 1);
  assert.ok(result.beforeY > 1000, `scrollY inicial = ${result.beforeY}`);
  assert.equal(
    result.afterY,
    result.beforeY,
    "el clic en el punto no debe mover el scroll vertical de la página",
  );
});

test("DOM Carousel: clic en punto alinea start, centro y RTL con rects", async (t) => {
  const dots = (prefix) => `
    <div class="m3-carousel__dots" role="group" aria-label="Posiciones">
      <a class="m3-carousel__dot" href="#${prefix}-1" aria-current="true">
        <span class="m3-carousel__dot-mark" aria-hidden="true"></span>
      </a>
      <a class="m3-carousel__dot" href="#${prefix}-2">
        <span class="m3-carousel__dot-mark" aria-hidden="true"></span>
      </a>
      <a class="m3-carousel__dot" href="#${prefix}-3">
        <span class="m3-carousel__dot-mark" aria-hidden="true"></span>
      </a>
    </div>`;
  const fixedItems = (prefix) =>
    item({ id: `${prefix}-1`, attrs: 'style="flex:0 0 200px"' }) +
    item({ id: `${prefix}-2`, attrs: 'style="flex:0 0 200px"' }) +
    item({ id: `${prefix}-3`, attrs: 'style="flex:0 0 200px"' });
  const page = await openFixture(
    t,
    `
    ${carousel({
      id: "align-ltr",
      style: "inline-size:250px; --m3-carousel-snap-type:none",
      items: fixedItems("al"),
      extra: dots("al"),
    })}
    ${carousel({
      id: "align-rtl",
      dir: "rtl",
      style: "inline-size:250px; --m3-carousel-snap-type:none",
      items: fixedItems("ar"),
      extra: dots("ar"),
    })}
    ${carousel({
      id: "align-center",
      variant: "m3-carousel--center-aligned-hero",
      style: "inline-size:300px; --m3-carousel-item-size:180px",
      items: fixedItems("ac"),
      extra: dots("ac"),
    })}
    `,
  );
  const result = await page.evaluate(async () => {
    await import("/src/behaviors/carousel.js");
    const measure = async (id) => {
      const root = document.getElementById(id);
      root.querySelectorAll(".m3-carousel__dot")[1].click();
      await new Promise((resolve) => setTimeout(resolve, 700));
      const scroller = root.querySelector(".m3-carousel__scroller");
      const target = root.querySelectorAll(".m3-carousel__item")[1];
      const sr = scroller.getBoundingClientRect();
      const ir = target.getBoundingClientRect();
      const style = getComputedStyle(scroller);
      return {
        scrollerLeft: sr.left,
        scrollerRight: sr.right,
        scrollerCenter: sr.left + sr.width / 2,
        itemLeft: ir.left,
        itemRight: ir.right,
        itemCenter: ir.left + ir.width / 2,
        paddingLeft: parseFloat(style.paddingLeft),
        paddingRight: parseFloat(style.paddingRight),
      };
    };
    return {
      ltr: await measure("align-ltr"),
      rtl: await measure("align-rtl"),
      center: await measure("align-center"),
    };
  });

  assert.ok(
    Math.abs(
      result.ltr.itemLeft -
        (result.ltr.scrollerLeft + result.ltr.paddingLeft),
    ) < 2,
    `LTR start: ${JSON.stringify(result.ltr)}`,
  );
  assert.ok(
    Math.abs(
      result.rtl.itemRight -
        (result.rtl.scrollerRight - result.rtl.paddingRight),
    ) < 2,
    `RTL start: ${JSON.stringify(result.rtl)}`,
  );
  assert.ok(
    Math.abs(result.center.itemCenter - result.center.scrollerCenter) < 2,
    `centro: ${JSON.stringify(result.center)}`,
  );
});

test("DOM Carousel: parallax de full-screen usa el eje block", async (t) => {
  const media = `
    <img
      class="m3-carousel__media"
      alt=""
      src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Crect width='10' height='10' fill='%23000'/%3E%3C/svg%3E"
    />`;
  const fullItem = (id) => `
    <li class="m3-carousel__item" id="${id}">
      <a class="m3-carousel__link" href="#${id}">
        ${media}
        <span class="m3-carousel__content">${id}</span>
      </a>
    </li>`;
  const page = await openFixture(
    t,
    carousel({
      id: "fs-parallax",
      variant: "m3-carousel--full-screen",
      style: "inline-size:412px; --m3-carousel-full-screen-block-size:420px",
      items: fullItem("fsp-1") + fullItem("fsp-2"),
    }),
  );
  const result = await page.evaluate(async () => {
    const root = document.getElementById("fs-parallax");
    const scroller = root.querySelector(".m3-carousel__scroller");
    const mediaNode = root.querySelectorAll(".m3-carousel__media")[1];
    const read = () => {
      const style = getComputedStyle(mediaNode);
      return {
        name: style.animationName,
        timeline: style.animationTimeline,
        translate: style.translate,
      };
    };
    const before = read();
    scroller.scrollTo({ top: scroller.scrollHeight, behavior: "instant" });
    await new Promise((resolve) => setTimeout(resolve, 200));
    return {
      supported: CSS.supports("animation-timeline: view()"),
      before,
      after: read(),
    };
  });

  assert.ok(result.supported, "el navegador debe soportar view()");
  assert.equal(result.before.name, "m3-carousel-parallax-block");
  // `view(block)` es el eje por defecto: el motor lo serializa como `view()`.
  assert.match(result.before.timeline, /^view\((block)?\)$/);
  assert.notEqual(
    result.after.translate,
    result.before.translate,
    "el parallax vertical debe cambiar al desplazar full-screen",
  );
});

test("DOM Carousel: initCarousels acepta el propio carrusel como ámbito", async (t) => {
  const page = await openFixture(
    t,
    carousel({
      id: "scope-carousel",
      items: item({ id: "scope-1" }) + item({ id: "scope-2" }),
    }),
  );
  const result = await page.evaluate(async () => {
    const { initCarousel, initCarousels } = await import(
      "/src/behaviors/carousel.js"
    );
    const root = document.getElementById("scope-carousel");
    const list = initCarousels(root);
    return { length: list.length, same: list[0] === initCarousel(root) };
  });
  assert.deepEqual(result, { length: 1, same: true });
});
