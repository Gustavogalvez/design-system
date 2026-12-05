import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const component = (name) =>
  readFileSync(new URL(`../src/components/${name}.css`, import.meta.url), "utf8");
const preview = (name) =>
  readFileSync(new URL(`../preview/${name}`, import.meta.url), "utf8");

const list = component("list");
const timePicker = component("time-picker");
const tooltip = component("tooltip");
const listPreview = preview("list.html");
const timePreview = preview("time-picker.html");
const tooltipPreview = preview("tooltip.html");

test("la lista segmented usa gap 2, radios 4/16 y selección tonal", () => {
  assert.match(list, /\.m3-list--segmented\s*\{[^}]*display:\s*grid[^}]*gap:\s*2px/s);
  assert.match(
    list,
    /\.m3-list--segmented > \.m3-list__item:first-child > \.m3-list__row\s*\{[^}]*border-start-start-radius:\s*var\(--m3-list-shape-active\)[^}]*border-start-end-radius:\s*var\(--m3-list-shape-active\)/s,
  );
  assert.match(
    list,
    /\.m3-list--segmented > \.m3-list__item:last-child > \.m3-list__row\s*\{[^}]*border-end-start-radius:\s*var\(--m3-list-shape-active\)[^}]*border-end-end-radius:\s*var\(--m3-list-shape-active\)/s,
  );
  assert.match(
    list,
    /\.m3-list--segmented > \.m3-list__item > \.m3-list__row\[aria-checked="true"\][\s\S]{0,160}\{[^}]*secondary-container/,
  );
  assert.match(
    list,
    /\.m3-list--segmented \.m3-list__leading \.m3-icon,[\s\S]*?font-size:\s*20px/s,
  );
});

test("la preview segmented expone radio, aria-checked e iconos", () => {
  const section = listPreview.match(/id="segmented"[\s\S]*?<\/section>/)?.[0];
  assert.ok(section, "falta la sección segmented");
  assert.match(section, /m3-list--segmented/);
  assert.match(section, /role="radiogroup"/);
  assert.match(section, /role="radio"/);
  assert.match(section, /aria-checked="true"/);
  assert.match(section, /aria-checked="false"/);
  assert.match(section, /class="m3-list__item"/);
});

test("el time picker vibrant usa surface-container, 12 y acciones arriba", () => {
  assert.match(timePicker, /\.m3-time-picker--vibrant\s*\{/);
  assert.match(
    timePicker,
    /\.m3-time-picker--vibrant\s*\{[^}]*padding:\s*12px[^}]*gap:\s*12px[^}]*background:\s*var\(--md-sys-color-surface-container\)/s,
  );
  assert.match(
    timePicker,
    /\.m3-time-picker--vibrant \.m3-time-picker__actions\s*\{[^}]*order:\s*-1/s,
  );
  assert.match(
    timePicker,
    /\.m3-time-picker--vibrant \.m3-time-picker__dial\s*\{[^}]*surface-container-lowest/s,
  );
  assert.match(
    timePicker,
    /\.m3-time-picker--vibrant \.m3-time-picker__time\[aria-pressed="true"\]\s*\{[^}]*surface-container-lowest[^}]*primary/s,
  );
  assert.match(timePreview, /m3-time-picker--vibrant/);
});

test("el caret del tooltip mide 16 × 8 y la variante rica conserva su color", () => {
  assert.match(tooltip, /--m3-tooltip-arrow-size:\s*16px/);
  assert.match(
    tooltip,
    /\.m3-tooltip--arrow::before\s*\{[^}]*border:\s*calc\(var\(--m3-tooltip-arrow-size\) \/ 2\) solid transparent/s,
  );
  assert.match(
    tooltip,
    /\.m3-tooltip--rich\s*\{[^}]*--m3-tooltip-arrow-color:\s*var\(--md-sys-color-surface-container\)/s,
  );
  assert.match(tooltipPreview, /m3-tooltip--arrow/);
});
