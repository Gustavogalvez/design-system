import { expect, test } from "@playwright/test";

test("shell: tema, API, evento y TOC aislado", async ({ page }) => {
  await page.goto("/preview/visual.html", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    document.body.innerHTML = `
      <button type="button" data-pv-theme aria-label="Modo oscuro" aria-pressed="true">
        <span class="pv-theme-toggle__icon" aria-hidden="true"></span>
      </button>
      <nav data-pv-toc aria-label="En esta página"></nav>
      <main id="qa-main"><h2>Uno</h2><h2>Dos</h2></main>`;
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
  await page.locator("[data-landing-theme]").click();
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
  await page.locator("[data-gallery-theme]").click();
  await expect
    .poll(() => child.evaluate(() => document.documentElement.dataset.mode))
    .toBe("light");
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
  const toggle = page.locator("[data-gallery-theme]");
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
