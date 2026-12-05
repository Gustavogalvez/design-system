import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  availableWidth,
  computeOverflow,
  itemCost,
} from "../src/behaviors/_overflow.js";
import {
  collapseFraction,
  cubicBezier,
  isCollapsed,
  settleTarget,
  titleAlphas,
} from "../src/behaviors/app-bar.js";

const component = (name) =>
  readFileSync(new URL(`../src/components/${name}.css`, import.meta.url), "utf8");
const preview = (name) =>
  readFileSync(new URL(`../preview/${name}`, import.meta.url), "utf8");
const behavior = (name) =>
  readFileSync(new URL(`../src/behaviors/${name}.js`, import.meta.url), "utf8");

const appBar = component("app-bar");
const appBarPreview = preview("app-bar.html");
const appBarJs = behavior("app-bar");

test("la fracción de colapso va de 0 a 1 con el scroll", () => {
  assert.equal(collapseFraction(0, 112), 0);
  assert.equal(collapseFraction(24, 112), 0.5);
  assert.equal(collapseFraction(48, 112), 1);
  assert.equal(collapseFraction(100, 112), 1);
  assert.equal(collapseFraction(-10, 112), 0);
  assert.equal(collapseFraction(0, 64), 0);
});

test("el crossfade del título usa la curva de Compose", () => {
  assert.deepEqual(titleAlphas(0), { expanded: 1, collapsed: 0 });
  assert.deepEqual(titleAlphas(1), { expanded: 0, collapsed: 1 });
  assert.equal(cubicBezier(0.8, 0, 0.8, 0.15, 0), 0);
  assert.equal(cubicBezier(0.8, 0, 0.8, 0.15, 1), 1);
  const half = titleAlphas(0.5);
  assert.ok(half.collapsed > 0 && half.collapsed < 0.5);
  assert.ok(titleAlphas(0.75).collapsed > half.collapsed);
  assert.ok(cubicBezier(0.8, 0, 0.8, 0.15, 0.25) < cubicBezier(0.8, 0, 0.8, 0.15, 0.75));
});

test("la copia colapsada manda cuando su alfa cruza 0.5", () => {
  assert.equal(isCollapsed(0.5), false);
  assert.equal(isCollapsed(0.7), false);
  assert.equal(isCollapsed(0.9), true);
  assert.equal(isCollapsed(1), true);
});

test("el snap elige 0 o 1 según la mitad", () => {
  assert.equal(settleTarget(0.2), 0);
  assert.equal(settleTarget(0.49), 0);
  assert.equal(settleTarget(0.5), 1);
  assert.equal(settleTarget(0.8), 1);
  assert.equal(settleTarget(0), 0);
  assert.equal(settleTarget(1), 1);
});

test("el CSS interpola altura, fila, padding y color con la fracción", () => {
  assert.match(appBar, /\.m3-app-bar--collapse\.m3-app-bar--medium-flexible/);
  assert.match(
    appBar,
    /\.m3-app-bar--collapse[\s\S]*?\{[^}]*block-size:\s*calc\([\s\S]*?--m3-app-bar-collapse[\s\S]*?\}/,
  );
  assert.match(appBar, /overflow:\s*clip/);
  assert.match(
    appBar,
    /padding-block:[\s\S]*?calc\(var\(--space-2\) \* \(1 - var\(--m3-app-bar-collapse\)\)\)/,
  );
  assert.match(
    appBar,
    /row-gap:\s*calc\(var\(--m3-app-bar-row-gap\) \* \(1 - var\(--m3-app-bar-collapse\)\)\)/,
  );
  assert.match(
    appBar,
    /grid-template-rows:[\s\S]*?calc\([\s\S]*?16px \* var\(--m3-app-bar-collapse\)/,
  );
  assert.match(appBar, /color-mix\([\s\S]*?surface-container/);
  assert.match(
    appBar,
    /block-size:[\s\S]*?--m3-app-bar-expanded-height,\s*var\(--m3-app-bar-height\)/,
  );
  assert.match(appBar, /--m3-app-bar-height-subtitle:\s*136px/);
  assert.match(appBar, /--m3-app-bar-height-subtitle:\s*152px/);
  assert.match(
    appBar,
    /:has\(\.m3-app-bar__subtitle\)\s*\{[^}]*--m3-app-bar-expanded-height/s,
  );
  assert.match(
    appBar,
    /\.m3-app-bar--collapse \.m3-app-bar__title-group--collapsed\s*\{[^}]*grid-area:\s*auto/s,
  );
  assert.match(appBar, /align-items:\s*center/);
  assert.match(
    appBar,
    /\.m3-app-bar--collapse \.m3-app-bar__title-group--collapsed\s*\{[^}]*position:\s*absolute[^}]*opacity:\s*var\(--m3-app-bar-title-alpha\)/s,
  );
  assert.match(
    appBar,
    /--collapsed\s+\.m3-app-bar__title\s*\{[^}]*title-large-size/s,
  );
  assert.match(
    appBar,
    /\.m3-app-bar--collapse \.m3-app-bar__title-group--expanded\s*\{[^}]*opacity:\s*calc\(1 - var\(--m3-app-bar-title-alpha\)\)/s,
  );
});

test("la preview demuestra el colapso con las dos copias del título", () => {
  assert.match(appBarPreview, /data-m3-app-bar/);
  assert.match(appBarPreview, /m3-app-bar--collapse/);
  assert.match(appBarPreview, /m3-app-bar__title-group--expanded/);
  assert.match(appBarPreview, /m3-app-bar__title-group--collapsed/);
  assert.match(appBarPreview, /data-m3-app-bar-scroll/);
});

test("el behavior mide el scroll y mantiene aria-hidden", () => {
  const code = appBarJs
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "");
  assert.match(code, /collapseFraction\(/);
  assert.match(code, /titleAlphas\(/);
  assert.match(code, /isCollapsed\(/);
  assert.match(code, /data-m3-app-bar-scroll/);
  assert.match(code, /acquireAnchor\(/);
  assert.match(code, /releaseAnchor\(/);
  assert.match(code, /overflowAnchor\s*=\s*"none"/);
  assert.match(code, /cancelAnimationFrame\(frame\)/);
  assert.match(code, /apply\(settleTarget\(current\)\)/);
  assert.match(code, /--m3-app-bar-collapse/);
  assert.match(code, /--m3-app-bar-title-alpha/);
  assert.match(code, /aria-hidden/);
  assert.match(code, /addEventListener\("scroll"/);
  assert.match(code, /data-m3-app-bar-collapsed/);
});

const toolbar = component("toolbar");
const toolbarPreview = preview("toolbar.html");
const toolbarJs = behavior("toolbar");

test("la medición compartida reserva el indicador y el gap", () => {
  assert.equal(availableWidth(220, Number.NaN, 8, 8), 204);
  assert.equal(availableWidth(300, 220, 8, 8), 204);
  assert.equal(availableWidth(220, 300, 8, 8), 204);
  assert.equal(itemCost(40, 4, 4), 48);
  assert.deepEqual(computeOverflow([100, 100, 100], 8, 320, 48), {
    visibleCount: 3,
    overflow: false,
  });
  assert.deepEqual(computeOverflow([100, 100, 100], 8, 260, 48), {
    visibleCount: 1,
    overflow: true,
  });
  assert.deepEqual(computeOverflow([], 8, 260, 48), {
    visibleCount: 0,
    overflow: false,
  });
});

test("el CSS de toolbar oculta el ítem desbordado y reserva el ancla", () => {
  assert.match(
    toolbar,
    /\.m3-toolbar__action--overflowed\s*\{[^}]*display:\s*none\s*!important/s,
  );
  assert.match(toolbar, /\.m3-toolbar__overflow\s*\{[^}]*flex:\s*none/s);
});

test("la preview de toolbar demuestra el overflow con menú", () => {
  assert.match(toolbarPreview, /data-m3-toolbar-overflow/);
  assert.match(toolbarPreview, /data-overflow-status/);
  assert.match(toolbarPreview, /max-inline-size:\s*220px/);
  assert.match(toolbarPreview, /behaviors\/toolbar\.js/);
  const demo = toolbarPreview.match(/data-overflow-demo[\s\S]*?<\/div>/)?.[0];
  assert.ok(demo);
  assert.equal((demo.match(/class="m3-icon-button m3-toolbar__action"/g) ?? []).length, 5);
});

test("el behavior mide, crea el menú y restaura al destruir", () => {
  const code = toolbarJs
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "");
  assert.match(code, /computeOverflow\(/);
  assert.match(code, /initMenu\(/);
  assert.match(code, /new ResizeObserver/);
  assert.match(code, /m3-toolbar__overflow/);
  assert.match(code, /m3-menu__item/);
  assert.match(code, /m3-menu__check/);
  assert.match(code, /item\.hidden = hidden/);
  assert.match(code, /item\.click\(\)/);
  assert.match(code, /destroy\(\)/);
  assert.match(code, /availableWidth\(/);
  assert.match(code, /itemCost\(/);
  assert.match(code, /observe\(toolbar\.parentElement/);
  assert.match(code, /item\.disabled/);
  assert.match(code, /initial\.get\(item\)/);
  assert.match(code, /returnFocus:\s*menu\.contains\(doc\.activeElement\)/);
  assert.match(code, /if \(hadFocus\) items\(toolbar\)\[0\]\?\.focus\(\)/);
  assert.match(code, /pressed !== null[\s\S]*?m3-menu__check/);
});
