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
  assert.match(
    css,
    /--m3-dialog-inline-reserve:\s*max\(\s*var\(--m3-dialog-edge\),\s*var\(--m3-dialog-margin-inline-start,\s*0px\),\s*var\(--m3-dialog-margin-inline-end,\s*0px\)\s*\)/s,
  );
  assert.match(
    css,
    /--m3-dialog-block-reserve:\s*max\(\s*var\(--m3-dialog-edge\),\s*var\(--m3-dialog-margin-block-start,\s*0px\),\s*var\(--m3-dialog-margin-block-end,\s*0px\)\s*\)/s,
  );
  for (const side of ["block-start", "block-end", "inline-start", "inline-end"]) {
    assert.match(
      css,
      new RegExp(
        `margin-${side}:\\s*var\\(--m3-dialog-margin-${side},\\s*auto\\)`,
      ),
    );
  }
  assert.match(
    css,
    /max-inline-size:\s*min\(\s*var\(--m3-dialog-max-inline-size\),\s*calc\(100% - 2 \* var\(--m3-dialog-inline-reserve\)\)\s*\)/s,
  );
  assert.match(
    css,
    /max-block-size:\s*min\(\s*calc\(100dvh - 2 \* var\(--m3-dialog-block-reserve\)\),\s*var\(--m3-dialog-max-block\)/s,
  );
  assert.match(
    css,
    /@media \(width >= 600px\)\s*\{[^}]*\.m3-dialog\s*\{[^}]*--m3-dialog-position-margin:\s*56px/s,
  );
  const modifiers = {
    ".m3-dialog--position-start": ["--m3-dialog-margin-inline-start"],
    ".m3-dialog--position-end": ["--m3-dialog-margin-inline-end"],
    ".m3-dialog--position-top-start": [
      "--m3-dialog-margin-block-start",
      "--m3-dialog-margin-inline-start",
    ],
    ".m3-dialog--position-top-end": [
      "--m3-dialog-margin-block-start",
      "--m3-dialog-margin-inline-end",
    ],
    ".m3-dialog--position-bottom-start": [
      "--m3-dialog-margin-block-end",
      "--m3-dialog-margin-inline-start",
    ],
    ".m3-dialog--position-bottom-end": [
      "--m3-dialog-margin-block-end",
      "--m3-dialog-margin-inline-end",
    ],
  };
  for (const [selector, properties] of Object.entries(modifiers)) {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const block = css.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`));
    assert.ok(block, `falta ${selector}`);
    for (const property of properties) {
      assert.match(
        block[1],
        new RegExp(`${property}:\\s*var\\(--m3-dialog-position-margin\\)`),
        `${selector}: falta ${property}`,
      );
    }
  }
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
