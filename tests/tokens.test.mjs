import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const colors = readFileSync(new URL("../src/colors.css", import.meta.url), "utf8");
const palette = readFileSync(new URL("../src/palette.css", import.meta.url), "utf8");
const tokens = readFileSync(new URL("../src/tokens.css", import.meta.url), "utf8");
const icons = readFileSync(new URL("../src/icons.css", import.meta.url), "utf8");
const base = readFileSync(new URL("../src/base.css", import.meta.url), "utf8");
const snackbar = readFileSync(
  new URL("../src/components/snackbar.css", import.meta.url),
  "utf8",
);
const tooltip = readFileSync(
  new URL("../src/components/tooltip.css", import.meta.url),
  "utf8",
);

function block(source, selector) {
  const start = source.indexOf(selector);
  assert.notEqual(start, -1, `falta el bloque ${selector}`);
  const open = source.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === "{") depth += 1;
    if (source[i] === "}") depth -= 1;
    if (depth === 0) return source.slice(open + 1, i);
  }
  throw new Error(`bloque sin cierre: ${selector}`);
}

function mediaBlock(source, query) {
  const start = source.indexOf(query);
  assert.notEqual(start, -1, `falta ${query}`);
  const open = source.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === "{") depth += 1;
    if (source[i] === "}") depth -= 1;
    if (depth === 0) {
      const inner = source.slice(open + 1, i);
      return propsOf(block(inner, ":root:not([data-mode])"));
    }
  }
  throw new Error(`media sin cierre: ${query}`);
}

function paletteHex() {
  const values = {};
  for (const match of block(palette, ":root").matchAll(
    /(--md-ref-palette-[\w-]+):\s*(#[0-9a-f]{6})/gi,
  )) {
    values[match[1]] = match[2].toLowerCase();
  }
  return values;
}

function propsOf(text) {
  const refs = paletteHex();
  const values = {};
  for (const match of text.matchAll(
    /(--md-sys-color-[\w-]+):\s*([^;]+);/gi,
  )) {
    const raw = match[2].trim();
    const ref = raw.match(/^var\((--md-ref-palette-[\w-]+)\)$/);
    const hex = ref ? refs[ref[1]] : raw;
    if (hex && /^#[0-9a-f]{6}$/i.test(hex)) {
      values[match[1]] = hex.toLowerCase();
    }
  }
  return values;
}

function props(source, selector) {
  return propsOf(block(source, selector));
}

function luminance(hex) {
  const channels = [1, 3, 5].map((index) => {
    const value = parseInt(hex.slice(index, index + 2), 16) / 255;
    return value <= 0.03928
      ? value / 12.92
      : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(a, b) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

const light = props(colors, ':root, [data-theme="violeta"], [data-mode="light"]');
const dark = props(colors, '[data-theme="violeta"][data-mode="dark"]');
const systemDark = mediaBlock(colors, "@media (prefers-color-scheme: dark)");

test("la paleta por defecto tiene nombre y un contrato completo", () => {
  assert.match(colors, /:root, \[data-theme="violeta"\], \[data-mode="light"\]/);
  assert.match(colors, /\[data-theme="violeta"\]\[data-mode="dark"\], \[data-mode="dark"\]/);
  assert.equal(Object.keys(light).length, 57);
  assert.deepEqual(Object.keys(light).sort(), Object.keys(dark).sort());
  for (const [key, value] of Object.entries(dark)) {
    assert.equal(systemDark[key], value, `media desincronizada: ${key}`);
  }
  assert.match(
    colors,
    /--md-sys-color-source:\s*var\(--md-ref-palette-source, #b48cf2\)/,
  );
});

test("los 12 roles fixed existen y no cambian entre temas", () => {
  const fixed = [
    "primary-fixed",
    "primary-fixed-dim",
    "on-primary-fixed",
    "on-primary-fixed-variant",
    "secondary-fixed",
    "secondary-fixed-dim",
    "on-secondary-fixed",
    "on-secondary-fixed-variant",
    "tertiary-fixed",
    "tertiary-fixed-dim",
    "on-tertiary-fixed",
    "on-tertiary-fixed-variant",
  ];
  for (const role of fixed) {
    const key = `--md-sys-color-${role}`;
    assert.match(light[key], /^#[0-9a-f]{6}$/, `falta ${key}`);
    assert.match(dark[key], /^#[0-9a-f]{6}$/, `falta ${key} en oscuro`);
    assert.equal(light[key], dark[key], `${key} no es fixed`);
  }
});

test("los contenedores retonan con los tonos M3 y no son fixed", () => {
  const expected = {
    light: {
      "primary-container": "#d2b3ff",
      "secondary-container": "#def9cd",
      "tertiary-container": "#c3f897",
    },
    dark: {
      "primary-container": "#563587",
      "secondary-container": "#3d4b36",
      "tertiary-container": "#275100",
    },
  };
  for (const group of ["primary", "secondary", "tertiary"]) {
    const key = `--md-sys-color-${group}-container`;
    const role = `${group}-container`;
    assert.equal(light[key], expected.light[role], `claro ${key}`);
    assert.equal(dark[key], expected.dark[role], `oscuro ${key}`);
    assert.notEqual(dark[key], dark[`--md-sys-color-${group}-fixed`]);
    assert.notEqual(light[key], light[`--md-sys-color-${group}-fixed`]);
  }
});

test("todos los pares on-* superan 4.5:1 en ambos temas", () => {
  const pairs = [
    ["on-primary", "primary"],
    ["on-primary-container", "primary-container"],
    ["on-secondary", "secondary"],
    ["on-secondary-container", "secondary-container"],
    ["on-tertiary", "tertiary"],
    ["on-tertiary-container", "tertiary-container"],
    ["on-error", "error"],
    ["on-error-container", "error-container"],
    ["on-primary-fixed", "primary-fixed"],
    ["on-primary-fixed-variant", "primary-fixed"],
    ["on-secondary-fixed", "secondary-fixed"],
    ["on-secondary-fixed-variant", "secondary-fixed"],
    ["on-tertiary-fixed", "tertiary-fixed"],
    ["on-tertiary-fixed-variant", "tertiary-fixed"],
    ["on-surface", "surface"],
    ["on-surface-variant", "surface"],
    ["on-surface", "surface-container"],
    ["on-surface", "surface-container-highest"],
    ["on-surface", "surface-variant"],
  ];
  for (const theme of [light, dark]) {
    for (const [foreground, background] of pairs) {
      const ratio = contrast(theme[`--md-sys-color-${foreground}`], theme[`--md-sys-color-${background}`]);
      assert.ok(ratio >= 4.5, `${foreground}/${background}: ${ratio.toFixed(2)}`);
    }
  }
});

test("hay esquema por defecto, preferencia del sistema y override por body", () => {
  assert.match(colors, /@media \(prefers-color-scheme: dark\)/);
  assert.match(colors, /:root:not\(\[data-mode\]\):not\(:has\(body\[data-mode\]\)\)/);
  assert.match(icons, /:root:not\(\[data-mode\]\):not\(:has\(body\[data-mode\]\)\)/);
});

test("la escala de duración publica los 16 valores exactos y sus alias", () => {
  const durations = {
    short1: "50ms",
    short2: "100ms",
    short3: "150ms",
    short4: "200ms",
    medium1: "250ms",
    medium2: "300ms",
    medium3: "350ms",
    medium4: "400ms",
    long1: "450ms",
    long2: "500ms",
    long3: "550ms",
    long4: "600ms",
    "extra-long1": "700ms",
    "extra-long2": "800ms",
    "extra-long3": "900ms",
    "extra-long4": "1000ms",
  };
  for (const [name, value] of Object.entries(durations)) {
    assert.match(tokens, new RegExp(`--md-sys-motion-duration-${name}: ${value};`));
  }
  assert.match(tokens, /--md-sys-motion-duration-short: var\(--md-sys-motion-duration-short3\)/);
  assert.match(tokens, /--md-sys-motion-duration-medium: var\(--md-sys-motion-duration-medium2\)/);
  assert.match(tokens, /--md-sys-motion-duration-long: var\(--md-sys-motion-duration-long2\)/);
  assert.match(tokens, /--md-sys-motion-duration-slow: 650ms/);
  assert.match(tokens, /\[data-motion-scheme="standard"\]/);
});

test("el espaciado no escala con el texto y usa los 8 pasos exactos", () => {
  const spacing = { 1: "4px", 2: "8px", 3: "12px", 4: "16px", 5: "24px", 6: "32px", 7: "48px", 8: "64px" };
  for (const [step, value] of Object.entries(spacing)) {
    assert.match(tokens, new RegExp(`--space-${step}: ${value};`));
  }
  assert.doesNotMatch(tokens, /--space-\d: [\d.]+rem/);
});

test("la tipografía cubre familia, alturas por idioma y emphasized", () => {
  assert.match(tokens, /"Roboto Flex", "Roboto", "Noto Sans", sans-serif/);
  assert.doesNotMatch(tokens, /system-ui/);
  for (const role of ["display-large", "title-medium", "body-small", "label-small"]) {
    assert.match(tokens, new RegExp(`--md-sys-typescale-${role}-font:`));
    for (const property of ["font", "size", "line"]) {
      assert.match(
        tokens,
        new RegExp(`--md-sys-typescale-emphasized-${role}-${property}:`),
      );
    }
  }
  assert.match(base, /\* \{\n  --m3-type-line-scale: 1\.07;/);
  assert.match(base, /:lang\(my\), :lang\(te\) \{ --m3-type-line-scale: 1\.3; \}/);
  assert.match(base, /:lang\(ur\) \{ --m3-type-line-scale: 2; \}/);
  assert.match(base, /:lang\(fo\)|:lang\(qu\)/);
});

test("los iconos cubren tamaños, grade, peso y variantes", () => {
  assert.match(icons, /\.m3-icon--40 \{ font-size: 40px; \}/);
  assert.match(icons, /\.m3-icon--48 \{ font-size: 48px; \}/);
  assert.match(icons, /"GRAD" var\(--m3-icon-grade, 0\)/);
  assert.match(icons, /"wght" var\(--m3-icon-weight\)/);
  assert.match(icons, /\[data-mode="dark"\] \{\n  --m3-icon-grade: -25;/);
  assert.match(icons, /m3-icon--rounded/);
  assert.match(icons, /m3-icon--sharp/);
  assert.match(icons, /vertical-align: -0\.115em/);
});

test("los contenedores redondos consumen corner-full sin perder el morph", () => {
  const files = [
    "app-bar",
    "button",
    "button-group",
    "date-picker",
    "dialog",
    "icon-button",
    "segmented-button",
    "side-sheet",
    "split-button",
  ];
  const dir = new URL("../src/components/", import.meta.url);
  for (const name of files) {
    const css = readFileSync(new URL(`${name}.css`, dir), "utf8").replace(
      /\/\*[\s\S]*?\*\//g,
      "",
    );
    for (const match of css.matchAll(
      /(?:--[\w-]*radius[\w-]*|border-radius)\s*:\s*([^;]+);/g,
    )) {
      if (match[1].includes("calc(")) {
        assert.match(
          match[1],
          /min\(\s*var\(--md-sys-shape-corner-full\)/,
          `${name}.css: radio con calc() sin corner-full`,
        );
      }
    }
  }
});

test("el ítem deshabilitado del FAB menu conserva el nivel 0", () => {
  const css = readFileSync(
    new URL("../src/components/fab-menu.css", import.meta.url),
    "utf8",
  );
  const disabled = block(css, ".m3-fab-menu__item:disabled");
  assert.match(
    block(css, ".m3-fab-menu__item"),
    /--m3-fab-menu-item-elevation: var\(--md-sys-elevation-level-0\)/,
  );
  assert.doesNotMatch(disabled, /elevation-level-[1-5]/);
});

test("ningún componente vuelve a fijar el grade ni la duración en crudo", () => {
  const dir = new URL("../src/components/", import.meta.url);
  const allowedMs = new Set(["0ms", "1ms", "30ms", "1500ms"]);
  for (const file of readdirSync(dir).filter((name) => name.endsWith(".css"))) {
    const css = readFileSync(new URL(file, dir), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    assert.doesNotMatch(css, /"GRAD"\s+-?\d/, `${file}: GRAD literal`);
    for (const match of css.matchAll(/\b\d+ms\b/g)) {
      assert.ok(
        allowedMs.has(match[0]),
        `${file}: duración literal ${match[0]}`,
      );
    }
  }
});

test("las capas de snackbar y tooltip quedan por encima de las hojas", () => {
  const layer = (name) => {
    const match = tokens.match(new RegExp(`--${name}:\\s*(\\d+)`));
    assert.ok(match, `falta --${name}`);
    return Number(match[1]);
  };
  assert.ok(layer("z-snackbar") > layer("z-overlay"));
  assert.ok(layer("z-tooltip") > layer("z-snackbar"));
  assert.match(snackbar, /z-index:\s*var\(--z-snackbar\)/);
  assert.match(tooltip, /z-index:\s*var\(--z-tooltip\)/);
});
