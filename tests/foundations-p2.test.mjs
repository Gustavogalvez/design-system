import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const component = (name) => read(`src/components/${name}.css`);

test("densidad P1: menús excluidos y targets de lista/field con suelo 48", () => {
  const density = read("src/density.css");
  assert.match(density, /Menús, snackbars y diálogos quedan excluidos/);
  assert.doesNotMatch(component("menu"), /var\(--m3-density-offset/);
  assert.doesNotMatch(component("menu"), /--m3-menu-item-height:\s*calc\(/);
  assert.match(
    component("list"),
    /\.m3-list__item\s*\{[^}]*--m3-list-item-height:\s*max\(\s*48px,\s*calc\(56px \+ var\(--m3-density-offset, 0px\)\)\s*\)/s,
  );
  assert.match(
    component("field"),
    /--md-comp-field-height:\s*max\(\s*48px,\s*calc\(3\.5rem \+ var\(--m3-density-offset, 0px\)\)\s*\)/s,
  );
  assert.match(
    component("list"),
    /\.m3-list__item--three-line\s*\{[^}]*--m3-list-item-height:\s*max\(\s*48px,\s*calc\(88px \+ var\(--m3-density-offset, 0px\)\)\s*\)/s,
  );
});

test("targets de puntero fino a 44 px en chip y acciones de dialog/date picker", () => {
  assert.match(
    component("chip"),
    /@media \(pointer: fine\)\s*\{[\s\S]*?\.m3-chip::after\s*\{[^}]*inset:\s*calc\(-6px - var\(--m3-chip-border-width/s,
  );
  assert.match(
    component("chip"),
    /@media \(pointer: coarse\)\s*\{[\s\S]*?\.m3-chip::after\s*\{[^}]*inset:\s*calc\(-8px - var\(--m3-chip-border-width/s,
  );
  for (const [name, selector] of [
    ["dialog", ".m3-dialog__action::after"],
    ["date-picker", ".m3-date-picker__action::after"],
  ]) {
    const css = component(name);
    assert.match(
      css,
      new RegExp(
        `@media \\(pointer: fine\\)\\s*\\{[\\s\\S]*?${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{[^}]*inset:\\s*-2px`,
      ),
    );
    assert.match(
      css,
      new RegExp(
        `@media \\(pointer: coarse\\)\\s*\\{[\\s\\S]*?${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{[^}]*inset:\\s*-4px`,
      ),
    );
  }
});

test("capa componente: alias --md-comp-* y contrato --m3-* documentados", () => {
  const aliases = [
    ["button", "button-height", "40px"],
    ["button", "button-padding-inline", "var(--space-4)"],
    ["button", "button-gap", "var(--space-2)"],
    ["button", "button-icon-size", "20px"],
    ["field", "field-height", "max("],
    ["field", "field-padding", "var(--space-4)"],
    ["chip", "chip-height", "32px"],
    ["icon-button", "icon-button-size", "40px"],
    ["dialog", "dialog-padding", "var(--space-5)"],
    ["tabs", "tabs-height", "48px"],
    ["tabs", "tabs-indicator-height", "3px"],
  ];
  for (const [file, role, value] of aliases) {
    const css = component(file);
    assert.match(
      css,
      new RegExp(`--md-comp-${role}:\\s*${value.replace(/[()]/g, "\\$&")}`),
      `${file}: falta --md-comp-${role}`,
    );
    assert.match(
      css,
      new RegExp(`--m3-${role}:\\s*var\\(--md-comp-${role}\\)`),
      `${file}: --m3-${role} no consume el alias`,
    );
  }
  const readme = read("README.md");
  assert.match(readme, /--md-comp-<componente>-<rol>/);
  assert.match(readme, /--md-comp-button-height/);
  assert.match(readme, /contrato estable de la capa de componente/);
  // Las tallas alimentan el alias, no pisan `--m3-*` (un override de alias
  // debe funcionar también con .m3-button--sm/--xs/--md/--lg/--xl).
  const button = component("button");
  assert.equal((button.match(/--m3-button-height:/g) || []).length, 1);
  assert.equal((button.match(/--m3-button-padding-inline:/g) || []).length, 1);
  assert.equal((button.match(/--m3-button-gap:/g) || []).length, 1);
  assert.equal((button.match(/--m3-button-icon-size:/g) || []).length, 1);
  for (const value of ["32px", "56px", "96px", "136px"]) {
    assert.match(button, new RegExp(`--md-comp-button-height:\\s*${value}`));
  }
  const iconButton = component("icon-button");
  assert.equal((iconButton.match(/--m3-icon-button-size:/g) || []).length, 1);
  for (const value of ["32px", "56px", "96px", "136px"]) {
    assert.match(
      iconButton,
      new RegExp(`--md-comp-icon-button-size:\\s*${value}`),
    );
  }
  const splitButton = component("split-button");
  assert.match(
    splitButton,
    /\.m3-split-button \.m3-split-button__main,[^{]*\{[^}]*--md-comp-button-height:\s*var\(--m3-split-button-height\)[^}]*--md-comp-button-gap:\s*var\(--m3-split-button-main-gap\)/s,
  );
});

test("layout: los tokens de densidad se redeclaran en subárboles", () => {
  const tokens = read("src/tokens.css");
  assert.match(
    tokens,
    /:root,\s*\[data-m3-density\]\s*\{[\s\S]*?--md-sys-layout-margin:\s*max\([\s\S]*?--md-sys-layout-gap:\s*max\([\s\S]*?--m3-density-offset/s,
  );
});

test("split button: el toggle en :active usa --state-pressed (10 %)", () => {
  const css = component("split-button");
  const active = css.match(
    /\.m3-split-button__toggle:active:not\(:disabled\)::before\s*\{([^}]*)\}/,
  )?.[1];
  assert.ok(active, "falta la regla :active del toggle");
  assert.match(active, /opacity:\s*var\(--state-pressed\)/);
  assert.doesNotMatch(active, /--state-hover/);
});
