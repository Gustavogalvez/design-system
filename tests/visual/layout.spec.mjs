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
  await page.setViewportSize({ width: 599, height: 800 });
  expect(await metrics()).toEqual({
    margin: 16,
    padding: 16,
    columns: 4,
    pane: 360,
    ruler: 16,
  });
  await page.setViewportSize({ width: 600, height: 800 });
  expect(await metrics()).toEqual({
    margin: 24,
    padding: 24,
    columns: 8,
    pane: 360,
    ruler: 24,
  });
  await page.setViewportSize({ width: 1200, height: 800 });
  expect(await metrics()).toEqual({
    margin: 24,
    padding: 24,
    columns: 8,
    pane: 412,
    ruler: 24,
  });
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
});

test("layout: toolbar vertical de 64 px con flechas arriba/abajo", async ({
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
  const first = await actions.nth(0).boundingBox();
  const second = await actions.nth(1).boundingBox();
  expect(second.y).toBeGreaterThan(first.y);
  await actions.nth(0).focus();
  await page.keyboard.press("ArrowDown");
  await expect(actions.nth(1)).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(actions.nth(0)).toBeFocused();
});

test("pane-resize: teclado, tope y evento pane-resize", async ({ page }) => {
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
      css: document.querySelector("#qa-pane-fixed").style.getPropertyValue("--m3-pane-width"),
      now: document.querySelector("#qa-resizer").getAttribute("aria-valuenow"),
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
  const events = await page.evaluate(() => window.__paneEvents);
  expect(events).toEqual([376, 360, 480, 240, 360]);
});
