# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/)
y versionado [SemVer](https://semver.org/lang/es/).

## Unreleased

### Cambiado

- Visuales del README regenerados con las previews refinadas y mayor calidad:
  GIF a 900 px y 20 fps (`gifski --quality 80`) y WebP a 2400 × 1600 (2×,
  `cwebp -q 88 -sharp_yuv`); `scripts/capture-readme.mjs` concentra los
  parámetros de salida.

## 0.24.0 — 2026-12-18

### Añadido

- Refinamiento M3 Expressive de los 37 componentes (21 grupos) según las guías
  de `design-system-docs/components/`:
  - **App bars y Search**: baseline medium/large (112/152 px), variantes
    filled/tonal/wide, search app bar y `--contained`/`--docked --contained`,
    elevación opt-in, foco propio, anuncio de resultados con `role="status"` y
    colapso con pestillo y `--scrolled` automático.
  - **Menús**: variante vibrant, huecos de grupos de 6 px, morph de forma
    16→12, estado activo/abierto, `menuVerticalPlacement()`, registro con
    `WeakRef` y recolocación al hacer scroll o redimensionar.
  - **Time pickers y Scroll fields**: geometría Expressive por defecto
    (304/12/256, campos 100×120, opciones 52), estados de error en campo y
    periodo con `aria-describedby`, etiquetas «de 12/60», conmutador
    scroll↔input y `scroll` forzado sin bloque input.
  - **Date pickers**: vistas 4/5/6 filas, menús de mes/año y rejilla de años
    con teclado 2D, semana según locale, modal date input localizado (es/en/ar)
    con formatos dmy/mdy/ymd, pantalla completa compacta relativa al diálogo,
    refresco de «hoy» y `destroy()`/reinit sin duplicados.
  - **Navigation drawer y Rail**: variante dismissal opt-in con `inert`,
    badges, swipe táctil con umbral/RTL, modal aislado con opt-out
    `isolateBackground`, rail expandido con contenido a 36 px y
    `--hide-collapsed` animado sin compresión, `Escape` externo y precedencia
    `aria-labelledby` > `aria-label`.
  - **Toolbars**: selección tonal standard/vibrant, token de radio,
    `--narrow` derivado del inset real, `--xs`, overflow medido y
    reconstruido con `ResizeObserver` y limpieza en `destroy()`.
  - **Buttons e Icon buttons**: outlined XL a 3 px, hooks de color, toggle
    automático `FILL 0/1` (y `--no-fill`), spring de forma 0,9/1400 y estados
    completos.
  - **Chips y Badges**: geometría/radios morph, check 30 px, media 24×24,
    multiacción `.m3-chip-multi` con targets de 48 y disabled de avatar/media,
    badges sin recorte con tokens y anclaje lógico.
  - **Text fields**: preset `.m3-field--expressive`, `__prefix`/`__suffix`,
    `--auto-grow`/`--fixed-height`, error filled con contraste ≥4,5:1,
    `forced-colors` con padding preservado y alineación de label-above.
  - **Sliders**: radios por talla, icono insertado con container queries,
    marcas `--m3-slider-stops` heredadas, rango con cruce/`step="any"`/RTL,
    `change` en salto de teclado y behavior opt-in `slider.js`.
  - **Navigation bar y Bottom app bar**: geometría flexible 64/80 px, pistas
    horizontales centradas de hasta 120 px, truncado y badge, foco/contraste,
    behaviors `navigation-bar.js` (flechas/Home/End/RTL/scroll) y
    `bottom-app-bar.js` (`--scroll-hide` con `data-m3-bottom-app-bar-scroll`).
  - **Tabs**: indicador primario mínimo 24 px centrado real, badge en línea,
    secundario de 2 px, alturas 48/64, tablists anidados independientes y
    swipe táctil opt-in en paneles propios.
  - **Cards y Lists**: outlined con foco/divisores opt-in, `--responsive`,
    transiciones solo de `box-shadow`/`opacity`, gap 12 px, avatar 40 px,
    baseline sin radios 16, expand con `surface-container`, roving opt-in con
    `MutationObserver` y reduced-motion.
  - **Bottom sheets, Side sheets y Drag handle**: handle 48×48, barra 32×4,
    swipe-to-dismiss desde replegada con continuidad, `inert` compartido con
    refcount, side sheet `--detached` con margen 16/radio 16/salida completa y
    RTL.
  - **Dialogs**: reservas derivadas de márgenes, surface→surface-container con
    `data-m3-dialog-scrolled`, separadores e iconos M3, posicionamiento
    `--position-*` longhand, `role="region"` con `tabindex` accesible y foco
    nativo.
  - **Snackbar, Tooltips y Divider**: snackbar con cola/pausa/Esc/Alt+G/foco,
    `replace()`, contrastes de `prefers-contrast`/`forced-colors`; tooltips
    40–320 px/3 líneas con clamp, rich interactivo y persistente con
    `data-m3-tooltip-open`, ajuste cuantizado a 8 px; divider `--spaced`.
  - **Checkbox, Radio y Switch**: capas/foco `secondary`, `prefers-contrast`,
    ripple con teclado, `--m3-checkbox-icon`, switch `--with-icons` y
    tipografía que respeta utilidades y `--m3-type-line-scale`.
  - **Carousel**: pequeño dinámico, pie «Ver todo», snap configurable,
    full-screen vertical con parallax, clic de puntos con `scrollTo` sin mover
    la página, flechas y descripción «1 de N» con `destroy()`.
  - **Loading indicator y Progress**: caja 24–240 px con ratio 38/48, panel y
    botón embebido decorativo; lineal/circular con `min-inline-size: 0`, RTL y
    demo wavy de 8 dp.
  - **Button groups, Segmented buttons y Split button**: connected cuadrado,
    targets, roving por defecto con flechas/Home/End/RTL, `MutationObserver`,
    `data-auto-lines`/overflow sincronizado, foco inicial M3 y `aria-disabled`
    estilado, split con `min-inline-size: 48px`, morph de foco y elevación
    1→2.
  - **FAB, Extended FAB y FAB menu**: `forced-colors` y deshabilitados,
    icono `--mirror` en RTL, menú con título title-medium, cierre `aria-disabled`,
    `initialFocus`, safe areas, alto disponible con volteo/scroll, oculto sin
    tope 0 y `destroy()`.
- Behaviors `navigation-bar.js`, `bottom-app-bar.js` y `slider.js` (26 módulos
  públicos, 22 con auto-init); declaraciones de 26 módulos públicos.
- Preview de la portada actualizada a 26 behaviors.

### Cambiado

- Presupuestos de tamaño revisados tras el refinamiento, con ~3–7 % de margen
  sobre lo medido: CSS ≤ 240 KiB gzip, JS ≤ 116 KiB, tarball npm ≤ 450 KiB y
  tamaño desempaquetado ≤ 1,75 MiB (`scripts/size-budget.mjs`).
- Snapshots `chromium-visual` regenerados para los cambios de CSS/previews.
- `tests/visual/tooltip-touch.spec.mjs` espera a que el scroll suave termine
  antes de calcular el objetivo del toque.
- Las pruebas DOM de `npm test` omiten sus casos con Chromium si Playwright no
  tiene navegador instalado (`tests/_chromium-test.mjs`); el job unitario de CI
  instala Chromium para ejecutarlas.

### Corregido

- Correcciones de integración: icono `attach_file` fuera del subset sustituido
  por `folder` en Split button; apilado de tooltips ricos a 34rem para evitar
  overflow a 481–505 px; pausa de Snackbar con `focusInside` recalibrado en
  `_present()`; lectura de estilos en `tabs-m3.dom.test.mjs` con sondeo hasta
  que se aplica `reduced-motion`/`forced-colors`.
- Revisión adversarial final (2026-12-18):
  - App bar: `measureExpanded()` restaura `--m3-app-bar-collapse` y
    `--m3-app-bar-title-alpha`; el modo `--collapse` sincroniza `--scrolled`
    y `destroy()` lo restaura; header `--with-search` inicializado.
  - Date picker: `closeOnSelect` confirma/cierra también al pulsar la fecha ya
    seleccionada; la entrada manual actualiza el roving (`tabindex`) y al
    volver al calendario enfoca la fecha introducida.
  - Time picker: flechas/Home/End en AM/PM cambian el periodo y mueven foco;
    tras `autoAdvance` con puntero el foco pasa al minuto activo.
  - Overlays: `inertBackground` no inertiza `<dialog>`, popovers nativos ni
    `.m3-snackbar-region`; pila compartida de capas (`pushLayer`/`popLayer`/
    `isTopLayer`) para que Escape/Tab atiendan solo la capa superior; drawers y
    rail usan el helper `inert` con contador; bottom sheet nacida abierta
    enfoca su primer elemento; Snackbar con foco no propaga Escape a la hoja;
    rail `destroy()` restaura `--expanded` inicial; FAB menu atiende Escape en
    fase de captura y cierra solo el menú sobre una hoja.
  - Button group: overflow mide anchos intrínsecos (sin encoger ni partir
    etiquetas) antes de repartir a 330 px.
  - Menús: `destroy()` restaura `aria-controls`, `aria-haspopup`,
    `aria-expanded`, `role`, `popover`, `hidden` e `id` generado.
  - Sliders: arrastrar/pulsar la pista emite un único `change` al soltar; en
    el tope del rango Space+flecha no emite eventos si el valor no cambia; la
    burbuja crece con el texto al 200 % sin desbordar la píldora.
  - Navigation bar: `--m3-navigation-bar-horizontal-label-line` pasa a
    `max(20px, 1.25rem)` para no recortar glifos al 200 %.
  - Chips: el objetivo principal de multiacción termina donde empieza el de la
    acción (sin solape de `::after`). Text fields: la etiqueta asociada recupera
    `pointer-events: auto` y enfoca el campo al pulsarla.
  - Tabs: `destroy()` restaura el `tabindex` original del roving.
  - `init*` aceptan el propio elemento como ámbito: `initBottomSheets`,
    `initSideSheets`, `initAllSnackbars`, `initCarousels`, `initFabMenus`,
    `initNavigationDrawers`, `initSearch` e `initAllSearches` (formulario).
  - Toolbar ignora flechas/Home/End con Alt/Ctrl/Meta.
  - Tipos: nuevo `snackbar.d.ts`, declaraciones de `inert`/capas en
    `_shared.d.ts` y `trigger`/`list` como `HTMLElement` en `fab-menu.d.ts`.
  - Docs: CONFORMANCE conserva la fecha de la release `0.23.0`, se actualizan
    afirmaciones obsoletas de README/CONFORMANCE/CONTRIBUTING y guías
    (toolbars/FAB, snackbar, chips, slider, navigation bar, text fields,
    sheets, tabs, time picker, app bar) y la referencia de línea de
    `foundations/designing/flow.md`.
  - Segunda ronda adversaria previa al merge: slider de rango solo responde
    dentro de `.m3-slider__range` y respeta `:disabled` de `fieldset`;
    `isTopLayer` ignora `<dialog>`/popover que contiene al menú y prioriza el
    top layer enfocado (dos modales apilados); button-group/segmented ignoran
    Alt/Ctrl/Meta; `ButtonGroup.destroy()` idempotente; `fab-menu:select`
    excluye iconos `aria-hidden`; listas segmentadas excluyen deshabilitados
    del roving y del clic; la trampa de Tab recorre los controles de la
    snackbar enfocada y vuelve a la capa modal; `snackbar.d.ts` declara
    `interface Snackbar`; `navigation-bar` conserva `scrollLeft` al
    reseleccionar y ambas barras nacen con foco pineado (incluido ShadowRoot);
    tabs resuelve paneles en `ShadowRoot`; `disabled` observa el ámbito
    recibido; date picker fallback coordina la pila de overlays; time picker
    enfoca la columna activa y sincroniza el input enfocado; time scroll
    restaura atributos declarativos; drawer dismissible respeta
    `restoreFocus:false` y retira el foco del panel cerrado; el buscador no
    anuncia «Sin resultados» al abrir; `slider.d.ts` usa `SliderStepInput`;
    preview del tooltip cierra la burbuja; `CHANGELOG` corrige atributo de
    bottom app bar y recuento de declaraciones.

### Verificación

- `npm test` → 495/495; `npm run test:ci` → 631 pasan, 4 omitidos (635);
  `npm run test:visual` → 15 capturas + 284 Chromium (299); `lint:js`,
  `lint:css`, `validate:html` (9 warnings) y `size` (CSS 224,1/240 KiB ·
  JS 113,5/116 KiB · npm 439,1/450 KiB · 1701,9/1792 KiB · 113 ficheros) en
  verde; guías de `design-system-docs/components/` sincronizadas.

## 0.23.0 — 2026-12-17

### Añadido

- Progress indicator: variables de color `--m3-progress-active-color`,
  `--m3-progress-track-color` y `--m3-progress-stop-color`, inset lineal
  `--m3-progress-inset` (4 px) y alto `--m3-progress-height`; el stop mide
  siempre 4 px. Preview con botón que embebe un circular sin pista y wavy
  lineal de 8 dp.

### Corregido

- Progress indicator lineal: con `attr()` tipado el lineal determinado (plano y
  wavy) separa activo y pista con el hueco de 4 dp y dibuja la pista con remates
  redondeados que se comprimen cuando queda menos pista que el grosor (al 100 %
  no queda pista visible); la pista acompaña la transición de valor en
  Chromium/WebKit y se refleja en RTL. Sin `attr()` el lineal plano mantiene el
  fallback nativo sin hueco y el wavy la máscara sobre la pista completa.
  `--m3-progress-height` gobierna también el alto de la pista plana con
  `attr()`, la dirección del degradado determinado se deriva de `dir` (la
  variable pública de dirección solo afecta la máscara), el bucle circular
  indeterminado cierra sin salto de fase y el `<progress>` embebido en un botón
  va decorativo para no duplicar su nombre accesible.
- Progress indicator wavy: la pista lineal queda recta y el anillo circular liso;
  solo el indicador activo se ondula. El wavy lineal crece a 10/14 px según el
  grosor, el stop vuelve a mostrarse en determinado (oculto en indeterminado) y
  la pista se parte alrededor del segmento activo con huecos de 4 px. En
  navegadores con `attr()` tipado el lineal determinado dibuja la pista recta
  tras el activo con el hueco de 4 px; sin soporte mantiene el fallback de
  máscara. El circular wavy usa `<circle>` liso en la pista y `<path>` ondulado
  en el activo, con el hueco calculado sobre el viewBox de 48. La máscara
  indeterminada y la pista wavy se reflejan en RTL, la fase de onda interpola
  en Firefox con keyframes literales, el hueco circular parte del radio real
  r=22 y la amplitud wavy queda fija en 3 px (sin variable). El arco circular
  usa longitudes en px para no perderse en Firefox; en wavy lineal con `attr()`
  la pista acompaña la transición del activo en Chromium/WebKit; el
  indeterminado mantiene un segmento estático visible sin `@property` o sin
  animación y no deja muesca al entrar/salir del borde; sin `@property` el
  segmento pulsa sobre la reserva estática. El wavy lineal respeta `max` en
  `(0,1)` y el paso indeterminado→determinado anima activo y pista desde 0 en
  Chromium/WebKit (Firefox salta al valor); en `forced-colors` el botón
  embebido conserva la pista transparente. El arco circular se desvanece al
  retroceder a 0 y sin `@property` las ondas wavy quedan estáticas (el
  indeterminado pulsa sobre la pista partida). Firefox no interpola el ancho de
  `::-moz-progress-bar` (limitación documentada). En circular indeterminado la
  pista lisa complementa al arco con los huecos y gira con él, sin quedar debajo
  de la onda.
- Demo móvil: las cáscaras con navigation drawer o rail apilan su contenido
  sin que el panel o el cuerpo con `block-size: 100%` se estiren sobre la
  otra línea; el rail expandido mantiene el cuerpo dentro de la cáscara entre
  481 y 640 px. `tests/visual/demo-audit.spec.mjs` cubre de 320 a 640 px,
  incluidos los bordes 480/481 y el siguiente bloque sin superponerse.

### Verificación

- `npm test` → 175/175; `npm run test:ci` → 631 pasan, 4 omitidos (635);
  `npm run test:visual` → 15 capturas + 284 Chromium (299); `lint:js`,
  `lint:css`, `validate:html` (9 warnings) y `size` (CSS 195,7/200 KiB ·
  JS 83,1/84 KiB · npm 371,1/400 KiB · 106 ficheros) en verde; capturas de
  `visual.spec.mjs` actualizadas solo en la zona de progress.

## 0.22.0 — 2026-12-17

### Añadido

- Time picker: etiquetas accesibles configurables mediante la opción
  `labels` (tipo exportado `TimePickerLabels`, con alias kebab-case en
  runtime) y atributos `data-label-*` por raíz; `initTimeScroll` acepta
  `labels` para hora y minuto y conserva las etiquetas existentes cuando no
  se sobrescriben.

### Corregido

- Demo `/preview`: revisión de las 48 vistas con correcciones de geometría,
  estados y contenido M3 Expressive. `canonical` mantiene altura en supporting
  pane compacto; `motion` conserva las cajas dentro del track en LTR/RTL y
  reinicia con Repetir/Standard; `drag-handle` redondea la hoja; `density`
  conecta segmented y acota field/select; `time-picker` refluye a 200 %,
  revierte al cancelar, expone ARIA del modal y acepta etiquetas localizadas.
- Shell y demos: TOC alineado y compacto horizontal, topbar medido con
  `ResizeObserver`, safe areas en contenido y galería, `viewport-fit=cover` en
  las 48 páginas, portada con rutas accesibles en footer y galería con título
  sin truncar y targets de 48. `tabs` centra la pestaña inicial, `menu` resuelve
  Escape por foco y evita el auto-open desalineado, drawer y hojas nacen con
  foco correcto, y las maquetas estáticas de hojas quedan `inert`.
- Componentes: foco tonal de field en `primary`, progress wavy lineal animado,
  tooltip con ancho mínimo 40 y centrado RTL en bordes, carousel full-screen
  sin gap, toolbar vertical flotante 64×168 y anillo de navigation bar interior.
- Documentación: CONFORMANCE acota loading indicator indeterminado y la fase
  estática del wavy circular; demos y guías alineadas con targets, elevaciones y
  copy vigentes.

### Verificación

- `npm test` → 172/172; `npm run test:ci` → 628 pasan, 4 omitidos (632);
  `npm run test:visual` → 15 capturas + 283 Chromium (298); `validate:html`
  (9 warnings) y `size` (CSS 192,4/200 KiB · JS 83,1/84 KiB · npm 364,9/400 KiB
  · 106 ficheros) en verde; captura `tp-dial-320.png` regenerada.

## 0.21.0 — 2026-12-16

### Corregido

- Densidad global `data-m3-density`: menús, snackbars y diálogos quedan
  excluidos; las filas de lista y el text field limitan su altura a 48 px con
  `max(48px, …)` en los pasos densos y segmented button conserva su target
  48×48 con `::after`.
- `--md-sys-layout-margin` y `--md-sys-layout-gap` consumen
  `--m3-density-offset` a través de `--md-sys-layout-density-factor` (0,5) con
  suelo 0; `.m3-grid`, `.m3-title-ruler`, `.m3-rail-region`,
  `.m3-pane-spacer` y `.m3-pane-resizer` heredan el ajuste.
- Time picker `--vibrant`: se retira `order: -1`; las acciones van antes de la
  cabecera y las vistas en el markup para que orden visual y DOM coincidan.
- Targets con puntero fino: chip y acciones de Dialog/Date picker amplían su
  `::after` a 44 px (`pointer: fine`) y mantienen 48 con `pointer: coarse`.
- Split button: el toggle usa `--state-pressed` (10 %) en `:active`.
- Previews: portada con rejilla de cifras 2/4 y formas del hero propias;
  toggle de tema accesible en la galería compacta; código y literales técnicos
  en orden lógico LTR dentro de documentos RTL; propagación de `dir` al iframe
  embebido.

### Añadido

- Alias `--md-comp-<componente>-<rol>` en button, field, chip, icon-button,
  dialog y tabs, documentados junto a `--m3-*` como contrato estable.
- `pane-resize.js`: opciones `snap` (360/412/50 % al soltar, umbral 24 px),
  `persist` (`localStorage` opt-in o `data-m3-pane-persist`), `flexible` con
  `flex-basis` en split-pane y `min: 0` para colapso completo.
- Todos los componentes migrados a `--space-*` (test global); `gallery.html`
  consume `--md-sys-layout-margin`, `--md-sys-layout-gap` y
  `--md-sys-layout-pane-fixed`.
- P3: `behaviors/segmented-button.js` (+ `.d.ts`) añade roving tabindex,
  flechas (RTL), Home/End y sigue la parada al foco/click sin tocar
  `aria-pressed`; 23 behaviors en portada.
- P3 layout: `--md-sys-layout-supporting-pane: 360px` y
  `.m3-pane--supporting`; `.m3-panes--rail-compensated` (spacer centrado en la
  ventana); `.m3-pane--floating` no modal; `.m3-bar-ruler` con safe areas y
  `.m3-content-ruler`; `side-sheet.css` deriva su tope de
  `--md-sys-layout-side-sheet-max`; ejemplo adaptativo en
  `preview/canonical.html#adaptativa`.
- P3 targets: el calendario reserva 328 px mínimos y scrollea en horizontal por
  debajo; la esfera del time picker mantiene 220 px con números de 44 px y
  scroll interno en tarjetas menores.
- P3 Tabs: segunda señal de forma al pulsar (`:active::before` con radio
  pequeño) además de la capa del 10 %.
- README: flujo de generación tonal con Material Theme Builder /
  material-color-utilities, tabla de pares mínimos ≥4.5:1, formato CSS como
  único soportado, tabla de datos con List + Checkbox, contrato de swipe/arrastre,
  señales de estado aceptadas y extensiones `disabled` de Tabs/FAB.
- Rediseño del área `/preview` con Material 3 Expressive: portada, galería y
  45 previews con shell compartido (`preview/preview.css`,
  `preview/landing.css`, `preview/gallery.css`, `preview/preview-shell.js`),
  tema persistente, índice «En esta página», modo embebido `?embed=1` para la
  galería y fixture aislado en `preview/visual.html`. Lint de `preview/` y
  cobertura en `tests/preview-shell.test.mjs`,
  `tests/visual/preview-redesign.spec.mjs` y `tests/visual/a11y-light.spec.mjs`.

### Verificación

- `npm test` → 171/171; `npm run test:ci` → 598 pasan, 4 omitidos (602);
  `npm run test:visual` → 15 capturas + 273 Chromium (288); lints,
  `validate:html` (9 warnings) y `size` (CSS 191,9/200 KiB · JS 81,2/84 KiB ·
  npm 361,6/400 KiB · 106 ficheros) en verde; `verificar-auditoria.py` y
  `verificar-traspaso.py` en 0 errores/ausentes.

### CI

- CI: Playwright en paralelo (`fullyParallel` y 4 workers en CI) con reflow y
  fuentes locales optimizados para no agotar el timeout; caché de navegadores
  por versión de Playwright y `cache: npm` también en Release.
- Release: `npm publish --ignore-scripts` evita ejecutar `release:check` dos
  veces.

## 0.20.0 — 2026-12-15

### Corregido

- Button conserva el padding vertical al 200 % del texto, amplía su target a
  44 px con puntero fino (48 con coarse), aísla la capa de estado con
  `z-index: -1` y alinea el pulsado al 10 % junto con Icon button y Dialog.
- Dialog apila las acciones a <360 px en el orden del DOM (sin
  `column-reverse`); Segmented button mantiene target 48×48 en densidad
  −1/−2/−3.
- Estados de arrastre: Slider usa `--state-dragged` (16 %), List y Chip
  publican `--dragging`; Card añade selección (`aria-selected`/`--selected`),
  translucidez al arrastrar (`--m3-card-dragged-opacity`) y clases opt-in
  `--drop-target`/`--drop-invalid`.
- `.m3-icon--directional` espeja iconos en RTL; App bar suma safe-area
  superior y lógica RTL; el skip-link usa propiedades lógicas.
- Bottom sheet: variante `.m3-bottom-sheet--detached` (16 px del borde,
  radio completo) para escritorio.
- Date picker modal migrado a `<dialog>` nativo con `showModal()`/`close()`,
  `cancel` y `::backdrop` transparente; mantiene el fallback `<div>` con
  `inert`/`aria-hidden`.

### Añadido

- Capa de paleta de referencia `src/palette.css` (`--md-ref-palette-*`,
  export `./palette.css`); `src/colors.css` importa la paleta y mantiene
  exactamente los mismos valores como alias `--md-sys-color-*` (jerarquía
  ref → sys → comp documentada en README).
- P3: hover de Tabs excluye deshabilitados; controles de Carousel se revelan
  al hover/foco en puntero fino (opt-in `--controls-pinned`); mensajes de
  snackbar de una línea sin punto final; README documenta ancho de campo,
  etiquetas al 200 %, elevación XR y movimiento por distancia.
- Tokens de breakpoint y layout (`--md-sys-breakpoint-*`,
  `--md-sys-layout-*`) y alineación de las media queries de ventana de
  `fab-menu` y `snackbar` con los umbrales M3.
- `src/components/layout.css`: `.m3-scaffold`, `.m3-panes`, `.m3-pane`,
  `.m3-pane--fixed`, `.m3-pane--flexible`, `.m3-pane-spacer`, `.m3-grid`,
  `.m3-title-ruler` y `.m3-rail-region`.
- Toolbar vertical `.m3-toolbar--vertical` (64 px) para el rail final; el
  behavior recorre con ↑/↓ cuando `aria-orientation="vertical"`. Los
  componentes de layout consumen `--space-*` en sus literales de escala.
- `behaviors/pane-resize.js` + `.d.ts`: asa accesible (`role="separator"`)
  con puntero, flechas, Home/End y Enter/Espacio; `.m3-pane-resizer` en
  `layout.css`. El presupuesto JS sube de 78 a 84 KiB gzip para cubrirlo.

### Verificación

- `npm test` → 147/147.
- `npm run test:ci` → 396 (180 Chromium + 81 Firefox + 135 WebKit).
- `npm run test:matrix` → 411 (15 capturas + 396).
- `npm run test:visual` → 195.
- `npm run size` → CSS 189,4/200 KiB · JS 78,5/84 KiB · npm 351,6/400 KiB
  · 104 ficheros.

## 0.19.3 — 2026-12-15

### Documentación

- README reestructurado: portada con badges (CI, npm, licencia), pitch,
  enlaces a demo y documentos, índice navegable y aviso legal único; contrato
  por familias plegado en `<details>`; límites, decisiones y alcance
  fusionados. Pasa de 887 a 855 líneas sin perder contrato ni cifras.
- Visuales del README: hero, 7 micro-GIFs y 4 WebP en `assets/readme/`
  (~1,3 MB, fuera del tarball npm) embebidos con URLs absolutas y alt text
  descriptivo. Se generan con `scripts/capture-readme.mjs` (Playwright +
  `ffmpeg`, `gifski` y `cwebp`).
- `CONTRIBUTING.md` recibe el detalle de suite, empaquetado y publicación
  (incluye regeneración de capturas, informes de axe y notas de `npm stage
  publish`).

### Verificación

- `npm test` → 116/116.
- `npm run test:ci` → 321.
- `npm run test:matrix` → 336.

## 0.19.2 — 2026-12-14

### Documentación

- CONFORMANCE: comparativa con kits web (MDC Web, Material Web, Angular
  Material/Mat Expressive y Compose), estados deshabilitados en la preview de
  bottom app bar y decisiones explícitas para springs WAAPI y colocación de
  menús al scroll. P3 documental cerrado.

## 0.19.1 — 2026-12-10

### Añadido

- Cobertura Firefox: split button, densidad, bottom app bar, menús con
  submenús, carousel y behavior-coverage se ejecutan también en Firefox.

### Corregido

- Menús: en Firefox el submenú compensa el `translate` del menú padre y
  queda alineado con el ítem, como en Chromium y WebKit (su anchor
  positioning mide contra la posición pre-translate).

### Verificación

- `npm test` → 116/116.
- `npm run test:visual` → 170 (15 capturas + 155 Chromium).
- `npm run test:ci` → 321.
- `npm run test:matrix` → 336.

## 0.19.0 — 2026-12-10

### Añadido

- Cobertura de behaviors: tests de overflow y roving de toolbar, flechas y
  modal del navigation rail (Escape y retorno de foco) y apertura/cierre del
  side sheet con foco. Chromium y WebKit.

### Corregido

- Carousel: el handler del carrusel exterior ya no repite el
  `scrollIntoView` del elemento anidado (el exterior puede moverse al
  revelarlo, que es necesario); `destroy()` deja de centrar al enfocar
  (tests).

### Cambiado

- Bottom sheet: los topes del arrastre se leen de
  `--m3-bottom-sheet-drag-max-gap`, `--m3-bottom-sheet-drag-min-block-size` y
  `--m3-bottom-sheet-drag-floor` (56/160/120 por defecto) al iniciar el gesto,
  y el máximo usa `visualViewport` cuando existe. Cada hoja puede ajustarlos.
- Presupuesto JS de 75 a 78 KiB: el carousel y los submenús dejaron el
  margen anterior en 37 B. `size` queda en 75,4/78 KiB, con holgura para
  la siguiente iteración.

### Verificación

- `npm test` → 116/116.
- `npm run test:visual` → 170 (15 capturas + 155 Chromium).
- `npm run test:ci` → 282.
- `npm run test:matrix` → 297.

## 0.18.0 — 2026-12-09

### Añadido

- Bottom app bar: `src/components/bottom-app-bar.css` con 80 de alto,
  acciones y FAB al final o centrado (`--center`, con grupo `--actions--end`),
  RTL y `safe-area-inset-bottom`. Sin la ocultación por scroll de Compose ni
  cradle/notch: el FAB vive dentro de la barra. Preview y tests en Chromium y
  WebKit.
- Densidad: escala global opt-in con `data-m3-density="0|-1|-2|-3"`
  (`src/density.css`), consumida por listas, menús, text fields y segmented
  buttons. Resta 4 px por paso, se puede resetear por subárbol, no toca
  tipografía/iconos y ningún target baja de 24 px. La densidad local de
  segmented gana a la global. Demo en `preview/density.html`.

### Corregido

- Demo (M-04): el ejemplo de tooltip rico abierto por CSS (`--open`) se salía
  del viewport en WebKit a 390 px porque su celda quedaba a la derecha del
  escenario. A ≤30rem las celdas se apilan y, hasta 600 px, el escenario deja
  de recortar en horizontal: la burbuja estática (`#tt-rico-open`) cabe entera
  de 320 a 600 px, incluida la banda 481–505. Solo afecta a la preview; el
  behavior ya recolocaba la burbuja en el uso real. Test en Chromium y WebKit
  a 320/360/390/430/480/481/490/500/505 y 600.
- Portada: la versión de respaldo sin JavaScript pasa a 0.17.1 y un test la
  contrasta con `package.json` para que no vuelva a quedarse atrás.
- Bottom sheet (O-01): el handle arrastra con captura de puntero y crecimiento
  de altura (el borde inferior queda anclado), snap por distancia o velocidad y
  supresión del clic posterior. Un gesto corto no cambia la altura; clic y
  Enter siguen alternando. Tests en Chromium, Firefox y WebKit.
- Split button: el desplegable comparte el borde final de la flecha (se abre
  hacia dentro del botón) y el giro/morph al abrir quedan cubiertos por tests
  en Chromium y WebKit. El ancho del menú no se anima: reflowaría las etiquetas
  y descuadraría la colocación; decisión documentada.
- Carousel: los puntos de posición marcan con `aria-current` el elemento con
  más superficie visible (sirve para hero, hero centrado y RTL) y lo restauran
  al destruir el behavior; la imagen lleva un parallax ligado al scroll
  (`animation-timeline: view(inline)`), invertido en RTL y apagado con
  movimiento reducido.
- Menús (D): submenús anidados con `aria-haspopup="menu"`, apertura con
  flecha hacia el final del eje (se refleja en RTL) o clic, cierre con la
  flecha contraria/Escape y devolución del foco; un solo submenú abierto por
  padre, cierre en cascada al cerrar el padre por fuera o al seleccionar, y
  caja acotada al viewport. Un ítem sin destino válido lanza en vez de
  secuestrar el menú padre. Posición al lado del ítem con anchor positioning y
  fallback. Tests en Chromium y WebKit.
- Navegación (C): tabs desplazables marcan con un fade el borde que tiene
  contenido pendiente (clases `m3-tabs--scroll-start/end` desde `tabs.js`);
  la navigation bar horizontal ya no hace scroll (decisión M-03): los
  destinos se encogen y las etiquetas largas se truncan. Tests a 320/390.
- Snackbar (O-02/O-06): `src/behaviors/snackbar.js` opcional con una sola
  visible, cola, timeout 4–10 s (5 s sin acción; las accionables no se cierran
  solas), pausa con puntero/foco, acción, cierre y `destroy`. Capas
  `--z-snackbar` (110) y `--z-tooltip` (120) dejan la snackbar sobre hojas y
  overlays; los menús `popover` siguen en el top layer y el tooltip queda
  arriba. Demo en vivo y tests en Chromium, Firefox y WebKit.

### Verificación

- `npm test` → 116/116.
- `npm run test:visual` → 162 (15 capturas + 147 Chromium).
- `npm run test:ci` → 263.
- `npm run test:matrix` → 278.

## 0.17.1 — 2026-12-08

Revisión móvil de 0.17.0 (M-01 y M-02).

### Corregido

- Tooltips (M-01): en un puntero táctil no hay `:hover` y el toque no marca
  `:focus-visible`, así que la burbuja solo se podía abrir con teclado. Ahora un
  toque corto en el anclaje la abre y otro toque en el anclaje, tocar fuera o
  `Esc` la cierran; el camino de ratón y teclado no cambia. Test táctil en
  Chromium y WebKit (dos toques, `Esc`, fuera y arrastre > 10 px).
- Demos (M-02): en el panel compacto del tema claro (`navigation-drawer`) y en
  el panel oscuro (`navigation-rail`) el contenido caía a una segunda fila que
  no cabía en la cáscara de altura fija y el texto quedaba sobre el fondo de la
  página (axe: 3,01:1 y 2,18:1 a 360/390 px). En móvil esos paneles crecen con
  el contenido y el texto permanece sobre su superficie. Test de geometría a
  320/390/430/600 px y axe móvil a 320–430 en Chromium y WebKit.

### Verificación

- `npm test` → 114/114.
- `npm run test:visual` → 118 (15 capturas + 103 Chromium).
- `npm run test:ci` → 171.
- `npm run test:matrix` → 186.

## 0.17.0 — 2026-12-07

Correcciones de la auditoría 0.15.1 (fases B y C).

### Cambiado

- Demo (F-03/F-04): las previews self-hostean Roboto Flex (variable, subconjunto
  latin), Roboto Mono (400, latin) y Material Symbols recortado a los 173 iconos
  usados (`preview/fonts/`, 466 KB / 455 KiB). Se eliminan `fonts.googleapis.com` y
  `gstatic`, se precargan las fuentes y el CLS baja a **0** (Lighthouse sobre
  la demo: 702 KiB, 0 peticiones externas, perf 0,97). El paquete npm sigue
  sin fuentes.
- `src/icons.css`: caja fija de `1em` en `.m3-icon` para que la ligadura no
  desplace el layout antes de cargar la fuente.
- `preview/fonts/fonts.css` incluye la clase `.material-symbols-outlined` que
  antes servía Google (la usaba el slider), para que los iconos se pinten como
  glifo y no como texto.
- `src/components/extended-fab.css`: la etiqueta colapsada usa
  `visibility: hidden` (axe en WebKit la medía como texto de bajo contraste
  aunque estuviera con opacidad 0). El nombre accesible del FAB colapsado debe
  ir en `aria-label`: la etiqueta ya no queda en el árbol.
- HTML/ARIA (F-13): `html-validate` en CI con reglas de estructura,
  referencias y accesibilidad (sin las de estilo). Se añaden `type` a 41
  botones y 32 inputs, submit oculto y `onsubmit` a 22 formularios de demo,
  `inert` al rail modal oculto, se ordenan los `figcaption` y se permite el
  nombre compartido de los checkbox. Los 9 usos de ARIA que la 1.2 marca como
  obsoletos quedan como aviso, no como error. Tests nuevos: el rail modal abre
  con foco (el `inert` va en el `<nav>`) y Enter no recarga los formularios.
  `validate:html` requiere Node 22.22+; el paquete CSS sigue en Node 18.
- Licencia (F-18): README aclara MIT salvo `src/shapes-exact.css` y las
  siluetas del loading (Apache-2.0, ver `NOTICE`); las fuentes de la demo son
  Apache-2.0 y no se publican.
- Reflow (F-16): `preview/reflow.css` (elementos que ceden, palabras que se
  parten, tabla con scroll solo por debajo de 40rem y shell del drawer/rail
  apilado; el side-sheet conserva su marco fijo) y test que recorre las 45
  páginas a 320 px con texto al 200 %: 0 desbordes (antes 26). La alineación de
  la barra, la tabla y el marco del side-sheet a tamaño normal se conservan;
  otro test comprueba que el drawer no colapsa el contenido.
- Empaquetado (F-09/F-21): alias `./components/*` y `./behaviors/*`,
  `npm run size` con presupuesto (CSS 182,9/200 KiB, JS 67,5/75 KiB, tarball
  ≈325/400 KiB) en CI y `release:check`, y decisión de no publicar `dist` ni
  tipos (CSS-only).
- Código (F-14): fuera 2 variables sin usar y 5 asignaciones inútiles; 20
  selectores duplicados fusionados. ESLint y Stylelint mínimos en CI
  (`lint:js`/`lint:css`), y test de que el icon-button mantiene FILL 1 por
  defecto y alterna con aria-pressed.
- Exactitud (F-11/F-12/F-20): documentados el 38 % de deshabilitados (3,06:1,
  exención WCAG 1.4.3), el tracking ±0,05 px y `corner-full` 999; 45 páginas.
- Gobernanza (F-15/F-10/F-17/F-19): `SECURITY.md` con reporte privado por
  GitHub Advisories, `CODE_OF_CONDUCT.md`, plantillas de issue/PR, Dependabot
  semanal y workflow visual manual (`workflow_dispatch`). Las guías internas y
  la evidencia siguen fuera del repo público; bottom app bar se documenta como
  no implementado.
- Rutas de fuentes relativas (funciona en subrutas, no solo en la raíz).
- Tests: ninguna preview carga fuentes de terceros, presupuesto de 500 KiB,
  navegador sin peticiones externas, CLS < 0,1 y medición de **todos** los
  iconos de las 45 páginas con canvas (un nombre fuera del subset falla).

### Verificación

- `npm test` → 114/114.
- `npm run test:visual` → 115 (15 capturas + 100 Chromium).
- `npm run test:ci` → 165.
- `npm run test:matrix` → 180.
- Lighthouse (demo publicada): 702 KiB, CLS 0, 0 peticiones externas, perf 0,97.

## 0.16.0 — 2026-12-06

Correcciones de la auditoría 0.15.1 (fase A completa).

### Añadido

- `behaviors/dialog.js` + `.d.ts`: región con scroll accesible en
  `.m3-dialog__body` (tabindex, `role="region"` y nombre copiado del diálogo)
  cuando desborda; observadores de tamaño/contenido, `refresh`, `destroy` y
  autoinit. Cierra F-01 en WebKit.

### Corregido

- Accesibilidad (F-06): axe con WCAG 2.2 y `target-size` en Chromium y WebKit;
  anexo de violaciones e `incomplete` en `ds-reports/axe-annex/`; 0 violaciones y 0
  best-practice. `date-picker` deja de poner `aria-label` en `abbr` (el nombre
  va en el `columnheader`), `app-bar` da rol a sus regiones con scroll,
  `side-sheet`/`toolbar` cambian el elemento host y `search`/`gallery`
  corrigen sus landmarks. Revisión píxel a píxel de los 257 `color-contrast`
  incompletos: el subtítulo de la tarjeta arrastrada pasa de 4.25:1 a 7.78:1
  con `on-surface` durante el arrastre, y se documenta el checklist manual
  de 2.4.11, 3.3.7 y 1.4.12 en `CONFORMANCE.md`.

- Alto contraste (F-07): con `prefers-contrast: more`, los pares
  `primary`/`secondary`/`tertiary`/`error` pasan de 6,0–6,1:1 a **7,22–7,87:1**
  y sus contenedores claros de 4,55–6,11:1 a **7,22–7,75:1** (los oscuros ya
  iban 7,18–7,21:1) con la paleta violeta; un `[data-theme]` propio conserva
  sus roles si tema y modo van en el mismo elemento.
  `contrast.spec.mjs` mide filled/tonal, los cuatro roles y sus contenedores
  en ambos modos y el modo automático; la captura de alto contraste se
  regenera con los nuevos colores.
- Publicación (F-05): `prepublishOnly` ejecuta `release:check` (unitarios,
  matriz, `publint --strict` y `npm pack --dry-run`); `.github/workflows/release.yml`
  comprueba y publica con **Trusted Publishing** (OIDC, sin token) y
  procedencia en cada tag `v*`, y crea la GitHub Release con la sección del
  CHANGELOG; si npm rechaza la publicación, la release lleva la nota y el run
  queda en rojo, y una versión ya publicada no se reintenta.

### Verificación

- `npm test` → 103/103.
- `npm run test:visual` → 103 (15 capturas + 88 Chromium).
- `npm run test:ci` → 153 (88 Chromium + 10 Firefox + 55 WebKit).
- `npm run test:matrix` → 168.
- Test WebKit: `Shift+Tab` llega a `#largo-texto` y `PageDown` mueve
  `scrollTop` sin `preview-a11y.js`; contenido dinámico, `destroy`,
  `refresh` y rol/nombre del consumidor cubiertos en los tres motores.
- A2: 11 pruebas de teclado/ARIA (tabs, carousel, fab menu, drawer, rail,
  toolbar, tooltip, truncation, disabled, app-bar y button-group) y
  regresión de `aria-expanded` en el menú; 20/20 behaviors con al menos
  un caso que falla si se rompe.


## 0.15.1 — 2026-12-06

Cobertura visual del time picker.

### Añadido

- 6 capturas de referencia en Chromium: esfera vibrant 10:10, esfera clara,
  entrada de texto, scroll 10:10 y esfera/scroll a 320 px. Sin cambios de
  runtime: protegen la geometría y los tokens del componente.

### Verificación

- `npm test` → 95/95.
- `npm run test:visual` → 86 (15 capturas + 71 Chromium).
- `npm run test:ci` → 83 (71 Chromium + 6 Firefox + 6 WebKit).
- `npm run test:matrix` → 98.


## 0.15.0 — 2026-12-06

Alto contraste.

### Añadido

- `src/contrast.css` (al final del paquete): `prefers-contrast: more` sube los
  textos secundarios y deshabilitados a ≥7:1, refuerza el foco a 4 px y añade
  borde a las superficies tonales. `forced-colors: active` usa `Highlight`,
  `CanvasText` y bordes del sistema, incluidas formas y loading.
- 4 pruebas puras de contrato, 10 de contraste computado en Chromium y una
  captura `visual-600-contrast.png`.

### Cambiado

- Las previews enlazan `contrast.css` al final para reflejar el orden del
  paquete cuando cargan CSS de componentes por separado.
- Versión 0.15.0, README, CONFORMANCE y recuentos.

### Verificación

- `npm test` → 95/95.
- `npm run test:visual` → 80 (9 capturas + 71 Chromium).
- `npm run test:ci` → 83 (71 Chromium + 6 Firefox + 6 WebKit).
- `npm run test:matrix` → 92.

### Límites

- El contenido deshabilitado se vuelve plenamente legible en alto contraste
  (se distingue por semántica y cursor, no por atenuación).
- axe no emula `prefers-contrast`; la comprobación es de color computado.
- `forced-colors` se cubre con reglas de sistema, sin captura por motor.


## 0.14.0 — 2026-12-06

Vectores exactos y drag handle.

### Añadido

- `src/shapes-exact.css`: las **35 MaterialShapes** de `androidx.graphics.shapes`
  como máscaras SVG normalizadas (opt-in, 61 kB). Clases
  `.m3-shape-exact--<nombre>`; escalan sin perder las curvas.
- `scripts/generate-shapes.mjs` (se ejecuta con `node`): genera los
  trazados desde `material-shapes-ts` (Apache-2.0), la galería de la preview y
  las siluetas del loading; `--check` detecta desfases.
- Galería de las 35 formas y captura `shapes-exact.png`; atribución
  Apache-2.0 de AndroidX/material-shapes-ts en `NOTICE` y en la cabecera.
- `m3-drag-handle`: 32 × 4, radio 2, `on-surface-variant` y 22 dp
  (`SheetDefaults.DragHandle` de Compose), con preview y prueba de geometría.
- Las 7 siluetas del loading se muestrean de los cubics exactos con 128
  vértices; la cuerda se separa < 0,5 % de la caja.

### Cambiado

- El asa del bottom sheet pasa de `outline` a `on-surface-variant`, como
  Compose, para compartir color con el componente independiente.
- Versión 0.14.0; README, CONFORMANCE y recuentos.

### Verificación

- `npm test` → 91/91.
- `npm run test:visual` → 69 (8 capturas + 61 Chromium).
- `npm run test:ci` → 73 (61 Chromium + 6 Firefox + 6 WebKit).
- `npm run test:matrix` → 81.

### Límites

- Bottom app bar no se implementa: no hay producto que la use (YAGNI).
- Los morphs siguen con `polygon()`: `clip-path: path()` no interpola.
- `prefers-contrast: more` queda pendiente; el asa cubre `forced-colors`.


## 0.13.0 — 2026-12-06

Accesibilidad: todas las previews y los overlays.

### Añadido

- axe WCAG 2.1 A/AA sobre **44 páginas** (42 previews, portada y galería;
  antes 3), con gate que falla solo con `serious`/`critical`.
- 7 pruebas de overlays en Chromium: diálogo, menú, bottom sheet, side sheet,
  date picker modal, búsqueda y time picker modal. Abren el componente,
  comprueban foco inicial, ciclo de Tab en las hojas, axe, Escape y retorno
  del foco.
- `preview/preview-a11y.js`: las regiones con scroll son alcanzables por
  teclado y con foco visible (WCAG 2.1.1 y 2.4.7). Retira el tab stop cuando
  la región deja de desbordar, ignora `aria-hidden`/`inert`, no cuenta
  controles deshabilitados como contenido enfocable y promociona
  `tabindex="-1"`.

### Corregido

- `label-content-name-mismatch`: nombres de badge, tabs, carrusel y chips
  ahora incluyen el texto visible en el orden en que aparece.
- Contraste del tema claro en la demo de navigation bar (`color` del phone).
- `aria-disabled` en las demos deshabilitadas de list, progress y slider
  (en slider, sobre un `role="group"`): el texto deshabilitado queda exento
  de contraste (WCAG 1.4.3) y el lector lo anuncia inactivo.
- Avatar de chip con `data-initial` (inicial decorativa generada por CSS,
  11 px y 24×24 también si convive con el texto antiguo).

### Verificación

- `npm test` → 81/81.
- `npm run test:visual` → 66 (7 capturas + 59 Chromium).
- `npm run test:ci` → 71 (59 Chromium + 6 Firefox + 6 WebKit).
- `npm run test:matrix` → 78.


## 0.12.2 — 2026-12-06

Integración continua.

### Añadido

- `.github/workflows/ci.yml`: dos trabajos en cada push a `main` y en cada PR.
  - **Unitarios** en Node 22: `npm ci` + `npm test` (81).
  - **Matriz** en Node 22: caché de navegadores, `playwright install --with-deps`
    para Chromium/Firefox/WebKit y `npm run test:ci` (21: comportamiento y axe
    en los tres motores).
- Artefacto `test-results/` (nombre por intento) cuando la matriz falla,
  con traza y captura solo en fallo, y timeout de 10/20 min por trabajo.
- Proyectos separados: `chromium-visual` (7 capturas) y `chromium`
  (comportamiento + axe). `test:ci` ejecuta `chromium` + Firefox + WebKit (21)
  y no compara píxeles; las capturas siguen siendo una puerta local estricta
  en Chromium (umbral 0.03). Así no hay un umbral laxo que deje pasar cambios
  de color en el runner.

### Verificación

- YAML validado; los mismos comandos pasan en local: 81/81 y 28/28.

## 0.12.1 — 2026-12-06

Matriz de navegadores y accesibilidad automatizada.

### Añadido

- Proyectos **Firefox** y **WebKit** en Playwright: las 6 pruebas del time
  picker scroll se ejecutan en los tres motores con tolerancias de snap; las
  7 capturas pixel a pixel siguen en Chromium como referencia.
- `@axe-core/playwright` y comprobación WCAG 2.1 A/AA (sin violaciones
  `serious`/`critical`) sobre el time picker, la portada y el fixture visual.
- Scripts `test:matrix` (los tres motores) y `test:visual` (solo Chromium).

### Cambiado

- `tests/visual/__screenshots__/chromium/` separa las capturas por motor.
- El test de `End` exige el valor esperado (`12:31`) y el status, no solo la
  coherencia entre estado y eventos.
- README/CONFORMANCE documentan la matriz y sus límites.

### Verificación

- `npm test` → 81/81.
- `npm run test:matrix` → 28 (7 capturas + 9 Chromium + 6 Firefox + 6 WebKit); `test:ci` → 21.
- `npm run test:visual` → 16 (7 capturas + 6 scroll + 3 axe).


## 0.12.0 — 2026-12-05

Time picker scrollable (TimeScroll).

### Añadido

- Variante `m3-time-picker--scroll`: columnas de hora/minuto de 100 × 120 con
  ítems de 52, snap al centro, selección tipográfica display-medium →
  display-large y periodo AM/PM de 56 × 120.
- `behaviors/time-scroll.js` con scroll-snap, listbox/activedescendant,
  flechas/Home/End/PageUp/PageDown, clic, evento `time-scroll-change` y
  sincronización con `time-picker.js`.
- Preview con picker scroll, 6 pruebas Playwright (comportamiento, 320,
  destroy sin duplicar eventos, contenedor oculto, teclado repetido y reduced
  motion) y tests puros de
  índice/valor.

### Cambiado

- La versión del paquete pasa a 0.12.0.
- README/CONFORMANCE documentan el scroll; el límite de “sin bucle infinito”
  queda explícito.

### Verificación

- `npm test` → 81/81.
- `npm run test:visual` → 13 (7 capturas + 6 de comportamiento).
- `esbuild src/index.css` compila; 320 px sin overflow.

### Corregido

- `destroy()` retira los listeners de scroll, scrollend, clic y teclado; el
  doble init ya no duplica eventos.
- Los saltos largos de teclado (Home/End/PageUp/PageDown) ya no emiten un
  estado intermedio con el valor anterior.
- Un picker inicializado oculto se centra al mostrarse (`refresh()` con
  `ResizeObserver`).

### Límites

- Las columnas no hacen bucle infinito: en 00/59 el scroll se detiene.
- La selección de hora es de 12 h con periodo; no hay columna de 24 h.
- Pendiente lector de pantalla real y matriz Firefox/Safari.


## 0.11.0 — 2026-12-05

Calidad: ejes variables de tipografía y regresión visual.

### Añadido

- Tokens `--md-sys-typescale-axis-{grade,width,slant}` para `GRAD`, `wdth` y
  `slnt`, aplicados por las clases de tipografía.
- Utilidades `m3-type-axis--grade-low|high`, `--width-narrow|wide` y
  `--slanted`; preview con Roboto Flex cargada con los tres ejes.
- Fixture determinista `preview/visual.html` y suite Playwright
  (`playwright.config.mjs`, `tests/visual/`) con capturas base a 320/600/1440,
  claro/oscuro, RTL, 200 % y reduced motion (7 capturas).
- Scripts `test:visual` y `test:visual:update`.

### Cambiado

- La versión del paquete pasa a 0.11.0.
- README, CONFORMANCE y el índice de la landing reflejan la vertical E.

### Verificación

- `npm test` → 77/77.
- `npm run test:visual` → 7/7 capturas.
- `esbuild src/index.css` compila; previews sin errores.

### Límites

- Las capturas visuales usan Chromium de Playwright y las fuentes de Google;
  una actualización de fuente o del motor puede requerir regenerar las bases.
- El time picker scrollable sigue documentado como límite.
- Pendiente lector de pantalla real y matriz Firefox/Safari.


## 0.10.0 — 2026-12-05

Variantes Expressive 1.5 (vertical D): chips, menús, search, text fields, app
bar, toolbar, listas, time picker y tooltip.

### Añadido

- Chips `--morph` con `ChipShapes` 12/8/16 y selector de menú extraído a
  `_menu-selection.js` con pruebas single/multiple.
- Search `--morph` (márgenes 24 → 12), `m3-search-view--contained` y
  `m3-app-bar--with-search`.
- Text fields `--rounded`, `--tonal` (hover/autofill) y `--label-above`
  (grid con iconos dentro del input y textarea).
- App bar `--collapse` con `app-bar.js`: crossfade de títulos, snap, alturas
  136/152 y reduced motion.
- Toolbar `data-m3-toolbar-overflow` con `toolbar.js`, menú de acciones,
  toggles y roving; `_overflow.js` compartido con button group.
- Listas `m3-list--segmented` (gap 2, radios 4/16, `secondary-container`).
- Time picker `--vibrant` (surface-container, 12, acciones arriba) y caret de
  tooltip 16×8.
- Previews y tests de cada variante; 73 pruebas.

### Cambiado

- La versión del paquete pasa a 0.10.0.
- README y CONFORMANCE reflejan la vertical D.

### Verificación

- `npm test` → 73/73.
- `esbuild src/index.css` compila; previews sin errores.
- Navegador: chip 16, search 360/24 → 720/12, app bar 136/64, toolbar con
  overflow, segmented y vibrant; 320 px sin overflow.

### Límites

- Time picker **scrollable** documentado (pager de 52 dp con JS).
- App bar sin `enterAlways`; el colapso es `exitUntilCollapsed`.
- Overflow de toolbar para acciones directas; leading/título no se mueven.
- `--morph` de chip es opt-in; el chip base conserva 8.
- Pendiente lector de pantalla real y matriz Firefox/Safari.


## 0.9.0 — 2026-12-05

Wavy progress y MaterialShapes (vertical C).

### Añadido

- `progress.css`: variante `--wavy` lineal (banda de 10 dp enmascarada con una
  onda de 40 px repetida; 20 px en indeterminado) y circular (caja de 48 dp,
  `path` ondulado con `pathLength="100"`, 1,6 dp de amplitud y nueve ondas).
- `src/shapes.css`: seis formas curadas (`--circle`, `--square`, `--diamond`,
  `--triangle`, `--hexagon`, `--burst`) con 48 vértices y morph por
  `clip-path`; `--m3-shape-size` y `--m3-shape-color`.
- `preview/shapes.html` con morph interactivo y entrada en la galería.
- Preview de wavy lineal y circular en `preview/progress.html`.
- `tests/progress-wavy.test.mjs` y `tests/shapes.test.mjs`.

### Cambiado

- El índice del README documenta Progress y Formas.
- La versión del paquete pasa a 0.9.0.

### Verificación

- `npm test` → 39/39.
- `esbuild src/index.css` compila; las previews cargan sin errores.


## 0.8.0 — 2026-12-05

Button group Expressive: selección, ancho animado y overflow.

### Añadido

- `behaviors/button-group.js`: selección `single`/`multiple` con
  `aria-pressed`, `animateWidth` y overflow a un `m3-menu` generado.
- CSS del connected: `aria-pressed="true"` pasa a `CornerFull`; `data-animate-width`
  expande el botón pulsado un 15 % y comprime a sus vecinos; `data-overflow`
  oculta los ítems que no caben.
- Nueva sección de selección, ancho y overflow en `preview/button-group.html`.
- `tests/button-group.test.mjs` para overflow, selección y contrato CSS.
- `.d.ts` del behavior.

### Cambiado

- El índice del README anuncia `behaviors/button-group.js`.
- La versión del paquete pasa a 0.8.0.

### Verificación

- `npm test` → 30/30.
- `esbuild src/index.css` compila; la preview carga sin errores.

## 0.7.0 — 2026-12-04

Movimiento spring para CSS, generado desde Compose Material3 1.5.

### Añadido

- 12 curvas `--md-sys-motion-spring-*` (expressive y standard) generadas a
  partir de damping/stiffness; duración = tiempo de asentamiento.
- `scripts/springs.mjs` y `scripts/generate-springs.mjs` como generador
  reproducible, con `tests/springs.test.mjs`.
- `preview/motion.html` para comparar las tres velocidades espaciales, el
  esquema standard y el fallback.

### Cambiado

- `--md-sys-motion-spatial-*` y `effects-*` usan las curvas spring bajo
  `@supports (transition-timing-function: linear(0, 1))`; si no hay soporte,
  conservan el `cubic-bezier` sancionado.
- Las duraciones de los tokens spring son tiempos de asentamiento con umbral
  0,1 % (Compose usa 1 %): 360/440/600 ms espaciales y 150/230/330 ms de
  efectos, separadas de la escala de 16 duraciones.

### Verificación

- `npm test` → 25/25, incluida la reproducibilidad de las curvas y la preview.
- `esbuild src/index.css` compila; el navegador calcula `linear()` y el remapeo
  standard.

## 0.6.1 — 2026-12-04

Cierre de los P3 de cobertura visual, espaciado y catálogo.

### Añadido

- `preview/typography.html`: los 30 estilos baseline/emphasized y las cuatro
  categorías de altura de línea por idioma, con el valor calculado en vivo.
- `preview/schemes.html`: dos ámbitos de tema (`data-theme="violeta"` en claro y
  oscuro) con el mismo markup de botones, chips y superficies.
- Enlaces a ambas previews desde la portada y versión `0.6.1`.
- Medios pasos de espaciado `--space-0-5…4-5` (2/6/10/14/18 px) y su consumo en
  snackbar, button-group, tabs, checkbox y slider.
- Estados de elevación del ítem de FAB menu: hover 4, foco y pulsado 3.

### Documentación

- Roles legacy (`background`, `on-background`, `surface-variant`,
  `surface-tint`) marcados en `colors.css` y README.
- `prefers-contrast: more` declarado como no soportado.
- Excepción de 150 ms en switch/radio documentada (el resto de selección usa
  200 ms).
- `npm test` pasa a 19 pruebas con la cobertura de previews, medios pasos y
  estados del FAB menu.

## 0.6.0 — 2026-12-04

Cierre de la auditoría Styles y del navigation rail.

### Styles

#### Añadido

- Roles `primary/secondary/tertiary-fixed`, `-fixed-dim`, `on-*-fixed` y
  `on-*-fixed-variant`.
- `:root` con el esquema claro por defecto y `prefers-color-scheme` cuando no
  hay `data-mode`; `data-mode` sigue forzando el tema.
- `--md-ref-palette-source` como metadato de la paleta (alias compatible de
  `--md-sys-color-source`).
- Tokens `--md-sys-typescale-<rol>-font` para los 15 estilos y altura de línea
  por categoría de idioma (`:lang`).
- Iconos 40/48, variantes `--rounded`/`--sharp`, `GRAD` −25 en oscuro y
  desplazamiento de baseline del 11,5 %.
- 16 duraciones M3, curvas standard, `easing-emphasized-{decelerate,accelerate}`
  y `data-motion-scheme="standard"`.
- Script `npm test` con pruebas de roles fixed, contraste, tema, duraciones,
  espaciado, tipografía e iconos.
- Paleta por defecto con nombre (`[data-theme="violeta"]`), contrato de 58 roles
  y comprobación en `npm test` de que claro, oscuro y `prefers-color-scheme`
  publican los mismos roles y valores.
- 45 alias `--md-sys-typescale-emphasized-<rol>-{font,size,line}` y
  `--m3-icon-weight`; los 12 componentes que fijaban `GRAD` ahora consumen
  `--m3-icon-grade` y el grade oscuro llega a todos los iconos.
- `--md-sys-motion-duration-slow` como alias semántico de la curva spatial slow
  (650 ms), separado de los 16 pasos de duración.

#### Cambiado

- Los contenedores `primary/secondary/tertiary-container` se retonan en oscuro
  (tonos 30/90) y dejan de comportarse como `fixed`.
- El fallback tipográfico usa `Roboto Flex → Roboto → Noto Sans` y elimina
  `system-ui`.
- El espaciado `--space-1…8` pasa a `px` para no escalar con el texto.
- Elevación: menú 2, app bar scrolled 2, toolbar floating 2, split elevado 1,
  ítems de FAB menu 0, diálogo full-screen 0; el botón elevado sube a 2 al hover.
- Los contenedores redondos consumen `min(corner-full, 50 % del alto)` para
  respetar el token sin romper el morph.
- Snackbar, bottom sheet expandida, búsqueda y diálogo full-screen usan curvas
  sin overshoot y duración slow donde corresponde; cada capa del date picker
  alinea `display` con su opacidad (tarjeta 150 ms, capa modal 200 ms).
- Documentación de tema, tipografía, iconos, movimiento y tests en el README.
- `--md-sys-color-source` usa `var(--md-ref-palette-source, #b48cf2)`, así que
  `colors.css` sigue siendo válido importado solo.
- El bloque `prefers-color-scheme` se desactiva si `<body>` lleva `data-mode`,
  para que el documento y el subárbol no queden con esquemas distintos.
- Todas las duraciones literales de los componentes (diálogo, search, date
  picker, side sheet, time picker, FAB menu, tooltip y extended FAB) pasan a
  los tokens de 16 pasos; el ítem deshabilitado de FAB menu vuelve a nivel 0.
- El botón elevado sube a nivel 2 al hover también en M/L/XL; app bar, date
  picker y el resto de contenedores redondos consumen `corner-full` con `min()`.
- La suite pasa a 12 pruebas con valores exactos de contenedores, fixed,
  duraciones y espaciado, igualdad del bloque de sistema y barrido de `GRAD`
  y duraciones en crudo por todos los componentes.

### Navigation rail

#### Añadido

- Navigation rail: tokens de color por rol (`--m3-navigation-rail-indicator-color`,
  `--…-active-icon-color`, `--…-active-label-color`, `--…-inactive-color`).
- Variante `--plain` para apagar el relleno del rail acoplado (el modal
  conserva `surface-container`) y `--hide-collapsed` para ocultar el rail
  standard hasta que un disparador externo lo expande.
- El rail expandido anima el indicador desde un círculo de 32 en el icono hasta
  la píldora completa; el colapsado ya lo hacía de 32 a 56.
- El modal enfoca el primer interactivo (menú, FAB o destino), cierra al elegir
  un destino y aísla el fondo también si nace abierto.
- El behavior inicializa todos los rails, no solo los que tienen menú, y acepta
  disparadores externos en rails standard con `aria-controls`.
- Teclado: `Space` activa destinos y FAB enlazados; `Alt`/`Ctrl`/`Meta` no se
  interceptan. `destroy()` restaura el ARIA y el estado que tocó.
- `FOCUSABLE_SELECTOR` incluye `summary` y `[contenteditable]`.

#### Cambiado

- El contenedor acoplado usa `surface-container` (rol de M3 Expressive) en vez
  de `surface`; `--plain` recupera el modo sin relleno.
- El scrim usa `--m3-navigation-rail-scrim-opacity` y sube a 0.5 en alto
  contraste. El foco de alto contraste usa `CanvasText` en ambas variantes.
- El modal entra/sale con duración long/medium y `easing-emphasized`, sin el
  overshoot del spring que dejaba una costura de scrim.
- El FAB resetea sin transición al colapsar; el badge expanded no se encoge.
- La documentación del componente describe collapsed, expanded, modal, FAB,
  badges, narrow y behavior reales.

## 0.5.0 — 2026-12-03

Cierre de los tres P1 de la auditoría Foundations M3.

### Añadido

- `behaviors/disabled.js`: retira del orden de tabulación cualquier
  `[aria-disabled="true"]` enfocable, guarda el `tabindex` previo y lo restaura
  al habilitar. Observa cambios dinámicos y no usa `inert`, así que el elemento
  sigue visible para lectores de pantalla.
- `behaviors/truncation.js`: copia a `title` el texto recortado por elipsis o
  `line-clamp`, solo cuando hay desborde, y lo retira al dejar de haberlo. Se
  autoinicializa en chip, toolbar, snackbar, carousel, listas `--truncate` y
  menú; cualquier otro elemento usa `data-m3-truncation`.
- Declaraciones `.d.ts` de ambos módulos.
- Los previews de chip, list, snackbar, menu, carousel y toolbar importan
  `truncation.js` para demostrar el revelado.

### Corregido

- `components/button.md` afirmaba 3:1 para los botones `tonal` y `elevated`; la
  paleta por defecto da 1.08:1/1.27:1 y 1.05:1/1.04:1, en línea con el baseline
  de M3. Se corrige la afirmación y se documenta que los tonos suaves no sirven
  como único límite de un grupo de controles.
- `src/colors.css` documenta la excepción de contraste de los roles suaves.

### Documentación

- README: behaviors, selectores y recuento de módulos.
- Componentes: chip, toolbar, list, card, snackbar, carousel y menu explican
  `data-m3-truncation` y `behaviors/disabled.js`.
- Auditoría: los tres P1 quedan cerrados o reclasificados con evidencia.

## 0.4.1 — 2026-12-03

### Documentación

- El README enlaza la **demo pública**: <https://design-system.ggalvez.cl> y su
  galería en `/gallery.html`. Sin cambios de código ni de API.

## 0.4.0 — 2026-12-03

Paridad con el **Material 3 Design Kit** componente a componente (37
componentes), medida contra el espejo local del kit: geometría, variantes,
estados, color, tipografía y accesibilidad. Todo lo añadido es aditivo; los
cambios visibles se listan abajo.

### Añadido

- **Tallas y formas**: `button` y `icon-button` cubren XSmall–XLarge con
  `--square`; `fab` añade `--medium` y los roles plenos (`--*-filled`);
  `extended-fab` y `fab-menu` exponen los seis colores del kit.
- **Chip**: los cuatro tipos (`--assistive`, `--input`, `--suggestion`, filtro
  base), `--elevated` y `.m3-chip-group--scroll`.
- **Field**: familia `--filled`, slots `__leading`/`__trailing` y
  `__counter` en el apoyo.
- **List**: `__subheader` y trailing con checkbox, radio o switch.
- **Segmented button**: densidades `--density-1/-2/-3` y modo solo icono.
- **Slider**: cinco tallas, indicador de valor, marcas, modo centrado y rango.
- **Surface**: `--level-0…5`, `--inverse` y `--outlined`.
- **Dialog**: `__divider`; `time-picker` y `date-picker` completan el pie y la
  anatomía del kit.
- **Tabs**: indicador ceñido al contenido, forma con icono en línea y badge
  accesible («Bandeja, 12 sin leer»).

### Cambiado

- `button --sm` pasa a ser el XSmall del kit: padding 12 (antes 16). El resto de
  tallas son nuevas.
- `menu` adopta la geometría expresiva: radio 16, `surface-container-low`,
  elevación 3 e ítem de 48 con inset.
- `loading-indicator` cambia el arco por la **forma sólida** del kit (markup
  interno `<circle>` → `<rect>`); clases y contrato se conservan.
- `navigation-rail`: `TopSpace` de 44 bajo la cabecera, menú de 56 y separación
  entre destinos de 0 en el expandido.
- `navigation-bar`: píldora del activo de 64×32 en la variante de 80.

### Corregido

- Targets que se comían clics o quedaban por debajo de 48 (badge, asa del
  bottom-sheet, acción del snackbar, toolbar a 320).
- Foco invisible o recortado: anillos sobre relleno del mismo color (grupo
  conectado, toolbar vibrant, rail en alto contraste) y anillos cortados por
  `overflow`.
- `fab-menu`: al cerrar, `Tab` caía en `body`; la lista cerrada pasa a `inert`.
- `search`: el botón de limpiar se mostraba en un campo vacío sin `placeholder`
  (`data-m3-search-filled` en `behaviors/search.js`).
- `tooltip`: `Esc` cierra al instante con persistencia reciente y `show()`
  repetido ya no se cierra a sí mismo.
- `tabs`/`navigation-bar`: orden del nombre accesible con badge.
- `date-picker`/`dialog`: a 320 con texto al 200 % el pie y la rejilla ya no se
  solapan y la app bar envuelve a dos filas.

### Notas

- Los ejes que dependen de la retícula usan `px`; los tokens de espaciado en
  `rem` se reservan para aire decorativo (el 200 % de texto ya no desborda).
- Las desviaciones conscientes de cada componente están en el comentario del CSS
  y en `ds-reports/m3-kit-parity/` (fuera del paquete publicado).


## 0.3.0 — 2026-12-02

Navigation rail Expressive (collapsed, expanded y modal) según la guía de M3.
Sin cambios de clases
ni de markup existentes: la variante colapsada sigue igual y todo lo nuevo es
aditivo.

### Añadido

- **Variante expanded** (`m3-navigation-rail--expanded`): 220–360 de ancho, ítem
  horizontal de 64 con la píldora de 56 a todo el ancho (16 de sangría) y
  etiqueta `label-large`. La etiqueta activa pasa a `on-secondary-container`.
- **Variante modal** (`m3-navigation-rail--modal` dentro de
  `.m3-navigation-rail-container`): panel flotante con radio *large*, elevación
  2, scrim, foco atrapado y cierre por Escape o scrim.
- **Menú de expansión**: header con menú que alterna collapsed/expanded o abre
  el modal, con `aria-expanded` y etiqueta accesible sincronizadas.
- **FAB anidado** (`.m3-navigation-rail__fab`): elevación 0 en el rail y morph a
  Extended FAB al expandir.
- **Badges** (`.m3-navigation-rail__badge`): en la esquina del icono cuando el
  rail está colapsado y junto a la etiqueta cuando está expandido.
- **Modificadores**: `--narrow` (80), `--divided` (divisor en el borde del
  contenido), `--elevated` (nivel 1) y `--center` (destinos centrados sin mover
  el menú ni el FAB).
- **Behavior `navigation-rail.js`** con tipos: flechas entre destinos,
  Home/End, Escape, foco atrapado en el modal y devolución del foco.

### Corregido

- El centrado ya no arrastra el header: usa márgenes automáticos en el primer y
  último destino.
- La capa de estado del ítem activo horizontal usa la tinta de la píldora.
- La variante colapsada conserva sus 96/44/4/56×32 y su entrada de píldora.

### Notas

- El cambio collapsed ↔ expanded es instantáneo: M3 no publica tokens para esa
  transición y animar solo el ancho deja el ítem en un layout inválido.
- «Hide when collapsed» se resuelve con la variante modal y un disparador
  externo. El modo XR (orbe) y el *predictive back* de Android quedan fuera del
  alcance web.
## 0.2.0 — 2026-12-02

Pase de **estilos y movimiento** sobre los 36 componentes, auditado de forma
adversaria uno a uno con medición real (valores computados, píxeles y
fotogramas), más las declaraciones de tipos de los behaviors. No cambia ninguna
clase, ningún markup ni la API pública de los módulos.

### Añadido

- Declaraciones TypeScript de los doce behaviors (`src/behaviors/*.d.ts`) con
  opciones, métodos, eventos y su `detail`. Un proyecto con `strict` compila sin
  escribir nada y una opción inexistente falla con `TS2322`.

### Corregido — formas y movimiento

- **Button**: el radio completo pasa de 999 px a la mitad de la altura (20/16).
  Con 999 el spring se pasaba de largo y el clamp dejaba las esquinas rectas
  durante la pulsación (mínimo medido, ahora 6,9 px).
- **Icon button**: el relleno del glifo (`FILL`) interpola con `effects-fast` en
  vez de saltar, y `opsz` queda en `auto`.
- **Chip**: el check deja de estar en el flujo. Insertarlo movía la etiqueta
  18 px en un fotograma; ahora es absoluto con el hueco animado (máximo 3,4 px
  por fotograma) y funciona en RTL (`direction: inherit`).
- **Tabs**: el indicador se recorta a su caja. El spring sacaba la barra 7,8 px
  por lado del tab e invadía al vecino.
- **Navigation rail, bar y drawer**: la píldora activa crece en ancho en vez de
  escalar. Con `scaleX` el radio se aplanaba a una elipse (9,5 px donde tocaban
  15) y la capa de estado quedaba 9,19 px más ancha. La barra horizontal
  recupera el crecimiento, que se había perdido.
- **Segmented button**: radio 20 real (antes 999) y morph a 4 al pulsar; la capa
  de estado pasa de `box-shadow` a `::before` y sigue el radio.
- **Split button**: la esquina interior sube a 12 en hover y pulsado
  (`md.comp.split-button.small`), el foco deja de cambiar la forma.
- **List**: la fila con imagen líder de 56 vuelve a medir 56 (el colchón la
  llevaba a 64); el divisor ya se pinta sobre un ítem seleccionado.
- **Extended FAB**: expandir una etiqueta envuelta ya no cae 51 px al final ni
  desborda 13 px a 320; el alto sube de forma monótona.

### Corregido — estados y color

- **Hover solo con puntero fino** en Button, Checkbox, Radio, Switch, Chip, Card,
  Field, Search, List, Toolbar, Time picker y demás: en táctil el estado se
  quedaba pegado tras el toque (8 % de capa y sombra elevada).
- **App bar y Toolbar**: las acciones simples vuelven a `FILL 1`
  (`buttons.md`), con una sola fuente de verdad en `.m3-icon-button`.
- **Toolbar**: `--vibrant` cruzaba fondo y texto con 1,01:1 durante el fundido;
  ahora el cambio de esquema es instantáneo y solo anima la sombra.
- **Radio**: deshabilitado al 38 % en alfa sobre `on-surface`, con el mismo
  contraste que Checkbox (3,06:1 oscuro / 2,13:1 claro).
- **Checkbox**: el guion del estado mixto vive en `::before`, así que al salir de
  indeterminado ya no se ve un check desvaneciéndose; anillo de foco
  `CanvasText` en alto contraste (21:1).
- **Badge**: el punto pequeño es sólido en alto contraste (antes, aro hueco) y
  `999+` ya no invade al vecino en tabs ni en la barra.
- **Navigation bar**: el anillo de foco del destino activo deja de ser
  `Highlight` sobre `Highlight` (1:1).
- **Tabs**: la barra visible usa `Highlight` en alto contraste.

### Corregido — cajas y desbordes

- **Dialog**: `flex-direction` en la base (al cerrar la caja caía a `row` y el
  contenido se solapaba 362 ms), `scrollbar-gutter: stable` y `display` con un
  retardo que no deja el panel pintado e inerte 366 ms de más.
- **Bottom sheet**: el alto visible es la propiedad animada (`calc-size`), así
  que el spring se ve durante los 500 ms; el desplazamiento no deja hueco de
  scrim; `prefers-reduced-motion` alcanza a la hoja expandida; `[hidden]` oculta.
- **Side sheet**: misma curva sin rebote (5,01 px de scrim al descubierto antes)
  y `inert` al final de la salida: un clic dejaba de atravesar el panel.
- **Search**: el retardo de `display`/`overlay` iba con el desplazamiento (350 ms)
  y no con la opacidad (200/150), así que la vista seguía pintada e inerte hasta
  200 ms después de ser invisible.
- **Date picker**: la animación del mes ya no cuelga del montaje de nodos. Abrir
  el modal disparaba 15 animaciones y el montaje inicial 72; tres clics seguidos
  reiniciaban el fundido y dejaban la rejilla por debajo de 0,914 durante 200 ms.
- **Time picker**: el velo del modal funde al cerrar (antes se apagaba en un
  fotograma) y la manecilla va por el camino corto sin sobrepaso (16,6° en un
  giro de 180°).
- **Navigation drawer**: salida con curva enfatizada y 300 ms (57 % del cierre
  animaba algo ya invisible).
- **Snackbar**: `hidden` corta sin transición (la barra seguía clicable 138 ms).
- **Toolbar**: `safe center` y `overflow: hidden` con holgura para el anillo; la
  acción enfocada podía quedar a −50 px sin pintar el foco.
- **FAB menu**: `--below` se conserva durante la salida (la lista saltaba
  308 px) y `--placing` evita que la entrada arranque desde el signo contrario.
- **Menu**: el hueco de reposo vuelve a 4 px y el origen del transform también
  sigue el eje de línea en RTL de raíz.

### Corregido — behaviors

- **tooltip**: la medición del ancho no muta el DOM (el margen de 8 px quedaba en
  4,87 y la entrada se cortaba).
- **menu**: `fitToViewport()` mide sin el transform de entrada y marca el lado
  en línea del origen.
- **time-picker**: la manecilla va por el camino corto (55 → 00 giraba −330° con
  −30° de sobreoscilación; ahora +30° con +2,8°).

### Notas

- El movimiento usa los tokens sancionados de M3 Expressive para web
  (`spatial-fast/default/slow` y `effects-fast/default/slow`), sin duraciones ni
  curvas literales.
- `prefers-reduced-motion` se revisó en los 36 componentes; varias reglas
  agrupaban pseudoelementos de motores distintos y el grupo entero se
  descartaba (Progress y Slider no lo aplicaban).
- Los informes de auditoría de esta campaña viven fuera del paquete.
## 0.1.1 — 2026-12-02

Mismo contenido que la 0.1.0. Se publica después de que el flujo de doble factor
retuviera la 0.1.0 en el registro; no hay cambios funcionales.

## 0.1.0 — 2026-12-02

Primera versión pública. Implementación **independiente y no oficial** de
Material 3 Expressive; el catálogo completo está auditado componente a
componente.

### Licencias

- Código: MIT. Ver `LICENSE`.

### Añadido

- **36 componentes** con clases `m3-*` estables: app bar, badge, bottom sheet,
  button, button group, card, carousel, checkbox, chip, date picker, dialog,
  divider, extended FAB, FAB, FAB menu, field, icon button, list, loading
  indicator, menu, navigation bar, navigation drawer, navigation rail, progress,
  radio, search, segmented button, side sheet, slider, snackbar, split button,
  switch, tabs, time picker, toolbar y tooltip.
- **Tokens** `--md-sys-*` (color, tipografía, forma, elevación, movimiento) y
  paleta por defecto con tema claro y oscuro.
- **12 behaviors** ESM sin dependencias en `src/behaviors/`: tabs, tooltip,
  carousel, navigation drawer, side sheet, bottom sheet, FAB menu, menu, toolbar,
  date picker, time picker y search. Nueve se autoinicializan al importarse;
  `globalThis.__M3_MANUAL_INIT__ = true` lo desactiva.

### Accesibilidad

- Target mínimo de 48 px, anillos de foco visibles, estados que no dependen solo
  del color, `forced-colors` y `prefers-reduced-motion` en todo el catálogo.
- Verificado a 200 % de texto, 320 px de ancho y en RTL.

### Limitaciones conocidas

Ver «Límites conocidos» en el README.