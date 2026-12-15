import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const palette = readFileSync(
  new URL("../src/palette.css", import.meta.url),
  "utf8",
);
const colors = readFileSync(
  new URL("../src/colors.css", import.meta.url),
  "utf8",
);
const index = readFileSync(
  new URL("../src/index.css", import.meta.url),
  "utf8",
);
const pkg = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8"),
);

function paletteTokens() {
  const tokens = {};
  for (const match of palette.matchAll(
    /(--md-ref-palette-[\w-]+):\s*(#[0-9a-f]{6});/gi,
  )) {
    assert.equal(tokens[match[1]], undefined, `tono duplicado: ${match[1]}`);
    tokens[match[1]] = match[2].toLowerCase();
  }
  return tokens;
}

test("palette.css publica grupos tonales y colors.css lo importa antes de las reglas", () => {
  assert.ok(paletteTokens()["--md-ref-palette-primary-41"]);
  for (const group of [
    "primary",
    "secondary",
    "tertiary",
    "neutral",
    "neutral-variant",
    "error",
    "success",
    "warning",
  ]) {
    assert.match(
      palette,
      new RegExp(`--md-ref-palette-${group}-\\d+:\\s*#[0-9a-f]{6}`, "i"),
    );
  }
  const firstRule = colors.indexOf(":root");
  const paletteImport = colors.indexOf('@import "./palette.css";');
  assert.ok(paletteImport !== -1 && paletteImport < firstRule);
  assert.match(index, /@import "\.\/colors\.css";/);
  assert.equal(pkg.exports["./colors.css"], "./src/colors.css");
  assert.equal(pkg.exports["./palette.css"], "./src/palette.css");
});

test("los roles de sistema son alias de referencias existentes, sin hex directos", () => {
  const tokens = paletteTokens();
  const declarations = [
    ...colors.matchAll(/--md-sys-color-[\w-]+:\s*([^;]+);/g),
  ].map((match) => match[1].trim());
  assert.ok(declarations.length >= 57 * 3);
  for (const value of declarations) {
    assert.match(
      value,
      /^var\(--md-ref-palette-(?:source|[\w-]+-\d+)/,
      `rol no aliaseado: ${value}`,
    );
    const ref = value.match(/var\((--md-ref-palette-[\w-]+)/)?.[1];
    if (ref && ref !== "--md-ref-palette-source") {
      assert.ok(tokens[ref], `referencia inexistente: ${ref}`);
    }
  }
  assert.doesNotMatch(colors, /--md-sys-color-[\w-]+:\s*#[0-9a-f]{6}/i);
});
