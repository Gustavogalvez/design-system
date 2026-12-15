import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 900, height: 900 } });

const TOGGLE = '.m3-split-button--filled [aria-controls="menu-variante-filled"]';
const MENU = "#menu-variante-filled";

async function read(page) {
  return page.evaluate(
    ({ toggleSelector, menuSelector }) => {
      const toggle = document.querySelector(toggleSelector);
      const menu = document.querySelector(menuSelector);
      const toggleBox = toggle.getBoundingClientRect();
      const menuBox = menu.getBoundingClientRect();
      const toggleStyle = getComputedStyle(toggle);
      return {
        expanded: toggle.getAttribute("aria-expanded"),
        toggle: {
          left: toggleBox.left,
          right: toggleBox.right,
          top: toggleBox.top,
          bottom: toggleBox.bottom,
          inner: parseFloat(toggleStyle.borderStartStartRadius),
          outer: parseFloat(toggleStyle.borderStartEndRadius),
        },
        menu: {
          left: menuBox.left,
          right: menuBox.right,
          top: menuBox.top,
          bottom: menuBox.bottom,
        },
        icon: getComputedStyle(toggle.querySelector(".m3-icon")).transform,
        iconTransition: getComputedStyle(toggle.querySelector(".m3-icon"))
          .transitionProperty,
        toggleTransition: toggleStyle.transitionProperty,
      };
    },
    { toggleSelector: TOGGLE, menuSelector: MENU },
  );
}

async function open(page) {
  await page.goto("/preview/split-button.html", { waitUntil: "networkidle" });
  await page.locator(TOGGLE).click();
  await expect(page.locator(MENU)).toBeVisible();
  await page.waitForTimeout(450);
}

test("split button: abre alineado al borde final, gira la flecha y morphea la esquina", async ({
  page,
}) => {
  await open(page);
  const state = await read(page);

  expect(state.expanded).toBe("true");
  expect(state.icon).toBe("matrix(-1, 0, 0, -1, 0, 0)");
  // La esquina interior de la flecha sube al radio exterior (cápsula real).
  expect(state.toggle.outer).toBeGreaterThanOrEqual(19.5);
  expect(Math.abs(state.toggle.inner - state.toggle.outer)).toBeLessThanOrEqual(
    0.5,
  );

  // El panel comparte el borde final con la flecha y abre dentro del botón.
  expect(Math.abs(state.menu.right - state.toggle.right)).toBeLessThanOrEqual(1);

  // Y se coloca debajo o encima con el hueco de 4, nunca encima del botón.
  const below = Math.abs(state.menu.top - (state.toggle.bottom + 4)) <= 2;
  const above = Math.abs(state.menu.bottom - (state.toggle.top - 4)) <= 2;
  expect(below || above).toBe(true);
});

test("split button: Escape y selección cierran, devuelven el foco y giran de vuelta", async ({
  page,
}) => {
  await open(page);
  await page.keyboard.press("Escape");
  await expect(page.locator(MENU)).toBeHidden();
  await expect(page.locator(TOGGLE)).toBeFocused();
  await expect.poll(async () => (await read(page)).icon).toBe("none");
  const closed = await read(page);
  expect(closed.expanded).toBe("false");

  await page.locator(TOGGLE).click();
  await expect(page.locator(MENU)).toBeVisible();
  await page.locator(`${MENU} [role="menuitem"]`).first().click();
  await expect(page.locator(MENU)).toBeHidden();
  await expect(page.locator(TOGGLE)).toBeFocused();
  const closedState = await read(page);
  expect(closedState.expanded).toBe("false");
});

test("split button: en RTL el menú también comparte el borde final", async ({
  page,
}) => {
  await page.goto("/preview/split-button.html", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  await page.locator(TOGGLE).click();
  await expect(page.locator(MENU)).toBeVisible();
  await page.waitForTimeout(450);
  const state = await read(page);
  // En RTL el borde final es el izquierdo.
  expect(Math.abs(state.menu.left - state.toggle.left)).toBeLessThanOrEqual(1);
});

test("split button: una isla RTL dentro de un documento LTR conserva su borde final", async ({
  page,
}) => {
  await page.goto("/preview/split-button.html", { waitUntil: "networkidle" });
  await page.locator('[aria-controls="menu-rtl-filled"]').click();
  await expect(page.locator("#menu-rtl-filled")).toBeVisible();
  await page.waitForTimeout(450);
  const state = await page.evaluate(() => {
    const toggle = document
      .querySelector('[aria-controls="menu-rtl-filled"]')
      .getBoundingClientRect();
    const menu = document
      .getElementById("menu-rtl-filled")
      .getBoundingClientRect();
    return { toggleLeft: toggle.left, menuLeft: menu.left };
  });
  // El borde final de un componente RTL es su izquierdo.
  expect(Math.abs(state.menuLeft - state.toggleLeft)).toBeLessThanOrEqual(1);
});

test("split button: un componente LTR dentro de un documento RTL conserva su borde final", async ({
  page,
}) => {
  await page.goto("/preview/split-button.html", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
    document.querySelector(".m3-split-button--filled").dir = "ltr";
  });
  await page.locator(TOGGLE).click();
  await expect(page.locator(MENU)).toBeVisible();
  await page.waitForTimeout(450);
  const state = await page.evaluate(
    ({ toggleSelector, menuSelector }) => {
      const toggle = document
        .querySelector(toggleSelector)
        .getBoundingClientRect();
      const menu = document
        .querySelector(menuSelector)
        .getBoundingClientRect();
      return { toggleRight: toggle.right, menuRight: menu.right };
    },
    { toggleSelector: TOGGLE, menuSelector: MENU },
  );
  expect(Math.abs(state.menuRight - state.toggleRight)).toBeLessThanOrEqual(1);
});

test("split button: con movimiento reducido no anima el giro ni la forma", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/preview/split-button.html", { waitUntil: "networkidle" });
  const state = await read(page);
  expect(state.iconTransition).toBe("none");
  expect(state.toggleTransition).toBe("none");

  await page.locator(TOGGLE).click();
  await expect(page.locator(MENU)).toBeVisible();
  await page.waitForTimeout(100);
  const open = await read(page);
  expect(open.expanded).toBe("true");
  // Sin transición, el giro ya está en su estado final.
  expect(open.icon).toBe("matrix(-1, 0, 0, -1, 0, 0)");
});
