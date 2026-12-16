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

test("Tabs suma una segunda señal de forma al pulsar", () => {
  const css = component("tabs");
  assert.match(
    css,
    /\.m3-tabs__tab:active:not\(:disabled\):not\(\[aria-disabled="true"\]\)::before\s*\{[^}]*border-radius:\s*var\(--md-sys-shape-corner-small\)/s,
  );
});

test("El slider usa la capa de arrastre del 16 %", () => {
  const css = component("slider");
  assert.match(
    css,
    /\.m3-slider__input:not\(:disabled\):active\s*~\s*\.m3-slider__state\s*\{[^}]*opacity:\s*var\(--state-dragged\)/s,
  );
});

test("List y Chip exponen el estado dragging con la capa de arrastre", () => {
  const list = component("list");
  assert.match(
    list,
    /\.m3-list__item--dragging[\s\S]*?\.m3-list__row:not\(\[aria-disabled="true"\]\):not\(:disabled\)::before[\s\S]*?opacity:\s*var\(--state-dragged\)/,
  );
  assert.match(
    list,
    /\.m3-list__row\.m3-list__row--dragging:not\(\[aria-disabled="true"\]\):not\(:disabled\)::before/,
  );
  const chip = component("chip");
  assert.match(
    chip,
    /\.m3-chip\.m3-chip--dragging:not\(:disabled\)::before/,
  );
  assert.match(
    chip,
    /\.m3-chip\.m3-chip--dragging:hover:not\(:disabled\)::before/,
  );
  assert.match(
    chip,
    /\.m3-chip\.m3-chip--dragging:active:not\(:disabled\)::before[\s\S]*?opacity:\s*var\(--state-dragged\)/,
  );
});

test("Card añade selección, translucidez y destinos de drop", () => {
  const css = component("card");
  assert.match(
    css,
    /\.m3-card\[aria-selected="true"\],\s*\.m3-card--selected\s*\{[^}]*background(?:-color)?:\s*var\(--md-sys-color-secondary-container\)/s,
  );
  assert.match(
    css,
    /\.m3-card--selected :is\(\.m3-card__title,\s*\.m3-card__subtitle,\s*\.m3-card__body\)\s*\{[^}]*color:\s*var\(--md-sys-color-on-secondary-container\)/s,
  );
  assert.match(
    css,
    /\.m3-card--dragging\s*\{[^}]*opacity:\s*var\(--m3-card-dragged-opacity\)/s,
  );
  assert.match(css, /--m3-card-dragged-opacity:\s*0\.85;/);
  assert.match(css, /\.m3-card--drop-target\s*\{[^}]*outline:/s);
  assert.match(css, /\.m3-card--drop-invalid\s*\{[^}]*cursor:\s*not-allowed/s);
});

test("Icon direccional se espeja en RTL", () => {
  const icons = readFileSync(new URL("../src/icons.css", import.meta.url), "utf8");
  assert.match(
    icons,
    /\[dir="rtl"\]\s+\.m3-icon--directional\s*\{[^}]*transform:\s*scaleX\(-1\)/s,
  );
});

test("App bar suma safe-area superior y respeta RTL", () => {
  const appBar = component("app-bar");
  assert.match(
    appBar,
    /--m3-app-bar-safe-top:\s*env\(safe-area-inset-top,\s*0px\)/,
  );
  assert.match(
    appBar,
    /padding-block-start:\s*max\(var\(--m3-app-bar-padding-block\),\s*var\(--m3-app-bar-safe-top\)\)/,
  );
  assert.match(
    appBar,
    /--m3-app-bar-safe-inline-start:\s*env\(safe-area-inset-left,\s*0px\)/,
  );
  assert.match(
    appBar,
    /--m3-app-bar-safe-inline-end:\s*env\(safe-area-inset-right,\s*0px\)/,
  );
  assert.match(
    appBar,
    /\[dir="rtl"\]\s+\.m3-app-bar\s*\{[^}]*--m3-app-bar-safe-inline-start:\s*env\(safe-area-inset-right/s,
  );
  assert.match(
    appBar,
    /padding-inline:\s*max\(var\(--m3-app-bar-leading-space\),\s*var\(--m3-app-bar-safe-inline-start\)\)/,
  );
  assert.match(
    appBar,
    /--m3-app-bar-collapsed-height\) \+ var\(--m3-app-bar-safe-top\)/,
  );
  assert.match(
    appBar,
    /inset-block-start:\s*var\(--m3-app-bar-safe-top\)/,
  );
});

test("skip-link usa propiedades lógicas", () => {
  const base = readFileSync(new URL("../src/base.css", import.meta.url), "utf8");
  const block = base.match(/\.skip-link\s*\{([^}]*)\}/s)?.[1] ?? "";
  assert.match(block, /inset-block-start:\s*var\(--space-2\)/);
  assert.match(block, /inset-inline-start:\s*var\(--space-2\)/);
  assert.doesNotMatch(block, /\b(?:top|left):/);
});

test("Bottom sheet despegada: 16 px, radio completo y tope 640", () => {
  const css = component("bottom-sheet");
  assert.match(css, /--m3-bottom-sheet-detached-inset:\s*var\(--space-4\);/);
  assert.match(
    css,
    /\.m3-bottom-sheet--detached\s*\{[^}]*border-radius:\s*var\(--md-sys-shape-corner-extra-large\)/s,
  );
  assert.match(
    css,
    /\.m3-bottom-sheet--detached\s*\{[^}]*margin-block-end:\s*var\(--m3-bottom-sheet-detached-inset\)/s,
  );
  assert.match(
    css,
    /\.m3-bottom-sheet--modal\.m3-bottom-sheet--detached\s*\{[^}]*translate:\s*0 calc\(100% \+ var\(--m3-bottom-sheet-detached-inset\)\)/s,
  );
  assert.match(
    css,
    /\.m3-bottom-sheet-container--open \.m3-bottom-sheet--modal\.m3-bottom-sheet--detached\s*\{[^}]*translate:\s*0 calc\(100% \+ var\(--m3-bottom-sheet-detached-inset\)\)/s,
  );
});

const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");

test("Tabs excluye deshabilitados del hover y Carousel oculta controles por defecto", () => {
  const tabs = component("tabs");
  assert.match(
    tabs,
    /\.m3-tabs__tab:hover:not\(:disabled\):not\(\[aria-disabled="true"\]\)::before/,
  );
  const carousel = component("carousel");
  assert.match(
    carousel,
    /@media \(hover: hover\) and \(pointer: fine\)\s*\{[\s\S]*?\.m3-carousel__controls\s*\{[^}]*opacity:\s*0/s,
  );
  assert.match(
    carousel,
    /\.m3-carousel:hover \.m3-carousel__controls[\s\S]*?opacity:\s*1/,
  );
  assert.match(carousel, /:has\(\+ \.m3-carousel:hover\) \.m3-carousel__controls/);
  assert.match(
    carousel,
    /:has\(\+ \.m3-carousel--controls-pinned\) \.m3-carousel__controls/,
  );
  assert.match(carousel, /\.m3-carousel--controls-pinned \.m3-carousel__controls/);
  const reduced = carousel.slice(
    carousel.indexOf("@media (prefers-reduced-motion: reduce)"),
  );
  assert.match(reduced, /\.m3-carousel__controls,/);
});

test("los mensajes de snackbar de una línea no terminan en punto", () => {
  const html = readFileSync(
    new URL("../preview/snackbar.html", import.meta.url),
    "utf8",
  );
  for (const message of [
    "Cambios guardados",
    "Mensaje movido a la papelera",
    "Tu sesión caduca en 2 minutos",
    "Guardado",
    "Informe descargado",
    "Mensaje marcado como leído",
    "Sincronización pausada",
    "تم حفظ التغييرات في مكتبتك",
  ]) {
    assert.ok(
      html.includes(`>${message}<`),
      `falta el mensaje sin punto final: ${message}`,
    );
    assert.ok(
      !html.includes(`>${message}.<`),
      `mensaje con punto final: ${message}.`,
    );
  }
  assert.ok(
    html.includes(
      '&lt;span class="m3-snackbar__message"&gt;Archivo movido a la papelera&lt;/span&gt;',
    ),
    "el contrato de snackbar no añade punto final",
  );
  for (const message of [
    "Archivo movido a la papelera",
    "Movimiento deshecho",
    "Primera acción completada",
    "Segunda acción completada",
  ]) {
    assert.ok(
      html.includes(`message: "${message}"`),
      `falta el mensaje JS sin punto final: ${message}`,
    );
    assert.ok(
      !html.includes(`message: "${message}."`),
      `mensaje JS con punto final: ${message}.`,
    );
  }
  assert.doesNotMatch(html, /message:\s*"[^"]*\."/);
});

const preview = (name) =>
  readFileSync(new URL(`../preview/${name}`, import.meta.url), "utf8");
const galleryHtml = readFileSync(
  new URL("../gallery.html", import.meta.url),
  "utf8",
);
const galleryCss = readFileSync(
  new URL("../preview/gallery.css", import.meta.url),
  "utf8",
);
const gallerySource = `${galleryHtml}\n${galleryCss}`;

test("la galería consume los tokens de layout y no duplica sus medidas", () => {
  assert.match(gallerySource, /gap:\s*var\(--md-sys-layout-gap\)/);
  assert.match(gallerySource, /padding:\s*var\(--md-sys-layout-margin\)/);
  assert.match(
    gallerySource,
    /var\(--md-sys-layout-pane-fixed\)\s+minmax\(0,\s*1fr\)/,
  );
  assert.match(gallerySource, /@media \(width >= 840px\)/);
  assert.match(gallerySource, /@media \(width < 840px\)/);
  assert.doesNotMatch(gallerySource, /--pane:\s*360px/);
  assert.doesNotMatch(gallerySource, /--gap:\s*24px/);
  assert.doesNotMatch(gallerySource, /--pad:\s*24px/);
});

test("la galería permite desactivar el atajo / de una sola tecla", () => {
  assert.match(galleryHtml, /data-gallery-shortcut-toggle/);
  assert.match(galleryHtml, /aria-pressed="true"/);
  assert.match(galleryHtml, /aria-label="Atajo de teclado \/"/);
  assert.match(galleryHtml, /aria-keyshortcuts="\/"/);
  assert.match(galleryHtml, /gallery-shortcut/);
  assert.match(galleryHtml, /shortcutToggle\?\.addEventListener/);
  assert.match(galleryHtml, /target\?\.isContentEditable/);
  assert.match(galleryHtml, /\[role='dialog'\]/);
});

test("las previews no repiten el rol en las etiquetas de navegación", () => {
  const files = [
    "navigation-bar.html",
    "navigation-rail.html",
    "badge.html",
    "typography.html",
    "motion.html",
    "schemes.html",
  ];
  for (const name of files) {
    const html = preview(name);
    for (const match of html.matchAll(/<nav\b[^>]*\baria-label="([^"]+)"/g)) {
      assert.doesNotMatch(
        match[1],
        /navegaci[oó]n/i,
        `${name}: la etiqueta repite el rol (${match[1]})`,
      );
    }
  }
});

test("las previews enseñan imagen informativa y estados de Card", () => {
  const carousel = preview("carousel.html");
  assert.match(
    carousel,
    /<img\s+alt="Ilustración de un escenario de teatro iluminado con un foco cálido central"/,
  );
  assert.match(carousel, /alt=""[\s\S]*?Decorativa/);
  const card = preview("card.html");
  for (const className of [
    "m3-card--selected",
    "m3-card--drop-target",
    "m3-card--drop-invalid",
  ]) {
    assert.ok(card.includes(className), `Card no muestra ${className}`);
  }
});

test("la preview de layouts canónicos usa las primitivas y el resizer", () => {
  const html = preview("canonical.html");
  for (const token of [
    "m3-scaffold",
    "m3-scaffold__bar",
    "m3-scaffold__pane",
    "m3-grid",
    "m3-title-ruler",
    "m3-panes",
    "m3-pane--fixed",
    "m3-pane--flexible",
    "m3-pane-spacer",
    "m3-pane-resizer",
    "data-m3-pane-resizer",
    "behaviors/pane-resize.js",
    "data-canonical-back",
  ]) {
    assert.ok(html.includes(token), `falta ${token} en canonical.html`);
  }
  assert.match(html, /aria-label="Enlaces de la página"/);
  assert.match(html, /@media \(width < 840px\)[\s\S]*?\.demo-panes--supporting/);
});

test("la portada enlaza los layouts canónicos y cuenta los behaviors reales", () => {
  const landing = readFileSync(
    new URL("../preview.html", import.meta.url),
    "utf8",
  );
  assert.match(landing, /href="\.\/preview\/canonical\.html"/);
  assert.match(landing, /<strong>23<\/strong><span>behaviors<\/span>/);
});

test("README documenta campo, tooltip 200 %, elevación XR y movimiento por distancia", () => {
  assert.match(readme, /320[–-]480/);
  assert.match(readme, /Etiquetas al 200 %/);
  assert.match(readme, /--level-5/);
  assert.match(
    readme,
    /<span class="m3-tooltip-anchor">[\s\S]*?m3-tooltip--top[\s\S]*?<\/span>\s*<\/span>/,
  );
  assert.match(
    readme,
    /spatial-fast[\s\S]{0,200}spatial-default[\s\S]{0,200}spatial-slow/,
  );
});


