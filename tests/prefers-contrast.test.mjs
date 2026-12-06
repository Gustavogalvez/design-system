import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const INDEX = readFileSync("src/index.css", "utf8");
const CSS = readFileSync("src/contrast.css", "utf8");

test("la capa de contraste se importa al final del paquete", () => {
  assert.match(INDEX, /@import "\.\/contrast\.css";/);
  const contrast = INDEX.lastIndexOf("./contrast.css");
  assert.ok(contrast > INDEX.lastIndexOf("./components/"));
});

test("prefers-contrast: more refuerza roles y textos secundarios", () => {
  assert.match(CSS, /@media \(prefers-contrast: more\)/);
  assert.match(
    CSS,
    /--md-sys-color-on-surface-variant:\s*var\(--md-sys-color-on-surface\)/,
  );
  assert.match(
    CSS,
    /--md-sys-color-outline-variant:\s*var\(--md-sys-color-outline\)/,
  );
  assert.match(CSS, /:focus-visible\s*\{[^}]*outline:\s*4px solid/);
});

test("prefers-contrast: more sube los deshabilitados y separa superficies", () => {
  assert.match(CSS, /opacity:\s*1/);
  assert.match(CSS, /\.m3-slider\s*\{[^}]*--_disabled-38:/);
  assert.match(CSS, /border:\s*1px solid var\(--md-sys-color-outline\)/);
});

test("forced-colors usa los colores del sistema", () => {
  assert.match(CSS, /@media \(forced-colors: active\)/);
  assert.match(CSS, /outline:\s*3px solid Highlight/);
  assert.match(CSS, /CanvasText/);
});
