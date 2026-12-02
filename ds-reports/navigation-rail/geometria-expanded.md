# Navigation rail — geometría y tokens (auditoría adversaria)

Rama: `feat/nav-rail-expressive` · Fecha: 2026-12-02 · Viewport: 1280 × 900 (Chrome headless, fuentes cargadas, consola vacía).

Probe: `tools/probes/nav-rail-geometry.js`
Comando: `.\tools\ds-probe.ps1 -Page preview/navigation-rail.html -Local -Eval .\tools\probes\nav-rail-geometry.js -Mode json`

Solo lectura: no se ha modificado el repositorio. Los casos que el preview no
cubre (narrow sin divisor, etiquetas largas, expanded sin header, expanded con
menú + FAB, borde de `forced-colors`) se montan como copias en un contenedor
oculto en memoria y se retiran al terminar.

## Veredicto

**Geometría conforme en los estados por defecto**: collapsed 96/44/4, narrow 80,
expanded 260 con clamp 220–360, ítem 64, píldora 56 × 32 y 56 × (ancho − 32),
header que empuja sin tapar y separaciones 4/6. **Sin P1.**

Quedan **2 P2** (etiquetas largas: el alto del ítem cambia y, en expanded, la
píldora se estira de 56 a 84) y **3 P3** (token `header-min` sin cablear,
`--narrow --divided` descentra la píldora 0,5 px y `forced-colors` añade 1 px de
borde que reduce el contenido). Los P3 son de borde o deuda de tokens; los P2
solo aparecen con etiquetas que envuelven a 3+ líneas.

## 1. Collapsed por defecto (`#completo`)

| Medida | Esperado | Medido | |
|---|---|---|---|
| Ancho del contenedor | 96 | **96** | ✅ |
| TopSpace sin header | 44 | **44** (`padding-block-start` 44; primer destino a 44) | ✅ |
| Separación entre destinos | 4 | **4 y 4** (`gap: 4px`) | ✅ |
| Ítem | 64 de alto | **96 × 64** | ✅ |
| Píldora (indicador) | 56 × 32 | **56 × 32**, radio **999 px** | ✅ |
| Icono dentro de la píldora | 24, a 16 del borde | **24**, a **16** horizontal y **4** vertical | ✅ |
| Etiqueta respecto a la píldora | 4 | **4** (`indicatorToLabelGap`) | ✅ |
| Icono → etiqueta (visual) | — | **8** = 4 de padding de la píldora + 4 de gap | ✅ (ver nota) |
| Píldora centrada en el rail | 0 | **0** | ✅ |
| ContainerShape | CornerNone | `border-radius: 0px` | ✅ |
| ContainerElevation | Level0 | `box-shadow: none` | ✅ |

Nota: `NavigationRailVerticalItem.IconLabelSpace` 4 es el hueco entre el
indicador y la etiqueta; al sumar los 4 px de padding interno de la píldora, la
distancia visual icono→etiqueta es 8. No es una desviación.

## 2. Narrow (`#estrecho`)

| Caso | Ancho | Ítem | Píldora izq./der. | Centro |
|---|---|---|---|---|
| `--narrow` puro (copia) | **80** | 80 | **12 / 12** | 0 ✅ |
| `--narrow --divided` (preview) | **80** | **79** | **11,5 / 12,5** | **−0,5** |

El ancho de contenedor se cumple en ambos (80, `box-sizing: border-box`), pero el
divisor de 1 px resta 1 px al content box y la píldora queda 0,5 px a la
izquierda. Ver P3-2.

TopSpace 44 y separación 4 se mantienen en narrow.

## 3. Expanded (`#expandido`)

| Medida | Esperado | Medido | |
|---|---|---|---|
| Ancho por defecto | 260 | **260** | ✅ |
| Clamp | 220 / 360 | 200→**220**, 400→**360**, 300→**300**, 220→**220**, 360→**360**, restaurado **260** | ✅ |
| Ítem | 64 | **64** | ✅ |
| Ítem en fila | row | flex-direction **row**, `align-items: center` | ✅ |
| Padding del ítem | 16 | `padding-inline-start` **16 px** | ✅ |
| Gap icono–etiqueta | 8 | **8** | ✅ |
| Icono | 24, a 16 | **24**, `left` **16** desde el rail | ✅ |
| Etiqueta | a 48 | `left` **48** desde el rail (16 + 24 + 8) | ✅ |
| Píldora alto | 56 | **56** (`inset-block-start` 4) | ✅ |
| Píldora ancho | ancho − 32 | **228** = 260 − 2 × 16 | ✅ |
| Radio de la píldora | 999 | **999 px** | ✅ |
| Separación entre destinos | 6 | **6, 6, 6** | ✅ |
| ContainerShape | CornerNone | `border-radius: 0px` | ✅ |
| ContainerElevation | Level0 | `box-shadow: none` | ✅ |

## 4. Header

| Caso | Alto del header | Primer destino desde el borde | ¿Tapa? | |
|---|---|---|---|---|
| Collapsed sin header | — | **44** (TopSpace) | — | ✅ |
| Collapsed con menú + FAB (`#menu`) | **120** = 8 + 40 + 8 + 56 + 8 | **124** = 120 + gap 4 | **no** (124 > 120) | ✅ |
| Expanded con menú (`#expandido`) | **56** = 8 + 40 + 8 (mínimo declarado 44) | **62** = 56 + gap 6 | **no** | ✅ |
| Expanded sin header (copia) | — | **44** | — | ✅ |
| Expanded con menú + FAB (copia) | **120**; FAB extended **98,86 × 56**, etiqueta visible | **126** = 120 + gap 6 | **no** | ✅ |

El header crece con el contenido y **desplaza** los destinos (no hay
solapamiento ni posicionamiento absoluto). Con header, el rail pone
`padding-block-start: 0`; sin header conserva 44.

## 5. Etiquetas largas: envoltura, desbordes y alto

Se probaron frases y palabras sin espacios, en copias del rail. **No hay
desborde horizontal en ningún caso** (`scrollWidth == clientWidth` en rail, ítem
y etiqueta; la etiqueta no sale del rail; la página no gana scroll horizontal:
1280/1280).

| Caso | Líneas | Alto del ítem | Píldora | Desborde |
|---|---|---|---|---|
| Collapsed, «Configuración familiar extendida» | 3 | **96** (era 64) | 56 × 32 | no |
| Collapsed, frase de 79 caracteres | 8 | **176** | 56 × 32 | no |
| Collapsed, «Electroencefalografista» | 2 | **80** | 56 × 32 | no |
| Collapsed, palabra de 48 caracteres | 4 | **112** | 56 × 32 | no |
| Expanded, «Configuración familiar extendida» | 2 | **64** | **56** × 228 | no |
| Expanded, frase de 79 caracteres | 4 | **92** | **84** × 228 | no |
| Expanded, «Electroencefalografista» | 1 | **64** | **56** × 228 | no |
| Expanded, palabra de 48 caracteres | 2 | **64** | **56** × 228 | no |

Dos hechos medidos:

1. **Collapsed**: el ítem crece con cada línea (64 → 96 → 176). La píldora no se
   deforma porque el indicador tiene `block-size` fijo de 32, pero el ritmo de 64
   se rompe y no hay recorte ni elipsis.
2. **Expanded**: el ítem no crece hasta 3 líneas (2 líneas = 40 px de etiqueta
   caben en los 52 px útiles). A partir de 3 líneas crece (4 líneas → 92) y la
   píldora **se estira a 84**, porque se dimensiona con `inset-block: 4px` y no
   con `block-size: 56px`: en una caja de 92 px el hueco entre insets es 84. Es
   una violación directa de `ActiveIndicatorHeight 56` en un estado alcanzable.

Ver P2-1 y P2-2.

## 6. `prefers-reduced-motion` y `forced-colors`

Extraído de `document.styleSheets` (reglas del componente dentro de cada media):

| Media | Declaraciones que afectan a layout | Efecto medido |
|---|---|---|
| `prefers-reduced-motion: reduce` | **ninguna** (solo `transition: none` en 6 selectores) | geometría idéntica ✅ |
| `forced-colors: active` | **`border-inline-end: 1px solid CanvasText`** en `.m3-navigation-rail` | content box 96 → **95**, centro de la píldora **−0,5 px** |

El resto de reglas de `forced-colors` son color, `content: none` y
`outline-color`. Simulación del borde (misma declaración, medida en copia):
rail 96, contenido 96 → 95, centro de píldora 0 → −0,5. Ver P3-3.

## 7. Modal (tokens de contenedor)

| Medida | Esperado | Medido | |
|---|---|---|---|
| Ancho | 220–360, 260 por defecto | **260** | ✅ |
| ModalContainerShape | CornerLarge | `border-start-end-radius` / `border-end-end-radius` **16 px** = `--md-sys-shape-corner-large` | ✅ |
| ModalContainerElevation | Level2 | sombra **igual** a `--md-sys-elevation-level-2` | ✅ |
| Ítem | fila, 64 | **row**, **64** | ✅ |

## 8. Cableado de tokens

Todos los tokens de la tabla se declaran en `.m3-navigation-rail` y se aplican,
salvo uno:

| Token | Declarado | Usado | |
|---|---|---|---|
| ContainerWidth / NarrowContainerWidth | 96 / 80 | 96 / 80 | ✅ |
| ContainerWidthMinimum / Maximum | 220 / 360 | `clamp()` 260 | ✅ |
| TopSpace | 44 | no-header 44 | ✅ |
| ItemVerticalSpace / ContainerVerticalSpace | 4 / 6 | 4 collapsed, 6 expanded | ✅ |
| ActiveIndicatorWidth / Height | 56 / 32 | 56 × 32 | ✅ |
| ActiveIndicatorHeight (horizontal) | 56 | 56 (con 1–2 líneas) | ⚠️ P2-1 |
| IconSize | 24 | 24 | ✅ |
| ActiveIndicatorIconLabelSpace / IconLabelSpace | 8 / 4 | 8 / 4 | ✅ |
| LeadingSpace / FullWidthLeadingSpace | 16 | 16 | ✅ |
| NavigationRailBaselineItem height | 64 | 64 | ✅ |
| ContainerShape / Elevation | CornerNone / Level0 | 0 / none | ✅ |
| ModalContainerShape / Elevation | CornerLarge / Level2 | 16 / level-2 | ✅ |
| **HeaderSpaceMinimum** | **40** | **no se usa**: `header { min-block-size: var(--…-top-space) }` = **44** | ⚠️ P3-1 |

## Hallazgos

### P1

Ninguno.

### P2-1 · La píldora expanded se estira con el ítem (56 → 84)

`navigation-rail.css` define la píldora con `inset-block: calc((64 − 56) / 2)` y
sin `block-size`. Mientras el ítem mide 64 el resultado es 56, pero si la
etiqueta fuerza un ítem más alto, la píldora ocupa `alto − 8`:

- medido con una etiqueta de 4 líneas: ítem **92**, píldora **84 × 228**;
- el token `NavigationRailHorizontalItem.ActiveIndicatorHeight = 56` deja de
  cumplirse.

Afecta al punto 2 (píldora 56) y al 5 (cambio de alto). No hay desborde: el
crecimiento es ordenado.

Sugerencia: fijar `block-size: var(--…-indicator-height-expanded)` y centrar con
`inset-block: 50%` + `translate`, o limitar la etiqueta a 2 líneas
(`-webkit-line-clamp: 2`) para que el ítem nunca pase de 64.

### P2-2 · En collapsed el ítem crece sin límite al envolver la etiqueta

El ítem solo tiene `min-block-size: 64`, sin `block-size` ni recorte. Una
etiqueta normal de 3 líneas lo lleva a 96; una frase de 79 caracteres, a 176.
No hay desborde horizontal ni recorte de texto, pero se pierde la altura de 64
y la separación visual constante entre destinos.

Afecta al punto 5 («sin cambios de alto al envolver etiquetas»).

Sugerencia: decidir explícitamente entre (a) permitir 2 líneas máximo con
elipsis, o (b) documentar que el ítem crece y ajustar la expectativa del punto 5.
Hoy el CSS comenta que la etiqueta «solo envuelve cuando la palabra no cabe»,
pero no acota el número de líneas.

### P3-1 · `--m3-navigation-rail-header-min` (40) declarado y sin usar

`--m3-navigation-rail-header-min: 40px` se declara en la línea 44 pero no
aparece en ninguna otra regla; el header usa
`min-block-size: var(--m3-navigation-rail-top-space)` (44). El token
`NavigationRailBaselineItem.HeaderSpaceMinimum` no está cableado. Sin impacto
visual (los headers reales miden 56/120 por el botón y el FAB), pero es deuda de
tokens y contradice la tabla.

Sugerencia: usar `var(--m3-navigation-rail-header-min)` en el header, o eliminar
la variable si 44 es deliberado.

### P3-2 · `--narrow --divided` descentra la píldora 0,5 px

Con `box-sizing: border-box`, el borde de 1 px del divisor reduce el content box
a 79. La píldora de 56 queda a **11,5 / 12,5** (centro −0,5) en lugar de
12 / 12. `--narrow` solo cumple 12 / 12. El preview de `#estrecho` usa
`--divided`, así que el caso visible es el descentrado.

Sugerencia: dibujar el divisor con `box-shadow: inset -1px 0` o
`outline`/`background` para no tocar el content box, o compensar el padding.

### P3-3 · `forced-colors` añade 1 px de borde y mueve el contenido

La regla `@media (forced-colors: active) { .m3-navigation-rail { border-inline-end: 1px solid CanvasText } }`
es la única declaración de layout del bloque. Medido: content box 96 → 95 y
centro de la píldora 0 → −0,5. Es coherente con separar el rail del contenido,
pero incumple literalmente «forced-colors no altera la geometría».

Sugerencia: mismo arreglo que P3-2 (borde que no consuma caja) si se quiere
geometría idéntica; si se acepta, documentarlo.

## Contraste con `verificacion.md`

La tabla de `verificacion.md` (§1) dice «Header · mínimo 40 · 56 con menú +
FAB». La medición independiente da:

- expanded con **solo menú**: 56 (correcto);
- collapsed con **menú + FAB**: **120**, no 56;
- expanded con menú + FAB: **120**.

Además, `verificacion.md` declara «sin P1 ni P2 abiertos»; esta auditoría
encuentra los dos P2 de etiquetas largas descritos arriba. No contradice el
estado por defecto (que sí pasa), pero el criterio 5 del encargo no se cumple
literalmente.

## Límites de la medición

- `prefers-reduced-motion` no se emula por CDP en `ds-probe.ps1`: se verificó
  por introspección de las reglas (`CSSMediaRule`) y porque el bloque solo
  declara `transition`. Cero propiedades de layout.
- `forced-colors` se verificó igual (introspección) más una simulación del único
  borde declarado en una copia. No se dispone de emulación real de medios en el
  runner.
- Las etiquetas largas se prueban sobre copias en memoria; el preview no las
  incluye.
