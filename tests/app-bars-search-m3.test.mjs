import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { nextCollapseState } from "../src/behaviors/app-bar.js";
import { searchStatusMessage } from "../src/behaviors/search.js";

const component = (name) =>
  readFileSync(new URL(`../src/components/${name}.css`, import.meta.url), "utf8");
const preview = (name) =>
  readFileSync(new URL(`../preview/${name}`, import.meta.url), "utf8");
const behavior = (name) =>
  readFileSync(new URL(`../src/behaviors/${name}.js`, import.meta.url), "utf8");
const types = (name) =>
  readFileSync(new URL(`../src/behaviors/${name}.d.ts`, import.meta.url), "utf8");

const appBar = component("app-bar");
const bottomAppBar = component("bottom-app-bar");
const search = component("search");
const appBarPreview = preview("app-bar.html");
const searchPreview = preview("search.html");
const appBarJs = behavior("app-bar");
const searchJs = behavior("search");

test("baseline medium y large conservan su tipografía y geometría propias", () => {
  const medium = appBar.match(/\.m3-app-bar--medium\s*\{([^}]*)\}/s)?.[1];
  assert.ok(medium, "falta el bloque de medium baseline");
  assert.match(medium, /--m3-app-bar-height:\s*112px/);
  assert.match(
    medium,
    /--m3-app-bar-title-size:\s*var\(--md-sys-typescale-headline-small-size\)/,
  );
  assert.match(medium, /--m3-app-bar-padding-block-end:\s*var\(--space-5\)/);
  assert.match(medium, /--m3-app-bar-row-gap:\s*0px/);

  const large = appBar.match(/\.m3-app-bar--large\s*\{([^}]*)\}/s)?.[1];
  assert.ok(large, "falta el bloque de large baseline");
  assert.match(large, /--m3-app-bar-height:\s*152px/);
  assert.match(
    large,
    /--m3-app-bar-title-size:\s*var\(--md-sys-typescale-headline-medium-size\)/,
  );
  assert.match(
    large,
    /--m3-app-bar-padding-block-end:\s*calc\(var\(--space-5\) \+ var\(--space-1\)\)/,
  );
  assert.match(large, /--m3-app-bar-row-gap:\s*var\(--space-6\)/);

  const flexibleMedium = appBar.match(
    /\.m3-app-bar--medium-flexible\s*\{([^}]*)\}/s,
  )?.[1];
  assert.ok(flexibleMedium);
  assert.match(
    flexibleMedium,
    /--m3-app-bar-title-size:\s*var\(--md-sys-typescale-headline-medium-size\)/,
  );
  const flexibleLarge = appBar.match(
    /\.m3-app-bar--large-flexible\s*\{([^}]*)\}/s,
  )?.[1];
  assert.ok(flexibleLarge);
  assert.match(
    flexibleLarge,
    /--m3-app-bar-title-size:\s*var\(--md-sys-typescale-display-small-size\)/,
  );
});

test("app bar: elevación de scroll sin sombra por defecto y override por token", () => {
  assert.match(
    appBar,
    /--m3-app-bar-scrolled-elevation:\s*var\(--md-sys-elevation-level-0\)/,
  );
  assert.match(
    appBar,
    /\.m3-app-bar--scrolled\s*\{[^}]*box-shadow:\s*var\(--m3-app-bar-scrolled-elevation\)/s,
  );
  assert.match(appBarPreview, /m3-app-bar--scrolled/);
  assert.match(appBarPreview, /nivel 2|--m3-app-bar-scrolled-elevation/);
});

test("app bar: icono líder on-surface y acciones on-surface-variant", () => {
  assert.match(
    appBar,
    /\.m3-app-bar__leading \.m3-app-bar__icon-button\s*\{[^}]*color:\s*var\(--md-sys-color-on-surface\)/s,
  );
  assert.match(
    appBar,
    /\.m3-app-bar__icon-button\s*\{[^}]*color:\s*var\(--md-sys-color-on-surface-variant\)/s,
  );
});

test("app bar: búsqueda 312/50 %, roles propios y cambio al desplazar", () => {
  assert.match(
    appBar,
    /--m3-app-bar-search-min-inline-size:\s*312px/,
  );
  assert.match(
    appBar,
    /\.m3-app-bar--with-search \.m3-search\s*\{[^}]*min-inline-size:\s*0[^}]*max-inline-size:\s*var\(--m3-search-max-inline-size\)/s,
  );
  assert.match(
    appBar,
    /\.m3-app-bar--with-search \.m3-search\s*\{[^}]*inline-size:\s*min\([\s\S]*?max\(var\(--m3-app-bar-search-min-inline-size\),\s*var\(--m3-app-bar-search-ratio\)\)/s,
  );
  assert.match(
    appBar,
    /\.m3-app-bar--with-search \.m3-search\s*\{[^}]*background-color:\s*var\(--m3-app-bar-search-container\)/s,
  );
  assert.match(
    appBar,
    /--m3-app-bar-search-container:\s*var\(--md-sys-color-surface-container\)/,
  );
  assert.match(
    appBar,
    /--m3-app-bar-search-container-scrolled:\s*var\(--md-sys-color-surface-container-highest\)/,
  );
  assert.match(
    appBar,
    /\.m3-app-bar--with-search\.m3-app-bar--scrolled \.m3-search\s*\{[^}]*background-color:\s*var\(--m3-app-bar-search-container-scrolled\)/s,
  );
});

test("app bar: botón final filled/tonal/wide opt-in con una sola capa de estado", () => {
  assert.match(appBar, /\.m3-app-bar__icon-button--filled/);
  assert.match(appBar, /\.m3-app-bar__icon-button--tonal/);
  assert.match(appBar, /\.m3-app-bar__icon-button--wide/);
  assert.match(
    appBar,
    /\.m3-app-bar__icon-button--wide\s*\{[^}]*--m3-app-bar-button-inline-size:\s*52px[^}]*--m3-app-bar-button-layer-inline-size:\s*52px/s,
  );
  assert.match(
    appBar,
    /\.m3-app-bar__icon-button\.m3-app-bar__icon-button--filled\s*\{[^}]*color:\s*var\(--md-sys-color-on-primary\)/s,
  );
  assert.match(
    appBar,
    /\.m3-app-bar__icon-button\.m3-app-bar__icon-button--tonal\s*\{[^}]*color:\s*var\(--md-sys-color-on-secondary-container\)/s,
  );
  assert.match(appBarPreview, /m3-app-bar__icon-button--filled/);
  assert.match(appBarPreview, /m3-app-bar__icon-button--tonal/);
  assert.match(appBarPreview, /m3-app-bar__icon-button--wide/);
});

test("app bar: colapso permanece small al subir hasta volver arriba", () => {
  assert.deepEqual(nextCollapseState(0, 136, 64, false), {
    fraction: 0,
    latched: false,
  });
  assert.deepEqual(nextCollapseState(36, 136, 64, false), {
    fraction: 0.5,
    latched: false,
  });
  assert.deepEqual(nextCollapseState(72, 136, 64, false), {
    fraction: 1,
    latched: true,
  });
  // Ya colapsada: subir a mitad de camino no la reexpande.
  assert.deepEqual(nextCollapseState(30, 136, 64, true), {
    fraction: 1,
    latched: true,
  });
  // Solo vuelve a expandirse al llegar arriba.
  assert.deepEqual(nextCollapseState(0, 136, 64, true), {
    fraction: 0,
    latched: false,
  });
  assert.match(appBarJs, /nextCollapseState\(/);
  assert.match(appBarJs, /m3-app-bar--scrolled/);
  assert.match(appBarPreview, /m3-app-bar--sticky[\s\S]{0,200}data-m3-app-bar|data-m3-app-bar[\s\S]{0,200}m3-app-bar--sticky/);
});

test("search: lupa on-surface, anillo M3 de 3 px secondary y sin sombra por defecto", () => {
  assert.match(
    search,
    /\.m3-search__leading\s*\{[^}]*color:\s*var\(--md-sys-color-on-surface\)/s,
  );
  assert.match(search, /--m3-search-focus-ring-width:\s*3px/);
  assert.match(
    search,
    /--m3-search-focus-ring-color:\s*var\(--md-sys-color-secondary\)/,
  );
  assert.match(
    search,
    /\.m3-search:focus-within\s*\{[^}]*outline:\s*var\(--m3-search-focus-ring-width\) solid var\(--m3-search-focus-ring-color\)/s,
  );
  assert.match(search, /--m3-search-elevation:\s*var\(--md-sys-elevation-level-0\)/);
  assert.match(
    search,
    /\.m3-search\s*\{[^}]*box-shadow:\s*var\(--m3-search-elevation\)/s,
  );
  assert.match(
    search,
    /--m3-search-view-elevation:\s*var\(--md-sys-elevation-level-0\)/,
  );
  assert.match(
    search,
    /\.m3-search-view\s*\{[^}]*box-shadow:\s*var\(--m3-search-view-elevation\)/s,
  );
});

test("search: contained usa cabecera de 56 y docked contained separa formas con gap 2", () => {
  assert.match(
    search,
    /\.m3-search-view--contained:not\(\.m3-search-view--docked\)\s*\{[^}]*--m3-search-view-header-height:\s*56px/s,
  );
  assert.match(search, /--m3-search-view-split-gap:\s*calc\(var\(--space-1\) \/ 2\)/);
  assert.match(
    search,
    /\.m3-search-view--docked\.m3-search-view--contained\s*\{[^}]*padding:\s*var\(--space-1\)[^}]*gap:\s*var\(--m3-search-view-split-gap\)[^}]*background:\s*transparent/s,
  );
  assert.match(
    search,
    /\.m3-search-view--docked\.m3-search-view--contained > \.m3-search-view__header\s*\{[^}]*background:\s*var\(--md-sys-color-surface-container-high\)[^}]*border-radius:\s*var\(--md-sys-shape-corner-extra-large\)/s,
  );
  assert.match(
    search,
    /\.m3-search-view--docked\.m3-search-view--contained > \.m3-search-view__content\s*\{[^}]*background:\s*var\(--md-sys-color-surface-container-high\)[^}]*border-radius:\s*var\(--md-sys-shape-corner-extra-large\)/s,
  );
  assert.match(
    searchPreview,
    /class="m3-search-view m3-search-view--docked m3-search-view--contained"|class="m3-search-view m3-search-view--contained m3-search-view--docked"/,
  );
});

test("search: anuncio de sugerencias con región status y mensajes", () => {
  assert.equal(searchStatusMessage(0), "Sin resultados");
  assert.equal(searchStatusMessage(1), "1 resultado disponible");
  assert.equal(searchStatusMessage(3), "3 resultados disponibles");
  assert.match(searchJs, /MutationObserver/);
  assert.match(searchJs, /role",\s*"status"/);
  assert.match(searchJs, /aria-live",\s*"polite"/);
  assert.match(searchJs, /visually-hidden/);
  assert.match(searchJs, /data-m3-search-status/);
  assert.match(types("search"), /searchStatusMessage/);
  assert.match(types("search"), /announce\?:/);
  assert.match(types("search"), /statusMessage\?:/);
});

test("preview: app bar with search abre la vista de búsqueda", () => {
  const withSearch = searchPreview.match(
    /<header class="m3-app-bar m3-app-bar--with-search">[\s\S]*?<\/header>/,
  )?.[0];
  assert.ok(withSearch);
  assert.match(withSearch, /data-m3-search-open="search-modal"/);
});

test("bottom app bar conserva su geometría y safe areas", () => {
  assert.match(bottomAppBar, /--m3-bottom-app-bar-height:\s*80px/);
  assert.match(
    bottomAppBar,
    /padding-block-end:\s*calc\(\s*var\(--space-2\) \+ env\(safe-area-inset-bottom, 0px\)\s*\)/s,
  );
  assert.match(bottomAppBar, /grid-template-columns:\s*minmax\(0, 1fr\) auto minmax\(0, 1fr\)/);
  assert.match(types("app-bar"), /nextCollapseState/);
});
