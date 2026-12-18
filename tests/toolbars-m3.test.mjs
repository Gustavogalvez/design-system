import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const strip = (source) =>
  source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");

const toolbar = read("src/components/toolbar.css");
const css = strip(toolbar);
const preview = read("preview/toolbar.html");
const behavior = strip(read("src/behaviors/toolbar.js"));

test("toolbar selecciona el toggle con contenedor tonal M3 en standard y vibrant", () => {
  assert.match(
    css,
    /--m3-toolbar-selected-container:\s*var\(--md-sys-color-secondary-container\)/,
  );
  assert.match(
    css,
    /--m3-toolbar-selected-content:\s*var\(--md-sys-color-on-secondary-container\)/,
  );
  assert.match(
    css,
    /\.m3-toolbar--vibrant\s*\{[^}]*--m3-toolbar-selected-container:\s*var\(--md-sys-color-surface-container\)/s,
  );
  assert.match(
    css,
    /\.m3-toolbar--vibrant\s*\{[^}]*--m3-toolbar-selected-content:\s*var\(--md-sys-color-on-surface\)/s,
  );
  assert.match(
    css,
    /\.m3-toolbar\s+\.m3-toolbar__action\.m3-icon-button\[aria-pressed="true"\]:not\(:disabled\):not\(\.m3-icon-button--filled\):not\(\.m3-icon-button--tonal\):not\(\.m3-icon-button--outlined\)\s*\{[^}]*background-color:\s*var\(--m3-toolbar-selected-container\)[^}]*color:\s*var\(--m3-toolbar-selected-content\)/s,
  );
  assert.match(
    css,
    /\[aria-pressed="true"\]:disabled:not\(\.m3-icon-button--filled\):not\(\.m3-icon-button--tonal\):not\(\.m3-icon-button--outlined\)\s*\{[^}]*background-color:\s*color-mix\(\s*in oklab,\s*var\(--md-sys-color-on-surface\) 10%,\s*transparent\s*\)/s,
  );
});

test("toolbar permite redondear la docked con --m3-toolbar-radius", () => {
  assert.match(
    css,
    /\.m3-toolbar\s*\{[^}]*--m3-toolbar-radius:\s*var\(--md-sys-shape-corner-none\)/s,
  );
  assert.match(css, /border-radius:\s*var\(--m3-toolbar-radius\)/);
  assert.match(
    css,
    /\.m3-toolbar--floating\s*\{[^}]*--m3-toolbar-radius:\s*var\(--md-sys-shape-corner-full\)/s,
  );
});

test("las acciones --narrow amplían el margen lateral para conservar el hueco de 48", () => {
  assert.match(
    css,
    /\.m3-toolbar__action\.m3-icon-button--narrow\s*\{[^}]*margin:\s*var\(--space-1\)\s+var\(--space-2\)/s,
  );
});

test("el ancla de overflow lleva el mismo margen que una acción y reserva 48", () => {
  assert.match(
    css,
    /\.m3-toolbar__overflow\s*\{[^}]*flex:\s*none[^}]*margin:\s*var\(--space-1\)/s,
  );
  assert.match(
    behavior,
    /const OVERFLOW_BOX = 40;/,
  );
  assert.match(behavior, /const ACTION_MARGIN = 4;/);
  assert.match(
    behavior,
    /const OVERFLOW_TRIGGER = itemCost\(\s*OVERFLOW_BOX,\s*ACTION_MARGIN,\s*ACTION_MARGIN,?\s*\);/,
  );
  assert.match(
    behavior,
    /computeOverflow\(widths,\s*gap,\s*available,\s*OVERFLOW_TRIGGER\)/,
  );
  assert.match(
    behavior,
    /const available = availableWidth\(\s*toolbarWidth,/,
  );
});

test("la preview demuestra selección tonal, docked redondeada y anchos", () => {
  assert.match(preview, /--m3-toolbar-radius:\s*var\(--md-sys-shape-corner-full\)/);
  assert.match(preview, /m3-icon-button--narrow m3-toolbar__action/);
  assert.match(preview, /m3-icon-button--xs m3-toolbar__action/);
  assert.match(preview, /secondary-container/);
  assert.match(preview, /surface-container/);
});
