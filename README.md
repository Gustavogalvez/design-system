# @gustavogalveza/design-system

[![CI](https://github.com/Gustavogalvez/design-system/actions/workflows/ci.yml/badge.svg)](https://github.com/Gustavogalvez/design-system/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@gustavogalveza/design-system.svg)](https://www.npmjs.com/package/@gustavogalveza/design-system)
[![Licencia](https://img.shields.io/badge/licencia-MIT%20%2B%20Apache--2.0-blue.svg)](#licencia)

**Versión actual: 0.24.0.** Implementación independiente y **no oficial** de
Material 3 Expressive en CSS, HTML nativo y behaviors ESM opcionales. Sin
runtime obligatorio, sin framework y sin dependencias.

> No está afiliada, respaldada ni patrocinada por Google LLC. «Material»,
> «Material Design», «Material 3», «M3», «M3 Expressive», «Material You» y
> «Material Symbols» son marcas de Google LLC; el uso aquí es descriptivo y no
> implica respaldo.

- **Demo en vivo:** [design-system.ggalvez.cl](https://design-system.ggalvez.cl) ·
  [galería](https://design-system.ggalvez.cl/gallery.html)
- **Conformidad y límites:** [CONFORMANCE.md](./CONFORMANCE.md)
- **Cambios:** [CHANGELOG.md](./CHANGELOG.md) ·
  **Seguridad:** [SECURITY.md](./SECURITY.md) ·
  **Contribuir:** [CONTRIBUTING.md](./CONTRIBUTING.md)

## Índice

- [Demo](#demo)
- [Inicio rápido](#inicio-rápido)
- [Tema y personalización](#tema-y-personalización)
- [Layout y breakpoints](#layout-y-breakpoints)
- [Contrato por componente](#contrato-por-componente)
- [Behaviors](#behaviors)
- [Compatibilidad, accesibilidad y límites](#compatibilidad-accesibilidad-y-límites)
- [Desarrollo](#desarrollo)
- [Licencia](#licencia)

## Demo

[![Demostración del design system: la portada cambia a tema claro y recorre los componentes](https://raw.githubusercontent.com/Gustavogalvez/design-system/main/assets/readme/hero.gif)](https://design-system.ggalvez.cl)

Puedes ver los 40 componentes en vivo en
[design-system.ggalvez.cl](https://design-system.ggalvez.cl). En el repositorio,
con cualquier servidor estático:

- `preview.html`: índice con una entrada por componente.
- `gallery.html`: layout **list-detail** con los 40 componentes agrupados por
  categoría, buscador, un único iframe reutilizado y deep links `#c-<id>`.
- `preview/<componente>.html`: la demo completa de ese componente.
- Las previews comparten `preview/preview.css` y `preview/preview-shell.js`
  (tema persistente, índice «En esta página» y modo embebido `?embed=1` para
  la galería); `preview/visual.html` es el fixture aislado de capturas.

Los previews self-hostean Material Symbols, Roboto Flex y Roboto Mono en
`preview/fonts/` (subconjunto latin y solo los iconos usados). El paquete **no**
incluye esas fuentes; en producción sirve las tuyas desde tu origen.

### Interacciones

| Bottom sheet | Menú con submenús |
|---|---|
| [![Hoja inferior que se abre, se arrastra y ajusta a su posición](https://raw.githubusercontent.com/Gustavogalvez/design-system/main/assets/readme/bottom-sheet.gif)](https://design-system.ggalvez.cl/preview/bottom-sheet.html) | [![Menú que abre un submenú anidado y lo cierra con Escape](https://raw.githubusercontent.com/Gustavogalvez/design-system/main/assets/readme/menu.gif)](https://design-system.ggalvez.cl/preview/menu.html) |
| **Time picker en scroll** | **Densidad global** |
| [![Columnas de hora y minuto que se desplazan hasta 11:11](https://raw.githubusercontent.com/Gustavogalvez/design-system/main/assets/readme/time-picker.gif)](https://design-system.ggalvez.cl/preview/time-picker.html#estatico) | [![Selector de densidad que compacta la lista hasta -3, pasa por -1 y la restaura](https://raw.githubusercontent.com/Gustavogalvez/design-system/main/assets/readme/density.gif)](https://design-system.ggalvez.cl/preview/density.html) |
| **Split button** | **Carousel** |
| [![Split button que despliega su menú y gira la flecha](https://raw.githubusercontent.com/Gustavogalvez/design-system/main/assets/readme/split-button.gif)](https://design-system.ggalvez.cl/preview/split-button.html) | [![Carousel deslizando entre estrenos y actualizando los indicadores](https://raw.githubusercontent.com/Gustavogalvez/design-system/main/assets/readme/carousel.gif)](https://design-system.ggalvez.cl/preview/carousel.html) |

| FAB menu |
|---|
| [![FAB que despliega cuatro acciones de compartir y se cierra con Escape](https://raw.githubusercontent.com/Gustavogalvez/design-system/main/assets/readme/fab-menu.gif)](https://design-system.ggalvez.cl/preview/fab-menu.html) |

### Estáticos

| Galería list-detail | Escala tipográfica |
|---|---|
| [![Galería con buscador, lista de 40 componentes y la demo de Menú abierta](https://raw.githubusercontent.com/Gustavogalvez/design-system/main/assets/readme/gallery.webp)](https://design-system.ggalvez.cl/gallery.html) | [![Escala tipográfica baseline con los estilos display y headline](https://raw.githubusercontent.com/Gustavogalvez/design-system/main/assets/readme/typography.webp)](https://design-system.ggalvez.cl/preview/typography.html) |
| **Portada en tema claro** | **Densidad global** |
| [![Portada de la demo en tema claro con las cifras de componentes y categorías](https://raw.githubusercontent.com/Gustavogalvez/design-system/main/assets/readme/landing.webp)](https://design-system.ggalvez.cl) | [![Densidad global en -2 con la lista y el campo de texto compactados](https://raw.githubusercontent.com/Gustavogalvez/design-system/main/assets/readme/density.webp)](https://design-system.ggalvez.cl/preview/density.html) |

Los visuales de esta sección se generan con
`node scripts/capture-readme.mjs` (Playwright + `ffmpeg`, `gifski` y `cwebp`)
desde las previews locales; viven en `assets/readme/` y no se publican en npm.
Los GIF salen a **900 px de ancho y 20 fps** (máximo detalle nativo del
viewport) y los WebP a **2400 × 1600 (2×)** para pantallas de alta densidad.

## Inicio rápido

```bash
npm install @gustavogalveza/design-system
```

```ts
import "@gustavogalveza/design-system/index.css";
```

```html
<button class="m3-button m3-button--filled">
  <span class="m3-button__label">Guardar</span>
</button>
```

Los componentes también se pueden importar por separado:
`@gustavogalveza/design-system/components/<archivo>` y
`@gustavogalveza/design-system/behaviors/<archivo>`.

## Tema y personalización

El paquete trae una paleta por defecto (violeta) en `colors.css`. `:root`
publica el esquema claro y, si no hay `data-mode`, se sigue
`prefers-color-scheme`. Para forzar o crear un tema, usa
`data-mode="light|dark"` en `<html>` y un selector más específico:

```css
[data-theme="menta"][data-mode="dark"] {
  --md-sys-color-primary: #4dd0c4;
  /* … */
}
```

La paleta incluida se llama `violeta` (`[data-theme="violeta"]`). Un tema
propio debe declarar los 58 roles de `:root` (45 M3 —33 base + 12 `*-fixed`— y
13 extra: 4 legacy, `success`, `warning` y `source`); los que omita heredan el
violeta. `npm test` comprueba que los bloques claro, oscuro y la copia de
`prefers-color-scheme` mantienen el mismo contrato. Si pones `data-mode` en
`<body>` para un subárbol, el bloque del sistema se desactiva y el documento
hereda el esquema claro.

Incluye los 12 roles `*-fixed`, los 15 tokens de familia, los 45 alias
`emphasized` y el metadato `--md-ref-palette-source`. Jerarquía de tokens:
`ref` (`src/palette.css`: `--md-ref-palette-<grupo>-<tono>`) → `sys`
(`src/colors.css`: `--md-sys-color-*`, alias de la paleta) → `comp`
(`--m3-<componente>-*`, contrato estable de la capa de componente del paquete
equivalente a `md.comp` de M3, con alias `--md-comp-*` en las variables más
estables). Un tema propio puede sobrescribir los roles
`--md-sys-color-*` o los tonos de `--md-ref-palette-*` en `:root` o en el mismo
selector que declare el bloque `sys` (por ejemplo `[data-theme][data-mode]`);
un override de tonos en un contenedor sin bloque `sys` no recalcula los alias,
que se heredan ya resueltos.

Los tokens `--md-sys-typescale-<rol>-font` son el punto de override de
tipografía por rol; `--md-ref-typeface-brand`/`plain` se resuelven en `:root`,
así que un cambio de familia en un subárbol debe usar el token del rol. La
forma se sobrescribe con los tokens `--md-sys-shape-corner-*` o con la
variable local `--m3-<componente>-*` correspondiente (`--m3-button-radius`,
`--m3-field-radius`…). En componentes nuevos, todo `padding`, `margin` o `gap`
sale de `--space-*` o de una variable local derivada.

El paquete **no incluye fuentes**: el consumidor debe servir Roboto Flex, Roboto,
Noto Sans y Material Symbols desde su propio origen. Sin Material Symbols los
iconos aparecen como texto (`arrow_back` en vez de una flecha). La demo
self-hostea Roboto Flex, Roboto Mono y los iconos usados en `preview/fonts/`
(subconjunto latin), sin peticiones a `fonts.googleapis.com`/`gstatic` ni
transferencia de IP a Google.

```css
@font-face {
  font-family: "Material Symbols Outlined";
  src: url("/fonts/material-symbols-outlined.woff2") format("woff2");
  font-display: swap;
}
```

Cada componente expone sus propias variables `--m3-<componente>-*` en su archivo
CSS (`--m3-button-height`, `--m3-tabs-indicator-height`, etc.); esa
nomenclatura es el contrato estable de la capa de componente del paquete
(equivalente a `md.comp` en M3). Las variables más estables publican además un
alias `--md-comp-<componente>-<rol>` que alimenta el `--m3-*` correspondiente;
sobrescribir cualquiera de los dos cambia el componente, también en sus
variantes de talla. Declara el override en el elemento o selector del
componente (o inline), no en `:root`: cada componente fija su valor base y
ganaría la cascada local.

| Alias `--md-comp-*` | Variable `--m3-*` equivalente |
|---|---|
| `--md-comp-button-height`, `--md-comp-button-padding-inline`, `--md-comp-button-gap`, `--md-comp-button-icon-size` | `--m3-button-height`, `--m3-button-padding-inline`, `--m3-button-gap`, `--m3-button-icon-size` |
| `--md-comp-field-height`, `--md-comp-field-padding` | `--m3-field-height`, `--m3-field-padding` |
| `--md-comp-chip-height` | `--m3-chip-height` |
| `--md-comp-icon-button-size` | `--m3-icon-button-size` |
| `--md-comp-dialog-padding` | `--m3-dialog-padding` |
| `--md-comp-tabs-height`, `--md-comp-tabs-indicator-height` | `--m3-tabs-height`, `--m3-tabs-indicator-height` |

#### Generar una paleta tonal

El paquete no ejecuta generación tonal en runtime: sólo distribuye CSS. Para
partir de un color de marca, usa Material Theme Builder o
`@material/material-color-utilities` (`argbFromHex` → `themeFromSourceColor` /
`SchemeExpressive`) y emite:

1. los tonos `--md-ref-palette-<grupo>-<tono>` con valores hexadecimales
   estáticos en `src/palette.css`;
2. los alias `--md-sys-color-*` de `src/colors.css` en un bloque
   `[data-theme="tu-marca"]` para claro y `[data-theme="tu-marca"][data-mode="dark"]`
   para oscuro;
3. la verificación de contraste de `npm test` (`tests/tokens.test.mjs`).

Pares mínimos que deben conservar **≥ 4.5:1** en ambos modos:

| Primer plano | Fondo |
|---|---|
| `on-primary`, `on-secondary`, `on-tertiary`, `on-error` | su rol `primary`, `secondary`, `tertiary`, `error` |
| `on-primary-container`, `on-secondary-container`, `on-tertiary-container`, `on-error-container` | su `*-container` |
| `on-primary-fixed`, `on-primary-fixed-variant` (y equivalentes de secondary/tertiary) | su `*-fixed` |
| `on-surface`, `on-surface-variant` | `surface` |
| `on-surface` | `surface-container`, `surface-container-highest`, `surface-variant` |

Los contenedores suaves (`secondary-container`, `surface-container-low`,
`surface-container-highest` en tracks de switch/slider) quedan por debajo de
3:1 frente a `surface`, igual que el baseline M3: no sirvan como único límite
de un clúster de controles. Para grupos que necesiten 3:1 usan variantes
`filled`/`outlined` o una paleta propia con esos pares verificados;
`outline-variant` es decorativo cuando la etiqueta visible identifica el
control. `prefers-contrast: more` sube textos, rellenos y bordes.

**Formato soportado**: el único formato de tokens publicado es CSS
(`src/palette.css`, `src/tokens.css`, `src/colors.css` y las variables
`--md-comp-*`/`--m3-*` de cada componente). No hay `tokens.json` ni exportación
DSP; un consumidor que necesite JSON puede derivarlo de esas hojas.

Estas variables vienen de fuera:

| Variable | Quién la define |
|---|---|
| `--m3-slider-value` | El consumidor (0–100) si no usa el `<input type="range">` |
| `--m3-slider-start` / `--m3-slider-end` | El consumidor, solo en el rango (0–100); el CSS declara 0 y 100 |
| `--m3-divider-length` | El consumidor, para un divider vertical de longitud fija |
| `--m3-time-picker-angle` | El behavior del time picker, con el ángulo de la manecilla |

## Layout y breakpoints

Tokens de ventana y de layout publicados en `src/tokens.css`:

| Breakpoint | Ancho | `--md-sys-layout-margin` | Columnas de `.m3-grid` |
|---|---|---|---|
| Compact | < 600 px | 16 px | 4 |
| Medium | 600–839 px | 24 px | 8 |
| Expanded | 840–1199 px | 24 px | 8 |
| Large | 1200–1599 px | 24 px | 8 |
| Extra-large | ≥ 1600 px | 24 px | 8 |

- `--md-sys-breakpoint-{medium,expanded,large,extra-large}`: `600px`, `840px`,
  `1200px` y `1600px`.
- `--md-sys-layout-margin` (16 → 24 desde medium), `--md-sys-layout-gap` (24),
  `--md-sys-layout-columns` (4 → 8 desde medium), `--md-sys-layout-pane-fixed`
  (360 → 412 desde large) y `--md-sys-layout-side-sheet-max` (400).
- Los `@media` de los componentes usan los mismos umbrales en literal porque
  `@media` no admite `var()`; los tests comprueban que no aparezcan literales
  de ventana divergentes.
- **Guardas de componente**: `640` (bottom sheet), `400` (date/time picker) y
  `360` (diálogo apilado) son cortes internos de componente, no breakpoints de
  ventana.

Primitivas en `src/components/layout.css` (incluidas en `index.css`):

```html
<div class="m3-scaffold">
  <header class="m3-scaffold__bar">…</header>
  <nav class="m3-scaffold__rail">…</nav>
  <main class="m3-scaffold__pane">…</main>
</div>

<div class="m3-panes">
  <aside class="m3-pane m3-pane--fixed">Lista</aside>
  <div class="m3-pane-spacer" aria-hidden="true"></div>
  <section class="m3-pane m3-pane--flexible">Detalle</section>
</div>

<section class="m3-grid">…</section>
```

- `.m3-scaffold` reparte barra, rail y pane en una grid de dos filas.
- `.m3-pane--fixed` mide `--md-sys-layout-pane-fixed` (360 → 412 desde large) y
  admite override `--m3-pane-width`; `.m3-pane--flexible` ocupa el resto
  (`flex: 1 1 0`) y `.m3-pane-spacer` reserva 24 px centrados.
- `.m3-pane--supporting` mantiene 360 px en todos los breakpoints con
  `--md-sys-layout-supporting-pane` (supporting pane de Foundations).
- `.m3-panes--rail-compensated` es un split de dos panes flexibles cuyo spacer
  queda centrado en la ventana pese al rail expandido; el consumidor puede
  ajustar `--m3-rail-compensation` (por defecto
  `--m3-navigation-rail-expanded-width`, 260 px).
- `.m3-pane--floating` es un pane flotante **no modal**: `position: fixed`, sin
  scrim ni `aria-modal`, sin trampa de foco y participa del orden de lectura
  normal. El orden de los panes co-planarios coincide con su orden en el DOM;
  los modales que atrapan foco son dialog, bottom sheet y side sheet modal.
- Rulers: `.m3-title-ruler` (margen de página), `.m3-grid` (columnas y gap),
  `.m3-bar-ruler` (margen + safe areas laterales, con espejado RTL) y
  `.m3-content-ruler` (margen configurable y tope de lectura opcional con
  `--m3-content-max-width`).
- Tres panes con side sheet standard junto al rail:

```html
<div class="m3-scaffold">
  <header class="m3-scaffold__bar">…</header>
  <nav class="m3-scaffold__rail" aria-label="Principal">…</nav>
  <div class="m3-scaffold__pane">
    <div class="m3-panes">
      <aside class="m3-pane m3-pane--fixed">Lista</aside>
      <div class="m3-pane-spacer" aria-hidden="true"></div>
      <section class="m3-pane m3-pane--flexible">Detalle</section>
      <aside class="m3-side-sheet m3-side-sheet--standard"
             aria-label="Contexto">…</aside>
    </div>
  </div>
</div>
```

  `.m3-side-sheet` limita su ancho con `--md-sys-layout-side-sheet-max` (400 px
  por defecto) y admite overrides `--m3-side-sheet-width`/`max-width`.
- `--md-sys-layout-margin` (16 → 24 desde 600) y `--md-sys-layout-gap` (24)
  escalan con la densidad global mediante `--md-sys-layout-density-factor`
  (0,5): cada paso de `data-m3-density` resta 2 px al margen y al gap (suelo 0).
  Afecta a `.m3-grid`, `.m3-title-ruler`, `.m3-rail-region`, `.m3-pane-spacer`
  y `.m3-pane-resizer`.
- `.m3-grid` usa `--m3-grid-columns` (4 → 8 desde medium), `--m3-grid-gap`
  (16 px por defecto) y `--m3-grid-margin` (`--md-sys-layout-margin`).
  `.m3-title-ruler` alinea el título con el margen de página.
- `.m3-rail-region` (con `--leading` / `--trailing`) reserva una franja para
  rail, toolbar vertical u otros controles: padding de página (16 px compacto,
  24 px desde 600) y 24 px de gap.
- Redimensionado opcional con `behaviors/pane-resize.js`: marca el asa con
  `class="m3-pane-resizer"`, `role="separator"`, `aria-orientation="vertical"`,
  `aria-controls="<id del pane>"`, `aria-valuenow`, `aria-valuemin`,
  `aria-valuemax` y `data-m3-pane-resizer`; el módulo escribe
  `--m3-pane-width` en un pane fijo o `flex-basis` (con `flex-grow: 0`) en un
  `.m3-pane--flexible` de split-pane, actualiza `aria-valuenow` y emite
  `pane-resize`. Teclado: flechas ±16 px, Home/End a topes, Enter/Espacio
  alterna con el ancho inicial; `min: 0` (o `aria-valuemin="0"`) permite
  colapsar del todo. Opciones: `snap` (al soltar el arrastre ajusta a 360, 412
  y 50 % centrado con `true`, o a una lista de puntos `number | "half"`;
  umbral 24 px), `persist` (guarda/restaura en `localStorage` con `true` o una
  clave string; también `data-m3-pane-persist` en el asa) y `flexible` para
  forzar el modo flexible. Si no quieres el behavior, el asa puede ser solo
  visual.

Patrón adaptativo (sin JavaScript) para cambiar variantes al cruzar breakpoint:

```css
/* Compacto: barra inferior y FAB normal. Desde expanded: rail expandido y
   extended FAB. Las clases alternativas las declara el consumidor en el markup
   o se activan con estas reglas sobre sus propios contenedores. */
.app-nav .m3-navigation-rail--expanded,
.app-fab .m3-extended-fab { display: none; }

@media (width >= 840px) {
  .app-nav .m3-navigation-bar { display: none; }
  .app-nav .m3-navigation-rail--expanded { display: flex; }
  .app-fab .m3-fab { display: none; }
  .app-fab .m3-extended-fab { display: inline-flex; }
}
```

El ejemplo verificado de este patrón está en `preview/canonical.html`
(`#adaptativa`).

El espaciado de los componentes toma `padding`, `margin` y `gap` de la escala
`--space-*` cuando el valor pertenece a ella (37 hojas; `fab` e `icon-button`
sólo usan padding 0 y `drag-handle` conserva su margen propio de 22 px), y los
tests impiden reintroducir literales de la escala. `gallery.html` consume
`--md-sys-layout-margin`, `--md-sys-layout-gap` y `--md-sys-layout-pane-fixed`
en vez de duplicar esos valores.

## Contrato por componente

Cada componente es HTML nativo con clases `m3-*`. Los behaviors son
**opcionales**: el CSS funciona sin JavaScript y los módulos solo añaden
teclado, foco y posición. Cada archivo de `src/behaviors/` documenta su contrato
en el JSDoc; los componentes sin subsección propia tienen su contrato en su CSS
y en su preview.

### Índice

| Componente | Clase raíz | Comportamiento |
|---|---|---|
| App bar | `.m3-app-bar` | `behaviors/app-bar.js` (colapso) |
| Badge | `.m3-badge` | — |
| Bottom app bar | `.m3-bottom-app-bar` | `behaviors/bottom-app-bar.js` (ocultar al scroll) |
| Bottom sheet | `.m3-bottom-sheet` | `behaviors/bottom-sheet.js` (drag y snap) |
| Button | `.m3-button` | — |
| Button group | `.m3-button-group` | `behaviors/button-group.js` |
| Card | `.m3-card` | — |
| Carousel | `.m3-carousel` | `behaviors/carousel.js` |
| Checkbox | `.m3-checkbox` | nativo |
| Chip | `.m3-chip` | — |
| Date picker | `.m3-date-picker` | `behaviors/date-picker.js` (modal `<dialog>` y rejilla) |
| Dialog | `.m3-dialog` | `behaviors/dialog.js` (scroll) |
| Divider | `.m3-divider` | — |
| Drag handle | `.m3-drag-handle` | — |
| Extended FAB | `.m3-extended-fab` | — |
| FAB | `.m3-fab` | — |
| FAB menu | `.m3-fab-menu` | `behaviors/fab-menu.js` |
| Icon button | `.m3-icon-button` | — |
| List | `.m3-list` | `behaviors/list.js` (teclado segmentado) |
| Loading indicator | `.m3-loading-indicator` | — |
| Menu | `.m3-menu-anchor` | `behaviors/menu.js` (submenús) |
| Navigation bar | `.m3-navigation-bar` | `behaviors/navigation-bar.js` (foco, flechas y scroll) |
| Navigation drawer | `.m3-navigation-drawer` | `behaviors/navigation-drawer.js` |
| Navigation rail | `.m3-navigation-rail` | `behaviors/navigation-rail.js` (menú y modal) |
| Progress | `.m3-progress` | — |
| Radio | `.m3-radio-group` | nativo |
| Search | `.m3-search` | `behaviors/search.js` |
| Segmented button | `.m3-segmented-button` | `behaviors/segmented-button.js` (roving y flechas) |
| Shapes | `.m3-shape` | — |
| Side sheet | `.m3-side-sheet` | `behaviors/side-sheet.js` |
| Slider | `.m3-slider` | nativo; `behaviors/slider.js` opcional (sincronía y rango) |
| Snackbar | `.m3-snackbar-region` | `behaviors/snackbar.js` (cola y timeout) |
| Split button | `.m3-split-button` | — |
| Surface | `.m3-surface` | — |
| Switch | `.m3-switch` | nativo |
| Tabs | `.m3-tabs` | `behaviors/tabs.js` |
| Text field | `.m3-field` | nativo |
| Time picker | `.m3-time-picker` | `behaviors/time-picker.js` + `time-scroll.js` |
| Toolbar | `.m3-toolbar` | `behaviors/toolbar.js` |
| Tooltip | `.m3-tooltip-anchor` | `behaviors/tooltip.js` |

### Datos y gestos

- **Tabla de datos**: el paquete no incluye `data table`. Para una tabla
  seleccionable compón filas con `.m3-list` y `.m3-list__item`: un
  `.m3-checkbox` en `.m3-list__leading` para cada fila, cabeceras con
  `.m3-list__row` y texto `label-large`, y acciones de fila al final; la
  selección se mantiene en el estado del consumidor y se refleja en
  `aria-selected`/`aria-checked`.
- **Swipe y arrastre**: Carousel es la superficie principal con desplazamiento
  horizontal nativo; Tabs se opera con clic y flechas y admite swipe opt-in
  (`swipe: true` en `initTabs`) en paneles propios. Los estados
  arrastrados de Card, List y Chip se aplican con clases `m3-*-dragging`,
  Slider usa `input:active ~ .m3-slider__state` con `--state-dragged` y los
  destinos de Card con `m3-card--drop-target`/`--drop-invalid`; el
  puntero/teclado se documenta en cada behavior especializado
  (`bottom-sheet.js`, `pane-resize.js`), sin un behavior genérico de
  orden/arrastre.

### Módulos transversales

Dos módulos cubren lo que el CSS no puede:

| Necesidad | Selector | Módulo |
|---|---|---|
| Un `aria-disabled` no debe recibir foco | `[aria-disabled="true"]` | `behaviors/disabled.js` |
| El texto recortado debe poder leerse | `[data-m3-truncation]` | `behaviors/truncation.js` |

`disabled.js` guarda el `tabindex` previo y lo restaura si el elemento se
habilita. `truncation.js` copia el texto a `title` **solo cuando hay desborde**
y lo retira al dejar de haberlo. Se autoinicializa en los elementos que el CSS
recorta por diseño (chip, toolbar, snackbar, carousel, listas `--truncate` y
menú); para cualquier otro, añade `data-m3-truncation`.

### Acciones

<details>
<summary><strong>Botón, Button group y Chip</strong></summary>

#### Botón

```html
<button class="m3-button m3-button--filled">…</button>
<span class="m3-button__label">Texto</span>
```

Variantes: `--filled`, `--tonal`, `--outlined`, `--text`, `--elevated`.
Tallas: `--sm` (XSmall 32), base (Small 40), `--md` (56), `--lg` (96) y
`--xl` (136); `--square` cambia la píldora por la forma de 12–28. Icono:
`.m3-icon .m3-icon--20` con `aria-hidden="true"` si es decorativo.
Alternancia: `aria-pressed="true"` pinta el seleccionado.

#### Button group

```html
<div class="m3-button-group m3-button-group--connected"
     data-m3-button-group data-select="single" data-animate-width>
  <button class="m3-button m3-button--tonal" aria-pressed="true">Día</button>
  <button class="m3-button m3-button--tonal" aria-pressed="false">Semana</button>
</div>
```

El CSS del grupo funciona sin JS. `behaviors/button-group.js` añade
`data-select="single|multiple"` (mantiene `aria-pressed`), `data-animate-width`
(el botón pulsado crece un 15 %) y `data-overflow="auto"` (mueve los ítems que
no caben a un menú). **`data-animate-width` y `data-overflow` son excluyentes**:
el primero reparte el ancho con `flex`, así que no queda espacio que desbordar.
Límites: el ancho animado es una aproximación con `flex-grow`; el menú de
overflow sincroniza `aria-checked` con el estado del botón oculto (también sin
`data-select` y ante cambios externos).

#### Chip

```html
<button class="m3-chip" aria-pressed="false">
  <span class="m3-icon m3-icon--18" aria-hidden="true">refresh</span>
  <span class="m3-chip__label">Filtro</span>
</button>
```

Seleccionado: `m3-chip--selected` + `aria-pressed="true"`. Tipos: filtro (base),
`--suggestion`, `--assistive` y `--input` (avatar, cierre y desplegable). El
avatar decorativo usa `data-initial` (la inicial se dibuja con CSS) y
`aria-hidden="true"` para no duplicar el texto visible en el nombre accesible;
`--elevated` para el contenedor tonal. Los grupos usan `.m3-chip-group`, con
`--scroll` si no deben envolver. Forma: el chip base conserva el radio 8 del
kit; `--morph` activa `ChipShapes` de Compose 1.5 (12 sin seleccionar, 8 al
pulsar y píldora de 16 al seleccionar). El chip de entrada queda fuera del
morph: el kit lo dibuja a 8 y su avatar ya es píldora. Para ordenar chips,
`.m3-chip--dragging` aplica la capa de arrastre del 16 %.

</details>

### Formularios y selección

<details>
<summary><strong>Switch, Campo de texto y Time picker</strong></summary>

#### Switch

```html
<label class="m3-switch">
  <input class="m3-switch__input" type="checkbox" role="switch" checked />
  <span class="m3-switch__track" aria-hidden="true">
    <span class="m3-switch__state"></span>
    <span class="m3-switch__thumb"></span>
  </span>
  <span class="m3-switch__text">
    <span class="m3-type-body-large">Notificaciones</span>
    <span class="m3-type-body-small m3-switch__support">Texto de apoyo</span>
  </span>
</label>
```

El input nativo da teclado, formularios y estado. No requiere JavaScript.

#### Campo de texto

```html
<div class="m3-field">
  <div class="m3-field__control">
    <input
      class="m3-field__input"
      id="nombre"
      placeholder=" "
      aria-describedby="nombre-support"
    />
    <label class="m3-field__label" for="nombre">Nombre</label>
  </div>
  <p class="m3-field__support" id="nombre-support">Texto de apoyo</p>
</div>
```

En escritorio mantén el campo en un contenedor de 320–480 px: el campo ocupa
el 100 % de su contenedor y no publica un máximo propio.

`placeholder=" "` (un espacio) es **obligatorio**: la etiqueta flotante se
detecta con `:placeholder-shown`, y sin el atributo el navegador considera que
siempre hay texto, así que la etiqueta queda arriba incluso en un campo vacío.

Error: `m3-field--error` + `aria-invalid="true"` en el input.
Deshabilitado: el atributo nativo `disabled` en el input (la clase
`m3-field--disabled` existe para contenedores no nativos, pero no deshabilita
un input por sí sola). Si el campo va sobre un contenedor tonal, define
`--text-field-label-background` con ese mismo color.

Variantes y piezas: `m3-field--filled` (contenedor relleno e indicador
inferior), `m3-field__leading` y `m3-field__trailing` (cajas de 48; el líder
deja pasar el clic y el final admite un `m3-icon-button`) y
`m3-field__counter` como segundo hijo de `m3-field__support` para el contador.
Expresivo 1.5: `m3-field--rounded` sube el radio a 12 en las cuatro esquinas,
`m3-field--tonal` usa `surface-container` en filled (también en hover y
autofill) y borde `outline-variant` en outlined, y `m3-field--label-above`
coloca la etiqueta estática encima; los iconos se superponen en la fila del
input (dentro de su borde) y el textarea los alinea con la primera línea, con
etiquetas de una o varias líneas.

```html
<div class="m3-field m3-field--filled">
  <div class="m3-field__control">
    <textarea class="m3-field__input" id="mensaje" placeholder=" " rows="3"></textarea>
    <label class="m3-field__label" for="mensaje">Mensaje</label>
  </div>
  <p class="m3-field__support">
    <span>Hasta 200 caracteres.</span>
    <span class="m3-field__counter">0/200</span>
  </p>
</div>
```

El alto es `3.5rem` (56 a 16 de raíz): crece con el tamaño de texto del usuario
y el `<textarea>` crece con sus filas.

#### Time picker

`m3-time-picker` con dial, entrada de texto y **scroll**. `--vibrant` usa
`surface-container` (en vez de `surface-container-high`), padding de 12,
acciones arriba y esfera/campo seleccionado en `surface-container-lowest` con
texto `primary`. La variante `--scroll` monta columnas de 100 × 148 con ítems
de 52, snap al centro, teclado y `time-scroll.js`; las opciones van de 01–12 y
00–59, sin bucle infinito. Por debajo de 360 px las columnas se estrechan
(hasta ~91 px) para no desbordar; el slot sigue en 52. Behavior:

```js
import { initTimeScroll } from "@gustavogalveza/design-system/src/behaviors/time-scroll.js";

const scroll = initTimeScroll(root, {
  hours: 10,
  minutes: 10,
  onChange: ({ hour, minute }) => console.log(hour, minute),
});
root.addEventListener("time-scroll-change", (event) => {
  console.log(event.detail.hour, event.detail.minute);
});
scroll.setTime(18, 30, { smooth: true }); // vuelve a centrar
scroll.refresh(); // si la raíz arrancó oculta y se muestra después
scroll.destroy();
```

`initTimeScroll` genera las opciones desde `data-min`/`data-max`, mantiene
`role="listbox"`/`aria-activedescendant` y emite `time-scroll-change` (burbujea)
al asentar el scroll. Normalmente no lo llames a mano: `initTimePicker` lo
monta cuando el markup lleva `data-m3-time-scroll` o `data-view="scroll"`, y
llama a `refresh()` al mostrarse si el contenedor estaba oculto. En vibrant las
acciones van **antes** de la cabecera y las vistas en el markup: el orden
visual coincide con el DOM, la lectura y la tabulación sin usar `order`.

</details>

### Navegación

<details>
<summary><strong>Menú, Navigation rail, App bar, Toolbar, Search y Bottom app bar</strong></summary>

#### Menú

```html
<div class="m3-menu-anchor">
  <button class="m3-menu__trigger" type="button" aria-haspopup="menu"
          aria-expanded="false" aria-controls="menu-1">Acciones</button>
  <div class="m3-menu" id="menu-1" role="menu" popover="manual"
       data-m3-menu-select="single">
    <button class="m3-menu__item" type="button" role="menuitemradio"
            aria-checked="true">
      <span class="m3-menu__leading">
        <span class="m3-menu__check">
          <span class="m3-icon" aria-hidden="true">check</span>
        </span>
      </span>
      <span class="m3-menu__text">
        <span class="m3-menu__label">Compacta</span>
      </span>
    </button>
  </div>
</div>
```

`data-m3-menu-select="single"` con `menuitemradio`, o `"multiple"` con
`menuitemcheckbox`; `aria-checked` marca el estado. `behaviors/menu.js` lo
mantiene, cierra el menú en single (multiple permanece abierto) y emite
`m3-menu-select` con `{item, value, checked}`. Un radio dentro de un menú
multiple no alterna: usa checkbox para multiselección.

Un ítem con `aria-haspopup="menu"` y `aria-controls` a otro `role="menu"`
abre un **submenú**: la flecha hacia el final del eje (o el clic) lo abre y
enfoca su primer ítem; la flecha contraria o `Escape` lo cierran y devuelven
el foco. Solo hay un submenú abierto por menú, el padre cierra sus hijos y
seleccionar un ítem cierra toda la cadena. El submenú se coloca al lado del
ítem con anchor positioning; sin popover cae a posición absoluta y, con
popover pero sin anchor positioning, conserva la posición centrada del UA.
El ajuste fino de colocación de un menú o submenú se calcula al abrir y se
recalcula al hacer scroll o redimensionar mientras el menú sigue abierto.

#### Navigation rail

Dos variantes con el mismo markup: colapsada (96; 80 con `--narrow`) y expandida
(220–360 con `--expanded`). El estado es una clase, así que funciona sin JS; el
behavior añade menú, flechas y modal.

```html
<nav class="m3-navigation-rail" data-navigation-rail aria-label="Principal">
  <div class="m3-navigation-rail__header">
    <button class="m3-navigation-rail__menu m3-icon-button" type="button"
            aria-expanded="false" aria-label="Expandir navegación"
            data-navigation-rail-toggle>
      <span class="m3-icon" aria-hidden="true">menu</span>
    </button>
    <a class="m3-navigation-rail__fab m3-fab" href="/crear" aria-label="Crear">
      <span class="m3-icon" aria-hidden="true">add</span>
      <span class="m3-navigation-rail__fab-label">Crear</span>
    </a>
  </div>

  <a class="m3-navigation-rail__item" href="/hoy" aria-current="page"
     aria-label="Hoy, 3 nuevas">
    <span class="m3-navigation-rail__indicator">
      <span class="m3-icon" aria-hidden="true">home</span>
    </span>
    <span class="m3-navigation-rail__label">Hoy</span>
    <span class="m3-navigation-rail__badge" aria-hidden="true">
      <span class="m3-badge">3</span>
    </span>
  </a>
</nav>
```

- **Expandido**: `m3-navigation-rail--expanded`. El ítem pasa a fila y la
  píldora envuelve icono y etiqueta (configuración *full width* de la guía).
- **Modal**: envuelve el rail expandido en
  `<div class="m3-navigation-rail-container" data-navigation-rail-modal>` con
  un `.m3-navigation-rail__scrim` y añade `m3-navigation-rail--modal`. El
  disparador puede estar fuera con `aria-controls="<id del nav>"`.
- **Modificadores**: `--narrow` (80), `--plain` (sin relleno en el rail
  acoplado; el modal conserva `surface-container`), `--hide-collapsed` (oculto
  hasta que un disparador externo lo expande), `--divided` (divisor en el borde
  del contenido), `--elevated` (nivel 1 si el contenido pasa por debajo) y
  `--center` (destinos centrados; el menú y el FAB siguen arriba).
- Para `--hide-collapsed`, el nav necesita `id` y el disparador externo
  `data-navigation-rail-toggle` + `aria-controls="<id>"`.
- Sin `--expanded`, el rail reserva `TopSpace` (44). Con header, esa franja es
  el header y crece con el menú y el FAB.

Límites y equivalencias:

- La variante colapsada es el **equivalente funcional al baseline** de M3, que
  la guía ya no recomienda; el paquete conserva ese comportamiento.
- El **expanded sustituye al navigation drawer**. Su píldora ocupa todo el
  ancho, que es la configuración que la guía permite («to resemble the baseline
  navigation drawer»); la que abraza solo la etiqueta necesitaría otro markup.
- **«Hide when collapsed»** tiene dos formas: `--hide-collapsed` oculta el rail
  standard hasta que un disparador externo lo expande; `--modal` cubre la
  variante flotante con scrim.
- El cambio **collapsed ↔ expanded es instantáneo**: M3 no publica tokens para
  esa transición y animar solo el ancho deja la etiqueta en un layout inválido.
- El **icono del menú** cambia de glifo al expandir con
  `m3-navigation-rail__menu-icon--expand` y `--collapse` (dos `<span>`).
- Si ocultas la etiqueta visual, el destino necesita **`aria-label`**: el
  nombre accesible no puede depender de un texto oculto.
- El **badge** no debe entrar en el nombre accesible: márcalo `aria-hidden` o
  describe el estado en el `aria-label` del destino.

#### App bar

```html
<header class="m3-app-bar m3-app-bar--medium-flexible m3-app-bar--collapse"
        data-m3-app-bar>
  …
  <div class="m3-app-bar__title-group m3-app-bar__title-group--expanded">…</div>
  <div class="m3-app-bar__title-group m3-app-bar__title-group--collapsed"
       aria-hidden="true">…</div>
</header>
```

La barra suma `env(safe-area-inset-top)` al padding superior y usa áreas
seguras lógicas (en RTL intercambia inicio/fin). La flecha de volver lleva
`m3-icon--directional` para espejarse en RTL.

`--collapse` baja medium/large flexible de 112/120 a 64 al desplazar. El
behavior mide el scroll, escribe `--m3-app-bar-collapse` y
`--m3-app-bar-title-alpha`, alterna `aria-hidden` entre las dos copias del
título y hace snap a 0/1 al soltar. Sin JS la barra queda expandida. El
contenedor de scroll se toma de `[data-m3-app-bar-scroll]` o del ancestro con
overflow.

#### Toolbar

`m3-toolbar` docked, floating y `--vibrant`. Con
`data-m3-toolbar-overflow` el behavior mide las acciones directas y mueve las
que no caben a un `m3-menu` anclado al indicador `more_horiz`; el roving
tabindex ignora las ocultas y el menú conserva foco, flechas y cierre. En una
toolbar flotante el indicador reserva su caja de 40.

#### Search

```html
<form class="m3-search m3-search--morph" role="search">…</form>
```

`--morph` aplica la adaptación web de los márgenes 24 → 12 al enfocar: la
barra crece hasta 720 y el margen se cierra (Compose 1.5 no lo anima). La
vista admite `m3-search-view--contained` para centrar el contenido en 720, y
`m3-app-bar--with-search` coloca la barra entre navegación y acciones con 8 de
aire. `behaviors/search.js` sigue gestionando apertura, foco y `Escape`.

#### Bottom app bar

```html
<nav class="m3-bottom-app-bar" aria-label="Acciones">
  <div class="m3-bottom-app-bar__actions">
    <button class="m3-icon-button" type="button" aria-label="Compartir">…</button>
  </div>
  <button class="m3-fab m3-bottom-app-bar__fab" type="button" aria-label="Crear">…</button>
</nav>
```

En escritorio, `.m3-bottom-sheet--detached` despega la bottom sheet 16 px
del borde inferior y usa radio completo en las cuatro esquinas (mismo tope de
640 px).

80 de alto, contenedor `surface-container` y 16 de margen lateral. El FAB va
al final con `margin-inline-start: auto` (se refleja en RTL);
`--center` lo centra con una rejilla y admite un grupo
`.m3-bottom-app-bar__actions--end` a la derecha. M3 admite 4 acciones
contando el FAB; en `--center` el reparto es simétrico y a 320 caben 2 por
lado (con 3 en un lado el grupo desborda su columna). Respeta
`env(safe-area-inset-bottom)` y sube el borde en `forced-colors`.

</details>

### Contenido

<details>
<summary><strong>Tarjeta, List, Progress, Formas, Drag handle, Superficie, Tipografía e iconos, Movimiento y Densidad</strong></summary>

#### Tarjeta

```html
<a class="m3-card m3-card--elevated m3-card--interactive" href="/x">…</a>
```

Variantes: `--elevated`, `--filled`, `--outlined`. `--interactive` añade hover,
pressed y foco. Selección: `aria-selected="true"` o `--selected` usan
`secondary-container`. Arrastre: `--dragging` aplica la capa del 16 % y baja
la opacidad a `--m3-card-dragged-opacity` (0,85); `--drop-target` y
`--drop-invalid` marcan el destino de soltado (clases opt-in para el producto).

#### List

`m3-list` + `m3-list--segmented` para la lista Expressive 1.5: 2 dp entre
segmentos, 4 en los bordes interiores y 16 en los extremos; hover, foco y
seleccionado pasan a 16, el seleccionado usa `secondary-container` y los
iconos bajan a 20. La selección se expresa con `role="radio"`/`aria-checked`
(single) o `role="checkbox"` (multiple); `behaviors/list.js` aporta roving,
flechas/Home/End y actualiza `aria-checked`/`aria-selected` al activar,
emitiendo `m3-list-select` con `{item, value, checked}`. Para arrastrar un
ítem, `.m3-list__item--dragging` o `--dragging` en la fila aplica la capa del
16 %. En Slider el arrastre también usa la capa del 16 % (`--state-dragged`).

#### Progress

Lineal con `<progress>` nativo; circular con un `<progress>` oculto (rol,
nombre y valor) más un anillo SVG decorativo. Roles y medidas configurables con
`--m3-progress-active-color`, `--m3-progress-track-color`,
`--m3-progress-stop-color`, `--m3-progress-inset` (4 px en el lineal),
`--m3-progress-height`, `--m3-progress-size`, `--m3-progress-thickness`,
`--m3-progress-value` y `--m3-progress-gradient-direction` (dirección derivada
de `dir`; para RTL usa `dir="rtl"`, no la sobrescribas a mano). El
stop es un círculo de 4 px visible en el lineal determinado (también wavy) y
oculto en indeterminado y circular. La variante `--wavy` es Expressive:

- Lineal: no cambia el marcado. En determinado, `attr()` tipado lee
  `value`/`max` y dibuja la pista tras el activo con el hueco de 4 dp y remates
  redondeados, tanto en plano como en wavy; si queda menos pista que el grosor
  los remates se comprimen para conservar el hueco y al 100 % no queda pista
  visible. Sin `attr()` el lineal plano
  mantiene el relleno nativo sobre la pista continua sin hueco y el wavy cae a
  una máscara sobre la pista completa. En la variante wavy la pista es recta y
  solo el activo se ondula, con una onda de 40 px (20 px en indeterminado),
  3 dp de amplitud y el grosor configurado; el alto total suma `2 × amplitud`
  (10 dp con 4 dp de grosor, 14 dp con 8 dp). En indeterminado la pista se
  parte alrededor del segmento activo con huecos de 4 dp. En RTL la máscara, el
  degradado de la pista y los centros de sus remates redondeados se invierten.
- Circular: la pista es un `<circle>` liso de radio 22 y el activo exige un
  `<path>` con la silueta ondulada en el `d` y `pathLength="100"` (el `d` no se
  puede definir en CSS con soporte fiable). La caja pasa a 48 dp, con 1,6 dp de
  amplitud y nueve ondas (≈ 14,2 dp; M3 publica 15 dp). El trazado está en
  `preview/progress.html`.

El contrato circular sigue siendo `--m3-progress-value` sincronizado con
`value`/`max`. En Chromium/WebKit el lineal determinado entra desde 0 al pasar
de indeterminado y, en lineal con `attr()` (plano y wavy), la pista anima con
la misma curva; Firefox no interpola el ancho del pseudo nativo y el cambio de
valor salta. En circular indeterminado la pista complementa al arco con los
huecos y gira con él. Sin `@property` el indeterminado lineal cae a un segmento
fijo que pulsa, con la pista partida en el mismo tramo. Sin `mask-image` el
wavy lineal pierde la onda y queda una barra plana; sin `attr()` tipado el
lineal plano pierde el hueco de 4 dp.

#### Formas

```html
<span class="m3-shape m3-shape--burst" aria-hidden="true"></span>
```

**Exactas (35)**: `m3-shape-exact` + `--<nombre>` (por ejemplo
`--cookie-9-sided`, `--soft-burst`, `--heart`). Se cargan aparte con
`src/shapes-exact.css` (61 kB) para no engordar el paquete base; son máscaras
SVG normalizadas que escalan sin perder las curvas y provienen de los 35
trazados de `androidx.graphics.shapes`. `--m3-shape-exact-size` y
`--m3-shape-exact-color`.

**Para morph (6)**: `m3-shape` + `--circle|square|diamond|triangle|hexagon|burst`,
seis siluetas de 48 vértices. Cambiar la clase en el mismo elemento interpola
el `clip-path` con `--md-sys-motion-spatial-default`; con
`prefers-reduced-motion` es instantáneo. Son decorativas: márcalas
`aria-hidden="true"` si no comunican estado.

#### Drag handle

`m3-drag-handle` dibuja el asa de 32 × 4 con radio 2, color
`on-surface-variant` y 22 dp arriba/abajo (`SheetDefaults.DragHandle` de
Compose). Es decorativa: `aria-hidden="true"`; si la conviertes en botón para
arrastrar, dale nombre y foco visible y resuelve el target de 48 × 48 en el
contenedor. Variables: `--m3-drag-handle-width|height|color|margin`. En
`forced-colors` pasa a `CanvasText`. El bottom sheet comparte la geometría y el
color y amplía su área táctil a 48 × 48. El arrastre
lee `--m3-bottom-sheet-drag-max-gap`, `--m3-bottom-sheet-drag-min-block-size` y
`--m3-bottom-sheet-drag-floor` (56 / 160 / 120 por defecto) al iniciar el gesto,
así que cada hoja puede fijar sus topes. Solo se aceptan valores en `px`; otras
unidades caen al valor por defecto.

#### Superficie

`m3-surface` + `--surface|lowest|low|container|high|highest`,
`--level-0…5` (tono + sombra de la escala), `--inverse`, `--outlined`,
`--shape-{none…full}` y `--pad-{none|sm|md|lg}`. Un rol explícito gana al tono
del nivel: `--low --level-2` es la combinación del menú.

#### Tipografía e iconos

`m3-type-{display|headline|title|body|label}-{large|medium|small}` y
`m3-type--emphasized`; la familia se publica por rol en
`--md-sys-typescale-<rol>-font` y la altura de línea se adapta por `:lang`.
Ejes variables: `--md-sys-typescale-axis-{grade,width,slant}` (GRAD
−200..150, wdth 25..151, slnt −10..0) y utilidades `m3-type-axis--grade-low|high`, `--width-narrow|wide` y
`--slanted`; el consumidor debe servir Roboto Flex con esos ejes.
Iconos: `m3-icon` + `--18|20|24|32|40|48`, `--filled`, `--rounded` y `--sharp`;
`--directional` espeja el icono bajo `[dir="rtl"]` (flechas de volver/avanzar).
El `GRAD` baja a −25 en modo oscuro y la baseline se compensa un 11,5 %.

#### Movimiento

`--md-sys-motion-spatial-{fast,default,slow}` y `effects-*` publican curvas
spring generadas desde damping/stiffness de Compose Material3 1.5. En
navegadores con `linear()` se usan las 12 curvas `--md-sys-motion-spring-*`; en
el resto se conserva el fallback `cubic-bezier`. Las duraciones de esos tokens
son tiempos de asentamiento con umbral 0,1 % (Compose usa 1 %), no pasos de la
escala de 16 duraciones. El generador reproducible está en
`scripts/generate-springs.mjs` (solo en el repositorio, no se publica en npm).

#### Densidad

```html
<html data-m3-density="-1">
  …
</html>
```

`data-m3-density="0|-1|-2|-3"` resta 4 px por paso a listas, text fields y
segmented buttons; también se puede poner en cualquier subárbol y volver a `0`
dentro. **Menús, snackbars y diálogos quedan excluidos** (M3 prohíbe densidad
en tareas de selección enfocada y componentes de alerta). Es opt-in: sin
atributo todo conserva su tamaño. La densidad local de un componente
(`.m3-segmented-button--density-1`) gana a la global, no cambia la tipografía
ni los iconos y los targets interactivos conservan al menos 48×48 px: las
filas de una línea y el text field se limitan a 48 px en los pasos más
densos, y segmented button compensa con `::after`. El espaciado de layout
(`--md-sys-layout-margin`, `--md-sys-layout-gap`) escala con
`--md-sys-layout-density-factor` (0,5 × `--m3-density-offset`). M3 no publica
una densidad global: es una adaptación web declarada.

</details>

### Overlays

<details>
<summary><strong>Tooltip</strong></summary>

`m3-tooltip` simple o `--rich`; `--arrow` añade el caret de 16 × 8 (base ×
alto) con el color del contenedor. La variante rica conserva
`surface-container`; el simple, `inverse-surface`. Con el behavior, un toque
corto abre la burbuja en táctil y se cierra al tocarla otra vez, al tocar fuera
o con `Esc`; el ratón y el teclado mantienen `:hover` y `:focus-visible`.

**Etiquetas al 200 %:** cuando el texto crece y el destino de App bar,
Navigation bar, Navigation rail o Tabs queda justo, conserva el nombre
accesible y añade un tooltip con la etiqueta completa:

```html
<span class="m3-tooltip-anchor">
  <button class="m3-icon-button" type="button" aria-label="Buscar"
          aria-describedby="tip-buscar">
    <span class="m3-icon" aria-hidden="true">search</span>
  </button>
  <span class="m3-tooltip m3-tooltip--top" role="tooltip" id="tip-buscar">Buscar</span>
</span>
```

</details>

## Behaviors

Los módulos de `src/behaviors/` son opcionales. **Veintidós de ellos se
autoinicializan al importarse** (`tabs`, `menu`, `time-picker` y `time-scroll`
no). Para inicializar a mano:

```js
globalThis.__M3_MANUAL_INIT__ = true; // antes de importar el módulo
const { initAllMenus } = await import("@gustavogalveza/design-system/src/behaviors/menu.js");
initAllMenus(document.querySelector("#mi-zona"));
```

El diálogo con scroll necesita `behaviors/dialog.js` (se autoinicializa) para
que el cuerpo sea alcanzable con teclado en WebKit; el CSS solo no lo resuelve.
El modal del date picker usa `<dialog>` nativo con `showModal()` y `::backdrop`
transparente (conserva el scrim interior); un `<div data-date-picker-modal>`
sigue funcionando como fallback.

### Tipos

El paquete incluye las declaraciones de los veintiséis módulos públicos
(más `_shared.d.ts`), así que en TypeScript hay autocompletado y
comprobación de opciones y eventos sin escribir nada:

```ts
import { initTabs } from "@gustavogalveza/design-system/src/behaviors/tabs.js";
import type { TabsOptions } from "@gustavogalveza/design-system/src/behaviors/tabs.js";

const options: TabsOptions = { activation: "automatic" };
initTabs(document.body, options);
```

Una opción que no exista falla en compilación (`TS2322`); el runtime es el
mismo JavaScript de siempre.

## Compatibilidad, accesibilidad y límites

El CSS usa características recientes. En navegadores antiguos **no da error**:
se degrada en silencio, así que conviene saber qué se pierde.

| Característica | Uso | Sin soporte |
|---|---|---|
| `color-mix()` | 77 archivos | Colores de estado y deshabilitados quedan planos |
| `:has()` | 40 archivos | Estados que dependen del contenido no se aplican |
| `dvh` | 21 archivos | Alturas de hojas y pickers con la barra móvil |
| `@starting-style` | 11 archivos | Sin animación de entrada |
| `text-wrap: balance` | 13 archivos | Títulos sin balanceo |
| `position-area` | 3 archivos | Menús y desplegables centrados por el navegador |
| `mask-image` con SVG | Wavy progress | La onda del activo desaparece y queda una barra plana |
| `attr()` tipado | Lineal determinado (plano y wavy) | Sin hueco de 4 dp ni remates redondeados: el plano conserva el relleno nativo sobre la pista continua y el wavy cae a la máscara sobre la pista completa |
| `@property` | Animación indeterminada y fase wavy | Los segmentos y la fase de onda no interpolan |
| `:modal`, `container-type`, `interpolate-size` | 3 / 1 / 1 | Sin bloqueo de fondo, sin escalado por columna, sin animación de ancho |

Probado en navegador real (Chrome/Edge 158) y, de forma automatizada, en
Chromium, Firefox y WebKit (Playwright 1.66). Las demás líneas son la versión
mínima que soporta todas las características de la tabla: **Safari 18+,
Firefox 128+**.

### Alto contraste

`src/contrast.css` se importa al final del paquete y responde a
`prefers-contrast: more`: sube a **≥7:1** los textos secundarios y
deshabilitados, los rellenos `primary`/`secondary`/`tertiary`/`error` y el
texto de sus contenedores (medido 7,18–7,87:1 en claro y oscuro con la
paleta por defecto; un `[data-theme]` propio conserva sus roles), refuerza el
foco a 4 px y añade borde a las superficies que solo se separaban por tono. El
nivel estándar no se altera sin la preferencia. Con `forced-colors: active`
usa `Highlight`, `CanvasText` y bordes del sistema
(incluidas las formas y el loading). Si cargas CSS de componentes por separado,
enlaza `contrast.css` después de ellos.

### Límites geométricos

Tres límites son **geométricos**, no defectos de implementación:

| Límite | Por qué |
|---|---|
| Etiqueta de navigation bar de 65 px en una celda de 64 | 5 destinos en 320 px; se acepta la segunda línea |
| Tooltip sin volteo en CSS puro | No hay forma de medir el viewport desde una hoja de estilos; el behavior lo resuelve |
| Menú alineado con el `direction` del documento | `position-area` no refleja el `direction` del propio menú |

El calendario y el dial del time picker ya no son límites: la rejilla mantiene
328 px mínimos (día de 40 con `::after` de 48) y la esfera 220 px con números de
al menos 44; si la tarjeta es más estrecha, el panel o la vista scrollean en
horizontal.

Hay además una decisión de guía aceptada (rol de Segmented button). Su detalle está
documentado en la guía interna del componente y no afecta al uso.

### Decisiones y alcance

- **Sin runtime obligatorio**: todo el CSS funciona sin JavaScript. Los módulos
  de `src/behaviors/` son mejoras progresivas (teclado, foco, posición) y su
  JSDoc indica qué se pierde sin ellos.
- **Sin framework**: no hay componentes de React, Solid, Svelte ni Vue; el
  contrato es HTML nativo + clases `m3-*`.
- **Tema propio**: incluye la paleta `violeta` (`[data-theme="violeta"]`); el
  consumidor puede sustituirla declarando todos los roles con sus propios
  `--md-sys-color-*`. Los overrides de color se limitan a la paleta por defecto
  y `data-theme`/`data-mode` deben ir en el mismo elemento: el modo redeclara la
  paleta del paquete.
- **Roles legacy**: `background`, `on-background`, `surface-variant` y
  `surface-tint` se conservan por compatibilidad con M2. La UI nueva usa
  `surface`, `on-surface` y los `surface-container-*`.
- **Bottom app bar**: implementada con FAB al final o centrado y ocultación
  opt-in al hacer scroll con `behaviors/bottom-app-bar.js` (`--scroll-hide` +
  `data-m3-bottom-app-bar-scroll`). Tampoco replica el cradle/notch de Android;
  el FAB se coloca dentro de la barra.
- **Señales de estado**: Button no elevado, Tabs, Menu y Chip comunican el hover
  con la capa de estado al 8 % (una sola señal); List y Card añaden además un
  cambio de radio o elevación. Button/Tabs/Split cambian la forma al pulsar;
  se acepta la capa como señal suficiente en hover para esos cuatro
  componentes.
- **Extensiones fuera de M3**: Tabs acepta `disabled`/`aria-disabled` como
  extensión del paquete (el behavior y el CSS excluyen esos tabs del foco y del
  hover; M3 no define tabs deshabilitadas) y FAB conserva un fallback visual
  `:disabled` documentado; M3 pide retirar el FAB cuando la acción no está
  disponible.
- **Guías internas y evidencia bruta de auditoría**: no se publican en el
  repositorio; `CONFORMANCE.md` resume las conclusiones públicas y el contrato
  es este README y el `CHANGELOG.md`.
- **Sin guías por componente**: este README es el contrato. El paquete incluye
  el código y las variables de cada componente documentadas en su CSS; las
  demos viven en el repositorio.
- **Deshabilitados**: el 38 % de M3 deja 3,06:1 en oscuro y 2,13:1 en claro en
  el anillo/punto del radio sobre `surface`; el botón deshabilitado mide
  3,03:1/2,06:1 sobre su contenedor al 10 %. WCAG 1.4.3 excluye los
  componentes inactivos; `prefers-contrast: more` los sube a `on-surface`
  pleno (≥7:1).
- **Controles pequeños**: switch y radio animan el color con `effects-fast`
  (150 ms) para no desincronizarse del pomo o del transform; el resto de
  controles de selección usa `effects-default` (230 ms con spring; 200 ms de
  fallback). Es una excepción documentada, no un token nuevo.
- **Tracking**: tres roles difieren ±0,05 px de la tabla del kit por el paso de
  px a `em`; el redondeo es intencional y no se cambia a ciegas.
- **`corner-full` 999 px**: el concepto M3 es “full”; 999 evita el recorte de
  Safari en cápsulas y hojas.
- **Elevación en XR/diálogos**: un `surface` con `--level-5` no debe superar
  la elevación de un diálogo contenedor; usa niveles 0–4 dentro de un modal y
  reserva el nivel 5 para superficies de primer plano fuera de él.
- **Movimiento por distancia**: elige `spatial-fast` para cambios pequeños,
  `spatial-default` para distancias medias y `spatial-slow` para grandes; los
  springs de efectos (`effects-*`) cubren color y opacidad.

## Desarrollo

La demo se sirve con cualquier servidor estático (por ejemplo
`python3 -m http.server 8091` desde la raíz): `preview.html` es el índice,
`gallery.html` la galería list-detail y `preview/<componente>.html` la demo
completa de cada componente.

```bash
npm test            # unitarios (node:test)
npm run lint:js     # ESLint
npm run lint:css    # Stylelint
npm run validate:html
npm run size        # presupuestos de CSS, JS y tarball
npm run test:ci     # Playwright: Chromium, Firefox y WebKit
```

- **495** pruebas unitarias · **635** en `test:ci` (4 omitidos) · **284** de
  comportamiento en Chromium + **15** capturas en `test:visual` (299 en total).
- Playwright 1.66; `validate:html`, `lint:css` y la suite visual requieren
  Node 22.22+. El paquete CSS sigue funcionando en Node 18.
- CI no compara píxeles: las 15 capturas de `chromium-visual` son una puerta
  local. El detalle de la suite, las puertas de calidad, el empaquetado y el
  proceso de publicación están en [CONTRIBUTING.md](./CONTRIBUTING.md); la
  evidencia y los límites frente a M3, en [CONFORMANCE.md](./CONFORMANCE.md).

## Licencia

El código es original y se distribuye bajo **MIT**, salvo
`src/shapes-exact.css` y las siluetas del loading, que son **Apache-2.0** (ver
`NOTICE` y `LICENSE-APACHE`). Las fuentes de la demo (Roboto Flex, Roboto Mono
y Material Symbols) son Apache-2.0 y viven en `preview/fonts/`; no forman parte
del paquete npm.

Seguridad: consulta [`SECURITY.md`](./SECURITY.md). Conducta:
[`CODE_OF_CONDUCT.md`](./CODE_OF_CONDUCT.md). Contribuciones:
[`CONTRIBUTING.md`](./CONTRIBUTING.md).
