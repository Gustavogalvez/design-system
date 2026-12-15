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

test("palette.css se importa antes que colors.css y publica grupos tonales", () => {
  assert.ok(
    index.indexOf('@import "./palette.css";') !== -1 &&
      index.indexOf('@import "./palette.css";') <
        index.indexOf('@import "./colors.css";'),
  );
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
});

test("los roles de sistema son alias de referencias, sin hex directos", () => {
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
  }
  assert.doesNotMatch(colors, /--md-sys-color-[\w-]+:\s*#[0-9a-f]{6}/i);
});
