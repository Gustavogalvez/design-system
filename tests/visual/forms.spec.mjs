import { expect, test } from "@playwright/test";

// Los formularios de las previews son demos: Enter no debe recargar ni
// navegar. El submit oculto satisface wcag/h32 y onsubmit lo neutraliza.
test("los formularios de demo no recargan con Enter", async ({ page }) => {
  for (const url of ["/preview/search.html", "/preview/visual.html"]) {
    await page.goto(url, { waitUntil: "networkidle" });
    await page.evaluate(() => {
      window.__marcador = 42;
    });
    const antes = page.url();
    await page.locator(".m3-search__input").first().focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(100);
    expect(page.url(), url).toBe(antes);
    expect(
      await page.evaluate(() => window.__marcador),
      url,
    ).toBe(42);
  }

  // El date picker no tiene behavior que neutralice el submit: se prueba el
  // formulario directamente con requestSubmit.
  await page.goto("/preview/date-picker.html", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    window.__marcador = 42;
  });
  await page.evaluate(() => {
    document.querySelector("#form-docked").requestSubmit();
  });
  await page.waitForTimeout(100);
  expect(await page.evaluate(() => window.__marcador)).toBe(42);
});
