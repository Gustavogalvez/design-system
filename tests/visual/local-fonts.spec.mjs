import fs from "node:fs";
import { expect, test } from "@playwright/test";

// F-03/F-04: la demo no hace peticiones externas y las fuentes self-host
// (Roboto Flex, Roboto Mono y los iconos) se sirven desde el repo.
const base = "http://127.0.0.1:8091";

const externas = (page, externos) => {
  page.on("request", (request) => {
    const url = request.url();
    if (!url.startsWith("http")) return;
    if (!url.startsWith(base)) externos.push(url);
  });
};

const pages = [
  "/preview/typography.html",
  "/preview/button.html",
  "/preview.html",
  "/gallery.html",
];

for (const url of pages) {
  test(`fuentes locales y sin terceros · ${url}`, async ({ page }) => {
    const externos = [];
    externas(page, externos);
    const fuentes = [];
    page.on("response", (response) => {
      if (response.url().includes("/preview/fonts/")) {
        fuentes.push({ url: response.url(), status: response.status() });
      }
    });

    await page.goto(url, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);

    expect(externos).toEqual([]);
    expect(fuentes.length).toBeGreaterThan(0);
    for (const font of fuentes) expect(font.status, font.url).toBe(200);

    const loaded = await page.evaluate(() => {
      const faces = [...document.fonts];
      const status = (name) =>
        faces
          .filter((face) => face.family.includes(name))
          .some((face) => face.status === "loaded");
      return {
        flex: status("Roboto Flex"),
        mono: status("Roboto Mono"),
        iconos: status("Material Symbols Outlined"),
      };
    });
    expect(loaded.flex).toBe(true);
    expect(loaded.mono).toBe(true);
    expect(loaded.iconos).toBe(true);
  });
}

test("todos los iconos de las 47 páginas se pintan como glifo", async ({
  page,
}) => {
  test.setTimeout(60_000);
  // Un icono que falta en el subset se dibuja como su palabra (mucha más
  // anchura que un glifo); se mide con canvas y la fuente real.
  const files = [
    "preview.html",
    "gallery.html",
    ...fs
      .readdirSync("preview")
      .filter((file) => file.endsWith(".html"))
      .sort()
      .map((file) => `preview/${file}`),
  ];
  const fallos = [];
  // Un solo listener para todo el bucle; se vacía en cada página.
  const externos = [];
  externas(page, externos);
  for (const file of files) {
    externos.length = 0;
    // `load` + document.fonts.ready dentro de evaluate: networkidle sumaba
    // 500 ms por página y superaba el timeout recorriendo las 47 páginas.
    await page.goto(`${base}/${file}`, { waitUntil: "load" });
    const malos = await page.evaluate(async () => {
      await document.fonts.ready;
      const context = document.createElement("canvas").getContext("2d");
      const out = [];
      const seen = new Set();
      for (const element of document.querySelectorAll("*")) {
        const style = getComputedStyle(element);
        const name = (element.textContent ?? "").trim();
        if (
          !style.fontFamily.includes("Material Symbols Outlined") ||
          !/^[a-z0-9_]+$/.test(name) ||
          seen.has(name)
        ) {
          continue;
        }
        seen.add(name);
        context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        const width = context.measureText(name).width;
        const size = Number.parseFloat(style.fontSize);
        if (width > size + 4) out.push({ name, width, size });
      }
      return out;
    });
    expect(externos, `${file}: peticiones externas`).toEqual([]);
    for (const icon of malos) fallos.push({ file, ...icon });
  }
  expect(fallos).toEqual([]);
});

test("la portada no desplaza el layout con las fuentes (CLS < 0,1)", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.__cls = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) window.__cls += entry.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const cls = await page.evaluate(() => window.__cls);
  expect(cls).toBeLessThan(0.1);
});
