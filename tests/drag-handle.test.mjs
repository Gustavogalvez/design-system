import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const CSS = readFileSync("src/components/drag-handle.css", "utf8");
const SHEET = readFileSync("src/components/bottom-sheet.css", "utf8");
const PREVIEW = readFileSync("preview/drag-handle.html", "utf8");

test("el asa mide 32 × 4, radio 2 y márgenes de 22", () => {
  assert.match(CSS, /--m3-drag-handle-width:\s*32px/);
  assert.match(CSS, /--m3-drag-handle-height:\s*4px/);
  assert.match(CSS, /--m3-drag-handle-margin:\s*22px/);
  assert.match(
    CSS,
    /border-radius:\s*calc\(var\(--m3-drag-handle-height\)\s*\/\s*2\)/,
  );
  assert.match(CSS, /margin-inline:\s*auto/);
});

test("el color sigue el token y sobrevive a forced-colors", () => {
  assert.match(
    CSS,
    /--m3-drag-handle-color:\s*var\(--md-sys-color-on-surface-variant\)/,
  );
  assert.match(CSS, /@media \(forced-colors: active\)/);
  assert.match(CSS, /background:\s*CanvasText/);
});

test("la hoja comparte la geometría y el color del asa", () => {
  assert.match(SHEET, /--m3-bottom-sheet-handle-width:\s*32px/);
  assert.match(SHEET, /--m3-bottom-sheet-handle-height:\s*4px/);
  assert.match(SHEET, /--m3-bottom-sheet-handle-area:\s*48px/);
  assert.match(SHEET, /--m3-bottom-sheet-handle-target:\s*48px/);
  assert.match(SHEET, /--m3-bottom-sheet-handle-opacity:\s*0\.4/);
  assert.match(
    SHEET,
    /--m3-bottom-sheet-handle-color:\s*var\(--md-sys-color-on-surface-variant\)/,
  );
  assert.match(
    SHEET,
    /\.m3-bottom-sheet__handle-bar\s*\{[^}]*border-radius:\s*var\(--md-sys-shape-corner-full\)/,
  );
  assert.match(
    SHEET,
    /\.m3-bottom-sheet__handle-bar\s*\{[^}]*background:\s*color-mix\(/s,
  );
});

test("la preview documenta el componente con el rol decorativo", () => {
  assert.match(PREVIEW, /src\/components\/drag-handle\.css/);
  const handles = [
    ...PREVIEW.matchAll(/<span\b[^>]*class="m3-drag-handle"[\s\S]*?>/g),
  ].map((match) => match[0]);
  assert.equal(handles.length, 5);
  for (const handle of handles) {
    assert.match(handle, /aria-hidden="true"/);
  }
});
