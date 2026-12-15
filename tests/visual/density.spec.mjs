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

test("densidad: los cuatro componentes bajan 4 px por paso, con su altura real", async ({
  page,
}) => {
  // Field outlined.
  await page.goto("/preview/field.html", { waitUntil: "networkidle" });
  const control = page.locator(".m3-field__control").first();
  const controlHeight = () =>
    control.evaluate((element) => element.offsetHeight);
  expect(await controlHeight()).toBe(56);
  for (const [level, offset] of STEPS) {
    await setDensity(page, level);
    expect(await controlHeight()).toBe(56 - offset);
  }

  // Lista de una y de tres líneas.
  await page.goto("/preview/list.html", { waitUntil: "networkidle" });
  const oneLine = page.locator(".m3-list__row").first();
  // La preview ya trae una fila real de tres líneas: su contenido impone el
  // suelo que la densidad debe bajar, no solo el token.
  const threeRow = page.locator(".m3-list__item--three-line .m3-list__row").first();
  const oneHeight = () => oneLine.evaluate((element) => element.offsetHeight);
  const threeHeight = () => threeRow.evaluate((element) => element.offsetHeight);
  expect(await oneHeight()).toBe(56);
  expect(await threeHeight()).toBe(88);
  for (const [level, offset] of STEPS) {
    await setDensity(page, level);
    expect(await oneHeight()).toBe(56 - offset);
    expect(await threeHeight()).toBe(88 - offset);
  }

  // Menú (dentro del top layer, hereda el custom property).
  await page.goto("/preview/menu.html", { waitUntil: "networkidle" });
  await page.locator(".m3-menu-anchor .m3-menu__trigger").first().click();
  const item = page.locator(".m3-menu:popover-open .m3-menu__item").first();
  await expect(item).toBeVisible();
  const itemHeight = () => item.evaluate((element) => element.offsetHeight);
  expect(await itemHeight()).toBe(48);
  for (const [level, offset] of STEPS) {
    await setDensity(page, level);
    expect(await itemHeight()).toBe(48 - offset);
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
  expect(menuHeights).toEqual([64, 60, 56, 52]);
});

test("densidad: un subárbol puede volver a 0", async ({ page }) => {
  await page.goto("/preview/field.html", { waitUntil: "networkidle" });
  const control = page.locator(".m3-field__control").first();
  const box = () =>
    control.evaluate((element) => element.offsetHeight);

  await setDensity(page, "-3");
  expect(await box()).toBe(44);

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
