import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const css = readFileSync(
  new URL("../src/components/time-picker.css", import.meta.url),
  "utf8",
);
const html = readFileSync(
  new URL("../preview/time-picker.html", import.meta.url),
  "utf8",
);
const picker = readFileSync(
  new URL("../src/behaviors/time-picker.js", import.meta.url),
  "utf8",
);
const pickerTypes = readFileSync(
  new URL("../src/behaviors/time-picker.d.ts", import.meta.url),
  "utf8",
);
const scroll = readFileSync(
  new URL("../src/behaviors/time-scroll.js", import.meta.url),
  "utf8",
);
const scrollTypes = readFileSync(
  new URL("../src/behaviors/time-scroll.d.ts", import.meta.url),
  "utf8",
);

test("geometría Expressive por defecto: 304, padding 12 y campos 100×120", () => {
  assert.match(css, /--m3-time-picker-width:\s*304px;/);
  assert.match(
    css,
    /--m3-time-picker-padding-inline:\s*var\(--space-3\)/,
  );
  assert.match(css, /--m3-time-picker-padding-block:\s*var\(--space-3\)/);
  assert.match(css, /--m3-time-picker-gap:\s*var\(--space-3\)/);
  assert.match(css, /--m3-time-picker-gap-dial:\s*var\(--space-3\)/);
  assert.match(css, /--m3-time-picker-time-width:\s*100px;/);
  assert.match(css, /--m3-time-picker-time-height:\s*120px;/);
  assert.match(css, /--m3-time-picker-separator-width:\s*16px;/);
  assert.match(css, /--m3-time-picker-field-width:\s*100px;/);
  assert.match(css, /--m3-time-picker-field-height:\s*120px;/);
});

test("periodo Expressive: píldoras 56×56 con hueco 8 y primary-container", () => {
  assert.match(css, /--m3-time-picker-period-width:\s*56px;/);
  assert.match(css, /--m3-time-picker-period-height:\s*56px;/);
  assert.match(css, /--m3-time-picker-period-gap:\s*var\(--space-2\)/);
  assert.match(
    css,
    /\.m3-time-picker__period-button\s*\{[^}]*border-radius:\s*var\(--md-sys-shape-corner-full\)/s,
  );
  assert.match(
    css,
    /\.m3-time-picker__period-button\[aria-pressed="true"\]\s*\{[^}]*background:\s*var\(--md-sys-color-primary-container\)[^}]*color:\s*var\(--md-sys-color-on-primary-container\)/s,
  );
  assert.match(
    css,
    /\.m3-time-picker__period-button\s*\{[^}]*background:\s*var\(--md-sys-color-surface-container-lowest\)[^}]*color:\s*var\(--md-sys-color-on-surface-variant\)/s,
  );
});

test("scroll con estados de campo activo, hover, disabled y foco exterior", () => {
  assert.match(
    css,
    /\.m3-time-picker__scroll-field:focus-within\s*\{[^}]*box-shadow:\s*inset 0 0 0 2px var\(--md-sys-color-primary\)/s,
  );
  assert.match(
    css,
    /\.m3-time-picker__scroll-field:has\(\.m3-time-picker__scroll-list:focus-visible\)\s*\{[^}]*outline:\s*3px solid var\(--md-sys-color-primary\)[^}]*outline-offset:\s*2px/s,
  );
  assert.match(css, /\.m3-time-picker__scroll-field::after\s*\{/);
  assert.match(
    css,
    /@media \(hover: hover\)\s*\{[^}]*\.m3-time-picker__scroll-field:hover::after/s,
  );
  assert.match(
    css,
    /\.m3-time-picker__scroll-field\[aria-disabled="true"\]\s*\{[^}]*opacity:\s*0?\.38/s,
  );
  assert.match(
    css,
    /@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?\.m3-time-picker__scroll-option/,
  );
  assert.match(
    css,
    /@media \(forced-colors: active\)\s*\{[\s\S]*?\.m3-time-picker__scroll-field/,
  );
});

test("el scroll inline usa píldoras de 40 y un campo de 148 con inactivos de 48 visibles", () => {
  assert.match(
    css,
    /\.m3-time-picker--scroll \.m3-time-picker__period\s*\{[^}]*--m3-time-picker-period-width:\s*40px[^}]*--m3-time-picker-period-height:\s*40px/s,
  );
  assert.match(css, /148px \+ var\(--m3-time-picker-scroll-extra\) \* 7\.5/);
});

test("la vista scroll de la preview incluye conmutador y vista de texto", () => {
  const section = html.match(/id="tp-scroll"[\s\S]*?name="tp-scroll"/)?.[0];
  assert.ok(section, "falta el picker scroll");
  assert.match(section, /data-m3-time-picker-toggle/);
  assert.match(section, /data-m3-time-picker-view="input"/);
  assert.match(section, /data-m3-time-picker-hour-input/);
  assert.match(section, /data-m3-time-picker-minute-input/);
  assert.match(section, /data-m3-time-picker-toggle-icon/);
});

test("el behavior conmuta scroll ⇄ input con etiqueta e icono propios", () => {
  assert.match(picker, /toggleScroll/);
  assert.match(picker, /Cambiar a campos de desplazamiento/);
  assert.match(picker, /"toggle-scroll":\s*"toggleScroll"/);
  assert.match(picker, /touch_app/);
  assert.match(pickerTypes, /toggleScroll\?: string/);
  assert.match(pickerTypes, /"toggle-scroll"\?: string/);
});

test("el behavior solo abre en input si hay scroll y bloque input", () => {
  assert.match(picker, /const hasInput = Boolean\(/);
  assert.match(
    picker,
    /hasScroll\s*\?\s*\(options\.view \?\? root\.getAttribute\("data-view"\)\)\s*===\s*"input"\s*&&\s*hasInput\s*\?\s*"input"\s*:\s*"scroll"/s,
  );
  assert.match(picker, /next === "input" && hasInput/);
  assert.match(picker, /if \(hasScroll && !hasInput\) return;/);
});

test("el error cubre periodo y columna de scroll y forced-colors respeta Highlight", () => {
  assert.match(
    css,
    /\.m3-time-picker__period\[data-invalid="true"\][\s\S]*?\.m3-time-picker__period-button\s*\{[^}]*outline:\s*2px solid var\(--md-sys-color-error\)/s,
  );
  assert.match(
    css,
    /\.m3-time-picker__scroll-field\.m3-time-picker__scroll-field\[data-invalid="true"\]/,
  );
  assert.match(
    css,
    /@media \(forced-colors: active\)\s*\{[\s\S]*?\.m3-time-picker__scroll-field:has\(\.m3-time-picker__scroll-list:focus-visible\):focus-within\s*\{[^}]*outline:\s*2px solid Highlight[^}]*outline-offset:\s*-2px/s,
  );
});

test("scroll responde a Enter y Espacio y declara labels en los tipos", () => {
  assert.match(scroll, /case "Enter":/);
  assert.match(scroll, /case " ":/);
  assert.match(scrollTypes, /labels\?:/);
});

test("etiquetas accesibles de números con «de 12» y «de 60» por defecto", () => {
  assert.match(picker, /de 12/);
  assert.match(picker, /de 60/);
});

test("el estado de error se ve también con foco y se asocia con aria-describedby", () => {
  assert.match(css, /\.m3-time-picker__error\s*\{/);
  assert.match(
    css,
    /\.m3-time-picker__input\[aria-invalid="true"\]:focus\s*\{[^}]*outline-color:\s*var\(--md-sys-color-error\)/s,
  );
  assert.match(picker, /data-m3-time-picker-error/);
  assert.match(picker, /aria-describedby/);
});

test("la preview demuestra el mensaje de error asociado", () => {
  assert.match(html, /data-m3-time-picker-error/);
  assert.match(html, /m3-time-picker__error/);
});
