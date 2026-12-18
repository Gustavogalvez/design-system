import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const css = read("src/components/menu.css");
const preview = read("preview/menu.html");
const behavior = read("src/behaviors/menu.js");
const types = read("src/behaviors/menu.d.ts");

test("menú: el ítem seleccionado morpha la forma con el token de 8 dp", () => {
  assert.match(
    css,
    /--m3-menu-item-selected-shape:\s*var\(--md-sys-shape-corner-small\)/,
  );
  assert.match(
    css,
    /\.m3-menu__item\s*\{[\s\S]*?border-radius var\(--md-sys-motion-spatial-fast\)/,
  );
  assert.match(
    css,
    /\.m3-menu__item\[aria-checked="true"\],\s*\.m3-menu__item--selected\s*\{[^}]*border-radius:\s*var\(--m3-menu-item-selected-shape\)/,
  );
});

test("menú: la variante vibrant usa el mapeo tertiary-container/tertiary", () => {
  const vibrant = css.match(/\.m3-menu--vibrant\s*\{([^}]*)\}/)?.[1];
  assert.ok(vibrant, "falta el bloque .m3-menu--vibrant");
  assert.match(
    vibrant,
    /--m3-menu-container-color:\s*var\(--md-sys-color-tertiary-container\)/,
  );
  assert.match(
    vibrant,
    /--m3-menu-label-color:\s*var\(--md-sys-color-on-tertiary-container\)/,
  );
  assert.match(
    vibrant,
    /--m3-menu-selected-container-color:\s*var\(--md-sys-color-tertiary\)/,
  );
  assert.match(
    vibrant,
    /--m3-menu-selected-label-color:\s*var\(--md-sys-color-on-tertiary\)/,
  );
  assert.match(
    css,
    /\.m3-menu__item\[aria-checked="true"\],\s*\.m3-menu__item--selected\s*\{[^}]*background:\s*var\(--m3-menu-selected-container-color\)[^}]*color:\s*var\(--m3-menu-selected-label-color\)/,
  );
});

test("menú: estado activo del ítem con submenú y contenedor padre inactivo", () => {
  assert.match(
    css,
    /\.m3-menu__item\[aria-expanded="true"\]::before\s*\{[^}]*opacity:\s*var\(--state-hover\)/,
  );
  assert.match(
    css,
    /\.m3-menu\[data-m3-menu-submenu-open\]\s*\{[^}]*border-radius:\s*var\(--m3-menu-container-inactive-shape\)/,
  );
  assert.match(
    css,
    /--m3-menu-container-active-shape:\s*var\(--md-sys-shape-corner-large\)/,
  );
  assert.match(
    css,
    /--m3-menu-container-inactive-shape:\s*var\(--md-sys-shape-corner-medium\)/,
  );
});

test("menú: gap de grupo y grupo exponen tokens M3 sin ganar foco", () => {
  assert.match(css, /--m3-menu-group-gap:\s*var\(--space-0-5\)/);
  assert.match(css, /--m3-menu-group-padding:\s*var\(--space-0-5\)/);
  assert.match(
    css,
    /\.m3-menu__gap\s*\{[^}]*block-size:\s*calc\([\s\S]*?--m3-menu-group-gap[\s\S]*?--m3-menu-group-padding/,
  );
  assert.match(css, /\.m3-menu__group\s*\{[^}]*border-radius:\s*var\(--m3-menu-group-shape\)/);
});

test("menú: disparador expandido conserva pressed y el campo gira la flecha", () => {
  assert.match(
    css,
    /\.m3-menu__trigger\[aria-expanded="true"\]:not\(:disabled\)::before\s*\{[^}]*opacity:\s*var\(--state-pressed\)/,
  );
  assert.match(
    css,
    /\.m3-menu__field\[aria-expanded="true"\]\s*\{[^}]*border-color:\s*var\(--md-sys-color-on-surface\)/,
  );
  assert.match(
    css,
    /\.m3-menu__field\[aria-expanded="true"\]\s+\.m3-icon\s*\{[^}]*transform:\s*rotate\(180deg\)/,
  );
});

test("menú: iconos directos miden 20 px y el chevron de submenú se espeja en RTL", () => {
  assert.match(
    css,
    /\.m3-menu__leading\.m3-icon,\s*\.m3-menu__trailing\.m3-icon\s*\{[^}]*font-size:\s*var\(--m3-menu-icon-size\)/,
  );
  assert.match(
    css,
    /:dir\(rtl\)\s+\.m3-menu__item\[aria-haspopup="menu"\][^{]*\{[^}]*scaleX\(-1\)/,
  );
});

test("menú: forced-colors conserva foco de 3 px y selección Highlight", () => {
  const forced = css.match(/@media \(forced-colors: active\)\s*\{([\s\S]*?)\n\}/)?.[1];
  assert.ok(forced, "falta el bloque forced-colors");
  assert.match(forced, /\.m3-menu__item:focus-visible\s*\{[^}]*outline:\s*3px solid CanvasText/);
  assert.match(
    forced,
    /\.m3-menu__item\[aria-checked="true"\]([\s\S]*?)\{[^}]*outline:\s*3px solid Highlight/,
  );
});

test("preview: demuestra vibrant, gap y mantiene las secciones del TOC", () => {
  assert.match(preview, /class="m3-menu m3-menu--vibrant/);
  assert.match(preview, /class="m3-menu__gap"/);
  const wide = [...preview.matchAll(/<section class="wide"[^>]*>[\s\S]*?<h2[^>]*>([^<]+)<\/h2>/g)];
  assert.deepEqual(
    wide.map((match) => match[1].trim()),
    ["320 px", "Paridad con el kit"],
  );
});

test("behavior: el submenú abierto marca el contenedor padre como inactivo", () => {
  assert.match(behavior, /data-m3-menu-submenu-open/);
  assert.match(behavior, /setAttribute\("data-m3-menu-submenu-open"/);
  assert.match(behavior, /removeAttribute\("data-m3-menu-submenu-open"/);
});

test("behavior: recoloca en scroll/resize y retira los listeners al cerrar", () => {
  assert.match(behavior, /addEventListener\("scroll",\s*onViewportChange,\s*true\)/);
  assert.match(behavior, /removeEventListener\("scroll",\s*onViewportChange,\s*true\)/);
  assert.match(behavior, /addEventListener\("resize",\s*onViewportChange\)/);
  assert.match(behavior, /removeEventListener\("resize",\s*onViewportChange\)/);
});

test("behavior: el registro global usa WeakRef y declara parent en tipos", () => {
  assert.match(behavior, /new WeakRef\(/);
  assert.match(behavior, /\.deref\(\)/);
  assert.match(types, /readonly parent: MenuController \| null/);
});

test("behavior: abrir de nuevo un submenú ya abierto mueve el foco al hijo", () => {
  assert.match(
    behavior,
    /if \(open\) \{\s*if \(focus\) focusItem\(focusLast \? "last" : 0\);\s*return;\s*\}/,
  );
});
