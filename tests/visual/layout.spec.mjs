import { expect, test } from "@playwright/test";

test("layout: márgenes, columnas y pane fijo cambian en los umbrales", async ({
  page,
}) => {
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div id="qa-layout" class="m3-grid">
        <div class="m3-pane m3-pane--fixed" style="block-size:80px"></div>
        <div class="m3-pane m3-pane--flexible" style="block-size:80px"></div>
      </div>
      <div id="qa-ruler" class="m3-title-ruler"></div>`,
    );
  });
  const metrics = () =>
    page.evaluate(() => {
      const grid = document.querySelector("#qa-layout");
      const cs = getComputedStyle(grid);
      return {
        margin: parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue(
            "--md-sys-layout-margin",
          ),
        ),
        padding: parseFloat(cs.paddingInlineStart),
        columns: cs.gridTemplateColumns.split(" ").length,
        pane: document
          .querySelector(".m3-pane--fixed")
          .getBoundingClientRect().width,
        ruler: parseFloat(
          getComputedStyle(document.querySelector("#qa-ruler"))
            .paddingInlineStart,
        ),
      };
    });
  for (const [width, expected] of [
    [599, { margin: 16, padding: 16, columns: 4, pane: 360, ruler: 16 }],
    [600, { margin: 24, padding: 24, columns: 8, pane: 360, ruler: 24 }],
    [839, { margin: 24, padding: 24, columns: 8, pane: 360, ruler: 24 }],
    [840, { margin: 24, padding: 24, columns: 8, pane: 360, ruler: 24 }],
    [1199, { margin: 24, padding: 24, columns: 8, pane: 360, ruler: 24 }],
    [1200, { margin: 24, padding: 24, columns: 8, pane: 412, ruler: 24 }],
    [1599, { margin: 24, padding: 24, columns: 8, pane: 412, ruler: 24 }],
    [1600, { margin: 24, padding: 24, columns: 8, pane: 412, ruler: 24 }],
  ]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await metrics(), `ancho ${width}`).toEqual(expected);
  }
});

test("layout: panes split, spacer centrado y rail region", async ({ page }) => {
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  await page.setViewportSize({ width: 900, height: 800 });
  await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div id="qa-panes" class="m3-panes" style="inline-size:800px">
        <div class="m3-pane m3-pane--flexible" style="block-size:40px"></div>
        <div class="m3-pane-spacer"></div>
        <div class="m3-pane m3-pane--flexible" style="block-size:40px"></div>
      </div>
      <div id="qa-rail" class="m3-rail-region m3-rail-region--trailing"></div>`,
    );
  });
  const panes = await page
    .locator("#qa-panes > .m3-pane")
    .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width));
  expect(panes[0]).toBe(panes[1]);
  expect(panes[0]).toBeGreaterThan(0);
  expect(
    await page
      .locator(".m3-pane-spacer")
      .evaluate((el) => el.getBoundingClientRect().width),
  ).toBe(24);
  expect(
    await page.locator("#qa-rail").evaluate((el) => getComputedStyle(el).gap),
  ).toBe("24px");
  expect(
    await page
      .locator("#qa-rail")
      .evaluate((el) => getComputedStyle(el).paddingInlineStart),
  ).toBe("24px");
});

test("layout: scaffold en LTR y RTL sin desbordar a 320", async ({ page }) => {
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div id="qa-scaffold-ltr" class="m3-scaffold" style="block-size:120px">
        <header class="m3-scaffold__bar" style="block-size:16px"></header>
        <nav class="m3-scaffold__rail" style="inline-size:40px"></nav>
        <main class="m3-scaffold__pane"></main>
      </div>
      <div id="qa-scaffold-rtl" dir="rtl" class="m3-scaffold" style="block-size:120px">
        <header class="m3-scaffold__bar" style="block-size:16px"></header>
        <nav class="m3-scaffold__rail" style="inline-size:40px"></nav>
        <main class="m3-scaffold__pane"></main>
      </div>`,
    );
  });
  const result = await page.evaluate(() => {
    const measure = (id) => {
      const root = document.querySelector(id);
      const rail = root.querySelector(".m3-scaffold__rail");
      const pane = root.querySelector(".m3-scaffold__pane");
      return {
        overflow: root.scrollWidth > root.clientWidth,
        railLeft: rail.getBoundingClientRect().left,
        paneLeft: pane.getBoundingClientRect().left,
        height: root.getBoundingClientRect().height,
      };
    };
    return { ltr: measure("#qa-scaffold-ltr"), rtl: measure("#qa-scaffold-rtl") };
  });
  expect(result.ltr.overflow).toBe(false);
  expect(result.rtl.overflow).toBe(false);
  expect(result.ltr.railLeft).toBeLessThan(result.ltr.paneLeft);
  expect(result.rtl.railLeft).toBeGreaterThan(result.rtl.paneLeft);
  expect(result.ltr.height).toBe(800);
  expect(result.rtl.height).toBe(800);
});

test("layout: toolbar vertical de 64 px, sin overflow y con ↑/↓", async ({
  page,
}) => {
  await page.goto("/preview/toolbar.html", { waitUntil: "networkidle" });
  const toolbar = page.locator(
    '.m3-toolbar--vertical[role="toolbar"][aria-orientation="vertical"]',
  );
  await expect(toolbar).toHaveCount(1);
  const box = await toolbar.boundingBox();
  expect(Math.round(box.width)).toBe(64);
  expect(
    await toolbar.evaluate((el) => getComputedStyle(el).flexDirection),
  ).toBe("column");
  const actions = toolbar.locator(".m3-toolbar__action");
  await expect(actions).toHaveCount(3);
  for (let i = 0; i < 3; i += 1) await expect(actions.nth(i)).toBeVisible();
  await expect(toolbar.locator(".m3-toolbar__overflow-trigger")).toHaveCount(0);
  const first = await actions.nth(0).boundingBox();
  const second = await actions.nth(1).boundingBox();
  expect(second.y).toBeGreaterThan(first.y);
  await actions.nth(0).focus();
  await page.keyboard.press("ArrowDown");
  await expect(actions.nth(1)).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(actions.nth(0)).toBeFocused();
});

test("layout: toolbar horizontal RTL conserva flechas y roving", async ({
  page,
}) => {
  await page.goto("/preview/toolbar.html", { waitUntil: "networkidle" });
  const toolbar = page.locator('.panel[dir="rtl"] .m3-toolbar--docked').first();
  const actions = toolbar.locator(".m3-toolbar__action");
  await expect(actions.nth(0)).toBeAttached();
  await expect(actions.nth(1)).toBeAttached();
  await actions.nth(0).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(actions.nth(1)).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(actions.nth(0)).toBeFocused();
});

test("layout: asa del resizer visible con solo tokens.css + layout.css", async ({
  page,
}) => {
  await page.setContent(
    `<!doctype html><base href="http://127.0.0.1:8091/">
     <link rel="stylesheet" href="/src/tokens.css">
     <link rel="stylesheet" href="/src/components/layout.css">
     <div class="m3-panes" style="inline-size:300px">
       <button class="m3-pane-resizer" type="button" aria-label="Redimensionar">
         <span class="m3-drag-handle" aria-hidden="true"></span>
       </button>
     </div>`,
    { waitUntil: "load" },
  );
  await page.waitForFunction(
    () => getComputedStyle(document.querySelector(".m3-drag-handle")).display === "block",
  );
  const handle = await page.locator(".m3-drag-handle").evaluate((el) => {
    const rect = el.getBoundingClientRect();
    const styles = getComputedStyle(el);
    return {
      width: rect.width,
      height: rect.height,
      background: styles.backgroundColor,
      radius: styles.borderRadius,
    };
  });
  expect(handle.width).toBe(4);
  expect(handle.height).toBe(32);
  expect(handle.background).not.toBe("rgba(0, 0, 0, 0)");
  expect(handle.radius).toBe("2px");
});

test("pane-resize: teclado, topes, no-op y evento pane-resize", async ({
  page,
}) => {
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  await page.setViewportSize({ width: 1000, height: 800 });
  await page.evaluate(async () => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div id="qa-panes-resize" class="m3-panes" style="inline-size:900px; block-size:120px">
        <aside id="qa-pane-fixed" class="m3-pane m3-pane--fixed" style="--m3-pane-width:360px">Lista</aside>
        <button id="qa-resizer" class="m3-pane-resizer" type="button" role="separator"
          aria-orientation="vertical" aria-label="Redimensionar panes"
          aria-controls="qa-pane-fixed" aria-valuenow="360" aria-valuemin="240" aria-valuemax="480"
          data-m3-pane-resizer>
          <span class="m3-drag-handle" aria-hidden="true"></span>
        </button>
        <section class="m3-pane m3-pane--flexible">Detalle</section>
      </div>`,
    );
    window.__M3_MANUAL_INIT__ = true;
    const { initPaneResize } = await import("/src/behaviors/pane-resize.js");
    const handle = document.querySelector("#qa-resizer");
    const pane = document.querySelector("#qa-pane-fixed");
    window.__paneEvents = [];
    handle.addEventListener("pane-resize", (event) => {
      window.__paneEvents.push(event.detail.width);
    });
    window.__paneController = initPaneResize(handle, { pane });
  });
  const width = () =>
    page.evaluate(() => ({
      css: document
        .querySelector("#qa-pane-fixed")
        .style.getPropertyValue("--m3-pane-width"),
      now: document
        .querySelector("#qa-resizer")
        .getAttribute("aria-valuenow"),
    }));
  await page.locator("#qa-resizer").focus();
  await page.keyboard.press("ArrowRight");
  expect(await width()).toEqual({ css: "376px", now: "376" });
  await page.keyboard.press("ArrowLeft");
  expect(await width()).toEqual({ css: "360px", now: "360" });
  await page.keyboard.press("End");
  expect(await width()).toEqual({ css: "480px", now: "480" });
  await page.keyboard.press("Home");
  expect(await width()).toEqual({ css: "240px", now: "240" });
  await page.keyboard.press("Enter");
  expect(await width()).toEqual({ css: "360px", now: "360" });
  await page.keyboard.press("Home");
  expect(await width()).toEqual({ css: "240px", now: "240" });
  const countAtMin = await page.evaluate(() => window.__paneEvents.length);
  await page.keyboard.press("Home");
  expect(await page.evaluate(() => window.__paneEvents.length)).toBe(countAtMin);
  expect(await page.evaluate(() => window.__paneEvents)).toEqual([
    376, 360, 480, 240, 360, 240,
  ]);
});

test("pane-resize: sin override manual sigue al token (360 → 412)", async ({
  page,
}) => {
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  await page.setViewportSize({ width: 800, height: 800 });
  await page.evaluate(async () => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div id="qa-resp-wrap" class="m3-panes" style="inline-size:600px; block-size:80px">
        <aside id="qa-resp-pane" class="m3-pane m3-pane--fixed" style="block-size:80px">Lista</aside>
        <button id="qa-resp-handle" class="m3-pane-resizer" type="button" role="separator"
          aria-orientation="vertical" aria-label="Redimensionar"
          aria-controls="qa-resp-pane" aria-valuenow="360" aria-valuemin="240" aria-valuemax="480"
          data-m3-pane-resizer><span class="m3-drag-handle" aria-hidden="true"></span></button>
        <section class="m3-pane m3-pane--flexible">Detalle</section>
      </div>`,
    );
    window.__M3_MANUAL_INIT__ = true;
    const { initPaneResize } = await import(
      "/src/behaviors/pane-resize.js?resp=1"
    );
    window.__respCtrl = initPaneResize(
      document.querySelector("#qa-resp-handle"),
    );
  });
  const snapshot = () =>
    page.evaluate(() => {
      const pane = document.querySelector("#qa-resp-pane");
      const handle = document.querySelector("#qa-resp-handle");
      return {
        style: pane.style.getPropertyValue("--m3-pane-width"),
        width: Math.round(pane.getBoundingClientRect().width),
        now: handle.getAttribute("aria-valuenow"),
        text: handle.getAttribute("aria-valuetext"),
      };
    });
  expect(await snapshot()).toEqual({
    style: "",
    width: 360,
    now: "360",
    text: "360 px",
  });
  await page.setViewportSize({ width: 1200, height: 800 });
  await expect.poll(async () => (await snapshot()).width).toBe(412);
  await expect.poll(async () => (await snapshot()).now).toBe("412");
  expect(await snapshot()).toEqual({
    style: "",
    width: 412,
    now: "412",
    text: "412 px",
  });
  await page.locator("#qa-resp-handle").focus();
  await page.keyboard.press("ArrowRight");
  expect(await snapshot()).toEqual({
    style: "428px",
    width: 428,
    now: "428",
    text: "428 px",
  });
  await page.setViewportSize({ width: 800, height: 800 });
  expect((await snapshot()).width).toBe(428);
  await page.evaluate(() => window.__respCtrl.destroy());
  expect(await snapshot()).toEqual({
    style: "",
    width: 360,
    now: "360",
    text: null,
  });
});

test("pane-resize: puntero, pointercancel, doble clic y RTL", async ({
  page,
}) => {
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  await page.evaluate(async () => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div id="qa-pr" class="m3-panes" dir="ltr"
        style="position:fixed; inset-block-start:80px; inset-inline-start:40px; inline-size:520px; block-size:80px; z-index:9999">
        <aside id="qa-pr-pane" class="m3-pane m3-pane--fixed" style="block-size:80px">Lista</aside>
        <button id="qa-pr-handle" class="m3-pane-resizer" type="button" role="separator"
          aria-orientation="vertical" aria-label="Redimensionar"
          aria-controls="qa-pr-pane" aria-valuenow="360" aria-valuemin="240" aria-valuemax="480"
          data-m3-pane-resizer><span class="m3-drag-handle" aria-hidden="true"></span></button>
        <section class="m3-pane m3-pane--flexible" style="block-size:80px">Detalle</section>
      </div>`,
    );
    window.__M3_MANUAL_INIT__ = true;
    const { initPaneResize } = await import(
      "/src/behaviors/pane-resize.js?ptr=1"
    );
    const handle = document.querySelector("#qa-pr-handle");
    handle.addEventListener(
      "pointerdown",
      (event) => {
        window.__prPointerId = event.pointerId;
      },
      true,
    );
    window.__prPane = document.querySelector("#qa-pr-pane");
    window.__prCtrl = initPaneResize(handle);
  });
  const handle = page.locator("#qa-pr-handle");
  const box = await handle.boundingBox();
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 40, cy, { steps: 5 });
  expect(
    await page.evaluate(() =>
      window.__prPane.style.getPropertyValue("--m3-pane-width"),
    ),
  ).toBe("400px");
  await page.evaluate(() => {
    const el = document.querySelector("#qa-pr-handle");
    el.dispatchEvent(
      new PointerEvent("pointercancel", {
        pointerId: window.__prPointerId,
        bubbles: true,
      }),
    );
  });
  await page.mouse.move(cx + 80, cy, { steps: 2 });
  expect(
    await page.evaluate(() =>
      window.__prPane.style.getPropertyValue("--m3-pane-width"),
    ),
  ).toBe("400px");
  await page.mouse.up();
  await handle.dblclick();
  expect(
    await page.evaluate(() =>
      window.__prPane.style.getPropertyValue("--m3-pane-width"),
    ),
  ).toBe("240px");
  await handle.dblclick();
  expect(
    await page.evaluate(() =>
      window.__prPane.style.getPropertyValue("--m3-pane-width"),
    ),
  ).toBe("360px");
  await page.evaluate(() => {
    document.querySelector("#qa-pr").dir = "rtl";
  });
  await handle.focus();
  await page.keyboard.press("ArrowLeft");
  expect(
    await page.evaluate(() =>
      window.__prPane.style.getPropertyValue("--m3-pane-width"),
    ),
  ).toBe("376px");
  await page.keyboard.press("ArrowRight");
  expect(
    await page.evaluate(() =>
      window.__prPane.style.getPropertyValue("--m3-pane-width"),
    ),
  ).toBe("360px");
});

test("pane-resize: opciones, ARIA y destroy en medio de un drag", async ({
  page,
}) => {
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  await page.evaluate(async () => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div id="qa-op" class="m3-panes"
        style="position:fixed; inset-block-start:80px; inset-inline-start:40px; inline-size:520px; block-size:80px; z-index:9999">
        <aside id="qa-op-pane" class="m3-pane m3-pane--fixed" style="block-size:80px">Lista</aside>
        <button id="qa-op-handle" class="m3-pane-resizer" type="button" role="separator"
          aria-orientation="vertical" aria-label="Redimensionar"
          aria-controls="qa-op-pane" aria-valuenow="360" aria-valuemin="240" aria-valuemax="480"
          data-m3-pane-resizer><span class="m3-drag-handle" aria-hidden="true"></span></button>
        <section class="m3-pane m3-pane--flexible" style="block-size:80px">Detalle</section>
      </div>`,
    );
    window.__M3_MANUAL_INIT__ = true;
    const mod = await import("/src/behaviors/pane-resize.js?opts=1");
    const handle = document.querySelector("#qa-op-handle");
    const results = {};
    for (const [name, opts] of Object.entries({
      nan: { min: Number.NaN },
      inverted: { min: 500, max: 300 },
      zeroStep: { step: 0 },
    })) {
      try {
        mod.initPaneResize(handle, opts);
        results[name] = "ok";
      } catch (error) {
        results[name] = error.constructor.name;
      }
    }
    window.__opResults = results;
    const release = handle.releasePointerCapture?.bind(handle);
    handle.releasePointerCapture = (id) => {
      window.__opReleased = id;
      return release?.(id);
    };
    handle.addEventListener(
      "pointerdown",
      (event) => {
        window.__opPointerId = event.pointerId;
      },
      true,
    );
    window.__opMod = mod;
    window.__opCtrl = mod.initPaneResize(handle, { min: 200, max: 400 });
    window.__opAria = [
      handle.getAttribute("aria-valuemin"),
      handle.getAttribute("aria-valuemax"),
    ];
  });
  expect(await page.evaluate(() => window.__opResults)).toEqual({
    nan: "TypeError",
    inverted: "RangeError",
    zeroStep: "RangeError",
  });
  expect(await page.evaluate(() => window.__opAria)).toEqual(["200", "400"]);
  await page.locator("#qa-op-handle").focus();
  await page.keyboard.press("Home");
  expect(
    await page
      .locator("#qa-op-handle")
      .evaluate((el) => el.getAttribute("aria-valuenow")),
  ).toBe("200");
  const box = await page.locator("#qa-op-handle").boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.evaluate(() => window.__opCtrl.destroy());
  const afterDestroy = await page.evaluate(() => ({
    released: Number.isFinite(window.__opReleased),
    pointer: Number.isFinite(window.__opPointerId),
    style: document
      .querySelector("#qa-op-pane")
      .style.getPropertyValue("--m3-pane-width"),
    min: document.querySelector("#qa-op-handle").getAttribute("aria-valuemin"),
    max: document.querySelector("#qa-op-handle").getAttribute("aria-valuemax"),
  }));
  expect(afterDestroy).toEqual({
    released: true,
    pointer: true,
    style: "",
    min: "240",
    max: "480",
  });
  await page.mouse.up();
  const reinit = await page.evaluate(() => {
    const handle = document.querySelector("#qa-op-handle");
    const fresh = window.__opMod.initPaneResize(handle);
    window.__opCtrl.destroy();
    window.__opFresh = fresh;
    return {
      same: window.__opMod.initPaneResize(handle) === fresh,
      aria: [
        handle.getAttribute("aria-valuemin"),
        handle.getAttribute("aria-valuemax"),
      ],
    };
  });
  expect(reinit).toEqual({ same: true, aria: ["240", "480"] });
  await page.locator("#qa-op-handle").focus();
  await page.keyboard.press("ArrowRight");
  expect(
    await page.evaluate(() =>
      document
        .querySelector("#qa-op-pane")
        .style.getPropertyValue("--m3-pane-width"),
    ),
  ).toBe("376px");
  await page.keyboard.press("ArrowRight");
  expect(
    await page.evaluate(() =>
      document
        .querySelector("#qa-op-pane")
        .style.getPropertyValue("--m3-pane-width"),
    ),
  ).toBe("392px");
});

test("pane-resize: autoinit y modo manual", async ({ page }) => {
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  await page.evaluate(async () => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div class="m3-panes" style="inline-size:500px; block-size:40px">
        <aside id="qa-auto-pane" class="m3-pane m3-pane--fixed" style="block-size:40px"></aside>
        <button id="qa-auto-handle" class="m3-pane-resizer" type="button" role="separator"
          aria-orientation="vertical" aria-label="Redimensionar"
          aria-controls="qa-auto-pane" aria-valuenow="360" aria-valuemin="240" aria-valuemax="480"
          data-m3-pane-resizer><span class="m3-drag-handle" aria-hidden="true"></span></button>
      </div>`,
    );
    await import("/src/behaviors/pane-resize.js?auto=1");
  });
  await page.locator("#qa-auto-handle").focus();
  await page.keyboard.press("ArrowRight");
  expect(
    await page.evaluate(() =>
      document
        .querySelector("#qa-auto-pane")
        .style.getPropertyValue("--m3-pane-width"),
    ),
  ).toBe("376px");
  await page.evaluate(async () => {
    window.__M3_MANUAL_INIT__ = true;
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div id="qa-man-wrap" class="m3-panes" style="inline-size:500px; block-size:40px">
        <aside id="qa-man-pane" class="m3-pane m3-pane--fixed" style="block-size:40px"></aside>
        <button id="qa-man-handle" class="m3-pane-resizer" type="button" role="separator"
          aria-orientation="vertical" aria-label="Redimensionar"
          aria-controls="qa-man-pane" aria-valuenow="360" aria-valuemin="240" aria-valuemax="480"
          data-m3-pane-resizer><span class="m3-drag-handle" aria-hidden="true"></span></button>
      </div>`,
    );
    window.__manualMod = await import(
      "/src/behaviors/pane-resize.js?manual=1"
    );
  });
  await page.locator("#qa-man-handle").focus();
  await page.keyboard.press("ArrowRight");
  expect(
    await page.evaluate(() =>
      document
        .querySelector("#qa-man-pane")
        .style.getPropertyValue("--m3-pane-width"),
    ),
  ).toBe("");
  await page.evaluate(() => {
    window.__manualMod.initAllPaneResizes(
      document.querySelector("#qa-man-wrap"),
    );
  });
  await page.locator("#qa-man-handle").focus();
  await page.keyboard.press("ArrowRight");
  expect(
    await page.evaluate(() =>
      document
        .querySelector("#qa-man-pane")
        .style.getPropertyValue("--m3-pane-width"),
    ),
  ).toBe("376px");
});
