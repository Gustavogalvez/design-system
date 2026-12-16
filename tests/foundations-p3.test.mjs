import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const component = (name) => read(`src/components/${name}.css`);

test("P3 segmentado: behavior con roving, d.ts y preview conectados", () => {
  const js = read("src/behaviors/segmented-button.js");
  const types = read("src/behaviors/segmented-button.d.ts");
  assert.match(js, /export \{ initSegmentedButton, initAllSegmentedButtons \}/);
  assert.match(js, /addEventListener\("keydown", onKeydown\)/);
  assert.match(js, /ArrowLeft/);
  assert.match(js, /ArrowRight/);
  assert.match(js, /Home/);
  assert.match(js, /End/);
  assert.match(js, /isRtl/);
  assert.match(js, /setTabStop/);
  assert.match(types, /export function initSegmentedButton/);
  assert.match(types, /export function initAllSegmentedButtons/);
  assert.match(
    read("preview/segmented-button.html"),
    /import "\.\.\/src\/behaviors\/segmented-button\.js"/,
  );
  assert.match(
    read("README.md"),
    /\| Segmented button \| `\.m3-segmented-button` \| `behaviors\/segmented-button\.js`/,
  );
});

test("P3 layout: supporting pane, rail compensado, rulers y pane flotante", () => {
  const tokens = read("src/tokens.css");
  const layout = read("src/components/layout.css");
  assert.match(tokens, /--md-sys-layout-supporting-pane:\s*360px;/);
  assert.match(
    layout,
    /\.m3-pane--supporting\s*\{[^}]*--m3-pane-width:\s*var\(--md-sys-layout-supporting-pane\)/s,
  );
  assert.match(
    layout,
    /\.m3-panes--rail-compensated\s*\{[^}]*grid-template-columns:/s,
  );
  assert.match(layout, /\.m3-bar-ruler\s*\{/);
  assert.match(layout, /\.m3-content-ruler\s*\{/);
  assert.match(
    layout,
    /\.m3-pane--floating\s*\{[^}]*position:\s*fixed/s,
  );
  assert.match(layout, /\.m3-pane--floating:dir\(rtl\)\s*\{/);
  assert.match(layout, /\.m3-bar-ruler:dir\(rtl\)\s*\{/);
  assert.doesNotMatch(layout, /:dir\(rtl\) \.m3-pane--floating/);
  assert.doesNotMatch(layout, /:dir\(rtl\) \.m3-bar-ruler/);
  assert.match(
    read("src/components/side-sheet.css"),
    /--m3-side-sheet-max-width:\s*var\(--md-sys-layout-side-sheet-max\)/,
  );
  const canonical = read("preview/canonical.html");
  assert.match(canonical, /m3-pane--supporting/);
  assert.match(canonical, /id="adaptativa"/);
  assert.match(canonical, /@media \(width >= 840px\)/);
  assert.match(canonical, /\.app-nav \.m3-navigation-bar\s*\{\s*display:\s*none/);
});

test("P3 targets: date picker y time picker mantienen mínimos en estrecho", () => {
  const date = component("date-picker");
  assert.match(
    date,
    /\.m3-date-picker__grid\s*\{[^}]*min-inline-size:\s*calc\(\s*7 \* var\(--m3-date-picker-date-size\)/s,
  );
  assert.match(
    date,
    /\.m3-date-picker__calendar\s*\{[^}]*overflow-x:\s*auto/s,
  );
  const time = component("time-picker");
  assert.match(
    time,
    /--m3-time-picker-dial-size:\s*max\(220px,\s*min\(256px,\s*100%\)\)/,
  );
  assert.match(
    time,
    /--m3-time-picker-handle-size:\s*max\(\s*44px,\s*calc\(var\(--m3-time-picker-dial-size\) \* 0\.1875\)\s*\)/,
  );
  assert.match(
    time,
    /\.m3-time-picker__view--dial\s*\{[^}]*overflow-x:\s*auto/s,
  );
});

test("P3 documentación: decisiones y formatos aceptados en README", () => {
  const readme = read("README.md");
  for (const pattern of [
    /Generar una paleta tonal/,
    /Pares mínimos que deben conservar/,
    /≥ 4\.5:1/,
    /único formato de tokens publicado es CSS/,
    /Tabla de datos/,
    /Swipe y arrastre/,
    /Señales de estado/,
    /Extensiones fuera de M3/,
    /m3-panes--rail-compensated/,
    /m3-pane--floating/,
    /m3-bar-ruler/,
    /m3-content-ruler/,
  ]) {
    assert.match(readme, pattern);
  }
  const tabs = component("tabs");
  assert.match(
    tabs,
    /\.m3-tabs__tab:active:not\(:disabled\):not\(\[aria-disabled="true"\]\)::before\s*\{[^}]*border-radius:/s,
  );
});
