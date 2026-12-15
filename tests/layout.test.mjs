import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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
  assert.match(tokens, /--md-sys-layout-margin:\s*16px;/);
  assert.match(
    tokens,
    /@media \(width >= 600px\)\s*\{[\s\S]*?--md-sys-layout-margin:\s*24px/,
  );
  assert.match(tokens, /--md-sys-layout-gap:\s*24px;/);
  assert.match(tokens, /--md-sys-layout-pane-fixed:\s*360px;/);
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
