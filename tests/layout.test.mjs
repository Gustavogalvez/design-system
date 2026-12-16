import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const tokens = readFileSync(new URL("../src/tokens.css", import.meta.url), "utf8");
const fabMenu = readFileSync(
  new URL("../src/components/fab-menu.css", import.meta.url),
  "utf8",
);
const snackbar = readFileSync(
  new URL("../src/components/snackbar.css", import.meta.url),
  "utf8",
);
const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");

test("tokens de breakpoint y layout con los umbrales M3", () => {
  assert.match(tokens, /--md-sys-breakpoint-medium:\s*600px;/);
  assert.match(tokens, /--md-sys-breakpoint-expanded:\s*840px;/);
  assert.match(tokens, /--md-sys-breakpoint-large:\s*1200px;/);
  assert.match(tokens, /--md-sys-breakpoint-extra-large:\s*1600px;/);
  assert.match(tokens, /--md-sys-layout-density-factor:\s*0\.5;/);
  assert.match(tokens, /--md-sys-layout-margin-base:\s*16px;/);
  assert.match(
    tokens,
    /@media \(width >= 600px\)\s*\{[\s\S]*?--md-sys-layout-margin-base:\s*24px/,
  );
  assert.match(tokens, /--md-sys-layout-gap-base:\s*24px;/);
  assert.match(
    tokens,
    /--md-sys-layout-margin:\s*max\([\s\S]*?--m3-density-offset/,
  );
  assert.match(
    tokens,
    /--md-sys-layout-gap:\s*max\([\s\S]*?--m3-density-offset/,
  );
  assert.match(tokens, /--md-sys-layout-pane-fixed:\s*360px;/);
  assert.match(tokens, /--md-sys-layout-supporting-pane:\s*360px;/);
  assert.match(tokens, /--md-sys-layout-side-sheet-max:\s*400px;/);
  assert.match(tokens, /--md-sys-layout-columns:\s*4;/);
  assert.match(
    tokens,
    /@media \(width >= 600px\)\s*\{[\s\S]*?--md-sys-layout-columns:\s*8/,
  );
  assert.match(
    tokens,
    /@media \(width >= 1200px\)\s*\{[\s\S]*?--md-sys-layout-pane-fixed:\s*412px/,
  );
});

test("las media queries de ventana usan los umbrales M3 y no dejan literales sueltos", () => {
  assert.match(fabMenu, /@media \(width < 600px\)/);
  assert.match(fabMenu, /@media \(width >= 1200px\)/);
  assert.doesNotMatch(fabMenu, /@media \(max-width: 600px\)/);
  assert.match(snackbar, /@media \(width < 600px\)/);
  assert.doesNotMatch(snackbar, /@media \(max-width: 600px\)/);
});

test("README documenta breakpoints, tokens y guardas de componente", () => {
  assert.match(readme, /## Layout y breakpoints/);
  assert.match(readme, /640/);
  assert.match(readme, /400/);
  assert.match(readme, /360/);
});

const layout = readFileSync(
  new URL("../src/components/layout.css", import.meta.url),
  "utf8",
);
const index = readFileSync(new URL("../src/index.css", import.meta.url), "utf8");

test("layout.css expone scaffold, panes, grid y rail region", () => {
  assert.match(index, /@import "\.\/components\/layout\.css";/);
  for (const selector of [
    ".m3-scaffold",
    ".m3-scaffold__bar",
    ".m3-scaffold__rail",
    ".m3-scaffold__pane",
    ".m3-panes",
    ".m3-pane",
    ".m3-pane--fixed",
    ".m3-pane--flexible",
    ".m3-pane--supporting",
    ".m3-pane--floating",
    ".m3-pane-spacer",
    ".m3-panes--rail-compensated",
    ".m3-grid",
    ".m3-title-ruler",
    ".m3-bar-ruler",
    ".m3-content-ruler",
    ".m3-rail-region",
    ".m3-rail-region--leading",
    ".m3-rail-region--trailing",
  ]) {
    assert.ok(layout.includes(selector), `falta ${selector}`);
  }
  assert.match(
    layout,
    /\.m3-pane--fixed\s*\{[^}]*inline-size:\s*var\(--m3-pane-width,\s*var\(--md-sys-layout-pane-fixed\)\)/s,
  );
  assert.match(
    layout,
    /\.m3-grid\s*\{[^}]*padding-inline:\s*var\(--m3-grid-margin,\s*var\(--md-sys-layout-margin\)\)/s,
  );
  assert.match(
    layout,
    /grid-template-columns:\s*repeat\(var\(--m3-grid-columns,\s*var\(--md-sys-layout-columns\)\),\s*minmax\(0,\s*1fr\)\)/,
  );
  assert.match(
    layout,
    /\.m3-pane-spacer\s*\{[^}]*inline-size:\s*var\(--md-sys-layout-gap\)/s,
  );
  assert.match(
    layout,
    /\.m3-rail-region\s*\{[^}]*gap:\s*var\(--md-sys-layout-gap\)/s,
  );
  assert.match(
    layout,
    /\.m3-pane--supporting\s*\{[^}]*--m3-pane-width:\s*var\(--md-sys-layout-supporting-pane\)/s,
  );
  assert.match(
    layout,
    /\.m3-pane--floating\s*\{[^}]*position:\s*fixed[^}]*z-index:\s*var\(--z-overlay\)/s,
  );
  assert.doesNotMatch(layout, /\.m3-pane--floating[^{]*\{[^}]*aria-modal/s);
  assert.match(
    layout,
    /\.m3-panes--rail-compensated\s*\{[^}]*grid-template-columns:[^}]*--m3-rail-compensation/s,
  );
  assert.match(
    layout,
    /\.m3-bar-ruler\s*\{[^}]*safe-area-inset-left[^}]*safe-area-inset-right/s,
  );
  assert.match(
    layout,
    /\.m3-bar-ruler\s*\{[^}]*--md-sys-layout-margin/s,
  );
  assert.match(
    layout,
    /\.m3-content-ruler\s*\{[^}]*--m3-content-margin[^}]*--md-sys-layout-margin/s,
  );
  const sideSheet = readFileSync(
    new URL("../src/components/side-sheet.css", import.meta.url),
    "utf8",
  );
  assert.match(
    sideSheet,
    /--m3-side-sheet-max-width:\s*var\(--md-sys-layout-side-sheet-max\)/,
  );
});

const toolbar = readFileSync(
  new URL("../src/components/toolbar.css", import.meta.url),
  "utf8",
);

test("toolbar vertical de 64 px reutilizando targets", () => {
  assert.match(
    toolbar,
    /\.m3-toolbar--vertical\s*\{[^}]*flex-direction:\s*column/s,
  );
  assert.match(
    toolbar,
    /\.m3-toolbar--vertical\s*\{[^}]*--m3-toolbar-width:\s*64px/s,
  );
  assert.match(
    toolbar,
    /\.m3-toolbar--vertical\s*\{[^}]*inline-size:\s*var\(--m3-toolbar-width\)/s,
  );
  assert.match(
    toolbar,
    /\.m3-toolbar--vertical\s*\{[^}]*block-size:\s*auto/s,
  );
});

test("README documenta el patrón adaptativo bar/rail y FAB/extended", () => {
  assert.match(readme, /m3-navigation-rail--expanded/);
  assert.match(readme, /m3-extended-fab/);
  assert.match(readme, /840px/);
});

test("todos los componentes consumen la escala --space-* sin literales", () => {
  const directory = new URL("../src/components/", import.meta.url);
  const files = readdirSync(directory).filter((name) => name.endsWith(".css"));
  assert.ok(files.length > 30, "no se encontraron componentes");
  const scale = "(?:2|4|6|8|10|12|14|16|18|24|32|48|64)";
  // Hojas sin espaciado de escala: fab e icon-button sólo usan padding 0 y
  // drag-handle conserva el margen propio de 22 px del kit.
  const sinEscala = new Set(["drag-handle.css", "fab.css", "icon-button.css"]);
  for (const name of files) {
    const css = readFileSync(new URL(name, directory), "utf8").replace(
      /\/\*[\s\S]*?\*\//g,
      "",
    );
    assert.doesNotMatch(
      css,
      new RegExp(
        `(?:^|[;{])\\s*(?:padding|margin)(?:-[a-z]+)*\\s*:[^;{}]*\\b${scale}px\\b`,
      ),
      `${name} conserva padding/margin literal de escala`,
    );
    assert.doesNotMatch(
      css,
      new RegExp(
        `(?:^|[;{])\\s*(?:row-|column-)?gap\\s*:[^;{}]*\\b${scale}px\\b`,
      ),
      `${name} conserva gap literal de escala`,
    );
    assert.doesNotMatch(
      css,
      new RegExp(
        `(?:^|[;{])\\s*--m3-[\\w-]*(?:space|padding|margin|gap|inset|pad|edge|trailing|leading)[\\w-]*\\s*:\\s*-?${scale}px\\b`,
      ),
      `${name} conserva custom property literal de escala`,
    );
    if (!sinEscala.has(name)) {
      assert.match(css, /var\(--space-\d/, `${name} no usa la escala --space-*`);
    }
  }
});

test("gallery.html consume tokens de layout y no duplica --pane/--gap/--pad", () => {
  const gallery =
    readFileSync(new URL("../gallery.html", import.meta.url), "utf8") +
    "\n" +
    readFileSync(new URL("../preview/gallery.css", import.meta.url), "utf8");
  assert.match(gallery, /gap:\s*var\(--md-sys-layout-gap\)/);
  assert.match(gallery, /padding:\s*var\(--md-sys-layout-margin\)/);
  assert.match(gallery, /var\(--md-sys-layout-pane-fixed\)/);
  assert.match(gallery, /@media \(width >= 840px\)/);
  assert.match(gallery, /@media \(width < 840px\)/);
  assert.doesNotMatch(gallery, /--(?:pane|gap|pad)\s*:/);
});

test("las únicas media queries de ancho son umbrales M3 o guardas documentadas", () => {
  const src = new URL("../src/", import.meta.url);
  const files = [
    ...readdirSync(src)
      .filter((name) => name.endsWith(".css"))
      .map((name) => `../src/${name}`),
    ...readdirSync(new URL("components/", src))
      .filter((name) => name.endsWith(".css"))
      .map((name) => `../src/components/${name}`),
  ];
  const allowed = new Set(["600", "840", "1200", "1600", "640", "400", "360"]);
  for (const file of files) {
    const css = readFileSync(new URL(file, import.meta.url), "utf8");
    for (const match of css.matchAll(/@media \(width\s*[<>]=?\s*(\d+)px\)/g)) {
      assert.ok(
        allowed.has(match[1]),
        `umbral de ancho no documentado en ${file}: ${match[1]}px`,
      );
    }
  }
});

test("layout.css incluye el asa del resizer sin depender de drag-handle.css", () => {
  assert.match(
    layout,
    /\.m3-pane-resizer \.m3-drag-handle\s*\{[^}]*inline-size:\s*var\(--m3-drag-handle-height,\s*4px\)/s,
  );
  assert.match(
    layout,
    /\.m3-pane-resizer \.m3-drag-handle\s*\{[^}]*block-size:\s*var\(--m3-drag-handle-width,\s*32px\)/s,
  );
  assert.match(
    layout,
    /\.m3-pane-resizer \.m3-drag-handle\s*\{[^}]*background:\s*var\(--m3-drag-handle-color,\s*var\(--md-sys-color-on-surface-variant,\s*currentColor\)\)/s,
  );
  assert.match(
    layout,
    /@media \(forced-colors: active\)\s*\{\s*\.m3-pane-resizer \.m3-drag-handle\s*\{[^}]*background:\s*CanvasText/s,
  );
});
