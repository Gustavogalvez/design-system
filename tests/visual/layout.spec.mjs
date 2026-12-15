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
