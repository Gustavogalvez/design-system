import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const component = (name) =>
  readFileSync(new URL(`../src/components/${name}.css`, import.meta.url), "utf8");
const preview = (name) =>
  readFileSync(new URL(`../preview/${name}`, import.meta.url), "utf8");

const search = component("search");
const field = component("field");
const appBar = component("app-bar");
const searchPreview = preview("search.html");
const fieldPreview = preview("field.html");

test("search morph mide 360/24 en reposo y 720/12 al enfocar", () => {
  assert.match(search, /--m3-search-max-inline-size:\s*720px/);
  assert.match(search, /\.m3-search--morph\s*\{[^}]*--m3-search-morph-inline:\s*360px/s);
  assert.match(
    search,
    /\.m3-search--morph\s*\{[^}]*inline-size:\s*min\(\s*var\(--m3-search-morph-inline\),\s*calc\(100% - 2 \* var\(--m3-search-morph-margin, var\(--space-5\)\)\)\s*\)/s,
  );
  assert.match(
    search,
    /\.m3-search--morph\s*\{[^}]*min-inline-size:\s*0/s,
  );
  assert.match(
    search,
    /\.m3-search--morph:focus-within\s*\{[^}]*inline-size:\s*min\(\s*var\(--m3-search-max-inline-size\),\s*calc\(100% - var\(--space-5\)\)\s*\)/s,
  );
  assert.match(
    search,
    /\.m3-search--morph:focus-within\s*\{[^}]*margin-inline:\s*var\(--space-3\)/s,
  );
  assert.match(
    search,
    /\.m3-search--morph\s*\{[^}]*transition:[\s\S]*?inline-size[\s\S]*?--md-sys-motion-spatial-default/s,
  );
  assert.match(
    search,
    /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.m3-search--morph\s*\{[^}]*transition:\s*none/s,
  );
});

test("la vista contained centra el contenido a 720 y afina la cabecera", () => {
  assert.match(search, /\.m3-search-view--contained/);
  assert.match(
    search,
    /\.m3-search-view--contained \.m3-search-view__header\s*\{[^}]*padding-inline:\s*var\(--space-2\)/s,
  );
  assert.match(
    search,
    /\.m3-search-view--contained \.m3-search-view__content\s*\{[^}]*max-inline-size:\s*var\(--m3-search-view-max-inline-size\)[^}]*margin-inline:\s*auto/s,
  );
  assert.match(search, /--m3-search-view-max-inline-size:\s*720px/);
});

test("AppBarWithSearch usa 64/56 y coloca la barra en su área", () => {
  assert.match(appBar, /\.m3-app-bar--with-search\s*\{/);
  assert.match(
    appBar,
    /\.m3-app-bar--with-search\s*\{[^}]*--m3-app-bar-height:\s*64px/s,
  );
  assert.match(
    appBar,
    /\.m3-app-bar--with-search\s*\{[^}]*grid-template-areas:\s*"leading search actions"/s,
  );
  assert.match(
    appBar,
    /\.m3-app-bar--with-search\s*\{[^}]*padding-block:\s*var\(--space-1\)/s,
  );
  assert.match(
    appBar,
    /\.m3-app-bar__search\s*\{[^}]*grid-area:\s*search[^}]*justify-content:\s*center[^}]*padding-inline:\s*var\(--space-2\)/s,
  );
  assert.match(
    appBar,
    /\.m3-app-bar--with-search \.m3-search\s*\{[^}]*min-inline-size:\s*0[^}]*max-inline-size:\s*var\(--m3-search-max-inline-size\)/s,
  );
});

test("el text field rounded usa 12 también en filled", () => {
  assert.match(field, /--m3-field-radius:\s*var\(--md-sys-shape-corner-extra-small\)/);
  assert.match(
    field,
    /\.m3-field--rounded\s*\{[^}]*--m3-field-radius:\s*var\(--md-sys-shape-corner-medium\)/s,
  );
  assert.match(
    field,
    /\.m3-field--filled\.m3-field--rounded \.m3-field__input\s*\{[^}]*border-radius:\s*var\(--m3-field-radius\)/s,
  );
});

test("el tonal cubre reposo, hover y autofill", () => {
  assert.match(
    field,
    /\.m3-field--filled\.m3-field--tonal \.m3-field__input\s*\{[^}]*background-color:\s*var\(--md-sys-color-surface-container\);/s,
  );
  assert.doesNotMatch(
    field,
    /\.m3-field--filled\.m3-field--tonal \.m3-field__input\s*\{[^}]*surface-container-highest/s,
  );
  assert.match(
    field,
    /\.m3-field--filled\.m3-field--tonal\s*\{[^}]*--m3-field-indicator:[^;]*transparent/s,
  );
  assert.match(
    field,
    /\.m3-field--filled\.m3-field--tonal \.m3-field__control > \.m3-field__input:hover:not\(:disabled\):not\(:focus\)\s*\{[^}]*surface-container\b/s,
  );
  assert.match(
    field,
    /\.m3-field--filled\.m3-field--tonal \.m3-field__control > \.m3-field__input:is\(:autofill, :-webkit-autofill\)\s*\{[^}]*surface-container\b/s,
  );
  assert.match(
    field,
    /\.m3-field:not\(\.m3-field--filled\)\.m3-field--tonal:not\(\.m3-field--error\)\s*\{[^}]*--m3-field-label-hover-color:\s*var\(--md-sys-color-on-surface-variant\)/s,
  );
});

test("label above superpone los iconos dentro de la fila del input", () => {
  assert.match(
    field,
    /\.m3-field--label-above \.m3-field__control\s*\{[^}]*display:\s*grid[^}]*grid-template-areas:\s*"label label label"\s*"input input input"/s,
  );
  const labelBlock = field.match(
    /\.m3-field--label-above \.m3-field__label[\s\S]*?\{([^}]*)\}/,
  )?.[1];
  assert.ok(labelBlock, "falta el bloque de la etiqueta above");
  assert.match(labelBlock, /position:\s*static/);
  assert.match(labelBlock, /grid-area:\s*label/);
  assert.match(labelBlock, /translate:\s*none/);
  assert.match(
    field,
    /\.m3-field--label-above \.m3-field__input\s*\{[^}]*grid-area:\s*input[^}]*grid-column:\s*1 \/ -1/s,
  );
  assert.match(
    field,
    /\.m3-field--label-above \.m3-field__leading,[\s\S]*?position:\s*relative[\s\S]*?z-index:\s*1[\s\S]*?inset:\s*auto[\s\S]*?grid-row:\s*2/s,
  );
  assert.match(
    field,
    /\.m3-field--label-above \.m3-field__leading\s*\{[^}]*grid-column:\s*1/s,
  );
  assert.match(
    field,
    /\.m3-field--label-above \.m3-field__trailing\s*\{[^}]*grid-column:\s*3/s,
  );
  assert.match(
    field,
    /\.m3-field--label-above \.m3-field__control:has\(textarea\)[^{]*\{[^}]*align-self:\s*start[^}]*margin-block-start:\s*var\(--space-1\)/s,
  );
  assert.match(
    field,
    /\.m3-field--filled\.m3-field--label-above \.m3-field__control:has\(textarea\)[^{]*\{[^}]*margin-block-start:\s*var\(--space-3\)/s,
  );
  assert.doesNotMatch(
    field,
    /\.m3-field--label-above \.m3-field__control:has\(\.m3-field__leading\) \.m3-field__input\s*\{[^}]*padding-inline-start/s,
  );
});

test("las previews demuestran las variantes de D2", () => {
  assert.match(searchPreview, /m3-search--morph/);
  assert.match(searchPreview, /m3-search-view--contained/);
  assert.match(searchPreview, /m3-app-bar--with-search/);
  assert.match(fieldPreview, /m3-field--rounded/);
  assert.match(fieldPreview, /m3-field--tonal/);
  assert.match(fieldPreview, /m3-field--label-above/);
  assert.match(
    fieldPreview,
    /m3-field--label-above[\s\S]{0,400}m3-field__leading/,
  );
  assert.match(
    fieldPreview,
    /m3-field--label-above[\s\S]{0,700}m3-field__leading[\s\S]{0,200}textarea/,
  );
});
