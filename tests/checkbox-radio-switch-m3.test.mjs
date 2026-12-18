import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const raw = {
  checkbox: read("src/components/checkbox.css"),
  radio: read("src/components/radio.css"),
  switch: read("src/components/switch.css"),
};

const clean = (source) => source.replace(/\/\*[\s\S]*?\*\//g, "");
const css = Object.fromEntries(
  Object.entries(raw).map(([name, source]) => [name, clean(source)]),
);

function blockOf(source, selector) {
  const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = selector
    .trim()
    .replace(/\s*\{$/, "")
    .split(/\s+/)
    .map(escape)
    .join("\\s+");
  const match = new RegExp(`(?:^|\\n)[ \\t]*${pattern}\\s*\\{`).exec(source);
  assert.ok(match, `falta ${selector}`);
  const open = source.indexOf("{", match.index);
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === "{") depth += 1;
    if (source[i] === "}") depth -= 1;
    if (depth === 0) return source.slice(open + 1, i);
  }
  throw new Error(`bloque sin cierre: ${selector}`);
}

/* --- Geometría publicada por M3 ------------------------------------------ */

test("checkbox M3: contenedor 18, radio 2, borde 2, icono 18, capa 40 y target 48", () => {
  const base = blockOf(css.checkbox, ".m3-checkbox {");
  assert.match(base, /min-height:\s*48px/);
  assert.match(base, /min-inline-size:\s*48px/);
  assert.match(base, /padding-inline-start:\s*15px/);
  assert.match(base, /gap:\s*var\(--space-3\)/);

  const box = blockOf(css.checkbox, ".m3-checkbox__box {");
  assert.match(box, /width:\s*18px/);
  assert.match(box, /height:\s*18px/);
  assert.match(box, /border:\s*2px solid/);
  assert.match(box, /border-radius:\s*2px/);

  const state = blockOf(css.checkbox, ".m3-checkbox__state {");
  assert.match(state, /width:\s*40px/);
  assert.match(state, /height:\s*40px/);
  assert.match(state, /border-radius:\s*var\(--md-sys-shape-corner-full\)/);

  const check = blockOf(css.checkbox, ".m3-checkbox__box::after {");
  assert.match(check, /width:\s*18px/);
  assert.match(check, /font-size:\s*18px/);

  const dash = blockOf(css.checkbox, ".m3-checkbox__box::before {");
  assert.match(dash, /width:\s*12px/);
  assert.match(dash, /height:\s*2px/);
});

test("radio M3: icono 20, anillo 2, punto 10, capa 40 y target 48", () => {
  const control = blockOf(css.radio, ".m3-radio__control {");
  assert.match(control, /inline-size:\s*48px/);
  assert.match(control, /block-size:\s*48px/);

  const ring = blockOf(css.radio, ".m3-radio__control::after {");
  assert.match(ring, /inline-size:\s*20px/);
  assert.match(ring, /block-size:\s*20px/);
  assert.match(ring, /border:\s*2px solid currentColor/);
  assert.match(ring, /border-radius:\s*var\(--md-sys-shape-corner-full\)/);

  const dot = blockOf(css.radio, ".m3-radio__dot {");
  assert.match(dot, /inline-size:\s*10px/);
  assert.match(dot, /block-size:\s*10px/);

  const state = blockOf(css.radio, ".m3-radio__control::before {");
  assert.match(state, /inline-size:\s*40px/);
  assert.match(state, /block-size:\s*40px/);
});

test("switch M3: track 52×32, borde 2, pomo 16/24/28, capa 40, icono 16 y target 48", () => {
  const base = blockOf(css.switch, ".m3-switch {");
  assert.match(base, /min-height:\s*48px/);
  assert.match(base, /gap:\s*var\(--space-3\)/);

  const track = blockOf(css.switch, ".m3-switch__track {");
  assert.match(track, /width:\s*52px/);
  assert.match(track, /height:\s*32px/);
  assert.match(track, /border:\s*2px solid/);
  assert.match(track, /border-radius:\s*var\(--md-sys-shape-corner-full\)/);

  const state = blockOf(css.switch, ".m3-switch__state {");
  assert.match(state, /width:\s*40px/);
  assert.match(state, /height:\s*40px/);

  const thumb = blockOf(css.switch, ".m3-switch__thumb {");
  assert.match(thumb, /width:\s*16px/);
  assert.match(thumb, /height:\s*16px/);

  const checked = blockOf(
    css.switch,
    ".m3-switch__input:checked ~ .m3-switch__track .m3-switch__thumb {",
  );
  assert.match(checked, /inset-inline-start:\s*22px/);
  assert.match(checked, /width:\s*24px/);
  assert.match(checked, /height:\s*24px/);

  const pressed = blockOf(
    css.switch,
    ".m3-switch:is(:active, :has(.m3-switch__input:not(:disabled):active)) .m3-switch__input:not(:disabled) ~ .m3-switch__track .m3-switch__thumb {",
  );
  assert.match(pressed, /inset-inline-start:\s*0/);
  assert.match(pressed, /width:\s*28px/);
  assert.match(pressed, /height:\s*28px/);

  const glyph = blockOf(css.switch, ".m3-switch__thumb::before,\n.m3-switch__thumb::after {");
  assert.match(glyph, /font-size:\s*16px/);
});

/* --- Foco, estado y movimiento ------------------------------------------- */

test("foco M3: los tres controles usan el token secondary a 3 px con offset 2 px", () => {
  assert.match(
    css.checkbox,
    /\.m3-checkbox__input:focus-visible ~ \.m3-checkbox__box\s*\{[^}]*outline:\s*3px solid var\(--md-sys-color-secondary\)[^}]*outline-offset:\s*2px/s,
  );
  assert.match(
    css.radio,
    /\.m3-radio__input:not\(:disabled\):focus-visible ~ \.m3-radio__label \.m3-radio__control::after\s*\{[^}]*outline:\s*3px solid var\(--md-sys-color-secondary\)[^}]*outline-offset:\s*2px/s,
  );
  assert.match(
    css.switch,
    /\.m3-switch__input:focus-visible ~ \.m3-switch__track\s*\{[^}]*outline:\s*3px solid var\(--md-sys-color-secondary\)[^}]*outline-offset:\s*2px/s,
  );
  for (const [name, source] of Object.entries(css)) {
    assert.doesNotMatch(
      source,
      /outline:\s*3px solid var\(--md-sys-color-primary\)/,
      `${name} no debe pintar el foco en primary`,
    );
  }
});

test("checkbox M3: la capa de estado del seleccionado y del error usa primary/error", () => {
  const selected = blockOf(
    css.checkbox,
    ".m3-checkbox__input:checked ~ .m3-checkbox__box,\n.m3-checkbox__input:indeterminate ~ .m3-checkbox__box {",
  );
  assert.match(
    selected,
    /--m3-checkbox-state-color:\s*var\(--md-sys-color-primary\)/,
  );
  assert.doesNotMatch(
    css.checkbox,
    /--m3-checkbox-state-color:\s*var\(--md-sys-color-on-primary\)/,
  );
  assert.doesNotMatch(
    css.checkbox,
    /--m3-checkbox-state-color:\s*var\(--md-sys-color-on-error\)/,
  );

  const errorSelected = blockOf(
    css.checkbox,
    ".m3-checkbox--error .m3-checkbox__input:checked ~ .m3-checkbox__box,\n.m3-checkbox--error .m3-checkbox__input:indeterminate ~ .m3-checkbox__box {",
  );
  assert.match(
    errorSelected,
    /--m3-checkbox-state-color:\s*var\(--md-sys-color-error\)/,
  );
});

test("pulsado: ripple CSS en los tres controles y también con teclado (input:active)", () => {
  for (const [name, source] of Object.entries(css)) {
    assert.match(
      source,
      new RegExp(`@keyframes m3-${name}-ripple\\s*\\{[\\s\\S]*?scale\\(0\\.8\\)[\\s\\S]*?scale\\(1\\)`),
      `${name} debe definir el keyframe de ripple`,
    );
    assert.match(
      source,
      new RegExp(
        `animation:\\s*m3-${name}-ripple var\\(--md-sys-motion-spatial-fast\\)`,
      ),
      `${name} debe animar la capa de estado al pulsar`,
    );
    const reduced = blockOf(source, "@media (prefers-reduced-motion: reduce) {");
    assert.match(reduced, /animation:\s*none/);
  }

  assert.match(
    css.checkbox,
    /:has\(\.m3-checkbox__input:not\(:disabled\):active\)/,
  );
  assert.match(
    css.radio,
    /:has\(\s*\.m3-radio__input:not\(:disabled, :checked\):active\s*\)/,
  );
  assert.match(
    css.switch,
    /:has\(\.m3-switch__input:not\(:disabled\):active\)/,
  );
});

test("checkbox: el glifo del check es configurable con --m3-checkbox-icon", () => {
  assert.match(
    css.checkbox,
    /content:\s*var\(--m3-checkbox-icon,\s*"check"\)/,
  );
});

/* --- Switch: configuración de iconos y tipografía ------------------------ */

test("switch: variante opt-in con icono apagado (close) y pomo de 24 px", () => {
  assert.match(
    css.switch,
    /content:\s*var\(--m3-switch-icon-on,\s*"check"\)/,
  );
  assert.match(
    css.switch,
    /content:\s*var\(--m3-switch-icon-off,\s*"close"\)/,
  );

  const offThumb = blockOf(
    css.switch,
    ".m3-switch--with-icons .m3-switch__input:not(:checked) ~ .m3-switch__track .m3-switch__thumb {",
  );
  assert.match(offThumb, /inset-inline-start:\s*2px/);
  assert.match(offThumb, /width:\s*24px/);
  assert.match(offThumb, /height:\s*24px/);

  assert.match(
    css.switch,
    /\.m3-switch--with-icons\s+\.m3-switch__input:not\(:checked\)\s+~\s+\.m3-switch__track\s+\.m3-switch__thumb::before\s*\{[^}]*opacity:\s*1/s,
  );
  assert.match(
    css.switch,
    /\.m3-switch__thumb::before\s*\{[^}]*color:\s*var\(--md-sys-color-surface-container-highest\)/s,
  );
});

test("switch: fallback de tipografía con :where no pisa utilidades ni la escala de línea", () => {
  const text = blockOf(css.switch, ":where(.m3-switch__text) {");
  assert.match(text, /font-size:\s*var\(--md-sys-typescale-body-large-size\)/);
  assert.match(
    text,
    /line-height:\s*calc\(\s*var\(--md-sys-typescale-body-large-line\)\s*\*\s*var\(--m3-type-line-scale,\s*1\)\s*\)/,
  );

  const support = blockOf(css.switch, ":where(.m3-switch__support) {");
  assert.match(support, /color:\s*var\(--md-sys-color-on-surface-variant\)/);
  assert.match(
    support,
    /font-size:\s*var\(--md-sys-typescale-body-small-size\)/,
  );
  assert.match(
    support,
    /line-height:\s*calc\(\s*var\(--md-sys-typescale-body-small-line\)\s*\*\s*var\(--m3-type-line-scale,\s*1\)\s*\)/,
  );
});

/* --- Preferencias de contraste y alta codificación ----------------------- */

test("prefers-contrast: more refuerza el foco y el deshabilitado propio", () => {
  for (const [name, source] of Object.entries(css)) {
    const more = blockOf(source, "@media (prefers-contrast: more) {");
    assert.match(
      more,
      /outline:\s*4px solid var\(--md-sys-color-on-surface\)/,
      `${name} debe reforzar su anillo de foco`,
    );
  }
  const switchMore = blockOf(
    css.switch,
    "@media (prefers-contrast: more) {",
  );
  assert.match(switchMore, /\.m3-switch__input:disabled ~ \.m3-switch__text\s*\{[^}]*opacity:\s*1/s);
  assert.match(
    switchMore,
    /\.m3-switch__input:disabled ~ \.m3-switch__text \.m3-switch__support\s*\{[^}]*color:\s*var\(--md-sys-color-on-surface\)/s,
  );
});

test("forced-colors: checkbox tiñe también la capa de estado y el apoyo deshabilitado", () => {
  const forced = blockOf(css.checkbox, "@media (forced-colors: active) {");
  assert.match(forced, /\.m3-checkbox__state\s*\{[^}]*background:\s*CanvasText/s);
  assert.match(forced, /outline-color:\s*CanvasText/);
  assert.match(forced, /GrayText/);
});

test("radio y switch mantienen texto UTF-8 limpio en sus comentarios", () => {
  for (const name of ["checkbox", "radio", "switch"]) {
    assert.doesNotMatch(raw[name], /â€|Ã[¡-¿]/);
  }
});

/* --- Previews ------------------------------------------------------------- */

test("previews: checkbox documenta teclado, RTL, 200 % y contraste", () => {
  const preview = read("preview/checkbox.html");
  assert.match(preview, /Teclado y accesibilidad/);
  assert.match(preview, /<kbd>Espacio<\/kbd>/);
  assert.match(preview, /No forma parte del comportamiento nativo/);
  assert.match(preview, /dir="rtl"/);
  assert.match(preview, /pv-text-200/);
  assert.match(preview, /prefers-contrast: more/);
});

test("previews: radio y switch reflejan anillo secondary, ripple e iconos opt-in", () => {
  const radio = read("preview/radio.html");
  assert.match(radio, /secondary/);
  assert.match(radio, /ripple|escala/i);

  const sw = read("preview/switch.html");
  assert.match(sw, /m3-switch--with-icons/);
  assert.match(sw, /--m3-switch-icon-off/);
  assert.match(
    sw,
    /\.demo-focus \.m3-switch__track\s*\{[^}]*outline:\s*3px solid var\(--md-sys-color-secondary\)/s,
  );
  assert.doesNotMatch(
    sw,
    /\.demo-focus \.m3-switch__track\s*\{[^}]*outline:\s*3px solid var\(--md-sys-color-primary\)/s,
  );
});
