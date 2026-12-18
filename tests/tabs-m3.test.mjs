import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const tabs = read("src/components/tabs.css");
const behavior = read("src/behaviors/tabs.js");
const types = read("src/behaviors/tabs.d.ts");

test("Tabs: indicador primario con longitud mínima de 24 dp", () => {
  assert.match(tabs, /--m3-tabs-indicator-min-size:\s*24px/);
  const baseRule =
    tabs.match(/(?:^|\n)\.m3-tabs__indicator\s*\{([^}]*)\}/s)?.[1] ?? "";
  assert.match(
    baseRule,
    /inline-size:\s*max\(\s*var\(--m3-tabs-indicator-min-size\),\s*calc\(100% - var\(--m3-tabs-indicator-inset\) - var\(--m3-tabs-indicator-inset\)\)\s*\)/s,
  );
  // Centrado real con justify-self (no insets con márgenes automáticos).
  assert.match(baseRule, /justify-self:\s*center;/);
  assert.doesNotMatch(baseRule, /inset-inline:\s*0;/);
});

test("Tabs: indicador primario incluye el badge en línea", () => {
  assert.match(
    tabs,
    /\.m3-tabs:not\(\.m3-tabs--secondary\)\s+\.m3-tabs__tab:has\(> \.m3-badge\)\s+\.m3-tabs__indicator\s*\{[^}]*grid-column:\s*1 \/ -1;/s,
  );
  // Con icono apilado, el badge en línea se coloca junto a la etiqueta, no
  // encima del icono.
  assert.match(
    tabs,
    /\.m3-tabs:not\(\.m3-tabs--secondary\)\s+\.m3-tabs__tab:has\(\.m3-tabs__icon\):has\(\.m3-tabs__label\):has\(> \.m3-badge\)\s*\{[^}]*grid-template-columns:\s*auto auto;/s,
  );
  assert.match(
    tabs,
    /:has\(\.m3-tabs__icon\):has\(\.m3-tabs__label\):has\(> \.m3-badge\)\s*>\s*\.m3-badge\s*\{[^}]*grid-column:\s*2;[^}]*grid-row:\s*2;/s,
  );
});

test("Tabs: badge de punto conserva 6 × 6", () => {
  assert.match(
    tabs,
    /\.m3-tabs \.m3-badge--dot\s*\{[^}]*min-block-size:\s*6px;[^}]*min-inline-size:\s*6px;/s,
  );
});

test("Tabs: capas de estado por rol y por variante", () => {
  // Secundaria activa: capa on-surface (no primary), como pide M3.
  assert.match(
    tabs,
    /\.m3-tabs--secondary\s+\.m3-tabs__tab\[aria-selected="true"\]::before\s*\{[^}]*background:\s*var\(--md-sys-color-on-surface\)/s,
  );
  // Secundaria: el contenido pasa a on-surface en hover/foco/pulsado.
  assert.match(
    tabs,
    /\.m3-tabs--secondary\s+\.m3-tabs__tab:hover:[^{]*\{[^}]*color:\s*var\(--md-sys-color-on-surface\)/s,
  );
  assert.match(
    tabs,
    /\.m3-tabs--secondary\s+\.m3-tabs__tab:focus-visible:[^{]*\{[^}]*color:\s*var\(--md-sys-color-on-surface\)/s,
  );
  assert.match(
    tabs,
    /\.m3-tabs--secondary\s+\.m3-tabs__tab:active:[^{]*\{[^}]*color:\s*var\(--md-sys-color-on-surface\)/s,
  );
  // Primaria inactiva: on-surface en hover/foco/pulsado.
  assert.match(
    tabs,
    /\.m3-tabs:not\(\.m3-tabs--secondary\)\s+\.m3-tabs__tab:not\(\[aria-selected="true"\]\):hover[^{]*\{[^}]*color:\s*var\(--md-sys-color-on-surface\)/s,
  );
  assert.match(
    tabs,
    /\.m3-tabs:not\(\.m3-tabs--secondary\)\s+\.m3-tabs__tab:not\(\[aria-selected="true"\]\):focus-visible[^{]*\{[^}]*color:\s*var\(--md-sys-color-on-surface\)/s,
  );
  assert.match(
    tabs,
    /\.m3-tabs:not\(\.m3-tabs--secondary\)\s+\.m3-tabs__tab:not\(\[aria-selected="true"\]\):active[^{]*\{[^}]*color:\s*var\(--md-sys-color-on-surface\)/s,
  );
});

test("Tabs: hover < foco < pulsado y estados excluyen deshabilitado", () => {
  const hover = tabs.indexOf(".m3-tabs__tab:hover:not(:disabled)");
  const focus = tabs.indexOf(
    ".m3-tabs .m3-tabs__tab:focus-visible:not(:disabled):not([aria-disabled=\"true\"])::before",
  );
  const pressed = tabs.indexOf(
    ".m3-tabs .m3-tabs__tab:active:not(:disabled):not([aria-disabled=\"true\"])::before",
  );
  assert.ok(hover > -1, "falta la regla hover");
  assert.ok(focus > hover, "foco debe ir después de hover y con guardas");
  assert.ok(pressed > focus, "pulsado debe ir después de foco");
  assert.match(
    tabs,
    /\.m3-tabs \.m3-tabs__tab:focus-visible:not\(:disabled\):not\(\[aria-disabled="true"\]\)::before\s*\{[^}]*opacity:\s*var\(--state-focus\)/s,
  );
  assert.match(
    tabs,
    /\.m3-tabs \.m3-tabs__tab:active:not\(:disabled\):not\(\[aria-disabled="true"\]\)::before\s*\{[^}]*opacity:\s*var\(--state-pressed\)/s,
  );
  // Hover solo en punteros finos (no se queda pegado tras un toque).
  assert.match(tabs, /@media \(hover: hover\) and \(pointer: fine\)/);
  // Extensión disabled: sin cursor de mano ni estados de capa.
  assert.match(
    tabs,
    /\.m3-tabs__tab:disabled,\s*\.m3-tabs__tab\[aria-disabled="true"\]\s*\{[^}]*cursor:\s*default/s,
  );
});

test("Tabs: reduced-motion apaga también el spring del indicador", () => {
  const block = tabs.slice(tabs.lastIndexOf("@media (prefers-reduced-motion: reduce)"));
  assert.match(block, /\.m3-tabs__indicator::before/);
  assert.match(block, /animation:\s*none/);
});

test("Tabs: forced-colors conserva 48/64 sin borde que sume altura", () => {
  const block = tabs.slice(tabs.lastIndexOf("@media (forced-colors: active)"));
  assert.doesNotMatch(block, /border-block-end:\s*1px solid CanvasText/);
  assert.match(block, /forced-color-adjust:\s*none/);
  assert.match(block, /box-shadow:\s*inset 0 -1px 0 CanvasText/);
  assert.match(block, /\.m3-tabs__list\s*\{[^}]*forced-color-adjust:\s*auto/s);
  // Foco dentro del borde también en alto contraste.
  assert.match(block, /outline-offset:\s*-3px/);
});

test("Tabs: prefers-contrast mantiene el anillo dentro de la pestaña", () => {
  assert.match(
    tabs,
    /@media \(prefers-contrast: more\)\s*\{[\s\S]*?\.m3-tabs__tab:focus-visible,\s*\.m3-tabs__scroller:focus-visible\s*\{[^}]*outline-offset:\s*-4px !important/s,
  );
});

test("Tabs behavior: cada tablist solo posee sus pestañas directas", () => {
  assert.match(behavior, /function ownedTabs\(tablist\)/);
  assert.match(behavior, /closest\('\[role="tablist"\]'\) === tablist/);
  assert.match(behavior, /ownedTabs\(tablist\)/);
});

test("Tabs behavior: swipe de paneles opt-in documentado en tipos", () => {
  assert.match(types, /swipe\?: boolean/);
  assert.match(behavior, /swipe\s*=\s*false/);
  assert.match(behavior, /m3-tabs--swipe/);
  assert.match(
    tabs,
    /\.m3-tabs--swipe\s*>\s*\.m3-tabs__panel\s*\{[^}]*touch-action:\s*pan-y/s,
  );
});
