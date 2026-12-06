import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const preview = (name) =>
  readFileSync(new URL(`../preview/${name}`, import.meta.url), "utf8");
const component = (name) =>
  readFileSync(new URL(`../src/components/${name}.css`, import.meta.url), "utf8");
const tokens = readFileSync(new URL("../src/tokens.css", import.meta.url), "utf8");
const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");

const roles = [
  "display-large",
  "display-medium",
  "display-small",
  "headline-large",
  "headline-medium",
  "headline-small",
  "title-large",
  "title-medium",
  "title-small",
  "body-large",
  "body-medium",
  "body-small",
  "label-large",
  "label-medium",
  "label-small",
];

test("la preview de tipografía muestra los 30 estilos y las alturas por idioma", () => {
  const html = preview("typography.html");
  for (const role of roles) {
    assert.match(html, new RegExp(`data-type-style="${role}"`));
    assert.match(html, new RegExp(`data-type-style="${role}" data-emphasized`));
    assert.match(html, new RegExp(`class="m3-type-${role} m3-type--emphasized"`));
  }
  for (const lang of ["es", "ar", "my", "ur"]) {
    assert.match(html, new RegExp(`data-lang-sample="${lang}"`));
  }
});

test("la preview de esquemas demuestra dos ámbitos con el mismo markup", () => {
  const html = preview("schemes.html");
  assert.match(html, /data-theme="violeta" data-mode="light"/);
  assert.match(html, /data-theme="violeta" data-mode="dark"/);
  assert.equal((html.match(/<section[^>]*data-scheme-scope/g) ?? []).length, 2);
});

test("la portada enlaza tipografía y esquemas", () => {
  const html = preview("../preview.html");
  assert.match(html, /preview\/typography\.html/);
  assert.match(html, /preview\/schemes\.html/);
});

test("el FAB menu eleva el ítem en hover, foco y pulsado", () => {
  const css = component("fab-menu");
  assert.match(
    css,
    /\.m3-fab-menu__item:hover:not\(:disabled\)\s*\{[^}]*elevation-level-4/s,
  );
  assert.match(
    css,
    /\.m3-fab-menu__item:focus-visible:not\(:disabled\)\s*\{[^}]*elevation-level-3/s,
  );
  assert.match(
    css,
    /\.m3-fab-menu__item:active:not\(:disabled\)\s*\{[^}]*elevation-level-3/s,
  );
});

test("la escala de espaciado cubre los medios pasos que usan los componentes", () => {
  const spacing = {
    "0-5": "2px",
    "1-5": "6px",
    "2-5": "10px",
    "3-5": "14px",
    "4-5": "18px",
  };
  for (const [step, value] of Object.entries(spacing)) {
    assert.match(tokens, new RegExp(`--space-${step}: ${value};`));
  }
});

test("los componentes consumen los medios pasos en vez de literales", () => {
  assert.match(component("snackbar"), /row-gap: var\(--space-3-5\)/);
  assert.match(component("snackbar"), /row-gap: var\(--space-2-5\)/);
  assert.match(component("button-group"), /--m3-button-group-gap: var\(--space-4-5\)/);
  assert.match(component("tabs"), /padding-block: var\(--space-2-5\) var\(--space-2\)/);
  assert.match(component("checkbox"), /gap: var\(--space-0-5\)/);
  assert.match(component("slider"), /--_gap: var\(--space-1-5\)/);
});

test("la documentación declara los P3 aceptados", () => {
  const colors = readFileSync(new URL("../src/colors.css", import.meta.url), "utf8");
  assert.match(colors, /Roles legacy/);
  assert.match(colors, /surface-tint/);
  const contrast = readme
    .split("\n")
    .find((line) => line.includes("prefers-contrast: more"));
  assert.match(contrast ?? "", /prefers-contrast: more/);
  assert.match(readme, /src\/contrast\.css/);
  assert.match(readme, /≥7:1/);
  assert.match(readme, /switch.*radio|radio.*switch/is);
  assert.match(readme, /effects-fast|150 ms/);
});
