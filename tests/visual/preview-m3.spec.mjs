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

test("galería: el atajo se desactiva aunque localStorage no permita escribir", async ({
  page,
}) => {
  await page.goto("/gallery.html", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new Error("bloqueado");
    };
  });
  const toggle = page.locator("[data-gallery-shortcut-toggle]");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(toggle).toHaveAttribute("aria-label", "Atajo de teclado /");
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.press("/");
  await expect(page.locator("[data-gallery-search]")).not.toBeFocused();
});

test("galería: el atajo respeta editables, roles y diálogos", async ({
  page,
}) => {
  await page.goto("/gallery.html", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div id="qa-editable" contenteditable="plaintext-only" tabindex="0">x</div>
      <div id="qa-ce-mayus" contenteditable="TRUE" tabindex="0">x</div>
      <div id="qa-dialog" role="dialog" aria-label="Prueba" tabindex="-1">x</div>
      <div id="qa-alert" role="alertdialog" aria-label="Alerta" tabindex="-1">x</div>
      <div id="qa-modal" aria-modal="true" tabindex="-1">x</div>
      <div id="qa-textbox" role="textbox" tabindex="0">x</div>
      <div id="qa-combobox" role="combobox" tabindex="0">x</div>`,
    );
  });
  for (const id of [
    "qa-editable",
    "qa-ce-mayus",
    "qa-dialog",
    "qa-alert",
    "qa-modal",
    "qa-textbox",
    "qa-combobox",
  ]) {
    const prevented = await page.locator(`#${id}`).evaluate((element) => {
      element.focus();
      const event = new KeyboardEvent("keydown", {
        key: "/",
        bubbles: true,
        cancelable: true,
      });
      element.dispatchEvent(event);
      return event.defaultPrevented;
    });
    expect(prevented, id).toBe(false);
  }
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

test("canonical: supporting pane apila hasta medium y pasa al lado en expanded", async ({
  page,
}) => {
  await page.goto("/preview/canonical.html", { waitUntil: "networkidle" });
  const metrics = () =>
    page.evaluate(() => {
      const panes = document.querySelector(".demo-panes--supporting");
      const primary = panes
        .querySelector(".demo-primary")
        .getBoundingClientRect();
      const support = panes
        .querySelector(".demo-supporting")
        .getBoundingClientRect();
      return {
        dir: getComputedStyle(panes).flexDirection,
        below: support.top >= primary.bottom - 1,
        side: support.left >= primary.right - 1,
        supportWidth: Math.round(support.width),
      };
    });

  for (const width of [320, 599, 600, 839]) {
    await page.setViewportSize({ width, height: 900 });
    const state = await metrics();
    expect(state.dir, `ancho ${width}`).toBe("column");
    expect(state.below, `ancho ${width}`).toBe(true);
  }

  await page.setViewportSize({ width: 840, height: 900 });
  const expanded = await metrics();
  expect(expanded.dir).toBe("row");
  expect(expanded.side).toBe(true);
  expect(expanded.supportWidth).toBe(360);

  await page.setViewportSize({ width: 1200, height: 900 });
  expect((await metrics()).supportWidth).toBe(360);
});

test("canonical: navegación adaptativa cambia barra→rail y FAB→extended desde 840", async ({
  page,
}) => {
  await page.goto("/preview/canonical.html", { waitUntil: "networkidle" });
  const section = page.locator("#adaptativa");
  for (const width of [599, 839]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(section.locator(".m3-navigation-bar")).toBeVisible();
    await expect(section.locator(".m3-navigation-rail--expanded")).toBeHidden();
    await expect(section.locator(".m3-fab")).toBeVisible();
    await expect(section.locator(".m3-extended-fab")).toBeHidden();
  }
  for (const width of [840, 1200]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(section.locator(".m3-navigation-bar")).toBeHidden();
    await expect(section.locator(".m3-navigation-rail--expanded")).toBeVisible();
    await expect(section.locator(".m3-fab")).toBeHidden();
    await expect(section.locator(".m3-extended-fab")).toBeVisible();
  }
});

test("canonical: list-detail compacto muestra un pane y permite volver", async ({
  page,
}) => {
  await page.setViewportSize({ width: 599, height: 900 });
  await page.goto("/preview/canonical.html", { waitUntil: "networkidle" });
  const list = page.locator("#lista-canonica");
  const detail = page.locator(".demo-detail");

  await expect(list).toBeVisible();
  await expect(detail).toBeHidden();
  await page.locator('.demo-list a[href="#conversacion-2"]').click();
  await expect(detail).toBeVisible();
  await expect(list).toBeHidden();
  await expect(page.locator("[data-canonical-back]")).toBeFocused();
  await page.locator("[data-canonical-back]").click();
  await expect(list).toBeVisible();
  await expect(detail).toBeHidden();
  await expect(
    page.locator('.demo-list a[href="#conversacion-2"]'),
  ).toBeFocused();

  await page.setViewportSize({ width: 600, height: 900 });
  await expect(list).toBeVisible();
  await expect(detail).toBeVisible();
});
