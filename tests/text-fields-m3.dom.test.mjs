import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, test as nodeTest } from "node:test";
import { chromium } from "@playwright/test";
import { createBrowserTest, hasChromium } from "./_chromium-test.mjs";

const test = createBrowserTest(nodeTest);
import { decodePng } from "./visual/png.mjs";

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

async function openFixture(t, body, contextOptions = {}) {
  const context = await browser.newContext({
    viewport: { width: 1200, height: 900 },
    ...contextOptions,
  });
  t.after(() => context.close());
  const page = await context.newPage();
  const route = `/__field-fixture-${fixtureId++}.html`;
  fixtures.set(
    route,
    `<!doctype html>
<html lang="es" data-mode="light">
  <head>
    <meta charset="utf-8" />
    <link rel="stylesheet" href="/src/index.css" />
    <style>
      body { padding: 24px; background: var(--md-sys-color-surface); }
      .stack { display: grid; gap: 32px; inline-size: 320px; }
      .m3-field { inline-size: 300px; }
    </style>
  </head>
  <body>${body}</body>
</html>`,
  );
  await page.goto(`${base}${route}`, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  return page;
}

function parseColor(value) {
  const rgb = value.match(/rgba?\(([^)]+)\)/i);
  if (rgb) {
    const parts = rgb[1].split(/[,\s/]+/).filter(Boolean).map(Number);
    return parts.slice(0, 3);
  }
  const srgb = value.match(/color\(srgb\s+([^)]+)\)/i);
  if (srgb) {
    return srgb[1]
      .split(/[\s/]+/)
      .filter(Boolean)
      .slice(0, 3)
      .map((channel) => Math.round(Number(channel) * 255));
  }
  throw new Error(`Color no reconocido: ${value}`);
}

function luminance([red, green, blue]) {
  const channels = [red, green, blue].map((channel) => {
    const value = channel / 255;
    return value <= 0.03928
      ? value / 12.92
      : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(first, second) {
  const [high, low] = [luminance(first), luminance(second)].sort(
    (a, b) => b - a,
  );
  return (high + 0.05) / (low + 0.05);
}

async function settle(page) {
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  await page.waitForTimeout(25);
}

async function applyState(page, selector, state) {
  const input = page.locator(selector);
  if (state === "rest") {
    await page.mouse.move(0, 0);
    await page.evaluate(() => document.activeElement?.blur());
  } else if (state === "focus") {
    await page.mouse.move(0, 0);
    await input.focus();
  } else {
    await page.evaluate(() => document.activeElement?.blur());
    await input.hover();
  }
  await settle(page);
}

async function renderedColors(page, selector, textSelector) {
  const input = page.locator(selector);
  const image = decodePng(await input.screenshot());
  const pixel = image.at(
    Math.round(image.width * 0.6),
    Math.round(image.height * 0.5),
  );
  const color = await page
    .locator(textSelector)
    .evaluate((element) => getComputedStyle(element).color);
  return {
    background: pixel.slice(0, 3),
    foreground: parseColor(color),
  };
}

const errorField = (id, variant) => `
  <div class="m3-field ${variant} m3-field--error">
    <div class="m3-field__control">
      <input
        class="m3-field__input"
        id="${id}"
        placeholder=" "
        value="sin-arroba"
        aria-invalid="true"
        aria-describedby="${id}-support"
      />
      <label class="m3-field__label" for="${id}">Correo</label>
    </div>
    <p class="m3-field__support" id="${id}-support">Falta el arroba.</p>
  </div>`;

test("DOM field M3: contraste real 4,5:1 en error expresivo claro/oscuro y reposo/foco/hover", async (t) => {
  const page = await openFixture(
    t,
    `<div class="stack">
      ${errorField("err-filled", "m3-field--filled m3-field--expressive")}
      ${errorField("err-outline", "m3-field--expressive")}
    </div>`,
    { reducedMotion: "reduce" },
  );

  const failures = [];
  for (const mode of ["light", "dark"]) {
    await page.evaluate((value) => {
      document.documentElement.dataset.mode = value;
    }, mode);
    await settle(page);
    for (const id of ["err-filled", "err-outline"]) {
      for (const state of ["rest", "focus", "hover"]) {
        await applyState(page, `#${id}`, state);
        for (const [part, selector] of [
          ["label", `label[for="${id}"]`],
          ["input", `#${id}`],
        ]) {
          const colors = await renderedColors(page, `#${id}`, selector);
          const ratio = contrast(colors.foreground, colors.background);
          if (ratio < 4.5) {
            failures.push({
              mode,
              id,
              state,
              part,
              ratio: Number(ratio.toFixed(2)),
              foreground: colors.foreground,
              background: colors.background,
            });
          }
        }
      }
    }
  }
  assert.deepEqual(failures, []);
});

test("DOM field M3: label-above anula inset 52 de leading/trailing en prefix/suffix", async (t) => {
  const page = await openFixture(
    t,
    `<div class="stack">
      <div class="m3-field m3-field--label-above" id="above-leading">
        <div class="m3-field__control">
          <span class="m3-field__leading"><span class="m3-icon" aria-hidden="true">search</span></span>
          <span class="m3-field__prefix" aria-hidden="true">$</span>
          <input class="m3-field__input" id="above-leading-input" placeholder=" " />
          <label class="m3-field__label" for="above-leading-input">Monto</label>
        </div>
      </div>
      <div class="m3-field m3-field--filled m3-field--label-above" id="above-trailing">
        <div class="m3-field__control">
          <input class="m3-field__input" id="above-trailing-input" placeholder=" " />
          <label class="m3-field__label" for="above-trailing-input">Unidad</label>
          <span class="m3-field__suffix" aria-hidden="true">kg</span>
          <span class="m3-field__trailing"><span class="m3-icon" aria-hidden="true">close</span></span>
        </div>
      </div>
    </div>`,
  );

  const geometry = await page.evaluate(() => {
    const measure = (fieldId, part) => {
      const control = document.querySelector(`#${fieldId} .m3-field__control`);
      const element = control.querySelector(`.m3-field__${part}`);
      const style = getComputedStyle(element);
      const controlRect = control.getBoundingClientRect();
      const rect = element.getBoundingClientRect();
      return {
        left: rect.left - controlRect.left,
        right: controlRect.right - rect.right,
        paddingStart: parseFloat(style.paddingInlineStart),
        paddingEnd: parseFloat(style.paddingInlineEnd),
      };
    };
    return {
      prefix: measure("above-leading", "prefix"),
      suffix: measure("above-trailing", "suffix"),
    };
  });

  assert.ok(
    Math.abs(geometry.prefix.left) < 0.5,
    `prefix desplazado ${geometry.prefix.left}px dentro de label-above`,
  );
  assert.ok(
    Math.abs(geometry.suffix.right) < 0.5,
    `suffix desplazado ${geometry.suffix.right}px dentro de label-above`,
  );
  assert.equal(geometry.prefix.paddingStart, 52);
  assert.equal(geometry.suffix.paddingEnd, 52);
});

test("DOM field M3: prefix/suffix de filled label-above se alinean con el texto en una línea y textarea", async (t) => {
  const page = await openFixture(
    t,
    `<div class="stack">
      <div class="m3-field m3-field--filled m3-field--label-above" id="above-line">
        <div class="m3-field__control">
          <span class="m3-field__prefix" aria-hidden="true">$</span>
          <input class="m3-field__input" id="above-line-input" placeholder=" " />
          <label class="m3-field__label" for="above-line-input">Monto</label>
          <span class="m3-field__suffix" aria-hidden="true">CLP</span>
        </div>
      </div>
      <div class="m3-field m3-field--filled m3-field--label-above" id="above-area">
        <div class="m3-field__control">
          <textarea class="m3-field__input" id="above-area-input" placeholder=" " rows="3"></textarea>
          <label class="m3-field__label" for="above-area-input">Notas</label>
          <span class="m3-field__suffix" aria-hidden="true">kg</span>
        </div>
      </div>
    </div>`,
  );

  const alignment = await page.evaluate(() => {
    const centerDelta = (fieldId, part) => {
      const input = document.querySelector(`#${fieldId} .m3-field__input`);
      const element = document.querySelector(`#${fieldId} .m3-field__${part}`);
      const inputRect = input.getBoundingClientRect();
      const rect = element.getBoundingClientRect();
      return (rect.top + rect.height / 2 - inputRect.top);
    };
    const linePrefix = document.querySelector("#above-line .m3-field__prefix");
    const lineInput = document.querySelector("#above-line .m3-field__input");
    const lineRect = linePrefix.getBoundingClientRect();
    const inputRect = lineInput.getBoundingClientRect();
    return {
      linePrefixCenter: centerDelta("above-line", "prefix"),
      lineSuffixCenter: centerDelta("above-line", "suffix"),
      areaSuffixCenter: centerDelta("above-area", "suffix"),
      inputPaddingStart: parseFloat(getComputedStyle(lineInput).paddingInlineStart),
      prefixTextRight: lineRect.right - inputRect.left,
    };
  });

  assert.ok(
    Math.abs(alignment.linePrefixCenter - 28) < 0.75,
    `prefix de una línea a ${alignment.linePrefixCenter}px (esperado 28)`,
  );
  assert.ok(
    Math.abs(alignment.lineSuffixCenter - 28) < 0.75,
    `suffix de una línea a ${alignment.lineSuffixCenter}px (esperado 28)`,
  );
  assert.ok(
    Math.abs(alignment.areaSuffixCenter - 36) < 0.75,
    `suffix de textarea a ${alignment.areaSuffixCenter}px (esperado 36)`,
  );
  assert.ok(
    alignment.prefixTextRight <= alignment.inputPaddingStart,
    "el prefijo no debe invadir el texto editable",
  );
});

test("DOM field M3: forced-colors conserva la reserva de prefix/suffix y compensa 2 px de borde", async (t) => {
  const page = await openFixture(
    t,
    `<div class="stack">
      <div class="m3-field" id="fc-outline-prefix">
        <div class="m3-field__control">
          <span class="m3-field__leading"><span class="m3-icon" aria-hidden="true">search</span></span>
          <span class="m3-field__prefix" aria-hidden="true">$</span>
          <input class="m3-field__input" id="fc-outline-prefix-input" placeholder=" " />
          <label class="m3-field__label" for="fc-outline-prefix-input">Monto</label>
        </div>
      </div>
      <div class="m3-field m3-field--error" id="fc-outline-error">
        <div class="m3-field__control">
          <input class="m3-field__input" id="fc-outline-error-input" placeholder=" " value="x" aria-invalid="true" />
          <label class="m3-field__label" for="fc-outline-error-input">Correo</label>
          <span class="m3-field__suffix" aria-hidden="true">kg</span>
          <span class="m3-field__trailing"><span class="m3-icon" aria-hidden="true">close</span></span>
        </div>
      </div>
      <div class="m3-field m3-field--filled" id="fc-filled-prefix">
        <div class="m3-field__control">
          <span class="m3-field__leading"><span class="m3-icon" aria-hidden="true">search</span></span>
          <span class="m3-field__prefix" aria-hidden="true">$</span>
          <input class="m3-field__input" id="fc-filled-prefix-input" placeholder=" " />
          <label class="m3-field__label" for="fc-filled-prefix-input">Monto</label>
        </div>
      </div>
      <div class="m3-field m3-field--filled m3-field--error" id="fc-filled-error">
        <div class="m3-field__control">
          <input class="m3-field__input" id="fc-filled-error-input" placeholder=" " value="x" aria-invalid="true" />
          <label class="m3-field__label" for="fc-filled-error-input">Correo</label>
          <span class="m3-field__suffix" aria-hidden="true">kg</span>
          <span class="m3-field__trailing"><span class="m3-icon" aria-hidden="true">close</span></span>
        </div>
      </div>
    </div>`,
    { forcedColors: "active" },
  );

  const readInput = (id) =>
    page.evaluate((inputId) => {
      const input = document.querySelector(`#${inputId}`);
      const style = getComputedStyle(input);
      const control = input.closest(".m3-field__control");
      const prefix = control.querySelector(".m3-field__prefix");
      const suffix = control.querySelector(".m3-field__suffix");
      const inputRect = input.getBoundingClientRect();
      const borderStart = parseFloat(style.borderInlineStartWidth);
      const borderEnd = parseFloat(style.borderInlineEndWidth);
      return {
        paddingStart: parseFloat(style.paddingInlineStart),
        paddingEnd: parseFloat(style.paddingInlineEnd),
        contentStart:
          inputRect.left + borderStart + parseFloat(style.paddingInlineStart),
        contentEnd:
          inputRect.right - borderEnd - parseFloat(style.paddingInlineEnd),
        prefixRight: prefix?.getBoundingClientRect().right ?? null,
        suffixLeft: suffix?.getBoundingClientRect().left ?? null,
      };
    }, id);

  const measures = {};
  for (const [key, id] of [
    ["outlinePrefix", "fc-outline-prefix-input"],
    ["outlineError", "fc-outline-error-input"],
    ["filledPrefix", "fc-filled-prefix-input"],
    ["filledError", "fc-filled-error-input"],
  ]) {
    await page.locator(`#${id}`).focus();
    await settle(page);
    measures[key] = await readInput(id);
  }

  assert.equal(measures.outlinePrefix.paddingStart, 74);
  assert.equal(measures.outlinePrefix.paddingEnd, 14);
  assert.equal(measures.outlineError.paddingStart, 14);
  assert.equal(measures.outlineError.paddingEnd, 74);
  assert.equal(measures.filledPrefix.paddingStart, 76);
  assert.equal(measures.filledPrefix.paddingEnd, 16);
  assert.equal(measures.filledError.paddingStart, 14);
  assert.equal(measures.filledError.paddingEnd, 74);
  assert.ok(
    measures.outlinePrefix.prefixRight <= measures.outlinePrefix.contentStart,
    "forced-colors: el prefijo se solapa con el texto outlined",
  );
  assert.ok(
    measures.filledPrefix.prefixRight <= measures.filledPrefix.contentStart,
    "forced-colors: el prefijo se solapa con el texto filled",
  );
  assert.ok(
    measures.outlineError.suffixLeft >= measures.outlineError.contentEnd,
    "forced-colors: el sufijo se solapa con el texto outlined en error",
  );
  assert.ok(
    measures.filledError.suffixLeft >= measures.filledError.contentEnd,
    "forced-colors: el sufijo se solapa con el texto filled en error",
  );
});

test("DOM field M3: la etiqueta asociada recibe el clic y enfoca el campo", async (t) => {
  const page = await openFixture(
    t,
    `<div class="stack">
      <div class="m3-field m3-field--label-above" id="field-above">
        <div class="m3-field__control">
          <input class="m3-field__input" id="field-above-input" placeholder=" " />
          <label class="m3-field__label" for="field-above-input">Monto</label>
        </div>
      </div>
      <div class="m3-field m3-field--filled" id="field-float">
        <div class="m3-field__control">
          <input class="m3-field__input" id="field-float-input" placeholder=" " />
          <label class="m3-field__label" for="field-float-input">Correo</label>
        </div>
      </div>
    </div>`,
  );
  const pointerEvents = await page.evaluate(() =>
    [...document.querySelectorAll(".m3-field__label")].map(
      (label) => getComputedStyle(label).pointerEvents,
    ),
  );
  assert.deepEqual(pointerEvents, ["auto", "auto"]);

  const label = page.locator("#field-above .m3-field__label");
  const box = await label.boundingBox();
  assert.ok(box && box.width > 0 && box.height > 0);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  assert.equal(
    await page.evaluate(() => document.activeElement?.id),
    "field-above-input",
  );
});
