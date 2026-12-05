import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  applyCheckedChanges,
  checkedChanges,
  closesOnSelect,
} from "../src/behaviors/_menu-selection.js";

const component = (name) =>
  readFileSync(new URL(`../src/components/${name}.css`, import.meta.url), "utf8");
const preview = (name) =>
  readFileSync(new URL(`../preview/${name}`, import.meta.url), "utf8");
const behavior = (name) =>
  readFileSync(new URL(`../src/behaviors/${name}.js`, import.meta.url), "utf8");

const chip = component("chip");
const menu = component("menu");
const menuJs = behavior("menu");
const chipPreview = preview("chip.html");
const menuPreview = preview("menu.html");

const morphBlock = chip.match(
  /\.m3-chip--morph:not\(\.m3-chip--input\)\s*\{([^}]*)\}/s,
)?.[1];

test("el chip base conserva el radio 8 del kit", () => {
  assert.match(
    chip,
    /\.m3-chip\s*\{[^}]*--m3-chip-radius:\s*var\(--md-sys-shape-corner-small\)/s,
  );
});

test("el chip morph usa 12 / 8 / 16 px para que el radio interpole", () => {
  assert.ok(morphBlock, "falta el bloque del morph");
  assert.match(morphBlock, /--m3-chip-radius:\s*var\(--md-sys-shape-corner-medium\)/);
  assert.match(
    morphBlock,
    /--m3-chip-pressed-radius:\s*var\(--md-sys-shape-corner-small\)/,
  );
  assert.match(
    morphBlock,
    /--m3-chip-selected-radius:\s*calc\(var\(--m3-chip-height\) \/ 2\)/,
  );
  assert.doesNotMatch(morphBlock, /transition:\s*none/);
  assert.match(
    chip,
    /border-radius[^;]*var\(--md-sys-motion-spatial-fast\)/,
  );
});

test("ninguna regla del morph desactiva la transición", () => {
  const rules = [...chip.matchAll(/([^{}]*\.m3-chip--morph[^{}]*)\{([^}]*)\}/g)];
  assert.ok(rules.length >= 3);
  for (const [, selector, body] of rules) {
    assert.doesNotMatch(body, /transition:\s*none/, selector);
  }
});

test("el morph excluye input y respeta clase y atributos aria", () => {
  const selected = chip.match(
    /\.m3-chip--morph:not\(\.m3-chip--input\):is\([\s\S]*?\)\s*\{([^}]*)\}/,
  );
  assert.ok(selected, "falta la regla de seleccionado");
  assert.match(selected[0], /:not\(\.m3-chip--input\)/);
  assert.match(selected[0], /\.m3-chip--selected/);
  assert.match(selected[0], /\[aria-pressed="true"\]/);
  assert.match(selected[0], /\[aria-selected="true"\]/);
  assert.match(selected[1], /border-radius:\s*var\(--m3-chip-selected-radius\)/);

  const active = chip.match(
    /\.m3-chip--morph:not\(\.m3-chip--input\):active:not\(:disabled\)\s*\{([^}]*)\}/,
  );
  assert.ok(active, "falta la regla de pulsado");
  assert.match(active[1], /border-radius:\s*var\(--m3-chip-pressed-radius\)/);
  assert.ok(
    chip.indexOf(active[0]) > chip.indexOf(selected[0]),
    "pulsado debe ir después de seleccionado para ganar la cascada",
  );
});

test("la preview de chip demuestra el morph con estado accesible", () => {
  const section = chipPreview.match(/id="morph"[\s\S]*?<\/section>/)?.[0];
  assert.ok(section, "falta la sección de morph");
  assert.match(section, /m3-chip--morph/);
  assert.match(
    section,
    /m3-chip--morph m3-chip--selected[\s\S]{0,160}aria-pressed="true"/,
  );
  assert.match(section, /aria-pressed="false"/);
});

test("la política de selección del menú cubre single, multiple y roles", () => {
  const base = [
    { role: "menuitemradio", checked: false },
    { role: "menuitemradio", checked: false },
    { role: "menuitemradio", checked: false },
  ];
  assert.deepEqual(checkedChanges(base, 1, "single"), [
    [0, false],
    [1, true],
    [2, false],
  ]);
  assert.deepEqual(checkedChanges(base, 2, "single"), [
    [0, false],
    [1, false],
    [2, true],
  ]);

  const mixed = [
    { role: "menuitemradio", checked: true },
    { role: "menuitemcheckbox", checked: false },
  ];
  assert.deepEqual(checkedChanges(mixed, 1, "single"), [[1, true]]);

  const checks = [
    { role: "menuitemcheckbox", checked: false },
    { role: "menuitemcheckbox", checked: false },
  ];
  assert.deepEqual(checkedChanges(checks, 1, "multiple"), [[1, true]]);
  assert.deepEqual(
    checkedChanges([{ role: "menuitemcheckbox", checked: true }], 0, "multiple"),
    [[0, false]],
  );
  assert.deepEqual(checkedChanges(base, 1, "multiple"), []);
  assert.deepEqual(
    checkedChanges([{ role: "menuitem", checked: false }], 0, "single"),
    [],
  );
  assert.deepEqual(checkedChanges([], 0, "single"), []);
  assert.deepEqual(checkedChanges(base, 99, "single"), []);
});

test("single cierra el menú y multiple permanece abierto", () => {
  assert.equal(closesOnSelect("multiple"), false);
  assert.equal(closesOnSelect("single"), true);
  assert.equal(closesOnSelect(undefined), true);
});

test("los cambios de checked se aplican a los ítems", () => {
  const items = Array.from({ length: 3 }, () => ({
    value: null,
    setAttribute(name, value) {
      if (name === "aria-checked") this.value = value;
    },
  }));
  applyCheckedChanges(items, [[0, "false"], [2, "true"]]);
  assert.deepEqual(items.map((item) => item.value), ["false", null, "true"]);
  applyCheckedChanges([], [[0, true]]);
});

test("menu.js cablea la política, emite el evento y pinta el check", () => {
  const code = menuJs
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "");
  assert.match(code, /checkedChanges\(/);
  assert.match(code, /applyCheckedChanges\(items, changes\)/);
  assert.match(code, /closesOnSelect\(/);
  assert.match(
    code,
    /if \(!closesOnSelect\(mode\)\) \{[\s\S]*?item\.focus\(\);[\s\S]*?return;[\s\S]*?\}/,
  );
  assert.match(code, /new CustomEvent\("m3-menu-select"/);
  assert.match(
    menu,
    /\.m3-menu__item\[aria-checked="true"\][\s\S]{0,120}\{[^}]*visibility:\s*visible/,
  );
  assert.match(menu, /tertiary-container/);
});

test("la preview de menú demuestra single y multiple", () => {
  assert.match(menuPreview, /data-m3-menu-select="single"/);
  assert.match(menuPreview, /data-m3-menu-select="multiple"/);
  assert.match(menuPreview, /role="menuitemradio"/);
  assert.match(menuPreview, /role="menuitemcheckbox"/);
  assert.match(menuPreview, /aria-checked="true"/);
});
