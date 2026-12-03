# Card — paridad con el Material 3 Design Kit

**Veredicto: paridad alta.** El paquete ya acertaba en lo caro: radio 12, `surface`,
`surface-container-low` y `surface-container-highest` en las tres variantes, borde de
1 `outline-variant` en la de contorno, la escalera de elevación de la variante
elevada (1 → 2 → 1 → 1), la capa de estado con `currentColor` y el anillo de foco a
3/2. Pero modelaba **media tarjeta**: una caja con 16 de relleno donde el consumidor
colocaba párrafos. El kit tiene tres slots (cabecera de **72**, media a sangre,
contenido de **16 con bloques a 32**), una barra de acciones de **40 con gap 8** y una
**segunda orientación** de 80 de alto con media de 80 × 80. Faltaba todo eso, y la
variante rellena se desviaba en el foco y el pulsado (**nivel 0** donde el kit
publica **1**). Se añaden los slots, la horizontal, el estado de arrastre y se
corrige la escalera de la rellena; el resto se conserva.

No se tocó ningún behavior (la tarjeta no tiene) ni el anillo global de `base.css`.
Se mantienen las clases públicas `m3-card`, `--outlined`, `--elevated`, `--filled`,
`--interactive`, `--disabled` y `__media`; son nuevas `--horizontal`, `--dragging`,
`__header`, `__content`, `__headline`, `__title`, `__subtitle`, `__body` y
`__actions`, y los diez tokens `--m3-card-*`. Una tarjeta **sin** slots sigue
funcionando igual: conserva sus 16 de relleno y no impone ritmo entre sus hijos.

Fecha: 2026-12-02 · Rama `feat/m3-kit-parity` · Base `953c383`, árbol limpio.
Fuente: espejo `figma/material3` — página **Cards** (`55141:14171`),
`COMPONENT_SET` **Stacked card** (`52346:27573`, 6 variantes = 3 estilos × 2
layouts) y **Horizontal card** (`52350:27876`, 6), más los tres bloques de estado
**Card states/Outlined** (`52347:27855`), **/Elevated** (`52350:27635`) y
**/Filled** (`52350:27728`), 5 variantes cada uno (Enabled, Hovered, Focused,
Pressed, Dragged). Consultas con `figma-local.mjs` (`tree`, `node`) leyendo
`absoluteBoundingBox`, `padding`, `itemSpacing`, `cornerRadius`, `clipsContent`,
`fills`, `strokes`, `effects`, `opacity` y las variables ligadas. Medición:
`tools/ds-probe.ps1` (Chrome local, `deviceScaleFactor 1`, `document.fonts.ready`)
con `tools/probes/card-kit.js` y `tools/cdp-states.js` con
`tools/probes/card-states.js` (fuerza `:hover`, `:active` y `:focus-visible`
reales, emula alto contraste y puntero grueso). Los probes viven en
`C:\...\Proyecto predeterminado\tools`, fuera del repositorio del paquete, así que
no entran en el commit.

## 1. Matriz del kit

| Elemento | Nodo | Tamaño | Notas |
|---|---|---|---|
| `Stacked card` | `52346:27573` | 1216 × 1041 | 6 variantes: `Style` Outlined/Elevated/Filled × `Layout` Slot/Media & text |
| `Style=Outlined, Layout=Media & text` | `52346:27574` | 360 × **480** | Fondo `surface` + borde 1 `outline-variant`, radio **12** |
| `Style=Elevated, Layout=Media & text` | `52350:27693` | 360 × 480 | Fondo `surface-container-low`, elevación 1 |
| `Style=Filled, Layout=Media & text` | `52350:27738` | 360 × 480 | Fondo `surface-container-highest`, sin sombra |
| `Layout=Slot` | `58710:12662`… | 360 × 480 | Marcador de posición (slot vacío); no es una variante de producto |
| `Header` (slot) | `58710:12847` | 360 × **72** | `padding 12/4/12/16`, fila centrada |
| — bloque de texto | `58710:12848` | 292 × 48 | `itemSpacing 16`; texto 236 + avatar 40 |
| — `Header` / `Subhead` | `58710:12851` / `12852` | 236 × 24 / 20 | 16/24 **Medium** + 14/20 Regular, los dos `on-surface` |
| — icon button | `58710:12853` | 48 × 48 | Target 48 con capa de 40; a 4 del borde final |
| `Media` (slot) | `58710:12854` | 360 × **188** | A sangre: 360 de ancho en una tarjeta de 360 |
| `Text content` (slot) | `58710:12856` | 360 × **220** | `padding 16` los cuatro lados, `itemSpacing 32` |
| — `Title` / `Subtitle` | `58710:12858` / `12859` | 328 × 24 / 20 | 16/24 Medium `on-surface` + 14/20 Regular `on-surface-variant`, **pegados** (0) |
| — cuerpo | `58710:12860` | 328 × 40 | 14/20 `on-surface-variant`, dos líneas |
| — `Actions` | `58710:12861` | 328 × **40** | `itemSpacing 8`, alineado al final; botones de 100/82 × 48 (target) |
| `Horizontal card` | `52350:27876` | 1216 × 229 | Mismas 6 variantes |
| `Style=Outlined…` | `52350:27877` | 360 × **80** | Radio 12, borde 1 `outline-variant` |
| — `Content` | `58710:12944` | 280 × 80 | `padding 16`, `itemSpacing 16` |
| — texto | `58710:12946` | 192 × 48 | 24 + **4** + 20 = 48 |
| — `Media` | `58710:12949` | 80 × **80** | Pegada al borde final, a sangre |

El set mide 1216 de ancho porque ordena las seis variantes en tres columnas de 360.
El «Slot» de `Layout` es un marcador (`57314:35499`) que el kit usa para mostrar
dónde va contenido arbitrario: no modela anatomía, así que la paridad se hace contra
`Media & text`, que es la tarjeta real.

### Colores resueltos contra las variables

| Uso | Variable | Claro | Rol |
|---|---|---|---|
| Fondo elevada | `54778:452` | `#F7F2FA` | `surface-container-low` |
| Fondo rellena | `54778:455` | `#E6E0E9` | `surface-container-highest` |
| Fondo contorno | `54778:426` | `#FEF7FF` | `surface` (la misma de side sheet y tabs) |
| Borde del contorno | `54778:431` | `#CAC4D0` | `outline-variant` |
| Título y subhead de cabecera | `54778:427` | `#1D1B20` | `on-surface` |
| Subtítulo y cuerpo | `54778:429` | `#49454F` | `on-surface-variant` |
| Capa de estado | `55001:406` | `#1D1B20` | `on-surface` al 8 / 10 / 10 / 16 % |
| Anillo de foco | `54778:412` | `#625B71` | `secondary` (ver §6.1) |

Los roles coinciden uno a uno con los del paquete. Los hex no: el paquete usa la
paleta violeta que genera `scripts/generate-theme.ts` (`surface #fef7ff`,
`surface-container-low #faf0ff`, `surface-container-highest #ecdcff`,
`outline-variant #bea9da`). Es una desviación **global** de paleta, fuera del alcance
del componente (§6.2).

### Elevación y estados

| Variante | Reposo | Hover | Foco | Pulsado | Arrastrada |
|---|---|---|---|---|---|
| Elevada | **1** | **2** | **1** | **1** | **4** |
| Rellena | 0 | **1** | **1** | **1** | **3** |
| Contorno | 0 | **1** | 0 | 0 | **3** |

Sombra por estado (`effects`): nivel 1 = `0 1 3 1 / 0 1 2 0`, nivel 2 =
`0 2 6 2 / 0 1 2 0`, nivel 3 = `0 4 8 3 / 0 1 3 0`, nivel 4 = `0 6 10 4 / 0 2 3 0`.
El foco de la de contorno **no** sube la elevación y el de la elevada se queda en el
nivel de reposo. Capas: hover `0.08` (`52347:27857`), foco `0.10`
(`52347:27861`), pulsado `0.10` (`52347:27863`), arrastrada `0.16` (`52347:27865`).

## 2. Anatomía del kit, en dp

```
  0
 12  padding del Header
 48  target de la acción (capa de 40, icono de 24)
 12  padding del Header
 72  → empieza la media
188  media a sangre (360 × 188)
260  → empieza el contenido
 16  padding
 24  título
 20  subtítulo            (pegados: 0)
 32  hueco entre bloques
 40  cuerpo (dos líneas de 20)
 32  hueco entre bloques
 40  acciones (dos botones de 40 de caja)
 16  padding
480
```

Horizontal: 80 = 16 + 48 + 16, con el texto 24 + 4 + 20 y la media de 80 × 80 al
final. El alto de 480 y el de 80 son el lienzo del componente, no una altura mínima
que el paquete deba fijar: la caja mide lo que mide su contenido.

## 3. Diferencias encontradas

| Medida | Kit | Antes | Después |
|---|---|---|---|
| Radio | 12 | 12 | idem ✓ |
| Relleno del contenido | 16 los cuatro lados | 16 en la tarjeta entera | 16 en el slot ✓ |
| Cabecera · alto | 72 | **no existe** | 72 ✓ |
| Cabecera · padding | 12 / 4 / 12 / 16 | **no existe** | 12 / 4 / 12 / 16 ✓ |
| Título ↔ subhead | 0 (contenido) · 4 (cabecera y horizontal) | **no había bloques**: 0 entre párrafos | 0 · 4 ✓ |
| Bloques del contenido | 32 | **0** | 32 ✓ |
| Título | 16/24, peso 500 | 16/24, **peso 700** (`--emphasized` del preview) | 16/24, 500 ✓ |
| Subtítulo y cuerpo | 14/20, `on-surface-variant` | 14/20, `on-surface` (heredado) | 14/20, `on-surface-variant` ✓ |
| Subhead de cabecera | 14/20, `on-surface` | **no existe** | 14/20, `on-surface` ✓ |
| Acciones | 40 de caja, gap 8, al final | **no existe** | 40 / 8 / final ✓ |
| Media apilada | A sangre, 360 × 188 | A sangre con márgenes negativos, alto del consumidor (120 en el preview) | A sangre, alto del consumidor (188 en el preview) ✓ |
| Media horizontal | 80 × 80 al final | **no existe** | 80 × 80 ✓ |
| Orientación horizontal | 360 × 80 | **no existe** | `flex`, 80 con texto de una línea ✓ |
| Elevada | 1 / 2 / 1 / 1 (reposo/hover/foco/pulsado) | 1 / 2 / 1 / 1 | idem ✓ |
| Rellena · foco | 1 | **0** | 1 ✓ |
| Rellena · pulsado | 1 | **0** | 1 ✓ |
| Contorno | 0 / 1 / 0 / 0 | 0 / 1 / 0 / 0 | idem ✓ |
| Arrastrada | 4 · 3 · 3, capa 16 % | **no existe** | `--dragging` ✓ |
| Fondo elevada | `surface-container-low` | idem | idem ✓ |
| Fondo rellena | `surface-container-highest` | idem | idem ✓ |
| Fondo contorno | `surface` + borde 1 `outline-variant` | idem | idem ✓ |
| Anillo de foco | 3 px a 2, `secondary` | 3 px a 2, `primary` | 3 px a 2, `primary` (§6.1) |
| Tarjeta sin slots | no la modela | 16 de relleno, sin ritmo | idem ✓ |

## 4. Cambios

### `src/components/card.css`

1. **Tokens del componente** (10, todos usados): `--m3-card-padding` (16; también es
   lo que la media cancela), `--m3-card-block-gap` (32), `--m3-card-inline-gap` (16),
   `--m3-card-headline-gap` (0), `--m3-card-header-block-size` (72),
   `--m3-card-header-padding-block` (12), `--m3-card-header-padding-inline` (16 4),
   `--m3-card-actions-block-size` (40), `--m3-card-actions-gap` (8) y
   `--m3-card-horizontal-media-size` (80).
2. **`__header`**: `flex`, 72 de alto mínimo, `padding 12 / 4 / 12 / 16`, gap 16.
   Acepta título + subhead (`__headline`), un avatar y la acción final; el ancho lo
   pone `flex: 1 1 auto` sobre el bloque de texto.
3. **`__content`**: `grid` con `padding: 16` y `gap: 32`, los tres bloques del kit.
4. **`__headline`** (`grid` 0, 4 en la cabecera y en la horizontal), **`__title`**
   (title-medium `on-surface`), **`__subtitle`** y **`__body`** (body-medium
   `on-surface-variant`; el subhead de la cabecera va en `on-surface` porque así lo
   pinta el kit).
5. **`__actions`**: `flex`, al final de la línea, gap 8, 40 de caja mínima y
   `flex-wrap: wrap` (§6.4).
6. **`__media`**: la sangra sigue siendo `calc(100% + padding * 2)` con márgenes
   negativos, pero ahora lee `--m3-card-padding`, que vale 0 cuando hay slots. Así la
   media llega al borde en las dos formas de marcar la tarjeta y no hace falta
   ningún margen especial.
7. **`--horizontal`**: la tarjeta pasa a `flex`; el contenido a `flex` con gap 16 y la
   media a 80 × 80 al final, con `align-self: stretch` para que acompañe al alto de
   la fila. Al ser el último hijo, en RTL cambia de lado solo.
8. **Elevación de la rellena**: el foco y el pulsado suben a **nivel 1** (antes
   volvían a 0). Va en reglas propias con la misma especificidad que el hover y
   después, para que `:active` y `:focus-visible` ganen cuando coinciden con él.
9. **`--dragging`**: estado que el kit publica y el paquete no tenía. Capa al 16 %
   (`--state-dragged`, token que ya existía y estaba sin usar), nivel 4 en la elevada
   y 3 en la rellena y la de contorno, y `cursor: grabbing`. Es solo CSS: la clase la
   pone quien implementa el arrastre.
10. Las reglas de hover, pulsado y foco llevan ahora `:not(.m3-card--dragging)`:
    mientras se arrastra, el estado del puntero no debe ganar. Sin esa guarda el
    hover (8 %) pisaba la capa de arrastre (16 %) y el nivel 2 pisaba el 4.
11. Cabecera del archivo reescrita con la geometría publicada (cabecera 72, bloques
    32, acciones 40, horizontal 80) y la escalera por variante.

La compatibilidad se resuelve con `:has()` (ya usado en el paquete por split-button,
tabs, field y progress): `.m3-card:has(> :is(__header, __content))` baja
`--m3-card-padding` a 0 y cada slot pone el suyo. Sin slots, la tarjeta se comporta
exactamente como antes. No se toca el movimiento (mismos springs), ni el alto
contraste, ni el movimiento reducido, ni `[hidden]`.

### `preview/card.html`

Reescrito con la anatomía del kit y nueve bloques: apilada con media y acciones (las
tres variantes), apilada sin media ni acciones, horizontal (con y sin media),
interactivas, como botón, arrastrada, deshabilitada, contenido sin espacios y la
forma sin slots. La media de la apilada mide 188 (el valor del kit), el avatar es la
elipse de 40 `primary-container` del kit y las acciones son botones reales del
paquete (40 de caja). Las notas de la página citan las medidas medidas, no las
supuestas.

## 5. Verificación

```powershell
.\tools\ds-probe.ps1 -Page preview/card.html -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\card-kit.js
.\tools\ds-probe.ps1 -Page preview/card.html -Width 320 -Height 800 -Mode json -Local
& "C:\Program Files\nodejs\node.exe" tools\css-audit.js (Resolve-Path design-system).Path
& "C:\Program Files\nodejs\node.exe" tools\motion-audit.js (Resolve-Path design-system).Path
```

- **Consola**: `[]` en 1280 × 900 y en 320 × 800.
- **Desborde**: 0 en el documento (`docOverflowX 0`) y 0 en las 20 tarjetas
  (`scrollWidth == clientWidth`, `scrollHeight == clientHeight`) en las dos
  anchuras. `preview/carousel.html` a 320 sigue en `docOverflowX 0`; los elementos
  que asoman de la ventana son los del `scroller` horizontal, que es su diseño.
  (§7 suma una tarjeta de demo y vuelve a medir: 21 y 0.)
- **css-audit**: 42 archivos, **570 → 580** definidas y **546 → 557** usadas, 0
  problemas. Las 10 nuevas son los tokens de card; la usada de más es
  `--state-dragged`, que estaba en `tokens.css` sin usar y ahora la consume
  `--dragging`. Las 2 «usadas y no definidas» y las 25 «definidas y no usadas» son
  de la base (antes 26: una era `--state-dragged`).
- **motion-audit**: 37 archivos, P1 0 · P2 6 · P3 4, idéntico a la base; `card.css`
  no aparece en ningún aviso.

### 1280 × 900

| Escenario | Caja | Cabecera | Media | Contenido | Acciones |
|---|---|---|---|---|---|
| Apilada con media y acciones | 361 × **482** | 72 · 12/4/12/16 · gap 16 | 359 × **188**, sangra | 359 × **220** · 16 · **32** | 327 × **40** · gap **8** · al final |
| Apilada sin media ni acciones | 361 × 130 | — | — | 359 × 128 · 16 · 32 | — |
| Horizontal con media | 361 × **82** | — | **80 × 80** al final | 279 × 80 · 16 · **16** | — |
| Horizontal sin media | 361 × 82 | — | — | 359 × 80 | — |
| Interactiva | 361 × 338 | — | 359 × 188 | 359 × 128 | — |
| Como botón | 361 × 130 | — | — | 359 × 128 | — |
| Arrastrada | 361 × 78 | — | — | 359 × 76 | — |
| Deshabilitada | 361 × 130 | — | — | 359 × 128 | — |
| Sin slots (con media) | 361 × 214 | — | 359 × 120, sangra | — | — |

La caja mide **2 px más que el kit** (482 frente a 480) porque el paquete dibuja el
borde de 1 con `border-box` en las tres variantes y el kit lo hace con `strokeAlign:
INSIDE`: la media también mide 359 en una tarjeta de 361. El contenido, la cabecera y
las acciones caen en la retícula exacta del kit (16/17 de inset = 1 de borde + 16).

### 320 × 800

| Escenario | Caja | Cabecera | Media | Contenido | Acciones |
|---|---|---|---|---|---|
| Apilada con media y acciones | 272 × 502 / 482 | 72 | 270 × 188 | 270 × 240 / 220 | 238 × 40 |
| Apilada sin media ni acciones | 272 × 150 | — | — | 270 × 148 | — |
| Horizontal con media | 272 × 106 / 126 | — | 80 × 104 / 124 | 190 × 104 / 124 | — |
| Horizontal sin media | 272 × 82 | — | — | 270 × 80 | — |
| Interactiva | 272 × 338 | — | 270 × 188 | 270 × 128/148 | — |
| URL larga | 240 × 170 | — | — | 238 × 168 | — |
| Sin slots | 272 × 106 | — | — | — | — |
| Sin slots con media | 272 × 214 | — | 270 × 120, sangra | — | — |

La horizontal crece cuando el título parte a dos líneas y la media la acompaña
(`align-self: stretch`); el kit solo dibuja el caso de una línea. Nada desborda.

### Estados (pseudo-clases reales, `cdp-states.js`)

| Variante | Reposo | Hover | Pulsado | Foco visible |
|---|---|---|---|---|
| Elevada | nivel 1 · capa 0 | nivel 2 · capa **0.08** | nivel 1 · capa **0.10** | nivel 1 · capa **0.10** · anillo **3 px / 2** |
| Rellena | nivel 0 | nivel 1 · 0.08 | nivel 1 · 0.10 | nivel 1 · 0.10 · anillo 3 / 2 |
| Contorno | nivel 0 | nivel 1 · 0.08 | nivel 0 · 0.10 | nivel 0 · 0.10 · anillo 3 / 2 |

Con ratón real sobre la elevada: 1 → **2** (capa 0.08) → **1** (capa 0.10) → **1** con
anillo. Arrastrada: **4 / 3 / 3** con capa **0.16** y `cursor: grabbing`.
Deshabilitada: opacidad **0.38**, `pointer-events: none`, elevación de reposo.
La capa se tiñe con `currentColor` (`on-surface`), no con un literal.

### Accesibilidad

- **Rol y nombre**: la tarjeta interactiva expone `role=link` con el nombre compuesto
  por título + subtítulo + cuerpo («Elevada 1 → 2 en hover La sombra…»), sin nodos
  sueltos que el lector tenga que recomponer.
- **Foco**: anillo de 3 px a 2 de distancia que sigue el radio de 12; no lo recorta el
  `overflow: clip` porque el `outline` de un elemento no se recorta a sí mismo. Los
  botones de la barra de acciones quedan a 16 del borde, así que su anillo tampoco se
  corta.
- **Alto contraste**: fondo plano, borde `CanvasText`, sin sombra en las tres
  variantes, capa forzada a `CanvasText` para que el 8/10 % siga viéndose y
  deshabilitada en `GrayText`.
- **Puntero grueso**: el objetivo es la tarjeta entera (361 × 338 en la interactiva).
- **Movimiento reducido**: `transition: none`; la elevación y la capa cambian de golpe.

### Contraste (tema oscuro del paquete)

| Elemento | Sobre | Ratio |
|---|---|---|
| Título (`on-surface`) | `surface-container-low` | 14,80:1 |
| Cuerpo (`on-surface-variant`) | `surface-container-low` | 8,08:1 |
| Cuerpo | `surface-container-highest` | 6,65:1 |
| Cuerpo | `surface` | 8,43:1 |
| Borde del contorno (`outline-variant`) | `surface` | 2,10:1 |

El borde es decorativo (no es un control ni la única señal de la tarjeta) y va con el
mismo rol y grosor que `m3-divider`; el texto queda muy por encima de 4,5:1.

## 6. Desviaciones y descartes

1. **Color del anillo de foco.** El `Focus indicator` del kit usa `secondary`
   (`54778:412`, `#625B71`). El paquete pinta **todos** los anillos con `primary`
   desde `base.css`; cambiarlo solo aquí abriría una excepción visible en una página
   con tarjetas y tablas. Se conserva `primary` (medido: `rgb(225, 203, 255)`, el
   `primary` oscuro, a 3 px y 2 de distancia). Mismo criterio que bottom sheet y side
   sheet.
2. **Paleta.** Los roles son idénticos (surface / container-low / container-highest /
   outline-variant) pero los hex no, porque el paquete usa la paleta violeta de
   `scripts/generate-theme.ts`. Es un token global: se anota, no se toca (§PLAN).
3. **Glifo de la acción de cabecera.** El kit reserva un target de **48** y deja el
   icono de 24 a 16 del borde con 4 de padding. El `m3-icon-button` del paquete tiene
   caja de **40** (target de 48 centrado), así que con el mismo padding de 4 el glifo
   queda a **13**. Se mantiene el 4 medido: es el valor del kit y el icon button puede
   cambiarse por cualquier otra cosa; moverlo a 8 lo ataría a un consumidor concreto.
4. **Acciones que envuelven.** El kit no deja envolver (`layoutWrap: NO_WRAP`); aquí
   `flex-wrap: wrap` con el mismo gap. A 320 una etiqueta larga desbordaría la
   tarjeta, y el desborde se paga antes que el ritmo. En el caso del kit (dos botones
   de 40) no se activa nunca.
5. **Alto de la media.** Los 188 del kit son el hueco que queda en su lienzo de 480
   (72 + 188 + 220), no un token publicado. El paquete deja el alto al consumidor —
   `object-fit: cover` y ancho completo — y el preview pone 188 para reproducir la
   medida. Fijarlo en el componente rompería las tarjetas con otra proporción.
6. **Alto y ancho de la tarjeta.** 480 y 80 son el lienzo del componente. La tarjeta
   del paquete es fluida y mide lo que mide su contenido; el kit no publica
   `minHeight` ni `maxWidth` de tarjeta.
7. **`Layout=Slot`.** Es un marcador de posición del kit (un slot vacío con su propia
   tarjeta de muestra): no modela anatomía y no se replica. La tarjeta sin slots del
   paquete cubre el caso «contenedor con relleno» sin inventar una variante.
8. **Borde de la media horizontal.** El `Media` del kit lleva un trazo de 1
   `outline-variant` en tres lados (arriba, derecha y abajo) y **no** en el izquierdo:
   es un resto del montaje que coincide con el borde exterior de la tarjeta, no una
   línea entre contenido y media. No se replica.
9. **Sin slots.** El kit no tiene tarjeta sin slots, así que no hay referencia: se
   conserva el comportamiento anterior (16 de relleno, sin ritmo entre hijos) para no
   romper a los consumidores de `preview.html` y `preview/list.html`. El ritmo del kit
   lo pone `__content`.
10. **Peso del título.** El preview usaba `title-medium` **enfatizado** (700). El kit
    pinta Roboto **Medium 500**, que es el token base `title-medium-weight`; se usa el
    base y el título se aligera. No hay divergencia con otros contenedores porque el
    paquete no tiene otro componente con `title-medium`.
11. **Interletraje.** El kit usa 0,15 px en el título y 0,25 px en el cuerpo; el
    paquete usa los tokens de la escala (0,0125 em = 0,2 px y 0,0143 em = 0,2 px).
    Es el mismo caso del resto de componentes: la escala es global y no se reescribe
    por tarjeta.

## 7. Re-verificación adversaria

**Veredicto: paridad alta confirmada, con cuatro correcciones.** La geometría del kit
(cabecera 72, contenido 16 con bloques a 32, acciones 40 con gap 8, horizontal 80 con
media 80 × 80), la escalera de estados, la capa de arrastre y la media a sangre resisten
la medición con pseudo-clases reales, RTL, alto contraste y 200 % de texto. Lo que no
resistía era el **contrato de los slots nuevos fuera de su sitio canónico**: dos
combinaciones legítimas de clases públicas (`--horizontal` + `__actions`, `--horizontal`
+ `__body`) aplastaban el título a una columna de 25–50 px, y `__actions` como hermana de
`__header` perdía el relleno y tocaba el borde. Las cuatro van corregidas y medidas; el
resto se conserva.

Fecha: 2026-12-02 · Rama `feat/m3-kit-parity` · Base atacada `d9d2cf7`. Medición con
`tools/ds-probe.ps1` (`tools/probes/card-kit.js`, `card-adv-matrix.js`,
`card-adv-zoom.js`, `card-adv-hzoom.js`) y `tools/cdp-states.js` (`card-states.js`,
`card-hc.js`, pseudo-clases forzadas, `forced-colors`, puntero grueso y árbol de
accesibilidad). Los probes siguen fuera del repositorio del paquete.

### 7.1 Lo que se confirma, medido

| Prueba | Medida |
|---|---|
| Sin slots (dos párrafos) | 360 × 78, relleno **16/16/16/16**, hijos a 17, sin ritmo impuesto: idéntico a la base (`--m3-card-padding` vale lo mismo que el `--space-4` anterior) |
| Sin slots con media | media **358 × 120** con `start`/`end` 1 (solo el borde), título a 137: el sangrado no cambia |
| `:has()` con 0 hijos | relleno 16; con 1 (`__content`) 0 y el slot pone 16; con 2 (`__header` + `__content`) 72 + 128 y **ni relleno duplicado ni hueco** entre bloques |
| Media antes / después del contenido | a sangre en los dos órdenes (358 en 360; `top` 1 y 129) |
| Media dentro de `__content` | 326, sin sangrar: el slot la recorta a su caja. Es lo esperable; queda anotado |
| Horizontal | **82** con media **80 × 80** al final; sin media, 82; a 320, **106 / 126** cuando el título parte a dos líneas y la media las acompaña (104 / 124) |
| RTL | la media cambia de lado sola (`start` 1) y la cabecera se espeja (título a 60 del borde libre, avatar al otro lado) |
| Estados (pseudo-clases reales) | elevada **1 → 2 → 1 → 1**, rellena **0 → 1 → 1 → 1**, contorno **0 → 1 → 0 → 0**; capas **0.08 / 0.10 / 0.10**; anillo 3 px a 2 en `primary` en las tres, también en la rellena |
| Arrastre | 4 / 3 / 3 con capa **0.16** y `cursor: grabbing`; al quitar la clase vuelve a 1 / 0 sin quedar pegada (medido con 320 ms de espera: la transición no engaña) |
| Alto contraste | borde 1 `CanvasText` en las tres, `box-shadow: none`, capa `CanvasText` con `forced-color-adjust: none`, deshabilitada `GrayText` + 0.38 |
| 200 % de texto | `docOverflowX 0` en 1280 y en 320; las 21 tarjetas del preview con `scroll` 0 |
| Accesibilidad | `role=link`, nombre compuesto («Elevada 1 → 2 en hover La sombra…»), target 361 × 338, anillo 3/2 en `primary` |

### 7.2 P1 y P2 encontrados

| # | Sev. | Combinación | Antes (medido) | Después (medido) |
|---|---|---|---|---|
| 1 | **P1** | `--horizontal` + `__actions` | el título queda en **49,97** de ancho a 360 (los botones 164 y partidos en dos filas); a 320 con 200 % de texto, título de **25,08** y tarjeta de **684** de alto | título 246 / 174 y las acciones a línea completa debajo (246 × 40); tarjeta 138 / 328 |
| 2 | **P2** | `--horizontal` + `__body` | título de **49,63** y cuerpo de 180 **al lado**, no debajo | título 246 y cuerpo 246 debajo; 118 de alto |
| 3 | **P2** | `__actions` hermana de `__header` | botones **al borde** (`start` 1) y pegados a la cabecera: la tarjeta había delegado el relleno y nadie lo devolvía | `padding: 16` → caja de 72 (40 + 2 × 16); botones a 17 |
| 4 | **P2** | `--horizontal` sin `__content` | título a **41,86** (una palabra por línea), media a 116 del borde y 164 de hueco muerto al final | la tarjeta se queda apilada: 198, texto a 16 y media a sangre 358 |
| 5 | P3 | `--horizontal` + `__header` | media a 133 del borde final, con hueco muerto | resuelto por 4: apilada |

El nº 1 es el único que rompe de verdad: es una composición que un consumidor escribe sin
pensar (tarjeta horizontal con «Descartar / Guardar»). El nº 2 no desborda, pero deja el
título en una columna de 50 y el cuerpo al lado. El nº 3 aparece en cuanto se compone
cabecera + acciones sin contenido, que es la otra forma natural de cerrar una tarjeta.

### 7.3 Correcciones

`src/components/card.css`:

1. `--horizontal` solo entra en modo fila con `:has(> .m3-card__content)`. Sin el slot de
   contenido no hay nada que agrupar: la fila comprimía los párrafos sueltos a una palabra
   por línea y dejaba la media a mitad de tarjeta. La media horizontal se condiciona igual,
   así que sin `__content` la tarjeta se comporta como la apilada.
2. `__content` en horizontal pasa a `flex-wrap: wrap` y `__body` / `__actions` toman
   `flex: 1 1 100%`: ocupan la línea entera debajo del título, que conserva su ancho.
3. El título de la horizontal usa `flex: 1 1 0` (base 0) en vez de `auto`: con base
   automática el avatar se iba solo a una segunda línea a 320 y la tarjeta crecía de 106 a
   138. Es el detalle que se coló en la primera pasada de esta revisión y que la medición a
   320 detectó.
4. `__actions` como hija directa de una tarjeta con slots recupera el `padding: 16` que la
   tarjeta ya no pone.

`preview/card.html`: una tarjeta más en «Horizontal» (título, subtítulo, acciones y media)
para que la composición corregida quede a la vista y no vuelva a romperse sin que nadie lo
note. El preview pasa de 20 a 21 tarjetas; §5 lo anota.

Nada de esto toca los estados, la elevación, el arrastre, el alto contraste, el movimiento
reducido ni la media apilada: `css-audit` sigue en **42 archivos, 580 definidas / 557
usadas, 0 problemas** y `motion-audit` en **37 archivos, P1 0 · P2 6 · P3 4**, con
`card.css` fuera de los avisos.

### 7.4 Descartado, con medición

1. **`--horizontal` a 320 con 200 % de texto.** La columna del título queda en 29,7 px
   (32 de relleno + 32 de gap, ambos en `rem`, más 40 del avatar y 80 de la media dentro de
   165) y el título se parte letra a letra: la tarjeta mide 942 y 1134 de alto. No hay
   desborde (`docOverflow` 0), pero es ilegible. Se descarta corregirlo aquí: la única
   salida limpia es una *container query*, y eso exige `container-type: inline-size` en
   **todas** las tarjetas, que rompe el ancho intrínseco de una tarjeta como ítem flex
   (`align-items: flex-start`) para ganar un caso extremo. Se anota como límite conocido de
   la orientación; a 320 sin doblar el texto el diseño es correcto (106 / 126).
2. **La media estirada cuando hay acciones.** Con `align-self: stretch` la media acompaña el
   alto de la fila: 80 × 136 con acciones a 360 y 80 × 184 a 320. Es la misma regla que el
   título de dos líneas (80 × 104 / 124), que el informe ya aceptó; fijarla en 80 × 80
   dejaría un hueco.
3. **Tarjeta con slots y algún hijo suelto.** `:has()` pone el relleno a 0 y el hijo que no
   es slot queda a sangre (medido: `p` a `start` 1). Es el precio de delegar el relleno y
   solo afecta a quien mezcle las dos formas durante una migración; se documenta, no se
   parchea con `:not()` sobre cada hijo posible.
4. **El anillo de foco con `--dragging`.** La capa y la elevación están guardadas con
   `:not(.m3-card--dragging)`, pero el `outline` del foco no. Medido: arrastrando y con
   `:focus-visible` forzado, el anillo sigue ahí. Se conserva: es la única señal de foco y
   con ratón real `:focus-visible` no se activa al arrastrar.
5. **Capa de estado en alto contraste.** Al 8 % sobre `Canvas` es casi invisible. No es de
   este commit (el bloque `forced-colors` no cambió) y el borde de `CanvasText`, que sí es
   visible, distingue las tres variantes.
