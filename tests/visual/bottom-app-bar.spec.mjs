import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 900, height: 900 } });

const BAR = "#bab-default";

async function geometry(page, selector = BAR) {
  return page.evaluate((barSelector) => {
    const bar = document.querySelector(barSelector);
    const fab = bar.querySelector(".m3-fab");
    const actions = [...bar.querySelectorAll(".m3-bottom-app-bar__actions")];
    const barBox = bar.getBoundingClientRect();
    const fabBox = fab?.getBoundingClientRect();
    return {
      bar: {
        left: barBox.left,
        right: barBox.right,
        top: barBox.top,
        bottom: barBox.bottom,
        width: barBox.width,
        height: barBox.height,
        scrollWidth: bar.scrollWidth,
      },
      fab: fabBox
        ? {
            left: fabBox.left,
            right: fabBox.right,
            top: fabBox.top,
            bottom: fabBox.bottom,
            width: fabBox.width,
            height: fabBox.height,
          }
        : null,
      actions: actions.map((group) => {
        const box = group.getBoundingClientRect();
        return { left: box.left, right: box.right };
      }),
    };
  }, selector);
}

test("bottom app bar: 80 de alto, acciones al inicio y FAB al final", async ({
  page,
}) => {
  await page.goto("/preview/bottom-app-bar.html", { waitUntil: "networkidle" });
  const state = await geometry(page);

  expect(state.bar.height).toBe(80);
  expect(state.fab.width).toBe(56);
  expect(state.fab.height).toBe(56);
  // FAB al final con 16 de margen y centrado verticalmente.
  expect(Math.abs(state.fab.right - (state.bar.right - 16))).toBeLessThanOrEqual(1);
  expect(
    Math.abs((state.fab.top + state.fab.bottom) / 2 - (state.bar.top + state.bar.bottom) / 2),
  ).toBeLessThanOrEqual(1);
  // Acciones a 16 del borde inicial y sin pisar el FAB.
  expect(Math.abs(state.actions[0].left - (state.bar.left + 16))).toBeLessThanOrEqual(
    1,
  );
  expect(state.actions[0].right).toBeLessThanOrEqual(state.fab.left - 7);
});

test("bottom app bar: la variante centrada coloca el FAB en el centro", async ({
  page,
}) => {
  await page.goto("/preview/bottom-app-bar.html", { waitUntil: "networkidle" });
  const state = await geometry(page, "#bab-center");

  expect(state.bar.height).toBe(80);
  expect(
    Math.abs((state.fab.left + state.fab.right) / 2 - (state.bar.left + state.bar.right) / 2),
  ).toBeLessThanOrEqual(1);
  // Grupo inicial a la izquierda y grupo final a la derecha.
  expect(state.actions[0].left).toBeLessThanOrEqual(state.bar.left + 17);
  expect(state.actions[1].right).toBeGreaterThanOrEqual(state.bar.right - 17);
});

test("bottom app bar: en RTL el FAB pasa al borde inicial izquierdo", async ({
  page,
}) => {
  await page.goto("/preview/bottom-app-bar.html", { waitUntil: "networkidle" });
  const state = await geometry(page, "#bab-rtl");

  expect(Math.abs(state.fab.left - (state.bar.left + 16))).toBeLessThanOrEqual(1);
  expect(state.bar.scrollWidth).toBeLessThanOrEqual(state.bar.width + 1);
});

test("bottom app bar: sin FAB conserva el alto y las acciones al inicio", async ({
  page,
}) => {
  await page.goto("/preview/bottom-app-bar.html", { waitUntil: "networkidle" });
  const state = await geometry(page, "#bab-no-fab");

  expect(state.bar.height).toBe(80);
  expect(state.fab).toBeNull();
  expect(
    Math.abs(state.actions[0].left - (state.bar.left + 16)),
  ).toBeLessThanOrEqual(1);
  expect(state.bar.scrollWidth).toBeLessThanOrEqual(state.bar.width + 1);
});

test("bottom app bar: el safe area suma alto y colchón inferior", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Requiere el override de CDP");
  const client = await page.context().newCDPSession(page);
  await client.send("Emulation.setSafeAreaInsetsOverride", {
    insets: { top: 0, left: 0, right: 0, bottom: 34 },
  });
  await page.goto("/preview/bottom-app-bar.html", { waitUntil: "networkidle" });
  const state = await geometry(page);
  expect(state.bar.height).toBe(114);
  // El FAB sigue por encima de la zona del sistema.
  expect(state.bar.bottom - state.fab.bottom).toBeGreaterThanOrEqual(34);
  expect(state.fab.width).toBe(56);
});

test("bottom app bar: el target de las acciones no se recorta", async ({
  page,
}) => {
  await page.goto("/preview/bottom-app-bar.html", { waitUntil: "networkidle" });
  const hit = await page.evaluate(() => {
    const button = document.querySelector(
      "#bab-default .m3-icon-button",
    );
    const box = button.getBoundingClientRect();
    const above = document.elementFromPoint(
      box.left + box.width / 2,
      box.top - 2,
    );
    const below = document.elementFromPoint(
      box.left + box.width / 2,
      box.bottom + 2,
    );
    return {
      above: button.contains(above) || above === button,
      below: button.contains(below) || below === button,
    };
  });
  expect(hit).toEqual({ above: true, below: true });
});

test("bottom app bar: a 320 px las acciones y el FAB caben sin scroll", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/preview/bottom-app-bar.html", { waitUntil: "networkidle" });
  const state = await geometry(page);

  expect(state.bar.width).toBeLessThanOrEqual(320);
  expect(state.bar.scrollWidth).toBeLessThanOrEqual(state.bar.width + 1);
  expect(state.fab.right).toBeLessThanOrEqual(state.bar.right);
  expect(state.fab.left).toBeGreaterThan(0);
  expect(state.actions[0].right).toBeLessThanOrEqual(state.fab.left);

  // La variante centrada del preview (2 + 1) no solapa el FAB.
  const centered = await geometry(page, "#bab-center");
  expect(centered.actions[0].right).toBeLessThanOrEqual(centered.fab.left);
  expect(centered.actions[1].left).toBeGreaterThanOrEqual(centered.fab.right);
});
