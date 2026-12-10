import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 800, height: 400 } });

test("menú: el submenú recoloca su ajuste al hacer scroll", async ({ page }) => {
  await page.goto("/preview/menu.html", { waitUntil: "networkidle" });

  await page.evaluate(async () => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div style="height:900px"></div>
      <div class="m3-menu-anchor" id="scroll-anchor">
        <button id="scroll-root" data-m3-menu-trigger aria-haspopup="menu"
                aria-expanded="false" aria-controls="scroll-menu">Abrir</button>
        <div class="m3-menu" id="scroll-menu" role="menu" popover="manual">
          <button id="scroll-item" class="m3-menu__item" role="menuitem"
                  data-m3-menu-trigger aria-haspopup="menu"
                  aria-expanded="false" aria-controls="scroll-sub">
            <span class="m3-menu__label">Más</span>
          </button>
          <div class="m3-menu m3-menu--submenu" id="scroll-sub" role="menu"
               popover="manual">
            ${Array.from(
              { length: 20 },
              (_, index) =>
                `<button class="m3-menu__item" role="menuitem"><span class="m3-menu__label">Ítem ${index}</span></button>`,
            ).join("")}
          </div>
        </div>
      </div>`,
    );
    document
      .getElementById("scroll-anchor")
      .scrollIntoView({ block: "end", behavior: "instant" });
    const { initMenu } = await import("/src/behaviors/menu.js");
    window.__rootMenu = initMenu(document.getElementById("scroll-root"));
    window.__itemMenu = initMenu(document.getElementById("scroll-item"));
  });

  // Deja asentar el scroll del montaje antes de abrir.
  await page.waitForTimeout(250);
  await page.evaluate(() => {
    window.__rootMenu.open({ focus: false });
    window.__itemMenu.open({ focus: false });
  });
  await expect(page.locator("#scroll-sub")).toBeVisible();
  await page.waitForTimeout(400);

  // Al mover la página, el menú se cierra: no queda un desplegable con un
  // ajuste obsoleto. El scroll interno del menú no lo cierra.
  await page.evaluate(() => window.scrollBy(0, -40));
  await expect(page.locator("#scroll-sub")).toBeHidden();
  await expect(page.locator("#scroll-root")).toHaveAttribute(
    "aria-expanded",
    "false",
  );

  // Scroll dentro del propio submenú: sigue abierto.
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    window.__rootMenu.open({ focus: false });
    window.__itemMenu.open({ focus: false });
  });
  await expect(page.locator("#scroll-sub")).toBeVisible();
  await page.locator("#scroll-sub").evaluate((element) => {
    element.scrollTop = 40;
    element.dispatchEvent(new Event("scroll"));
  });
  await page.waitForTimeout(150);
  await expect(page.locator("#scroll-sub")).toBeVisible();
});
