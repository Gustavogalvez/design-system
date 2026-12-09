import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 900, height: 900 } });

function currentDot(page, rootSelector) {
  return page.evaluate((selector) => {
    const root = document.querySelector(selector);
    const dots = [...root.querySelectorAll(".m3-carousel__dot")];
    return dots.findIndex((dot) => dot.getAttribute("aria-current") === "true");
  }, rootSelector);
}

async function scrollToItem(page, rootSelector, index, inline = "start") {
  await page.evaluate(
    ({ selector, position, align }) => {
      const root = document.querySelector(selector);
      const item = root.querySelectorAll(".m3-carousel__item")[position];
      item.scrollIntoView({
        inline: align,
        block: "nearest",
        behavior: "instant",
      });
    },
    { selector: rootSelector, position: index, align: inline },
  );
}

test("carousel: los puntos siguen el elemento visible", async ({ page }) => {
  await page.goto("/preview/carousel.html", { waitUntil: "networkidle" });
  const hero = ".m3-carousel--hero";

  expect(await currentDot(page, hero)).toBe(0);
  await scrollToItem(page, hero, 2);
  await expect.poll(() => currentDot(page, hero)).toBe(2);
  await scrollToItem(page, hero, 0);
  await expect.poll(() => currentDot(page, hero)).toBe(0);

  // El punto activo usa el marcador grande del CSS (espera su transición).
  await expect
    .poll(() =>
      page.evaluate((selector) => {
        const root = document.querySelector(selector);
        const dot = root.querySelector(
          '.m3-carousel__dot[aria-current="true"]',
        );
        return dot
          .querySelector(".m3-carousel__dot-mark")
          .getBoundingClientRect().width;
      }, hero),
    )
    .toBeGreaterThan(20);
});

test("carousel: hero centrado y clic en un punto actualizan la posición", async ({
  page,
}) => {
  await page.goto("/preview/carousel.html", { waitUntil: "networkidle" });
  const centered = ".m3-carousel--center-aligned-hero";

  await scrollToItem(page, centered, 2, "center");
  await expect.poll(() => currentDot(page, centered)).toBe(2);
  await scrollToItem(page, centered, 4, "center");
  await expect.poll(() => currentDot(page, centered)).toBe(4);

  // Un punto es un enlace real: salta a su elemento y la sincronía lo sigue.
  const hero = ".m3-carousel--hero";
  await page.locator(`${hero} .m3-carousel__dot`).nth(3).click();
  await expect.poll(() => currentDot(page, hero)).toBe(3);
  expect(await page.evaluate(() => location.hash)).toBe("#hero-4");
});

test("carousel: los puntos funcionan en RTL", async ({ page }) => {
  await page.goto("/preview/carousel.html", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  const hero = ".m3-carousel--hero";

  await scrollToItem(page, hero, 4);
  await expect.poll(() => currentDot(page, hero)).toBe(4);
  await scrollToItem(page, hero, 1);
  await expect.poll(() => currentDot(page, hero)).toBe(1);
});

test("carousel: destroy deja de sincronizar los puntos", async ({ page }) => {
  await page.goto("/preview/carousel.html", { waitUntil: "networkidle" });
  const hero = ".m3-carousel--hero";

  await page.evaluate(async (selector) => {
    const { initCarousel } = await import("/src/behaviors/carousel.js");
    initCarousel(document.querySelector(selector)).destroy();
  }, hero);

  await scrollToItem(page, hero, 3);
  await page.waitForTimeout(300);
  expect(await currentDot(page, hero)).toBe(0);
});

test("carousel: parallax de la imagen ligado al scroll, sin él con movimiento reducido", async ({
  page,
}) => {
  await page.goto("/preview/carousel.html", { waitUntil: "networkidle" });
  const media = page.locator(".m3-carousel--hero .m3-carousel__media").first();
  const supported = await page.evaluate(() =>
    CSS.supports("animation-timeline: view()"),
  );

  const names = await media.evaluate((element) =>
    element.getAnimations().map((animation) => animation.animationName),
  );
  if (!supported) {
    expect(names).not.toContain("m3-carousel-parallax");
    return;
  }

  expect(names).toContain("m3-carousel-parallax");
  const before = await media.evaluate(
    (element) => getComputedStyle(element).translate,
  );
  await scrollToItem(page, ".m3-carousel--hero", 2);
  await page.waitForTimeout(200);
  const after = await media.evaluate(
    (element) => getComputedStyle(element).translate,
  );
  expect(after).not.toBe(before);

  // La imagen nunca deja ver el fondo de la tarjeta: escala > 1.
  expect(
    await media.evaluate((element) => getComputedStyle(element).scale),
  ).not.toBe("none");
});

test("carousel: con movimiento reducido no hay parallax", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/preview/carousel.html", { waitUntil: "networkidle" });
  const names = await page
    .locator(".m3-carousel--hero .m3-carousel__media")
    .first()
    .evaluate((element) =>
      element.getAnimations().map((animation) => animation.animationName),
    );
  expect(names).not.toContain("m3-carousel-parallax");
});
