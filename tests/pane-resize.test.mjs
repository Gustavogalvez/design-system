import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  initAllPaneResizes,
  initPaneResize,
} from "../src/behaviors/pane-resize.js";

test("pane-resize exporta la API y valida el handle", () => {
  assert.equal(typeof initPaneResize, "function");
  assert.equal(typeof initAllPaneResizes, "function");
  assert.throws(() => initPaneResize(null), TypeError);
  assert.deepEqual(initAllPaneResizes({ querySelectorAll: () => [] }), []);
});

test("pane-resize tiene declaración TypeScript y CSS de resizer", () => {
  const types = readFileSync(
    new URL("../src/behaviors/pane-resize.d.ts", import.meta.url),
    "utf8",
  );
  assert.match(types, /export function initPaneResize/);
  assert.match(types, /export function initAllPaneResizes/);
  assert.match(types, /snap\?: boolean \| PaneResizeSnapPoint\[\]/);
  assert.match(types, /persist\?: boolean \| string/);
  assert.match(types, /flexible\?: boolean/);
  const behavior = readFileSync(
    new URL("../src/behaviors/pane-resize.js", import.meta.url),
    "utf8",
  );
  assert.match(behavior, /snapWidth/);
  assert.match(behavior, /localStorage/);
  assert.match(behavior, /flex-basis/);
  assert.match(behavior, /min < 0/);
  const css = readFileSync(
    new URL("../src/components/layout.css", import.meta.url),
    "utf8",
  );
  assert.match(css, /\.m3-pane-resizer\s*\{/);
  assert.match(css, /cursor:\s*col-resize/);
});
