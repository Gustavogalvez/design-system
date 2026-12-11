import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 900, height: 900 } });

function currentDot(page, rootSelector) {
  return page.evaluate((selector) => {
    const root = document.querySelector(selector);
    const dots = [...root.querySelectorAll(".m3-carousel__dot")];
    return dots.findIndex((dot) => dot.getAttribute("aria-current") === "true");
  }, rootSelector);
}

function activeDots(page, rootSelector) {
  return page.evaluate((selector) => {
    const root = document.querySelector(selector);
    return [...root.querySelectorAll(".m3-carousel__dot")]
      .map((dot, index) =>
        dot.getAttribute("aria-current") === "true" ? index : -1,
      )
      .filter((index) => index !== -1);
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
  expect(await activeDots(page, hero)).toEqual([0]);
  await scrollToItem(page, hero, 2);
  await expect.poll(() => currentDot(page, hero)).toBe(2);
  expect(await activeDots(page, hero)).toEqual([2]);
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
  expect(
    await media.evaluate(
      (element) => getComputedStyle(element).animationTimeline,
    ),
  ).toBe("view(inline)");
  await scrollToItem(page, ".m3-carousel--hero", 2);
  await page.waitForTimeout(200);
  const after = await media.evaluate(
    (element) => getComputedStyle(element).translate,
  );
  expect(after).not.toBe(before);

  // El último elemento, aún entrando por la derecha, está en el extremo
  // negativo del keyframe (translate ≈ -3 %).
  const entering = await page.evaluate(() => {
    const images = document.querySelectorAll(
      ".m3-carousel--hero .m3-carousel__media",
    );
    return parseFloat(getComputedStyle(images[images.length - 1]).translate);
  });
  expect(entering).toBeLessThan(-2);

  // La imagen cubre la tarjeta en los extremos: la escala compensa el 3 % de
  // desplazamiento (6 % de escala deja 3 % por lado).
  const covers = await page.evaluate(() => {
    const root = document.querySelector(".m3-carousel--hero");
    const item = root.querySelector(".m3-carousel__item");
    const image = item.querySelector(".m3-carousel__media");
    const box = image.getBoundingClientRect();
    const card = item.getBoundingClientRect();
    return {
      scale: getComputedStyle(image).scale,
      left: box.left <= card.left + 0.5,
      right: box.right >= card.right - 0.5,
      top: box.top <= card.top + 0.5,
      bottom: box.bottom >= card.bottom - 0.5,
    };
  });
  expect(covers).toEqual({
    scale: "1.06",
    left: true,
    right: true,
    top: true,
    bottom: true,
  });
});

test("carousel: el parallax se invierte en RTL", async ({ page }) => {
  await page.goto("/preview/carousel.html", { waitUntil: "networkidle" });
  test.skip(
    !(await page.evaluate(() =>
      CSS.supports("animation-timeline: view()"),
    )),
    "Sin animaciones ligadas al scroll",
  );

  const translate = () =>
    page.evaluate(() => {
      const media = document.querySelector(
        ".m3-carousel--hero .m3-carousel__item .m3-carousel__media",
      );
      return {
        value: parseFloat(getComputedStyle(media).translate) || 0,
        direction: getComputedStyle(media).animationDirection,
      };
    });

  const ltrStart = await translate();
  await scrollToItem(page, ".m3-carousel--hero", 4);
  await page.waitForTimeout(200);
  const ltrEnd = await translate();
  expect(ltrEnd.value - ltrStart.value).toBeGreaterThan(1);

  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  await scrollToItem(page, ".m3-carousel--hero", 0);
  await page.waitForTimeout(200);
  const rtlStart = await translate();
  await scrollToItem(page, ".m3-carousel--hero", 4);
  await page.waitForTimeout(200);
  const rtlEnd = await translate();

  expect(rtlStart.direction).toBe("reverse");
  expect(rtlEnd.value - rtlStart.value).toBeLessThan(-1);
});

test("carousel: normaliza un aria-current duplicado", async ({ page }) => {
  await page.goto("/preview/carousel.html", { waitUntil: "networkidle" });

  const result = await page.evaluate(async () => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div class="m3-carousel" id="dup-carousel" role="region"
           aria-label="Prueba de duplicado" style="inline-size:200px">
        <ul class="m3-carousel__scroller" role="list"
            style="scroll-snap-type:none">
          <li class="m3-carousel__item" style="flex:0 0 120px">
            <a class="m3-carousel__link" style="min-block-size:80px" href="#d1">1</a>
          </li>
          <li class="m3-carousel__item" style="flex:0 0 120px">
            <a class="m3-carousel__link" style="min-block-size:80px" href="#d2">2</a>
          </li>
        </ul>
        <div class="m3-carousel__dots" role="group" aria-label="Posiciones">
          <a class="m3-carousel__dot" href="#d1" aria-current="true">
            <span class="m3-carousel__dot-mark" aria-hidden="true"></span>
          </a>
          <a class="m3-carousel__dot" href="#d2" aria-current="true">
            <span class="m3-carousel__dot-mark" aria-hidden="true"></span>
          </a>
        </div>
      </div>`,
    );
    const root = document.getElementById("dup-carousel");
    const { initCarousel } = await import("/src/behaviors/carousel.js");
    initCarousel(root);
    await new Promise((resolve) => setTimeout(resolve, 250));
    const values = [...root.querySelectorAll(".m3-carousel__dot")].map(
      (dot) => dot.getAttribute("aria-current"),
    );
    return { values, trueCount: values.filter((v) => v === "true").length };
  });

  expect(result.trueCount).toBe(1);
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

test("carousel: el punto activo es el de más superficie visible", async ({
  page,
}) => {
  await page.goto("/preview/carousel.html", { waitUntil: "networkidle" });

  const result = await page.evaluate(async () => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div class="m3-carousel" id="area-carousel" role="region"
           aria-label="Prueba de superficie" style="inline-size:300px">
        <ul class="m3-carousel__scroller" role="list"
            style="scroll-snap-type:none">
          <li class="m3-carousel__item" style="flex:0 0 120px">
            <a class="m3-carousel__link" style="min-block-size:80px" href="#a1">A</a>
          </li>
          <li class="m3-carousel__item" style="flex:0 0 400px">
            <a class="m3-carousel__link" style="min-block-size:80px" href="#a2">B</a>
          </li>
        </ul>
        <div class="m3-carousel__dots" role="group" aria-label="Posiciones">
          <a class="m3-carousel__dot" href="#a1">
            <span class="m3-carousel__dot-mark" aria-hidden="true"></span>
          </a>
          <a class="m3-carousel__dot" href="#a2">
            <span class="m3-carousel__dot-mark" aria-hidden="true"></span>
          </a>
        </div>
      </div>`,
    );
    const root = document.getElementById("area-carousel");
    const { initCarousel } = await import("/src/behaviors/carousel.js");
    initCarousel(root);
    await new Promise((resolve) => setTimeout(resolve, 250));
    const read = () =>
      [...root.querySelectorAll(".m3-carousel__dot")].map((dot) =>
        dot.getAttribute("aria-current"),
      );

    // La tarjeta pequeña está entera, pero la grande enseña más píxeles.
    const initial = read();
    const scroller = root.querySelector(".m3-carousel__scroller");
    scroller.scrollLeft = scroller.scrollWidth;
    await new Promise((resolve) => setTimeout(resolve, 250));
    return { initial, atEnd: read() };
  });

  // Sin aria-current en el marcado, el behavior escribe exactamente uno. Al
  // inicio gana la tarjeta grande aunque su fracción visible sea menor.
  expect(result.initial).toEqual([null, "true"]);
  expect(result.atEnd).toEqual([null, "true"]);
});

test("carousel: destroy restaura los aria-current y deja de observar", async ({
  page,
}) => {
  await page.goto("/preview/carousel.html", { waitUntil: "networkidle" });

  const result = await page.evaluate(async () => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div class="m3-carousel" id="restore-carousel" role="region"
           aria-label="Prueba de restauración" style="inline-size:200px">
        <ul class="m3-carousel__scroller" role="list"
            style="scroll-snap-type:none">
          <li class="m3-carousel__item" style="flex:0 0 120px">
            <a class="m3-carousel__link" style="min-block-size:80px" href="#r1">1</a>
          </li>
          <li class="m3-carousel__item" style="flex:0 0 120px">
            <a class="m3-carousel__link" style="min-block-size:80px" href="#r2">2</a>
          </li>
          <li class="m3-carousel__item" style="flex:0 0 120px">
            <a class="m3-carousel__link" style="min-block-size:80px" href="#r3">3</a>
          </li>
        </ul>
        <div class="m3-carousel__dots" role="group" aria-label="Posiciones">
          <a class="m3-carousel__dot" href="#r1" aria-current="page">
            <span class="m3-carousel__dot-mark" aria-hidden="true"></span>
          </a>
          <a class="m3-carousel__dot" href="#r2">
            <span class="m3-carousel__dot-mark" aria-hidden="true"></span>
          </a>
          <a class="m3-carousel__dot" href="#r3">
            <span class="m3-carousel__dot-mark" aria-hidden="true"></span>
          </a>
        </div>
      </div>`,
    );
    const root = document.getElementById("restore-carousel");
    const scroller = root.querySelector(".m3-carousel__scroller");
    const { initCarousel } = await import("/src/behaviors/carousel.js");
    const controller = initCarousel(root);
    const read = () =>
      [...root.querySelectorAll(".m3-carousel__dot")].map((dot) =>
        dot.getAttribute("aria-current"),
      );
    const wait = () => new Promise((resolve) => setTimeout(resolve, 250));

    scroller.scrollTo({ left: scroller.scrollWidth, behavior: "instant" });
    await wait();
    const synced = read();

    controller.destroy();
    const restored = read();

    scroller.scrollTo({ left: 0, behavior: "instant" });
    await wait();
    return { synced, restored, afterScroll: read() };
  });

  expect(result.synced).toEqual([null, null, "true"]);
  // Vuelve el token original y no queda ningún punto inventado.
  expect(result.restored).toEqual(["page", null, null]);
  // Sin observer, desplazar ya no cambia nada.
  expect(result.afterScroll).toEqual(["page", null, null]);
});

test("carousel: destroy deja de centrar al enfocar", async ({ page }) => {
  await page.goto("/preview/carousel.html", { waitUntil: "networkidle" });
  const root = ".m3-carousel--hero";
  await page.evaluate(async (selector) => {
    const { initCarousel } = await import("/src/behaviors/carousel.js");
    initCarousel(document.querySelector(selector)).destroy();
  }, root);

  await page.locator(`${root} .m3-carousel__link`).nth(4).focus();
  await page.waitForTimeout(250);
  const distance = await page.evaluate((selector) => {
    const carousel = document.querySelector(selector);
    const scroller = carousel.querySelector(".m3-carousel__scroller");
    const link = carousel.querySelectorAll(".m3-carousel__link")[4];
    const view = scroller.getBoundingClientRect();
    const item = link.getBoundingClientRect();
    return Math.abs(
      (view.left + view.right) / 2 - (item.left + item.right) / 2,
    );
  }, root);
  expect(distance).toBeGreaterThan(8);
});

test("carousel: el foco de un carrusel anidado no lo centra el exterior", async ({
  page,
}) => {
  await page.goto("/preview/carousel.html", { waitUntil: "networkidle" });
  const calls = await page.evaluate(async () => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div class="m3-carousel" id="outer-carousel" style="inline-size:300px">
        <ul class="m3-carousel__scroller" role="list">
          <li class="m3-carousel__item" style="flex:0 0 200px">
            <a class="m3-carousel__link" href="#o1">A</a>
          </li>
          <li class="m3-carousel__item" style="flex:0 0 200px">
            <div class="m3-carousel" id="inner-carousel" style="inline-size:160px">
              <ul class="m3-carousel__scroller" role="list">
                <li class="m3-carousel__item" style="flex:0 0 120px">
                  <a class="m3-carousel__link" href="#i1">B</a>
                </li>
                <li class="m3-carousel__item" style="flex:0 0 120px">
                  <a class="m3-carousel__link" href="#i2">C</a>
                </li>
              </ul>
            </div>
          </li>
        </ul>
      </div>`,
    );
    const outer = document.getElementById("outer-carousel");
    const inner = document.getElementById("inner-carousel");
    const innerLink = inner.querySelectorAll(".m3-carousel__link")[1];
    const { initCarousel } = await import("/src/behaviors/carousel.js");
    initCarousel(outer);
    initCarousel(inner);

    /* El desplazamiento nativo del navegador al enfocar no pasa por
       scrollIntoView; el del behavior sí. El interior puede mover el exterior
       al revelar su tarjeta (scrollIntoView recorre los ancestros), así que lo
       que se aísla es la llamada del handler exterior. */
    const seen = [];
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (...args) {
      seen.push(this);
      return original.apply(this, args);
    };
    innerLink.focus();
    await new Promise((resolve) => setTimeout(resolve, 80));
    Element.prototype.scrollIntoView = original;
    return seen.filter((element) => element === innerLink).length;
  });
  // Una sola: la del carrusel interno. El exterior no debe centrarla.
  expect(calls).toBe(1);
});
