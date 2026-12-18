import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { computeLineExtents } from "../src/behaviors/button-group.js";

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");

const buttonGroupCss = stripComments(read("src/components/button-group.css"));
const segmentedCss = stripComments(read("src/components/segmented-button.css"));
const splitCss = stripComments(read("src/components/split-button.css"));
const buttonGroupPreview = read("preview/button-group.html");
const segmentedPreview = read("preview/segmented-button.html");
const splitPreview = read("preview/split-button.html");
const buttonGroupJs = read("src/behaviors/button-group.js");
const segmentedJs = read("src/behaviors/segmented-button.js");

test("button group: extents de línea detectan filas para auto-lines", () => {
  assert.deepEqual(computeLineExtents([]), []);
  assert.deepEqual(computeLineExtents([10]), [{ lineStart: true, lineEnd: true }]);
  assert.deepEqual(computeLineExtents([10, 10, 10, 50, 50, 90]), [
    { lineStart: true, lineEnd: false },
    { lineStart: false, lineEnd: false },
    { lineStart: false, lineEnd: true },
    { lineStart: true, lineEnd: false },
    { lineStart: false, lineEnd: true },
    { lineStart: true, lineEnd: true },
  ]);
  // Tolerancia subpíxel: una pequeña diferencia no abre una fila nueva.
  assert.deepEqual(computeLineExtents([10, 10.4, 50], 1), [
    { lineStart: true, lineEnd: false },
    { lineStart: false, lineEnd: true },
    { lineStart: true, lineEnd: true },
  ]);
});

test("button group: connected cuadrado, pulsado interior y icon buttons", () => {
  assert.match(
    buttonGroupCss,
    /--m3-button-group-pressed-inner-radius:/,
  );
  assert.match(
    buttonGroupCss,
    /--_m3-bg-radius-pressed-start:\s*var\(\s*--m3-button-group-pressed-inner-radius/,
  );
  assert.match(
    buttonGroupCss,
    /\.m3-button-group--connected:is\([\s\S]*?:has\(> \.m3-button--square\)[\s\S]*?\)\s*\{[^}]*--m3-button-group-square-radius:\s*var\(--m3-button-group-inner-radius\)/s,
  );
  assert.match(
    buttonGroupCss,
    /\.m3-button-group--connected > \.m3-icon-button\s*\{[^}]*border-start-start-radius:\s*var\(--_m3-bg-radius-start\)/s,
  );
  assert.match(
    buttonGroupCss,
    /\.m3-button-group--connected > \.m3-icon-button::after\s*\{[^}]*inset-inline:\s*calc\(-1px - var\(--m3-icon-button-border-width, 0px\)\)/s,
  );
  assert.match(buttonGroupCss, /\.m3-button-group--fill\s*\{[^}]*inline-size:\s*100%/s);
  assert.match(buttonGroupCss, /\.m3-icon-button--md/);
  assert.match(
    buttonGroupCss,
    /:has\(> :is\(\.m3-button--xl, \.m3-icon-button--xl\)\)/,
  );
  assert.match(
    buttonGroupCss,
    /@media \(hover: hover\)\s*\{[\s\S]*?\.m3-button-group--connected[\s\S]*?:hover[\s\S]*?z-index:\s*1/s,
  );
});

test("button group: behavior implementa roving, flechas, auto-lines y overflow accesible", () => {
  assert.match(buttonGroupJs, /class RovingController/);
  assert.match(buttonGroupJs, /ArrowLeft/);
  assert.match(buttonGroupJs, /ArrowRight/);
  assert.match(buttonGroupJs, /Home/);
  assert.match(buttonGroupJs, /End/);
  assert.match(buttonGroupJs, /class AutoLinesController/);
  assert.match(buttonGroupJs, /data-auto-lines/);
  assert.match(buttonGroupJs, /menuitemcheckbox/);
  assert.match(buttonGroupJs, /aria-checked/);
  assert.match(buttonGroupJs, /m3-button-group-change/);
  assert.match(buttonGroupPreview, /m3-button--square/);
  assert.match(buttonGroupPreview, /m3-button-group--connected[\s\S]{0,300}m3-icon-button/);
  assert.match(buttonGroupPreview, /data-auto-lines/);
  assert.match(buttonGroupPreview, /m3-button-group--fill/);
});

test("segmented: foco inicial M3, aria-disabled y anillo secondary", () => {
  assert.doesNotMatch(
    segmentedJs,
    /const selected =\s*\n\s*enabledSegments\(root\)\.find/,
  );
  assert.match(segmentedJs, /const initial = enabledSegments\(root\)\[0\]/);
  assert.match(
    segmentedCss,
    /\.m3-segmented-button__segment:focus-visible\s*\{[^}]*outline-color:\s*var\(--md-sys-color-secondary\)/s,
  );
  assert.match(
    segmentedCss,
    /\.m3-segmented-button__segment:is\(:disabled, \[aria-disabled="true"\]\)/,
  );
  assert.match(
    segmentedCss,
    /\.m3-segmented-button__segment\[aria-pressed="true"\]:is\(\s*:disabled,\s*\[aria-disabled="true"\]\s*\)/,
  );
  assert.match(segmentedCss, /:not\(\s*\[aria-disabled="true"\]\s*\)/);
});

test("previews: pressed connected usa el interior pulsado y segmented foco secondary", () => {
  assert.match(
    buttonGroupPreview,
    /\.m3-button-group--connected > \.demo-pressed\s*\{[^}]*--m3-button-group-pressed-inner-radius/s,
  );
  assert.match(buttonGroupPreview, /pressed inner corner size<\/code> \(4 en Small/);
  assert.match(
    segmentedPreview,
    /\.m3-segmented-button__segment\.demo-focus\s*\{[^}]*outline:\s*3px solid var\(--md-sys-color-secondary\)/s,
  );
});

test("split: foco participa en el morph, elevación hover y target principal", () => {
  assert.match(
    splitCss,
    /\.m3-split-button \.m3-split-button__main,[^{]*\{[^}]*min-inline-size:\s*48px/s,
  );
  assert.match(
    splitCss,
    /\.m3-split-button \.m3-split-button__main::after\s*\{[^}]*inset-inline:\s*calc\(-1px - var\(--m3-button-border-width, 0px\)\)/s,
  );
  assert.match(
    splitCss,
    /\.m3-split-button \.m3-split-button__main:focus-visible:not\(:disabled\)\s*\{[^}]*--m3-split-button-main-inner-radius:\s*var\(\s*--m3-split-button-inner-radius-active/s,
  );
  assert.match(
    splitCss,
    /\.m3-split-button \.m3-split-button__toggle:focus-visible:not\(:disabled\)\s*\{[^}]*--m3-split-button-toggle-inner-radius:\s*var\(\s*--m3-split-button-inner-radius-active/s,
  );
  assert.match(
    splitCss,
    /@media \(hover: hover\)\s*\{[\s\S]*?\.m3-split-button--elevated[\s\S]*?--m3-split-button-elevation:\s*var\(--md-sys-elevation-level-2\)/s,
  );
  assert.match(
    splitCss,
    /position-try-fallbacks:\s*\n?\s*flip-block,\s*\n?\s*flip-inline,/s,
  );
  assert.match(
    splitPreview,
    /<button[^>]*m3-split-button__main[^>]*aria-label="[^"]+"/,
  );
  assert.match(splitPreview, /m3-split-button--elevated[\s\S]{0,600}disabled/);
  // Las notas de la preview ya no pueden afirmar que el foco no cambia la forma.
  assert.match(splitPreview, /hover,\s*foco\s*y\s*pulsado/i);
});
