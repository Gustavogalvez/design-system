import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  initialIndex,
  nextListIndex,
  selectionChanges,
} from "../src/behaviors/list.js";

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
  assert.match(
    list,
    /\.m3-list--segmented\s*\{[^}]*display:\s*grid[^}]*gap:\s*var\(--space-0-5\)/s,
  );
  assert.match(
    list,
    /\.m3-list--segmented > \.m3-list__item:first-child > \.m3-list__row\s*\{[^}]*border-start-start-radius:\s*var\(--m3-list-shape-active\)[^}]*border-start-end-radius:\s*var\(--m3-list-shape-active\)/s,
  );
  assert.match(
    list,
    /\.m3-list--segmented > \.m3-list__item:last-child > \.m3-list__row\s*\{[^}]*border-end-start-radius:\s*var\(--m3-list-shape-active\)[^}]*border-end-end-radius:\s*var\(--m3-list-shape-active\)/s,
  );
  const hoverBlock = list.match(
    /\.m3-list\.m3-list--segmented > \.m3-list__item > \.m3-list__row:hover,[\s\S]*?\{([^}]*)\}/,
  )?.[1];
  assert.ok(hoverBlock, "falta el bloque hover segmented");
  assert.match(hoverBlock, /border-radius:\s*var\(--m3-list-shape-active\)/);
  const selectedBlock = [
    ...list.matchAll(
      /\.m3-list\.m3-list--segmented > \.m3-list__item--selected > \.m3-list__row,[\s\S]*?\{([^}]*)\}/g,
    ),
  ]
    .map((match) => match[1])
    .find((body) => body.includes("background:"));
  assert.ok(selectedBlock, "falta el bloque selected segmented");
  assert.match(selectedBlock, /background:\s*var\(--md-sys-color-secondary-container\)/);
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
  assert.match(section, /role="checkbox"/);
  assert.match(section, /role="group"/);
});

test("el time picker vibrant usa surface-container, 12 y acciones arriba", () => {
  assert.match(timePicker, /\.m3-time-picker--vibrant\s*\{/);
  assert.match(
    timePicker,
    /\.m3-time-picker--vibrant\s*\{[^}]*padding:\s*var\(--space-3\)[^}]*gap:\s*var\(--space-3\)[^}]*background:\s*var\(--md-sys-color-surface-container\)/s,
  );
  assert.doesNotMatch(timePicker, /\border:\s*-?[1-9]/);
  assert.match(
    timePicker,
    /\.m3-time-picker--vibrant \.m3-time-picker__actions\s*\{[^}]*padding-block:\s*0/s,
  );
  const vibrant = timePreview.slice(
    timePreview.indexOf('id="tp1"'),
    timePreview.indexOf('name="tp1"'),
  );
  assert.ok(timePreview.includes("m3-time-picker--vibrant"));
  assert.ok(
    vibrant.indexOf("m3-time-picker__actions") <
      vibrant.indexOf("m3-time-picker__header"),
    "en vibrant las acciones deben preceder a la cabecera en el DOM",
  );
  assert.match(timePicker, /--m3-time-picker-action-inset:\s*var\(--space-3\)/);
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
  const arrowBase = tooltip.match(
    /\.m3-tooltip--arrow::before\s*\{([^}]*)\}/,
  )?.[1];
  assert.ok(arrowBase, "falta el bloque base del caret");
  assert.match(arrowBase, /border-block-end-width:\s*0/);
  assert.match(list, /--m3-list-shape-hover:\s*var\(--md-sys-shape-corner-medium\)/);
  assert.match(list, /--m3-list-shape-active:\s*var\(--md-sys-shape-corner-large\)/);
  assert.match(
    list,
    /:is\(a, button\)\.m3-list__row:hover[^{]*\{[^}]*border-radius:\s*var\(--m3-list-shape-hover\)/s,
  );
  assert.match(
    timePicker,
    /\.m3-time-picker\s*\{[^}]*background:\s*var\(--md-sys-color-surface-container-high\)/s,
  );
  assert.match(
    tooltip,
    /\.m3-tooltip\s*\{[^}]*--m3-tooltip-arrow-color:\s*var\(--md-sys-color-inverse-surface\)/s,
  );
  assert.match(tooltipPreview, /m3-tooltip--arrow/);
});

test("el roving de la lista mueve con flechas, Home y End", () => {
  assert.equal(nextListIndex(0, "ArrowDown", 3), 1);
  assert.equal(nextListIndex(2, "ArrowDown", 3), 0);
  assert.equal(nextListIndex(0, "ArrowUp", 3), 2);
  assert.equal(nextListIndex(1, "Home", 3), 0);
  assert.equal(nextListIndex(1, "End", 3), 2);
  assert.equal(nextListIndex(0, "ArrowRight", 3), 1);
  assert.equal(nextListIndex(0, "ArrowRight", 3, true), 2);
  assert.equal(nextListIndex(0, "ArrowLeft", 3, true), 1);
  assert.equal(nextListIndex(0, "Tab", 3), null);
  assert.equal(nextListIndex(0, "ArrowDown", 0), null);
  assert.equal(initialIndex([false, true, false]), 1);
  assert.equal(initialIndex([false, false]), 0);
  assert.equal(initialIndex([]), 0);
});

test("la lista actualiza radio, option y checkbox", () => {
  const radios = [
    { role: "radio", checked: true },
    { role: "radio", checked: false },
    { role: "radio", checked: false },
  ];
  assert.deepEqual(selectionChanges(radios, 1), [
    [0, false],
    [1, true],
    [2, false],
  ]);
  const options = [
    { role: "option", checked: false },
    { role: "option", checked: false },
  ];
  assert.deepEqual(selectionChanges(options, 1), [
    [0, false],
    [1, true],
  ]);
  const checks = [
    { role: "checkbox", checked: false },
    { role: "checkbox", checked: true },
  ];
  assert.deepEqual(selectionChanges(checks, 0), [[0, true]]);
  assert.deepEqual(selectionChanges(checks, 1), [[1, false]]);
  assert.deepEqual(selectionChanges([{ role: null, checked: false }], 0), []);
  assert.match(
    readFileSync(
      new URL("../src/behaviors/list.js", import.meta.url),
      "utf8",
    ),
    /if \(!roving\) return;/,
  );
  assert.match(
    readFileSync(
      new URL("../src/behaviors/list.js", import.meta.url),
      "utf8",
    ),
    /aria-disabled/,
  );
});
