import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const strip = (source) =>
  source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");

function blockOf(source, selector) {
  const start = source.indexOf(selector);
  assert.notEqual(start, -1, `falta ${selector}`);
  const open = source.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === "{") depth += 1;
    if (source[i] === "}") depth -= 1;
    if (depth === 0) return source.slice(open + 1, i);
  }
  throw new Error(`bloque sin cierre: ${selector}`);
}

function pxVar(block, name) {
  const match = block.match(new RegExp(`${name}:\\s*([0-9.]+)px`));
  assert.ok(match, `falta ${name}`);
  return Number(match[1]);
}

const toolbar = read("src/components/toolbar.css");
const css = strip(toolbar);
const iconButton = strip(read("src/components/icon-button.css"));
const tokens = strip(read("src/tokens.css"));
const preview = read("preview/toolbar.html");
const behavior = strip(read("src/behaviors/toolbar.js"));

test("los módulos públicos de behavior tienen declaración .d.ts y _shared declara sus helpers", async () => {
  const { readdirSync } = await import("node:fs");
  const dir = new URL("../src/behaviors/", import.meta.url);
  const files = readdirSync(dir);
  const js = files
    .filter((file) => file.endsWith(".js"))
    .map((file) => file.slice(0, -3));
  const dts = files
    .filter((file) => file.endsWith(".d.ts"))
    .map((file) => file.slice(0, -5));
  const publicJs = js.filter((name) => !name.startsWith("_"));
  assert.equal(publicJs.length, 26);
  for (const name of publicJs) {
    assert.ok(dts.includes(name), `falta src/behaviors/${name}.d.ts`);
  }
  const read = async (name) =>
    (await import("node:fs/promises")).readFile(
      new URL(`../src/behaviors/${name}`, import.meta.url),
      "utf8",
    );
  const shared = await read("_shared.d.ts");
  for (const helper of [
    "retainInert",
    "releaseInert",
    "inertBackground",
    "releaseBackground",
    "pushLayer",
    "popLayer",
    "isTopLayer",
  ]) {
    assert.match(shared, new RegExp(`export function ${helper}\\(`));
  }
  const fabMenu = await read("fab-menu.d.ts");
  assert.match(fabMenu, /readonly trigger: HTMLElement/);
  assert.match(fabMenu, /readonly list: HTMLElement/);
  const snackbar = await read("snackbar.d.ts");
  assert.match(snackbar, /export interface Snackbar\s*\{/);
  assert.doesNotMatch(snackbar, /export class Snackbar/);
  for (const token of [
    "interface SnackbarEntry",
    "interface SnackbarOptions",
    "show(entry",
    "replace(entry",
    "focus(): boolean",
    "initSnackbar",
    "initAllSnackbars",
  ]) {
    assert.ok(snackbar.includes(token), `snackbar.d.ts sin ${token}`);
  }
});

test("toolbar selecciona el toggle con contenedor tonal M3 en standard y vibrant", async () => {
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
  assert.doesNotMatch(
    toolbar,
    /no hay token de radio/,
    "el comentario de la docked debe reflejar --m3-toolbar-radius",
  );
});

test("--narrow deriva el margen del inset real y deja 4 px entre targets en todas las tallas", () => {
  const rule = blockOf(css, ".m3-toolbar__action.m3-icon-button--narrow");
  assert.match(
    rule,
    /margin-inline:\s*calc\(\s*-1\s*\*\s*var\(--m3-icon-button-target-inset-inline\)\s*\)/,
  );
  assert.doesNotMatch(rule, /--space-2/);

  const base = blockOf(iconButton, ".m3-icon-button {");
  const target = pxVar(base, "--m3-icon-button-target-size");
  const gap = pxVar(tokens, "--space-1");
  const variants = {
    sm: base,
    xs: blockOf(iconButton, ".m3-icon-button--xs {"),
    md: blockOf(iconButton, ".m3-icon-button--md {"),
    lg: blockOf(iconButton, ".m3-icon-button--lg {"),
    xl: blockOf(iconButton, ".m3-icon-button--xl {"),
  };

  const margins = {};
  for (const [name, block] of Object.entries(variants)) {
    const narrow = pxVar(block, "--m3-icon-button-narrow");
    const inset = (narrow - Math.max(target, narrow)) / 2;
    const marginInline = -inset || 0;
    const overhang = Math.max(0, -inset);
    const targetGap = 2 * marginInline + gap - 2 * overhang;
    margins[name] = marginInline;
    assert.equal(
      targetGap,
      gap,
      `--${name} --narrow deforma el hueco entre targets: ${targetGap}`,
    );
    assert.ok(
      marginInline >= 0,
      `--${name} --narrow no puede tener margen negativo`,
    );
  }
  assert.deepEqual(margins, { sm: 8, xs: 10, md: 0, lg: 0, xl: 0 });
});

test("--xs amplía el margen en ambos ejes para conservar targets de 48", () => {
  const rule = blockOf(css, ".m3-toolbar__action.m3-icon-button--xs");
  assert.match(rule, /margin:\s*var\(--space-2\)/);
  const base = blockOf(iconButton, ".m3-icon-button {");
  const xs = blockOf(iconButton, ".m3-icon-button--xs {");
  const target = pxVar(base, "--m3-icon-button-target-size");
  const box = pxVar(xs, "--md-comp-icon-button-size");
  const margin = pxVar(tokens, "--space-2");
  const gap = pxVar(tokens, "--space-1");
  const overhang = Math.max(0, (target - box) / 2);
  const targetGap = 2 * margin + gap - 2 * overhang;
  assert.equal(targetGap, gap);
});

test("el ancla de overflow lleva el mismo margen que una acción y reserva 48", () => {
  assert.match(
    css,
    /\.m3-toolbar__overflow\s*\{[^}]*flex:\s*none[^}]*margin:\s*var\(--space-1\)/s,
  );
  assert.match(behavior, /const OVERFLOW_BOX = 40;/);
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
  assert.doesNotMatch(behavior, /parentContent/);
  assert.match(behavior, /item\.hidden = state\.hidden/);
  assert.match(behavior, /item\.classList\.remove\(OVERFLOWED\)/);
  assert.match(behavior, /item\.setAttribute\("tabindex", state\.tabIndex\)/);
});

test("la preview demuestra selección tonal, docked redondeada y anchos", () => {
  assert.match(preview, /--m3-toolbar-radius:\s*var\(--md-sys-shape-corner-full\)/);
  assert.match(preview, /m3-icon-button--narrow m3-toolbar__action/);
  assert.match(preview, /m3-icon-button--xs m3-toolbar__action/);
  assert.match(preview, /secondary-container/);
  assert.match(preview, /surface-container/);
  assert.match(preview, /inset real\s+del target/);
});

test("toolbar ignora atajos con Alt/Ctrl/Meta para no secuestrar el navegador", () => {
  assert.match(
    behavior,
    /if \(event\.defaultPrevented \|\| event\.altKey \|\| event\.ctrlKey \|\| event\.metaKey\)/,
  );
});
