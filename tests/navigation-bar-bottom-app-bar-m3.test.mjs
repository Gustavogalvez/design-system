import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const component = (name) =>
  readFileSync(new URL(`../src/components/${name}.css`, import.meta.url), "utf8");
const preview = (name) =>
  readFileSync(new URL(`../preview/${name}`, import.meta.url), "utf8");
const behavior = (name) =>
  readFileSync(new URL(`../src/behaviors/${name}.js`, import.meta.url), "utf8");

const navigationBar = component("navigation-bar");
const bottomAppBar = component("bottom-app-bar");
const navigationPreview = preview("navigation-bar.html");
const bottomPreview = preview("bottom-app-bar.html");

test("navigation bar: geometría flexible de 64, indicador 56 × 32 y padding 6/6", () => {
  const root = navigationBar.match(/\.m3-navigation-bar\s*\{([^}]*)\}/s)?.[1];
  assert.ok(root, "falta el bloque .m3-navigation-bar");
  assert.match(root, /--m3-navigation-bar-height:\s*64px/);
  assert.match(root, /--m3-navigation-bar-indicator-inline:\s*56px/);
  assert.match(root, /--m3-navigation-bar-indicator-block:\s*32px/);
  assert.match(
    root,
    /--m3-navigation-bar-inset-block-start:\s*var\(--space-1-5\)/,
  );
  assert.match(
    root,
    /--m3-navigation-bar-inset-block-end:\s*var\(--space-1-5\)/,
  );
});

test("navigation bar: sin sombra por defecto y elevación sobrescribible", () => {
  const root = navigationBar.match(/\.m3-navigation-bar\s*\{([^}]*)\}/s)?.[1];
  assert.match(
    root,
    /--m3-navigation-bar-elevation:\s*var\(--md-sys-elevation-level-0\)/,
  );
  assert.match(root, /box-shadow:\s*var\(--m3-navigation-bar-elevation\)/);
  assert.doesNotMatch(root, /box-shadow:\s*var\(--md-sys-elevation-level-2\)/);
});

test("navigation bar: el badge se oculta en el destino activo salvo opt-out", () => {
  assert.match(
    navigationBar,
    /\.m3-navigation-bar:not\(\.m3-navigation-bar--keep-active-badge\)\s+\.m3-navigation-bar__destination\[aria-current="page"\]\s+\.m3-badge\s*\{[^}]*display:\s*none/s,
  );
});

test("navigation bar horizontal: pistas de igual tope, centrado y línea de 20", () => {
  const root = navigationBar.match(/\.m3-navigation-bar\s*\{([^}]*)\}/s)?.[1];
  assert.match(
    root,
    /--m3-navigation-bar-horizontal-item-inline:\s*120px/,
  );
  assert.match(
    root,
    /--m3-navigation-bar-horizontal-label-line:\s*max\(20px,\s*1\.25rem\)/,
  );
  const horizontal = navigationBar.match(
    /\.m3-navigation-bar--horizontal\s*\{([^}]*)\}/s,
  )?.[1];
  assert.ok(horizontal);
  assert.match(horizontal, /--m3-navigation-bar-height:\s*64px/);
  const list = navigationBar.match(
    /\.m3-navigation-bar--horizontal\s+\.m3-navigation-bar__list\s*\{([^}]*)\}/s,
  )?.[1];
  assert.ok(list, "falta la regla de lista horizontal");
  assert.match(list, /display:\s*grid/);
  assert.match(
    list,
    /grid-auto-columns:\s*minmax\(\s*0,\s*var\(--m3-navigation-bar-horizontal-item-inline\)\s*\)/,
  );
  assert.match(list, /justify-content:\s*center/);
  const label = navigationBar.match(
    /\.m3-navigation-bar--horizontal\s+\.m3-navigation-bar__label\s*\{([^}]*)\}/s,
  )?.[1];
  assert.match(
    label,
    /line-height:\s*var\(--m3-navigation-bar-horizontal-label-line\)/,
  );
});

test("navigation bar: foco reforzado en prefers-contrast: more", () => {
  assert.match(
    navigationBar,
    /@media \(prefers-contrast: more\)\s*\{[\s\S]*outline:\s*4px solid/s,
  );
});

test("navigation bar: ocultar al desplazar con transform espacial y reduced motion", () => {
  assert.match(
    navigationBar,
    /\.m3-navigation-bar--scroll-hide\s*\{[^}]*transition:\s*transform\s+var\(--md-sys-motion-spatial-default\)/s,
  );
  assert.match(
    navigationBar,
    /\.m3-navigation-bar--scroll-hide\.m3-navigation-bar--hidden\s*\{[^}]*transform:\s*translateY\(100%\)/s,
  );
  assert.match(
    navigationBar,
    /@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*\.m3-navigation-bar--scroll-hide[\s\S]*transition:\s*none/s,
  );
});

test("navigation bar: teclado (Space y flechas), reselección y scroll", async () => {
  const { arrowStep, nextHiddenOnScroll } = await import(
    "../src/behaviors/navigation-bar.js"
  );
  assert.equal(arrowStep("ArrowRight", false), 1);
  assert.equal(arrowStep("ArrowRight", true), -1);
  assert.equal(arrowStep("ArrowLeft", false), -1);
  assert.equal(arrowStep("ArrowLeft", true), 1);
  assert.equal(arrowStep("Home", false), 0);

  assert.equal(nextHiddenOnScroll(100, 120, false, 8), true);
  assert.equal(nextHiddenOnScroll(120, 110, true, 8), false);
  assert.equal(nextHiddenOnScroll(120, 123, true, 8), true);
  assert.equal(nextHiddenOnScroll(20, 0, true, 8), false);

  const js = behavior("navigation-bar");
  assert.match(js, /" "/);
  assert.match(js, /preventDefault\(\)/);
  assert.match(js, /getAttribute\("aria-current"\)\s*!==\s*"page"/);
  assert.match(js, /scrollTo\(/);
  assert.match(js, /m3-navigation-bar--hidden/);
  assert.match(js, /initAllNavigationBars/);
});

test("bottom app bar: elevación sobrescribible, safe areas lógicas y RTL", () => {
  const root = bottomAppBar.match(/\.m3-bottom-app-bar\s*\{([^}]*)\}/s)?.[1];
  assert.ok(root, "falta el bloque .m3-bottom-app-bar");
  assert.match(
    root,
    /--m3-bottom-app-bar-elevation:\s*var\(--md-sys-elevation-level-0\)/,
  );
  assert.match(root, /box-shadow:\s*var\(--m3-bottom-app-bar-elevation\)/);
  assert.match(root, /safe-area-inset-left/);
  assert.match(root, /safe-area-inset-right/);
  assert.match(
    bottomAppBar,
    /\[dir="rtl"\]\s+\.m3-bottom-app-bar[\s\S]*safe-area-inset-right[\s\S]*safe-area-inset-left/,
  );
});

test("bottom app bar: ocultar al desplazar, reduced motion y forced-colors", () => {
  assert.match(
    bottomAppBar,
    /\.m3-bottom-app-bar--scroll-hide\s*\{[^}]*transition:\s*transform\s+var\(--md-sys-motion-spatial-default\)/s,
  );
  assert.match(
    bottomAppBar,
    /\.m3-bottom-app-bar--scroll-hide\.m3-bottom-app-bar--hidden\s*\{[^}]*transform:\s*translateY\(100%\)/s,
  );
  assert.match(
    bottomAppBar,
    /@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*transition:\s*none/s,
  );
  assert.match(
    bottomAppBar,
    /@media \(forced-colors: active\)\s*\{[\s\S]*border-block-start:\s*1px solid CanvasText/s,
  );
});

test("bottom app bar: behavior de scroll y función pura", async () => {
  const { nextHiddenOnScroll, initBottomAppBar, initAllBottomAppBars } =
    await import("../src/behaviors/bottom-app-bar.js");
  assert.equal(typeof initBottomAppBar, "function");
  assert.equal(typeof initAllBottomAppBars, "function");
  assert.equal(nextHiddenOnScroll(100, 120, false, 8), true);
  assert.equal(nextHiddenOnScroll(120, 110, true, 8), false);
  assert.equal(nextHiddenOnScroll(20, 0, true, 8), false);
});

test("previews: reflejan geometría flexible, comportamiento y safe areas", () => {
  assert.doesNotMatch(navigationPreview, /Indicador activo de 64 × 32/);
  assert.match(navigationPreview, /Indicador activo de 56 × 32/);
  assert.match(navigationPreview, /m3-navigation-bar--scroll-hide/);
  assert.match(
    navigationPreview,
    /import\s+"\.\.\/src\/behaviors\/navigation-bar\.js"/,
  );
  assert.match(bottomPreview, /safe-area-inset-left|safe area lógica/i);
  assert.match(
    bottomPreview,
    /import\s+"\.\.\/src\/behaviors\/bottom-app-bar\.js"/,
  );
  assert.match(bottomPreview, /m3-bottom-app-bar--scroll-hide/);
});
