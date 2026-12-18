import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  initNavigationDrawer,
  initNavigationDrawers,
  shouldDismissSwipe,
} from "../src/behaviors/navigation-drawer.js";
import {
  initNavigationRail,
  initNavigationRails,
} from "../src/behaviors/navigation-rail.js";

const drawerCss = readFileSync("src/components/navigation-drawer.css", "utf8");
const railCss = readFileSync("src/components/navigation-rail.css", "utf8");
const drawerHtml = readFileSync("preview/navigation-drawer.html", "utf8");
const railHtml = readFileSync("preview/navigation-rail.html", "utf8");
const drawerJs = readFileSync("src/behaviors/navigation-drawer.js", "utf8");
const railJs = readFileSync("src/behaviors/navigation-rail.js", "utf8");
const drawerDts = readFileSync("src/behaviors/navigation-drawer.d.ts", "utf8");

/* --- Navigation drawer ---------------------------------------------------- */

test("drawer: badge grande junto a la etiqueta sin reducir el target", () => {
  assert.match(drawerCss, /\.m3-navigation-drawer__badge\s*\{/);
  assert.match(
    drawerCss,
    /\.m3-navigation-drawer__badge\s*\{[^}]*flex:\s*none/,
  );
  assert.match(drawerHtml, /class="m3-navigation-drawer__badge"/);
  assert.match(drawerHtml, /<span class="m3-badge">\d+<\/span>/);
  // El contador visible va aria-hidden y el nombre accesible conserva el dato.
  assert.match(
    drawerHtml,
    /class="m3-navigation-drawer__badge"\s+aria-hidden="true"\s*>\s*<span class="m3-badge">\d+<\/span>/,
  );
  assert.match(drawerHtml, /class="visually-hidden"\s*>,\s*\d+ sin leer/);
});

test("drawer: variante standard dismissible con estado cerrado", () => {
  assert.match(drawerCss, /\.m3-navigation-drawer--dismissible\s*\{/);
  assert.match(
    drawerCss,
    /\.m3-navigation-drawer--dismissible\.m3-navigation-drawer--closed\s*\{/,
  );
  assert.match(
    drawerCss,
    /\.m3-navigation-drawer--dismissible\.m3-navigation-drawer--closed\s*\{[^}]*margin-inline-end:/,
  );
  assert.match(
    drawerCss,
    /\.m3-navigation-drawer--dismissible\.m3-navigation-drawer--closed\s*\{[^}]*visibility:\s*hidden/,
  );
  assert.match(drawerHtml, /m3-navigation-drawer--dismissible/);
  assert.match(drawerHtml, /data-navigation-drawer-dismissible-toggle=/);
  assert.match(drawerJs, /m3-navigation-drawer--closed/);
});

test("drawer: swipe hacia el borde de anclaje en modal", () => {
  assert.equal(
    shouldDismissSwipe({ deltaX: -90, deltaY: 8, rtl: false }),
    true,
  );
  assert.equal(
    shouldDismissSwipe({ deltaX: 90, deltaY: 8, rtl: true }),
    true,
  );
  assert.equal(
    shouldDismissSwipe({ deltaX: -90, deltaY: 8, rtl: true }),
    false,
  );
  assert.equal(
    shouldDismissSwipe({ deltaX: -20, deltaY: 0, rtl: false }),
    false,
  );
  assert.equal(
    shouldDismissSwipe({ deltaX: -80, deltaY: 100, rtl: false }),
    false,
  );
  assert.match(drawerCss, /touch-action:\s*pan-y/);
  assert.match(drawerJs, /shouldDismissSwipe/);
  assert.match(drawerDts, /swipeToClose\?: boolean/);
});

test("drawer: teclado Space en enlaces y fondo inerte en modal", () => {
  assert.match(drawerJs, /event\.key === " "/);
  assert.match(drawerJs, /_isolateBackground|isolateBackground/);
  assert.match(drawerJs, /setAttribute\("inert"/);
  assert.match(drawerJs, /data-navigation-drawer-dismissible-toggle/);
  // El dismissible no responde a atajos globales si el foco está fuera.
  assert.match(
    drawerJs,
    /this\.isDismissible\s*&&\s*!this\.dialog\.contains\(document\.activeElement\)/,
  );
});

test("drawer: el CSS conserva las medidas M3 publicadas", () => {
  assert.match(drawerCss, /--m3-navigation-drawer-width:\s*360px/);
  assert.match(drawerCss, /--m3-navigation-drawer-indicator-height:\s*56px/);
  assert.match(drawerCss, /--m3-navigation-drawer-icon-size:\s*24px/);
  assert.match(drawerCss, /--m3-navigation-drawer-text-inset:\s*28px/);
  assert.match(drawerCss, /overflow-wrap:\s*anywhere/);
});

test("drawer: exports SSR-safe y sin DOM", () => {
  assert.equal(typeof initNavigationDrawer, "function");
  assert.equal(typeof initNavigationDrawers, "function");
  assert.equal(initNavigationDrawer(null), null);
  assert.deepEqual(initNavigationDrawers({ querySelectorAll: () => [] }), []);
});

/* --- Navigation rail ------------------------------------------------------ */

test("rail: contenido expandido a 36 y trailing space de 20", () => {
  assert.match(
    railCss,
    /--m3-navigation-rail-content-inset-expanded:\s*36px/,
  );
  assert.match(railCss, /--m3-navigation-rail-trailing-space:\s*20px/);
  assert.match(
    railCss,
    /\.m3-navigation-rail--expanded\s*\{[^}]*padding-block-end:\s*var\(--m3-navigation-rail-trailing-space\)/,
  );
  assert.match(
    railCss,
    /--m3-navigation-rail-icon-center-expanded:\s*calc\(\s*var\(--m3-navigation-rail-item-inset-expanded\)/,
  );
});

test("rail: hide when collapsed anima anchura en vez de display none", () => {
  assert.doesNotMatch(
    railCss,
    /\.m3-navigation-rail--hide-collapsed:not\(\.m3-navigation-rail--expanded\)\s*\{[^}]*display:\s*none/,
  );
  assert.match(
    railCss,
    /\.m3-navigation-rail--hide-collapsed:not\(\.m3-navigation-rail--expanded\)\s*\{[^}]*inline-size:\s*0/,
  );
  assert.match(
    railCss,
    /\.m3-navigation-rail--hide-collapsed\s*\{[^}]*transition:\s*inline-size/,
  );
});

test("rail: Escape standard no secuestra modificadores y hereda labelledby", () => {
  assert.doesNotMatch(
    railJs,
    /if \(\s*!isModal &&\s*event\.key === "Escape" &&\s*open &&\s*settings\.collapseOnEscape &&\s*toggles\.size > 0\s*\)/,
  );
  assert.match(railJs, /aria-labelledby/);
});

test("rail: el CSS conserva las medidas M3 publicadas", () => {
  assert.match(railCss, /--m3-navigation-rail-width:\s*96px/);
  assert.match(railCss, /--m3-navigation-rail-narrow-width:\s*80px/);
  assert.match(railCss, /--m3-navigation-rail-indicator-width:\s*56px/);
  assert.match(railCss, /--m3-navigation-rail-indicator-height:\s*32px/);
  assert.match(railCss, /--m3-navigation-rail-icon-size:\s*24px/);
  assert.match(railCss, /--m3-navigation-rail-top-space:\s*44px/);
  assert.match(railCss, /--m3-navigation-rail-item-height:\s*64px/);
});

test("rail: exports SSR-safe y preview conserva badge y modal", () => {
  assert.equal(typeof initNavigationRail, "function");
  assert.equal(typeof initNavigationRails, "function");
  assert.equal(initNavigationRail(null), null);
  assert.match(railHtml, /m3-navigation-rail__badge/);
  assert.match(railHtml, /data-navigation-rail-modal/);
});
