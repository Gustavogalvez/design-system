import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const behavior = readFileSync(
  new URL("../src/behaviors/date-picker.js", import.meta.url),
  "utf8",
);
const preview = readFileSync(
  new URL("../preview/date-picker.html", import.meta.url),
  "utf8",
);
const css = readFileSync(
  new URL("../src/components/date-picker.css", import.meta.url),
  "utf8",
);

test("el behavior usa showModal/close nativos con fallback para div", () => {
  assert.match(behavior, /showModal\s*\(/);
  assert.match(behavior, /\.close\s*\(/);
  assert.match(behavior, /instanceof HTMLDialogElement|tagName === "DIALOG"/);
  assert.match(behavior, /addEventListener\("close", this\._onDialogClose\)/);
  assert.match(behavior, /_onDialogClose\(\)/);
});

test("la preview viva del modal usa <dialog> sin role duplicado", () => {
  assert.match(
    preview,
    /<dialog[^>]*class="m3-date-picker-modal"[^>]*id="dp-live-layer"/,
  );
  assert.doesNotMatch(preview, /id="dp-live"[^>]*role="dialog"/);
});

test("CSS resetea dialog y estiliza el backdrop", () => {
  assert.match(css, /dialog\.m3-date-picker-modal\s*\{/);
  assert.match(css, /dialog\.m3-date-picker-modal::backdrop/);
  assert.match(css, /dialog\.m3-date-picker-modal:not\(\[open\]\)/);
});
