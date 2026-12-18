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
      const file = path.resolve(
        rootDir,
        `.${decodeURIComponent(url.pathname)}`,
      );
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

async function openPage(
  t,
  viewport = { width: 1200, height: 900 },
  options = {},
) {
  const context = await browser.newContext({ viewport, ...options });
  t.after(() => context.close());
  const page = await context.newPage();
  return page;
}

async function openFixture(
  t,
  html,
  viewport = { width: 1200, height: 900 },
  options = {},
) {
  const page = await openPage(t, viewport, options);
  const route = `/__dialog-fixture-${fixtureId++}.html`;
  fixtures.set(
    route,
    `<!doctype html>
<html lang="es" data-mode="light">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <link rel="stylesheet" href="/src/index.css" />
  </head>
  <body>${html}</body>
</html>`,
  );
  await page.goto(`${base}${route}`, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function openPreview(
  t,
  viewport = { width: 1200, height: 900 },
  options = {},
) {
  const page = await openPage(t, viewport, options);
  await page.goto(`${base}/preview/dialog.html`, { waitUntil: "networkidle" });
  return page;
}

async function resolvedColor(page, token) {
  return page.evaluate((name) => {
    const probe = document.createElement("div");
    probe.style.backgroundColor = `var(${name})`;
    document.body.append(probe);
    const color = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return color;
  }, token);
}

test("behavior: región con scroll y estado data-m3-dialog-scrolled", async (t) => {
  const paragraphs = Array.from(
    { length: 40 },
    (_, index) => `<p>Párrafo ${index + 1} del formulario largo.</p>`,
  ).join("");
  const page = await openFixture(
    t,
    `<dialog
      class="m3-dialog m3-dialog--full-screen"
      id="fs"
      open
      aria-labelledby="fs-title"
    >
      <header class="m3-dialog__app-bar">
        <button class="m3-dialog__icon-button" type="button" aria-label="Cerrar">
          <span class="m3-icon" aria-hidden="true">close</span>
        </button>
        <h2 class="m3-dialog__headline" id="fs-title">Nuevo evento</h2>
        <button class="m3-dialog__action" type="button">Guardar</button>
      </header>
      <div class="m3-dialog__body" id="fs-body">${paragraphs}</div>
      <footer class="m3-dialog__footer">
        <button class="m3-dialog__action" type="button">Cancelar</button>
      </footer>
    </dialog>
    <script type="module">
      import { initDialog } from "/src/behaviors/dialog.js";
      window.__dialog = initDialog(document.querySelector("#fs"));
    </script>`,
  );
  await page.waitForFunction(() => Boolean(window.__dialog));

  const body = page.locator("#fs-body");
  assert.equal(await body.getAttribute("data-m3-dialog-scroll"), "");
  assert.equal(await body.getAttribute("tabindex"), "0");
  assert.equal(await body.getAttribute("role"), "region");
  assert.equal(await body.getAttribute("aria-labelledby"), "fs-title");
  assert.equal(
    await page.locator("#fs").getAttribute("data-m3-dialog-scrolled"),
    null,
  );

  const surface = await resolvedColor(page, "--md-sys-color-surface");
  const surfaceContainer = await resolvedColor(
    page,
    "--md-sys-color-surface-container",
  );
  assert.equal(
    await page
      .locator("#fs")
      .evaluate((element) => getComputedStyle(element).backgroundColor),
    surface,
  );

  await page.evaluate(() => {
    const element = document.querySelector("#fs-body");
    element.scrollTop = 200;
    element.dispatchEvent(new Event("scroll"));
  });
  await page.waitForFunction(() =>
    document.querySelector("#fs").hasAttribute("data-m3-dialog-scrolled"),
  );
  await page.waitForFunction(
    (expected) =>
      getComputedStyle(document.querySelector("#fs")).backgroundColor ===
      expected,
    surfaceContainer,
  );
  assert.equal(await page.evaluate(() => window.__dialog.isScrolled), true);

  await page.evaluate(() => {
    const element = document.querySelector("#fs-body");
    element.scrollTop = 0;
    element.dispatchEvent(new Event("scroll"));
  });
  await page.waitForFunction(
    () => !document.querySelector("#fs").hasAttribute("data-m3-dialog-scrolled"),
  );
  await page.waitForFunction(
    (expected) =>
      getComputedStyle(document.querySelector("#fs")).backgroundColor ===
      expected,
    surface,
  );

  await page.evaluate(() => window.__dialog.destroy());
  assert.equal(await body.getAttribute("data-m3-dialog-scroll"), null);
  assert.equal(await body.getAttribute("tabindex"), null);
  await page.evaluate(() => {
    const element = document.querySelector("#fs-body");
    element.scrollTop = 100;
    element.dispatchEvent(new Event("scroll"));
  });
  await page.waitForTimeout(80);
  assert.equal(
    await page.locator("#fs").getAttribute("data-m3-dialog-scrolled"),
    null,
  );
});

test("pantalla completa: etiqueta del field sincronizada y form method=dialog nativo", async (t) => {
  const page = await openPreview(
    t,
    { width: 900, height: 700 },
    { reducedMotion: "reduce" },
  );
  await page.locator('[data-dialog="#fs-form"]').click();
  await page.waitForFunction(() => document.querySelector("#fs-form")?.matches(":modal"));
  const tokens = await page.evaluate(() => {
    const probe = (name) => {
      const element = document.createElement("div");
      element.style.backgroundColor = `var(${name})`;
      document.body.append(element);
      const color = getComputedStyle(element).backgroundColor;
      element.remove();
      return color;
    };
    return {
      surface: probe("--md-sys-color-surface"),
      surfaceContainer: probe("--md-sys-color-surface-container"),
    };
  });
  const labelColor = () =>
    page.evaluate(
      () =>
        getComputedStyle(
          document.querySelector('label[for="form-nombre"]'),
        ).backgroundColor,
    );
  assert.equal(await labelColor(), tokens.surface);

  await page.evaluate(() => {
    const body = document.querySelector("#fs-form .m3-dialog__body");
    body.scrollTop = 150;
    body.dispatchEvent(new Event("scroll"));
  });
  await page.waitForFunction(() =>
    document.querySelector("#fs-form").hasAttribute("data-m3-dialog-scrolled"),
  );
  await page.waitForFunction(
    (expected) =>
      getComputedStyle(
        document.querySelector('label[for="form-nombre"]'),
      ).backgroundColor === expected,
    tokens.surfaceContainer,
  );

  await page
    .locator("#fs-form .m3-dialog__app-bar .m3-dialog__action")
    .evaluate((button) => button.click());
  await page.waitForFunction(() => !document.querySelector("#fs-form").open);
  assert.equal(
    await page.locator("#fs-form").evaluate((dialog) => dialog.returnValue),
    "save",
  );
});

test("básico modal: foco dentro, ciclo con Tab, Escape y backdrop no cierra", async (t) => {
  const page = await openPreview(t, { width: 900, height: 700 });
  const opener = page.locator('[data-dialog="#basico-3"]');
  await opener.click();
  await page.waitForFunction(() =>
    document.querySelector("#basico-3")?.matches(":modal"),
  );
  assert.equal(
    await page.evaluate(() =>
      Boolean(document.activeElement?.closest("#basico-3")),
    ),
    true,
  );

  const focused = [];
  for (let index = 0; index < 4; index += 1) {
    focused.push(
      await page.evaluate(() => {
        const active = document.activeElement;
        return {
          tag: active?.tagName,
          text: active?.textContent?.trim(),
          inDialog: Boolean(active?.closest("#basico-3")),
        };
      }),
    );
    await page.keyboard.press("Tab");
  }
  // El primer foco cae en el primer interactivo y Tab recorre las acciones.
  // Al pasar del último, algunos motores enfocan el chrome del navegador
  // (activeElement = body) antes de volver al primero; nunca otro control
  // de la página.
  assert.deepEqual(
    focused.slice(0, 2).map((item) => item.text),
    ["Ahora no", "Eliminar"],
  );
  assert.deepEqual(
    focused.filter((item) => !item.inDialog && item.tag !== "BODY"),
    [],
  );
  assert.ok(
    focused.slice(1).some((item) => item.text === "Ahora no"),
    "Tab no vuelve al primer control del diálogo",
  );

  await page.locator("#basico-3").evaluate((element) => {
    element.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
  await page.waitForTimeout(50);
  assert.equal(
    await page.locator("#basico-3").evaluate((element) => element.matches(":modal")),
    true,
  );

  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector("#basico-3").open);
  await page.waitForFunction(() =>
    (document.activeElement?.textContent ?? "").includes("Abrir como modal"),
  );
});

test("posición personalizada: ancla al borde de fin con margen de 56 px", async (t) => {
  const page = await openPreview(
    t,
    { width: 1000, height: 720 },
    { reducedMotion: "reduce" },
  );
  await page.locator('[data-dialog="#posicion"]').click();
  await page.waitForFunction(() =>
    document.querySelector("#posicion")?.matches(":modal"),
  );
  await page.waitForFunction(
    () => document.querySelector("#posicion").getBoundingClientRect().width > 0,
  );
  const rect = await page.evaluate(() => {
    const box = document.querySelector("#posicion").getBoundingClientRect();
    return {
      top: box.top,
      right: box.right,
      width: box.width,
      height: box.height,
      // El área de layout excluye la gutter de 15 px que reserva
      // `:root:has(dialog:modal) { scrollbar-gutter: stable }`.
      rootWidth: document.documentElement.getBoundingClientRect().width,
    };
  });
  assert.ok(
    Math.abs(rect.rootWidth - rect.right - 56) <= 1.5,
    `margen derecho ${rect.rootWidth - rect.right} en vez de 56`,
  );
  const centeredTop = (720 - rect.height) / 2;
  assert.ok(
    Math.abs(rect.top - centeredTop) <= 1.5,
    `no está centrado verticalmente: top ${rect.top}`,
  );
});

async function measureDialog(page) {
  return page.evaluate(() => {
    const box = document.querySelector("#target").getBoundingClientRect();
    return {
      left: box.left,
      top: box.top,
      right: box.right,
      bottom: box.bottom,
      width: box.width,
      height: box.height,
      rightGap: window.innerWidth - box.right,
      bottomGap: window.innerHeight - box.bottom,
    };
  });
}

function closeTo(actual, expected, message) {
  assert.ok(
    Math.abs(actual - expected) <= 1.5,
    `${message}: ${actual} en vez de ${expected}`,
  );
}

function oversizedDialog(className = "", style = "") {
  return `<dialog
    class="m3-dialog ${className}"
    id="target"
    open
    role="alertdialog"
    aria-labelledby="target-title"
    ${style ? `style="${style}"` : ""}
  >
    <h2 class="m3-dialog__headline" id="target-title">Prueba</h2>
    <div class="m3-dialog__body">
      <div style="inline-size: 1200px; block-size: 1200px"></div>
    </div>
    <div class="m3-dialog__actions">
      <button class="m3-dialog__action" type="button">Aceptar</button>
    </div>
  </dialog>`;
}

test("geometría: variables directas y modificadores reservan 56 px (600) y 24 px (320)", async (t) => {
  const reduced = { reducedMotion: "reduce" };

  const directLarge = await openFixture(
    t,
    oversizedDialog(
      "",
      "--m3-dialog-margin-inline-start: 56px; --m3-dialog-margin-block-start: 56px;",
    ),
    { width: 600, height: 600 },
    reduced,
  );
  const large = await measureDialog(directLarge);
  closeTo(large.width, 488, "ancho directo 56");
  closeTo(large.height, 488, "alto directo 56");
  closeTo(large.left, 56, "margen izquierdo directo");
  closeTo(large.top, 56, "margen superior directo");
  closeTo(large.rightGap, 56, "margen derecho directo");
  closeTo(large.bottomGap, 56, "margen inferior directo");

  const corner = await openFixture(
    t,
    oversizedDialog("m3-dialog--position-top-start"),
    { width: 600, height: 600 },
    reduced,
  );
  const opposite = await measureDialog(corner);
  closeTo(opposite.left, 56, "esquina izquierda");
  closeTo(opposite.top, 56, "esquina superior");
  closeTo(opposite.rightGap, 56, "esquina derecha reservada");
  closeTo(opposite.bottomGap, 56, "esquina inferior reservada");
  closeTo(opposite.width, 488, "ancho esquina");
  closeTo(opposite.height, 488, "alto esquina");

  const compactModifier = await openFixture(
    t,
    oversizedDialog("m3-dialog--position-bottom-end"),
    { width: 320, height: 720 },
    reduced,
  );
  const compact = await measureDialog(compactModifier);
  closeTo(compact.width, 272, "ancho compacto");
  closeTo(compact.left, 24, "margen izquierdo compacto");
  closeTo(compact.rightGap, 24, "margen derecho compacto");
  closeTo(compact.bottomGap, 24, "margen inferior compacto");
  assert.ok(compact.top >= 23.5, `margen superior compacto ${compact.top}`);

  const directCompact = await openFixture(
    t,
    oversizedDialog(
      "",
      "--m3-dialog-margin-inline-end: 24px; --m3-dialog-margin-block-end: 24px;",
    ),
    { width: 320, height: 720 },
    reduced,
  );
  const compactDirect = await measureDialog(directCompact);
  closeTo(compactDirect.width, 272, "ancho directo 24");
  closeTo(compactDirect.left, 24, "margen izquierdo directo 24");
  closeTo(compactDirect.rightGap, 24, "margen derecho directo 24");
  closeTo(compactDirect.bottomGap, 24, "margen inferior directo 24");
  assert.ok(
    compactDirect.top >= 23.5,
    `margen superior directo 24: ${compactDirect.top}`,
  );
});

test("básico a 320 px no desborda y apila acciones en orden del DOM", async (t) => {
  const page = await openPreview(t, { width: 320, height: 720 });
  await page.locator('[data-dialog="#basico-2"]').click();
  await page.waitForFunction(() =>
    document.querySelector("#basico-2")?.matches(":modal"),
  );
  const data = await page.evaluate(() => {
    const dialog = document.querySelector("#basico-2");
    const box = dialog.getBoundingClientRect();
    const actions = [...dialog.querySelectorAll(".m3-dialog__action")].map(
      (action) => {
        const rect = action.getBoundingClientRect();
        return { top: rect.top, left: rect.left, right: rect.right };
      },
    );
    return {
      left: box.left,
      right: box.right,
      width: box.width,
      actions,
      direction: getComputedStyle(dialog.querySelector(".m3-dialog__actions"))
        .flexDirection,
    };
  });
  assert.ok(data.left >= 23.5 && data.right <= 296.5);
  assert.ok(data.width <= 272.5, `ancho ${data.width}`);
  assert.equal(data.direction, "column");
  assert.ok(data.actions[0].top < data.actions[1].top);
  assert.ok(data.actions[0].right <= 296.5);
});

test("pantalla completa al 200 % de texto pasa la app bar a dos filas sin desbordar", async (t) => {
  const page = await openPreview(
    t,
    { width: 320, height: 720 },
    { reducedMotion: "reduce" },
  );
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "32px";
  });
  await page.locator('[data-dialog="#fs"]').click();
  await page.waitForFunction(() => document.querySelector("#fs")?.matches(":modal"));
  const data = await page.evaluate(() => {
    const dialog = document.querySelector("#fs");
    const close = dialog.querySelector(".m3-dialog__icon-button");
    const headline = dialog.querySelector(".m3-dialog__headline");
    const action = dialog.querySelector(".m3-dialog__app-bar .m3-dialog__action");
    const footer = dialog.querySelector(".m3-dialog__footer");
    const rect = (element) => element.getBoundingClientRect();
    return {
      scrollWidth: dialog.scrollWidth,
      clientWidth: dialog.clientWidth,
      closeTop: rect(close).top,
      actionTop: rect(action).top,
      headlineTop: rect(headline).top,
      headlineBottom: rect(headline).bottom,
      actionBottom: rect(action).bottom,
      footerBottom: rect(footer).bottom,
      viewportHeight: window.innerHeight,
    };
  });
  assert.ok(
    data.scrollWidth <= data.clientWidth + 1,
    `desborda en horizontal: ${data.scrollWidth} > ${data.clientWidth}`,
  );
  assert.ok(
    data.headlineTop >= data.actionBottom - 16,
    `titular no baja a la segunda fila: headline ${data.headlineTop}, acción ${data.actionBottom}`,
  );
  assert.ok(data.footerBottom <= data.viewportHeight + 0.5);
});
