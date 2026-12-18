import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const preview = (name) => read(`preview/${name}`);
const cssFiles = ["preview/preview.css", "preview/landing.css", "preview/gallery.css"];

// Crece por lotes en las Tareas 4–9; la Tarea 10 exige las 45 páginas.
const migratedPages = [
  "button.html",
  "icon-button.html",
  "fab.html",
  "extended-fab.html",
  "fab-menu.html",
  "button-group.html",
  "segmented-button.html",
  "split-button.html",
  "chip.html",
  "field.html",
  "search.html",
  "checkbox.html",
  "radio.html",
  "switch.html",
  "slider.html",
  "app-bar.html",
  "tabs.html",
  "menu.html",
  "bottom-app-bar.html",
  "navigation-bar.html",
  "navigation-drawer.html",
  "navigation-rail.html",
  "toolbar.html",
  "card.html",
  "carousel.html",
  "list.html",
  "dialog.html",
  "bottom-sheet.html",
  "side-sheet.html",
  "date-picker.html",
  "time-picker.html",
  "badge.html",
  "progress.html",
  "loading-indicator.html",
  "snackbar.html",
  "divider.html",
  "tooltip.html",
  "surface.html",
  "shapes.html",
  "drag-handle.html",
  "typography.html",
  "motion.html",
  "schemes.html",
  "density.html",
  "canonical.html",
];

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
    ".pv-layout-row",
    ".pv-layout-stack",
    ".pv-frame",
    ".pv-frame__label",
    ".pv-callout",
    ".pv-codeblock",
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
    "setAttribute(\"data-toc\"",
    "setMode",
    "aria-pressed",
    "dataset.mode",
    '"dark"',
  ]) {
    assert.ok(js.includes(token), `preview-shell.js no contiene ${token}`);
  }
});

test("preview/*.css no usan colores literales ni propiedades físicas", () => {
  for (const file of cssFiles) {
    const text = read(file)
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/url\([^)]*\)/g, "");
    assert.doesNotMatch(
      text,
      /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|hwb|oklch|lab|lch)\(/,
      `${file}: color literal`,
    );
    assert.doesNotMatch(text, /color-scheme\s*:/, `${file}: color-scheme duplicado`);
    assert.doesNotMatch(
      text,
      /(?:^|[;{])\s*(?:left|right|float|margin-left|margin-right|padding-left|padding-right|border-left|border-right)\s*:/m,
      `${file}: propiedad física`,
    );
    assert.doesNotMatch(text, /transition\s*:[^;]*\ball\b/, `${file}: transition all`);
    if (file === "preview/preview.css") {
      assert.match(text, /@media \(forced-colors: active\)\s*\{/);
      assert.match(text, /@media \(prefers-contrast: more\)\s*\{/);
      const reduced = text.slice(text.indexOf("@media (prefers-reduced-motion: reduce)"));
      assert.match(reduced, /\.pv-topbar/);
      assert.match(reduced, /\.pv-shape/);
      assert.doesNotMatch(reduced, /\.pv-frame\b|\.m3-/);
      assert.match(text, /\.pv-content:focus-visible\s*\{[^}]*outline:/);
      assert.match(text, /\.pv-grid--flush\s*\{[^}]*padding-inline:\s*0/);
      assert.match(text, /\.pv-shell\[data-toc="none"\]/);
    }
  }
});

test("las páginas migradas cumplen el contrato del shell", () => {
  for (const name of migratedPages) {
    const html = preview(name);
    assert.match(
      html,
      /<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" \/>/,
      name,
    );
    assert.ok(html.includes('<link rel="stylesheet" href="preview.css" />'), name);
    assert.ok(html.includes('<script src="preview-shell.js"></script>'), name);
    assert.doesNotMatch(html, /\?v=/, name);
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

test("la portada consume el shell y conserva sus hooks", () => {
  const html = read("preview.html");
  assert.ok(html.includes('href="./preview/preview.css"'));
  assert.ok(html.includes('href="./preview/landing.css"'));
  assert.ok(html.includes('src="./preview/preview-shell.js"'));
  assert.doesNotMatch(html, /\?v=/);
  assert.match(html, /data-landing-theme data-pv-theme/);
  assert.match(html, /class="top-nav"/);
  for (const href of [
    "./preview/typography.html",
    "./preview/density.html",
    "./preview/schemes.html",
    "./preview/motion.html",
  ]) {
    assert.ok(html.includes(`href="${href}"`), `falta enlace a ${href}`);
  }
  assert.match(html, /<strong>26<\/strong><span>behaviors<\/span>/);
  for (const hook of [
    "data-landing-hero",
    "data-landing-stats",
    "data-landing-categories",
    "data-landing-capability",
    "data-landing-tokens",
    "data-landing-start",
    "data-component-link",
    "data-version",
  ]) {
    assert.ok(html.includes(hook), `falta ${hook} en la portada`);
  }
  assert.match(html, /content="width=device-width, initial-scale=1, viewport-fit=cover"/);
  assert.match(html, /m3-type-axis--grade-high/);
  assert.match(html, /m3-type-axis--width-wide/);
  assert.match(html, /class="stats m3-grid pv-grid--flush"/);
  assert.match(html, /class="category-grid m3-grid pv-grid--flush"/);
});

test("la lista de migración cubre las 45 previews no-fixture", () => {
  const files = readdirSync(new URL("../preview/", import.meta.url))
    .filter((file) => file.endsWith(".html") && file !== "visual.html")
    .sort();
  assert.equal(files.length, 45);
  assert.deepEqual([...migratedPages].sort(), files);
});

test("la galería usa el shell de tema y conserva su contrato", () => {
  const html = read("gallery.html");
  assert.ok(html.includes('href="./preview/preview.css"'));
  assert.ok(html.includes('href="./preview/gallery.css"'));
  assert.ok(html.includes('src="./preview/preview-shell.js"'));
  assert.doesNotMatch(html, /\?v=/);
  assert.match(html, /data-gallery-theme data-pv-theme/);
  assert.match(html, /frame\.src = `\.\/preview\/\$\{id\}\.html\?embed=1`/);
  assert.match(html, /syncFrameMode/);
  assert.doesNotMatch(html, /theme\.addEventListener\("click"/);
  assert.doesNotMatch(html, /applyMode\(readMode\(\)\)/);
});

test("preview/visual.html sigue siendo el fixture aislado", () => {
  const html = preview("visual.html");
  assert.doesNotMatch(html, /preview\.css|landing\.css|gallery\.css|preview-shell\.js/);
  assert.match(html, /viewport-fit=cover/);
});

test("el shell reserva safe areas y el topbar no realimenta su altura mínima", () => {
  const css = read("preview/preview.css");
  const gallery = read("preview/gallery.css");
  assert.match(css, /--pv-safe-start:\s*env\(safe-area-inset-left/);
  assert.match(css, /\[dir="rtl"\]\s*\.pv-content\s*\{[^}]*safe-area-inset-right/s);
  assert.match(css, /\.pv-topbar\s*\{[^}]*min-block-size:\s*64px/s);
  assert.match(gallery, /padding-block:\s*max\(var\(--md-sys-layout-margin\),\s*env\(safe-area-inset-top/s);
  assert.match(gallery, /padding-block:\s*max\(var\(--md-sys-layout-margin\),\s*env\(safe-area-inset-top[^;]*\)\s*max\(var\(--md-sys-layout-margin\),\s*env\(safe-area-inset-bottom/s);
});
