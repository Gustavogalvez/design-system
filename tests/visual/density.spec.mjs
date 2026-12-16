import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 900, height: 900 } });

function setDensity(page, value, selector = "html") {
  return page.evaluate(
    ({ level, target }) => {
      const element =
        target === "html" ? document.documentElement : document.querySelector(target);
      if (level === null) delete element.dataset.m3Density;
      else element.dataset.m3Density = level;
    },
    { level: value, target: selector },
  );
}

const STEPS = [
  ["0", 0],
  ["-1", 4],
  ["-2", 8],
  ["-3", 12],
];

test("densidad: field, lista y segmented aplican la escala con suelo de target 48", async ({
  page,
}) => {
  // Field outlined: baja 4 px por paso hasta el suelo de target 48 px.
  await page.goto("/preview/field.html", { waitUntil: "networkidle" });
  const control = page.locator(".m3-field__control").first();
  const controlHeight = () =>
    control.evaluate((element) => element.offsetHeight);
  expect(await controlHeight()).toBe(56);
  const fieldHeights = [];
  for (const [level] of STEPS) {
    await setDensity(page, level);
    fieldHeights.push(await controlHeight());
  }
  expect(fieldHeights).toEqual([56, 52, 48, 48]);

  // Lista de una y de tres líneas. La fila de una línea se limita a 48 px
  // en los pasos más densos para conservar el target de 48.
  await page.goto("/preview/list.html", { waitUntil: "networkidle" });
  const oneLine = page.locator(".m3-list__row").first();
  const threeRow = page.locator(".m3-list__item--three-line .m3-list__row").first();
  const oneHeight = () => oneLine.evaluate((element) => element.offsetHeight);
  const threeHeight = () => threeRow.evaluate((element) => element.offsetHeight);
  expect(await oneHeight()).toBe(56);
  expect(await threeHeight()).toBe(88);
  const oneHeights = [];
  const threeHeights = [];
  for (const [level] of STEPS) {
    await setDensity(page, level);
    oneHeights.push(await oneHeight());
    threeHeights.push(await threeHeight());
  }
  expect(oneHeights).toEqual([56, 52, 48, 48]);
  expect(threeHeights).toEqual([88, 84, 80, 76]);

  // Menú: M3 prohíbe densidad en menús; mantiene 48 px en todos los pasos.
  await page.goto("/preview/menu.html", { waitUntil: "networkidle" });
  await page.locator(".m3-menu-anchor .m3-menu__trigger").first().click();
  const item = page.locator(".m3-menu:popover-open .m3-menu__item").first();
  await expect(item).toBeVisible();
  const itemHeight = () => item.evaluate((element) => element.offsetHeight);
  expect(await itemHeight()).toBe(48);
  for (const [level] of STEPS) {
    await setDensity(page, level);
    expect(await itemHeight()).toBe(48);
  }

  // Segmented (el contenedor suma 8 al token).
  await page.goto("/preview/segmented-button.html", { waitUntil: "networkidle" });
  const group = page.locator(".m3-segmented-button").first();
  const groupHeight = () => group.evaluate((element) => element.offsetHeight);
  expect(await groupHeight()).toBe(48);
  for (const [level, offset] of STEPS) {
    await setDensity(page, level);
    expect(await groupHeight()).toBe(48 - offset);
  }
});

test("densidad: el target del segmento mide 48 en todos los pasos", async ({
  page,
}) => {
  await page.goto("/preview/segmented-button.html", { waitUntil: "networkidle" });
  const segment = page.locator(".m3-segmented-button__segment").first();
  for (const [level] of STEPS) {
    await setDensity(page, level);
    const hit = await segment.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const at = (y) => {
        const target = document.elementFromPoint(cx, y);
        return target === el || el.contains(target);
      };
      return { above: at(cy - 22), below: at(cy + 22), outside: at(cy + 30) };
    });
    expect(hit, `densidad ${level}`).toEqual({
      above: true,
      below: true,
      outside: false,
    });
  }
});

test("densidad: el layout escala margen y gap a medio paso", async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 800 });
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <section id="qa-density-grid" class="m3-grid"></section>
      <div id="qa-density-rail" class="m3-rail-region"></div>
      <div class="m3-panes" style="inline-size:600px">
        <div class="m3-pane m3-pane--flexible" style="block-size:20px"></div>
        <div id="qa-density-spacer" class="m3-pane-spacer"></div>
        <button id="qa-density-resizer" class="m3-pane-resizer" type="button" aria-label="Redimensionar"></button>
        <div class="m3-pane m3-pane--flexible" style="block-size:20px"></div>
      </div>`,
    );
  });
  const metrics = () =>
    page.evaluate(() => ({
      grid: parseFloat(
        getComputedStyle(document.querySelector("#qa-density-grid")).paddingInlineStart,
      ),
      railPadding: parseFloat(
        getComputedStyle(document.querySelector("#qa-density-rail")).paddingInlineStart,
      ),
      railGap: parseFloat(
        getComputedStyle(document.querySelector("#qa-density-rail")).gap,
      ),
      spacer: document
        .querySelector("#qa-density-spacer")
        .getBoundingClientRect().width,
      resizer: document
        .querySelector("#qa-density-resizer")
        .getBoundingClientRect().width,
    }));
  for (const [level, expected] of [
    ["0", 24],
    ["-1", 22],
    ["-2", 20],
    ["-3", 18],
  ]) {
    await setDensity(page, level);
    expect(await metrics(), `densidad ${level}`).toEqual({
      grid: expected,
      railPadding: expected,
      railGap: expected,
      spacer: expected,
      resizer: expected,
    });
  }
});

test("densidad: un subárbol escala el layout y puede volver a 0", async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 800 });
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div id="qa-density-sub" data-m3-density="-2">
        <section class="m3-grid" data-qa="grid"></section>
        <div class="m3-rail-region" data-qa="rail"></div>
        <div class="m3-panes" style="inline-size:600px">
          <div class="m3-pane m3-pane--flexible" style="block-size:20px"></div>
          <div class="m3-pane-spacer" data-qa="spacer"></div>
          <button class="m3-pane-resizer" type="button" aria-label="Redimensionar" data-qa="resizer"></button>
          <div class="m3-pane m3-pane--flexible" style="block-size:20px"></div>
        </div>
      </div>`,
    );
  });
  const metrics = (scope) =>
    page.evaluate((selector) => {
      const root = document.querySelector(selector);
      return {
        grid: parseFloat(
          getComputedStyle(root.querySelector('[data-qa="grid"]')).paddingInlineStart,
        ),
        railPadding: parseFloat(
          getComputedStyle(root.querySelector('[data-qa="rail"]')).paddingInlineStart,
        ),
        railGap: parseFloat(
          getComputedStyle(root.querySelector('[data-qa="rail"]')).gap,
        ),
        spacer: root
          .querySelector('[data-qa="spacer"]')
          .getBoundingClientRect().width,
        resizer: root
          .querySelector('[data-qa="resizer"]')
          .getBoundingClientRect().width,
      };
    }, scope);
  expect(await metrics("#qa-density-sub")).toEqual({
    grid: 20,
    railPadding: 20,
    railGap: 20,
    spacer: 20,
    resizer: 20,
  });
  await page.evaluate(() => {
    document.querySelector("#qa-density-sub").dataset.m3Density = "0";
  });
  expect(await metrics("#qa-density-sub")).toEqual({
    grid: 24,
    railPadding: 24,
    railGap: 24,
    spacer: 24,
    resizer: 24,
  });
});

test("densidad: con el texto al 200 % el paso sigue siendo 4 px", async ({
  page,
}) => {
  await page.goto("/preview/list.html", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "32px";
  });
  const threeRow = page
    .locator(".m3-list__item--three-line .m3-list__row")
    .first();
  const heights = [];
  for (const [level] of STEPS) {
    await setDensity(page, level);
    heights.push(
      await threeRow.evaluate((element) => element.offsetHeight),
    );
  }
  expect(heights).toEqual([144, 140, 136, 132]);

  await page.goto("/preview/menu.html", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "32px";
  });
  await page.locator(".m3-menu-anchor .m3-menu__trigger").first().click();
  const item = page.locator(".m3-menu:popover-open .m3-menu__item").first();
  await expect(item).toBeVisible();
  const menuHeights = [];
  for (const [level] of STEPS) {
    await setDensity(page, level);
    menuHeights.push(await item.evaluate((element) => element.offsetHeight));
  }
  expect(menuHeights).toEqual([64, 64, 64, 64]);
});

test("densidad: un subárbol puede volver a 0", async ({ page }) => {
  await page.goto("/preview/field.html", { waitUntil: "networkidle" });
  const control = page.locator(".m3-field__control").first();
  const box = () =>
    control.evaluate((element) => element.offsetHeight);

  await setDensity(page, "-3");
  expect(await box()).toBe(48);

  await setDensity(page, "0", ".m3-field");
  expect(await box()).toBe(56);
});

test("densidad: la densidad local de segmentada manda sobre la global", async ({
  page,
}) => {
  await page.goto("/preview/segmented-button.html", { waitUntil: "networkidle" });
  const group = page.locator(".m3-segmented-button").first();
  const height = () => group.evaluate((element) => element.offsetHeight);
  expect(await height()).toBe(48);

  await setDensity(page, "-2");
  expect(await height()).toBe(40);

  // La clase local --density-1 fija el token en 36 y gana a la global.
  await group.evaluate((element) =>
    element.classList.add("m3-segmented-button--density-1"),
  );
  expect(await height()).toBe(44);

  await group.evaluate((element) =>
    element.classList.remove("m3-segmented-button--density-1"),
  );
  await setDensity(page, "-3");
  expect(await height()).toBe(36);
});
