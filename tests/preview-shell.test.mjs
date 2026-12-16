import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const preview = (name) => read(`preview/${name}`);
const cssFiles = ["preview/preview.css", "preview/landing.css", "preview/gallery.css"];
const existingCss = () =>
  cssFiles.filter((path) => {
    try {
      read(path);
      return true;
    } catch {
      return false;
    }
  });

// Crece por lotes en las Tareas 4–9; la Tarea 10 exige las 45 páginas.
const migratedPages = [];

test("existe la capa compartida del shell y preview-shell.js cumple el contrato", () => {
  const css = read("preview/preview.css");
  const js = read("preview/preview-shell.js");
  for (const selector of [
    ".pv-topbar",
    ".pv-brand",
    ".pv-topnav",
    ".pv-theme-toggle",
    ".pv-shell",
    ".pv-toc",
    ".pv-content",
    ".pv-page-header",
    ".pv-eyebrow",
    ".pv-title",
    ".pv-lead",
    ".pv-section",
    ".pv-section-head",
    ".pv-grid",
    ".pv-row",
    ".pv-stack",
    ".pv-demo",
    ".pv-demo__label",
    ".pv-note",
    ".pv-code",
    ".pv-spec",
    ".pv-split",
    ".pv-footer",
    ".pv-shape",
    ".pv-motion-demo",
    ".pv-visually-hidden",
  ]) {
    assert.ok(css.includes(selector), `preview.css no define ${selector}`);
  }
  for (const token of [
    "data-embedded",
    "m3-preview-mode",
    "gallery-mode",
    "M3Preview",
    "data-pv-theme",
    "data-pv-toc",
    "setMode",
    "aria-pressed",
    "dataset.mode",
    '"dark"',
  ]) {
    assert.ok(js.includes(token), `preview-shell.js no contiene ${token}`);
  }
});

test("preview/*.css no usan colores literales ni propiedades físicas", () => {
  for (const file of existingCss()) {
    const text = read(file)
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/url\([^)]*\)/g, "");
    assert.doesNotMatch(
      text,
      /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|hwb|oklch|lab|lch)\(/,
      `${file}: color literal`,
    );
    assert.doesNotMatch(
      text,
      /(?:^|[;{])\s*(?:left|right|float|margin-left|margin-right|padding-left|padding-right|border-left|border-right)\s*:/m,
      `${file}: propiedad física`,
    );
    assert.doesNotMatch(text, /transition\s*:[^;]*\ball\b/, `${file}: transition all`);
    if (file === "preview/preview.css") {
      assert.doesNotMatch(text, /color-scheme\s*:/, "preview.css declara color-scheme");
      assert.match(text, /@media \(forced-colors: active\)\s*\{/);
      assert.match(text, /@media \(prefers-contrast: more\)\s*\{/);
      const reduced = text.slice(text.indexOf("@media (prefers-reduced-motion: reduce)"));
      assert.match(reduced, /\.pv-topbar/);
      assert.match(reduced, /\.pv-shape/);
      assert.doesNotMatch(reduced, /\.pv-demo\b|\.m3-/);
    }
  }
});

test("las páginas migradas cumplen el contrato del shell", () => {
  for (const name of migratedPages) {
    const html = preview(name);
    assert.match(html, /<link rel="stylesheet" href="preview\.css" \/>/, name);
    assert.match(html, /<script src="preview-shell\.js"><\/script>/, name);
    assert.match(html, /<link rel="stylesheet" href="reflow\.css" \/>/, name);
    assert.match(html, /class="skip-link" href="#contenido"/, name);
    assert.match(html, /<main id="contenido" class="pv-content" tabindex="-1"/, name);
    assert.match(html, /<header class="pv-topbar" data-pv-chrome>/, name);
    assert.match(html, /<nav class="pv-toc" data-pv-toc data-pv-chrome aria-label="En esta página">/, name);
    assert.match(html, /<footer class="pv-footer" data-pv-chrome>/, name);
    assert.match(html, /data-pv-theme[^>]*aria-pressed=/, name);
    assert.match(html, /class="pv-brand" href="\.\.\/preview\.html">/, name);
    assert.doesNotMatch(html, /class="pv-brand"[^>]*aria-label=/, name);
  }
});

test("preview/visual.html sigue siendo el fixture aislado", () => {
  const html = preview("visual.html");
  assert.doesNotMatch(html, /preview\.css|landing\.css|gallery\.css|preview-shell\.js/);
});
