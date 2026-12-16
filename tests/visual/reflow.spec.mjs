import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

const previewDir = fileURLToPath(new URL("../../preview/", import.meta.url));
const files = [
  "preview.html",
  "gallery.html",
  ...fs
    .readdirSync(previewDir)
    .filter((file) => file.endsWith(".html"))
    .sort()
    .map((file) => `preview/${file}`),
];

// WCAG 1.4.10 y 1.4.4: a 320 px de ancho con el texto al 200 % no debe haber
// scroll horizontal de página. Los bloques `pre`/tablas pueden tener el suyo.
test("reflow: 320 px y texto al 200 % sin scroll horizontal", async ({
  page,
}) => {
  test.setTimeout(60_000);
  expect(files).toHaveLength(48);
  await page.setViewportSize({ width: 320, height: 800 });
  const fallos = [];
  for (const file of files) {
    // `load` + fuentes listas: `networkidle` añadía 500 ms por página y con
    // 48 páginas superaba el timeout del test al paralelizar los workers.
    const response = await page.goto(`/${file}`, { waitUntil: "load" });
    expect(response?.status(), file).toBe(200);
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: "html{font-size:200% !important}" });
    const { doc, win } = await page.evaluate(() => ({
      doc: document.documentElement.scrollWidth,
      win: innerWidth,
    }));
    if (doc > win + 1) fallos.push({ file, doc, win });
  }
  expect(fallos).toEqual([]);
});

test("el shell del drawer no colapsa el contenido a 320 px + 200 %", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/preview/navigation-drawer.html", {
    waitUntil: "networkidle",
  });
  await page.addStyleTag({ content: "html{font-size:200% !important}" });
  const content = page.locator(".shell__content").first();
  const box = await content.boundingBox();
  expect(box?.width).toBeGreaterThan(80);
  const text = await content.locator(".shell__eyebrow").first().boundingBox();
  expect(text?.width).toBeGreaterThan(80);
});

test("a tamaño normal la barra, la tabla y el marco del side-sheet no cambian", async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  const nav = await page.locator(".top-nav").evaluate((element) => ({
    grow: getComputedStyle(element).flexGrow,
    x: Math.round(element.getBoundingClientRect().x),
  }));
  expect(nav.grow).toBe("0");
  // El nav va empujado a la derecha del brand; el umbral no fija un ancho
  // concreto para no atarse a cada enlace nuevo de la portada.
  expect(nav.x).toBeGreaterThan(200);

  await page.goto("/preview/radio.html", { waitUntil: "networkidle" });
  const table = await page.locator("table").first().evaluate((element) => ({
    display: getComputedStyle(element).display,
    width: Math.round(element.getBoundingClientRect().width),
    thead: Math.round(element.querySelector("thead").getBoundingClientRect().width),
  }));
  expect(table.display).toBe("table");
  expect(table.thead).toBeGreaterThan(table.width - 2);

  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/preview/side-sheet.html", { waitUntil: "networkidle" });
  const shell = await page.locator(".shell").first().evaluate((element) =>
    Math.round(element.getBoundingClientRect().height),
  );
  expect(shell).toBeLessThan(700);
});
