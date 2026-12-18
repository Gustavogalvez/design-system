import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");

const fabRaw = read("src/components/fab.css");
const fab = stripComments(fabRaw);
const extendedFab = stripComments(read("src/components/extended-fab.css"));
const fabMenu = stripComments(read("src/components/fab-menu.css"));
const fabMenuRaw = read("src/components/fab-menu.css");
const fabMenuJs = read("src/behaviors/fab-menu.js");
const fabMenuDts = read("src/behaviors/fab-menu.d.ts");
const fabPreview = read("preview/fab.html");
const extendedFabPreview = read("preview/extended-fab.html");
const fabMenuPreview = read("preview/fab-menu.html");

const cssBlock = (css, selector) => {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return css.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`, "s"))?.[1];
};

test("FAB: comentario vigente, forced-colors explícito y disabled sin fundido", () => {
  assert.match(
    fabRaw,
    /design-system-docs\/components\/floating-action-button\.md/,
  );
  assert.doesNotMatch(fabRaw, /docs\/fab\.md/);

  const forced = fab.match(
    /@media \(forced-colors: active\)\s*\{([\s\S]*)\}\s*$/,
  )?.[1];
  assert.ok(forced, "falta el bloque forced-colors del FAB");
  assert.match(forced, /background:\s*ButtonFace/);
  assert.match(forced, /color:\s*ButtonText/);
  assert.match(forced, /\.m3-fab::before\s*\{[^}]*display:\s*none/s);
  assert.match(forced, /outline-color:\s*Highlight/);
  assert.match(
    fab,
    /\.m3-fab:disabled::before\s*\{[^}]*transition:\s*none/s,
  );
});

test("FAB: la preview integra el tooltip con aria-describedby", () => {
  assert.match(
    fabPreview,
    /class="m3-tooltip-anchor"[\s\S]*?<button[\s\S]*?class="m3-fab[^"]*"[\s\S]*?aria-describedby="[^"]+"[\s\S]*?<span class="m3-tooltip" role="tooltip"/,
  );
});

test("Extended FAB: foco on-surface, disabled coherente y forced-colors", () => {
  const focus = cssBlock(extendedFab, ".m3-extended-fab:focus-visible:not(:disabled)");
  assert.ok(focus, "falta el foco visible no deshabilitado");
  assert.match(focus, /outline:\s*3px solid var\(--md-sys-color-on-surface\)/);
  assert.match(focus, /outline-offset:\s*2px/);

  const disabled = cssBlock(extendedFab, ".m3-extended-fab:disabled");
  assert.ok(disabled);
  assert.match(disabled, /transition:\s*none/);
  assert.match(
    extendedFab,
    /\.m3-extended-fab:disabled::before\s*\{[^}]*opacity:\s*0/s,
  );
  assert.match(
    extendedFab,
    /\.m3-extended-fab:focus-visible:not\(:disabled\)::before\s*\{[^}]*opacity:\s*var\(--state-focus\)/s,
  );

  const forced = extendedFab.match(
    /@media \(forced-colors: active\)\s*\{([\s\S]*?)\n\}/,
  )?.[1];
  assert.ok(forced, "falta el bloque forced-colors del extended FAB");
  assert.match(forced, /background:\s*ButtonFace/);
  assert.match(forced, /color:\s*ButtonText/);
  assert.match(forced, /\.m3-extended-fab::before\s*\{[^}]*display:\s*none/s);
  assert.match(forced, /\.m3-extended-fab:disabled\s*\{[^}]*color:\s*GrayText/s);
  assert.match(forced, /outline-color:\s*Highlight/);

  assert.match(
    extendedFab,
    /\.m3-extended-fab__icon--mirror:dir\(rtl\),\s*\[dir="rtl"\]\s+\.m3-extended-fab__icon--mirror\s*\{[^}]*transform:\s*scaleX\(-1\)/s,
  );
});

test("Extended FAB: la preview enseña foco on-surface y espejo RTL", () => {
  assert.match(
    extendedFabPreview,
    /\.demo-focus\s*\{[^}]*outline:\s*3px solid var\(--md-sys-color-on-surface\)/s,
  );
  assert.match(
    extendedFabPreview,
    /m3-icon m3-extended-fab__icon m3-extended-fab__icon--mirror/,
  );
});

test("FAB menu: ítems con Title Medium e icono de cierre relleno con opsz 20", () => {
  const item = cssBlock(fabMenu, ".m3-fab-menu__item");
  assert.ok(item, "falta el bloque del ítem");
  assert.match(item, /--md-sys-typescale-title-medium-size/);
  assert.match(item, /--md-sys-typescale-title-medium-line/);
  assert.match(item, /--md-sys-typescale-title-medium-tracking/);
  assert.match(item, /--md-sys-typescale-title-medium-weight/);
  assert.doesNotMatch(item, /label-large/);

  const triggerIcon = cssBlock(fabMenu, ".m3-fab-menu__trigger-icon");
  assert.ok(triggerIcon, "falta el bloque del icono del disparador");
  assert.match(triggerIcon, /font-size:\s*20px/);
  assert.match(triggerIcon, /font-variation-settings:[^;]*"FILL"\s+1/);
  assert.match(triggerIcon, /font-variation-settings:[^;]*"GRAD"\s+var\(--m3-icon-grade,\s*0\)/);
  assert.match(triggerIcon, /"opsz"\s+20/);
  assert.match(fabMenuPreview, /Title Medium/i);
});

test("FAB menu: aria-disabled espeja el estilo de disabled en ítem y disparador", () => {
  const itemDisabled = cssBlock(fabMenu, ".m3-fab-menu__item:disabled");
  const itemAriaDisabled = cssBlock(
    fabMenu,
    '.m3-fab-menu__item[aria-disabled="true"]',
  );
  assert.ok(itemDisabled);
  assert.ok(itemAriaDisabled, "falta el estilo de ítem aria-disabled");
  assert.match(itemAriaDisabled, /--m3-fab-menu-state-opacity:\s*0/);
  assert.match(itemAriaDisabled, /color-mix\([\s\S]*?38%[\s\S]*?transparent/s);
  assert.match(itemAriaDisabled, /cursor:\s*not-allowed/);

  const itemAriaStates = cssBlock(
    fabMenu,
    '.m3-fab-menu__item[aria-disabled="true"]:is(:hover, :focus-visible, :active)',
  );
  assert.ok(itemAriaStates, "faltan los estados neutralizados del ítem aria-disabled");
  assert.match(itemAriaStates, /--m3-fab-menu-state-opacity:\s*0/);
  assert.match(itemAriaStates, /elevation-level-0/);

  const triggerAriaDisabled = cssBlock(
    fabMenu,
    '.m3-fab-menu__trigger[aria-disabled="true"]',
  );
  assert.ok(triggerAriaDisabled, "falta el estilo de disparador aria-disabled");
  assert.match(triggerAriaDisabled, /--m3-fab-menu-state-opacity:\s*0/);
  assert.match(triggerAriaDisabled, /elevation-level-0/);
  assert.match(triggerAriaDisabled, /12%/);
  assert.match(triggerAriaDisabled, /38%/);

  const forced = fabMenu.match(
    /@media \(forced-colors: active\)\s*\{([\s\S]*)\}\s*$/,
  )?.[1];
  assert.ok(forced, "falta el bloque forced-colors del FAB menu");
  assert.match(
    forced,
    /\.m3-fab-menu__item\[aria-disabled="true"\]\s*\{[^}]*border-color:\s*GrayText[^}]*color:\s*GrayText/s,
  );
  assert.match(
    forced,
    /\.m3-fab-menu__trigger\[aria-disabled="true"\]\s*\{[^}]*border-color:\s*GrayText[^}]*color:\s*GrayText/s,
  );
});

test("FAB menu: anclaje con FAB mediano/grande, safe area y alto disponible", () => {
  assert.match(fabMenu, /--m3-fab-menu-fab-size:\s*56px/);
  assert.match(
    fabMenu,
    /--m3-fab-menu-fab-offset:\s*calc\(var\(--m3-fab-menu-fab-size\) - 56px\)/,
  );
  assert.match(
    fabMenu,
    /\.m3-fab-menu--fab-medium\s*\{[^}]*--m3-fab-menu-fab-size:\s*80px/s,
  );
  assert.match(
    fabMenu,
    /\.m3-fab-menu--fab-large\s*\{[^}]*--m3-fab-menu-fab-size:\s*96px/s,
  );
  assert.match(fabMenu, /--m3-fab-menu-safe-inline:\s*env\(safe-area-inset-right/);
  assert.match(fabMenu, /--m3-fab-menu-safe-inline:\s*env\(safe-area-inset-left/);

  const fixed = cssBlock(fabMenu, ".m3-fab-menu--fixed");
  assert.ok(fixed);
  assert.match(fixed, /inset-block-end:\s*calc\([^;]*--m3-fab-menu-fab-offset/);
  assert.match(fixed, /inset-block-end:\s*calc\([^;]*safe-area-inset-bottom/);
  assert.match(fixed, /inset-inline-end:\s*calc\([^;]*--m3-fab-menu-safe-inline/);

  const fixedLarge = fabMenu.match(
    /@media \(width >= 1200px\)\s*\{\s*\.m3-fab-menu--fixed\s*\{([^}]*)\}/,
  )?.[1];
  assert.ok(fixedLarge);
  assert.match(fixedLarge, /--space-5/);
  assert.match(fixedLarge, /--m3-fab-menu-fab-offset/);

  const list = cssBlock(fabMenu, ".m3-fab-menu__list");
  assert.match(list, /max-block-size:\s*min\(/);
  assert.match(list, /--m3-fab-menu-available-block-size/);
  assert.match(fabMenuRaw, /available-block-size/);
});

test("FAB menu behavior: initialFocus, disparador deshabilitado y alto disponible", () => {
  assert.match(fabMenuJs, /initialFocus/);
  assert.match(fabMenuJs, /fabMenuInitialFocus/);
  assert.match(fabMenuJs, /isDisabled\(this\.trigger\)/);
  assert.match(fabMenuJs, /--m3-fab-menu-available-block-size/);
  assert.match(fabMenuDts, /initialFocus\?:/);
  assert.match(fabMenuDts, /first-item/);
  assert.match(fabMenuDts, /"trigger"/);
  assert.match(fabMenuPreview, /aria-disabled="true"/);
  assert.match(fabMenuPreview, /m3-fab-menu--fab-medium/);
  assert.match(fabMenuPreview, /m3-fab-menu--fab-large/);
  assert.match(fabMenuPreview, /data-fab-menu-initial-focus="trigger"/);
});
