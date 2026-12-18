import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const component = () =>
  readFileSync(new URL("../src/components/dialog.css", import.meta.url), "utf8");
const preview = () =>
  readFileSync(new URL("../preview/dialog.html", import.meta.url), "utf8");

test("pantalla completa usa el panel de tokens M3: surface y surface-container al scrollear", () => {
  const css = component();
  assert.match(
    css,
    /\.m3-dialog\s*\{[^}]*--m3-dialog-container-color:\s*var\(--md-sys-color-surface-container-high\)/s,
  );
  assert.match(
    css,
    /\.m3-dialog--full-screen\s*\{[^}]*--m3-dialog-container-color:\s*var\(--md-sys-color-surface\)/s,
  );
  assert.match(
    css,
    /\.m3-dialog--full-screen\[data-m3-dialog-scrolled\]\s*\{[^}]*--m3-dialog-container-color:\s*var\(--md-sys-color-surface-container\)/s,
  );
  assert.match(
    css,
    /\.m3-dialog--full-screen\s*\{[^}]*transition:[^;]*background-color\s+var\(--md-sys-motion-effects-default\)/s,
  );
  assert.match(
    css,
    /--text-field-label-background:\s*var\(--m3-dialog-container-color\)/,
  );
});

test("separador y cierre usan los roles M3 por variante", () => {
  const css = component();
  assert.match(
    css,
    /--m3-dialog-divider-color:\s*var\(--md-sys-color-outline\)/,
  );
  assert.match(
    css,
    /\.m3-dialog__divider\s*\{[^}]*var\(--m3-dialog-divider-color\)/s,
  );
  assert.match(
    css,
    /\.m3-dialog--full-screen\s*\{[^}]*--m3-dialog-divider-color:\s*var\(--md-sys-color-surface-variant\)/s,
  );
  assert.match(
    css,
    /--m3-dialog-close-color:\s*var\(--md-sys-color-on-surface-variant\)/,
  );
  assert.match(
    css,
    /\.m3-dialog--full-screen\s*\{[^}]*--m3-dialog-close-color:\s*var\(--md-sys-color-on-surface\)/s,
  );
  assert.match(
    css,
    /\.m3-dialog__icon-button:disabled\s*\{[^}]*var\(--m3-dialog-close-color\)/s,
  );
});

test("el básico admite posicionamiento personalizado con margen M3 de 56 px", () => {
  const css = component();
  assert.match(css, /--m3-dialog-margin-block:\s*auto;/);
  assert.match(css, /--m3-dialog-margin-inline:\s*auto;/);
  assert.match(
    css,
    /\.m3-dialog\s*\{[^}]*margin-block:\s*var\(--m3-dialog-margin-block\)/s,
  );
  assert.match(
    css,
    /\.m3-dialog\s*\{[^}]*margin-inline:\s*var\(--m3-dialog-margin-inline\)/s,
  );
  assert.match(
    css,
    /@media \(width >= 600px\)\s*\{[^}]*\.m3-dialog\s*\{[^}]*--m3-dialog-position-margin:\s*56px/s,
  );
  for (const selector of [
    ".m3-dialog--position-start",
    ".m3-dialog--position-end",
    ".m3-dialog--position-top-start",
    ".m3-dialog--position-top-end",
    ".m3-dialog--position-bottom-start",
    ".m3-dialog--position-bottom-end",
  ]) {
    assert.ok(css.includes(selector), `falta ${selector}`);
  }
  assert.match(
    css,
    /--m3-dialog-clearance:\s*var\(--m3-dialog-position-margin\)/,
  );
});

test("la preview alinea roles, textos y formulario nativo con la guía", () => {
  const html = preview();
  const text = html.replace(/\s+/g, " ");
  const dialogTags = html.match(/<dialog\b[^>]*>/g) ?? [];
  assert.ok(dialogTags.length > 0);
  for (const tag of dialogTags) {
    if (tag.includes("m3-dialog--full-screen")) continue;
    assert.match(tag, /role="alertdialog"/, `básico sin alertdialog: ${tag}`);
  }
  assert.match(text, /8 % en hover, 10 % en foco y 10 % en pulsado/);
  assert.doesNotMatch(text, /8 % en hover y en pulsado/);
  assert.doesNotMatch(text, /con la confirmación arriba/);
  assert.doesNotMatch(text, /mide 240 px/);
  assert.match(html, /m3-dialog--position-end/);
  assert.match(html, /<form[^>]*id="fs-form-el"[^>]*method="dialog"/);
  assert.match(html, /type="submit"[^>]*form="fs-form-el"/);
});
