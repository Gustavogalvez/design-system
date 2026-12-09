import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 600, height: 900 } });

test("menú: submenú con flechas, Escape y cierre en cascada", async ({ page }) => {
  await page.goto("/preview/menu.html", { waitUntil: "networkidle" });
  const trigger = page.locator('[aria-controls="menu-sub-demo"]');
  const parent = page.locator("#menu-sub-demo");
  const subTrigger = page.locator('[aria-controls="menu-sub-nivel2"]');
  const child = page.locator("#menu-sub-nivel2");

  await trigger.click();
  await expect(parent).toBeVisible();
  await expect(subTrigger).toHaveAttribute("aria-expanded", "false");

  // Flecha derecha abre el submenú y enfoca su primer ítem.
  await subTrigger.focus();
  await page.keyboard.press("ArrowRight");
  await expect(child).toBeVisible();
  await expect(subTrigger).toHaveAttribute("aria-expanded", "true");
  await expect(child.locator('[role="menuitem"]').first()).toBeFocused();
  await expect(parent).toBeVisible();
  const itemBox = await subTrigger.boundingBox();
  const childBox = await child.boundingBox();
  // A la derecha del ítem (inline-end), no debajo del menú.
  expect(childBox.x).toBeGreaterThanOrEqual(itemBox.x + itemBox.width - 1);
  expect(childBox.y).toBeLessThan(itemBox.y + itemBox.height + 40);

  // Flecha izquierda cierra solo el submenú y devuelve el foco.
  await page.keyboard.press("ArrowLeft");
  await expect(child).toBeHidden();
  await expect(subTrigger).toHaveAttribute("aria-expanded", "false");
  await expect(subTrigger).toBeFocused();
  await expect(parent).toBeVisible();

  // Escape cierra primero el submenú y después el padre.
  await page.keyboard.press("ArrowRight");
  await expect(child).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(child).toBeHidden();
  await expect(parent).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(parent).toBeHidden();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");

  // Clic en el ítem abre el submenú (no lo selecciona).
  await trigger.click();
  await subTrigger.click();
  await expect(child).toBeVisible();
  await expect(parent).toBeVisible();
  // Elegir un ítem del submenú cierra toda la cadena.
  await child.locator('[role="menuitem"]').first().click();
  await expect(child).toBeHidden();
  await expect(parent).toBeHidden();
  await expect(trigger).toBeFocused();

  // Clic fuera con ambos abiertos cierra la cascada.
  await trigger.click();
  await subTrigger.focus();
  await page.keyboard.press("ArrowRight");
  await expect(child).toBeVisible();
  await page.locator("h1").click();
  await expect(child).toBeHidden();
  await expect(parent).toBeHidden();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
});
