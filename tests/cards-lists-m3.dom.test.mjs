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
  const route = `/__lists-fixture-${fixtureId++}.html`;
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

test("DOM list: la segmentada excluye deshabilitados del roving y del clic", async (t) => {
  const page = await openFixture(
    t,
    `<ul class="m3-list m3-list--segmented" role="radiogroup" aria-label="Entrega" id="seg-list">
      <li class="m3-list__item">
        <button class="m3-list__row" type="button" role="radio" aria-checked="true" aria-label="A" data-value="a">A</button>
      </li>
      <li class="m3-list__item">
        <button class="m3-list__row" type="button" role="radio" aria-checked="false" aria-disabled="true" aria-label="B" data-value="b">B</button>
      </li>
      <li class="m3-list__item m3-list__item--disabled" aria-disabled="true">
        <button class="m3-list__row" type="button" role="radio" aria-checked="false" aria-label="C" data-value="c">C</button>
      </li>
      <li class="m3-list__item">
        <button class="m3-list__row" type="button" role="radio" aria-checked="false" aria-label="D" data-value="d">D</button>
      </li>
    </ul>`,
  );
  const result = await page.evaluate(async () => {
    const { initList } = await import("/src/behaviors/list.js");
    const group = document.getElementById("seg-list");
    const controller = initList(group);
    const buttons = [...group.querySelectorAll('[role="radio"]')];
    const tabIndexes = () => buttons.map((button) => button.tabIndex);
    const checked = () =>
      buttons.map((button) =>
        button.getAttribute("aria-checked"),
      );
    const initial = { tabs: tabIndexes(), checked: checked() };
    buttons[2].click();
    const afterDisabledRow = { checked: checked() };
    buttons[1].click();
    const afterAriaDisabled = { checked: checked() };
    buttons[0].focus();
    buttons[0].dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowDown",
        bubbles: true,
        cancelable: true,
      }),
    );
    const afterArrow = {
      active: document.activeElement?.getAttribute("aria-label"),
      tabs: tabIndexes(),
    };
    controller.destroy();
    return { initial, afterDisabledRow, afterAriaDisabled, afterArrow };
  });
  assert.deepEqual(result.initial, {
    tabs: [0, -1, -1, -1],
    checked: ["true", "false", "false", "false"],
  });
  assert.deepEqual(result.afterDisabledRow.checked, [
    "true",
    "false",
    "false",
    "false",
  ]);
  assert.deepEqual(result.afterAriaDisabled.checked, [
    "true",
    "false",
    "false",
    "false",
  ]);
  assert.deepEqual(result.afterArrow, {
    active: "D",
    tabs: [-1, -1, -1, 0],
  });
});
