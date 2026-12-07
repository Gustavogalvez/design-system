import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";

const root = new URL("../", import.meta.url);
const html = [
  "preview.html",
  "gallery.html",
  ...readdirSync(new URL("preview/", root))
    .filter((file) => file.endsWith(".html"))
    .map((file) => `preview/${file}`),
];

test("las previews no cargan fuentes de terceros", () => {
  for (const file of html) {
    const text = readFileSync(new URL(file, root), "utf8");
    assert.doesNotMatch(
      text,
      /fonts\.(googleapis|gstatic)\.com/,
      `${file}: fuente de Google`,
    );
    assert.match(
      text,
      /\/preview\/fonts\/fonts\.css/,
      `${file}: falta el CSS de fuentes locales`,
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
