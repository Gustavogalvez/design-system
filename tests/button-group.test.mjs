import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  ButtonGroup,
  computeOverflow,
  initButtonGroup,
  initButtonGroups,
  pressedAfterClick,
} from "../src/behaviors/button-group.js";

const css = readFileSync(
  new URL("../src/components/button-group.css", import.meta.url),
  "utf8",
);
const html = readFileSync(
  new URL("../preview/button-group.html", import.meta.url),
  "utf8",
);

test("el overflow conserva los ítems que caben y reserva el indicador", () => {
  assert.deepEqual(computeOverflow([100, 100, 100], 8, 320, 40), {
    visibleCount: 3,
    overflow: false,
  });
  assert.deepEqual(computeOverflow([100, 100, 100], 8, 250, 40), {
    visibleCount: 1,
    overflow: true,
  });
  assert.deepEqual(computeOverflow([100, 100], 8, 40, 40), {
    visibleCount: 0,
    overflow: true,
  });
  assert.deepEqual(computeOverflow([], 8, 320, 40), {
    visibleCount: 0,
    overflow: false,
  });
});

test("la selección conectada soporta single y multiple", () => {
  assert.deepEqual([...pressedAfterClick(new Set(), 1, "single")], [1]);
  assert.deepEqual([...pressedAfterClick(new Set([1]), 2, "single")], [2]);
  assert.deepEqual([...pressedAfterClick(new Set(), 1, "multiple")], [1]);
  assert.deepEqual([...pressedAfterClick(new Set([1]), 1, "multiple")], []);
  assert.deepEqual([...pressedAfterClick(new Set([1]), 2, "multiple")], [1, 2]);
});

test("el CSS dibuja selección y ancho animado sin romper el connected", () => {
  assert.match(css, /\.m3-button-group\[data-animate-width\]/);
  assert.match(css, /flex-grow:\s*1\.15/);
  assert.match(css, /flex-grow:\s*0\.925/);
  assert.match(css, /\.m3-button-group--overflow-active/);
  assert.match(css, /\.m3-button-group__item--overflowed/);
  assert.doesNotMatch(
    css,
    /\[data-overflow="auto"\]\s*\{[^}]*flex-wrap/,
  );
  assert.match(
    css,
    /\.m3-button-group--connected\s*>\s*\.m3-button\[aria-pressed="true"\]/,
  );
});

test("la preview demuestra selección, ancho y overflow", () => {
  assert.match(html, /data-m3-button-group/);
  assert.match(html, /data-select="(single|multiple)"/);
  assert.match(html, /data-animate-width/);
  assert.match(html, /data-overflow="auto"/);
  assert.match(html, /behaviors\/button-group\.js/);
});

test("el behavior exporta la API y no depende del DOM al importarse", () => {
  assert.equal(typeof ButtonGroup, "function");
  assert.equal(typeof initButtonGroup, "function");
  assert.equal(typeof initButtonGroups, "function");
});
