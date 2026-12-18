# Conformidad M3 Expressive — auditoría web

> Fecha: **2026-12-17** · Base: `@gustavogalveza/design-system@0.23.0` ·
> Alcance: adaptación web token-first, no un port de Android.
>
> Actualización Unreleased (2026-12-18): refinamiento M3 Expressive de los 37
> componentes con guías propias en `design-system-docs/components/`; la matriz
> de componentes y las cifras de verificación reflejan ese estado.

Este documento responde a una pregunta concreta: **qué tan fiel es el paquete a
Material 3 Expressive y qué conviene hacer después**. No implementa componentes:
fija la referencia, mide la brecha y prioriza.

## Resumen ejecutivo

El paquete cubre la **base visual** (color, tipografía, forma, elevación,
espaciado, estados) y los componentes Expressive. La suite pasa 494 pruebas y
Playwright 650 en la matriz (15 capturas + 284 Chromium + 124 Firefox + 227
WebKit); `test:ci` 635 (4 omitidos) y `test:visual` 299.

La brecha principal no es “faltan colores o clases”. Es **comportamiento**:

| Prioridad | Brecha | Por qué importa |
|---|---|---|
| **P3** | Cobertura y exactitud | Lector de pantalla real (auditoría manual externa); el resto está cerrado o decidido. |

**Decisión recomendada:** no perseguir paridad pixel a pixel con Compose. Los
P1 de motion (0.7.0), button group (0.8.0), wavy progress + shapes (0.9.0) y
las variantes Expressive 1.5 (0.10.0), la calidad/tipografía variable (0.11.0)
y el time picker scroll (0.12.0) están cerrados; el resto queda como adaptación
web.

## Referencia canónica

La fuente de verdad es el diseño M3 y el código de producción de Google. Los
kits web de terceros no se usan como canon.

| Fuente | Uso |
|---|---|
| [M3 Expressive — building](https://m3.material.io/blog/building-with-m3-expressive) | Lista oficial de componentes y cambios de Expressive. |
| [Compose Material3 releases](https://developer.android.com/jetpack/androidx/releases/compose-material3) | Versiones y APIs estables/experimentales. |
| [Compose Material 3 1.5 stable](https://m3.material.io/blog/compose-material-3-is-stable) | Punto de referencia de APIs Expressive estables. |
| [`MotionScheme.kt`](https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/MotionScheme.kt) | Esquemas standard/expressive y springs. |
| [`ExpressiveMotionTokens.kt`](https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ExpressiveMotionTokens.kt) | Damping y stiffness por rol. |
| [`MaterialShapes.kt`](https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/MaterialShapes.kt) | 35 formas y morph. |
| [`ButtonGroup.kt`](https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/ButtonGroup.kt) | Overflow, `animateWidth` y formas conectadas. |
| [`FloatingActionButtonMenu.kt`](https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/FloatingActionButtonMenu.kt) | Estados y foco del FAB menu. |
| [`WavyProgressIndicator.kt`](https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/WavyProgressIndicator.kt) | Variante ondulada de progress. |
| [`carousel/Carousel.kt`](https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/carousel/Carousel.kt) | Carousel y parallax. |
| [`Material Web`](https://github.com/material-components/material-web) | **Mantenimiento**: no es una implementación Expressive de referencia. |

## Comparativa con kits web

Se revisaron como referencia, nunca como canon (el canon es M3 Expressive y
Compose Material3 1.5):

| Kit | Enfoque | Qué se tomó | Por qué no se adopta |
|---|---|---|---|
| [MDC Web](https://github.com/material-components/material-components-web) | CSS/Sass + JS por componente, linaje Material 2 | Nada directo; se cita como linaje | Archivado (2025) y sin variantes Expressive. |
| [Material Web](https://github.com/material-components/material-web) | Web Components (Lit) de M3 | Nombres de tokens y estados de interacción | Runtime Lit y Shadow DOM; el proyecto está en mantenimiento. Este paquete es CSS + HTML nativo con behaviors ESM opcionales. |
| [Angular Material](https://github.com/angular/components) ([docs](https://material.angular.io)) y [Mat Expressive](https://expressive.angular-material.dev/) | Componentes Angular con estilos M3/Expressive | Confirmación de anatomía, tallas y estados | Depende de Angular; el paquete no elige framework. |
| [Compose Material3 1.5](https://developer.android.com/jetpack/androidx/releases/compose-material3) | Android/KMP | Tokens, geometría, formas, densidades del kit y curvas spring | Es nativo Android/KMP; aquí se traduce a CSS y HTML. |

Decisiones derivadas: sin dependencias de runtime; tokens como custom
properties; densidad global como adaptación web declarada; las curvas spring
se publican como `linear()` con fallback `cubic-bezier` y el helper WAAPI
interrumpible es no-goal hasta que aparezca un consumidor.

## Método y estados

Cada fila se apoya en una referencia oficial y en evidencia local
(`ruta:línea`). Los estados son:

- **Cumple**: el comportamiento y los tokens están implementados y probados.
- **Parcial**: el mecanismo existe, pero falta una parte visible o hay una
  desviación documentada.
- **No cumple**: no existe el componente o el comportamiento.
- **No aplica**: depende de Android, del runtime o de una decisión de producto.
- **No verificado**: no hay fuente pública suficiente para afirmarlo.

Las prioridades de este documento son de **fidelidad Expressive**, no de bugs:
P1 = diferenciador visible que falta; P2 = brecha de componente; P3 = cobertura,
exactitud o documentación. La regresión visual es transversal y se trata aparte.

## Matriz de fundamentos

| Área | Estado | Evidencia local | Brecha / decisión web | Prioridad |
|---|---|---|---|---|
| Color roles | **Cumple** | 57 roles hex + `source` en `src/colors.css:11-133`; pares `on-*` medidos ≥4.5:1 en `tests/tokens.test.mjs` | Los contenedores suaves quedan en 1.0–1.3:1 contra `surface`, como el baseline M3. Dynamic color y niveles de contraste son de plataforma. | — |
| Tipografía | **Cumple (ejes)** | 15+15 estilos, alias emphasized y ejes `GRAD`/`wdth`/`slnt` en `src/tokens.css`; utilidades en `src/base.css`; preview en `preview/typography.html` | La fuente la sirve el consumidor; la preview carga Roboto Flex con los tres ejes. | — |
| Forma | **Cumple** | Escala de 10 pasos en `src/tokens.css:193-203`; 35 `MaterialShapes` exactas en `src/shapes-exact.css` (opt-in); seis polígonos para morph en `src/shapes.css` | Las 35 exactas se generan desde los cubics de `material-shapes-ts`/AndroidX; el loading muestrea esas mismas geometrías. Los seis polígonos siguen siendo la vía interpolable en CSS. | — |
| Movimiento | **Cumple (curvas)** | Curvas spring generadas en `src/tokens.css:299-331`; 16 duraciones y fallback en `src/tokens.css:205-257` | Las curvas `linear()` se generan desde damping/stiffness de Compose y se activan bajo `@supports`; sin soporte queda `cubic-bezier`. Umbral de asentamiento 0,1 % (Compose usa 1 %), documentado como divergencia web. La física interrumpible (helper WAAPI) es no-goal. | — |
| Elevación | **Cumple** | Niveles 0–5 en `src/tokens.css:261-266` | La sombra exacta es traducción web; no se promete dp. | — |
| Capas de estado | **Cumple** | `--state-*` en `src/tokens.css:269-272` | — | — |
| Contraste del usuario | **Cumple** | `src/contrast.css`: `prefers-contrast: more` (textos, rellenos de rol y contenedores a 7,18–7,87:1 medidos, foco 4 px, bordes) y `forced-colors`; `contrast.spec.mjs` mide filled/tonal, los cuatro roles y sus contenedores en claro y oscuro | El contenido deshabilitado se vuelve plenamente legible (se distingue por semántica/cursor). Un `[data-theme]` propio conserva sus roles si tema y modo van en el mismo elemento. | — |
| Densidad | **Cumple (global opt-in)** | `src/density.css` con `data-m3-density="0/-1/-2/-3"`; consumen listas, menús, text fields y segmented (`field.css`, `list.css`, `menu.css`, `segmented-button.css`); demo en `preview/density.html` | M3 no publica densidad global: es una adaptación web declarada. Resta 4 px por paso, no toca tipografía/iconos y no baja de 24 px; la densidad local de segmented gana a la global. | — |

## Matriz de componentes Expressive

| Componente | Estado | Evidencia local | Brecha / decisión web | Prioridad |
|---|---|---|---|---|
| App bars | **Cumple (colapso)** | `small`, `medium`, `medium-flexible`, `large`, `large-flexible`, filled/tonal/wide y `--collapse` en `src/components/app-bar.css`; `behaviors/app-bar.js` con pestillo y `--scrolled` automático | Baseline medium 112/headline-small y large 152/headline-medium; el colapso por scroll conserva fallback sin JS. Sin JS queda expandida. | — |
| Buttons | **Cumple** | Tallas XS–XL, formas, XL outlined 3 px, hooks de color, toggle `FILL` y `aria-pressed` en `src/components/button.css` | — | — |
| Toggle button | **Cumple** | Variante de alternancia en `src/components/button.css`; icono relleno automático (opt-out `--no-fill` en icon button) | Compose 1.5 tiene API propia; el CSS cubre el estado visual y accesible. | — |
| Button groups | **Cumple (behavior)** | CSS en `src/components/button-group.css`; selector, roving, `MutationObserver`, `data-auto-lines`, ancho y overflow sincronizado en `src/behaviors/button-group.js` | `aria-pressed` single/multiple, `animateWidth` con flex-grow y overflow a menú con `aria-checked`; la animación de ancho es aproximación CSS. | — |
| Split button | **Cumple (menú y estados)** | Menú con `behaviors/menu.js`, principal `min-inline-size: 48px`, morph de foco, elevación 1→2 y fallbacks de posición en `src/components/split-button.css` | No se anima el ancho del menú: animar `inline-size` reflowa las etiquetas y descuadra la colocación que mide `menu.js` al abrir. Decisión documentada; giro y morph de la flecha sí animados. | — |
| FAB y FAB menu | **Cumple** | FAB/Extended FAB y menú con foco, teclado, cascada, `initialFocus`, safe areas, alto disponible con volteo/scroll y estados de elevación en `src/components/fab*.css` y `behaviors/fab-menu.js` | El ítem va 0 en reposo/disabled, 4 en hover y 3 en foco/pulsado; `aria-disabled` estilado también en `forced-colors`; el menú no se recorta con alto insuficiente (scroll/volteo). | — |
| Icon buttons | **Cumple** | Tallas, formas, XL outlined 3 px, hooks de color y estados en `src/components/icon-button.css` | — | — |
| Toolbars | **Cumple (overflow)** | Docked, floating, vibrant, vertical y `--narrow`/`--xs` en `src/components/toolbar.css`; `behaviors/toolbar.js` con `data-m3-toolbar-overflow` | Selección tonal standard/vibrant, `--m3-toolbar-radius` y overflow medido con `ResizeObserver`, reconstruido y con `destroy()`; sin JS la toolbar conserva todas las acciones. | — |
| Loading indicator | **Cumple (indeterminado)** | Morph de 7 formas con `clip-path` generado desde los cubics exactos (`scripts/generate-shapes.mjs`) en `src/components/loading-indicator.css`; caja 24–240 con ratio 38/48 y uso embebido decorativo | 128 vértices por silueta; la cuerda se separa < 0,5 % de la caja (≈0,17 dp a 34 dp). El morph usa `polygon()` porque `path()` no interpola. El contrato web cubre el indicador indeterminado de espera corta; la variante determinada de Compose 1.5 queda fuera de esta capa. | — |
| Progress | **Cumple (wavy)** | Lineal/circular planos y `--wavy` lineal/circular en `src/components/progress.css` | Pista wavy recta en lineal y circular lisa en el anillo; el activo es la onda. Stop de 4 dp visible en lineal determinado (también wavy) y oculto en indeterminado/circular; alturas wavy 10/14 dp con 4/8 dp de grosor. El lineal determinado (plano y wavy) usa `attr()` tipado para dibujar la pista tras el activo con hueco de 4 dp y remates redondeados que se comprimen cuando queda menos pista que el grosor; sin esa característica el plano pierde el hueco y el wavy cae a máscara sobre la pista completa. El activo del wavy lineal corta verticalmente en sus extremos; sin runtime no se reproduce el desvanecido de amplitud en extremos ni el traspaso animado indeterminado→determinado. El circular exige `<path>` activo y `--m3-progress-value` sincronizado; las longitudes del arco van en px para que Firefox no descarte el `stroke-dasharray`, y la transición del valor lineal no se interpola en Firefox (limitación del pseudo nativo). El wavy lineal respeta `max` en `(0, 1)`; sin `@property` el indeterminado cae a un segmento fijo pulsante y las ondas wavy quedan estáticas; en `forced-colors` el botón embebido conserva su pista transparente; el arco circular se desvanece al llegar a 0 y en indeterminado la pista lo complementa con los huecos y gira con él. | — |
| Carousel | **Cumple (dots y parallax)** | Multi-browse, hero, center-aligned hero, uncontained, multi-aspecto y pantalla completa en `src/components/carousel.css`; `behaviors/carousel.js` con puntos, flechas, «1 de N» y `destroy()` | Pequeño dinámico, snap token configurable, parallax vertical, clic en puntos con `scrollTo` sin mover la página; el desplazamiento y su inercia son nativos del navegador. | — |
| Search | **Cumple (1.5 web)** | Docked, expanded, `--morph`, `--contained`, `--docked --contained`, search app bar y anuncio de resultados (`role="status"`) en `src/components/search.css`, `app-bar.css` y `behaviors/search.js` | Compose 1.5 no anima el ancho docked; el morph 24 → 12 es una adaptación web declarada, y `AppBarWithSearch` es Experimental en Compose. | — |
| Navegación | **Cumple** | Bar, rail y drawer en `src/components/navigation-*.css`; `navigation-bar.js`, `navigation-rail.js`, `navigation-drawer.js` y `bottom-app-bar.js` | Drawer dismissible opt-in con swipe e `inert` aislable; rail `--hide-collapsed` y Escape externo; bar 64 con pistas centradas de hasta 120 px; bottom app bar 80 con `--scroll-hide`. | — |
| Chips | **Cumple (morph opt-in)** | Variantes, estados y multiacción `.m3-chip-multi` (targets 48) en `src/components/chip.css`; `--morph` con ChipShapes 12/8/16 | El chip base conserva el radio 8 del kit; check 30 px, media 24×24 y disabled de avatar/media al 38 %. El chip de entrada queda fuera. | — |
| Cards, diálogos, sheets, snackbar, tabs | **Cumple (snackbar con behavior)** | Componentes y estados en `src/components/`; `snackbar.js` (cola, timeout, pausa, `replace()`, Esc, Alt+G), `dialog.js` on-scroll; sheets con `inert` compartido; tabs con swipe opt-in | Decisiones y límites detallados en `design-system-docs/components/`; diálogos con `--position-*`, sheets `--detached`, snackbar con contraste reforzado y tabs con indicador mínimo 24 px. | — |
| Text fields | **Cumple (1.5)** | Outlined/filled, `--rounded`, `--tonal`, `--label-above`, preset `.m3-field--expressive`, `__prefix`/`__suffix`, `--auto-grow`/`--fixed-height` en `src/components/field.css` | Inside/Cutout siguen siendo los defaults; Above se añade con `--label-above`. Error filled en `error-container` con ≥4,5:1; `forced-colors` preserva el padding. | — |
| Menús | **Cumple (selección y submenús)** | `menu.css` y `behaviors/menu.js`: vibrant, gaps de 6 px, selección/submenús, `menuVerticalPlacement()`, registro `WeakRef` y recolocación en scroll/resize | La colocación al lado depende de anchor positioning; sin popover cae a posición absoluta y, con popover sin anchor positioning, conserva la posición del UA. El ajuste se recalcula al hacer scroll o resize. | — |
| Listas | **Cumple (segmented)** | Lista expresiva y `m3-list--segmented` con gap 12 y avatar 40 en `src/components/list.css`; `behaviors/list.js` con roving opt-in y `MutationObserver` | Gap 2/12, radios 4/16, seleccionado `secondary-container` y roles radio/checkbox; baseline sin radios 16, expand con `surface-container` y `m3-list-select` con excludes deshabilitados. | — |
| Checkbox, radio, switch y slider | **Cumple** | Componentes en `src/components/`; foco `secondary`, ripple y `forced-colors`; slider con icono insertado, marcas `--m3-slider-stops`, rango/`step="any"`/RTL y `behaviors/slider.js` opt-in | Radio/switch usan 150 ms por excepción documentada; el slider sincroniza variables/output/aria solo con el behavior. | — |
| Date picker, badge, divider | **Cumple** | `date-picker.css`/`date-picker.js` (vistas 4/5/6 filas, menús mes/año, semana por locale, modal input es/en/ar, fullscreen compacto, refresco de hoy); badge sin recorte; `--spaced` en divider | Rango de fechas y edición in-place limitados (ver guía); textos de UI del date picker en es/en/ar con fallback. | — |
| Time picker y tooltip | **Cumple (vibrant, scroll y caret)** | `--vibrant`, `--scroll` y geometría Expressive por defecto en `src/components/time-picker.css`; `behaviors/time-scroll.js`; tooltip 40–320/3 líneas, rich interactivo y persistente en `src/components/tooltip.css` y `tooltip.js` | Scroll 100×148 con opciones 52, estados de error, etiquetas «de 12/60» y conmutador scroll↔input; tooltip persistente con `data-m3-tooltip-open` y ajuste cuantizado de 8 px; sin bucle infinito de scroll (límite). | — |
| Bottom app bar | **Cumple (final, centrada y scroll)** | `src/components/bottom-app-bar.css`, `behaviors/bottom-app-bar.js` y `preview/bottom-app-bar.html`: 80 de alto, acciones y FAB al final o centrado, RTL, safe areas y `--scroll-hide` | No implementa el cradle/notch de Android: el FAB va dentro de la barra. En `--center`, a 320 caben 2 acciones por lado; con 3 en un lado el grupo desborda su columna (límite de autoría, sin `overflow` para no recortar foco ni targets). | — |
| Drag handle | **Cumple** | `src/components/drag-handle.css` (barra 32 × 4, radio 2, `on-surface-variant`, 22 dp) y handle de hoja 48 × 48 con opacidad 0.4 | Compose `SheetDefaults.DragHandle` verificado. La hoja comparte geometría/color y amplía el área táctil a 48; el handle del bottom sheet arrastra con snap y mantiene clic/Enter. Topes configurables por hoja; WebKit no distingue las alturas por `calc-size` (fallback documentado). | — |
| Expanded list | **No verificado** | Solo hay `ExpandedListTokens` en Compose; no se confirmó página M3 ni API estable | No se prioriza sin fuente canónica. | — |
| Adaptive layouts | **No aplica al paquete** | No hay scaffolds; el paquete ofrece CSS responsive | Navigation suite, list-detail y supporting pane son shells de producto; se documentan como recetas, no como port de Compose. | — |

## Matriz de plataforma y no objetivos

| Área | Decisión |
|---|---|
| Dynamic color / HCT en runtime | **No aplica**. El paquete es CSS; se puede generar la paleta en build con MCU y publicar roles. |
| Haptics, predictive back, overscroll, system bars | **No aplica**. Son APIs de Android. |
| 35 formas exactas | **Cumple (opt-in)**. Los 35 trazados de `androidx.graphics.shapes` están en `src/shapes-exact.css` (máscara SVG, 61 kB aparte); el loading muestrea sus cubics y los 6 polígonos de `src/shapes.css` quedan para morphs. |
| Física de springs exacta | **Cumple (curvas CSS)**. Se aproxima con `linear()` y un umbral de asentamiento de 0,1 % (Compose usa 1 %); el helper WAAPI interrumpible es no-goal hasta que un consumidor necesite física interrumpible. No se promete paridad con Compose. |
| Fuentes | **Consumidor**. El paquete no sirve Roboto Flex ni Material Symbols. |
| Terceros (`md3.io`, React/Angular) | **No canónicos**. Se pueden comparar, no copiar como especificación. |

## Backlog priorizado

### P1 — Diferenciadores Expressive

Ninguno abierto: motion springs (**0.7.0**) y button group (**0.8.0**) cerrados. El helper WAAPI interrumpible es no-goal hasta que haya un consumidor.

### P2 — Componentes y tokens

1. **Ejes tipográficos**: **hecho en 0.11.0** con tokens, utilidades y preview con Roboto Flex.
2. **Variantes Expressive 1.5**: **hecho en 0.10.0** (app bar, toolbar, search, chips, text fields, menús, listas, time picker vibrant, scroll y caret).

### P3 — Cobertura y exactitud

5. ~~Carousel (parallax)~~ y split button (menú y estados): hechos en Unreleased. La animación de ancho del menú sigue como no-goal explícito (ver la tabla de componentes).
6. ~~Densidad global~~: hecha en Unreleased (`src/density.css`).
7. ~~Vectores exactos del loading indicator~~: hecho en 0.14.0 (muestreo de los cubics exactos).
8. ~~`prefers-contrast: more`~~: hecho en 0.15.0 (`src/contrast.css`), con `forced-colors`.
9. ~~Bottom app bar~~: hecha en Unreleased; drag handle independiente hecho en 0.14.0.
10. ~~Previews de estados~~: revisados; añadidos los deshabilitados de bottom app bar (los ejes variables ya están).
11. ~~Comparativa documentada con kits web~~: hecha arriba, sin adoptarlos como canon.
12. **Regresión visual (hecho en 0.11.0)**: Playwright con 320/600/1440, claro/oscuro, RTL, 200 % y reduced motion.
13. ~~Helper WAAPI para springs interrumpibles~~: no-goal hasta que un consumidor pida física interrumpible.
14. ~~Colocación de menús al hacer scroll~~: hecha en Unreleased con la pila de capas y la recolocación al hacer scroll/resize; los menús abiertos recalculan lado y medida.

## Plan de implementación por verticales

| Vertical | Contenido | Verificación |
|---|---|---|
| **A. Motion** | **Hecho en 0.7.0**: tokens de springs, `linear()` generado, fallback y migración de morphs. El helper WAAPI interrumpible es no-goal. | Tests de tokens, preview de movimiento, reduced motion, comparación visual. |
| **B. Button group** | **Hecho en 0.8.0**: overflow, `animateWidth` y selección conectada con behavior opcional. | Tests de estados, 320 px, RTL y teclado; pendiente probar con lector de pantalla real. |
| **C. Wavy + shapes** | **Hecho en 0.9.0**: wavy lineal/circular, seis formas con morph y preview interactiva. | Tests de geometría y contrato CSS, verificación manual en Chrome, reduced motion y preview de formas; matriz en 0.12.1; pendiente lector de pantalla real. |
| **D. Variantes 1.5** | **Hecho en 0.10.0**: app bar, toolbar, search, chips, text fields, menús, listas, time picker vibrant y caret. | Tests de estados/geometría y previews; el scroll llegó en 0.12.0; pendiente lector de pantalla real; matriz en 0.12.1. |
| **E. Calidad** | **Hecho en 0.11.0**: ejes `GRAD`/`wdth`/`slnt`, preview, fixture visual y capturas Playwright (7), docs y release. | Suite 77/77 + 7 capturas en 0.11.0; matriz en 0.12.1; pendiente lector de pantalla real. |
| **F. Time scroll** | **Hecho en 0.12.0**: columnas 100×120 con slot 52, snap, teclado, periodo y `time-scroll.js`; sin bucle infinito. | Tests puros y Playwright (6) en Chromium, Firefox y WebKit; axe WCAG 2.1 A/AA; pendiente lector de pantalla real. |
| **G. Matriz y CI** | **Hecho en 0.12.1–0.12.2**: Playwright en Chromium/Firefox/WebKit, axe, workflow de GitHub Actions (unitarios + `test:ci`), caché y artefactos. | 92/92 en local; CI verde en push y PR; sin capturas pixel en CI (puerta local). |
| **H. Accesibilidad** | **Hecho en 0.13.0**: axe en 47 páginas, 7 overlays con foco/Tab/Escape/retorno y regiones con scroll alcanzables. | `test:visual` 80; `test:ci` 83; pendiente lector de pantalla real. |
| **I. Vectores exactos** | **Hecho en 0.14.0**: 35 formas exactas opt-in, siluetas del loading muestreadas de los cubics y drag handle independiente. | 95/95; `test:matrix` 92; bottom app bar no (sin producto). |
| **J. Alto contraste** | **Hecho en 0.15.0, corregido en 0.16.0 (A4)**: `prefers-contrast: more` (textos, rellenos de rol y contenedores ≥7:1, foco 4 px, bordes) y `forced-colors` en `src/contrast.css`. | 114/114; `contrast.spec.mjs` mide filled/tonal, los cuatro roles y sus contenedores; captura de alto contraste regenerada. |
| **K. Capturas del time picker** | **Hecho en 0.15.1**: 6 referencias (esfera vibrant/clara, entrada, scroll y 320) en Chromium. | 95/95; `test:visual` 86; `test:matrix` 98. |
| **Q. Revisión móvil 0.17.0** | **Hecho (M-01/M-02/M-04)**: los tooltips se abren con un toque corto y se cierran al tocarlos otra vez, al tocar fuera o con `Esc`; el panel compacto del tema claro (drawer) y el panel oscuro (rail) crecen en móvil; el tooltip rico estático (`#tt-rico-open`) cabe entero de 320 a 600 px. Puertas nuevas: geometría a 320–505/600 px con axe móvil a 320–430, tooltip táctil y tooltip estático en Chromium y WebKit; la versión de respaldo de la portada se contrasta con package.json. | 115/115; `test:matrix` 188; `test:ci` 173. |
| **P. Auditoría C3** | **Hecho**: `SECURITY.md` (reporte privado por Advisories), `CODE_OF_CONDUCT.md`, plantillas de issue/PR, Dependabot semanal y workflow visual manual; bottom app bar y docs internas documentados como fuera de alcance. | Sin cambios de test; CI y release verdes. |
| **O. Auditoría C2** | **Hecho**: sin variables sin usar ni asignaciones inútiles (ESLint), 20 selectores duplicados eliminados (Stylelint) y ambos lints en CI; deshabilitados (3,06:1, exención 1.4.3), tracking ±0,05 px y `corner-full` 999 documentados. | 114/114; `lint:js` y `lint:css` verdes; `test:matrix` 180. |
| **N. Auditoría C1** | **Hecho**: alias `./components/*` y `./behaviors/*`, presupuesto `npm run size` (CSS 182,9/200 KiB, JS 67,5/75 KiB, tarball ≈325/400 KiB) en CI y en `release:check`, y decisión de no publicar `dist` ni tipos compilados (se publican declaraciones `.d.ts` fuente de los behaviors y `publint --strict` valida el empaquetado). | 114/114; `publint --strict` verde; `size` en CI. |
| **M. Auditoría B2** | **Hecho (B2a y B2b)**: `html-validate` en CI, 41 botones y 32 inputs con `type`, 22 formularios con submit, `inert` en el rail, licencia MIT/Apache aclarada y reflow a 320 px + 200 % en las 47 páginas (0 desbordes, antes 26). | 114/114; `validate:html` 0 errores (9 avisos); `test:matrix` 180. |
| **L. Auditoría 0.15.1** | **Hecho en 0.16.0 (A5/5) y B1**: diálogo con scroll, 20 behaviors, axe WCAG 2.2 en Chromium/WebKit, `prefers-contrast` ≥7:1, release con Trusted Publishing, demo sin Google Fonts y fase C completa (C1–C3). | 114/114; `test:matrix` 180; release `v0.17.0`; Lighthouse 702 KiB, 0 externos y CLS 0. |

Cada vertical debe ser un PR independiente y mergeable. No mezclar motion con
button group ni shapes con tipografía.

## Definición de “fiel” para este paquete

Una implementación es fiel si cumple estas cinco capas, en orden:

1. **Tokens**: nombres y valores M3, con fallback documentado.
2. **Geometría**: medidas y variantes publicadas.
3. **Estados**: reposo, hover, foco, pulsado, seleccionado, deshabilitado.
4. **Movimiento**: misma semántica (espacial vs efectos, duración, overshoot),
   no necesariamente la misma física.
5. **Accesibilidad**: foco, teclado, nombres, contraste, reduced motion.

Si una capa no se puede cumplir en CSS, se documenta como **desviación web** y
se prueba que el fallback sigue siendo usable.

## Riesgos y preguntas abiertas

- **Soporte de `linear()`**: es la vía más directa para springs; hay que fijar
  el fallback para navegadores sin soporte.
- **Alcance de formas**: implementar 35 formas en CSS es caro y fácil de
  desincronizar. Conviene un subconjunto con recetas.
- **Compose cambia**: la referencia `androidx-main` puede ir por delante de la
  versión estable. Fijar una versión (1.5) para la auditoría.
- **M3 docs vs Compose**: algunas páginas no publican cifras y el blog se sirve
  como shell; cuando no haya fuente, se marca `No verificado`.
- **Expanded list / adaptive layouts**: confirmar si son requisito de producto
  antes de añadirlos. Bottom app bar ya está implementada.

## Evidencia de la auditoría

- Componentes locales: `README.md:148-183` y `src/components/`.
- Tokens: `src/tokens.css`, `src/colors.css`, `src/base.css`.
- Pruebas: toda la suite (`tests/*.test.mjs`) → **494/494**; Playwright → **650** en Chromium/Firefox/WebKit (15 capturas + 284 + 124 + 227); `test:ci` 635 (4 omitidos) y `test:visual` 299. Tamaño: CSS 224,1/240 KiB · JS 113,0/116 KiB · npm 438,5/450 KiB · 1699,9/1792 KiB (113 ficheros).
- CI: `.github/workflows/ci.yml` ejecuta unitarios y `test:ci` (635: comportamiento, axe y overlays en Chromium; axe y móvil en WebKit; comportamiento y scroll/drag en Firefox y WebKit) en cada push y PR; en fallo sube `test-results/` con traza y capturas. CI no compara píxeles: las 15 capturas de `chromium-visual` son una puerta local.
- Previews: `preview/typography.html`, `preview/schemes.html`, `preview/motion.html`, `preview.html`; fuentes self-host en `preview/fonts/` (466 KB, 173 iconos; rutas relativas; Lighthouse 702 KiB, 0 externos, CLS 0).
- Generador de springs: `scripts/springs.mjs`, `scripts/generate-springs.mjs`.
- Documentación de auditoría de componentes: interna y no versionada; no forma parte del PR.
- Código Compose: enlaces de la tabla de referencias.

## Accesibilidad automatizada y revisión de `incomplete` (F-06)

`tests/visual/_axe.mjs` ejecuta axe con los tags `wcag2a`, `wcag2aa`,
`wcag21a`, `wcag21aa`, `wcag22a`, `wcag22aa` y `best-practice`, y activa
`target-size` (la única regla 2.2 de axe 4.14, deshabilitada por defecto).
Bloquea **cualquier** violación, también las best-practice de rol y landmark,
y deja todas las violaciones y los `incomplete` en
`ds-reports/axe-annex/<motor>/<página>.json` (gitignored) para revisarlos.
`a11y.spec.mjs` corre en **Chromium y WebKit**; Firefox cubre comportamiento
(menús, carousel, densidad, split button, bottom app bar y behaviors) y
scroll/drag.

Tras A3: **0 violaciones** (WCAG y best-practice) en las 47 páginas en ambos
motores y **`target-size` en 0**. Las regresiones de F-13 que se corrigieron:

| Página | Antes | Ahora |
|---|---|---|
| `side-sheet` | 5 × `aria-allowed-role` (`<aside role="dialog">`) | `<div role="dialog">` |
| `toolbar` | 7 × `aria-allowed-role` (`<footer role="toolbar">`) | `<div role="toolbar">` |
| `search` | `landmark-unique` (formularios «Búsqueda» repetidos) | un nombre por demo |
| `gallery` | `landmark-one-main` (`<main>` oculto en la vista de lista) | un `<main>` que envuelve los dos paneles |
| `date-picker` | 35 × `aria-prohibited-attr` (`aria-label` en `abbr`; en axe 4.14 era `incomplete`, no violación) | el nombre largo va en la celda `columnheader`; el `abbr` conserva `title` |
| `app-bar` | 2 × `aria-prohibited-attr` (div con `aria-label`; `incomplete`) | `role="region"` en los contenedores con scroll |

### `incomplete` revisados

Con el viewport de la suite (600×900, oscuro) quedan **257 `color-contrast`** y
**2 `label-content-name-mismatch`** en Chromium (256 y 2 en WebKit). Ninguno es
una violación: axe no puede determinar el fondo. Se revisaron midiendo píxel a
píxel (captura con el texto visible y sin él, peor píxel visible del glifo):

| Causa que reporta axe | Nodos | Lectura |
|---|---:|---|
| fondo con degradado | 90 | carrusel (velo + imagen) y hojas: contraste medido ≥ 4.5:1 |
| pseudo-elemento (capa de estado M3) | 45 | hover/foco/pulsado de botones: ≥ 4.5:1 salvo el caso corregido |
| parcialmente tapado por otro elemento | 36 | texto detrás de hojas, menús y barras; una parte queda tapada |
| tapado por otro elemento | 39 | igual: el texto visible conserva ≥ 4.5:1 |
| solape parcial | 2 | texto tras el rail expandido |
| contenido corto (dígitos del dial) | 36 | 6.09:1 |
| solo caracteres no textuales (`kbd`, `code`) | 8 | ≥ 4.5:1 |
| sin valor (campo vacío) | 1 | no hay texto que medir |

Resultado: **247 nodos ≥ 4.5:1** (≥ 3:1 en texto grande), **9 ocultos** por un
overlay opaco (no aplica) y **1 sin texto**. La revisión encontró un fallo real:
el subtítulo de la tarjeta `--filled --dragging` quedaba en **4.25:1** sobre la
capa de arrastre del 16 %; ahora usa `on-surface` mientras dura el arrastre
(**7.78:1**). Los 2 `label-content-name-mismatch` son el avatar de búsqueda: el
nombre accesible es «Cuenta de Ana» y la inicial «A» es decorativa
(`aria-hidden`), así que no hay defecto.

### Checklist manual WCAG 2.2

| Criterio | Cómo se comprobó | Resultado |
|---|---|---|
| **2.4.11** Foco no oculto (mínimo) | foco programático en cada control de los dos demos de app bar con scroll; el centro del control no puede ser otro elemento (`elementFromPoint`) | 0 controles tapados |
| **3.3.7** Entrada redundante | el paquete no incluye flujos multi-paso; los formularios de las previews no vuelven a pedir un dato ya aportado | no aplica |
| **1.4.12** Espaciado de texto | overrides de 1.5 de línea, 0.12 de letra, 0.16 de palabra y 2 de párrafo en las 47 páginas, comparando recortes antes/después | sin recortes nuevos salvo el clamp de 2 líneas del carrusel (texto completo en `title`), el dial del time picker (overflow visible) y la elipsis documentada de la acción de snackbar |
