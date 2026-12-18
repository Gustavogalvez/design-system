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
    viewport: { width: 1000, height: 900 },
    ...options,
  });
  t.after(() => context.close());
  const page = await context.newPage();
  const route = `/__selection-fixture-${fixtureId++}.html`;
  fixtures.set(
    route,
    `<!doctype html>
<html lang="es" data-mode="light">
  <head>
    <meta charset="utf-8" />
    <link rel="stylesheet" href="/src/index.css" />
    <style>
      body { margin: 80px; font-family: var(--md-ref-typeface-plain); }
    </style>
  </head>
  <body>${body}</body>
</html>`,
  );
  await page.goto(`${base}${route}`, { waitUntil: "load" });
  return page;
}

const checkboxBody = `
  <label class="m3-checkbox" id="cb-off-wrap">
    <input class="m3-checkbox__input" id="cb-off" type="checkbox" />
    <span class="m3-checkbox__box" aria-hidden="true"><span class="m3-checkbox__state"></span></span>
    <span class="m3-checkbox__text"><span class="m3-checkbox__label">Sin marcar</span></span>
  </label>
  <label class="m3-checkbox" id="cb-on-wrap">
    <input class="m3-checkbox__input" id="cb-on" type="checkbox" checked />
    <span class="m3-checkbox__box" aria-hidden="true"><span class="m3-checkbox__state"></span></span>
    <span class="m3-checkbox__text"><span class="m3-checkbox__label">Marcado</span></span>
  </label>
  <label class="m3-checkbox" id="cb-ind-wrap">
    <input class="m3-checkbox__input" id="cb-ind" type="checkbox" checked />
    <span class="m3-checkbox__box" aria-hidden="true"><span class="m3-checkbox__state"></span></span>
    <span class="m3-checkbox__text"><span class="m3-checkbox__label">Indeterminado</span></span>
  </label>
  <label class="m3-checkbox m3-checkbox--error" id="cb-err-wrap">
    <input class="m3-checkbox__input" id="cb-err" type="checkbox" checked aria-invalid="true" />
    <span class="m3-checkbox__box" aria-hidden="true"><span class="m3-checkbox__state"></span></span>
    <span class="m3-checkbox__text">
      <span class="m3-checkbox__label">Error</span>
      <span class="m3-checkbox__support" id="cb-err-support">Revisa este campo.</span>
    </span>
  </label>
`;

const radioBody = `
  <fieldset class="m3-radio-group">
    <legend class="m3-radio-group__legend">Tema</legend>
    <div class="m3-radio">
      <input class="m3-radio__input" type="radio" name="tema" id="r1" checked />
      <label class="m3-radio__label" id="r1-label" for="r1">
        <span class="m3-radio__control" aria-hidden="true"><span class="m3-radio__dot"></span></span>
        <span class="m3-radio__text">Claro</span>
      </label>
    </div>
    <div class="m3-radio">
      <input class="m3-radio__input" type="radio" name="tema" id="r2" />
      <label class="m3-radio__label" id="r2-label" for="r2">
        <span class="m3-radio__control" aria-hidden="true"><span class="m3-radio__dot"></span></span>
        <span class="m3-radio__text">Oscuro</span>
      </label>
    </div>
    <div class="m3-radio">
      <input class="m3-radio__input" type="radio" name="tema" id="r3" />
      <label class="m3-radio__label" id="r3-label" for="r3">
        <span class="m3-radio__control" aria-hidden="true"><span class="m3-radio__dot"></span></span>
        <span class="m3-radio__text">Sistema</span>
      </label>
    </div>
  </fieldset>
  <fieldset class="m3-radio-group m3-radio-group--error">
    <legend class="m3-radio-group__legend">Envío</legend>
    <div class="m3-radio">
      <input class="m3-radio__input" type="radio" name="envio" id="r-err" checked aria-invalid="true" />
      <label class="m3-radio__label" for="r-err">
        <span class="m3-radio__control" aria-hidden="true"><span class="m3-radio__dot"></span></span>
        <span class="m3-radio__text">Estándar</span>
      </label>
    </div>
    <p class="m3-radio-group__support" id="r-err-support">Elige un método.</p>
  </fieldset>
  <fieldset class="m3-radio-group" id="r-disabled" disabled>
    <legend class="m3-radio-group__legend">Deshabilitado</legend>
    <div class="m3-radio">
      <input class="m3-radio__input" type="radio" name="off" id="r-off" />
      <label class="m3-radio__label" for="r-off">
        <span class="m3-radio__control" aria-hidden="true"><span class="m3-radio__dot"></span></span>
        <span class="m3-radio__text">Apagado</span>
      </label>
    </div>
  </fieldset>
`;

const switchBody = `
  <label class="m3-switch" id="sw-off-wrap">
    <input class="m3-switch__input" id="sw-off" type="checkbox" role="switch" />
    <span class="m3-switch__track" aria-hidden="true">
      <span class="m3-switch__state"></span>
      <span class="m3-switch__thumb"></span>
    </span>
    <span class="m3-switch__text">
      <span id="sw-off-label">Apagado</span>
      <span class="m3-switch__support">Ayuda</span>
    </span>
  </label>
  <label class="m3-switch" id="sw-on-wrap">
    <input class="m3-switch__input" id="sw-on" type="checkbox" role="switch" checked />
    <span class="m3-switch__track" aria-hidden="true">
      <span class="m3-switch__state"></span>
      <span class="m3-switch__thumb"></span>
    </span>
    <span class="m3-switch__text"><span>Encendido</span></span>
  </label>
  <label class="m3-switch m3-switch--with-icons" id="sw-icons-off-wrap">
    <input class="m3-switch__input" id="sw-icons-off" type="checkbox" role="switch" />
    <span class="m3-switch__track" aria-hidden="true">
      <span class="m3-switch__state"></span>
      <span class="m3-switch__thumb"></span>
    </span>
    <span class="m3-switch__text"><span>Iconos apagado</span></span>
  </label>
  <label class="m3-switch m3-switch--with-icons" id="sw-icons-on-wrap">
    <input class="m3-switch__input" id="sw-icons-on" type="checkbox" role="switch" checked />
    <span class="m3-switch__track" aria-hidden="true">
      <span class="m3-switch__state"></span>
      <span class="m3-switch__thumb"></span>
    </span>
    <span class="m3-switch__text"><span>Iconos encendido</span></span>
  </label>
  <label class="m3-switch" id="sw-disabled-wrap">
    <input class="m3-switch__input" id="sw-disabled" type="checkbox" role="switch" checked disabled />
    <span class="m3-switch__track" aria-hidden="true">
      <span class="m3-switch__state"></span>
      <span class="m3-switch__thumb"></span>
    </span>
    <span class="m3-switch__text">
      <span>Deshabilitado</span>
      <span class="m3-switch__support">Sin foco</span>
    </span>
  </label>
`;

const rect = (selector) => {
  const element = document.querySelector(selector);
  if (!element) throw new Error(`no existe ${selector}`);
  const box = element.getBoundingClientRect();
  return {
    x: box.x,
    y: box.y,
    width: box.width,
    height: box.height,
    cx: box.x + box.width / 2,
    cy: box.y + box.height / 2,
  };
};

const tokenColor = (name) => {
  const probe = document.createElement("span");
  probe.style.color = `var(${name})`;
  document.body.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
};

test("DOM: geometría real M3 de checkbox, radio y switch", async (t) => {
  const page = await openFixture(
    t,
    checkboxBody + radioBody + switchBody,
    { reducedMotion: "reduce" },
  );
  const data = await page.evaluate(
    ({ rectSource, tokenSource }) => {
      const rect = new Function(`return (${rectSource})`)();
      const tokenColor = new Function("name", `return (${tokenSource})(name)`);
      document.querySelector("#cb-ind").indeterminate = true;
      const checkboxBox = rect("#cb-off-wrap .m3-checkbox__box");
      const checkboxState = rect("#cb-off-wrap .m3-checkbox__state");
      const checkboxStyle = getComputedStyle(
        document.querySelector("#cb-off-wrap .m3-checkbox__box"),
      );
      const checkboxRow = rect("#cb-off-wrap");
      const radioControl = rect("#r1-label .m3-radio__control");
      const radioDot = rect("#r1-label .m3-radio__dot");
      const radioBefore = getComputedStyle(
        document.querySelector("#r1-label .m3-radio__control"),
        "::before",
      );
      const radioAfter = getComputedStyle(
        document.querySelector("#r1-label .m3-radio__control"),
        "::after",
      );
      const offTrack = rect("#sw-off-wrap .m3-switch__track");
      const offThumb = rect("#sw-off-wrap .m3-switch__thumb");
      const offState = rect("#sw-off-wrap .m3-switch__state");
      const onTrack = rect("#sw-icons-on-wrap .m3-switch__track");
      const onThumb = rect("#sw-icons-on-wrap .m3-switch__thumb");
      const onState = rect("#sw-icons-on-wrap .m3-switch__state");
      const iconsTrack = rect("#sw-icons-off-wrap .m3-switch__track");
      const iconsThumb = rect("#sw-icons-off-wrap .m3-switch__thumb");
      const glyph = getComputedStyle(
        document.querySelector("#sw-off-wrap .m3-switch__thumb"),
        "::after",
      );
      const switchText = getComputedStyle(
        document.querySelector("#sw-off-wrap .m3-switch__text"),
      );
      const switchSupport = getComputedStyle(
        document.querySelector("#sw-off-wrap .m3-switch__support"),
      );
      return {
        checkboxBox,
        checkboxState,
        checkboxStyle: {
          borderRadius: checkboxStyle.borderRadius,
          borderWidth: checkboxStyle.borderTopWidth,
        },
        checkboxRowHeight: checkboxRow.height,
        radioControl,
        radioDot,
        radioBefore: {
          width: radioBefore.width,
          height: radioBefore.height,
        },
        radioAfter: {
          width: radioAfter.width,
          height: radioAfter.height,
          borderWidth: radioAfter.borderTopWidth,
        },
        offTrack,
        offThumb,
        offState,
        onTrack,
        onThumb,
        onState,
        iconsTrack,
        iconsThumb,
        glyphFontSize: glyph.fontSize,
        switchText: {
          fontSize: switchText.fontSize,
          lineHeight: switchText.lineHeight,
        },
        switchSupport: {
          fontSize: switchSupport.fontSize,
          lineHeight: switchSupport.lineHeight,
          color: switchSupport.color,
        },
        variantColor: tokenColor("--md-sys-color-on-surface-variant"),
        secondary: tokenColor("--md-sys-color-secondary"),
      };
    },
    { rectSource: rect.toString(), tokenSource: tokenColor.toString() },
  );

  assert.equal(data.checkboxBox.width, 18);
  assert.equal(data.checkboxBox.height, 18);
  assert.deepEqual(data.checkboxStyle, {
    borderRadius: "2px",
    borderWidth: "2px",
  });
  assert.equal(data.checkboxState.width, 40);
  assert.equal(data.checkboxState.height, 40);
  assert.ok(Math.abs(data.checkboxState.cx - data.checkboxBox.cx) < 0.5);
  assert.ok(Math.abs(data.checkboxState.cy - data.checkboxBox.cy) < 0.5);
  assert.ok(data.checkboxRowHeight >= 48);

  assert.equal(data.radioControl.width, 48);
  assert.equal(data.radioControl.height, 48);
  assert.equal(data.radioAfter.width, "20px");
  assert.equal(data.radioAfter.height, "20px");
  assert.equal(data.radioAfter.borderWidth, "2px");
  assert.equal(data.radioBefore.width, "40px");
  assert.equal(data.radioBefore.height, "40px");
  assert.equal(data.radioDot.width, 10);
  assert.equal(data.radioDot.height, 10);
  assert.ok(Math.abs(data.radioDot.cx - data.radioControl.cx) < 0.5);
  assert.ok(Math.abs(data.radioDot.cy - data.radioControl.cy) < 0.5);

  assert.equal(data.offTrack.width, 52);
  assert.equal(data.offTrack.height, 32);
  assert.equal(data.offThumb.width, 16);
  assert.equal(data.offThumb.height, 16);
  assert.equal(Number((data.offThumb.cx - data.offTrack.x).toFixed(2)), 16);
  assert.equal(Number((data.onThumb.cx - data.onTrack.x).toFixed(2)), 36);
  assert.equal(data.onThumb.width, 24);
  assert.equal(data.onThumb.height, 24);
  assert.equal(data.offState.width, 40);
  assert.equal(data.offState.height, 40);
  assert.equal(Number((data.offState.cx - data.offTrack.x).toFixed(2)), 16);
  assert.equal(Number((data.onState.cx - data.onTrack.x).toFixed(2)), 36);
  assert.equal(data.iconsThumb.width, 24);
  assert.equal(data.iconsThumb.height, 24);
  assert.equal(
    Number((data.iconsThumb.cx - data.iconsTrack.x).toFixed(2)),
    16,
  );
  assert.equal(data.glyphFontSize, "16px");

  assert.equal(data.switchText.fontSize, "16px");
  assert.equal(data.switchText.lineHeight, "24px");
  assert.equal(data.switchSupport.fontSize, "12px");
  assert.equal(data.switchSupport.lineHeight, "16px");
  assert.notEqual(data.switchSupport.color, data.secondary);
});

test("DOM: checkbox estados, capa M3, foco, ripple y error", async (t) => {
  const page = await openFixture(t, checkboxBody);
  await page.evaluate(() => {
    document.querySelector("#cb-ind").indeterminate = true;
  });

  const tokens = await page.evaluate(
    ({ tokenSource }) => {
      const tokenColor = new Function("name", `return (${tokenSource})(name)`);
      return {
        primary: tokenColor("--md-sys-color-primary"),
        onPrimary: tokenColor("--md-sys-color-on-primary"),
        onError: tokenColor("--md-sys-color-on-error"),
        error: tokenColor("--md-sys-color-error"),
        onSurface: tokenColor("--md-sys-color-on-surface"),
        secondary: tokenColor("--md-sys-color-secondary"),
      };
    },
    { tokenSource: tokenColor.toString() },
  );

  await page.hover("#cb-on-wrap");
  await page.waitForTimeout(260);
  const hovered = await page.evaluate(() => {
    const state = getComputedStyle(
      document.querySelector("#cb-on-wrap .m3-checkbox__state"),
    );
    return { opacity: state.opacity, background: state.backgroundColor };
  });
  assert.equal(hovered.opacity, "0.08");
  assert.equal(hovered.background, tokens.primary);

  const indeterminate = await page.evaluate(() => {
    const box = document.querySelector("#cb-ind-wrap .m3-checkbox__box");
    return {
      background: getComputedStyle(box).backgroundColor,
      checkOpacity: getComputedStyle(box, "::after").opacity,
      dashOpacity: getComputedStyle(box, "::before").opacity,
      dashColor: getComputedStyle(box, "::before").backgroundColor,
    };
  });
  assert.equal(indeterminate.background, tokens.primary);
  assert.equal(indeterminate.dashOpacity, "1");
  assert.equal(indeterminate.checkOpacity, "0");
  assert.equal(indeterminate.dashColor, tokens.onPrimary);

  const error = await page.evaluate(() => {
    const box = document.querySelector("#cb-err-wrap .m3-checkbox__box");
    return {
      background: getComputedStyle(box).backgroundColor,
      stateColor: getComputedStyle(box, "::after").color,
      support: getComputedStyle(document.querySelector("#cb-err-support")).color,
      stateBg: getComputedStyle(
        document.querySelector("#cb-err-wrap .m3-checkbox__state"),
      ).backgroundColor,
    };
  });
  assert.equal(error.background, tokens.error);
  assert.equal(error.stateColor, tokens.onError);
  assert.equal(error.support, tokens.error);
  assert.equal(error.stateBg, tokens.error);

  // Tab entra en el checkbox y el foco usa el token secondary.
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => document.activeElement.id), "cb-off");
  await page.waitForTimeout(260);
  const focus = await page.evaluate(() => {
    const box = getComputedStyle(
      document.querySelector("#cb-off-wrap .m3-checkbox__box"),
    );
    return {
      width: box.outlineWidth,
      style: box.outlineStyle,
      color: box.outlineColor,
      offset: box.outlineOffset,
      border: box.borderTopColor,
    };
  });
  assert.equal(focus.width, "3px");
  assert.equal(focus.style, "solid");
  assert.equal(focus.color, tokens.secondary);
  assert.equal(focus.offset, "2px");
  assert.equal(focus.border, tokens.onSurface);

  await page.keyboard.down("Space");
  await page.waitForTimeout(260);
  const pressed = await page.evaluate(() => {
    const input = document.querySelector("#cb-off");
    const state = getComputedStyle(
      document.querySelector("#cb-off-wrap .m3-checkbox__state"),
    );
    return {
      active: input.matches(":active"),
      animation: state.animationName,
      background: state.backgroundColor,
    };
  });
  assert.equal(pressed.active, true);
  assert.equal(pressed.animation, "m3-checkbox-ripple");
  assert.equal(pressed.background, tokens.primary);
  await page.keyboard.up("Space");
  await page.waitForTimeout(260);
  assert.equal(
    await page.evaluate(() => document.querySelector("#cb-off").checked),
    true,
  );

  // Clic en la etiqueta marca; el check usa el glifo y on-primary.
  await page.click("#cb-off-wrap .m3-checkbox__text");
  assert.equal(
    await page.evaluate(() => document.querySelector("#cb-off").checked),
    false,
  );
});

test("DOM: radio grupo, flechas, espacio, error, deshabilitado y foco", async (t) => {
  const page = await openFixture(t, radioBody);
  const tokens = await page.evaluate(
    ({ tokenSource }) => {
      const tokenColor = new Function("name", `return (${tokenSource})(name)`);
      return {
        primary: tokenColor("--md-sys-color-primary"),
        error: tokenColor("--md-sys-color-error"),
        onSurface: tokenColor("--md-sys-color-on-surface"),
        secondary: tokenColor("--md-sys-color-secondary"),
        variant: tokenColor("--md-sys-color-on-surface-variant"),
      };
    },
    { tokenSource: tokenColor.toString() },
  );

  const initial = await page.evaluate(() => ({
    checked: [1, 2, 3].map(
      (n) => document.querySelector(`#r${n}`).checked,
    ),
    checkedColor: getComputedStyle(
      document.querySelector("#r1-label .m3-radio__control"),
    ).color,
    uncheckedColor: getComputedStyle(
      document.querySelector("#r2-label .m3-radio__control"),
    ).color,
    errorColor: getComputedStyle(
      document.querySelector("#r-err").nextElementSibling.querySelector(
        ".m3-radio__control",
      ),
    ).color,
    errorSupport: getComputedStyle(
      document.querySelector("#r-err-support"),
    ).color,
    disabled: document.querySelector("#r-off").matches(":disabled"),
    disabledCursor: getComputedStyle(
      document.querySelector("#r-off").nextElementSibling,
    ).cursor,
  }));
  assert.deepEqual(initial.checked, [true, false, false]);
  assert.equal(initial.checkedColor, tokens.primary);
  assert.equal(initial.uncheckedColor, tokens.variant);
  assert.equal(initial.errorColor, tokens.error);
  assert.equal(initial.errorSupport, tokens.error);
  assert.equal(initial.disabled, true);
  assert.equal(initial.disabledCursor, "not-allowed");

  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => document.activeElement.id), "r1");
  await page.keyboard.press("ArrowDown");
  assert.equal(await page.evaluate(() => document.activeElement.id), "r2");
  assert.deepEqual(
    await page.evaluate(() => [1, 2, 3].map((n) => document.querySelector(`#r${n}`).checked)),
    [false, true, false],
  );
  await page.waitForTimeout(220);

  const focus = await page.evaluate(() => {
    const ring = getComputedStyle(
      document.querySelector("#r2-label .m3-radio__control"),
      "::after",
    );
    return {
      width: ring.outlineWidth,
      color: ring.outlineColor,
      offset: ring.outlineOffset,
      dot: getComputedStyle(
        document.querySelector("#r2-label .m3-radio__dot"),
      ).opacity,
    };
  });
  assert.equal(focus.width, "3px");
  assert.equal(focus.color, tokens.secondary);
  assert.equal(focus.offset, "2px");
  assert.equal(focus.dot, "1");

  await page.keyboard.down("Space");
  await page.waitForTimeout(220);
  const pressed = await page.evaluate(() => {
    const input = document.querySelector("#r2");
    const state = getComputedStyle(
      document.querySelector("#r2-label .m3-radio__control"),
      "::before",
    );
    return {
      active: input.matches(":active"),
      animation: state.animationName,
      background: state.backgroundColor,
    };
  });
  assert.equal(pressed.active, true);
  assert.equal(pressed.animation, "m3-radio-ripple");
  assert.equal(pressed.background, tokens.onSurface);
  await page.keyboard.up("Space");

  // Hover sobre un radio sin marcar: anillo on-surface y capa al 8 %.
  await page.hover("#r1-label");
  await page.waitForTimeout(260);
  const hovered = await page.evaluate(() => ({
    color: getComputedStyle(
      document.querySelector("#r1-label .m3-radio__control"),
    ).color,
    opacity: getComputedStyle(
      document.querySelector("#r1-label .m3-radio__control"),
      "::before",
    ).opacity,
  }));
  assert.equal(hovered.color, tokens.onSurface);
  assert.equal(hovered.opacity, "0.08");

  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  assert.equal(await page.evaluate(() => document.activeElement.id), "r3");
});

test("DOM: switch estados, teclado, ripple, colores y variante de iconos", async (t) => {
  const page = await openFixture(t, switchBody);
  const tokens = await page.evaluate(
    ({ tokenSource }) => {
      const tokenColor = new Function("name", `return (${tokenSource})(name)`);
      return {
        primary: tokenColor("--md-sys-color-primary"),
        onPrimary: tokenColor("--md-sys-color-on-primary"),
        primaryContainer: tokenColor("--md-sys-color-primary-container"),
        onPrimaryContainer: tokenColor("--md-sys-color-on-primary-container"),
        secondary: tokenColor("--md-sys-color-secondary"),
        onSurfaceVariant: tokenColor("--md-sys-color-on-surface-variant"),
        surfaceContainerHighest: tokenColor(
          "--md-sys-color-surface-container-highest",
        ),
      };
    },
    { tokenSource: tokenColor.toString() },
  );

  const icons = await page.evaluate(() => {
    const offThumb = document.querySelector(
      "#sw-icons-off-wrap .m3-switch__thumb",
    );
    const onThumb = document.querySelector(
      "#sw-icons-on-wrap .m3-switch__thumb",
    );
    return {
      offBeforeContent: getComputedStyle(offThumb, "::before").content,
      offBeforeOpacity: getComputedStyle(offThumb, "::before").opacity,
      offBeforeColor: getComputedStyle(offThumb, "::before").color,
      offAfterOpacity: getComputedStyle(offThumb, "::after").opacity,
      onAfterContent: getComputedStyle(onThumb, "::after").content,
      onAfterOpacity: getComputedStyle(onThumb, "::after").opacity,
      onBeforeOpacity: getComputedStyle(onThumb, "::before").opacity,
      onThumbColor: getComputedStyle(onThumb).backgroundColor,
    };
  });
  assert.equal(icons.offBeforeContent, '"close"');
  assert.equal(icons.offBeforeOpacity, "1");
  assert.equal(icons.offBeforeColor, tokens.surfaceContainerHighest);
  assert.equal(icons.offAfterOpacity, "0");
  assert.equal(icons.onAfterContent, '"check"');
  assert.equal(icons.onAfterOpacity, "1");
  assert.equal(icons.onBeforeOpacity, "0");
  assert.equal(icons.onThumbColor, tokens.onPrimary);

  // Foco por teclado sobre el track.
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => document.activeElement.id), "sw-off");
  const focus = await page.evaluate(() => {
    const track = getComputedStyle(
      document.querySelector("#sw-off-wrap .m3-switch__track"),
    );
    return {
      width: track.outlineWidth,
      color: track.outlineColor,
      offset: track.outlineOffset,
    };
  });
  assert.equal(focus.width, "3px");
  assert.equal(focus.color, tokens.secondary);
  assert.equal(focus.offset, "2px");

  // Espacio pulsa: pomo 28, centro fijo (16 desde el track) y ripple.
  await page.keyboard.down("Space");
  await page.waitForTimeout(420);
  const keyboardPressed = await page.evaluate(() => {
    const input = document.querySelector("#sw-off");
    const thumb = document.querySelector("#sw-off-wrap .m3-switch__thumb");
    const state = getComputedStyle(
      document.querySelector("#sw-off-wrap .m3-switch__state"),
    );
    const track = document
      .querySelector("#sw-off-wrap .m3-switch__track")
      .getBoundingClientRect();
    const thumbBox = thumb.getBoundingClientRect();
    return {
      active: input.matches(":active"),
      animation: state.animationName,
      opacity: state.opacity,
      thumbWidth: thumbBox.width,
      center: thumbBox.x + thumbBox.width / 2 - track.x,
      thumbColor: getComputedStyle(thumb).backgroundColor,
    };
  });
  assert.equal(keyboardPressed.active, true);
  assert.equal(keyboardPressed.animation, "m3-switch-ripple");
  assert.equal(keyboardPressed.thumbWidth, 28);
  assert.equal(
    Number(keyboardPressed.center.toFixed(2)),
    16,
    "el centro del pomo no debe moverse al crecer",
  );
  assert.equal(keyboardPressed.thumbColor, tokens.onSurfaceVariant);
  await page.keyboard.up("Space");
  await page.waitForTimeout(420);
  assert.equal(
    await page.evaluate(() => document.querySelector("#sw-off").checked),
    true,
  );

  // Enter no alterna el switch en web.
  await page.keyboard.press("Enter");
  assert.equal(
    await page.evaluate(() => document.querySelector("#sw-off").checked),
    true,
  );

  // Encendido: pomo 24, check visible y color on-primary en reposo.
  await page.mouse.move(0, 0);
  const onState = await page.evaluate(() => {
    const thumb = document.querySelector("#sw-on-wrap .m3-switch__thumb");
    const check = getComputedStyle(thumb, "::after");
    return {
      width: thumb.getBoundingClientRect().width,
      color: getComputedStyle(thumb).backgroundColor,
      checkOpacity: check.opacity,
      checkColor: check.color,
    };
  });
  assert.equal(onState.width, 24);
  assert.equal(onState.color, tokens.onPrimary);
  assert.equal(onState.checkOpacity, "1");
  assert.equal(onState.checkColor, tokens.primary);

  await page.hover("#sw-on-wrap");
  await page.waitForTimeout(260);
  const onHover = await page.evaluate(() => {
    const thumb = document.querySelector("#sw-on-wrap .m3-switch__thumb");
    return {
      color: getComputedStyle(thumb).backgroundColor,
      checkColor: getComputedStyle(thumb, "::after").color,
      stateOpacity: getComputedStyle(
        document.querySelector("#sw-on-wrap .m3-switch__state"),
      ).opacity,
    };
  });
  assert.equal(onHover.color, tokens.primaryContainer);
  assert.equal(onHover.checkColor, tokens.onPrimaryContainer);
  assert.equal(onHover.stateOpacity, "0.08");

  // Pulsado con puntero sobre el encendido: 28 px, centro 36 y capa 10 %.
  await page.mouse.down();
  await page.waitForTimeout(420);
  const pointerPressed = await page.evaluate(() => {
    const wrap = document.querySelector("#sw-on-wrap");
    const thumb = wrap.querySelector(".m3-switch__thumb");
    const track = wrap.querySelector(".m3-switch__track").getBoundingClientRect();
    const thumbBox = thumb.getBoundingClientRect();
    return {
      width: thumbBox.width,
      center: thumbBox.x + thumbBox.width / 2 - track.x,
      thumbColor: getComputedStyle(thumb).backgroundColor,
      animation: getComputedStyle(wrap.querySelector(".m3-switch__state"))
        .animationName,
    };
  });
  assert.equal(pointerPressed.width, 28);
  assert.equal(Number(pointerPressed.center.toFixed(2)), 36);
  assert.equal(pointerPressed.thumbColor, tokens.primaryContainer);
  assert.equal(pointerPressed.animation, "m3-switch-ripple");
  await page.mouse.up();
  assert.equal(
    await page.evaluate(() => document.querySelector("#sw-on").checked),
    false,
  );
});

test("DOM: reduced motion, prefers-contrast y forced-colors", async (t) => {
  const reducedPage = await openFixture(
    t,
    checkboxBody + radioBody + switchBody,
    { reducedMotion: "reduce" },
  );

  await reducedPage.evaluate(() => {
    document.querySelector("#cb-ind").indeterminate = true;
  });
  const reduced = await reducedPage.evaluate(
    ({ tokenSource }) => {
      const tokenColor = new Function("name", `return (${tokenSource})(name)`);
      const box = document.querySelector("#cb-off-wrap .m3-checkbox__box");
      return {
        checkboxTransition: getComputedStyle(box).transitionDuration,
        radioTransition: getComputedStyle(
          document.querySelector("#r1-label .m3-radio__dot"),
        ).transitionDuration,
        switchTransition: getComputedStyle(
          document.querySelector("#sw-off-wrap .m3-switch__state"),
        ).transitionDuration,
        onSurface: tokenColor("--md-sys-color-on-surface"),
      };
    },
    { tokenSource: tokenColor.toString() },
  );
  for (const duration of [
    reduced.checkboxTransition,
    reduced.radioTransition,
    reduced.switchTransition,
  ]) {
    assert.match(duration, /^(?:0s|0\.001s)$/);
  }

  await reducedPage.keyboard.press("Tab");
  await reducedPage.keyboard.down("Space");
  await reducedPage.waitForTimeout(40);
  assert.equal(
    await reducedPage.evaluate(
      () =>
        getComputedStyle(
          document.querySelector("#cb-off-wrap .m3-checkbox__state"),
        ).animationName,
    ),
    "none",
  );
  await reducedPage.keyboard.up("Space");
  await reducedPage.close();

  const page = await openFixture(t, checkboxBody + radioBody + switchBody);
  await page.keyboard.press("Tab");
  await page.emulateMedia({ contrast: "more" });
  await page.waitForTimeout(240);
  const more = await page.evaluate(() => ({
    matches: matchMedia("(prefers-contrast: more)").matches,
    outlineWidth: getComputedStyle(
      document.querySelector("#cb-off-wrap .m3-checkbox__box"),
    ).outlineWidth,
    switchTextOpacity: getComputedStyle(
      document.querySelector("#sw-disabled-wrap .m3-switch__text"),
    ).opacity,
    switchSupportColor: getComputedStyle(
      document.querySelector("#sw-disabled-wrap .m3-switch__support"),
    ).color,
    switchTrack: getComputedStyle(
      document.querySelector("#sw-disabled-wrap .m3-switch__track"),
    ).backgroundColor,
    onSurface: (() => {
      const probe = document.createElement("span");
      probe.style.color = "var(--md-sys-color-on-surface)";
      document.body.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    })(),
  }));
  assert.equal(more.matches, true);
  assert.equal(more.outlineWidth, "4px");
  assert.equal(more.switchTextOpacity, "1");
  assert.equal(more.switchSupportColor, more.onSurface);
  assert.equal(more.switchTrack, more.onSurface);

  await page.emulateMedia({ forcedColors: "active" });
  await page.waitForTimeout(300);
  const forced = await page.evaluate(() => {
    const probe = (property, value) => {
      const element = document.createElement("span");
      element.style.setProperty(property, value);
      document.body.append(element);
      const resolved = getComputedStyle(element)[
        property === "background" ? "backgroundColor" : "color"
      ];
      element.remove();
      return resolved;
    };
    const box = document.querySelector("#cb-on-wrap .m3-checkbox__box");
    const state = document.querySelector(
      "#cb-on-wrap .m3-checkbox__state",
    );
    const track = document.querySelector("#sw-on-wrap .m3-switch__track");
    return {
      matches: matchMedia("(forced-colors: active)").matches,
      border: getComputedStyle(box).borderTopColor,
      background: getComputedStyle(box).backgroundColor,
      stateBackground: getComputedStyle(state).backgroundColor,
      canvasText: probe("color", "CanvasText"),
      highlight: probe("background", "Highlight"),
      switchTrack: getComputedStyle(track).backgroundColor,
    };
  });
  assert.equal(forced.matches, true);
  assert.equal(forced.border, forced.highlight);
  assert.equal(forced.background, forced.highlight);
  assert.equal(forced.stateBackground, forced.canvasText);
  assert.equal(forced.switchTrack, forced.highlight);
});

const switchTypographyBody = `
  <label class="m3-switch" id="sw-ur-wrap" lang="ur">
    <input class="m3-switch__input" type="checkbox" role="switch" />
    <span class="m3-switch__track" aria-hidden="true">
      <span class="m3-switch__state"></span>
      <span class="m3-switch__thumb"></span>
    </span>
    <span class="m3-switch__text">
      <span class="m3-type-body-large" id="sw-ur-label">لیبل</span>
      <span class="m3-type-body-small m3-switch__support" id="sw-ur-support">معاونت</span>
    </span>
  </label>
  <label class="m3-switch" id="sw-scale-wrap">
    <input class="m3-switch__input" type="checkbox" role="switch" />
    <span class="m3-switch__track" aria-hidden="true">
      <span class="m3-switch__state"></span>
      <span class="m3-switch__thumb"></span>
    </span>
    <span class="m3-switch__text">
      <span
        class="m3-type-body-large"
        id="sw-scale-label"
        style="--m3-type-line-scale: 2"
        >Escalado</span
      >
      <span
        class="m3-type-body-small m3-switch__support"
        id="sw-scale-support"
        style="--m3-type-line-scale: 2"
        >Apoyo</span
      >
    </span>
  </label>
  <label class="m3-switch" id="sw-fallback-wrap">
    <input class="m3-switch__input" type="checkbox" role="switch" />
    <span class="m3-switch__track" aria-hidden="true">
      <span class="m3-switch__state"></span>
      <span class="m3-switch__thumb"></span>
    </span>
    <span
      class="m3-switch__text"
      id="sw-fallback-text"
      style="--m3-type-line-scale: 2"
    >
      <span id="sw-fallback-label">Fallback</span>
      <span
        class="m3-switch__support"
        id="sw-fallback-support"
        style="--m3-type-line-scale: 2"
        >Apoyo</span
      >
    </span>
  </label>
  <label class="m3-switch" id="sw-util-wrap">
    <input class="m3-switch__input" type="checkbox" role="switch" />
    <span class="m3-switch__track" aria-hidden="true">
      <span class="m3-switch__state"></span>
      <span class="m3-switch__thumb"></span>
    </span>
    <span class="m3-switch__text m3-type-label-large" id="sw-util-text">Utilidad</span>
  </label>
`;

test("DOM: switch respeta utilidades tipográficas y --m3-type-line-scale en :lang(ur)", async (t) => {
  const page = await openFixture(t, switchTypographyBody, {
    reducedMotion: "reduce",
  });
  const metrics = await page.evaluate(() => {
    const style = (selector) => {
      const computed = getComputedStyle(document.querySelector(selector));
      return {
        fontSize: computed.fontSize,
        lineHeight: computed.lineHeight,
      };
    };
    return {
      urLabel: style("#sw-ur-label"),
      urSupport: style("#sw-ur-support"),
      scaleLabel: style("#sw-scale-label"),
      scaleSupport: style("#sw-scale-support"),
      fallbackLabel: style("#sw-fallback-label"),
      fallbackSupport: style("#sw-fallback-support"),
      utilityText: style("#sw-util-text"),
    };
  });
  assert.deepEqual(metrics.urLabel, { fontSize: "16px", lineHeight: "48px" });
  assert.deepEqual(metrics.urSupport, { fontSize: "12px", lineHeight: "32px" });
  assert.deepEqual(metrics.scaleLabel, { fontSize: "16px", lineHeight: "48px" });
  assert.deepEqual(metrics.scaleSupport, { fontSize: "12px", lineHeight: "32px" });
  assert.deepEqual(metrics.fallbackLabel, {
    fontSize: "16px",
    lineHeight: "48px",
  });
  assert.deepEqual(metrics.fallbackSupport, {
    fontSize: "12px",
    lineHeight: "32px",
  });
  assert.deepEqual(metrics.utilityText, { fontSize: "14px", lineHeight: "20px" });
});

test("DOM: preview del switch pinta el foco simulado con el token secondary", async (t) => {
  const context = await browser.newContext({
    viewport: { width: 1000, height: 900 },
    reducedMotion: "reduce",
  });
  t.after(() => context.close());
  const page = await context.newPage();
  await page.goto(`${base}/preview/switch.html`, { waitUntil: "load" });
  const result = await page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.color = "var(--md-sys-color-secondary)";
    document.body.append(probe);
    const secondary = getComputedStyle(probe).color;
    probe.remove();
    const outline = getComputedStyle(
      document.querySelector(".demo-focus .m3-switch__track"),
    );
    return {
      secondary,
      color: outline.outlineColor,
      width: outline.outlineWidth,
      style: outline.outlineStyle,
      offset: outline.outlineOffset,
    };
  });
  assert.equal(result.style, "solid");
  assert.equal(result.width, "3px");
  assert.equal(result.offset, "2px");
  assert.equal(result.color, result.secondary);
});
