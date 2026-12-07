import { expect, test } from "@playwright/test";

// F-01: el cuerpo con scroll debe ser alcanzable por teclado desde el
// componente, no desde preview/preview-a11y.js (que no se publica).
test.beforeEach(async ({ page }) => {
  await page.route("**/preview-a11y.js", (route) => route.abort());
});

test("el cuerpo del diálogo con scroll es alcanzable y se desplaza", async ({
  page,
}) => {
  await page.goto("/preview/dialog.html", { waitUntil: "networkidle" });
  const dialog = page.locator("#largo");
  await expect(dialog).toBeVisible();
  const body = page.locator("#largo-texto");
  await expect(body).toHaveAttribute("data-m3-dialog-scroll", "");
  await expect(body).toHaveAttribute("tabindex", "0");
  await expect(body).toHaveAttribute("role", "region");
  await expect(body).toHaveAttribute("aria-labelledby", "largo-titulo");

  await dialog.getByRole("button", { name: "Cerrar" }).focus();
  await page.keyboard.press("Shift+Tab");
  await expect
    .poll(() => page.evaluate(() => document.activeElement?.id))
    .toBe("largo-texto");

  const before = await body.evaluate((element) => element.scrollTop);
  await page.keyboard.press("PageDown");
  await expect
    .poll(() => body.evaluate((element) => element.scrollTop))
    .toBeGreaterThan(before);
});

test("añade y retira la región al cambiar el contenido", async ({ page }) => {
  await page.goto("/preview/dialog.html", { waitUntil: "networkidle" });
  const body = page.locator("#largo-texto");
  await expect(body).toHaveAttribute("data-m3-dialog-scroll", "");

  await page.evaluate(() => {
    const element = document.querySelector("#largo-texto");
    element.dataset.completo = element.innerHTML;
    element.innerHTML = "<p>Contenido corto.</p>";
  });
  await expect(body).not.toHaveAttribute("data-m3-dialog-scroll");
  await expect(body).not.toHaveAttribute("tabindex");
  await expect(body).not.toHaveAttribute("role");
  await expect(body).not.toHaveAttribute("aria-labelledby");

  await page.evaluate(() => {
    const element = document.querySelector("#largo-texto");
    element.innerHTML = element.dataset.completo;
  });
  await expect(body).toHaveAttribute("data-m3-dialog-scroll", "");
  await expect(body).toHaveAttribute("tabindex", "0");
  await expect(body).toHaveAttribute("role", "region");
});

test("destroy restaura y refresh no muta después", async ({ page }) => {
  await page.goto("/preview/dialog.html", { waitUntil: "networkidle" });
  const body = page.locator("#largo-texto");
  await expect(body).toHaveAttribute("data-m3-dialog-scroll", "");

  await page.evaluate(async () => {
    const { initDialog } = await import("/src/behaviors/dialog.js");
    const dialog = document.querySelector("#largo");
    window.__dialog = initDialog(dialog);
    window.__dialog.destroy();
  });
  await expect(body).not.toHaveAttribute("data-m3-dialog-scroll");
  await expect(body).not.toHaveAttribute("tabindex");

  await page.evaluate(() => window.__dialog.refresh());
  await expect(body).not.toHaveAttribute("data-m3-dialog-scroll");
  await expect(body).not.toHaveAttribute("tabindex");
});

test("respeta el rol y el nombre propios del consumidor", async ({ page }) => {
  await page.goto("/preview/dialog.html", { waitUntil: "networkidle" });
  const body = page.locator("#largo-texto");

  await page.evaluate(async () => {
    const { initDialog } = await import("/src/behaviors/dialog.js");
    const dialog = document.querySelector("#largo");
    initDialog(dialog).destroy();
    const element = dialog.querySelector(".m3-dialog__body");
    element.setAttribute("role", "list");
    element.setAttribute("aria-label", "Propio");
    initDialog(dialog);
  });
  await expect(body).toHaveAttribute("role", "list");
  await expect(body).toHaveAttribute("aria-label", "Propio");
  await expect(body).not.toHaveAttribute("aria-labelledby");
  await expect(body).toHaveAttribute("tabindex", "0");

  // Un aria-label vacío no cuenta como nombre: se copia el del diálogo.
  await page.evaluate(async () => {
    const { initDialog } = await import("/src/behaviors/dialog.js");
    const dialog = document.querySelector("#largo");
    initDialog(dialog).destroy();
    const element = dialog.querySelector(".m3-dialog__body");
    element.removeAttribute("role");
    element.setAttribute("aria-label", "");
    initDialog(dialog);
  });
  await expect(body).toHaveAttribute("role", "region");
  await expect(body).toHaveAttribute("aria-labelledby", "largo-titulo");
});
