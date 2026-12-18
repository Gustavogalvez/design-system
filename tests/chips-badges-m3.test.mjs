import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const block = (css, selector) => {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return css.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`, "s"))?.[1];
};

const chip = stripComments(read("src/components/chip.css"));
const badge = stripComments(read("src/components/badge.css"));
const chipPreview = read("preview/chip.html");
const badgePreview = read("preview/badge.html");

test("Chip: geometría Expressive de 4 dp y hueco de check de 30", () => {
  const base = block(chip, ".m3-chip");
  assert.ok(base, "falta el bloque base del chip");
  assert.match(base, /--m3-chip-gap:\s*var\(--space-1\)/);
  assert.match(base, /gap:\s*var\(--m3-chip-gap\)/);
  assert.match(
    chip,
    /--m3-chip-gap:\s*var\(--space-2\)/,
    "assist/suggestion baseline conservan el hueco de 8",
  );
  assert.match(
    chip,
    /padding-inline-start:\s*calc\(var\(--space-2\)\s*\+\s*var\(--space-4-5\)\s*\+\s*var\(--space-1\)\)/,
  );
  assert.doesNotMatch(chip, /var\(--space-2\)\s*\*\s*2\s*\+\s*var\(--space-4-5\)/);
});

test("Chip: icono hereda la tinta, media 24 y deshabilitado atenúa avatar y media", () => {
  assert.doesNotMatch(chip, /\.m3-chip > \.m3-icon\s*\{[^}]*color:\s*var\(--md-sys-color-primary\)/s);
  assert.match(chip, /\.m3-chip > \.m3-icon\s*\{[^}]*color:\s*(?:inherit|var\(--m3-chip-icon-color\))/s);
  assert.match(
    chip,
    /\.m3-chip--assistive,\s*\.m3-chip--suggestion\s*\{[^}]*--m3-chip-gap:\s*var\(--space-2\)/s,
  );
  assert.doesNotMatch(
    chip,
    /\.m3-chip--assistive\s*\{[^}]*color:\s*var\(--md-sys-color-on-surface\)/s,
  );
  const media = block(chip, ".m3-chip__media");
  assert.ok(media, "falta .m3-chip__media");
  assert.match(media, /inline-size:\s*24px/);
  assert.match(media, /block-size:\s*24px/);
  assert.match(
    chip,
    /\.m3-chip:disabled\s*>\s*\.m3-chip__avatar,\s*\.m3-chip:disabled\s*>\s*\.m3-chip__media\s*\{[^}]*opacity:\s*0\.38/s,
  );
});

test("Chip: assist y suggestion ignoran el estado de selección", () => {
  const selected = chip.match(
    /\.m3-chip:is\(\.m3-chip--selected, \[aria-pressed="true"\], \[aria-selected="true"\]\)([^{]*)\{([^}]*)\}/s,
  );
  assert.ok(selected, "falta la regla de selección");
  assert.match(
    selected[1],
    /:not\([^)]*\.m3-chip--assistive[^)]*\.m3-chip--suggestion|:not\([^)]*\.m3-chip--suggestion[^)]*\.m3-chip--assistive/,
  );
  const previewSuggestions = chipPreview.match(
    /aria-label="Sugerencias"[\s\S]*?<\/section>/,
  )?.[0];
  assert.ok(previewSuggestions);
  assert.doesNotMatch(previewSuggestions, /m3-chip--suggestion[^"]*m3-chip--selected/);
  assert.doesNotMatch(previewSuggestions, /aria-pressed="true"/);
});

test("Chip: input sin avatar aplica forma Expressive 12 → píldora → 8 al pulsar", () => {
  const inputShape = chip.match(
    /\.m3-chip--input:not\(:has\(> \.m3-chip__avatar\)\)\s*\{([^}]*)\}/s,
  );
  assert.ok(inputShape, "falta el bloque de forma Expressive del input");
  assert.match(inputShape[1], /--m3-chip-radius:\s*var\(--md-sys-shape-corner-medium\)/);
  assert.match(
    inputShape[1],
    /--m3-chip-pressed-radius:\s*var\(--md-sys-shape-corner-small\)/,
  );
  assert.match(
    inputShape[1],
    /--m3-chip-selected-radius:\s*calc\(var\(--m3-chip-height\)\s*\/\s*2\)/,
  );
  assert.match(
    chip,
    /\.m3-chip--input:not\(:has\(> \.m3-chip__avatar\)\):is\(\s*\.m3-chip--selected,[\s\S]*?\)\s*\{[^}]*border-radius:\s*var\(--m3-chip-selected-radius\)/,
  );
  assert.match(
    chip,
    /\.m3-chip--input:not\(:has\(> \.m3-chip__avatar\)\):active:not\(:disabled\)\s*\{[^}]*border-radius:\s*var\(--m3-chip-pressed-radius\)/,
  );
});

test("Chip: multiacción con ancho mínimo 88 y objetivos de 48", () => {
  assert.match(
    chip,
    /\.m3-chip:has\(>\s*:is\(\.m3-chip__close,\s*\.m3-chip__trailing\)\)\s*\{[^}]*min-inline-size:\s*88px/s,
  );
  assert.match(
    chip,
    /@media \(pointer: fine\)\s*\{[\s\S]*?\.m3-chip:has\(>\s*:is\(\.m3-chip__close,\s*\.m3-chip__trailing\)\)::after\s*\{[^}]*inset:\s*calc\(-8px - var\(--m3-chip-border-width/s,
  );
  const multi = block(chip, ".m3-chip-multi");
  assert.ok(multi, "falta el contenedor de multiacción");
  assert.match(multi, /position:\s*relative/);
  assert.match(multi, /min-inline-size:\s*88px/);
  assert.match(
    chip,
    /\.m3-chip-multi\s*>\s*\.m3-chip\s*\{[^}]*padding-inline-end:\s*calc\(var\(--m3-chip-action-width\)\s*-\s*var\(--space-1\)\)/s,
  );
  assert.doesNotMatch(chip, /:has\([^)]*:has\(/, "sin :has() anidado");
  const action = block(chip, ".m3-chip-multi > .m3-chip__action");
  assert.ok(action, "falta el objetivo secundario");
  assert.match(action, /position:\s*absolute/);
  assert.match(action, /inline-size:\s*var\(--m3-chip-action-width\)/);
  assert.match(
    chip,
    /\.m3-chip-multi\s*>\s*\.m3-chip__action::after\s*\{[^}]*inset-block:\s*-8px[^}]*inset-inline:\s*-7px/s,
  );
  assert.match(
    chip,
    /\.m3-chip-multi\s*>\s*\.m3-chip::after\s*\{[^}]*inset:\s*calc\(-8px - var\(--m3-chip-border-width/s,
  );
  assert.match(
    chip,
    /\.m3-chip-multi:has\(>\s*\.m3-chip:disabled\)\s*>\s*\.m3-chip__action\s*\{[^}]*pointer-events:\s*none/s,
  );
  assert.match(
    chip,
    /\.m3-chip-multi:has\(>\s*\.m3-chip:disabled\)\s*>\s*\.m3-chip__action::before\s*\{[^}]*opacity:\s*0/s,
  );
  assert.match(chipPreview, /class="m3-chip-multi"/);
  assert.match(chipPreview, /class="m3-chip__action"[^>]*aria-label="Quitar/);
  assert.match(
    chipPreview,
    /m3-chip--input"[^>]*disabled[\s\S]{0,220}class="m3-chip__action"[\s\S]{0,120}disabled/s,
  );
});

test("Chip: foco con rol secondary y preview al día", () => {
  assert.match(
    chip,
    /\.m3-chip:focus-visible\s*\{[^}]*outline-color:\s*var\(--md-sys-color-secondary\)/s,
  );
  assert.match(
    chipPreview,
    /\.demo-focus\s*\{[^}]*outline:\s*3px solid var\(--md-sys-color-secondary\)/s,
  );
  assert.match(chipPreview, /hueco\s+de\s+30|8 \+ 18 \+ 4|30\s*(?:px|dp)/i);
  assert.match(chipPreview, /m3-chip__media[^>]*24|24\s*px/i);
});

test("Badge: radios literales 8/3, sin recorte CSS y colores tokenizados", () => {
  const base = block(badge, ".m3-badge");
  assert.ok(base);
  assert.match(base, /border-radius:\s*var\(--md-sys-shape-corner-small\)/);
  assert.doesNotMatch(base, /max-inline-size:\s*34px/);
  assert.doesNotMatch(base, /overflow:\s*(?:clip|hidden)/);
  assert.match(base, /--m3-badge-container-color:\s*var\(--md-sys-color-error\)/);
  assert.match(base, /--m3-badge-label-color:\s*var\(--md-sys-color-on-error\)/);
  assert.match(base, /background:\s*var\(--m3-badge-container-color\)/);
  assert.match(base, /color:\s*var\(--m3-badge-label-color\)/);
  const dot = block(badge, ".m3-badge--dot");
  assert.ok(dot);
  assert.match(dot, /border-radius:\s*3px/);
});

test("Badge: anclaje normalizado para cualquier icono y RTL lógico", () => {
  const anchor = block(badge, ".m3-badge-anchor > .m3-badge");
  assert.ok(anchor);
  assert.match(anchor, /inset-block-start:\s*-2px/);
  assert.match(anchor, /inset-inline-start:\s*calc\(100% - 12px\)/);
  assert.doesNotMatch(anchor, /inset-inline-start:\s*50%/);
  assert.match(badgePreview, /m3-icon m3-icon--20/);
  assert.match(badgePreview, /m3-icon m3-icon--32/);
});

test("Badge: preview anuncia el dato después del destino", () => {
  assert.doesNotMatch(badgePreview, /aria-label="(?:3|12|128|999\+)/);
  assert.doesNotMatch(badgePreview, /aria-label="(?:3|12|128) (?:Mensajes|Bandeja|Comentarios)/);
  assert.match(
    badgePreview,
    /Mensajes<span class="visually-hidden">,\s*3 sin leer<\/span>/,
  );
  assert.match(
    badgePreview,
    /Bandeja<span class="visually-hidden">,\s*12 sin leer<\/span>/,
  );
  assert.match(
    badgePreview,
    /Comentarios<span class="visually-hidden">,\s*128 sin leer<\/span>/,
  );
});
