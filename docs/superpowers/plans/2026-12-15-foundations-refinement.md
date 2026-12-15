# Refinamiento de Foundations M3 — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task (o subagent-driven-development si está disponible). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cerrar las brechas P2 (y los P3 acoplados) de la auditoría de Foundations M3 en `~/PROJECT/design-system` usando el traspaso exhaustivo como especificación, sin romper el contrato público ni los presupuestos de tamaño.

**Architecture:** Cuatro PR encadenados: (1) tokens de layout/breakpoints y primitivas CSS de scaffold/panes/grid; (2) fidelidad de componentes (targets, estados, RTL, bottom sheet, date picker); (3) jerarquía de tokens ref→sys→comp y pulido P3/documentación; (4) verificación completa y release 0.20.0. Todo es CSS nativo y HTML; no se añaden dependencias ni behavior nuevo (el presupuesto JS solo tiene 2,5 KiB libres), así que el resize de panes se documenta como contrato de consumidor sobre `.m3-drag-handle`.

**Tech Stack:** CSS con custom properties, HTML nativo, ESM behaviors existentes, `node:test` para unitarios, Playwright (Chromium/Firefox/WebKit) para comportamiento y axe.

**Spec:** `../design-system-docs/foundations/_GUIA-TRASPASO.md` · `../design-system-docs/foundations/AUDITORIA.md` · `_resumen-F1.md`…`_resumen-F5.md` · páginas de `../design-system-docs/foundations/` citadas en cada tarea.

## Global Constraints

- Repo de trabajo: `~/PROJECT/design-system` (rama por fase). **No tocar** `design-system-docs/`, `design-system-src/` ni `ds-reports/`; los documentos de auditoría son solo lectura.
- Usar Node local: `export PATH=$HOME/.local/node/bin:$PATH` (Node 22.22+ para Playwright/validate).
- Presupuestos (`npm run size`): CSS ≤ 200 KiB gzip (base 185,6), JS ≤ 78 KiB gzip (base 75,5), tarball ≤ 400 KiB, desempaquetado ≤ 1,5 MiB. No añadir dependencias runtime ni de desarrollo.
- CSS nativo sin build. `@media` no admite `var()`: los tokens de breakpoint publican el contrato (600/840/1200/1600 px) y las media queries usan los literales alineados; los tests unitarios lo comprueban.
- Valores exactos del traspaso: breakpoints compact <600, medium 600–839, expanded 840–1199, large 1200–1599, extra-large ≥1600; target 48×48; densidad −4 dp por paso (0/−1/−2/−3); capas de estado hover 8 %, foco 10 %, pulsado 10 %, arrastrado 16 %; panes fijos 360 dp y 412 dp en extra-large; supporting pane 360 dp; side sheet máx. 400 dp; márgenes de página 16 compacto / 24 desde medium; gap de rail 24 dp; toolbar vertical 64 px; bottom sheet despegada 16 px del borde.
- No romper APIs públicas existentes (`--m3-*`, clases `m3-*`, `--md-sys-*`); los cambios son aditivos salvo correcciones visuales acordadas.
- Cada fase termina con `npm test`, `npm run lint:js`, `npm run lint:css`, `npm run validate:html`, `npm run size`, revisión adversarial (`adversarial-review`) y PR. Actualizar snapshots de `chromium-visual` solo cuando el cambio visual sea intencional y revisar el diff.
- Cada tarea añade su entrada en `## Unreleased` de `CHANGELOG.md` dentro del mismo commit (la tarea 12 la cierra como 0.20.0).
- Comentarios y documentación en español; identificadores, tokens y textos de UI en inglés cuando ya lo estén.
- No usar `TODO`, `pendiente` ni `por confirmar` en documentos; los comentarios explican decisiones, no dejan tareas abiertas.

## Review Focus

- **Límites de breakpoint:** 599/600, 839/840, 1199/1200 y 1599/1600 no deben tener off-by-one; las utilidades de layout y los estilos de documento deben cambiar exactamente en el umbral.
- **Texto al 200 %:** botón, diálogo, chip, campo y filas de tres líneas no deben recortar etiquetas ni targets; el padding vertical del botón no puede colapsar a 0.
- **Targets solapados:** la ampliación con `::after` de Button (44 px con puntero fino, 48 con coarse) y de Segmentos en densidad −3 (48×48) no debe robar clics a vecinos; verificar con `elementFromPoint`.
- **Cambios visuales no intencionales:** la capa `ref → sys` de la paleta debe resolver exactamente los mismos hex y contrastes; cualquier snapshot distinto fuera de los casos previstos es un fallo.
- **Native dialog y RTL:** el date picker modal debe seguir siendo accesible (foco, Escape, axe) al pasar a `<dialog>`; en RTL los safe-area y la flecha del app bar deben espejarse sin romper LTR.
- **Presupuesto:** cualquier tarea que añada CSS debe dejar `npm run size` por debajo de 200 KiB; si no cabe, se recorta comentario/duplicación antes de ampliar presupuesto.

---

## Fase 1 — Tokens de layout y primitivas (PR 1)

### Task 1: Tokens de breakpoint, layout y espaciado responsive

**Files:**
- Modify: `src/tokens.css` (bloque nuevo tras `--space-*`)
- Modify: `src/components/fab-menu.css` (líneas ~482 y ~500)
- Modify: `src/components/snackbar.css` (línea ~118)
- Modify: `README.md` (nueva sección `## Layout y breakpoints` + entrada en `## Índice`)
- Create: `tests/layout.test.mjs`

**Interfaces:**
- Produce: tokens `--md-sys-breakpoint-{medium,expanded,large,extra-large}`, `--md-sys-layout-margin`, `--md-sys-layout-gap`, `--md-sys-layout-pane-fixed`, `--md-sys-layout-side-sheet-max`, `--md-sys-layout-columns`.

- [ ] **Step 1: Escribir test que falla**

En `tests/layout.test.mjs`:

```js
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const tokens = readFileSync(new URL("../src/tokens.css", import.meta.url), "utf8");
const fabMenu = readFileSync(new URL("../src/components/fab-menu.css", import.meta.url), "utf8");
const snackbar = readFileSync(new URL("../src/components/snackbar.css", import.meta.url), "utf8");
const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");

test("tokens de breakpoint y layout con los umbrales M3", () => {
  assert.match(tokens, /--md-sys-breakpoint-medium:\s*600px;/);
  assert.match(tokens, /--md-sys-breakpoint-expanded:\s*840px;/);
  assert.match(tokens, /--md-sys-breakpoint-large:\s*1200px;/);
  assert.match(tokens, /--md-sys-breakpoint-extra-large:\s*1600px;/);
  assert.match(tokens, /--md-sys-layout-margin:\s*16px;/);
  assert.match(tokens, /@media \(width >= 600px\)\s*\{[\s\S]*?--md-sys-layout-margin:\s*24px/);
  assert.match(tokens, /--md-sys-layout-gap:\s*24px;/);
  assert.match(tokens, /--md-sys-layout-pane-fixed:\s*360px;/);
  assert.match(tokens, /--md-sys-layout-side-sheet-max:\s*400px;/);
  assert.match(tokens, /--md-sys-layout-columns:\s*4;/);
  assert.match(tokens, /@media \(width >= 600px\)\s*\{[\s\S]*?--md-sys-layout-columns:\s*8/);
  assert.match(tokens, /@media \(width >= 1200px\)\s*\{[\s\S]*?--md-sys-layout-pane-fixed:\s*412px/);
});

test("las media queries de ventana usan los umbrales M3 y no dejan literales sueltos", () => {
  assert.match(fabMenu, /@media \(width < 600px\)/);
  assert.match(fabMenu, /@media \(width >= 1200px\)/);
  assert.doesNotMatch(fabMenu, /@media \(max-width: 600px\)/);
  assert.match(snackbar, /@media \(width < 600px\)/);
  assert.doesNotMatch(snackbar, /@media \(max-width: 600px\)/);
});

test("README documenta breakpoints, tokens y guardas de componente", () => {
  assert.match(readme, /## Layout y breakpoints/);
  assert.match(readme, /640/);
  assert.match(readme, /400/);
  assert.match(readme, /360/);
});
```

- [ ] **Step 2: Ejecutar y verificar fallo**

Run: `npm test -- --test-name-pattern="tokens de breakpoint|media queries de ventana|README documenta breakpoints"`
Expected: FAIL (no existen tokens ni la sección).

- [ ] **Step 3: Implementar**

En `src/tokens.css` añadir tras el bloque `--space-*`:

```css
/* --- Layout y breakpoints (adaptación web de Foundations) -------------- */
--md-sys-breakpoint-medium: 600px;
--md-sys-breakpoint-expanded: 840px;
--md-sys-breakpoint-large: 1200px;
--md-sys-breakpoint-extra-large: 1600px;
--md-sys-layout-margin: 16px; /* compact */
--md-sys-layout-gap: 24px;
--md-sys-layout-pane-fixed: 360px;
--md-sys-layout-side-sheet-max: 400px;
--md-sys-layout-columns: 4; /* compact; 8 desde medium (ejemplo del corpus) */
```

Y un bloque `@media` fuera de `:root`:

```css
@media (width >= 600px) {
  :root {
    --md-sys-layout-margin: 24px;
    --md-sys-layout-columns: 8;
  }
}
@media (width >= 1200px) {
  :root {
    --md-sys-layout-pane-fixed: 412px;
  }
}
```

En `fab-menu.css` cambiar `(max-width: 600px)` → `(width < 600px)` y `(min-width: 1200px)` → `(width >= 1200px)`. En `snackbar.css` cambiar `(max-width: 600px)` → `(width < 600px)`. Verificar antes con `rg -n "@media \(.*(600|1200)px" src/components/fab-menu.css src/components/snackbar.css` para no tocar guardas de componente (640/400/360).

En `README.md`, añadir enlace `- [Layout y breakpoints](#layout-y-breakpoints)` al índice y, antes de `## Contrato por componente`, una sección que incluya:

- Tabla: Compact <600 / Medium 600–839 / Expanded 840–1199 / Large 1200–1599 / Extra-large ≥1600.
- Tokens anteriores y nota: los tokens son el contrato; `@media` no admite `var()`, así que los umbrales se escriben literales y los tests los alinean.
- Nota de guardas: 640 (bottom sheet), 400 (date/time picker), 360 (diálogo apilado) son guardas de componente, no breakpoints de ventana.

- [ ] **Step 4: Verificar**

Run: `npm test` → 116 pass + los nuevos tests de layout.
Run: `npm run lint:css` → sin errores.

- [ ] **Step 5: Commit**

```bash
git add src/tokens.css src/components/fab-menu.css src/components/snackbar.css README.md tests/layout.test.mjs
git commit -s -m "feat(layout): publica tokens de breakpoint y layout"
```

### Task 2: Primitivas CSS de scaffold, panes, grid y rail region

**Files:**
- Create: `src/components/layout.css`
- Modify: `src/index.css` (importar `./components/layout.css` tras `surface.css`)
- Modify: `README.md` (ampliar `## Layout y breakpoints` con contrato y markup)
- Modify: `tests/layout.test.mjs`
- Create: `tests/visual/layout.spec.mjs`
- Modify: `playwright.config.mjs` (añadir `**/layout.spec.mjs` a `chromium`, `firefox` y `webkit`)

**Interfaces:**
- Produce: clases `.m3-scaffold`, `.m3-scaffold__bar`, `.m3-scaffold__rail`, `.m3-scaffold__pane`, `.m3-panes`, `.m3-pane`, `.m3-pane--fixed`, `.m3-pane--flexible`, `.m3-pane-spacer`, `.m3-grid`, `.m3-title-ruler`, `.m3-rail-region`, `.m3-rail-region--leading`, `.m3-rail-region--trailing`.

- [ ] **Step 1: Escribir tests que fallan**

Ampliar `tests/layout.test.mjs` con aserciones de `src/components/layout.css` e `src/index.css`:

```js
const layout = readFileSync(new URL("../src/components/layout.css", import.meta.url), "utf8");
const index = readFileSync(new URL("../src/index.css", import.meta.url), "utf8");

test("layout.css expone scaffold, panes, grid y rail region", () => {
  assert.match(index, /@import "\.\/components\/layout\.css";/);
  for (const selector of [
    ".m3-scaffold", ".m3-scaffold__bar", ".m3-scaffold__rail", ".m3-scaffold__pane",
    ".m3-panes", ".m3-pane", ".m3-pane--fixed", ".m3-pane--flexible",
    ".m3-pane-spacer", ".m3-grid", ".m3-title-ruler",
    ".m3-rail-region", ".m3-rail-region--leading", ".m3-rail-region--trailing",
  ]) assert.ok(layout.includes(selector), `falta ${selector}`);
  assert.match(layout, /\.m3-pane--fixed\s*\{[^}]*inline-size:\s*var\(--m3-pane-width,\s*var\(--md-sys-layout-pane-fixed\)\)/s);
  assert.match(layout, /\.m3-grid\s*\{[^}]*padding-inline:\s*var\(--md-sys-layout-margin\)/s);
  assert.match(layout, /grid-template-columns:\s*repeat\(var\(--m3-grid-columns,\s*var\(--md-sys-layout-columns\)\),\s*minmax\(0,\s*1fr\)\)/);
  assert.match(layout, /\.m3-pane-spacer\s*\{[^}]*inline-size:\s*var\(--md-sys-layout-gap\)/s);
  assert.match(layout, /\.m3-rail-region\s*\{[^}]*gap:\s*var\(--md-sys-layout-gap\)/s);
});
```

`tests/visual/layout.spec.mjs` (Playwright) debe inyectar markup en `/preview.html` con `page.evaluate` y comprobar geometría real:

```js
test("layout: márgenes, columnas y pane fijo cambian en los umbrales", async ({ page }) => {
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    document.body.insertAdjacentHTML("beforeend", `
      <div id="qa-layout" class="m3-grid"><div class="m3-pane m3-pane--fixed" style="block-size:80px"></div>
      <div class="m3-pane m3-pane--flexible" style="block-size:80px"></div></div>
      <div id="qa-ruler" class="m3-title-ruler"></div>`);
  });
  const metrics = () => page.evaluate(() => {
    const grid = document.querySelector("#qa-layout");
    const cs = getComputedStyle(grid);
    return {
      margin: parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--md-sys-layout-margin")),
      padding: parseFloat(cs.paddingInlineStart),
      columns: cs.gridTemplateColumns.split(" ").length,
      pane: document.querySelector(".m3-pane--fixed").getBoundingClientRect().width,
      ruler: parseFloat(getComputedStyle(document.querySelector("#qa-ruler")).paddingInlineStart),
    };
  });
  await page.setViewportSize({ width: 599, height: 800 });
  expect(await metrics()).toEqual({ margin: 16, padding: 16, columns: 4, pane: 360, ruler: 16 });
  await page.setViewportSize({ width: 600, height: 800 });
  expect(await metrics()).toEqual({ margin: 24, padding: 24, columns: 8, pane: 360, ruler: 24 });
  await page.setViewportSize({ width: 1200, height: 800 });
  expect(await metrics()).toEqual({ margin: 24, padding: 24, columns: 8, pane: 412, ruler: 24 });
});

test("layout: panes split, spacer centrado y rail region", async ({ page }) => {
  await page.goto("/preview.html", { waitUntil: "networkidle" });
  await page.setViewportSize({ width: 900, height: 800 });
  await page.evaluate(() => {
    document.body.insertAdjacentHTML("beforeend", `
      <div id="qa-panes" class="m3-panes" style="inline-size:800px">
        <div class="m3-pane m3-pane--flexible" style="block-size:40px"></div>
        <div class="m3-pane-spacer"></div>
        <div class="m3-pane m3-pane--flexible" style="block-size:40px"></div>
      </div>
      <div id="qa-rail" class="m3-rail-region m3-rail-region--trailing"></div>`);
  });
  const panes = await page.locator("#qa-panes > .m3-pane").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width));
  expect(panes[0]).toBe(panes[1]);
  expect(panes[0]).toBeGreaterThan(0);
  expect(await page.locator(".m3-pane-spacer").evaluate((el) => el.getBoundingClientRect().width)).toBe(24);
  expect(await page.locator("#qa-rail").evaluate((el) => getComputedStyle(el).gap)).toBe("24px");
});
```

- [ ] **Step 2: Ejecutar y verificar fallo**

Run: `npx playwright test tests/visual/layout.spec.mjs --project=chromium`
Expected: FAIL (no existe `layout.css`).

- [ ] **Step 3: Implementar**

Crear `src/components/layout.css` con comentario de adaptación web (los números 360/412/24/16 y columnas 4/8 salen del traspaso; las columnas 4 y 8 son ejemplo de imagen, no tabla normativa M3):

- `.m3-scaffold`: `display: grid; grid-template-areas: "bar bar" "rail pane"; grid-template-columns: auto minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); min-block-size: 100dvh; min-inline-size: 0;`
- `.m3-scaffold__bar { grid-area: bar; }`, `.m3-scaffold__rail { grid-area: rail; }`, `.m3-scaffold__pane { grid-area: pane; min-inline-size: 0; min-block-size: 0; }`
- `.m3-panes { display: flex; min-inline-size: 0; min-block-size: 0; }`
- `.m3-pane { display: flex; flex-direction: column; --m3-pane-width: var(--md-sys-layout-pane-fixed); min-inline-size: 0; min-block-size: 0; }`
- `.m3-pane--fixed { flex: none; inline-size: var(--m3-pane-width); }`, `.m3-pane--flexible { flex: 1 1 0; }`
- `.m3-pane-spacer { flex: none; inline-size: var(--md-sys-layout-gap); }`
- `.m3-grid { display: grid; grid-template-columns: repeat(var(--m3-grid-columns, var(--md-sys-layout-columns)), minmax(0, 1fr)); gap: var(--m3-grid-gap, var(--space-4)); padding-inline: var(--m3-grid-margin, var(--md-sys-layout-margin)); min-inline-size: 0; }`
- `.m3-title-ruler { padding-inline: var(--md-sys-layout-margin); }`
- `.m3-rail-region { display: flex; flex-direction: column; gap: var(--md-sys-layout-gap); padding: var(--md-sys-layout-margin); min-inline-size: 0; }`; `.m3-rail-region--leading, .m3-rail-region--trailing { flex: none; }`
- Forzados: en `forced-colors` no se añade color; no hay animación. En `prefers-reduced-motion` no aplica (sin transiciones).

Importar en `src/index.css` tras `surface.css`. Ampliar README con markup ejemplo de `.m3-scaffold` y `.m3-panes`, las variables de override (`--m3-grid-columns`, `--m3-grid-gap`, `--m3-grid-margin`, `--m3-pane-width`) y la nota de que 4/8 columnas y 16 de gap son adaptación web documentada (no tabla normativa del corpus). Documentar que el resize de panes se hace con el consumidor sobre `.m3-drag-handle` (`role="separator"`, foco visible, teclas) porque no se añade behavior JS en esta fase.

- [ ] **Step 4: Verificar**

Run: `npx playwright test tests/visual/layout.spec.mjs --project=chromium` → PASS.
Run: `npm test`, `npm run lint:css`, `npm run validate:html`, `npm run size` (CSS debe seguir < 200 KiB).

- [ ] **Step 5: Commit**

```bash
git add src/components/layout.css src/index.css README.md tests/layout.test.mjs tests/visual/layout.spec.mjs playwright.config.mjs
git commit -s -m "feat(layout): añade scaffold, panes, grid y rail region"
```

### Task 3: Toolbar vertical, patrón adaptativo documentado y demo

**Files:**
- Modify: `src/components/toolbar.css`
- Modify: `src/components/app-bar.css`
- Modify: `src/components/navigation-bar.css`
- Modify: `src/components/navigation-rail.css`
- Modify: `preview/toolbar.html` (sección nueva «Rail final · vertical»)
- Modify: `README.md` (contrato Toolbar + patrón de cambio de variante por breakpoint)
- Modify: `tests/layout.test.mjs`
- Modify: `tests/visual/layout.spec.mjs`

**Interfaces:**
- Produce: `.m3-toolbar--vertical`; documentación del patrón `.m3-navigation-rail--expanded` y `.m3-extended-fab` bajo `@media (width >= 840px)`; adopción de `--space-*` en los componentes de layout.

- [ ] **Step 1: Escribir tests que fallan**

En `tests/layout.test.mjs`:

```js
const toolbar = readFileSync(new URL("../src/components/toolbar.css", import.meta.url), "utf8");
test("toolbar vertical de 64 px reutilizando targets", () => {
  assert.match(toolbar, /\.m3-toolbar--vertical\s*\{[^}]*flex-direction:\s*column/s);
  assert.match(toolbar, /\.m3-toolbar--vertical\s*\{[^}]*--m3-toolbar-width:\s*64px/s);
  assert.match(toolbar, /\.m3-toolbar--vertical\s*\{[^}]*inline-size:\s*var\(--m3-toolbar-width\)/s);
  assert.match(toolbar, /\.m3-toolbar--vertical\s*\{[^}]*block-size:\s*auto/s);
});
test("README documenta el patrón adaptativo bar/rail y FAB/extended", () => {
  assert.match(readme, /m3-navigation-rail--expanded/);
  assert.match(readme, /m3-extended-fab/);
  assert.match(readme, /840px/);
});
test("los componentes de layout consumen la escala --space-*", () => {
  const layoutComponents = ["app-bar", "navigation-bar", "navigation-rail", "toolbar"];
  for (const name of layoutComponents) {
    const css = readFileSync(new URL(`../src/components/${name}.css`, import.meta.url), "utf8");
    assert.match(css, /var\(--space-\d/, `${name} no usa la escala --space-*`);
    assert.doesNotMatch(css, /padding(?:-inline|-block)?:\s*16px\b/, `${name} conserva padding literal 16px`);
    assert.doesNotMatch(css, /gap:\s*24px\b/, `${name} conserva gap literal 24px`);
  }
});
```

En `tests/visual/layout.spec.mjs` añadir test que cargue `/preview/toolbar.html`, localice la sección vertical y compruebe: ancho 64, `flex-direction: column`, acciones apiladas (`second.top > first.top`) y `aria-orientation="vertical"`.

- [ ] **Step 2: Ejecutar y verificar fallo**

Run: `npx playwright test tests/visual/layout.spec.mjs --project=firefox`
Expected: FAIL.

- [ ] **Step 3: Implementar**

En `src/components/toolbar.css` añadir:

```css
/* Variante vertical para el rail final (64 dp de ancho; targets de 48). */
.m3-toolbar--vertical {
  --m3-toolbar-width: 64px;
  flex-direction: column;
  align-items: center;
  inline-size: var(--m3-toolbar-width);
  block-size: auto;
  min-block-size: 0;
  padding-block: var(--m3-toolbar-inset-inline);
  padding-inline: 0;
}
```

Añadir a `preview/toolbar.html` una sección con `<div class="m3-toolbar m3-toolbar--vertical" role="toolbar" aria-orientation="vertical" aria-label="Acciones del panel">` y tres `.m3-icon-button.m3-toolbar__action` con iconos y `aria-label`.

Sustituir en `app-bar.css`, `navigation-bar.css`, `navigation-rail.css` y `toolbar.css` los literales de `padding`, `margin` y `gap` que coincidan exactamente con la escala `--space-*` (2,4,6,8,10,12,14,16,18,24,32,48,64 px) por su token `var(--space-n)`; no tocar literales fuera de escala ni valores que dependan de `calc()` o `env()`. Verificar que las capturas visuales no cambian (mismos valores calculados).

En README: documentar `.m3-toolbar--vertical` y un ejemplo de patrón adaptativo (sin JS) con `@media (width >= 840px)` que active `.m3-navigation-rail--expanded` y `.m3-extended-fab` (o muestre cómo alternar clases con el consumidor), citando los tokens de breakpoint y la regla de usar `--space-*` en componentes nuevos.

- [ ] **Step 4: Verificar**

Run: `npx playwright test tests/visual/layout.spec.mjs` (los tres motores) → PASS.
Run: `npm test && npm run validate:html && npm run lint:css`.

- [ ] **Step 5: Commit**

```bash
git add src/components/toolbar.css src/components/app-bar.css src/components/navigation-bar.css src/components/navigation-rail.css preview/toolbar.html README.md tests/layout.test.mjs tests/visual/layout.spec.mjs
git commit -s -m "feat(toolbar): añade variante vertical para el rail final"
```

---

## Fase 2 — Fidelidad de componentes (PR 2)

### Task 4: Button a 200 %, target con puntero fino, pulsado 10 % y z-index de capa

**Files:**
- Modify: `src/components/button.css`
- Modify: `src/components/icon-button.css`
- Modify: `src/components/dialog.css` (solo token de pulsado)
- Create: `tests/foundations.test.mjs`
- Create: `tests/visual/foundations.spec.mjs`
- Modify: `playwright.config.mjs` (añadir `**/foundations.spec.mjs` a `chromium`, `firefox` y `webkit`)

**Interfaces:**
- Produce: `--m3-button-label-line-base` (20/20/24/32/40 px según talla); pulsado usa `var(--state-pressed)` en Button, Icon button y acciones de Dialog.

- [ ] **Step 1: Escribir tests que fallan**

En `tests/foundations.test.mjs`:

```js
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
const component = (name) => readFileSync(new URL(`../src/components/${name}.css`, import.meta.url), "utf8");

test("Button conserva padding vertical con línea base fija", () => {
  const css = component("button");
  assert.match(css, /--m3-button-label-line-base:\s*20px;/);
  assert.match(css, /padding-block:\s*max\(\s*0px,\s*calc\(\s*\(var\(--m3-button-height\)\s*-\s*var\(--m3-button-label-line-base\)\)\s*\/\s*2/s);
  assert.match(css, /\.m3-button--md\s*\{[^}]*--m3-button-label-line-base:\s*24px/s);
  assert.match(css, /\.m3-button--lg\s*\{[^}]*--m3-button-label-line-base:\s*32px/s);
  assert.match(css, /\.m3-button--xl\s*\{[^}]*--m3-button-label-line-base:\s*40px/s);
});

test("Button, Icon button y Dialog usan el pulsado del 10 % y Button aísla la capa", () => {
  for (const name of ["button", "icon-button", "dialog"]) {
    const css = component(name);
    const pressed = css.match(/--m3-(?:button-pressed-opacity|icon-button-pressed-opacity|dialog-action-pressed):\s*([^;]+);/);
    assert.ok(pressed, `falta token de pulsado en ${name}`);
    assert.match(pressed[1], /var\(--state-pressed\)|0\.1\b/);
  }
  assert.match(component("button"), /\.m3-button::before\s*\{[^}]*z-index:\s*-1/s);
});

test("Button amplía el target a 44 px en puntero fino y 48 en coarse", () => {
  const css = component("button");
  assert.match(css, /@media \(pointer: fine\)\s*\{[\s\S]*?\.m3-button--xs::after,[\s\S]*?\.m3-button--sm::after[\s\S]*?calc\(-6px - var\(--m3-button-border-width/s);
  assert.match(css, /@media \(pointer: coarse\)\s*\{[\s\S]*?calc\(-4px - var\(--m3-button-border-width/s);
});
```

En `tests/visual/foundations.spec.mjs`:

```js
import { expect, test } from "@playwright/test";

test("button: el padding vertical no colapsa al 200 % y crece la caja", async ({ page }) => {
  await page.goto("/preview/button.html", { waitUntil: "networkidle" });
  const button = page.locator(".m3-button").first();
  const before = await button.evaluate((el) => ({
    padding: parseFloat(getComputedStyle(el).paddingBlockStart),
    height: el.getBoundingClientRect().height,
  }));
  expect(before.padding).toBeGreaterThan(0);
  await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
  const after = await button.evaluate((el) => ({
    padding: parseFloat(getComputedStyle(el).paddingBlockStart),
    height: el.getBoundingClientRect().height,
  }));
  expect(after.padding).toBe(before.padding);
  expect(after.height).toBeGreaterThan(before.height);
});

test("button: el target de puntero fino cubre 44 px de alto", async ({ page }) => {
  await page.goto("/preview/button.html", { waitUntil: "networkidle" });
  const point = await page.locator(".m3-button").first().evaluate((el) => {
    el.style.position = "fixed"; el.style.insetBlockStart = "200px"; el.style.insetInlineStart = "200px";
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const inside = document.elementFromPoint(x, r.top - 1);
    const outside = document.elementFromPoint(x, r.top - 4);
    return { inside: inside === el || el.contains(inside), outside: outside === el || el.contains(outside) };
  });
  expect(point.inside).toBe(true);
  expect(point.outside).toBe(false);
});
```

- [ ] **Step 2: Ejecutar y verificar fallo**

Run: `npm test -- --test-name-pattern="Button conserva|Button, Icon|Button amplía"` → FAIL.
Run: `npx playwright test tests/visual/foundations.spec.mjs --project=chromium` → FAIL.

- [ ] **Step 3: Implementar**

- `button.css`: declarar `--m3-button-label-line-base: 20px` en `.m3-button`; añadir el override en `.m3-button--md` (24px), `.m3-button--lg` (32px), `.m3-button--xl` (40px) y `.m3-button--xs, .m3-button--sm` (20px). Cambiar `padding-block` para usar `--m3-button-label-line-base` en vez de `--m3-button-label-line`; actualizar el comentario explicando que el padding de 1× se conserva al crecer el texto.
- `button.css`: `--m3-button-pressed-opacity: var(--state-pressed);` (comentar que se alinea con la capa Press +10 % de `state-layers.md`). Añadir `z-index: -1` a `.m3-button::before` (ya hay `isolation: isolate`).
- `icon-button.css`: `--m3-icon-button-pressed-opacity: var(--state-pressed);`.
- `dialog.css`: `--m3-dialog-action-pressed: var(--state-pressed);`; actualizar comentarios de 8 %→10 % en los tres ficheros.
- `button.css`: añadir tras el bloque `@media (pointer: coarse)` un `@media (pointer: fine)` con `.m3-button::after { content:""; position:absolute; inset: calc(-2px - var(--m3-button-border-width, 0px)); }` y `.m3-button--xs::after, .m3-button--sm::after { inset: calc(-6px - var(--m3-button-border-width, 0px)); }` (base 40→44, xs/sm 32→44). Mantener coarse igual.
- Si `npm run test:visual` muestra diferencias solo en capturas a 200 % de botones, regenerarlas con `npm run test:visual:update` y revisar el diff; si hay diferencias fuera de botones, parar y revisar.

- [ ] **Step 4: Verificar**

Run: `npx playwright test tests/visual/foundations.spec.mjs --project=chromium --project=firefox --project=webkit` → PASS.
Run: `npm test && npm run lint:css && npm run size`.

- [ ] **Step 5: Commit**

```bash
git add src/components/button.css src/components/icon-button.css src/components/dialog.css tests/foundations.test.mjs tests/visual/foundations.spec.mjs playwright.config.mjs
git commit -s -m "fix(button): conserva padding al 200 % y alinea estados y targets"
```

### Task 5: Orden del diálogo estrecho y target 48 en densidad de segmented button

**Files:**
- Modify: `src/components/dialog.css`
- Modify: `src/components/segmented-button.css`
- Modify: `tests/foundations.test.mjs`
- Modify: `tests/visual/foundations.spec.mjs`
- Modify: `tests/visual/density.spec.mjs`

**Interfaces:**
- Produce: sin `column-reverse` en `.m3-dialog__actions`; `::after` del segmento con `inset-block: calc((100% - 48px) / 2)`.

- [ ] **Step 1: Escribir tests que fallan**

En `tests/foundations.test.mjs`:

```js
test("Dialog apila acciones sin invertir el orden del DOM", () => {
  const css = component("dialog");
  assert.doesNotMatch(css, /column-reverse/);
  assert.match(css, /@media \(width < 360px\)\s*\{[\s\S]*?\.m3-dialog__actions\s*\{[^}]*flex-direction:\s*column\b/s);
});

test("Segmented button mantiene target 48 con densidad", () => {
  const css = component("segmented-button");
  assert.match(css, /\.m3-segmented-button__segment::after\s*\{[^}]*inset-block:\s*calc\(\(100% - 48px\) \/ 2\)/s);
});
```

En `tests/visual/foundations.spec.mjs` añadir test de diálogo a 320 px: abrir el diálogo de dos acciones (`#basico-2`, botón `[data-dialog="#basico-2"]`), comparar `boundingBox().y` de Cancelar y Descartar y comprobar que el primero (DOM) queda arriba (y menor).

En `tests/visual/density.spec.mjs` añadir test que, para niveles 0, −1, −2, −3, mida el primer segmento `.m3-segmented-button__segment` (`cx = r.left + r.width / 2`, `cy = r.top + r.height / 2`), y compruebe que `document.elementFromPoint(cx, cy - 22)` y `document.elementFromPoint(cx, cy + 22)` devuelven ese segmento (el `::after` mantiene el target 48 en los cuatro niveles, aunque la caja visible mida 40/36/32/28). Comprueba también que un punto a `cy ± 30` no devuelve el segmento.

- [ ] **Step 2: Ejecutar y verificar fallo**

Run: `npm test -- --test-name-pattern="Dialog apila|Segmented button mantiene"` → FAIL.
Run: `npx playwright test tests/visual/foundations.spec.mjs tests/visual/density.spec.mjs --project=chromium` → FAIL en los nuevos.

- [ ] **Step 3: Implementar**

- `dialog.css`: en `@media (width < 360px)` cambiar `flex-direction: column-reverse` → `flex-direction: column`; actualizar el comentario: el orden visual coincide con el DOM (descarte arriba, confirmación abajo) y el orden de tabulación sigue el DOM.
- `segmented-button.css`: en `.m3-segmented-button__segment::after` cambiar `inset-block: -5px` por `inset-block: calc((100% - 48px) / 2);`; conservar `inset-inline: -1px`. Actualizar comentarios de la regla y del bloque de densidad: el target mide 48 en los cuatro niveles aunque la caja visible sea 40/36/32/28; el radio/altura visible no cambia.
- Revisar `README.md` (sección Densidad si menciona 44/40/36; actualizar a «target 48 conservado»).

- [ ] **Step 4: Verificar**

Run: `npx playwright test tests/visual/foundations.spec.mjs tests/visual/density.spec.mjs --project=chromium --project=firefox --project=webkit` → PASS.
Run: `npm test && npm run lint:css && npm run validate:html && npm run size`.

- [ ] **Step 5: Commit**

```bash
git add src/components/dialog.css src/components/segmented-button.css README.md tests/foundations.test.mjs tests/visual/foundations.spec.mjs tests/visual/density.spec.mjs
git commit -s -m "fix(components): orden del diálogo y target 48 en densidad"
```

### Task 6: Estados de arrastre, Card seleccionada y feedback de drop

**Files:**
- Modify: `src/components/slider.css`
- Modify: `src/components/list.css`
- Modify: `src/components/chip.css`
- Modify: `src/components/card.css`
- Modify: `README.md` (contrato de estados)
- Modify: `tests/foundations.test.mjs`
- Modify: `tests/visual/foundations.spec.mjs`

**Interfaces:**
- Produce: clase `.m3-list__item--dragging` (o `--dragging` en fila), `.m3-chip--dragging`, `.m3-card--selected`/`[aria-selected="true"]`, `.m3-card--drop-target`, `.m3-card--drop-invalid`; `--m3-card-dragged-opacity: 0.85` (valor de adaptación web documentado).

- [ ] **Step 1: Escribir tests que fallan**

En `tests/foundations.test.mjs`:

```js
test("El slider usa la capa de arrastre del 16 %", () => {
  const css = component("slider");
  assert.match(css, /\.m3-slider__input:not\(:disabled\):active\s*~\s*\.m3-slider__state\s*\{[^}]*opacity:\s*var\(--state-dragged\)/s);
});

test("List y Chip exponen el estado dragging con la capa de arrastre", () => {
  assert.match(component("list"), /\.m3-list__item--dragging[^{]*\.m3-list__row::before\s*\{[^}]*opacity:\s*var\(--state-dragged\)/s);
  assert.match(component("chip"), /\.m3-chip--dragging::before\s*\{[^}]*opacity:\s*var\(--state-dragged\)/s);
});

test("Card añade selección, translucidez y destinos de drop", () => {
  const css = component("card");
  assert.match(css, /\.m3-card\[aria-selected="true"\],\s*\.m3-card--selected\s*\{[^}]*background(?:-color)?:\s*var\(--md-sys-color-secondary-container\)/s);
  assert.match(css, /\.m3-card--dragging\s*\{[^}]*opacity:\s*var\(--m3-card-dragged-opacity\)/s);
  assert.match(css, /--m3-card-dragged-opacity:\s*0\.85;/);
  assert.match(css, /\.m3-card--drop-target\s*\{[^}]*outline:/s);
  assert.match(css, /\.m3-card--drop-invalid\s*\{[^}]*cursor:\s*not-allowed/s);
});
```

En `tests/visual/foundations.spec.mjs`: cargar `/preview/card.html`; a la primera `.m3-card` aplicar `aria-selected="true"` y comprobar que `backgroundColor` resuelto equivale a `--md-sys-color-secondary-container`; aplicar `m3-card--dragging` y comprobar `opacity === "0.85"`; aplicar `m3-card--drop-target`/`--drop-invalid` y comprobar `outlineStyle !== "none"` y `cursor === "not-allowed"` en invalid. En `/preview/list.html` añadir `m3-list__item--dragging` al primer item y comprobar `getComputedStyle(row, "::before").opacity === "0.16"`. En `/preview/chip.html` añadir `m3-chip--dragging` al primer chip y comprobar lo mismo en `::before`.

- [ ] **Step 2: Ejecutar y verificar fallo**

Run: `npm test -- --test-name-pattern="slider usa|List y Chip|Card añade"` → FAIL.

- [ ] **Step 3: Implementar**

- `slider.css`: cambiar el bloque `:active` a `opacity: var(--state-dragged);` y actualizar el comentario (hover 8 %, foco 10 %, arrujado/pulsado del slider = 16 % como componente arrastrable de M3).
- `list.css`: tras `:active` añadir `.m3-list__item--dragging > .m3-list__row::before, .m3-list__row--dragging::before { opacity: var(--state-dragged); }` con guarda `:not([aria-disabled="true"]):not(:disabled)` si el selector base la usa.
- `chip.css`: tras `:active` añadir `.m3-chip--dragging::before { opacity: var(--state-dragged); }`.
- `card.css`:
  - Declarar `--m3-card-dragged-opacity: 0.85;` junto a tokens; documentar que M3 no fija cifra de translucidez y 0.85 es adaptación web del DS.
  - `.m3-card--dragging { opacity: var(--m3-card-dragged-opacity); }` (mantener la capa `--dragging` existente y elevación).
  - Estado seleccionado: `.m3-card[aria-selected="true"], .m3-card--selected { background-color: var(--md-sys-color-secondary-container); color: var(--md-sys-color-on-secondary-container); }` (colocarlo después de variantes para ganar la cascada; respetar deshabilitado si aplica).
  - Drop: `.m3-card--drop-target { outline: 2px solid var(--md-sys-color-primary); outline-offset: 2px; }` y `.m3-card--drop-invalid { outline: 2px dashed var(--md-sys-color-error); outline-offset: 2px; cursor: not-allowed; }`.
- README: documentar en Card/List/Chip/Slider los estados y clases nuevas; explicar que son opt-in y que el arrastre lo orquesta el consumidor.

- [ ] **Step 4: Verificar**

Run: `npx playwright test tests/visual/foundations.spec.mjs --project=chromium --project=firefox --project=webkit` → PASS.
Run: `npm test && npm run lint:css && npm run validate:html && npm run size`.

- [ ] **Step 5: Commit**

```bash
git add src/components/slider.css src/components/list.css src/components/chip.css src/components/card.css README.md tests/foundations.test.mjs tests/visual/foundations.spec.mjs
git commit -s -m "feat(states): arrastre, selección de Card y feedback de drop"
```

### Task 7: Icono direccional genérico, safe-area lógica y skip-link lógico

**Files:**
- Modify: `src/icons.css`
- Modify: `src/components/app-bar.css`
- Modify: `src/base.css`
- Modify: `preview/app-bar.html` (flecha de volver con `m3-icon--directional`)
- Modify: `README.md` (contrato App bar e Iconos)
- Modify: `tests/foundations.test.mjs`
- Modify: `tests/visual/foundations.spec.mjs`

**Interfaces:**
- Produce: `.m3-icon--directional` espejado bajo `[dir="rtl"]`; `--m3-app-bar-safe-inline-start/end`; `padding-block-start` con `env(safe-area-inset-top)`; skip-link con propiedades lógicas.

- [ ] **Step 1: Escribir tests que fallan**

En `tests/foundations.test.mjs`:

```js
test("Icon direccional se espeja en RTL", () => {
  const icons = readFileSync(new URL("../src/icons.css", import.meta.url), "utf8");
  assert.match(icons, /\[dir="rtl"\]\s+\.m3-icon--directional\s*\{[^}]*transform:\s*scaleX\(-1\)/s);
});

test("App bar suma safe-area superior y respeta RTL", () => {
  const appBar = component("app-bar");
  assert.match(appBar, /padding-block-start:\s*max\(var\(--m3-app-bar-padding-block\),\s*env\(safe-area-inset-top,\s*0px\)\)/);
  assert.match(appBar, /--m3-app-bar-safe-inline-start:\s*env\(safe-area-inset-left,\s*0px\)/);
  assert.match(appBar, /--m3-app-bar-safe-inline-end:\s*env\(safe-area-inset-right,\s*0px\)/);
  assert.match(appBar, /\[dir="rtl"\]\s+\.m3-app-bar\s*\{[^}]*--m3-app-bar-safe-inline-start:\s*env\(safe-area-inset-right/s);
  assert.match(appBar, /padding-inline:\s*max\(var\(--m3-app-bar-leading-space\),\s*var\(--m3-app-bar-safe-inline-start\)\)/);
});

test("skip-link usa propiedades lógicas", () => {
  const base = readFileSync(new URL("../src/base.css", import.meta.url), "utf8");
  const block = base.match(/\.skip-link\s*\{([^}]*)\}/s)?.[1] ?? "";
  assert.match(block, /inset-block-start:\s*var\(--space-2\)/);
  assert.match(block, /inset-inline-start:\s*var\(--space-2\)/);
  assert.doesNotMatch(block, /\b(?:top|left):/);
});
```

En `tests/visual/foundations.spec.mjs`: en `/preview/app-bar.html`, localizar `.m3-icon--directional`; en LTR `transform` es `none`; poner `document.documentElement.dir = "rtl"` y esperar `matrix(-1, 0, 0, 1, 0, 0)` (o comprobar que cambia a un valor no `none`). Verificar también que el preview conserva `arrow_back` con la clase.

- [ ] **Step 2: Ejecutar y verificar fallo**

Run: `npm test -- --test-name-pattern="Icon direccional|App bar suma|skip-link usa"` → FAIL.

- [ ] **Step 3: Implementar**

- `src/icons.css`: añadir

```css
/* Iconos direccionales (atrás/adelante): se espejan en RTL. */
[dir="rtl"] .m3-icon--directional {
  transform: scaleX(-1);
}
```

- `preview/app-bar.html`: añadir `m3-icon--directional` a los `<span class="m3-icon m3-icon--24">arrow_back</span>` de la barra (línea ~358 y similares que sean flechas de volver). No tocar iconos no direccionales (`menu`, `search`).
- `app-bar.css`: sustituir `padding-block: var(--m3-app-bar-padding-block);` por:

```css
padding-block-start: max(var(--m3-app-bar-padding-block), env(safe-area-inset-top, 0px));
padding-block-end: var(--m3-app-bar-padding-block);
```

  En el bloque `.m3-app-bar` definir `--m3-app-bar-safe-inline-start: env(safe-area-inset-left, 0px); --m3-app-bar-safe-inline-end: env(safe-area-inset-right, 0px);` y cambiar `padding-inline` para usar esas variables en `max(...)`. Añadir:

```css
[dir="rtl"] .m3-app-bar {
  --m3-app-bar-safe-inline-start: env(safe-area-inset-right, 0px);
  --m3-app-bar-safe-inline-end: env(safe-area-inset-left, 0px);
}
```

  Comprobar las variantes medium/large flexible: si definen `padding-block` propio, aplicarles la misma regla de `padding-block-start` con `env(safe-area-inset-top)`.
- `base.css`: cambiar `top: var(--space-2); left: var(--space-2);` por `inset-block-start: var(--space-2); inset-inline-start: var(--space-2);`.
- README: documentar `m3-icon--directional` en Iconos y en App bar; mencionar `safe-area` superior y lógica.

- [ ] **Step 4: Verificar**

Run: `npx playwright test tests/visual/foundations.spec.mjs --project=chromium --project=firefox --project=webkit` → PASS.
Run: `npm test && npm run lint:css && npm run validate:html && npm run size`.

- [ ] **Step 5: Commit**

```bash
git add src/icons.css src/components/app-bar.css src/base.css preview/app-bar.html README.md tests/foundations.test.mjs tests/visual/foundations.spec.mjs
git commit -s -m "fix(rtl): icono direccional y safe-area lógica"
```

### Task 8: Bottom sheet despegada para escritorio

**Files:**
- Modify: `src/components/bottom-sheet.css`
- Modify: `preview/bottom-sheet.html` (demo estática «Despegada · escritorio»)
- Modify: `README.md` (contrato Bottom sheet)
- Modify: `tests/foundations.test.mjs`
- Modify: `tests/visual/foundations.spec.mjs`

**Interfaces:**
- Produce: `.m3-bottom-sheet--detached` con `--m3-bottom-sheet-detached-inset: 16px`, radio completo de 28 px, mismo tope de 640 px.

- [ ] **Step 1: Escribir tests que fallan**

En `tests/foundations.test.mjs`:

```js
test("Bottom sheet despegada: 16 px, radio completo y tope 640", () => {
  const css = component("bottom-sheet");
  assert.match(css, /--m3-bottom-sheet-detached-inset:\s*var\(--space-4\);/);
  assert.match(css, /\.m3-bottom-sheet--detached\s*\{[^}]*border-radius:\s*var\(--md-sys-shape-corner-extra-large\)/s);
  assert.match(css, /\.m3-bottom-sheet--detached\s*\{[^}]*margin-block-end:\s*var\(--m3-bottom-sheet-detached-inset\)/s);
});
```

En `tests/visual/foundations.spec.mjs`: cargar `/preview/bottom-sheet.html`, localizar la nueva sección con `.m3-bottom-sheet--detached`; comprobar `borderTopLeftRadius`/`borderBottomRightRadius` = 28px y `marginBlockEnd` = 16px; si está en un contenedor de escenario, comprobar que su borde inferior queda a 16 px del borde inferior del escenario y centrada (`rect.left` ≈ `container.left + (container.width - rect.width)/2` con tolerancia 1 px). Añadir también test para modal despegada si se demuestra en preview (clase en `.m3-bottom-sheet--modal.m3-bottom-sheet--detached`): `margin-block-end: 16px` y radio completo.

- [ ] **Step 2: Ejecutar y verificar fallo**

Run: `npm test -- --test-name-pattern="Bottom sheet despegada"` → FAIL.

- [ ] **Step 3: Implementar**

- `bottom-sheet.css`: añadir `--m3-bottom-sheet-detached-inset: var(--space-4);` en tokens de `.m3-bottom-sheet`. Añadir bloque:

```css
/* Despegada del borde inferior (escritorio): 16 px de aire y radio completo. */
.m3-bottom-sheet--detached {
  --m3-bottom-sheet-content-max-block-size: 50dvh;
  margin-block-end: var(--m3-bottom-sheet-detached-inset);
  border-radius: var(--md-sys-shape-corner-extra-large);
}
```

  Ajustar la modal combinada (`.m3-bottom-sheet--modal.m3-bottom-sheet--detached`) para que conserve el radio completo y no aplique el `padding-block-end: 0` de forma que se pegue al borde; verificar que el transform/translate de apertura no pisa el margen y que el tope `max-inline-size: 640px` se mantiene.
- `preview/bottom-sheet.html`: añadir sección estática con `.m3-bottom-sheet.m3-bottom-sheet--standard.m3-bottom-sheet--detached` (y otra modal si aplica) dentro de un escenario con altura suficiente; texto que explique cuándo usarla (desktop, M3 `desktop/components.md`).
- README: documentar la variante y sus tokens.

- [ ] **Step 4: Verificar**

Run: `npx playwright test tests/visual/foundations.spec.mjs --project=chromium --project=firefox --project=webkit` → PASS.
Run: `npm test && npm run lint:css && npm run validate:html && npm run size`.

- [ ] **Step 5: Commit**

```bash
git add src/components/bottom-sheet.css preview/bottom-sheet.html README.md tests/foundations.test.mjs tests/visual/foundations.spec.mjs
git commit -s -m "feat(bottom-sheet): variante despegada para escritorio"
```

### Task 9: Date picker modal con `<dialog>` nativo

**Files:**
- Modify: `src/behaviors/date-picker.js` (open/close/modal state)
- Modify: `src/components/date-picker.css` (reset de `dialog`, backdrop, `[open]`/closed)
- Modify: `preview/date-picker.html` (capa viva con `<dialog>`; ajustar el script demo si consulta el nodo)
- Create: `tests/date-picker-modal.test.mjs`
- Modify: `tests/visual/foundations.spec.mjs`
- Modify: `tests/visual/a11y-overlays.spec.mjs` solo si un selector asume `div`

**Interfaces:**
- Produce: el modal acepta tanto `<dialog class="m3-date-picker-modal" data-date-picker-modal>` (nativo, usa `showModal()`/`close()`) como el `<div>` legado (mantiene el fallback actual con `inert`, `aria-hidden` y clases); el preview vivo usa `<dialog>`.

- [ ] **Step 1: Escribir tests que fallan**

`tests/date-picker-modal.test.mjs`:

```js
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const behavior = readFileSync(new URL("../src/behaviors/date-picker.js", import.meta.url), "utf8");
const preview = readFileSync(new URL("../preview/date-picker.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../src/components/date-picker.css", import.meta.url), "utf8");

test("el behavior usa showModal/close nativos con fallback para div", () => {
  assert.match(behavior, /showModal\s*\(/);
  assert.match(behavior, /\.close\s*\(/);
  assert.match(behavior, /instanceof HTMLDialogElement|tagName === "DIALOG"/);
});

test("la preview viva del modal usa <dialog> sin role duplicado", () => {
  assert.match(preview, /<dialog[^>]*class="m3-date-picker-modal"[^>]*id="dp-live-layer"/);
  assert.doesNotMatch(preview, /id="dp-live"[^>]*role="dialog"/);
});

test("CSS resetea dialog y estiliza el backdrop", () => {
  assert.match(css, /dialog\.m3-date-picker-modal\s*\{/);
  assert.match(css, /dialog\.m3-date-picker-modal::backdrop/);
});
```

En `tests/visual/foundations.spec.mjs`: `page.goto("/preview/date-picker.html")` (abre el modal al cargar), esperar `dialog.m3-date-picker-modal[open]`; comprobar `evaluate((el) => el.matches(":modal")) === true`; pulsar Escape y comprobar que se cierra y el foco vuelve al disparador (según el comportamiento existente de la preview); repetir apertura con el botón `[data-date-picker-open]` si existe en la preview.

- [ ] **Step 2: Ejecutar y verificar fallo**

Run: `npm test -- --test-name-pattern="showModal|preview viva|CSS resetea"`
Expected: FAIL.

- [ ] **Step 3: Implementar**

- `src/behaviors/date-picker.js`: en `open()` si `this.modal instanceof HTMLDialogElement` (o `tagName === "DIALOG"`) llamar `this.modal.showModal()` (si no está `open`) en lugar de solo añadir clase; mantener `isOpen`, bloqueo de scroll, foco inicial y restauración de foco existentes. En `close()` llamar `this.modal.close()` si es `<dialog>` y está abierto. `_syncModalState()` no debe poner `inert`/`aria-hidden` en un `<dialog>` (el top layer lo gestiona); conservar el fallback para `<div>`. Con `<dialog>` nativo, no añadir `role="dialog"`/`aria-modal` al panel interior: la semántica y el nombrado (`aria-labelledby`/`aria-describedby`) van en el `<dialog>`. Actualizar el JSDoc del contrato de markup para documentar `<dialog class="m3-date-picker-modal" data-date-picker-modal>` con el panel `.m3-date-picker.m3-date-picker--modal` dentro. Mantener el cierre por scrim/Escape/clic fuera y `closeOthers`.
- `src/components/date-picker.css`: añadir reset para `dialog.m3-date-picker-modal` (sin borde, padding 0, `max-inline-size: none`, `max-block-size: none`, `inline-size: 100%`, `block-size: 100%`, `background: transparent`, `color: inherit`, `overflow: visible` si procede), `dialog.m3-date-picker-modal::backdrop { background: transparent; }` si se conserva el scrim interior, y `dialog.m3-date-picker-modal:not([open]) { display: none; }`. Asegurar que `.m3-date-picker-modal--open` y la animación de entrada siguen funcionando con `[open]`.
- `preview/date-picker.html`: cambiar solo la capa viva `#dp-live-layer` de `<div class="m3-date-picker-modal">` a `<dialog class="m3-date-picker-modal" ...>` y quitar `role="dialog" aria-modal="true"` del panel interior `#dp-live`; mover `aria-labelledby`/`aria-describedby` al `<dialog>` si hace falta para el nombre accesible; actualizar el texto de la nota de la demo si menciona `role="dialog"`. No romper la figura estática de escenario si no es interactiva.
- Si algún test existente de `a11y-overlays`, `behavior-coverage` o `preview-a11y` selecciona `.m3-date-picker-modal` como `div` o asume `aria-modal`, adaptarlo solo si el contrato nuevo lo justifica.

- [ ] **Step 4: Verificar**

Run: `npx playwright test tests/visual/foundations.spec.mjs tests/visual/a11y-overlays.spec.mjs tests/visual/a11y.spec.mjs tests/visual/preview-a11y.spec.mjs --project=chromium --project=webkit` → PASS.
Run: `npm test && npm run validate:html && npm run lint:js && npm run lint:css && npm run size`.

- [ ] **Step 5: Commit**

```bash
git add src/behaviors/date-picker.js src/components/date-picker.css preview/date-picker.html tests/date-picker-modal.test.mjs tests/visual/foundations.spec.mjs
git commit -s -m "refactor(date-picker): modal nativo con dialog y showModal"
```

---

## Fase 3 — Tokens y pulido P3 (PR 3)

### Task 10: Capa de referencia de color y contrato ref→sys→comp

**Files:**
- Create: `src/palette.css`
- Modify: `src/index.css` (importar `./palette.css` antes de `./colors.css`)
- Modify: `src/colors.css` (roles `--md-sys-color-*` como alias de `--md-ref-palette-*`)
- Modify: `tests/tokens.test.mjs` (resolver variables de paleta en los bloques claro/oscuro/media)
- Create: `tests/palette.test.mjs`
- Modify: `README.md` (Tema y personalización: jerarquía y overrides)
- Modify: `src/tokens.css` (comentario de movimiento si cita un `tokens.md` inexistente)

**Interfaces:**
- Produce: tokens `--md-ref-palette-<grupo>-<tono>` (grupos primary, secondary, tertiary, neutral, neutral-variant, error, success, warning); todos los `--md-sys-color-*` resuelven a la misma tinta que antes; `--m3-<componente>-*` queda documentado como capa componente oficial del paquete.

- [ ] **Step 1: Escribir tests que fallan**

`tests/palette.test.mjs`:

```js
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const palette = readFileSync(new URL("../src/palette.css", import.meta.url), "utf8");
const colors = readFileSync(new URL("../src/colors.css", import.meta.url), "utf8");
const index = readFileSync(new URL("../src/index.css", import.meta.url), "utf8");

test("palette.css se importa antes que colors.css y publica grupos tonales", () => {
  assert.ok(index.indexOf('@import "./palette.css";') < index.indexOf('@import "./colors.css";'));
  assert.ok(index.includes('@import "./palette.css";'));
  for (const group of ["primary", "secondary", "tertiary", "neutral", "neutral-variant", "error", "success", "warning"]) {
    assert.match(palette, new RegExp(`--md-ref-palette-${group}-\\d+:\\s*#[0-9a-f]{6}`, "i"));
  }
});

test("los roles de sistema son alias de referencias, sin hex directos", () => {
  const sysBlocks = [...colors.matchAll(/--md-sys-color-[\w-]+:\s*([^;]+);/g)].map((m) => m[1].trim());
  assert.ok(sysBlocks.length >= 57 * 3);
  for (const value of sysBlocks) {
    assert.match(value, /^var\(--md-ref-palette-[\w-]+(?:,\s*[^)]+)?\)$|^var\(--md-ref-palette-source/, `rol no aliaseado: ${value}`);
  }
});
```

Actualizar `tests/tokens.test.mjs`: `propsOf`/`props` deben resolver `var(--md-ref-palette-…)` usando el bloque `:root` de `palette.css`; las aserciones existentes de hex y contraste deben seguir pasando sin cambiar valores esperados. Añadir un test que compare la tabla completa de 57 roles claro/oscuro contra los hex actuales (golden copiado antes del cambio) para garantizar que no cambia ningún color.

- [ ] **Step 2: Ejecutar y verificar fallo**

Run: `npm test -- --test-name-pattern="palette.css|roles de sistema|paleta por defecto"` → FAIL.

- [ ] **Step 3: Implementar**

- Copiar los valores hex actuales de `colors.css` (claro y oscuro, 57 roles por bloque; no cambiar ninguno) a `src/palette.css` como tonalidades de referencia. Para cada grupo (primary, secondary, tertiary, neutral, neutral-variant, error, success, warning): reúne los hex únicos, calcula su luminosidad percibida `L*` (fórmula CIE L* de sRGB) y redondea a entero 0–100 como clave de tono (`--md-ref-palette-<grupo>-<tono>`); si dos hex caen en el mismo entero, asigna al segundo el entero libre más cercano sin cambiar el hex. Los roles que comparten hex comparten token. Agrupar: primary/secondary/tertiary/error/success/warning en sus familias; superficies, on-surface, outline, inverse-* en neutral/neutral-variant; scrim/shadow en neutral-0; los `-fixed` usan los mismos tonos del grupo. Añadir comentario que indique que la escala es la paleta violeta propia del paquete y que las claves tonales son estables en la capa ref.
- `src/colors.css`: en los tres bloques (claro, oscuro, media prefers-color-scheme) sustituir cada hex de rol `--md-sys-color-*` por `var(--md-ref-palette-…)`; conservar `--md-sys-color-source: var(--md-ref-palette-source, #b48cf2)` y los comentarios de contraste/legacy. Añadir comentario de cabecera `ref (palette.css) → sys (colors.css) → comp (--m3-*)`.
- `src/index.css`: importar `./palette.css` antes de `./colors.css`.
- `README.md` en `## Tema y personalización`: documentar la jerarquía `ref → sys → comp`, que un tema propio puede sobrescribir `--md-sys-color-*` o los tonos de `--md-ref-palette-*`, que `--m3-<componente>-*` es la capa componente oficial (equivalente a `md.comp` en M3) y qué tokens estables expone (p. ej. `--m3-button-height`, `--m3-field-height`), y explicar los overrides de tipografía (`--md-sys-typescale-<rol>-font`) y forma (tokens `--md-sys-shape-corner-*` y variables de componente) para cerrar la brecha P3 de F2. Añadir regla de espaciado: todo padding/margin/gap nuevo debe salir de `--space-*` o de una variable local derivada.
- Revisar `src/tokens.css` y comentarios por si queda alguna cita a `tokens.md` inexistente; si existe, sustituirla por la referencia real (`README.md` / contrato) o retirarla.

- [ ] **Step 4: Verificar**

Run: `npm test` (tokens.test con resolución + palette.test + resto) → PASS.
Run: `npm run lint:css && npm run validate:html && npm run size` (palette.css añade ~2–3 KiB; CSS < 200 KiB).
Run: `npx playwright test tests/visual/contrast.spec.mjs tests/visual/contrast-visual.spec.mjs --project=chromium` → PASS.

- [ ] **Step 5: Commit**

```bash
git add src/palette.css src/colors.css src/index.css src/tokens.css README.md tests/tokens.test.mjs tests/palette.test.mjs
git commit -s -m "feat(tokens): capa de paleta de referencia y contrato ref-sys-comp"
```

### Task 11: Pulido P3 de componentes y documentación de contrato

**Files:**
- Modify: `src/components/tabs.css`
- Modify: `src/components/carousel.css`
- Modify: `preview/snackbar.html`
- Modify: `preview/chip.html` (asegurar `aria-hidden="true"` en avatares con inicial decorativa)
- Modify: `README.md` (Card/Field/Tooltip/Elevación/Movimiento/Decisiones)
- Modify: `tests/foundations.test.mjs`
- Modify: `tests/visual/foundations.spec.mjs`

**Interfaces:**
- Produce: hover de Tabs excluye deshabilitados; controles de Carousel solo al hover/focus en puntero fino con opt-in `--controls-pinned`; mensajes de snackbar de una línea sin punto final; documentación de campo 320–480 px, tooltip al 200 %, jerarquía de elevación y criterio de movimiento por distancia.

- [ ] **Step 1: Escribir tests que fallan**

En `tests/foundations.test.mjs`:

```js
test("Tabs excluye deshabilitados del hover y Carousel oculta controles por defecto", () => {
  const tabs = component("tabs");
  assert.match(tabs, /\.m3-tabs__tab:hover:not\(:disabled\):not\(\[aria-disabled="true"\]\)::before/);
  const carousel = component("carousel");
  assert.match(carousel, /@media \(hover: hover\) and \(pointer: fine\)\s*\{[\s\S]*?\.m3-carousel__controls\s*\{[^}]*opacity:\s*0/s);
  assert.match(carousel, /\.m3-carousel:hover \.m3-carousel__controls[\s\S]*?opacity:\s*1/);
  assert.match(carousel, /\.m3-carousel--controls-pinned \.m3-carousel__controls/);
});

test("los mensajes de snackbar de una línea no terminan en punto", () => {
  const html = readFileSync(new URL("../preview/snackbar.html", import.meta.url), "utf8");
  const messages = [...html.matchAll(/class="m3-snackbar__message"[^>]*>([^<]+)</g)]
    .map((m) => m[1].trim())
    .filter((m) => /[a-záéíóúñ]/i.test(m));
  assert.ok(messages.length >= 8);
  for (const message of messages) {
    assert.doesNotMatch(message, /\.$/, `mensaje con punto final: ${message}`);
  }
});

test("README documenta campo, tooltip 200 %, elevación XR y movimiento por distancia", () => {
  assert.match(readme, /320[–-]480|320–480/);
  assert.match(readme, /Etiquetas al 200 %/);
  assert.match(readme, /--level-5/);
  assert.match(readme, /spatial-fast[\s\S]{0,200}spatial-default[\s\S]{0,200}spatial-slow/);
});
```

En `tests/visual/foundations.spec.mjs`: en `/preview/carousel.html` comprobar que con puntero fino los controles tienen `opacity: 0` en reposo y pasan a `1` al hacer hover sobre `.m3-carousel` o al enfocar un control con teclado (`focus()`), y que con `.m3-carousel--controls-pinned` son visibles sin hover. En `/preview/snackbar.html` comprobar que el texto de los mensajes de una línea no termina en punto (ya cubierto por unit; Playwright no necesario si el unit lee el HTML).

- [ ] **Step 2: Ejecutar y verificar fallo**

Run: `npm test -- --test-name-pattern="Tabs excluye|snackbar de una línea|README documenta campo"` → FAIL.

- [ ] **Step 3: Implementar**

- `tabs.css`: cambiar `.m3-tabs__tab:hover::before` por `.m3-tabs__tab:hover:not(:disabled):not([aria-disabled="true"])::before`; añadir comentario de que `disabled` es extensión del DS sobre M3.
- `carousel.css`: envolver la visibilidad de `.m3-carousel__controls` en `@media (hover: hover) and (pointer: fine)` con `opacity: 0; pointer-events: none;` y mostrarla con `.m3-carousel:hover .m3-carousel__controls`, `.m3-carousel:focus-within .m3-carousel__controls` y `.m3-carousel--controls-pinned .m3-carousel__controls { opacity: 1; pointer-events: auto; }`; conservar la transición con `--md-sys-motion-effects-fast` y reduced motion. Anotar en README que es recomendación condicional de M3 y que en táctil siguen siempre visibles.
- `preview/snackbar.html`: quitar el punto final de los mensajes de una línea en español (los 8 listados en `_resumen-F2.md`, líneas actuales ~196, 218, 239, 393, 411, 469, 498, 525); mantener el texto en una línea y sin tocar el mensaje en árabe.
- `preview/chip.html`: localizar `.m3-chip__avatar[data-initial]` y asegurar `aria-hidden="true"` en los ejemplos decorativos; si algún avatar aporta información semántica, usar `<img>` con alt o nombre visible. Mantener `font-size: 11px` del CSS del avatar y documentar en README la decisión (el glifo es decorativo; el nombre vive en la etiqueta del chip).
- README:
  - Campo de texto: recomendación de ancho de contenedor 320–480 px en escritorio (y que el campo ocupa el 100 % de su contenedor).
  - Tooltip: nueva sección «Etiquetas al 200 %» con markup de tooltip sobre destinos de App bar, Navigation bar, Navigation rail y Tabs.
  - Decisiones y alcance: jerarquía de elevación en XR/diálogos (`--level-5` de `surface` no debe superar al diálogo; usar nivel inferior al contenedor modal), y criterio de duración/distancia (`spatial-fast` para cambios pequeños, `spatial-default` para medios y `spatial-slow` para grandes).
  - Chip: nota de avatar decorativo y tamaño 11 px del glifo.

- [ ] **Step 4: Verificar**

Run: `npx playwright test tests/visual/foundations.spec.mjs --project=chromium --project=firefox --project=webkit` → PASS.
Run: `npm test && npm run lint:css && npm run validate:html && npm run size`. Si las capturas `visual.spec` cambian por el hover de carousel (no presente en fixture) o chip, regenerar solo si es intencional y revisar.

- [ ] **Step 5: Commit**

```bash
git add src/components/tabs.css src/components/carousel.css preview/snackbar.html preview/chip.html README.md tests/foundations.test.mjs tests/visual/foundations.spec.mjs
git commit -s -m "fix(p3): pulido de tabs, carousel y documentación de contrato"
```

---

## Fase 4 — Verificación y release

### Task 12: Verificación completa, revisión adversarial y release 0.20.0

**Files:**
- Modify: `CHANGELOG.md` (entrada `## Unreleased` durante las fases; cerrar en 0.20.0)
- Modify: `README.md`, `CONFORMANCE.md`, `preview.html`, `package.json`, `package-lock.json` (bump de versión en el commit de release)
- Modify: `assets/readme/hero.gif`, `assets/readme/landing.webp` (solo si cambia `data-version` de la portada; regenerar con `node scripts/capture-readme.mjs hero landing`)

- [ ] **Step 1: Verificación funcional y de presupuesto**

```bash
export PATH=$HOME/.local/node/bin:$PATH
npm test
npm run lint:js
npm run lint:css
npm run validate:html
npm run size
npm run test:visual
npm run test:ci
npm pack --dry-run
```

Expected: todo en verde; `npm run size` con CSS < 200 KiB, JS < 78 KiB, tarball < 400 KiB, 100 ficheros sin `assets/` ni `docs/`; `test:ci` con los nuevos `layout.spec` y `foundations.spec` en Chromium/Firefox/WebKit.

- [ ] **Step 2: Actualizar snapshots si hay cambios visuales intencionales**

Si `test:visual` falla por cambios esperados (padding del botón al 200 %, avatar/estado, carousel), ejecutar `npm run test:visual:update` y revisar que el diff de PNG corresponda solo a lo esperado. Si hay diferencias inesperadas, corregir CSS antes de actualizar.

- [ ] **Step 3: Actualizar CHANGELOG y documentación**

Añadir a `CHANGELOG.md` la sección `## Unreleased` al comienzo de cada fase con: tokens de layout y primitivas (envueltas en F3), correcciones de accesibilidad/estados (F1/F2/F4), capa ref→sys→comp y pulido P3, con la verificación mixta. Al cerrar la release, convertir `## Unreleased` en `## 0.20.0 — <fecha del día de la release>` (formato `YYYY-MM-DD`), subir `package.json`/`package-lock.json`/`README.md`/`CONFORMANCE.md`/`preview.html` a `0.20.0` y regenerar los dos visuales del README si cambia la versión de portada. Actualizar `README.md` con las APIs nuevas (Layout, Toolbar vertical, Bottom sheet detached, estados Card/List/Chip, Dialog nativo, tokens).

- [ ] **Step 4: Revisión adversarial y PRs**

Lanzar `adversarial-review` sobre el diff de cada fase (una revisión por PR): estado limpio, solo lectura, y exigir evidencia archivo:línea. Cerrar P1/P2 antes de mergear; aplicar arreglos en bloque y volver a ejecutar la suite. Mergear PR por fase (squash) y, tras la fase 4, crear tag `v0.20.0` y empujar para que `.github/workflows/release.yml` publique en npm con Trusted Publishing.

- [ ] **Step 5: Commit final y release**

```bash
git add CHANGELOG.md README.md CONFORMANCE.md preview.html package.json package-lock.json assets/readme/hero.gif assets/readme/landing.webp
git commit -s -m "chore(release): 0.20.0"
git tag -a v0.20.0 -m "0.20.0 — refinamiento de Foundations M3"
git push origin v0.20.0
```

Verificar tras el workflow: `npm view @gustavogalveza/design-system@0.20.0 version`, GitHub Release creada, README en el tarball con la versión 0.20.0 y URLs de visuales respondiendo 200.

---

## Fuera de alcance de este plan

- **Behavior de resize de panes**: requiere JS nuevo; el presupuesto JS queda en 75,5/78 KiB y no se amplía en este plan. Se documenta el contrato para que el consumidor conecte puntero/teclado sobre `.m3-drag-handle` y `.m3-pane--fixed` con `--m3-pane-width`.
- **Data table y canonical examples demo** (feed/list-detail/supporting pane): capa Producto/P3; se documenta la composición con Checkbox/List/Side sheet en una iteración posterior si se pide.
- **Paleta dinámica MCU / generador reproducible**: la paleta de referencia se deriva de los valores existentes; no se añade `@material/material-color-utilities` ni se cambia el algoritmo de generación.
- **Platform watches/XR**: sin equivalente web; se mantienen como `No aplica` en la auditoría.
- **P3 no acoplados**: date/time picker a <320 px, etiquetas de landmarks que repiten el rol en previews, señal adicional de pressed en Tabs y ejemplos de imagen significativa en carousel; quedan documentados en la auditoría y se abordarán en un lote posterior.
- **Brecha F2 «Customization sin tema por defecto»**: ya resuelta en 0.19.x (`colors.css` incluye `@media (prefers-color-scheme: dark)` y `:root` publica el esquema claro); no se reimplementa.
