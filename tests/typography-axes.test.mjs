import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const tokens = readFileSync(
  new URL("../src/tokens.css", import.meta.url),
  "utf8",
);
const base = readFileSync(new URL("../src/base.css", import.meta.url), "utf8");
const fonts = readFileSync(
  new URL("../preview/fonts/fonts.css", import.meta.url),
  "utf8",
);
const preview = readFileSync(
  new URL("../preview/typography.html", import.meta.url),
  "utf8",
);

test("publica los ejes GRAD, wdth y slnt como tokens", () => {
  assert.match(tokens, /--md-sys-typescale-axis-grade:\s*0;/);
  assert.match(tokens, /--md-sys-typescale-axis-width:\s*100;/);
  assert.match(tokens, /--md-sys-typescale-axis-slant:\s*0;/);
});

test("cada familia de tipografía aplica los tres ejes", () => {
  const settings = [
    ...base.matchAll(/font-variation-settings:\s*([\s\S]*?);/g),
  ].map((match) => match[1]);
  assert.ok(settings.length >= 3, "faltan familias con ejes");
  for (const value of settings) {
    assert.match(value, /"GRAD"\s*var\(--md-sys-typescale-axis-grade\)/);
    assert.match(value, /"wdth"\s*var\(--md-sys-typescale-axis-width\)/);
    assert.match(value, /"slnt"\s*var\(--md-sys-typescale-axis-slant\)/);
  }
});

test("expone utilidades para grade, width y slant", () => {
  assert.match(
    base,
    /\.m3-type-axis--grade-low\s*\{[^}]*--md-sys-typescale-axis-grade:\s*-100/s,
  );
  assert.match(
    base,
    /\.m3-type-axis--grade-high\s*\{[^}]*--md-sys-typescale-axis-grade:\s*150/s,
  );
  assert.match(
    base,
    /\.m3-type-axis--width-narrow\s*\{[^}]*--md-sys-typescale-axis-width:\s*75/s,
  );
  assert.match(
    base,
    /\.m3-type-axis--width-wide\s*\{[^}]*--md-sys-typescale-axis-width:\s*125/s,
  );
  assert.match(
    base,
    /\.m3-type-axis--slanted\s*\{[^}]*--md-sys-typescale-axis-slant:\s*-10/s,
  );
});

test("la preview carga Roboto Flex local con GRAD/wdth/slnt y los demuestra", () => {
  // F-03/F-04: ya no se carga de Google; la variable local conserva los ejes.
  assert.match(preview, /\/preview\/fonts\/fonts\.css/);
  assert.match(fonts, /font-family: 'Roboto Flex'/);
  assert.match(fonts, /font-stretch: 25% 151%/);
  assert.match(fonts, /font-style: oblique 0deg 10deg/);
  assert.match(fonts, /font-weight: 100 1000/);
  assert.match(preview, /id="ejes"/);
  assert.match(preview, /m3-type-axis--grade-low/);
  assert.match(preview, /m3-type-axis--width-wide/);
  assert.match(preview, /m3-type-axis--slanted/);
});
