import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { scrollIndex, scrollValue } from "../src/behaviors/time-scroll.js";

const css = readFileSync(
  new URL("../src/components/time-picker.css", import.meta.url),
  "utf8",
);
const html = readFileSync(
  new URL("../preview/time-picker.html", import.meta.url),
  "utf8",
);
const js = readFileSync(
  new URL("../src/behaviors/time-scroll.js", import.meta.url),
  "utf8",
);
const picker = readFileSync(
  new URL("../src/behaviors/time-picker.js", import.meta.url),
  "utf8",
);

test("el índice de scroll parte del mínimo de la columna", () => {
  assert.equal(scrollIndex(10, 1), 9);
  assert.equal(scrollIndex(1, 1), 0);
  assert.equal(scrollIndex(12, 1), 11);
  assert.equal(scrollIndex(10, 0), 10);
  assert.equal(scrollIndex(-5, 1), 0);
  assert.equal(scrollValue(9, 1), 10);
  assert.equal(scrollValue(10, 0), 10);
  assert.equal(scrollValue(59, 0), 59);
});

test("el CSS del scroll usa 100×148 (48+52+48), slot 52 y snap centrado", () => {
  assert.match(
    css,
    /\.m3-time-picker__scroll-field\s*\{[^}]*inline-size:\s*100px[^}]*block-size:\s*var\(--m3-time-picker-scroll-height\)/s,
  );
  assert.match(css, /\.m3-time-picker__scroll-list\s*\{[^}]*scroll-snap-type:\s*y mandatory/s);
  assert.match(
    css,
    /\.m3-time-picker__scroll-option\s*\{[^}]*block-size:\s*var\(--m3-time-picker-scroll-slot\)/s,
  );
  assert.match(css, /52px \+ var\(--m3-time-picker-scroll-extra\) \* 5/);
  assert.match(css, /148px \+ var\(--m3-time-picker-scroll-extra\) \* 7\.5/);
  assert.match(
    css,
    /--m3-time-picker-scroll-extra:\s*max\(0px,\s*1rem - 16px\)/,
  );
  assert.match(
    css,
    /padding-block:\s*calc\(\s*\(var\(--m3-time-picker-scroll-height\) - var\(--m3-time-picker-scroll-slot\)\) \/\s*2\s*\)/s,
  );
  assert.match(css, /scroll-snap-align:\s*center/);
  assert.match(
    css,
    /\.m3-time-picker__scroll-option\[aria-selected="true"\]\s*\{[^}]*display-large-size/s,
  );
  assert.match(
    css,
    /\.m3-time-picker--scroll \.m3-time-picker__period\s*\{[^}]*40px[^}]*40px/s,
  );
});

test("la preview demuestra el scroll con hora, minuto y periodo", () => {
  const section = html.match(/id="tp-scroll"[\s\S]*?<\/div>\s*<input type="hidden"/)?.[0];
  assert.ok(section, "falta el picker scroll");
  assert.match(html, /m3-time-picker--scroll/);
  assert.match(section, /data-m3-time-scroll/);
  assert.match(section, /data-m3-time-scroll-field="hour"/);
  assert.match(section, /data-m3-time-scroll-field="minute"/);
  assert.match(section, /role="listbox"/);
  assert.match(section, /data-m3-time-picker-view="scroll"/);
});

test("el behavior del scroll genera opciones y emite cambios", () => {
  assert.match(js, /scroll-snap|scrollTop/);
  assert.match(js, /aria-activedescendant/);
  assert.match(js, /scrollTo/);
  assert.match(js, /targetTop/);
  assert.match(js, /removeEventListener/);
  assert.match(js, /ArrowDown/);
  assert.match(js, /onChange/);
  assert.match(picker, /initTimeScroll/);
  assert.match(picker, /data-m3-time-scroll/);
});
