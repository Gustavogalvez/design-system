import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const component = (name) =>
  readFileSync(new URL(`../src/components/${name}.css`, import.meta.url), "utf8");
const preview = (name) =>
  readFileSync(new URL(`../preview/${name}`, import.meta.url), "utf8");
const behavior = (name) =>
  readFileSync(new URL(`../src/behaviors/${name}`, import.meta.url), "utf8");

const snackbar = component("snackbar");
const tooltip = component("tooltip");
const divider = component("divider");
const snackbarJs = behavior("snackbar.js");
const tooltipJs = behavior("tooltip.js");

test("snackbar: safe areas laterales, foco en prefers-contrast y comentario de movimiento", () => {
  assert.match(snackbar, /env\(safe-area-inset-left\)/);
  assert.match(snackbar, /env\(safe-area-inset-right\)/);
  assert.match(snackbar, /@media \(prefers-contrast: more\)/);
  assert.match(
    snackbar,
    /\.m3-snackbar__action:focus-visible\s*\{[^}]*outline:\s*4px solid var\(--md-sys-color-inverse-primary\)\s*!important/s,
  );
  assert.match(
    snackbar,
    /\.m3-snackbar__close:focus-visible\s*\{[^}]*outline:\s*4px solid var\(--md-sys-color-inverse-on-surface\)\s*!important/s,
  );
  assert.match(
    snackbar,
    /\.m3-snackbar__action:disabled\s*\{[^}]*color:\s*color-mix\(\s*in oklab,\s*var\(--md-sys-color-inverse-primary\)\s*38%,\s*transparent\s*\)\s*!important/s,
  );
  assert.match(
    snackbar,
    /\.m3-snackbar__close:disabled\s*\{[^}]*color:\s*color-mix\(\s*in oklab,\s*var\(--md-sys-color-inverse-on-surface\)\s*38%,\s*transparent\s*\)\s*!important/s,
  );
  assert.doesNotMatch(snackbar, /spatial-default/);
});

test("snackbar behavior: Esc, atajo Alt+G, replace y retorno de foco", () => {
  assert.match(snackbarJs, /"Escape"/);
  assert.match(snackbarJs, /altKey/);
  assert.match(snackbarJs, /KeyG/);
  assert.match(snackbarJs, /\breplace\s*\(/);
  assert.match(snackbarJs, /returnFocus/);
});

test("tooltip plain: ancho 320 px, recorte a 3 líneas y supresión de aria-disabled", () => {
  assert.match(tooltip, /--m3-tooltip-max-inline-size:\s*320px/);
  assert.match(
    tooltip,
    /\.m3-tooltip:not\(\.m3-tooltip--rich\):not\(\[hidden\]\)\s*\{[^}]*-webkit-line-clamp:\s*3/s,
  );
  assert.doesNotMatch(tooltip, /:not\(\.m3-tooltip--arrow\)/);
  assert.match(tooltip, /:has\(>\s*\[aria-disabled="true"\]\)/);
});

test("tooltip rich: estado interactivo con acciones y variante persistente", () => {
  assert.match(
    tooltip,
    /\.m3-tooltip--interactive\s*\{[^}]*pointer-events:\s*auto/s,
  );
  assert.match(tooltip, /\.m3-tooltip__actions\s*\{/);
  assert.match(
    tooltip,
    /\.m3-tooltip__action\s*\{[^}]*color:\s*var\(--md-sys-color-primary\)/s,
  );
  assert.match(
    tooltip,
    /\.m3-tooltip__action:hover:not\(:disabled\)::before\s*\{[^}]*opacity:\s*var\(--state-hover\)/s,
  );
  assert.match(
    tooltip,
    /:where\(:not\(:has\(>\s*\.m3-tooltip--persistent\)\)\):hover\s*>\s*\.m3-tooltip/,
  );
  assert.match(tooltipJs, /m3-tooltip--persistent/);
  assert.match(tooltipJs, /POSITION_STEP\s*=\s*8/);
});

test("divider: margen vertical M3 opt-in de 8dp y preview con grid", () => {
  assert.match(divider, /--m3-divider-spaced-margin:\s*var\(--space-2\)/);
  assert.match(
    divider,
    /\.m3-divider--spaced\s*\{[^}]*margin-block:\s*var\(--m3-divider-spaced-margin\)/s,
  );
  const dividerPreview = preview("divider.html");
  assert.match(dividerPreview, /m3-divider--spaced/);
  assert.match(dividerPreview, /display:\s*grid/);
});

test("previews demuestran las nuevas capacidades", () => {
  const snackbarPreview = preview("snackbar.html");
  assert.match(snackbarPreview, /Alt\+G/);
  assert.match(snackbarPreview, /replace\(/);
  const tooltipPreview = preview("tooltip.html");
  assert.match(tooltipPreview, /m3-tooltip__actions/);
  assert.match(tooltipPreview, /m3-tooltip--persistent/);
  assert.match(tooltipPreview, /aria-disabled="true"/);
  assert.match(tooltipPreview, /richControllers/);
  assert.match(tooltipPreview, /interactive\?\.hide\(\)/);
});
