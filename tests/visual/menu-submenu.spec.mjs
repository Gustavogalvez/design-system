import { expect, test } from "@playwright/test";

/* Sin animación de entrada: las cotas se miden en reposo y no compiten con
   el `transform` de apertura. */
test.use({ viewport: { width: 600, height: 900 }, reducedMotion: "reduce" });

async function openDemo(page) {
  await page.goto("/preview/menu.html", { waitUntil: "networkidle" });
  return {
    trigger: page.locator('[aria-controls="menu-sub-demo"]'),
    parent: page.locator("#menu-sub-demo"),
    share: page.locator('[aria-controls="menu-sub-nivel2"]'),
    shareMenu: page.locator("#menu-sub-nivel2"),
    exportItem: page.locator('[aria-controls="menu-sub-nivel2b"]'),
    exportMenu: page.locator("#menu-sub-nivel2b"),
  };
}

test("menú: submenú con flechas, Escape y cierre en cascada", async ({
  page,
  browserName,
}) => {
  // Ancho holgado: aquí se mide la relación con el ítem, no el ajuste al borde.
  await page.setViewportSize({ width: 900, height: 900 });
  const { trigger, parent, share, shareMenu } = await openDemo(page);

  await trigger.click();
  await expect(parent).toBeVisible();
  await expect(share).toHaveAttribute("aria-expanded", "false");

  // Flecha derecha abre el submenú y enfoca su primer ítem.
  await share.focus();
  await page.keyboard.press("ArrowRight");
  await expect(shareMenu).toBeVisible();
  await expect(share).toHaveAttribute("aria-expanded", "true");
  await expect(shareMenu.locator('[role="menuitem"]').first()).toBeFocused();
  await expect(parent).toBeVisible();

  // A la derecha del ítem y alineado con su borde superior, no debajo.
  const itemBox = await share.boundingBox();
  const childBox = await shareMenu.boundingBox();
  expect(childBox.x).toBeGreaterThanOrEqual(itemBox.x + itemBox.width - 1);
  /* Firefox resuelve `span-block-end` abriendo el submenú debajo del ítem, no
     alineado a su altura (límite de su anchor positioning, documentado). */
  if (browserName !== "firefox") {
    expect(childBox.y).toBeGreaterThanOrEqual(itemBox.y - 2);
    expect(childBox.y).toBeLessThan(itemBox.y + itemBox.height);
  }

  // Flecha izquierda cierra solo el submenú y devuelve el foco.
  await page.keyboard.press("ArrowLeft");
  await expect(shareMenu).toBeHidden();
  await expect(share).toHaveAttribute("aria-expanded", "false");
  await expect(share).toBeFocused();
  await expect(parent).toBeVisible();

  // Escape cierra primero el submenú y después el padre.
  await page.keyboard.press("ArrowRight");
  await expect(shareMenu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(shareMenu).toBeHidden();
  await expect(parent).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(parent).toBeHidden();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");

  // Clic en el ítem abre el submenú (no lo selecciona).
  await trigger.click();
  await share.click();
  await expect(shareMenu).toBeVisible();
  await expect(parent).toBeVisible();
  // Elegir un ítem del submenú cierra toda la cadena.
  await shareMenu.locator('[role="menuitem"]').first().click();
  await expect(shareMenu).toBeHidden();
  await expect(parent).toBeHidden();
  await expect(trigger).toBeFocused();

  // Clic fuera con ambos abiertos cierra la cascada.
  await trigger.click();
  await share.focus();
  await page.keyboard.press("ArrowRight");
  await expect(shareMenu).toBeVisible();
  await page.locator("h1").click();
  await expect(shareMenu).toBeHidden();
  await expect(parent).toBeHidden();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
});

test("menú: un submenú hermano cierra el anterior y el padre no duplica eventos", async ({
  page,
}) => {
  const { trigger, parent, share, shareMenu, exportItem, exportMenu } =
    await openDemo(page);

  await trigger.click();
  await share.click();
  await expect(shareMenu).toBeVisible();

  // Abrir el hermano cierra el primero: solo un submenú por padre.
  await exportItem.click();
  await expect(exportMenu).toBeVisible();
  await expect(shareMenu).toBeHidden();
  await expect(share).toHaveAttribute("aria-expanded", "false");
  await expect(exportItem).toHaveAttribute("aria-expanded", "true");

  // El padre ya no vuelve a activar el ítem del hijo: un solo evento.
  await page.evaluate(() => {
    window.__selects = [];
    document
      .getElementById("menu-sub-demo")
      .addEventListener("m3-menu-select", (event) => {
        window.__selects.push({
          target: event.target.id,
          value: event.detail.value,
        });
      });
  });
  await exportMenu.locator('[role="menuitem"]').first().click();
  expect(await page.evaluate(() => window.__selects)).toEqual([
    { target: "menu-sub-nivel2b", value: "PDF" },
  ]);
  await expect(parent).toBeHidden();

  // Cerrar el padre por fuera cierra también el submenú abierto.
  await trigger.click();
  await share.click();
  await expect(shareMenu).toBeVisible();
  await page.evaluate(() => document.getElementById("menu-sub-demo").hidePopover());
  await expect(shareMenu).toBeHidden();
  await expect(share).toHaveAttribute("aria-expanded", "false");
});

test("menú: tres niveles cierran la cadena completa al seleccionar", async ({
  page,
}) => {
  await page.goto("/preview/menu.html", { waitUntil: "networkidle" });

  const result = await page.evaluate(async () => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div class="m3-menu-anchor">
        <button id="p-root" data-m3-menu-trigger aria-haspopup="menu"
                aria-expanded="false" aria-controls="p-menu1">Raíz</button>
      </div>
      <div class="m3-menu" id="p-menu1" role="menu" popover="manual">
        <button id="p-item1" data-m3-menu-trigger aria-haspopup="menu"
                aria-expanded="false" aria-controls="p-menu2">Nivel 1</button>
      </div>
      <div class="m3-menu" id="p-menu2" role="menu" popover="manual">
        <button id="p-item2" data-m3-menu-trigger aria-haspopup="menu"
                aria-expanded="false" aria-controls="p-menu3">Nivel 2</button>
      </div>
      <div class="m3-menu" id="p-menu3" role="menu" popover="manual">
        <button id="p-leaf" role="menuitem">Hoja</button>
      </div>`,
    );

    const { initMenu } = await import("/src/behaviors/menu.js");
    const root = initMenu(document.getElementById("p-root"));
    initMenu(document.getElementById("p-item1"));
    initMenu(document.getElementById("p-item2"));

    root.open();
    document.getElementById("p-item1").click();
    document.getElementById("p-item2").click();
    const opened = ["p-menu1", "p-menu2", "p-menu3"].filter((id) =>
      document.getElementById(id).matches(":popover-open"),
    );
    document.getElementById("p-leaf").click();

    return {
      opened,
      stillOpen: ["p-menu1", "p-menu2", "p-menu3"].filter((id) =>
        document.getElementById(id).matches(":popover-open"),
      ),
      expanded: ["p-root", "p-item1", "p-item2"].map((id) =>
        document.getElementById(id).getAttribute("aria-expanded"),
      ),
      focused: document.activeElement.id,
    };
  });

  expect(result.opened).toEqual(["p-menu1", "p-menu2", "p-menu3"]);
  expect(result.stillOpen).toEqual([]);
  expect(result.expanded).toEqual(["false", "false", "false"]);
  expect(result.focused).toBe("p-root");
});

test("menú: type-ahead no salta al padre, deshabilitado no abre y RTL invierte flechas", async ({
  page,
}) => {
  const { trigger, parent, share, shareMenu } = await openDemo(page);

  // Type-ahead dentro del submenú: la letra sin coincidencia no mueve el foco
  // a un ítem del menú padre.
  await trigger.click();
  await share.click();
  await expect(shareMenu).toBeVisible();
  await shareMenu.locator('[role="menuitem"]').first().focus();
  await page.keyboard.press("e");
  await page.waitForTimeout(50);
  expect(
    await page.evaluate(() =>
      document
        .getElementById("menu-sub-nivel2")
        .contains(document.activeElement),
    ),
  ).toBe(true);
  await expect(shareMenu).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await expect(shareMenu).toBeHidden();

  // Un ítem deshabilitado no abre su submenú con el teclado.
  await share.evaluate((element) => element.setAttribute("aria-disabled", "true"));
  await share.focus();
  await page.keyboard.press("ArrowRight");
  await expect(shareMenu).toBeHidden();
  await share.evaluate((element) => element.removeAttribute("aria-disabled"));

  // RTL: la flecha que abre es la que apunta al final del eje (izquierda).
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  await share.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(shareMenu).toBeVisible();
  const itemBox = await share.boundingBox();
  const childBox = await shareMenu.boundingBox();
  expect(childBox.x).toBeLessThan(itemBox.x);
  await page.keyboard.press("ArrowRight");
  await expect(shareMenu).toBeHidden();
  await expect(parent).toBeVisible();
});

test("menú: un ítem anidado sin destino válido no secuestra el menú padre", async ({
  page,
}) => {
  await page.goto("/preview/menu.html", { waitUntil: "networkidle" });

  const result = await page.evaluate(async () => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div class="m3-menu-anchor">
        <button id="r-root" data-m3-menu-trigger aria-haspopup="menu"
                aria-expanded="false" aria-controls="r-menu">Abrir</button>
      </div>
      <div class="m3-menu" id="r-menu" role="menu" popover="manual">
        <button id="r-orphan" role="menuitem" data-m3-menu-trigger
                aria-haspopup="menu">Huérfano</button>
        <button id="r-wrong" role="menuitem" data-m3-menu-trigger
                aria-haspopup="menu" aria-controls="r-menu">Al padre</button>
      </div>`,
    );

    const { initMenu } = await import("/src/behaviors/menu.js");
    initMenu(document.getElementById("r-root"));
    const errors = [];
    for (const id of ["r-orphan", "r-wrong"]) {
      try {
        initMenu(document.getElementById(id));
        errors.push("no-throw");
      } catch (error) {
        errors.push(error.name);
      }
    }
    return {
      errors,
      parentClasses: document.getElementById("r-menu").className,
      orphanControls: document.getElementById("r-orphan").getAttribute(
        "aria-controls",
      ),
    };
  });

  expect(result.errors).toEqual(["TypeError", "TypeError"]);
  expect(result.parentClasses).toBe("m3-menu");
  expect(result.orphanControls).toBeNull();
});

test("menú: un submenú largo no se sale del viewport", async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 400 });
  await page.goto("/preview/menu.html", { waitUntil: "networkidle" });

  await page.evaluate(async () => {
    const items = Array.from(
      { length: 20 },
      (_, index) =>
        `<button class="m3-menu__item" role="menuitem"><span class="m3-menu__label">Ítem ${index}</span></button>`,
    ).join("");
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div class="m3-menu-anchor" style="position:fixed;inset-inline-start:16px;bottom:0">
        <button id="fit-root" data-m3-menu-trigger aria-haspopup="menu"
                aria-expanded="false" aria-controls="fit-menu">Abrir</button>
        <div class="m3-menu" id="fit-menu" role="menu" popover="manual">
          <button id="fit-item" class="m3-menu__item" role="menuitem"
                  data-m3-menu-trigger aria-haspopup="menu"
                  aria-expanded="false" aria-controls="fit-sub">
            <span class="m3-menu__label">Más</span>
          </button>
          <div class="m3-menu m3-menu--submenu" id="fit-sub" role="menu"
               popover="manual">${items}</div>
        </div>
      </div>`,
    );
    const { initMenu } = await import("/src/behaviors/menu.js");
    initMenu(document.getElementById("fit-root"));
    initMenu(document.getElementById("fit-item"));
  });

  await page.locator("#fit-root").click();
  await page.locator("#fit-item").click();
  const submenu = page.locator("#fit-sub");
  await expect(submenu).toBeVisible();
  const box = await submenu.boundingBox();
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(392);
  // Sigue siendo desplazable por dentro: nada queda inalcanzable.
  expect(
    await submenu.evaluate((element) => element.scrollHeight > element.clientHeight),
  ).toBe(true);
});

test("menú: inicializar el hijo antes que el padre no rompe el submenú", async ({
  page,
}) => {
  await page.goto("/preview/menu.html", { waitUntil: "networkidle" });

  await page.evaluate(async () => {
    // Sin `role` en el markup: lo pone initMenu del padre más tarde.
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div class="m3-menu-anchor">
        <button id="ord-root" data-m3-menu-trigger aria-haspopup="menu"
                aria-expanded="false" aria-controls="ord-menu">Abrir</button>
      </div>
      <div class="m3-menu" id="ord-menu">
        <button id="ord-item" role="menuitem" data-m3-menu-trigger
                aria-haspopup="menu" aria-expanded="false"
                aria-controls="ord-sub">Hijo</button>
        <div class="m3-menu" id="ord-sub">
          <button id="ord-leaf" role="menuitem">Hoja</button>
        </div>
      </div>`,
    );
    const { initMenu } = await import("/src/behaviors/menu.js");
    initMenu(document.getElementById("ord-item"));
    initMenu(document.getElementById("ord-root"));
  });

  await page.locator("#ord-root").click();
  await page.locator("#ord-item").click();
  const submenu = page.locator("#ord-sub");
  await expect(submenu).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await expect(submenu).toBeHidden();
  await expect(page.locator("#ord-item")).toBeFocused();

  // destroy() retira la clase que añadió el módulo.
  expect(
    await page.evaluate(async () => {
      const { initMenu } = await import("/src/behaviors/menu.js");
      const controller = initMenu(document.getElementById("ord-item"));
      controller.destroy();
      return document.getElementById("ord-sub").classList.contains(
        "m3-menu--submenu",
      );
    }),
  ).toBe(false);
});
