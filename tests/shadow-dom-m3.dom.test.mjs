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
  const context = await browser.newContext({
    viewport: { width: 900, height: 700 },
  });
  t.after(() => context.close());
  const page = await context.newPage();
  const route = `/__shadow-fixture-${fixtureId++}.html`;
  fixtures.set(
    route,
    `<!doctype html>
<html lang="es" data-mode="light">
  <head>
    <meta charset="utf-8" />
    <link rel="stylesheet" href="/src/index.css" />
  </head>
  <body>${body}</body>
</html>`,
  );
  await page.goto(`${base}${route}`, { waitUntil: "networkidle" });
  return page;
}

test("DOM ShadowRoot: initAllTabs resuelve paneles y aria-labelledby dentro del shadow", async (t) => {
  const page = await openFixture(
    t,
    `<div id="tabs-host"></div>
     <div id="tabs-host-2"></div>`,
  );
  const result = await page.evaluate(async () => {
    const host = document.getElementById("tabs-host");
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `
      <div class="m3-tabs">
        <div class="m3-tabs__scroller">
          <div class="m3-tabs__list" role="tablist" aria-label="Dentro" data-m3-tabs>
            <button type="button" class="m3-tabs__tab" role="tab" id="s1" aria-selected="true" aria-controls="sp1">Uno</button>
            <button type="button" class="m3-tabs__tab" role="tab" id="s2" aria-selected="false" aria-controls="sp2">Dos</button>
          </div>
        </div>
        <div class="m3-tabs__panel" role="tabpanel" id="sp1">Panel uno</div>
        <div class="m3-tabs__panel" role="tabpanel" id="sp2" hidden>Panel dos</div>
      </div>`;
    const { initAllTabs } = await import("/src/behaviors/tabs.js");
    const controllers = initAllTabs(shadow);
    const p1 = shadow.getElementById("sp1");
    const p2 = shadow.getElementById("sp2");
    const before = {
      controllers: controllers.length,
      p1Hidden: p1.hidden,
      p2Hidden: p2.hidden,
      p1Labelledby: p1.getAttribute("aria-labelledby"),
      p2Labelledby: p2.getAttribute("aria-labelledby"),
    };
    shadow.getElementById("s2").click();
    const after = {
      selected: controllers[0].selected?.id,
      p1Hidden: p1.hidden,
      p2Hidden: p2.hidden,
      p1Labelledby: p1.getAttribute("aria-labelledby"),
      p2Labelledby: p2.getAttribute("aria-labelledby"),
    };
    controllers[0].destroy();
    return { before, after };
  });
  assert.deepEqual(result, {
    before: {
      controllers: 1,
      p1Hidden: false,
      p2Hidden: true,
      p1Labelledby: "s1",
      p2Labelledby: "s2",
    },
    after: {
      selected: "s2",
      p1Hidden: true,
      p2Hidden: false,
      p1Labelledby: "s1",
      p2Labelledby: "s2",
    },
  });
});

test("DOM ShadowRoot: initAllDisabled observa elementos dinámicos dentro del shadow", async (t) => {
  const page = await openFixture(t, `<div id="disabled-host"></div>`);
  const result = await page.evaluate(async () => {
    const host = document.getElementById("disabled-host");
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `<button id="existing" type="button" aria-disabled="true">Existente</button>`;
    const { initAllDisabled } = await import("/src/behaviors/disabled.js");
    const controllers = initAllDisabled(shadow);
    const existing = shadow.getElementById("existing");
    const before = existing.getAttribute("tabindex");
    const dynamic = document.createElement("button");
    dynamic.type = "button";
    dynamic.id = "dynamic";
    dynamic.setAttribute("aria-disabled", "true");
    dynamic.textContent = "Dinámico";
    shadow.append(dynamic);
    await new Promise((resolve) => setTimeout(resolve, 20));
    const after = dynamic.getAttribute("tabindex");
    controllers.forEach((controller) => controller.destroy());
    return { before, after };
  });
  assert.deepEqual(result, { before: "-1", after: "-1" });
});
