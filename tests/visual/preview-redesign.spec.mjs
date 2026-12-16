import { expect, test } from "@playwright/test";

test("shell: tema, API, evento y TOC aislado", async ({ page }) => {
  await page.goto("/preview/visual.html", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    document.body.innerHTML = `
      <button type="button" data-pv-theme aria-label="Modo oscuro" aria-pressed="true">
        <span class="pv-theme-toggle__icon" aria-hidden="true"></span>
      </button>
      <nav data-pv-toc aria-label="En esta página"></nav>
      <main id="qa-main"><section><h2>Uno</h2></section><section><h2>Dos</h2></section></main>`;
  });
  await page.addScriptTag({ url: "/preview/preview-shell.js" });
  const result = await page.evaluate(() => {
    const events = [];
    document.addEventListener("m3-preview-mode", (event) => {
      events.push(event.detail);
    });
    const before = window.M3Preview.getMode();
    window.M3Preview.setMode("light");
    const button = document.querySelector("[data-pv-theme]");
    const links = [...document.querySelectorAll("[data-pv-toc] a")].map((a) => ({
      text: a.textContent,
      href: a.getAttribute("href"),
    }));
    return {
      before,
      after: document.documentElement.dataset.mode,
      events,
      pressed: button.getAttribute("aria-pressed"),
      links,
    };
  });
  expect(result.before).toBe("dark");
  expect(result.after).toBe("light");
  expect(result.events).toEqual([{ mode: "light" }]);
  expect(result.pressed).toBe("false");
  expect(result.links).toEqual([
    { text: "Uno", href: "#pv-seccion-1" },
    { text: "Dos", href: "#pv-seccion-2" },
  ]);
});

test("portada: hero Editorial, tema y reflow", async ({ page }) => {
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  await expect(page.locator("[data-landing-hero]")).toBeVisible();
  await expect(page.locator("[data-landing-hero] h1")).toHaveClass(/m3-type-display-medium/);
  await expect(page.locator("[data-landing-hero] h1")).toHaveClass(/m3-type--emphasized/);
  await expect(page.locator("[data-landing-hero] .pv-editorial")).toHaveClass(
    /m3-type-axis--grade-high/,
  );
  const toggle = page.locator("[data-landing-theme]");
  await expect(toggle).toHaveClass(/pv-theme-toggle/);
  expect(
    await toggle
      .locator(".pv-theme-toggle__icon")
      .evaluate((element) => getComputedStyle(element).maskImage),
  ).not.toBe("none");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  expect(await page.evaluate(() => document.documentElement.dataset.mode)).toBe("light");
  await page.reload({ waitUntil: "networkidle" });
  expect(await page.evaluate(() => document.documentElement.dataset.mode)).toBe("light");
  const flush = await page
    .locator(".pv-grid--flush")
    .first()
    .evaluate((element) => getComputedStyle(element).paddingInlineStart);
  expect(flush).toBe("0px");
  for (const width of [320, 390, 1200]) {
    await page.setViewportSize({ width, height: 900 });
    await page.addStyleTag({ content: "html{font-size:200% !important}" });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow, `portada a ${width}px/200 %`).toBe(false);
    await page.reload({ waitUntil: "networkidle" });
  }
});

test("portada: modo embebido y persistencia de tema", async ({ page }) => {
  await page.goto("/preview.html?embed=1", { waitUntil: "networkidle" });
  expect(await page.evaluate(() => document.documentElement.dataset.embedded)).toBe("true");
  expect(await page.evaluate(() => window.M3Preview.getMode())).toBe("dark");
  expect(
    await page
      .locator(".pv-topbar")
      .evaluate((element) => getComputedStyle(element).display),
  ).toBe("none");
  expect(
    await page
      .locator(".pv-footer")
      .evaluate((element) => getComputedStyle(element).display),
  ).toBe("none");
  await page.evaluate(() => window.M3Preview.setMode("light"));
  expect(await page.evaluate(() => document.documentElement.dataset.mode)).toBe("light");
});

test("galería: iframe de Menu sin chrome y sincroniza tema", async ({ page }) => {
  await page.goto("/gallery.html", { waitUntil: "networkidle" });
  await page.locator('[data-gallery-item][data-id="menu"]').click();
  await expect.poll(() =>
    page.frames().some((frame) => frame.url().includes("/preview/menu.html")),
  ).toBe(true);
  const child = page.frames().find((frame) => frame.url().includes("/preview/menu.html"));
  await child.waitForLoadState("load");
  const embedded = await child.evaluate(() => ({
    embedded: document.documentElement.dataset.embedded,
    topbar: getComputedStyle(document.querySelector(".pv-topbar")).display,
    footer: getComputedStyle(document.querySelector(".pv-footer")).display,
    skip: getComputedStyle(document.querySelector(".skip-link")).display,
    tocLinks: document.querySelectorAll("[data-pv-toc] a").length,
    api: Boolean(window.M3Preview),
  }));
  expect(embedded).toMatchObject({
    embedded: "true",
    topbar: "none",
    footer: "none",
    skip: "none",
    tocLinks: 0,
    api: true,
  });
  await page.locator(".detail-pane [data-gallery-theme]").click();
  await expect
    .poll(() => child.evaluate(() => document.documentElement.dataset.mode))
    .toBe("light");
});

test("shell: tema declarativo, un solo clic y persistencia", async ({ page }) => {
  await page.goto("/preview/navigation-rail.html", { waitUntil: "networkidle" });
  expect(await page.evaluate(() => document.documentElement.dataset.mode)).toBe("light");
  const toggle = page.locator("[data-pv-theme]").first();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => document.documentElement.dataset.mode)).toBe("dark");
  await toggle.click();
  expect(await page.evaluate(() => document.documentElement.dataset.mode)).toBe("light");
  await page.reload({ waitUntil: "networkidle" });
  expect(await page.evaluate(() => document.documentElement.dataset.mode)).toBe("light");
  expect(await page.evaluate(() => localStorage.getItem("gallery-mode"))).toBe("light");
});

test("shell: la preferencia guardada gana al data-mode declarativo", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("gallery-mode", "light");
  });
  await page.goto("/preview/button.html", { waitUntil: "networkidle" });
  expect(await page.evaluate(() => document.documentElement.dataset.mode)).toBe("light");
});

test("shell: el TOC solo lista cabeceras de sección visibles", async ({ page }) => {
  const readToc = () =>
    page.evaluate(() => ({
      links: [...document.querySelectorAll("[data-pv-toc] a")].map((link) =>
        link.textContent.trim(),
      ),
      sections: [...document.querySelectorAll("main > section > h2")].map((heading) =>
        heading.textContent.trim(),
      ),
      state: document.querySelector(".pv-shell")?.dataset.toc,
    }));

  await page.goto("/preview/search.html", { waitUntil: "networkidle" });
  const search = await readToc();
  expect(search.links).toEqual(search.sections);
  expect(search.links).not.toContain("Sugerencias");
  expect(search.links).not.toContain("النتائج");

  await page.goto("/preview/menu.html", { waitUntil: "networkidle" });
  const menu = await readToc();
  expect(menu.links).toEqual(menu.sections);
  expect(menu.links).toEqual(["320 px", "Paridad con el kit"]);
  expect(menu.links).not.toContain("Menú de acciones");

  await page.goto("/preview/schemes.html", { waitUntil: "networkidle" });
  const schemes = await readToc();
  expect(schemes.links).toEqual([]);
  expect(schemes.state).toBe("none");
});

test("portada: las cifras conservan su rejilla de 2/4 columnas", async ({ page }) => {
  for (const [width, cols] of [
    [320, 2],
    [600, 4],
    [840, 4],
    [1200, 4],
  ]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/preview.html", { waitUntil: "networkidle" });
    const state = await page.evaluate(() => {
      const stats = document.querySelector(".stats");
      return {
        cols: getComputedStyle(stats).gridTemplateColumns.split(" ").length,
        gap: getComputedStyle(stats).columnGap,
        rows: new Set(
          [...stats.children].map((item) => Math.round(item.getBoundingClientRect().top)),
        ).size,
        items: stats.children.length,
      };
    });
    expect(state.cols, `ancho ${width}`).toBe(cols);
    expect(state.gap, `ancho ${width}`).toBe("12px");
    expect(state.rows, `ancho ${width}`).toBe(Math.ceil(state.items / cols));
  }
});

test("portada: las formas del hero tienen tamaño y posición propios", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  const shapes = await page.evaluate(() =>
    [...document.querySelectorAll(".pv-hero .pv-shape")].map((element) => {
      const rect = element.getBoundingClientRect();
      return {
        width: Math.round(rect.width),
        x: Math.round(rect.left),
        y: Math.round(rect.top),
      };
    }),
  );
  expect(shapes).toHaveLength(3);
  for (const shape of shapes) expect(shape.width).toBeGreaterThanOrEqual(70);
  expect(new Set(shapes.map((shape) => `${shape.x},${shape.y}`)).size).toBe(3);
});

test("RTL: el código conserva el orden lógico", async ({ page }) => {
  await page.goto("/preview/button.html", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  const codeDirections = await page.evaluate(() => ({
    block: getComputedStyle(document.querySelector("pre.code")).direction,
    inline: getComputedStyle(document.querySelector("main p code")).direction,
  }));
  expect(codeDirections).toEqual({ block: "ltr", inline: "ltr" });

  await page.goto("/preview.html", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  expect(
    await page
      .locator("[data-landing-start]")
      .evaluate((element) => getComputedStyle(element).direction),
  ).toBe("ltr");
});

test("galería: tema accesible en compacto y RTL heredado por el iframe", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/gallery.html", { waitUntil: "networkidle" });
  const listToggle = page.locator(".list-theme");
  const detailToggle = page.locator(".detail-pane [data-gallery-theme]");
  await expect(listToggle).toBeVisible();
  await expect(detailToggle).toBeHidden();
  await listToggle.click();
  expect(await page.evaluate(() => document.documentElement.dataset.mode)).toBe("light");
  await expect(listToggle).toHaveAttribute("aria-pressed", "false");

  await page.setViewportSize({ width: 1200, height: 900 });
  await expect(listToggle).toBeHidden();
  await expect(detailToggle).toBeVisible();
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  await page.locator('[data-gallery-item][data-id="menu"]').click();
  const frame = page.locator("[data-gallery-frame]");
  await expect
    .poll(() => frame.evaluate((element) => element.contentDocument?.documentElement.dir))
    .toBe("rtl");
});

test("shell: geometría de contenido igual en directo y embebido", async ({
  page,
}) => {
  const measure = async (url, selector) => {
    await page.goto(url, { waitUntil: "networkidle" });
    return page.evaluate((selector) => {
      const main = document.querySelector(".pv-content").getBoundingClientRect();
      const demo = document.querySelector(selector)?.getBoundingClientRect();
      return { main: Math.round(main.width), demo: Math.round(demo?.width ?? 0) };
    }, selector);
  };
  for (const width of [600, 1200, 1599, 1600, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const direct = await measure("/preview/button.html", ".pv-content > section");
    const embedded = await measure(
      "/preview/button.html?embed=1",
      ".pv-content > section",
    );
    expect(embedded, `button ${width}`).toEqual(direct);
    const canonicalDirect = await measure(
      "/preview/canonical.html",
      ".m3-panes",
    );
    const canonicalEmbedded = await measure(
      "/preview/canonical.html?embed=1",
      ".m3-panes",
    );
    expect(canonicalEmbedded, `canonical ${width}`).toEqual(canonicalDirect);
  }
});

test("shell: grids flush y anidados conservan su padding", async ({ page }) => {
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  const flushPadding = await page
    .locator(".pv-grid--flush")
    .evaluateAll((elements) =>
      elements.map((element) => getComputedStyle(element).paddingInlineStart),
    );
  expect(flushPadding.length).toBe(3);
  expect(flushPadding.every((value) => value === "0px")).toBe(true);
  await page.goto("/preview/canonical.html", { waitUntil: "networkidle" });
  expect(
    await page
      .locator(".m3-grid.demo-grid")
      .first()
      .evaluate((element) => getComputedStyle(element).paddingInlineStart),
  ).toBe("24px");
});

test("shell: RTL, forced-colors, contraste y reduced-motion", async ({
  page,
}) => {
  await page.goto("/gallery.html", { waitUntil: "networkidle" });
  await page.locator('[data-gallery-item][data-id="menu"]').click();
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  expect(
    await page
      .locator(".detail-bar .m3-icon--directional")
      .evaluate((element) => getComputedStyle(element).transform),
  ).toMatch(/^-?matrix\(-1/);

  await page.goto("/preview/shapes.html", { waitUntil: "networkidle" });
  await page.emulateMedia({ forcedColors: "active" });
  if (test.info().project.name === "chromium") {
    expect(
      await page
        .locator(".pv-shape")
        .first()
        .evaluate((element) => getComputedStyle(element).forcedColorAdjust),
    ).toBe("none");
  }
  await page.emulateMedia({ forcedColors: "none" });

  await page.goto("/preview/canonical.html", { waitUntil: "networkidle" });
  if (test.info().project.name === "chromium") {
    const borderBefore = await page
      .locator(".pv-topbar")
      .evaluate((element) => getComputedStyle(element).borderBlockEndColor);
    await page.emulateMedia({ contrast: "more" });
    const borderAfter = await page
      .locator(".pv-topbar")
      .evaluate((element) => getComputedStyle(element).borderBlockEndColor);
    expect(borderAfter).not.toBe(borderBefore);
    await page.emulateMedia({ contrast: "no-preference" });
  }

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/preview/motion.html", { waitUntil: "networkidle" });
  expect(
    await page
      .locator(".pv-topbar")
      .evaluate((element) => getComputedStyle(element).transitionProperty),
  ).toBe("none");
  expect(
    await page
      .locator(".pv-motion-demo .pv-shape")
      .evaluate((element) => getComputedStyle(element).transitionProperty),
  ).toBe("none");
});

test("shell: skip link lleva el foco al contenido", async ({ page }) => {
  await page.goto("/preview/canonical.html", { waitUntil: "networkidle" });
  await page.keyboard.press("Tab");
  await expect(page.locator(".skip-link")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#contenido")).toBeFocused();
  const ring = await page.locator("#contenido").evaluate((element) => ({
    focusVisible: element.matches(":focus-visible"),
    outlineStyle: getComputedStyle(element).outlineStyle,
    outlineWidth: getComputedStyle(element).outlineWidth,
  }));
  expect(ring.focusVisible).toBe(true);
  expect(ring.outlineStyle).not.toBe("none");
  expect(ring.outlineWidth).not.toBe("0px");
});

test("shell: margen de contenido 16/24 según breakpoint", async ({ page }) => {
  const cases = [
    [320, "16px"],
    [599, "16px"],
    [600, "24px"],
    [1200, "24px"],
  ];
  for (const [width, expected] of cases) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/preview/menu.html", { waitUntil: "networkidle" });
    const padding = await page
      .locator(".pv-content")
      .evaluate((element) => getComputedStyle(element).paddingInlineStart);
    expect(padding, `ancho ${width}px`).toBe(expected);
  }
});

test("shell: el ritmo del contenido no duplica márgenes de base", async ({ page }) => {
  await page.goto("/preview/menu.html", { waitUntil: "networkidle" });
  const margins = await page.evaluate(() => {
    const section = document.querySelector("main > section");
    const p = section.querySelector("p");
    const h2 = section.querySelector("h2");
    return [
      getComputedStyle(p).marginBlockStart,
      getComputedStyle(p).marginBlockEnd,
      getComputedStyle(h2).marginBlockStart,
      getComputedStyle(h2).marginBlockEnd,
    ];
  });
  expect(margins).toEqual(["0px", "0px", "0px", "0px"]);
});

test("galería: iframe embebido, tema y reflow", async ({ page }) => {
  await page.goto("/gallery.html", { waitUntil: "networkidle" });
  await page.locator('[data-gallery-item][data-id="menu"]').click();
  const frame = page.locator("[data-gallery-frame]");
  await expect(frame).toHaveAttribute("src", /preview\/menu\.html\?embed=1$/);
  await expect(page.locator("[data-gallery-open]")).toHaveAttribute(
    "href",
    "./preview/menu.html",
  );
  const toggle = page.locator(".detail-pane [data-gallery-theme]");
  await expect(toggle).toHaveClass(/pv-theme-toggle/);
  expect(
    await toggle
      .locator(".pv-theme-toggle__icon")
      .evaluate((element) => getComputedStyle(element).maskImage),
  ).not.toBe("none");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  expect(await page.evaluate(() => document.documentElement.dataset.mode)).toBe("light");
  await page.reload({ waitUntil: "networkidle" });
  expect(await page.evaluate(() => document.documentElement.dataset.mode)).toBe("light");
  for (const width of [320, 599, 900]) {
    await page.setViewportSize({ width, height: 900 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow, `galería a ${width}px`).toBe(false);
  }
});
