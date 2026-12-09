import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 600, height: 900 } });

const setup = async (page) => {
  await page.goto("/preview/snackbar.html", { waitUntil: "networkidle" });
  const ready = await page.evaluate(async () => {
    const { initSnackbar } = await import("/src/behaviors/snackbar.js");
    window.__snackbar = initSnackbar(document.querySelector("#snackbar-live"));
    return Boolean(window.__snackbar);
  });
  expect(ready).toBe(true);
};

const snackbar = (page) => page.locator("#snackbar-live .m3-snackbar");

test("snackbar: muestra, encola, pausa y cierra por timeout", async ({ page }) => {
  await setup(page);
  const bar = snackbar(page);

  await page.evaluate(() =>
    window.__snackbar.show({ message: "Guardado", timeout: 250 }),
  );
  await expect(bar).toBeVisible();
  await expect(bar).toHaveAttribute("role", "status");
  await expect(bar).toHaveAttribute("aria-live", "polite");
  await expect(bar).toHaveAttribute("aria-atomic", "true");
  await expect(bar.locator(".m3-snackbar__action")).toHaveAttribute(
    "hidden",
    "",
  );
  await expect(bar.locator(".m3-snackbar__message")).toHaveText("Guardado");
  await expect(bar).toBeHidden({ timeout: 2000 });

  // Pausa con el puntero: no debe cerrarse mientras está encima.
  await page.evaluate(() =>
    window.__snackbar.show({ message: "Pausada", timeout: 250 }),
  );
  await expect(bar).toBeVisible();
  await bar.dispatchEvent("pointerenter");
  await page.waitForTimeout(500);
  await expect(bar).toBeVisible();
  await bar.dispatchEvent("pointerleave");
  await expect(bar).toBeHidden({ timeout: 2000 });

  // Cola: la segunda espera a que termine la primera.
  await page.evaluate(() => {
    window.__snackbar.show({ message: "Primera", timeout: 250 });
    window.__snackbar.show({ message: "Segunda", timeout: 250 });
  });
  await expect(bar.locator(".m3-snackbar__message")).toHaveText("Primera");
  await expect(bar.locator(".m3-snackbar__message")).toHaveText("Segunda", {
    timeout: 2000,
  });
  await expect(bar).toBeHidden({ timeout: 2000 });
});

test("snackbar: acción, cierre y destroy", async ({ page }) => {
  await setup(page);
  const bar = snackbar(page);

  await page.evaluate(() => {
    window.__action = 0;
    window.__snackbar.show({
      message: "Archivo movido",
      actionLabel: "Deshacer",
      onAction: () => {
        window.__action += 1;
      },
    });
  });
  await expect(bar).toBeVisible();
  await expect(bar.locator(".m3-snackbar__action")).toBeVisible();
  await expect(bar.locator(".m3-snackbar__action-label")).toHaveText("Deshacer");
  // Las accionables no se cierran solas.
  await page.waitForTimeout(900);
  await expect(bar).toBeVisible();
  // Doble activación durante la salida: el callback solo corre una vez.
  await page.evaluate(() => {
    const button = document.querySelector(
      "#snackbar-live .m3-snackbar__action",
    );
    button.dispatchEvent(new MouseEvent("click", { detail: 1, bubbles: true }));
    button.dispatchEvent(new MouseEvent("click", { detail: 1, bubbles: true }));
  });
  expect(await page.evaluate(() => window.__action)).toBe(1);
  await expect(bar).toBeHidden({ timeout: 2000 });

  // Sin acción, el botón queda oculto de verdad (no solo vacío).
  await page.evaluate(() =>
    window.__snackbar.show({ message: "Sin acción", timeout: 0 }),
  );
  await expect(bar).toBeVisible();
  await expect(bar.locator(".m3-snackbar__action")).toHaveAttribute(
    "hidden",
    "",
  );
  await bar.locator(".m3-snackbar__close").click();
  await expect(bar).toBeHidden({ timeout: 2000 });

  await page.evaluate(() =>
    window.__snackbar.show({
      message: "Cerrable",
      timeout: 0,
      closeLabel: "Descartar",
    }),
  );
  await expect(bar.locator(".m3-snackbar__close")).toHaveAttribute(
    "aria-label",
    "Descartar",
  );
  await bar.locator(".m3-snackbar__close").click();
  await expect(bar).toBeHidden({ timeout: 2000 });
  // La etiqueta del cierre no se queda pegada de la entrada anterior.
  await page.evaluate(() =>
    window.__snackbar.show({ message: "Otra", timeout: 0 }),
  );
  await expect(bar.locator(".m3-snackbar__close")).toHaveAttribute(
    "aria-label",
    "Cerrar",
  );
  await bar.locator(".m3-snackbar__close").click();
  await expect(bar).toBeHidden({ timeout: 2000 });

  await page.evaluate(() => {
    window.__snackbar.show({ message: "Pendiente", timeout: 1000 });
    window.__snackbar.destroy();
  });
  await expect(bar).toBeHidden();
  expect(await page.evaluate(() => window.__snackbar.timer)).toBeNull();
});

test("snackbar: default 5 s, persistente, clear, foco y reduced motion", async ({
  page,
}) => {
  await page.clock.install();
  await setup(page);
  const bar = snackbar(page);

  // Sin timeout explícito: 5 s (4–10 s de M3).
  await page.evaluate(() => window.__snackbar.show({ message: "Default" }));
  await page.clock.fastForward(4000);
  await expect(bar).toBeVisible();
  await page.clock.fastForward(2000);
  await page.clock.fastForward(400);
  await expect(bar).toBeHidden();

  // timeout 0: persistente.
  await page.evaluate(() =>
    window.__snackbar.show({ message: "Persistente", timeout: 0 }),
  );
  await page.clock.fastForward(10000);
  await expect(bar).toBeVisible();
  await page.evaluate(() => window.__snackbar.hide());
  await page.clock.fastForward(400);

  // clear() vacía la cola: la siguiente no aparece.
  await page.evaluate(() => {
    window.__snackbar.show({ message: "Primera", timeout: 100 });
    window.__snackbar.show({ message: "Segunda", timeout: 100 });
    window.__snackbar.clear();
  });
  expect(await page.evaluate(() => window.__snackbar.queue.length)).toBe(0);
  await page.clock.fastForward(600);
  await page.clock.fastForward(400);
  await expect(bar).toBeHidden();

  // Foco dentro: pausa; pointerleave no debe reanudar mientras el foco siga.
  await page.evaluate(() =>
    window.__snackbar.show({ message: "Con foco", timeout: 200 }),
  );
  await page.evaluate(() =>
    document.querySelector("#snackbar-live .m3-snackbar__close").focus(),
  );
  await expect(bar.locator(".m3-snackbar__close")).toBeFocused();
  await bar.dispatchEvent("pointerenter");
  await bar.dispatchEvent("pointerleave");
  await page.clock.fastForward(500);
  await page.clock.fastForward(400);
  await expect(bar).toHaveClass(/m3-snackbar--open/);
  await expect(bar).toBeVisible();
  await page.evaluate(() =>
    document.querySelector('[data-snackbar-demo="simple"]').focus(),
  );
  await page.clock.fastForward(500);
  await page.clock.fastForward(400);
  await expect(bar).toBeHidden();

  // Pausa vencida: si el tiempo ya pasó cuando llega el foco, cierra.
  await page.clock.fastForward(400);
  // show + long task + focusin en el mismo evaluate: el timeout no puede
  // vencer entre dos llamadas y el mutante se detecta por la razón correcta.
  const latePause = await page.evaluate(() => {
    window.__snackbar.show({ message: "Pausa tardía", timeout: 80 });
    const bar = document.querySelector("#snackbar-live .m3-snackbar");
    const until = performance.now() + 160;
    while (performance.now() < until) {
      /* bloquea el hilo para que el timeout venza sin ejecutarse */
    }
    bar.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    return { hidden: bar.hidden, exiting: window.__snackbar.isExiting };
  });
  expect(latePause.hidden || latePause.exiting).toBe(true);
  await page.clock.fastForward(400);

  // Reduced motion: la cola no espera los 320 ms del fallback.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() => {
    window.__snackbar.show({ message: "Uno", timeout: 100 });
    window.__snackbar.show({ message: "Dos", timeout: 100 });
  });
  await page.clock.fastForward(100);
  await expect(bar.locator(".m3-snackbar__message")).toHaveText("Dos", {
    timeout: 250,
  });
});
