import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const component = (name) =>
  readFileSync(new URL(`../src/components/${name}.css`, import.meta.url), "utf8");

test("Button conserva padding vertical con línea base fija", () => {
  const css = component("button");
  assert.match(css, /--m3-button-label-line-base:\s*20px;/);
  assert.match(
    css,
    /padding-block:\s*max\(\s*0px,\s*calc\(\s*\(var\(--m3-button-height\)\s*-\s*var\(--m3-button-label-line-base\)\)\s*\/\s*2/s,
  );
  assert.match(
    css,
    /\.m3-button--md\s*\{[^}]*--m3-button-label-line-base:\s*24px/s,
  );
  assert.match(
    css,
    /\.m3-button--lg\s*\{[^}]*--m3-button-label-line-base:\s*32px/s,
  );
  assert.match(
    css,
    /\.m3-button--xl\s*\{[^}]*--m3-button-label-line-base:\s*40px/s,
  );
});

test("Button, Icon button y Dialog usan el pulsado del 10 % y Button aísla la capa", () => {
  for (const name of ["button", "icon-button", "dialog"]) {
    const css = component(name);
    const pressed = css.match(
      /--m3-(?:button-pressed-opacity|icon-button-pressed-opacity|dialog-action-pressed):\s*([^;]+);/,
    );
    assert.ok(pressed, `falta token de pulsado en ${name}`);
    assert.match(pressed[1], /var\(--state-pressed\)|0\.1\b/);
  }
  assert.match(
    component("button"),
    /\.m3-button::before\s*\{[^}]*z-index:\s*-1/s,
  );
});

test("Button amplía el target a 44 px en puntero fino y 48 en coarse", () => {
  const css = component("button");
  assert.match(
    css,
    /@media \(pointer: fine\)\s*\{[\s\S]*?\.m3-button--xs::after,[\s\S]*?\.m3-button--sm::after[\s\S]*?calc\(-6px - var\(--m3-button-border-width/s,
  );
  assert.match(
    css,
    /@media \(pointer: coarse\)\s*\{[\s\S]*?calc\(-4px - var\(--m3-button-border-width/s,
  );
});

test("Dialog apila acciones sin invertir el orden del DOM", () => {
  const css = component("dialog");
  assert.doesNotMatch(css, /column-reverse/);
  assert.match(
    css,
    /@media \(width < 360px\)\s*\{[\s\S]*?\.m3-dialog__actions\s*\{[^}]*flex-direction:\s*column\b/s,
  );
});

test("Segmented button mantiene target 48 con densidad", () => {
  const css = component("segmented-button");
  assert.match(
    css,
    /\.m3-segmented-button__segment::after\s*\{[^}]*inset-block:\s*calc\(\(100% - 48px\) \/ 2\)/s,
  );
});


