import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as dialog from "../src/behaviors/dialog.js";

test("el behavior exporta la API y no depende del DOM al importarse", () => {
  assert.equal(typeof dialog.initDialog, "function");
  assert.equal(typeof dialog.initAllDialogs, "function");
  assert.throws(() => dialog.initDialog(null), TypeError);
  assert.throws(() => dialog.initDialog({ querySelector: () => null }), TypeError);
  assert.deepEqual(dialog.initAllDialogs(), []);
});

test("el CSS del cuerpo declara scroll propio", () => {
  const css = readFileSync("src/components/dialog.css", "utf8");
  assert.match(css, /\.m3-dialog__body\s*\{[^}]*overflow(?:-y)?:\s*auto/);
});

test("la preview del diálogo importa el behavior", () => {
  const html = readFileSync("preview/dialog.html", "utf8");
  assert.match(html, /src\/behaviors\/dialog\.js/);
});
