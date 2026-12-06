import { expect, test } from "@playwright/test";

test("el asa independiente coincide con la de la hoja", async ({ page }) => {
  await page.goto("/preview/drag-handle.html", { waitUntil: "networkidle" });
  const standalone = await page.locator(".m3-drag-handle").first().evaluate(
    (element) => {
      const style = getComputedStyle(element);
      const token = getComputedStyle(document.documentElement)
        .getPropertyValue("--md-sys-color-on-surface-variant")
        .trim();
      return {
        width: style.width,
        height: style.height,
        radius: style.borderTopLeftRadius,
        marginBlock: `${style.marginTop} ${style.marginBottom}`,
        background: style.backgroundColor,
        token,
      };
    },
  );
  expect(standalone).toMatchObject({
    width: "32px",
    height: "4px",
    radius: "2px",
    marginBlock: "22px 22px",
  });
  expect(standalone.token).not.toBe("");

  await page.goto("/preview/bottom-sheet.html", { waitUntil: "networkidle" });
  const sheet = await page
    .locator(".m3-bottom-sheet__handle-bar")
    .first()
    .evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        width: style.width,
        height: style.height,
        background: style.backgroundColor,
      };
    });
  expect(sheet).toEqual({
    width: "32px",
    height: "4px",
    background: standalone.background,
  });
  const area = await page.locator(".m3-bottom-sheet__handle").first().evaluate(
    (element) => {
      const style = getComputedStyle(element);
      return { width: style.width, height: style.height };
    },
  );
  expect(area).toEqual({ width: "48px", height: "36px" });
});
