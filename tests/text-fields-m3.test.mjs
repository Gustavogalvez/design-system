import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");

const rawField = read("src/components/field.css");
const field = stripComments(rawField);
const fieldPreview = read("preview/field.html");

test("field M3: el error no pierde señales en contador, caret ni hover tonal", () => {
  assert.match(
    field,
    /\.m3-field--error \.m3-field__input\s*\{[^}]*caret-color:\s*var\(--md-sys-color-error\)/s,
  );
  assert.match(
    field,
    /\.m3-field--error \.m3-field__support \.m3-field__counter\s*\{[^}]*color:\s*inherit/s,
  );
  const tonalHover =
    field.indexOf(
      ".m3-field--filled.m3-field--tonal .m3-field__control > .m3-field__input:hover:not(:disabled):not(:focus)",
    );
  const tonalErrorHover =
    field.indexOf(
      ".m3-field--filled.m3-field--tonal.m3-field--error .m3-field__control > .m3-field__input:hover:not(:disabled):not(:focus)",
    );
  assert.ok(tonalHover >= 0, "falta el hover tonal");
  assert.ok(
    tonalErrorHover > tonalHover,
    "el hover tonal de error debe reponer el indicador después del hover tonal",
  );
  assert.match(
    field,
    /\.m3-field--filled\.m3-field--tonal\.m3-field--error \.m3-field__control > \.m3-field__input:hover:not\(:disabled\):not\(:focus\)\s*\{[^}]*--m3-field-indicator:\s*inset 0 -1px 0 0 var\(--md-sys-color-error\)/s,
  );
});

test("field M3: prefix y suffix lógicos con padding y etiqueta ajustados", () => {
  assert.match(
    field,
    /\.m3-field__prefix,\s*\.m3-field__suffix\s*\{[^}]*position:\s*absolute[^}]*color:\s*var\(--md-sys-color-on-surface\)[^}]*pointer-events:\s*none/s,
  );
  assert.match(
    field,
    /\.m3-field__prefix\s*\{[^}]*inset-inline-start:\s*var\(--m3-field-padding\)/s,
  );
  assert.match(
    field,
    /\.m3-field__suffix\s*\{[^}]*inset-inline-end:\s*var\(--m3-field-padding\)/s,
  );
  assert.match(
    field,
    /\.m3-field__control:has\(\.m3-field__prefix\) \.m3-field__input\s*\{[^}]*padding-inline-start:\s*calc\(var\(--m3-field-padding\) \+ var\(--m3-field-prefix-inline\)\)/s,
  );
  assert.match(
    field,
    /\.m3-field__control:has\(\.m3-field__suffix\) \.m3-field__input\s*\{[^}]*padding-inline-end:\s*calc\(var\(--m3-field-padding\) \+ var\(--m3-field-suffix-inline\)\)/s,
  );
  assert.match(
    field,
    /\.m3-field__control:has\(\.m3-field__leading\):has\(\.m3-field__prefix\) \.m3-field__input\s*\{[^}]*padding-inline-start:\s*calc\(52px \+ var\(--m3-field-prefix-inline\)\)/s,
  );
  assert.match(
    field,
    /\.m3-field__control:has\(\.m3-field__trailing\):has\(\.m3-field__suffix\) \.m3-field__input\s*\{[^}]*padding-inline-end:\s*calc\(52px \+ var\(--m3-field-suffix-inline\)\)/s,
  );
  assert.match(
    field,
    /\.m3-field__control:has\(\.m3-field__prefix\) \.m3-field__label\s*\{[^}]*--m3-field-label-inset:\s*calc\(var\(--m3-field-padding\) \+ var\(--m3-field-prefix-inline\)\)/s,
  );
  assert.match(
    field,
    /\.m3-field--filled \.m3-field__prefix,\s*\.m3-field--filled \.m3-field__suffix\s*\{[^}]*inset-block-start:\s*2\.25rem/s,
  );
  assert.match(
    field,
    /\.m3-field--label-above \.m3-field__prefix,\s*\.m3-field--label-above \.m3-field__suffix\s*\{[^}]*position:\s*relative[^}]*grid-row:\s*2[^}]*grid-column:\s*1 \/ -1/s,
  );
});

test("field M3: preset expresivo 2026 con radio 16, contenedor y capas de estado", () => {
  assert.match(
    field,
    /\.m3-field--expressive\s*\{[^}]*--m3-field-radius:\s*var\(--md-sys-shape-corner-large\)[^}]*--m3-field-support-gap:\s*var\(--space-0-5\)/s,
  );
  assert.match(
    field,
    /\.m3-field--filled\.m3-field--expressive \.m3-field__input\s*\{[^}]*border-radius:\s*var\(--m3-field-radius\)[^}]*background-color:\s*var\(--md-sys-color-surface-container\)/s,
  );
  assert.match(
    field,
    /\.m3-field--expressive:not\(\.m3-field--error\) \.m3-field__input:focus \+ \.m3-field__label\s*\{[^}]*color:\s*var\(--md-sys-color-on-surface-variant\)/s,
  );
  assert.match(
    field,
    /\.m3-field--expressive \.m3-field__control > \.m3-field__input:focus\s*\{[^}]*--m3-field-state-layer:[^;]*var\(--md-sys-color-on-surface\) 10%/s,
  );
  assert.match(
    field,
    /@media \(hover: hover\) and \(pointer: fine\)[\s\S]*?\.m3-field--expressive:not\(\.m3-field--filled\)[^{]*\{[^}]*--m3-field-state-layer:[^;]*var\(--md-sys-color-on-surface\) 8%/s,
  );
  assert.match(
    field,
    /\.m3-field--filled\.m3-field--expressive\.m3-field--error \.m3-field__control > \.m3-field__input\s*\{[^}]*--m3-field-indicator:\s*inset 0 0 0 0 transparent[^}]*background-color:\s*var\(--md-sys-color-error-container\)/s,
  );
  assert.match(
    field,
    /\.m3-field--filled\.m3-field--expressive \.m3-field__control > \.m3-field__input:focus\s*\{[^}]*--m3-field-focus-ring:\s*inset 0 0 0 3px var\(--m3-field-ring-color\)/s,
  );
  assert.match(
    field,
    /--m3-field-state-layer:\s*inset 0 0 0 0 transparent/,
  );
  assert.match(
    field,
    /box-shadow:\s*var\(--m3-field-indicator\),\s*var\(--m3-field-focus-ring\),\s*var\(--m3-field-state-layer\),\s*var\(--m3-field-autofill-cover\);/s,
  );
  assert.match(
    field,
    /\.m3-field--filled\.m3-field--expressive\.m3-field--error \.m3-field__label,\s*\.m3-field--filled\.m3-field--expressive\.m3-field--error \.m3-field__control > \.m3-field__input/s,
  );
  assert.match(field, /\.m3-field\s*\{[^}]*align-content:\s*start/s);
});

test("field M3: multilínea opcional con auto-grow y alto fijo", () => {
  assert.match(
    field,
    /\.m3-field--auto-grow \.m3-field__input:is\(textarea\)\s*\{[^}]*field-sizing:\s*content[^}]*max-block-size:[^;]+/s,
  );
  assert.match(
    field,
    /@supports \(field-sizing: content\)\s*\{[\s\S]*?\.m3-field--auto-grow \.m3-field__input:is\(textarea\)\s*\{[^}]*resize:\s*none/s,
  );
  assert.match(
    field,
    /\.m3-field--fixed-height \.m3-field__input:is\(textarea\)\s*\{[^}]*resize:\s*none/s,
  );
});

test("field M3: regresiones de la revisión adversaria (contraste, label-above y forced-colors)", () => {
  // P1: las capas de estado de error usan el rol adaptativo, no neutral-100.
  assert.match(
    field,
    /\.m3-field--expressive\.m3-field--error \.m3-field__control > \.m3-field__input:focus\s*\{[^}]*--m3-field-state-layer:[^;]*surface-container-lowest\) 10%/s,
  );
  assert.match(
    field,
    /\.m3-field--expressive\.m3-field--error:not\(\.m3-field--filled\) \.m3-field__control > \.m3-field__input:hover:not\(:disabled\):not\(:focus\)\s*\{[^}]*--m3-field-state-layer:[^;]*surface-container-lowest\) 8%/s,
  );
  assert.match(
    field,
    /\.m3-field--filled\.m3-field--expressive\.m3-field--error \.m3-field__control > \.m3-field__input:hover:not\(:disabled\):not\(:focus\)\s*\{[^}]*background-color:[^;]*surface-container-lowest\) 8%,\s*var\(--md-sys-color-error-container\)/s,
  );
  assert.doesNotMatch(field, /--md-ref-palette-neutral-100/);
  assert.match(rawField, /En error filled el texto sobre el contenedor/);

  // P2.2: label-above anula el inset 52 de leading/trailing en prefix/suffix.
  assert.match(
    field,
    /\.m3-field--label-above \.m3-field__control:has\(\.m3-field__leading\) \.m3-field__prefix\s*\{[^}]*padding-inline-start:\s*52px[^}]*inset-inline-start:\s*auto[^}]*inset-inline-end:\s*auto/s,
  );
  assert.match(
    field,
    /\.m3-field--label-above \.m3-field__control:has\(\.m3-field__trailing\) \.m3-field__suffix\s*\{[^}]*padding-inline-end:\s*52px[^}]*inset-inline-start:\s*auto[^}]*inset-inline-end:\s*auto/s,
  );

  // P2.3: filled label-above de una línea no desplaza 8 px prefix/suffix.
  assert.doesNotMatch(
    field,
    /\.m3-field--filled\.m3-field--label-above \.m3-field__prefix,\s*\.m3-field--filled\.m3-field--label-above \.m3-field__suffix\s*\{[^}]*translate:\s*0 0\.5rem/s,
  );
  assert.match(
    field,
    /\.m3-field--filled\.m3-field--label-above \.m3-field__control:not\(:has\(textarea\)\) :is\(\.m3-field__prefix, \.m3-field__suffix\)\s*\{[^}]*translate:\s*none/s,
  );
  assert.match(
    field,
    /\.m3-field--filled\.m3-field--label-above \.m3-field__control:has\(textarea\) :is\(\.m3-field__prefix, \.m3-field__suffix\)\s*\{[^}]*margin-block-start:\s*calc\(1\.5rem \+ 0\.75rem\)/s,
  );

  // P2.4: forced-colors conserva la reserva con longhands y compensa 2 px.
  const forced = field.slice(field.indexOf("@media (forced-colors: active)"));
  assert.match(
    forced,
    /--m3-field-fc-start:\s*calc\(var\(--m3-field-padding\) \+ var\(--m3-field-prefix-inline\)\)/,
  );
  assert.match(
    forced,
    /--m3-field-fc-end:\s*calc\(52px \+ var\(--m3-field-suffix-inline\)\)/,
  );
  assert.match(
    forced,
    /:has\(\.m3-field__leading\):has\(\.m3-field__prefix\)/,
  );
  assert.match(
    forced,
    /:has\(\.m3-field__trailing\):has\(\.m3-field__suffix\)/,
  );
  assert.match(
    forced,
    /padding-inline-start:\s*calc\(var\(--m3-field-fc-start\) - var\(--m3-field-fc-comp\)\)/,
  );
  assert.match(
    forced,
    /padding-inline-end:\s*calc\(var\(--m3-field-fc-end\) - var\(--m3-field-fc-comp\)\)/,
  );
  assert.doesNotMatch(forced, /padding-inline:\s*calc\(/);

  // P3.5: el textarea auto-grow referencia su apoyo.
  assert.match(
    fieldPreview,
    /id="autogrow"[^>]*aria-describedby="autogrow-support"/,
  );
  assert.match(fieldPreview, /id="autogrow-support"/);
});

test("field M3: contraste reforzado, forced-colors y movimiento reducido cubren las nuevas partes", () => {
  assert.match(
    field,
    /@media \(prefers-contrast: more\)\s*\{[\s\S]*?\.m3-field:has\(\.m3-field__input:disabled\),\s*\.m3-field--disabled\s*\{[^}]*opacity:/s,
  );
  assert.match(
    field,
    /@media \(forced-colors: active\)\s*\{[\s\S]*?\.m3-field__prefix,\s*\.m3-field__suffix\s*\{[^}]*color:\s*CanvasText/s,
  );
  assert.match(
    field,
    /@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?\.m3-field__input,\s*\.m3-field__label\s*\{[^}]*transition:\s*none/s,
  );
});

test("field M3: la preview demuestra expresivo, prefix/suffix, error con icono, readonly y multilínea", () => {
  assert.match(fieldPreview, /m3-field--filled m3-field--expressive/);
  assert.match(fieldPreview, /m3-field--expressive m3-field--error|m3-field--filled m3-field--expressive m3-field--error/);
  assert.match(fieldPreview, /m3-field__prefix[^>]*>\$/);
  assert.match(fieldPreview, /m3-field__suffix[^>]*>kg</);
  assert.match(fieldPreview, /class="m3-field__trailing" role="img" aria-label="Error"/);
  assert.match(fieldPreview, /readonly/);
  assert.match(fieldPreview, /m3-field--auto-grow/);
  assert.match(fieldPreview, /m3-field--fixed-height/);
});
