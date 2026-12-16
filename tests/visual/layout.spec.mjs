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
    [599, { padding: 16, columns: 4, pane: 360, ruler: 16 }],
    [600, { padding: 24, columns: 8, pane: 360, ruler: 24 }],
    [839, { padding: 24, columns: 8, pane: 360, ruler: 24 }],
    [840, { padding: 24, columns: 8, pane: 360, ruler: 24 }],
    [1199, { padding: 24, columns: 8, pane: 360, ruler: 24 }],
    [1200, { padding: 24, columns: 8, pane: 412, ruler: 24 }],
    [1599, { padding: 24, columns: 8, pane: 412, ruler: 24 }],
    [1600, { padding: 24, columns: 8, pane: 412, ruler: 24 }],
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

test("layout: rulers de bar/content, supporting pane y pane flotante no modal", async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 800 });
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div id="qa-bar-ruler" class="m3-bar-ruler">Barra</div>
      <div id="qa-content-ruler" class="m3-content-ruler" style="--m3-content-max-width: 560px">Contenido</div>
      <aside id="qa-supporting" class="m3-pane m3-pane--fixed m3-pane--supporting"></aside>
      <div class="m3-panes" style="inline-size:600px; block-size:40px">
        <aside id="qa-floating" class="m3-pane m3-pane--floating" role="complementary" aria-label="Panel flotante">
          <button id="qa-floating-button" type="button">Acción flotante</button>
        </aside>
        <button id="qa-floating-after" type="button">Después</button>
      </div>`,
    );
  });
  const metrics = await page.evaluate(() => {
    const bar = getComputedStyle(document.querySelector("#qa-bar-ruler"));
    const content = getComputedStyle(
      document.querySelector("#qa-content-ruler"),
    );
    const support = document.querySelector("#qa-supporting");
    const floating = document.querySelector("#qa-floating");
    return {
      barPadding: parseFloat(bar.paddingInlineStart),
      contentPadding: parseFloat(content.paddingInlineStart),
      contentMax: parseFloat(content.maxInlineSize),
      supporting: getComputedStyle(support).inlineSize,
      floatingPosition: getComputedStyle(floating).position,
      floatingRole: floating.getAttribute("role"),
      floatingModal: floating.hasAttribute("aria-modal"),
    };
  });
  expect(metrics).toEqual({
    barPadding: 24,
    contentPadding: 24,
    contentMax: 560,
    supporting: "360px",
    floatingPosition: "fixed",
    floatingRole: "complementary",
    floatingModal: false,
  });
  await page.locator("#qa-floating-button").focus();
  await page.keyboard.press("Tab");
  expect(
    await page.evaluate(() => document.activeElement?.id),
  ).toBe("qa-floating-after");
  await page.setViewportSize({ width: 1200, height: 800 });
  expect(
    await page.evaluate(
      () => getComputedStyle(document.querySelector("#qa-supporting")).inlineSize,
    ),
  ).toBe("360px");
});

test("layout: safe areas RTL en bar-ruler y pane flotante (ancestro y self)", async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName !== "chromium",
    "Emulation.setSafeAreaInsetsOverride solo existe en Chromium",
  );
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  const client = await page.context().newCDPSession(page);
  await client.send("Emulation.setSafeAreaInsetsOverride", {
    insets: { left: 20, right: 40, top: 10, bottom: 10 },
  });
  await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div id="qa-safe-ltr" class="m3-bar-ruler">LTR</div>
      <div dir="rtl"><div id="qa-safe-ancestor" class="m3-bar-ruler">Ancestro RTL</div></div>
      <div id="qa-safe-self" class="m3-bar-ruler" dir="rtl">Self RTL</div>
      <div id="qa-float-ltr" class="m3-pane m3-pane--floating" role="complementary" aria-label="Flotante LTR"></div>
      <div dir="rtl"><div id="qa-float-ancestor" class="m3-pane m3-pane--floating" role="complementary" aria-label="Flotante ancestro RTL"></div></div>
      <div id="qa-float-self" class="m3-pane m3-pane--floating" role="complementary" aria-label="Flotante self RTL" dir="rtl"></div>`,
    );
  });
  const result = await page.evaluate(() => {
    const bar = (id) => {
      const cs = getComputedStyle(document.querySelector(id));
      return [
        parseFloat(cs.paddingInlineStart),
        parseFloat(cs.paddingInlineEnd),
      ];
    };
    const floating = (id) => {
      const element = document.querySelector(id);
      const rect = element.getBoundingClientRect();
      return {
        insetEnd: parseFloat(getComputedStyle(element).insetInlineEnd),
        left: Math.round(rect.left),
        right: Math.round(rect.right),
        width: Math.round(rect.width),
      };
    };
    return {
      bars: {
        ltr: bar("#qa-safe-ltr"),
        ancestor: bar("#qa-safe-ancestor"),
        self: bar("#qa-safe-self"),
      },
      floats: {
        ltr: floating("#qa-float-ltr"),
        ancestor: floating("#qa-float-ancestor"),
        self: floating("#qa-float-self"),
      },
    };
  });
  expect(result.bars.ltr).toEqual([36, 56]);
  expect(result.bars.ancestor).toEqual([56, 36]);
  expect(result.bars.self).toEqual([56, 36]);
  expect(result.floats.ltr).toEqual({
    insetEnd: 56,
    left: 36,
    right: 304,
    width: 268,
  });
  expect(result.floats.ancestor).toEqual({
    insetEnd: 36,
    left: 36,
    right: 304,
    width: 268,
  });
  expect(result.floats.self).toEqual({
    insetEnd: 36,
    left: 36,
    right: 304,
    width: 268,
  });
});

test("layout: split compensado por rail mantiene el spacer centrado en la ventana", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div id="qa-rail-wrap" style="display:flex; inline-size:1200px">
        <div id="qa-rail" style="inline-size:260px; flex:none">Rail</div>
        <div id="qa-comp-panes" class="m3-panes m3-panes--rail-compensated" style="flex:1; block-size:60px">
          <section class="m3-pane m3-pane--flexible">A</section>
          <div class="m3-pane-spacer"></div>
          <section class="m3-pane m3-pane--flexible">B</section>
        </div>
      </div>`,
    );
  });
  const geometry = await page.evaluate(() => {
    const wrap = document.querySelector("#qa-rail-wrap").getBoundingClientRect();
    const panes = document.querySelector("#qa-comp-panes");
    const a = panes.children[0].getBoundingClientRect();
    const spacer = panes.children[1].getBoundingClientRect();
    const b = panes.children[2].getBoundingClientRect();
    return {
      spacerCenter: spacer.left + spacer.width / 2 - wrap.left,
      windowCenter: wrap.width / 2,
      aWidth: Math.round(a.width),
      bWidth: Math.round(b.width),
      spacerWidth: Math.round(spacer.width),
      overflow: panes.scrollWidth > panes.clientWidth,
    };
  });
  expect(geometry.spacerCenter).toBeCloseTo(geometry.windowCenter, 0);
  expect(geometry.spacerWidth).toBe(24);
  expect(geometry.bWidth).toBeGreaterThan(geometry.aWidth);
  expect(geometry.overflow).toBe(false);
});

test("layout: rail + tres panes con side sheet standard y tope tokenizado", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div id="qa-three" class="m3-scaffold" style="block-size:240px">
        <header class="m3-scaffold__bar" style="block-size:40px">Barra</header>
        <nav id="qa-three-rail" class="m3-scaffold__rail m3-navigation-rail m3-navigation-rail--expanded" aria-label="Rail de ejemplo">
          <a class="m3-navigation-rail__item" href="#qa-three" aria-current="page">
            <span class="m3-navigation-rail__indicator"><span class="m3-icon" aria-hidden="true">home</span></span>
            <span class="m3-navigation-rail__label">Inicio</span>
          </a>
        </nav>
        <div class="m3-scaffold__pane">
          <div class="m3-panes" style="block-size:100%">
            <aside id="qa-three-list" class="m3-pane m3-pane--fixed" aria-label="Lista">Lista</aside>
            <div class="m3-pane-spacer" aria-hidden="true"></div>
            <section id="qa-three-detail" class="m3-pane m3-pane--flexible" aria-label="Detalle">Detalle</section>
            <aside id="qa-three-sheet" class="m3-side-sheet m3-side-sheet--standard" aria-label="Contexto">
              <div class="m3-side-sheet__content">Contexto</div>
            </aside>
          </div>
        </div>
      </div>`,
    );
  });
  const metrics = await page.evaluate(() => {
    const rail = document.querySelector("#qa-three-rail").getBoundingClientRect();
    const list = document.querySelector("#qa-three-list").getBoundingClientRect();
    const detail = document
      .querySelector("#qa-three-detail")
      .getBoundingClientRect();
    const sheet = document.querySelector("#qa-three-sheet");
    const sheetRect = sheet.getBoundingClientRect();
    const maxWidth = getComputedStyle(sheet).getPropertyValue(
      "--m3-side-sheet-max-width",
    );
    return {
      railWidth: Math.round(rail.width),
      listWidth: Math.round(list.width),
      detailWidth: Math.round(detail.width),
      sheetWidth: Math.round(sheetRect.width),
      sheetMax: maxWidth.trim(),
      visiblePanes: [list, detail, sheetRect].filter(
        (rect) => rect.width > 0 && rect.height > 0,
      ).length,
    };
  });
  expect(metrics).toMatchObject({
    railWidth: 260,
    listWidth: 412,
    sheetWidth: 320,
    sheetMax: "400px",
    visiblePanes: 3,
  });
  expect(metrics.detailWidth).toBeGreaterThan(100);
  const clamped = await page.evaluate(() => {
    const sheet = document.querySelector("#qa-three-sheet");
    sheet.style.setProperty("--md-sys-layout-side-sheet-max", "300px");
    sheet.style.setProperty("--m3-side-sheet-width", "500px");
    return Math.round(sheet.getBoundingClientRect().width);
  });
  expect(clamped).toBe(300);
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

test("pane-resize: min 0 colapsa el pane fijo por completo", async ({
  page,
}) => {
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  await page.evaluate(async () => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div class="m3-panes" style="inline-size:800px; block-size:80px">
        <aside id="qa-zero-pane" class="m3-pane m3-pane--fixed" style="block-size:80px">Lista</aside>
        <button id="qa-zero-handle" class="m3-pane-resizer" type="button" role="separator"
          aria-orientation="vertical" aria-label="Redimensionar"
          aria-controls="qa-zero-pane" aria-valuenow="360" aria-valuemin="0" aria-valuemax="480"
          data-m3-pane-resizer><span class="m3-drag-handle" aria-hidden="true"></span></button>
        <section class="m3-pane m3-pane--flexible" style="block-size:80px">Detalle</section>
      </div>`,
    );
    window.__M3_MANUAL_INIT__ = true;
    const { initPaneResize } = await import(
      "/src/behaviors/pane-resize.js?zero=1"
    );
    window.__zeroCtrl = initPaneResize(
      document.querySelector("#qa-zero-handle"),
      { pane: document.querySelector("#qa-zero-pane") },
    );
  });
  const snap = () =>
    page.evaluate(() => {
      const pane = document.querySelector("#qa-zero-pane");
      const handle = document.querySelector("#qa-zero-handle");
      return {
        width: Math.round(pane.getBoundingClientRect().width),
        css: pane.style.getPropertyValue("--m3-pane-width"),
        now: handle.getAttribute("aria-valuenow"),
        min: handle.getAttribute("aria-valuemin"),
      };
    });
  expect(await snap()).toMatchObject({ width: 360, now: "360", min: "0" });
  await page.locator("#qa-zero-handle").focus();
  await page.keyboard.press("Home");
  expect(await snap()).toEqual({ width: 0, css: "0px", now: "0", min: "0" });
  await page.keyboard.press("Enter");
  expect(await snap()).toMatchObject({ width: 360, now: "360" });
  await page.keyboard.press("Enter");
  expect(await snap()).toEqual({ width: 0, css: "0px", now: "0", min: "0" });
});

test("pane-resize: pane flexible en split-pane ajusta flex-basis", async ({
  page,
}) => {
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  await page.evaluate(async () => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div id="qa-flex-wrap" class="m3-panes" style="inline-size:900px; block-size:80px">
        <section id="qa-flex-a" class="m3-pane m3-pane--flexible" style="block-size:80px">A</section>
        <button id="qa-flex-handle" class="m3-pane-resizer" type="button" role="separator"
          aria-orientation="vertical" aria-label="Redimensionar"
          aria-controls="qa-flex-a" aria-valuemin="240" aria-valuemax="700"
          data-m3-pane-resizer><span class="m3-drag-handle" aria-hidden="true"></span></button>
        <section id="qa-flex-b" class="m3-pane m3-pane--flexible" style="block-size:80px">B</section>
      </div>`,
    );
    window.__M3_MANUAL_INIT__ = true;
    const { initPaneResize } = await import(
      "/src/behaviors/pane-resize.js?flex=1"
    );
    window.__flexCtrl = initPaneResize(
      document.querySelector("#qa-flex-handle"),
    );
  });
  const sizes = () =>
    page.evaluate(() => {
      const a = document.querySelector("#qa-flex-a");
      const b = document.querySelector("#qa-flex-b");
      return {
        a: Math.round(a.getBoundingClientRect().width),
        b: Math.round(b.getBoundingClientRect().width),
        basis: a.style.getPropertyValue("flex-basis"),
        grow: a.style.getPropertyValue("flex-grow"),
        now: document.querySelector("#qa-flex-handle").getAttribute("aria-valuenow"),
      };
    });
  const initial = await sizes();
  expect(initial.a).toBe(initial.b);
  expect(initial.now).toBe(String(initial.a));
  await page.locator("#qa-flex-handle").focus();
  await page.keyboard.press("ArrowRight");
  const moved = await sizes();
  expect(moved.basis).toBe(`${initial.a + 16}px`);
  expect(moved.grow).toBe("0");
  expect(moved.a).toBe(initial.a + 16);
  expect(moved.b).toBe(initial.b - 16);
  expect(moved.now).toBe(String(initial.a + 16));
  await page.evaluate(() => window.__flexCtrl.destroy());
  const restored = await sizes();
  expect(restored).toMatchObject({
    a: initial.a,
    b: initial.b,
    basis: "",
    grow: "",
  });
});

test("pane-resize: snap al soltar a 360, 412 y 50 % centrado", async ({
  page,
}) => {
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  await page.evaluate(async () => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div id="qa-snap-wrap" class="m3-panes"
        style="position:fixed; inset-block-start:80px; inset-inline-start:40px; inline-size:900px; block-size:80px; z-index:9999">
        <aside id="qa-snap-pane" class="m3-pane m3-pane--fixed" style="--m3-pane-width:360px; block-size:80px">Lista</aside>
        <button id="qa-snap-handle" class="m3-pane-resizer" type="button" role="separator"
          aria-orientation="vertical" aria-label="Redimensionar"
          aria-controls="qa-snap-pane" aria-valuenow="360" aria-valuemin="240" aria-valuemax="480"
          data-m3-pane-resizer><span class="m3-drag-handle" aria-hidden="true"></span></button>
        <section class="m3-pane m3-pane--flexible" style="block-size:80px">Detalle</section>
      </div>`,
    );
    window.__M3_MANUAL_INIT__ = true;
    const { initPaneResize } = await import(
      "/src/behaviors/pane-resize.js?snap=1"
    );
    window.__snapCtrl = initPaneResize(
      document.querySelector("#qa-snap-handle"),
      { snap: true },
    );
  });
  const width = () =>
    page.evaluate(() =>
      Number.parseInt(
        document
          .querySelector("#qa-snap-handle")
          .getAttribute("aria-valuenow"),
        10,
      ),
    );
  const dragBy = async (dx) => {
    const box = await page.locator("#qa-snap-handle").boundingBox();
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + dx, cy, { steps: 4 });
    await page.mouse.up();
  };
  expect(await width()).toBe(360);
  await dragBy(-10); // 350 → 360
  expect(await width()).toBe(360);
  await dragBy(35); // 395 → 412
  expect(await width()).toBe(412);
  await dragBy(23); // 435 → 438 (50 % de 900 − 24 de asa)
  expect(await width()).toBe(438);
});

test("pane-resize: un clic sin arrastre no dispara el snap", async ({
  page,
}) => {
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  await page.evaluate(async () => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div class="m3-panes" style="inline-size:900px; block-size:80px">
        <aside id="qa-click-pane" class="m3-pane m3-pane--fixed"
          style="--m3-pane-width:370px; block-size:80px">Lista</aside>
        <button id="qa-click-handle" class="m3-pane-resizer" type="button" role="separator"
          aria-orientation="vertical" aria-label="Redimensionar"
          aria-controls="qa-click-pane" aria-valuemin="240" aria-valuemax="480"
          data-m3-pane-resizer><span class="m3-drag-handle" aria-hidden="true"></span></button>
        <section class="m3-pane m3-pane--flexible" style="block-size:80px">Detalle</section>
      </div>`,
    );
    window.__M3_MANUAL_INIT__ = true;
    const { initPaneResize } = await import(
      "/src/behaviors/pane-resize.js?clicksnap=1"
    );
    window.__clickCtrl = initPaneResize(
      document.querySelector("#qa-click-handle"),
      { snap: true },
    );
  });
  const handle = page.locator("#qa-click-handle");
  await handle.click();
  expect(
    await page.evaluate(() => ({
      width: Math.round(
        document.querySelector("#qa-click-pane").getBoundingClientRect().width,
      ),
      now: document.querySelector("#qa-click-handle").getAttribute("aria-valuenow"),
      style: document
        .querySelector("#qa-click-pane")
        .style.getPropertyValue("--m3-pane-width"),
    })),
  ).toEqual({ width: 370, now: "370", style: "370px" });
});

test("pane-resize: persistencia restaurada en el mínimo todavía expande", async ({
  page,
}) => {
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  await page.evaluate(async () => {
    localStorage.setItem("qa-min", "240");
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div class="m3-panes" style="inline-size:800px; block-size:80px">
        <aside id="qa-min-pane" class="m3-pane m3-pane--fixed" style="block-size:80px">Lista</aside>
        <button id="qa-min-handle" class="m3-pane-resizer" type="button" role="separator"
          aria-orientation="vertical" aria-label="Redimensionar"
          aria-controls="qa-min-pane" aria-valuemin="240" aria-valuemax="480"
          data-m3-pane-resizer><span class="m3-drag-handle" aria-hidden="true"></span></button>
        <section class="m3-pane m3-pane--flexible" style="block-size:80px">Detalle</section>
      </div>`,
    );
    window.__M3_MANUAL_INIT__ = true;
    const { initPaneResize } = await import(
      "/src/behaviors/pane-resize.js?minpersist=1"
    );
    window.__minCtrl = initPaneResize(
      document.querySelector("#qa-min-handle"),
      { persist: "qa-min" },
    );
  });
  const state = () =>
    page.evaluate(() => ({
      style: document
        .querySelector("#qa-min-pane")
        .style.getPropertyValue("--m3-pane-width"),
      now: document.querySelector("#qa-min-handle").getAttribute("aria-valuenow"),
    }));
  expect(await state()).toEqual({ style: "240px", now: "240" });
  await page.locator("#qa-min-handle").focus();
  await page.keyboard.press("Enter");
  expect(await state()).toEqual({ style: "360px", now: "360" });
  await page.evaluate(() => localStorage.removeItem("qa-min"));
});

test("pane-resize: persistencia opt-in en localStorage", async ({ page }) => {
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  await page.evaluate(async () => {
    localStorage.removeItem("m3-pane-resize:qa-persist-pane");
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div class="m3-panes" style="inline-size:800px; block-size:80px">
        <aside id="qa-persist-pane" class="m3-pane m3-pane--fixed" style="block-size:80px">Lista</aside>
        <button id="qa-persist-handle" class="m3-pane-resizer" type="button" role="separator"
          aria-orientation="vertical" aria-label="Redimensionar"
          aria-controls="qa-persist-pane" aria-valuenow="360" aria-valuemin="240" aria-valuemax="480"
          data-m3-pane-resizer><span class="m3-drag-handle" aria-hidden="true"></span></button>
        <section class="m3-pane m3-pane--flexible" style="block-size:80px">Detalle</section>
      </div>`,
    );
    window.__M3_MANUAL_INIT__ = true;
    const { initPaneResize } = await import(
      "/src/behaviors/pane-resize.js?persist=1"
    );
    window.__persistModule = { initPaneResize };
    window.__persistCtrl = initPaneResize(
      document.querySelector("#qa-persist-handle"),
      { persist: true },
    );
  });
  await page.locator("#qa-persist-handle").focus();
  await page.keyboard.press("ArrowRight");
  expect(
    await page.evaluate(() => ({
      style: document
        .querySelector("#qa-persist-pane")
        .style.getPropertyValue("--m3-pane-width"),
      stored: localStorage.getItem("m3-pane-resize:qa-persist-pane"),
    })),
  ).toEqual({ style: "376px", stored: "376" });
  await page.evaluate(() => {
    window.__persistCtrl.destroy();
    window.__persistCtrl = window.__persistModule.initPaneResize(
      document.querySelector("#qa-persist-handle"),
      { persist: true },
    );
  });
  expect(
    await page.evaluate(() => ({
      style: document
        .querySelector("#qa-persist-pane")
        .style.getPropertyValue("--m3-pane-width"),
      now: document
        .querySelector("#qa-persist-handle")
        .getAttribute("aria-valuenow"),
    })),
  ).toEqual({ style: "376px", now: "376" });
  await page.evaluate(() => {
    localStorage.removeItem("m3-pane-resize:qa-persist-pane");
  });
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
