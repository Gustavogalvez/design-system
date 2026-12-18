import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");

const button = stripComments(read("src/components/button.css"));
const iconButton = stripComments(read("src/components/icon-button.css"));
const splitButton = stripComments(read("src/components/split-button.css"));
const buttonGroup = stripComments(read("src/components/button-group.css"));
const buttonGroupRaw = read("src/components/button-group.css");
const buttonPreview = read("preview/button.html");
const iconButtonPreview = read("preview/icon-button.html");

test("Button: outlined XL usa borde de 3 px y el deshabilitado conserva el contorno", () => {
  assert.match(
    button,
    /\.m3-button--xl\s*\{[^}]*--m3-button-border-width:\s*3px/s,
  );
  assert.match(
    button,
    /\.m3-button--lg\s*\{[^}]*--m3-button-border-width:\s*2px/s,
  );
  // XS/S/M heredan el 1 px base; solo L y XL lo suben.
  assert.doesNotMatch(
    button,
    /\.m3-button--(?:xs|sm|md)\s*\{[^}]*--m3-button-border-width/s,
  );
  assert.match(
    button,
    /\.m3-button--text\s*\{[^}]*--m3-button-border-width:\s*0px/s,
  );
  // La base consume el ancho de borde de la talla para que todas las
  // variantes midan lo mismo que outlined y el padding vertical cuadre.
  assert.match(
    button,
    /--m3-button-border-width:\s*1px;\s*border:\s*var\(--m3-button-border-width\)\s+solid\s+transparent;/s,
  );
  assert.match(
    button,
    /\.m3-button--outlined:disabled\s*\{[^}]*border-color:\s*var\(--md-sys-color-outline\)/s,
  );
  // La regla deshabilitada tiene la misma especificidad (0,2,0) que la de
  // selección outlined; debe quedar después para recuperar el borde.
  assert.ok(
    button.indexOf(".m3-button--outlined:disabled") >
      button.indexOf('.m3-button--outlined[aria-pressed="true"]'),
    "el borde outlined deshabilitado debe ganar por orden a la selección",
  );
  // Con forced-colors el borde se fuerza a 1 px; las cuentas de padding y
  // target deben usar el mismo ancho que el borde dibujado.
  assert.match(
    button,
    /@media \(forced-colors: active\)\s*\{[\s\S]*?\.m3-button:not\(\.m3-button--text\)\s*\{[^}]*--m3-button-border-width:\s*1px/s,
  );
  assert.match(buttonPreview, /m3-button--outlined m3-button--xl/);
  assert.match(
    buttonPreview,
    /aria-pressed="true"[\s\S]{0,120}disabled/,
  );
});

test("Button: el foco (10 %) no queda pisado por el hover (8 %)", () => {
  assert.match(
    button,
    /@media \(hover: hover\)\s*\{[\s\S]*?\.m3-button:where\(:hover\):not\(:disabled\)::before\s*\{[^}]*opacity:\s*var\(--state-hover\)/s,
  );
  assert.match(
    button,
    /\.m3-button:focus-visible:not\(:disabled\)::before\s*\{[^}]*opacity:\s*var\(--state-focus\)/s,
  );
  assert.match(
    button,
    /\.m3-button:disabled::before\s*\{[^}]*opacity:\s*0/s,
  );
});

test("Button: el icono de alternancia pasa de contorno a relleno sin clase extra", () => {
  assert.match(
    button,
    /\.m3-button\[aria-pressed\]\s+\.m3-icon\s*\{[^}]*font-variation-settings:[^;]*"FILL"\s+0/s,
  );
  assert.match(
    button,
    /\.m3-button\[aria-pressed="true"\]\s+\.m3-icon\s*\{[^}]*font-variation-settings:[^;]*"FILL"\s+1/s,
  );
  assert.match(
    button,
    /\.m3-button\s+\.m3-icon\s*\{[^}]*transition:\s*font-variation-settings\s+var\(--md-sys-motion-effects-fast\)/s,
  );
  assert.match(
    button,
    /@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?\.m3-button\s+\.m3-icon/s,
  );
  assert.match(
    buttonPreview,
    /data-probe-icon-toggle="false"[\s\S]*?<span class="m3-icon"[^>]*>favorite<\/span>/,
  );
  assert.match(
    buttonPreview,
    /data-probe-icon-toggle="true"[\s\S]*?<span class="m3-icon"[^>]*>favorite<\/span>/,
  );
});

test("Button: hooks de rol de color, estado y movimiento de forma", () => {
  for (const [variant, container, content] of [
    ["filled", "primary", "on-primary"],
    ["tonal", "secondary-container", "on-secondary-container"],
    ["elevated", "surface-container-low", "primary"],
    ["outlined", "transparent", "on-surface-variant"],
    ["text", "transparent", "primary"],
  ]) {
    const block = button.match(
      new RegExp(`\\.m3-button--${variant}\\s*\\{([^}]*)\\}`, "s"),
    )?.[1];
    assert.ok(block, `falta el bloque de --${variant}`);
    const containerValue = container === "transparent" ? "transparent" : `var(--md-sys-color-${container})`;
    assert.match(
      block,
      new RegExp(`--m3-button-container-color:\\s*${containerValue.replace(/[()]/g, "\\$&")}`),
      `${variant}: contenedor`,
    );
    assert.match(
      block,
      new RegExp(`--m3-button-content-color:\\s*var\\(--md-sys-color-${content}\\)`),
      `${variant}: contenido`,
    );
    assert.match(block, /background:\s*var\(--m3-button-container-color\)/);
    assert.match(block, /color:\s*var\(--m3-button-content-color\)/);
  }
  assert.match(
    button,
    /\.m3-button--filled\[aria-pressed="false"\]\s*\{[^}]*--m3-button-container-color:\s*var\(--md-sys-color-surface-container\)[^}]*--m3-button-content-color:\s*var\(--md-sys-color-on-surface-variant\)/s,
  );
  assert.match(
    button,
    /\.m3-button--outlined\[aria-pressed="true"\]\s*\{[^}]*--m3-button-container-color:\s*var\(--md-sys-color-inverse-surface\)[^}]*border-color:\s*transparent/s,
  );
  assert.match(button, /--m3-button-state-color:\s*currentColor/);
  assert.match(button, /::before\s*\{[^}]*background:\s*var\(--m3-button-state-color\)/s);
  assert.match(
    button,
    /--m3-button-shape-motion:\s*var\(--md-sys-motion-standard-spatial-fast\)/,
  );
  assert.match(
    button,
    /transition:[\s\S]*?border-radius\s+var\(--m3-button-shape-motion\)/,
  );
  assert.match(button, /\.m3-button\s*\{[^}]*max-inline-size:\s*100%/s);
  assert.match(
    buttonPreview,
    /--m3-button-container-color:\s*var\(--md-sys-color-tertiary\)/,
  );
  assert.match(buttonPreview, /Texto largo y 200 %/);
});

test("Icon button: outlined XL usa borde de 3 px", () => {
  assert.match(
    iconButton,
    /\.m3-icon-button--xl\s*\{[^}]*--m3-icon-button-outline-width:\s*3px/s,
  );
  assert.match(
    iconButton,
    /\.m3-icon-button--lg\s*\{[^}]*--m3-icon-button-outline-width:\s*2px/s,
  );
  assert.match(iconButton, /--m3-icon-button-outline-width:\s*1px/);
  assert.match(
    iconButton,
    /\.m3-icon-button--xs\s*\{[^}]*--md-comp-icon-button-size:\s*32px/s,
  );
  assert.match(
    iconButtonPreview,
    /m3-icon-button--outlined[^"]*m3-icon-button--xl|m3-icon-button--xl[^"]*m3-icon-button--outlined/,
  );
});

test("Icon button: modificador --no-fill usa 400 por defecto y 600 solo al seleccionar", () => {
  const noFillDefault = iconButton.match(
    /\.m3-icon-button--no-fill\s+\.m3-icon\s*\{([^}]*)\}/s,
  )?.[1];
  assert.ok(noFillDefault, "falta el bloque base de --no-fill");
  assert.match(noFillDefault, /"FILL"\s+0/);
  assert.match(
    noFillDefault,
    /"wght"\s+(?:var\(--m3-icon-weight,\s*400\)|400)/,
  );
  assert.doesNotMatch(noFillDefault, /"wght"\s+600/);
  assert.match(
    iconButton,
    /\.m3-icon-button--no-fill\[aria-pressed="false"\]\s+\.m3-icon\s*\{[^}]*"FILL"\s+0[^}]*"wght"\s+(?:var\(--m3-icon-weight,\s*400\)|400)/s,
  );
  assert.match(
    iconButton,
    /\.m3-icon-button--no-fill\[aria-pressed="true"\]\s+\.m3-icon\s*\{[^}]*"FILL"\s+0[^}]*"wght"\s+600/s,
  );
  // Cascada: el bloque base de --no-fill (0,2,0) debe ir después del icono
  // base (0,2,0) para pisar su FILL 1, y el seleccionado (0,3,0) después del
  // toggle genérico (0,3,0) para pisar su FILL 1 con FILL 0 + wght 600.
  const baseIcon = iconButton.indexOf(".m3-icon-button .m3-icon");
  const noFillIcon = iconButton.indexOf(".m3-icon-button--no-fill .m3-icon");
  const genericPressed = iconButton.indexOf(
    '.m3-icon-button[aria-pressed="true"] .m3-icon',
  );
  const noFillPressed = iconButton.indexOf(
    '.m3-icon-button--no-fill[aria-pressed="true"] .m3-icon',
  );
  assert.ok(baseIcon >= 0 && noFillIcon > baseIcon, "--no-fill base debe ir después del icono base");
  assert.ok(
    genericPressed >= 0 && noFillPressed > genericPressed,
    "--no-fill seleccionado debe ir después del toggle genérico",
  );
  assert.match(iconButtonPreview, /m3-icon-button--no-fill/);
  assert.match(iconButtonPreview, /data-probe-nofill/);
});

test("Icon button: hooks de rol de color y spring de forma 0,9/1400", () => {
  assert.match(
    iconButton,
    /--m3-icon-button-container-color:\s*transparent/,
  );
  assert.match(
    iconButton,
    /--m3-icon-button-content-color:\s*var\(--md-sys-color-on-surface-variant\)/,
  );
  assert.match(iconButton, /background:\s*var\(--m3-icon-button-container-color\)/);
  assert.match(iconButton, /color:\s*var\(--m3-icon-button-content-color\)/);
  for (const [variant, container, content] of [
    ["filled", "primary", "on-primary"],
    ["tonal", "secondary-container", "on-secondary-container"],
  ]) {
    const block = iconButton.match(
      new RegExp(`\\.m3-icon-button--${variant}\\s*\\{([^}]*)\\}`, "s"),
    )?.[1];
    assert.ok(block, `falta el bloque de --${variant}`);
    assert.match(
      block,
      new RegExp(`--m3-icon-button-container-color:\\s*var\\(--md-sys-color-${container}\\)`),
    );
    assert.match(
      block,
      new RegExp(`--m3-icon-button-content-color:\\s*var\\(--md-sys-color-${content}\\)`),
    );
  }
  assert.match(
    iconButton,
    /\.m3-icon-button\[aria-pressed="true"\]\s*\{[^}]*--m3-icon-button-content-color:\s*var\(--md-sys-color-primary\)/s,
  );
  assert.match(
    iconButton,
    /--m3-icon-button-shape-motion:\s*var\(--md-sys-motion-standard-spatial-fast\)/,
  );
  assert.match(
    iconButton,
    /transition:[\s\S]*?border-radius\s+var\(--m3-icon-button-shape-motion\)/,
  );
  assert.match(
    iconButtonPreview,
    /--m3-icon-button-container-color:\s*var\(--md-sys-color-tertiary\)/,
  );
});

test("las previews declaran las decisiones propias que siguen siendo extensiones", () => {
  assert.match(buttonPreview, /toggle\s+de\s+texto/i);
  assert.match(
    buttonPreview,
    /toggle\s+de\s+texto[\s\S]{0,180}extensión|extensión[\s\S]{0,180}toggle\s+de\s+texto/i,
  );
  assert.match(iconButtonPreview, /semibold/i);
});

test("Split button y button-group alinean el spring de forma y el target horizontal", () => {
  // La flecha del split usa el mismo spring 0,9/1400 que la parte principal
  // (que hereda --m3-button-shape-motion de .m3-button).
  const toggle = splitButton.match(
    /\.m3-split-button \.m3-split-button__toggle\s*\{([^}]*)\}/s,
  )?.[1];
  assert.ok(toggle, "falta el bloque de la flecha del split");
  assert.match(
    toggle,
    /border-radius\s+var\(--md-sys-motion-standard-spatial-fast\)/,
  );
  assert.doesNotMatch(toggle, /border-radius\s+var\(--md-sys-motion-spatial-fast\)/);
  // El target horizontal del connected debe descontar el borde de la talla:
  // extiende 1 px por lado de la caja de borde (centro del hueco de 2 px).
  const after = buttonGroup.match(
    /\.m3-button-group--connected > \.m3-button::after\s*\{([^}]*)\}/s,
  )?.[1];
  assert.ok(after, "falta el ::after del connected");
  assert.match(
    after,
    /inset-inline:\s*calc\(-1px - var\(--m3-button-border-width, 0px\)\)/,
  );
  assert.match(
    after,
    /inset-block:\s*calc\(-4px - var\(--m3-button-border-width, 0px\)\)/,
  );
  assert.match(
    buttonGroupRaw,
    /La curva es la del botón \(--m3-button-shape-motion/,
  );
});
