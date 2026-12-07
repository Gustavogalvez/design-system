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
  expect(files).toHaveLength(45);
  await page.setViewportSize({ width: 320, height: 800 });
  const fallos = [];
  for (const file of files) {
    const response = await page.goto(`/${file}`, { waitUntil: "networkidle" });
    expect(response?.status(), file).toBe(200);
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
