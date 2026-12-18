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

async function openFixture(t, body) {
  const context = await browser.newContext({ viewport: { width: 900, height: 700 } });
  t.after(() => context.close());
  const page = await context.newPage();
  const route = `/__chips-fixture-${fixtureId++}.html`;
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

const action = (label) => `<button class="m3-chip__action" type="button" aria-label="${label}">
  <span class="m3-icon m3-icon--18" aria-hidden="true">close</span>
</button>`;

const multiFixture = `
  <div id="wrap-input" class="m3-chip-multi">
    <button class="m3-chip m3-chip--input" type="button">
      <span class="m3-chip__label">Ana</span>
    </button>
    ${action("Quitar Ana")}
  </div>
  <div id="wrap-avatar" class="m3-chip-multi">
    <button class="m3-chip m3-chip--input" type="button">
      <span class="m3-chip__avatar" data-initial="A" aria-hidden="true"></span>
      <span class="m3-chip__label">Ana</span>
    </button>
    ${action("Quitar Ana")}
  </div>
  <div id="wrap-morph" class="m3-chip-multi">
    <button class="m3-chip m3-chip--morph" type="button" aria-pressed="false">
      <span class="m3-icon m3-icon--18 m3-chip__check" aria-hidden="true">check</span>
      <span class="m3-chip__label">Activos</span>
    </button>
    ${action("Más opciones")}
  </div>
  <div id="wrap-filter" class="m3-chip-multi">
    <button class="m3-chip" type="button" aria-pressed="false">
      <span class="m3-chip__label">Todos</span>
    </button>
    ${action("Más opciones")}
  </div>
`;

test("DOM: radios de multiacción siguen al chip principal (sin :has anidado)", async (t) => {
  const page = await openFixture(t, multiFixture);
  const measure = () =>
    page.evaluate(() =>
      Object.fromEntries(
        ["wrap-input", "wrap-avatar", "wrap-morph", "wrap-filter"].map((id) => {
          const wrap = document.getElementById(id);
          const main = wrap.querySelector(".m3-chip");
          const action = wrap.querySelector(".m3-chip__action");
          const mainStyle = getComputedStyle(main);
          const actionStyle = getComputedStyle(action);
          return [
            id,
            {
              main: mainStyle.borderRadius,
              actionEnd: [
                actionStyle.borderTopRightRadius,
                actionStyle.borderBottomRightRadius,
              ],
              actionStart: [
                actionStyle.borderTopLeftRadius,
                actionStyle.borderBottomLeftRadius,
              ],
              mainEnd: mainStyle.paddingInlineEnd,
            },
          ];
        }),
      ),
    );
  const initial = await measure();
  assert.deepEqual(initial["wrap-input"].actionEnd, ["12px", "12px"]);
  assert.deepEqual(initial["wrap-input"].actionStart, ["0px", "0px"]);
  assert.equal(initial["wrap-input"].main, "12px");
  assert.deepEqual(initial["wrap-avatar"].actionEnd, ["16px", "16px"]);
  assert.deepEqual(initial["wrap-morph"].actionEnd, ["12px", "12px"]);
  assert.equal(initial["wrap-morph"].main, "12px");
  assert.deepEqual(initial["wrap-filter"].actionEnd, ["8px", "8px"]);
  assert.equal(initial["wrap-filter"].main, "8px");
  assert.equal(initial["wrap-input"].mainEnd, "30px");

  const selected = await page.evaluate(() => {
    const select = (id) => {
      const wrap = document.getElementById(id);
      const main = wrap.querySelector(".m3-chip");
      main.classList.add("m3-chip--selected");
      main.setAttribute("aria-pressed", "true");
      const action = wrap.querySelector(".m3-chip__action");
      const actionStyle = getComputedStyle(action);
      return {
        main: getComputedStyle(main).borderRadius,
        actionEnd: [
          actionStyle.borderTopRightRadius,
          actionStyle.borderBottomRightRadius,
        ],
      };
    };
    return { input: select("wrap-input"), morph: select("wrap-morph") };
  });
  assert.equal(selected.input.main, "16px");
  assert.deepEqual(selected.input.actionEnd, ["16px", "16px"]);
  assert.equal(selected.morph.main, "16px");
  assert.deepEqual(selected.morph.actionEnd, ["16px", "16px"]);
});

test("DOM: objetivos 48 × 48 reales en multiacción sin solapar la acción", async (t) => {
  const page = await openFixture(
    t,
    `<div style="display: grid; gap: 60px; justify-items: start">${multiFixture}</div>`,
  );
  const hit = await page.evaluate(() => {
    const wrap = document.getElementById("wrap-input");
    const main = wrap.querySelector(".m3-chip");
    const action = wrap.querySelector(".m3-chip__action");
    const mr = main.getBoundingClientRect();
    const ar = action.getBoundingClientRect();
    const at = (x, y) => document.elementFromPoint(x, y);
    const isMain = (el) => el === main || main.contains(el);
    const isAction = (el) => el === action || action.contains(el);
    const mainTarget = getComputedStyle(main, "::after");
    const actionTarget = getComputedStyle(action, "::after");
    return {
      pointerFine: matchMedia("(pointer: fine)").matches,
      mainTarget: {
        top: mainTarget.insetBlockStart,
        bottom: mainTarget.insetBlockEnd,
        start: mainTarget.insetInlineStart,
        end: mainTarget.insetInlineEnd,
      },
      actionTarget: {
        top: actionTarget.insetBlockStart,
        bottom: actionTarget.insetBlockEnd,
        start: actionTarget.insetInlineStart,
        end: actionTarget.insetInlineEnd,
      },
      checks: {
        mainTopInside: isMain(at(mr.left + mr.width / 2, mr.top - 7)),
        mainTopOutside: !isMain(at(mr.left + mr.width / 2, mr.top - 10)),
        mainBottomInside: isMain(at(mr.left + mr.width / 2, mr.bottom + 7)),
        mainBottomOutside: !isMain(at(mr.left + mr.width / 2, mr.bottom + 10)),
        mainStartInside: isMain(at(mr.left - 7, mr.top + mr.height / 2)),
        mainStartOutside: !isMain(at(mr.left - 10, mr.top + mr.height / 2)),
        mainOverAction: isAction(at(ar.left + ar.width / 2, ar.top + ar.height / 2)),
        /* El objetivo del principal acaba donde empieza el de la acción (7 px
           a la izquierda del botón de 34): sin solape de objetivos. */
        mainBeforeAction: isMain(at(ar.left - 8, ar.top + ar.height / 2)),
        actionTargetStrip: isAction(at(ar.left - 6, ar.top + ar.height / 2)),
        actionTopInside: isAction(at(ar.left + ar.width / 2, ar.top - 7)),
        actionTopOutside: !isAction(at(ar.left + ar.width / 2, ar.top - 10)),
        actionBottomInside: isAction(at(ar.left + ar.width / 2, ar.bottom + 7)),
        actionBottomOutside: !isAction(at(ar.left + ar.width / 2, ar.bottom + 10)),
        actionEndInside: isAction(at(ar.right + 6, ar.top + ar.height / 2)),
        actionEndOutside: !isAction(at(ar.right + 9, ar.top + ar.height / 2)),
      },
      actionRect: { width: ar.width, height: ar.height },
    };
  });
  assert.equal(hit.pointerFine, true);
  assert.deepEqual(hit.mainTarget, {
    top: "-9px",
    bottom: "-9px",
    start: "-9px",
    end: "40px",
  });
  assert.deepEqual(hit.actionTarget, {
    top: "-8px",
    bottom: "-8px",
    start: "-7px",
    end: "-7px",
  });
  assert.deepEqual(hit.actionRect, { width: 34, height: 32 });
  for (const [name, value] of Object.entries(hit.checks)) {
    assert.equal(value, true, name);
  }
});

test("DOM: acción bloqueada y sin capa si el chip principal está disabled", async (t) => {
  const page = await openFixture(
    t,
    `<div id="wrap-disabled" class="m3-chip-multi">
      <button class="m3-chip m3-chip--input" type="button" disabled>
        <span class="m3-chip__label">Dani</span>
      </button>
      ${action("Quitar Dani")}
    </div>`,
  );
  const result = await page.evaluate(() => {
    const action = document.querySelector(".m3-chip__action");
    window.__actionClicks = 0;
    action.addEventListener("click", () => {
      window.__actionClicks += 1;
    });
    const rect = action.getBoundingClientRect();
    const style = getComputedStyle(action);
    return {
      pointerEvents: style.pointerEvents,
      cursor: style.cursor,
      clickPoint: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
    };
  });
  await page.mouse.click(result.clickPoint.x, result.clickPoint.y);
  await page.mouse.move(result.clickPoint.x, result.clickPoint.y);
  const state = await page.evaluate(() => {
    const action = document.querySelector(".m3-chip__action");
    const hovered = action.matches(":hover");
    action.focus();
    return {
      clicks: window.__actionClicks,
      hovered,
      layerOpacity: getComputedStyle(action, "::before").opacity,
      focused: document.activeElement === action,
    };
  });
  assert.equal(result.pointerEvents, "none");
  assert.equal(result.cursor, "not-allowed");
  assert.equal(state.clicks, 0);
  assert.equal(state.hovered, false);
  assert.equal(state.layerOpacity, "0");
  assert.equal(state.focused, true);
  const preview = await page.context().newPage();
  await preview.goto(`${base}/preview/chip.html`, { waitUntil: "load" });
  const demo = await preview.evaluate(() => {
    const wrap = [...document.querySelectorAll(".m3-chip-multi")].find((el) =>
      el.querySelector(".m3-chip:disabled"),
    );
    const action = wrap?.querySelector(".m3-chip__action");
    return action
      ? {
          disabled: action.disabled,
          pointerEvents: getComputedStyle(action).pointerEvents,
        }
      : null;
  });
  assert.deepEqual(demo, { disabled: true, pointerEvents: "none" });
});

test("DOM: badge 999+ no se recorta al 200 % de texto", async (t) => {
  const page = await openFixture(
    t,
    `<span class="m3-badge-anchor">
      <span class="m3-icon" aria-hidden="true">inbox</span>
      <span class="m3-badge" id="badge-999" aria-hidden="true">999+</span>
    </span>`,
  );
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  const result = await page.evaluate(() => {
    const badge = document.getElementById("badge-999");
    const style = getComputedStyle(badge);
    return {
      width: badge.getBoundingClientRect().width,
      height: badge.getBoundingClientRect().height,
      scrollWidth: badge.scrollWidth,
      clientWidth: badge.clientWidth,
      maxInlineSize: style.maxInlineSize,
      overflow: style.overflow,
      whiteSpace: style.whiteSpace,
    };
  });
  assert.ok(result.width > 34, `ancho al 200 %: ${result.width}`);
  assert.ok(result.height > 16, `alto al 200 %: ${result.height}`);
  assert.equal(result.maxInlineSize, "none");
  assert.equal(result.overflow, "visible");
  assert.ok(result.scrollWidth <= result.clientWidth + 1);
  assert.equal(result.whiteSpace, "nowrap");
});
