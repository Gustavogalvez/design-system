import fs from "node:fs";
import { expect, test } from "@playwright/test";

// WCAG 1.4.10 y 1.4.4: a 320 px de ancho con el texto al 200 % no debe haber
// scroll horizontal de página. Los bloques `pre`/tablas pueden tener el suyo.
test("reflow: 320 px y texto al 200 % sin scroll horizontal", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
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
  for (const file of files) {
    await page.goto(`/${file}`, { waitUntil: "networkidle" });
    await page.addStyleTag({ content: "html{font-size:200% !important}" });
    const { doc, win } = await page.evaluate(() => ({
      doc: document.documentElement.scrollWidth,
      win: innerWidth,
    }));
    if (doc > win + 1) fallos.push({ file, doc, win });
  }
  expect(fallos).toEqual([]);
});
