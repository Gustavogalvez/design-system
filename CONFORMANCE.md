# Conformidad M3 Expressive — auditoría web

> Fecha: **2026-12-04** · Base: `@gustavogalveza/design-system@0.6.1` ·
> Alcance: adaptación web token-first, no un port de Android.

Este documento responde a una pregunta concreta: **qué tan fiel es el paquete a
Material 3 Expressive y qué conviene hacer después**. No implementa componentes:
fija la referencia, mide la brecha y prioriza.

## Resumen ejecutivo

El paquete cubre la **base visual** (color, tipografía, forma, elevación,
espaciado, estados) y varios componentes Expressive **total o parcialmente**.
La suite pasa 19 pruebas; la validación visual se hará en la vertical de calidad.

La brecha principal no es “faltan colores o clases”. Es **comportamiento**:

| Prioridad | Brecha | Por qué importa |
|---|---|---|
| **P1** | Movimiento con física real (springs) | Es el rasgo que más distingue a Expressive; hoy se aproxima con `cubic-bezier`. |
| **P1** | Button group Expressive completo | Faltan overflow menu, animación de ancho y selección conectada; es un componente central de M3E. |
| **P2** | Wavy progress | Componente Expressive publicado y hoy declarado fuera de alcance. |
| **P2** | Biblioteca de formas y morph | Solo el loading indicator usa 7 formas aproximadas; no hay API general para `MaterialShapes`. |
| **P2** | Variantes Expressive 1.5 | App bar con colapso, toolbar con overflow, search con morph de ancho y variantes 1.5, chips con morph, text fields expresivos, menús selectable/checkable, listas segmented, time picker y tooltip expresivos. |
| **P2** | Ejes variables de tipografía | La escala está, pero `GRAD`/`wdth`/`slnt` no se exponen ni se prueban. |
| **P3** | Cobertura y exactitud | Vectores exactos del loading, bottom app bar, drag handle, `prefers-contrast`, previews de ejes. |

**Decisión recomendada:** no perseguir paridad pixel a pixel con Compose. Cerrar
primero **motion + button group**, después **wavy progress + shapes**, luego las
**variantes 1.5** y dejar el resto documentado como adaptación web.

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
| Color roles | **Cumple** | 57 roles hex + `source` en `src/colors.css:11-133`; pares `on-*` medidos ≥4.5:1 en `tests/tokens.test.mjs` | Los contenedores suaves quedan en 1.0–1.3:1 contra `surface`, como el baseline M3. Dynamic color y niveles de contraste son de plataforma. | P3 |
| Tipografía | **Parcial** | 15+15 estilos y 45 alias emphasized en `src/tokens.css:89-184`; alturas por idioma en `src/base.css:334-369` | Faltan tokens/preview de ejes `GRAD`, `wdth`, `slnt`; la fuente la sirve el consumidor. | P2 |
| Forma | **Parcial** | Escala de 10 pasos en `src/tokens.css:186-196`; morph de botones/icon buttons/split/segmented | No hay API de las 35 `MaterialShapes`; el loading indicator usa 7 siluetas aproximadas (`src/components/loading-indicator.css:20-45`). | P2 |
| Movimiento | **Parcial** | 16 duraciones y curvas expressive/standard en `src/tokens.css:198-250` | No hay damping/stiffness ni springs reales; `cubic-bezier` no reproduce la física. Decisión: `linear()` generado + WAAPI opcional. | **P1** |
| Elevación | **Cumple** | Niveles 0–5 en `src/tokens.css:252-258` | La sombra exacta es traducción web; no se promete dp. | — |
| Capas de estado | **Cumple** | `--state-*` en `src/tokens.css:260-264` | — | — |
| Contraste del usuario | **No cumple** | README declara `prefers-contrast` no soportado | Implementar un bloque de alto contraste o mantenerlo como límite explícito. | P3 |
| Densidad | **Parcial** | `--density-1/2/3` solo en segmented (`src/components/segmented-button.css:271-280`) | No hay densidad global; se decide por componente. | P3 |

## Matriz de componentes Expressive

| Componente | Estado | Evidencia local | Brecha / decisión web | Prioridad |
|---|---|---|---|---|
| App bars | **Parcial** | `small`, `medium`, `medium-flexible`, `large`, `large-flexible` en `src/components/app-bar.css:87-128` | Las flexibles son estáticas: abrazan el contenido y no colapsan por scroll. El propio archivo dice que el colapso no es CSS (`app-bar.css:9`). | P2 |
| Buttons | **Cumple** | Tallas XS–XL, formas, colores y `aria-pressed` en `src/components/button.css:238-279` | — | — |
| Toggle button | **Cumple** | Variante de alternancia en `src/components/button.css:238-279` | Compose 1.5 tiene API propia; el CSS cubre el estado visual y accesible. | — |
| Button groups | **Parcial** | `standard` y `connected` en `src/components/button-group.css:1-200` | Sin overflow menu, sin `animateWidth` y sin selección conectada. Es el mayor hueco de componente. | **P1** |
| Split button | **Parcial** | Menú con `behaviors/menu.js`, formas y estados en `src/components/split-button.css` | El menú se ancla a la flecha y no hay animación de ancho; documentado. | P3 |
| FAB y FAB menu | **Cumple** | FAB menu con foco, teclado, cascada y estados de elevación en `src/components/fab-menu.css` | El ítem va 0 en reposo/disabled, 4 en hover y 3 en foco/pulsado; reposo/disabled los cubre `tests/tokens.test.mjs` y los estados `tests/p3.test.mjs`. | — |
| Icon buttons | **Cumple** | Tallas, formas y estados en `src/components/icon-button.css` | — | — |
| Toolbars | **Parcial** | Docked, floating y vibrant en `src/components/toolbar.css` | No hay overflow menu; `behaviors/toolbar.js` solo hace roving tabindex. Compose 1.5 incluye overflow en FloatingToolbar. | P2 |
| Loading indicator | **Parcial** | Morph de 7 formas con `clip-path` en `src/components/loading-indicator.css:20-45` | Los vectores son aproximaciones muestreadas, no los trazados originales; documentado como D1. | P3 |
| Progress | **Parcial** | Linear/circular en `src/components/progress.css` | **Wavy no implementado**; el propio archivo lo declara (`src/components/progress.css:17-20`). | P2 |
| Carousel | **Parcial** | Multi-browse, hero, center-aligned hero y uncontained en `src/components/carousel.css:303-363` | El scroll es nativo; no hay parallax ni física de gesto Android. | P3 |
| Search | **Parcial** | Docked y expanded en `src/components/search.css` | El ancho no morpha al enfocar y faltan variantes 1.5 (`AppBarWithSearch`, full-screen contained). | P2 |
| Navegación | **Cumple** | Bar, rail y drawer, incluido rail modal en `src/components/navigation-*.css` | — | — |
| Chips | **Parcial** | Variantes y estados en `src/components/chip.css` | La selección conserva el radio; Compose 1.5 publica shape-morphing al seleccionar. | P2 |
| Cards, diálogos, sheets, snackbar, tabs | **Cumple** | Componentes y estados en `src/components/` | Decisiones de kit documentadas en `~/PROJECT/design-system-docs/components/` (fuera del repo). | — |
| Text fields | **Parcial** | Outlined/filled en `src/components/field.css` | Faltan variantes expresivas 1.5: `roundedShape`, `tonalColors` y label Inside/Cutout. | P2 |
| Menús | **Parcial** | `menu.css` y `behaviors/menu.js` | Sin submenús ni `menuitemradio`/`menuitemcheckbox`; Compose 1.5 los publica. | P2 |
| Listas | **Parcial** | Lista expresiva en `src/components/list.css` | Falta la variante segmented de ListItem que publica Compose 1.5. | P2 |
| Checkbox, radio, switch y slider | **Cumple** | Componentes en `src/components/` | Radio/switch usan 150 ms por excepción documentada. | P3 |
| Date picker, badge, divider | **Cumple** | `src/components/` | Cobertura baseline; no se identificó una variante Expressive 1.5 que cambie el contrato. | — |
| Time picker y tooltip | **Parcial** | `src/components/time-picker.css`, `src/components/tooltip.css` | Compose 1.5 añade `VibrantTimePickerDialog`, time picker scrollable y tooltip con caret/posicionamiento configurable; no implementados. | P2 |
| Bottom app bar | **No cumple** | No existe `src/components/bottom-app-bar.css` | M3 la publica, pero no es un diferenciador Expressive. Implementar solo si el producto la necesita. | P3 |
| Drag handle | **Parcial** | Handle del bottom sheet en `src/components/bottom-sheet.css:288-310` | No hay componente independiente; la versión exacta de Compose que lo introdujo no se verificó. | P3 |
| Expanded list | **No verificado** | Solo hay `ExpandedListTokens` en Compose; no se confirmó página M3 ni API estable | No se prioriza sin fuente canónica. | — |
| Adaptive layouts | **No aplica al paquete** | No hay scaffolds; el paquete ofrece CSS responsive | Navigation suite, list-detail y supporting pane son shells de producto; se documentan como recetas, no como port de Compose. | — |

## Matriz de plataforma y no objetivos

| Área | Decisión |
|---|---|
| Dynamic color / HCT en runtime | **No aplica**. El paquete es CSS; se puede generar la paleta en build con MCU y publicar roles. |
| Haptics, predictive back, overscroll, system bars | **No aplica**. Son APIs de Android. |
| 35 formas exactas | **No cumple**. No hay API de formas; solo 7 siluetas aproximadas en loading. Se implementará un subconjunto con `clip-path`. |
| Física de springs exacta | **Parcial**. Se aproxima con `linear()` y se ofrece WAAPI opcional; no se promete paridad con Compose. |
| Fuentes | **Consumidor**. El paquete no sirve Roboto Flex ni Material Symbols. |
| Terceros (`md3.io`, React/Angular) | **No canónicos**. Se pueden comparar, no copiar como especificación. |

## Backlog priorizado

### P1 — Diferenciadores Expressive

1. **Motion springs**
   - Publicar damping/stiffness de `ExpressiveMotionTokens` y `StandardMotionTokens`.
   - Generar curvas `linear()` equivalentes para CSS y dejar `cubic-bezier` como fallback.
   - Ofrecer un helper WAAPI opcional para gestos interrumpibles.
   - Migrar primero los componentes con morph: button, icon button, split, segmented, FAB menu.
   - Criterio: el movimiento se percibe como Expressive sin JS obligatorio; con `prefers-reduced-motion` no hay desplazamiento.

2. **Button group Expressive**
   - Overflow menu cuando no caben los ítems.
   - `animateWidth` al pulsar (expansión del ítem y compresión de vecinos).
   - Selección conectada single/multi con forma y estado accesible.
   - Criterio: mismo markup que hoy; el comportamiento se añade con un módulo opcional.

### P2 — Componentes y tokens

3. **Wavy progress** (linear y circular si M3 lo publica).
4. **MaterialShapes**: subconjunto curado + utilidad de morph; no implementar las 35 a ciegas.
5. **Ejes tipográficos**: tokens `GRAD`/`wdth`/`slnt` y preview con la fuente servida.
6. **Variantes Expressive 1.5**: colapso de app bar, overflow de toolbar, morph de ancho y variantes `AppBarWithSearch`/full-screen contained de search, chips con morph, text fields expresivos, menús selectable/checkable, listas segmented, `VibrantTimePickerDialog`/time picker scrollable y tooltip con caret. Cada una con decisión “implementar o documentar”.

### P3 — Cobertura y exactitud

7. Split button (animación de ancho) y carousel (parallax), si el producto los necesita.
8. Densidad por componente (hoy solo segmented) o exclusión explícita.
9. Vectores exactos del loading indicator (si se consigue la fuente).
10. `prefers-contrast: more` o declaración definitiva de no soporte.
11. Bottom app bar y drag handle independiente, si el producto los necesita.
12. Previews de ejes variables y estados que aún no se demuestran.
13. Comparativa documentada con kits web de terceros, sin adoptarlos como canon.
14. Regresión visual (transversal): Playwright con 320/600/1440, claro/oscuro, RTL, 200 % y reduced motion.

## Plan de implementación por verticales

| Vertical | Contenido | Verificación |
|---|---|---|
| **A. Motion** | Tokens de springs, `linear()` generado, fallback, migración de morphs | Tests de tokens, preview de movimiento, reduced motion, comparación visual. |
| **B. Button group** | Overflow, `animateWidth`, selección conectada, teclado | Tests de estados, 320 px, RTL, foco, `aria-pressed`/`aria-selected`. |
| **C. Wavy + shapes** | Wavy progress, subset de `MaterialShapes`, utilidad de morph | Tests de UI, reduced motion, contraste, preview de formas. |
| **D. Variantes 1.5** | App bar, toolbar, search, chips, text fields, menús y listas | Tests de estados y previews por componente. |
| **E. Calidad** | Regresión visual, ejes de fuente, docs, release | Suite completa, capturas base, `verificar-*`, changelog. |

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
- **Bottom app bar / expanded list / adaptive layouts**: confirmar si son
  requisito de producto antes de añadirlos.

## Evidencia de la auditoría

- Componentes locales: `README.md:148-183` y `src/components/`.
- Tokens: `src/tokens.css`, `src/colors.css`, `src/base.css`.
- Pruebas: `tests/tokens.test.mjs`, `tests/p3.test.mjs` (19/19).
- Previews: `preview/typography.html`, `preview/schemes.html`, `preview.html`.
- Documentación externa de componentes: `~/PROJECT/design-system-docs/components/`
  (fuera del repositorio, no forma parte del PR).
- Código Compose: enlaces de la tabla de referencias.
