import { expect, test } from "@playwright/test";

// Regresión del script de previews: no debe dejar tab stops en regiones que ya
// no desbordan, debe ignorar las que están en aria-hidden y debe marcar las
// que solo contienen controles deshabilitados.

test("no deja tab stops obsoletos al ensanchar", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/preview/switch.html", { waitUntil: "networkidle" });
  await expect
    .poll(() =>
      page.evaluate(
        () => document.querySelectorAll("[data-preview-scroll]").length,
      ),
    )
    .toBeGreaterThan(0);
  await page.setViewportSize({ width: 1600, height: 900 });
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          [...document.querySelectorAll("[data-preview-scroll]")].filter(
            (element) =>
              element.scrollHeight <= element.clientHeight + 1 &&
              element.scrollWidth <= element.clientWidth + 1,
          ).length,
      ),
    )
    .toBe(0);
});

test("respeta aria-hidden y marca regiones con solo deshabilitados", async ({
  page,
}) => {
  await page.goto("/preview/divider.html", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    const hidden = document.createElement("div");
    hidden.setAttribute("aria-hidden", "true");
    hidden.style.cssText = "overflow:auto;max-height:20px";
    hidden.innerHTML = "<div style='block-size:80px'>x</div>";
    hidden.id = "region-oculta";

    const disabled = document.createElement("div");
    disabled.id = "region-deshabilitada";
    disabled.style.cssText = "overflow:auto;max-height:20px";
    disabled.innerHTML =
      "<button type='button' disabled>No</button><div style='block-size:80px'></div>";

    document.body.append(hidden, disabled);
  });
  await page.setViewportSize({ width: 601, height: 900 });
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document.querySelector("#region-deshabilitada")?.tabIndex,
      ),
    )
    .toBe(0);
  expect(
    await page.evaluate(
      () =>
        document.querySelector("#region-oculta")?.getAttribute("tabindex"),
    ),
  ).toBeNull();
});
