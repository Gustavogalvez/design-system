import { expect, test } from "@playwright/test";

test("button: el padding vertical no colapsa al 200 % y crece la caja", async ({
  page,
}) => {
  await page.goto("/preview/button.html", { waitUntil: "networkidle" });
  const button = page.locator(".m3-button").first();
  const measure = () =>
    button.evaluate((el) => ({
      padding: parseFloat(getComputedStyle(el).paddingBlockStart),
      height: el.getBoundingClientRect().height,
    }));
  const before = await measure();
  expect(before.padding).toBeGreaterThan(0);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "32px";
  });
  const after = await measure();
  expect(after.padding).toBe(before.padding);
  expect(after.height).toBeGreaterThan(before.height);
});

test("button: el target de puntero fino cubre 44 px de alto", async ({
  page,
}) => {
  await page.goto("/preview/button.html", { waitUntil: "networkidle" });
  const point = await page.locator(".m3-button").first().evaluate((el) => {
    el.style.position = "fixed";
    el.style.insetBlockStart = "200px";
    el.style.insetInlineStart = "200px";
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const inside = document.elementFromPoint(x, r.top - 1);
    const outside = document.elementFromPoint(x, r.top - 4);
    return {
      inside: inside === el || el.contains(inside),
      outside: outside === el || el.contains(outside),
    };
  });
  expect(point.inside).toBe(true);
  expect(point.outside).toBe(false);
});
