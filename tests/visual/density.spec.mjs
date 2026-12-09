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

test("densidad: list, menú y field bajan 4 px por paso", async ({ page }) => {
  await page.goto("/preview/field.html", { waitUntil: "networkidle" });
  const control = page.locator(".m3-field__control").first();
  const box = () =>
    control.evaluate((element) => parseFloat(getComputedStyle(element).blockSize));
  const baseFont = await control.evaluate(
    (element) => getComputedStyle(element.querySelector(".m3-field__input")).fontSize,
  );
  expect(await box()).toBe(56);

  await setDensity(page, "-2");
  expect(await box()).toBe(48);
  expect(
    await control.evaluate(
      (element) => getComputedStyle(element.querySelector(".m3-field__input")).fontSize,
    ),
  ).toBe(baseFont);

  await page.goto("/preview/list.html", { waitUntil: "networkidle" });
  await setDensity(page, "-3");
  expect(
    await page
      .locator(".m3-list__row")
      .first()
      .evaluate((element) => parseFloat(getComputedStyle(element).minBlockSize)),
  ).toBe(44);

  await page.goto("/preview/menu.html", { waitUntil: "networkidle" });
  await setDensity(page, "-1");
  await page.locator(".m3-menu-anchor .m3-menu__trigger").first().click();
  const item = page.locator('.m3-menu:popover-open .m3-menu__item').first();
  await expect(item).toBeVisible();
  expect(
    await item.evaluate((element) => parseFloat(getComputedStyle(element).minBlockSize)),
  ).toBe(44);
});

test("densidad: un subárbol puede volver a 0", async ({ page }) => {
  await page.goto("/preview/field.html", { waitUntil: "networkidle" });
  const control = page.locator(".m3-field__control").first();
  const box = () =>
    control.evaluate((element) => parseFloat(getComputedStyle(element).blockSize));

  await setDensity(page, "-3");
  expect(await box()).toBe(44);

  await setDensity(page, "0", ".m3-field");
  expect(await box()).toBe(56);
});

test("densidad: la densidad local manda y ningún target baja de 24", async ({
  page,
}) => {
  await page.goto("/preview/segmented-button.html", { waitUntil: "networkidle" });
  const group = page.locator(".m3-segmented-button").first();
  const height = () => group.evaluate((element) => element.offsetHeight);
  expect(await height()).toBe(48);

  await setDensity(page, "-2");
  expect(await height()).toBe(40);

  // La clase local --density-1 fija 36 y no la pisa la global.
  await group.evaluate((element) =>
    element.classList.add("m3-segmented-button--density-1"),
  );
  expect(await height()).toBe(44);

  // Al mínimo global (-3) los targets siguen por encima de 24.
  await group.evaluate((element) =>
    element.classList.remove("m3-segmented-button--density-1"),
  );
  await setDensity(page, "-3");
  expect(await height()).toBe(36);
  expect(await height()).toBeGreaterThanOrEqual(24);
});
