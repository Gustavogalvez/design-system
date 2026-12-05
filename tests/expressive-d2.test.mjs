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

test("search morph cambia márgenes 24 → 12 al enfocar", () => {
  assert.match(search, /\.m3-search--morph\s*\{/);
  assert.match(
    search,
    /\.m3-search--morph\s*\{[^}]*margin-inline:\s*var\(--m3-search-morph-margin,\s*24px\)/s,
  );
  assert.match(
    search,
    /\.m3-search--morph:focus-within\s*\{[^}]*margin-inline:\s*12px/s,
  );
  assert.match(
    search,
    /\.m3-search--morph:focus-within\s*\{[^}]*inline-size:/s,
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

test("la vista contained centra el contenido y afina la cabecera", () => {
  assert.match(search, /\.m3-search-view--contained/);
  assert.match(
    search,
    /\.m3-search-view--contained \.m3-search-view__header\s*\{[^}]*padding-inline:\s*var\(--space-2\)/s,
  );
  assert.match(
    search,
    /\.m3-search-view--contained \.m3-search-view__content\s*\{[^}]*max-inline-size:\s*var\(--m3-search-view-max-inline-size\)[^}]*margin-inline:\s*auto/s,
  );
});

test("AppBarWithSearch coloca la barra entre navegación y acciones", () => {
  assert.match(appBar, /\.m3-app-bar--with-search\s*\{/);
  assert.match(
    appBar,
    /\.m3-app-bar--with-search\s*\{[^}]*grid-template-areas:\s*"leading search actions"/s,
  );
  assert.match(appBar, /\.m3-app-bar__search\s*\{/);
  assert.match(
    appBar,
    /\.m3-app-bar--with-search \.m3-search\s*\{[^}]*max-inline-size:\s*var\(--m3-search-max-inline-size\)/s,
  );
});

test("el text field expone rounded, tonal y label above", () => {
  assert.match(field, /--m3-field-radius:/);
  assert.match(field, /\.m3-field--rounded\s*\{[^}]*--m3-field-radius:\s*var\(--md-sys-shape-corner-medium\)/s);
  assert.match(
    field,
    /\.m3-field--filled\.m3-field--tonal \.m3-field__input\s*\{[^}]*surface-container\b/s,
  );
  assert.match(
    field,
    /\.m3-field--filled\.m3-field--tonal\s*\{[^}]*--m3-field-indicator:[^;]*transparent/s,
  );
  assert.match(
    field,
    /\.m3-field--label-above \.m3-field__control\s*\{[^}]*flex-direction:\s*column/s,
  );
  assert.match(
    field,
    /\.m3-field--label-above \.m3-field__label[\s\S]*?position:\s*static/s,
  );
});

test("las previews demuestran las variantes de D2", () => {
  assert.match(searchPreview, /m3-search--morph/);
  assert.match(searchPreview, /m3-search-view--contained/);
  assert.match(searchPreview, /m3-app-bar--with-search/);
  assert.match(fieldPreview, /m3-field--rounded/);
  assert.match(fieldPreview, /m3-field--tonal/);
  assert.match(fieldPreview, /m3-field--label-above/);
});
