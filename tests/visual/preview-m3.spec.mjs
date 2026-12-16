import { expect, test } from "@playwright/test";

test("galería: los tokens de layout fijan margen, gap y pane", async ({
  page,
}) => {
  await page.goto("/gallery.html", { waitUntil: "networkidle" });
  const metrics = () =>
    page.evaluate(() => {
      const gallery = document.querySelector("[data-gallery]");
      const styles = getComputedStyle(gallery);
      return {
        padding: styles.paddingInlineStart,
        gap: styles.rowGap,
        columns: styles.gridTemplateColumns.split(" ").length,
        pane: Math.round(
          document.querySelector(".list-pane").getBoundingClientRect().width,
        ),
      };
    });

  await page.setViewportSize({ width: 599, height: 900 });
  expect(await metrics()).toMatchObject({ padding: "16px", gap: "24px", columns: 1 });

  await page.setViewportSize({ width: 600, height: 900 });
  expect((await metrics()).padding).toBe("24px");

  await page.setViewportSize({ width: 900, height: 900 });
  expect(await metrics()).toMatchObject({ columns: 2, pane: 360 });

  await page.setViewportSize({ width: 1200, height: 900 });
  expect((await metrics()).pane).toBe(412);
});

test("galería: el atajo / se desactiva y recuerda el estado", async ({
  page,
}) => {
  await page.goto("/gallery.html", { waitUntil: "networkidle" });
  const search = page.locator("[data-gallery-search]");
  const toggle = page.locator("[data-gallery-shortcut-toggle]");

  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.press("/");
  await expect(search).toBeFocused();

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  expect(await search.getAttribute("aria-keyshortcuts")).toBeNull();

  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.press("/");
  await expect(search).not.toBeFocused();

  await page.reload({ waitUntil: "networkidle" });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  expect(await search.getAttribute("aria-keyshortcuts")).toBe("/");
});

test("galería: el atajo / no intercepta la escritura en campos", async ({
  page,
}) => {
  await page.goto("/gallery.html", { waitUntil: "networkidle" });
  const search = page.locator("[data-gallery-search]");
  await search.click();
  await page.keyboard.type("a/b");
  await expect(search).toHaveValue("a/b");
  await expect(search).toBeFocused();
});

test("canonical: el asa de list-detail redimensiona con teclado", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 900 });
  await page.goto("/preview/canonical.html", { waitUntil: "networkidle" });
  const handle = page.locator("[data-m3-pane-resizer]");
  await expect(handle).toBeVisible();
  await handle.focus();
  const before = Number(await handle.getAttribute("aria-valuenow"));
  await page.keyboard.press("ArrowRight");
  await expect
    .poll(async () => Number(await handle.getAttribute("aria-valuenow")))
    .toBe(before + 16);
  const width = await page
    .locator("#lista-canonica")
    .evaluate((element) => Math.round(element.getBoundingClientRect().width));
  expect(Math.abs(width - (before + 16))).toBeLessThanOrEqual(1);
});
