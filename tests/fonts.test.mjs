import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";

const root = new URL("../", import.meta.url);
const pages = [
  "preview.html",
  "gallery.html",
  ...readdirSync(new URL("preview/", root))
    .filter((file) => file.endsWith(".html"))
    .map((file) => `preview/${file}`),
];

test("las previews usan el CSS local de fuentes, con ruta relativa", () => {
  for (const file of pages) {
    const text = readFileSync(new URL(file, root), "utf8");
    const expected = file.startsWith("preview/")
      ? "fonts/fonts.css"
      : "preview/fonts/fonts.css";
    assert.match(
      text,
      new RegExp(`href="${expected.replace(/[/.]/g, "\\$&")}"`),
      `${file}: falta href="${expected}"`,
    );
    assert.doesNotMatch(
      text,
      /fonts\.(googleapis|gstatic)\.com/,
      `${file}: fuente de Google`,
    );
    assert.ok(
      existsSync(new URL(expected, new URL(file, root))),
      `${file}: ${expected} no existe`,
    );
  }
});

test("ni el CSS ni el JS de la demo apuntan a Google Fonts", () => {
  const assets = readdirSync(new URL("preview/", root))
    .filter((file) => file.endsWith(".js") || file.endsWith(".css"))
    .map((file) => `preview/${file}`);
  for (const file of [...assets, "preview/fonts/fonts.css"]) {
    const text = readFileSync(new URL(file, root), "utf8");
    assert.doesNotMatch(
      text,
      /fonts\.(googleapis|gstatic)\.com/,
      `${file}: fuente de Google`,
    );
  }
});

test("las fuentes self-host existen y caben en el presupuesto", () => {
  const files = [
    "fonts.css",
    "flex-latin.woff2",
    "mono-latin.woff2",
    "icons.woff2",
  ];
  let total = 0;
  for (const file of files) {
    const path = new URL(`preview/fonts/${file}`, root);
    assert.ok(existsSync(path), `falta preview/fonts/${file}`);
    total += statSync(path).size;
  }
  assert.ok(total <= 500 * 1024, `fuentes: ${total} B > 500 KiB`);
});
