# Button — paridad con el Material 3 Design Kit

**Veredicto: paridad alta.** La matriz del kit queda cubierta: cinco tallas
(32 → 136), dos formas (Round/Square), cuatro estados más deshabilitado,
elevación por talla, la capa pulsada al 8 % y el *toggle* con relleno, tinta y
forma propios en las cinco variantes. Se mantienen todas las clases públicas
(`.m3-button`, `--filled`, `--tonal`, `--outlined`, `--text`, `--elevated`,
`--sm`, `__label`) y solo se añaden `--xs`, `--md`, `--lg`, `--xl` y `--square`.
No se tocó ningún token global ni otro componente.

Fecha: 2026-12-02 · Rama `feat/m3-kit-parity` · Base `0e40078`
Fuente: espejo `figma/material3` — página **Buttons** (`55141:14168`),
`COMPONENT_SET` «Button» (`57994:2227`), «Button - tonal» (`58651:11237`),
«Button - outline» (`58650:10213`), «Button - elevated» (`58650:9294`),
«Button - text» (`58650:8094`) y los `Toggle button*` (`57994:2328`,
`58653:17539`, `58653:16237`, `58653:13968`). Consultas con `figma-local.mjs`
(`tree`, `node`, `var`) y lectura directa de `nodes.db`/`variables.json` para
la matriz de 250 variantes.
Medición: `tools/ds-probe.ps1` + `tools/probes/button-kit.js`, Chrome local,
`deviceScaleFactor 1`, fuentes cargadas.

## 1. Anatomía en el kit

Cada `COMPONENT` envuelve un `FRAME Content` (el botón real) dentro de una caja
de 48 de alto: ese 48 es el target táctil, no la altura. Medido el frame
interno:

### Tallas

| `Size` | Alto | Padding X | Padding Y | Gap | Icono | Etiqueta |
|---|---:|---:|---:|---:|---:|---|
| XSmall | 32 | 12 | 6 | 4 | 20 | 14 / 20 · 500 |
| Small | 40 | 16 | 10 | 8 | 20 | 14 / 20 · 500 |
| Medium | 56 | 24 | 16 | 8 | 24 | 16 / 24 · 500 |
| Large | 96 | 48 | 32 | 12 | 32 | 24 / 32 · 400 |
| XLarge | 136 | 64 | 48 | 16 | 40 | 32 / 40 · 400 |

Las cinco variantes comparten padding, gap, icono y tipografía; solo cambian
contenedor, tinta y borde. El padding vertical es exactamente
`(alto − icono) / 2`, así que en CSS basta `min-height` + centrado.

### Forma (`Type`)

| `Size` | Round | Square | Pulsado |
|---|---:|---:|---:|
| XSmall | full (16) | 12 | 8 |
| Small | full (20) | 12 | 8 |
| Medium | full (28) | 16 | 12 |
| Large | full (48) | 28 | 16 |
| XLarge | full (68) | 28 | 16 |

El radio pulsado es el mismo en Round y Square. El `Focus indicator` mide
`caja + 4` (offset 2) con trazo de 3 y radio `+2`, y el borde del `outline`
mide 1 en XS/S/M y **2** en L/XL.

### Color por variante y estado

Medido sobre `Size=Small`, `Type=Round`; el resto de tallas repite el patrón.

| Variante | Contenedor | Tinta | Capa hover | Capa foco | Capa pressed |
|---|---|---|---|---|---|
| filled | `primary` | `on-primary` | on-primary 8 % | on-primary 10 % | on-primary 8 % |
| tonal | `secondary-container` | `on-secondary-container` | on-secondary-container 8 / 10 / 8 % | | |
| elevated | `surface-container-low` | `primary` | primary 8 / 10 / 8 % | | |
| outlined | transparente + borde `outline` | `on-surface-variant` | on-surface-variant 8 / 10 / 8 % | | |
| text | transparente | `primary` | primary 8 / 10 / 8 % | | |

Deshabilitado (las cinco): contenedor `on-surface` **10 %**, etiqueta
`on-surface` **38 %**. El outlined conserva el borde `outline` a contraste
pleno; el elevado pierde la sombra. El texto deshabilitado **también** recibe
el contenedor del 10 %, cosa que el paquete no hacía.

### Elevación del elevado

| Talla | Sombra | Equivalente |
|---|---|---|
| XSmall / Small | 0 1px 2px 30 % + 0 1px 3px 1px 15 % | `level1` |
| Medium | 0 1px 2px 30 % + 0 2px 6px 2px 15 % | `level2` |
| Large / XLarge | 0 1px 3px 30 % + 0 4px 8px 3px 15 % | `level3` |

La sombra **no cambia** entre Enabled/Hovered/Focused/Pressed. El resto de
variantes no tiene efectos en ningún estado.

### Toggle (`Selected`)

Los `Toggle button*` añaden la propiedad `Selected = False | True`. Al
seleccionar, el kit cambia relleno, tinta **y forma**: Round pasa al radio
cuadrado y Square pasa a full; el radio pulsado no cambia.

| Toggle | Off | On |
|---|---|---|
| estándar (filled) | `surface-container` / `on-surface-variant` | `primary` / `on-primary` |
| tonal | `secondary-container` / `on-secondary-container` | `secondary` / `on-secondary` |
| outline | transparente + borde `outline` / `on-surface-variant` | `inverse-surface` / `inverse-on-surface`, sin borde |
| elevated | `surface-container-low` / `primary` | `primary` / `on-primary` (misma sombra) |
| text | — el kit no publica toggle de texto — | — |

## 2. Diferencias encontradas

| # | Kit | Paquete (antes) | Impacto |
|---|---|---|---|
| 1 | XSmall 32 · S 40 · M 56 · L 96 · XL 136 | Solo 40 y 32 (`--sm`) | Faltaban tres tallas |
| 2 | Padding 12 / 16 / 24 / 48 / 64 | 16 en todas (`--sm` incluido) | XS quedaba 4 más ancho; M/L/XL desproporcionados |
| 3 | Gap 4 / 8 / 8 / 12 / 16 | 8 en todas | XS demasiado separado; L/XL demasiado junto |
| 4 | Icono 20 / 20 / 24 / 32 / 40 | 20 siempre | M/L/XL con icono pequeño |
| 5 | Etiqueta 14 / 14 / 16 / 24 / 32 | label-large siempre | M/L/XL con texto pequeño |
| 6 | Tipo Square 12 / 12 / 16 / 28 / 28 | No existía | Sin forma cuadrada |
| 7 | Pressed 8 / 8 / 12 / 16 / 16 | 8 siempre | M/L/XL con esquinas demasiado cerradas |
| 8 | Capa pressed 8 % | `--state-pressed` = 10 % | Pulsado igual que foco, no como hover |
| 9 | Elevado level1/2/3 por talla, fijo | level1, hover level2, pressed level1 | Sombra distinta según estado y talla |
| 10 | Filled/tonal sin sombra | Hover level1, pressed level0 | Sombra que el kit no tiene |
| 11 | Deshabilitado `on-surface` 10 % en todas | 10 % del rol de cada variante; texto sin contenedor | Cinco deshabilitados distintos |
| 12 | Outlined deshabilitado con borde pleno | Borde `outline` al 12 % | Borde casi invisible |
| 13 | Toggle con color/forma propios | Sin estilos de `aria-pressed` | Selección invisible |
| 14 | Texto con padding 16 | Padding 12 | 4 px de diferencia |
| 15 | Borde outlined 2 en L/XL | 1 siempre | Borde fino en tallas grandes |

## 3. Cambios

`src/components/button.css` (solo CSS, sin tocar el behavior):

- **Tallas**: `--xs` (alias de `--sm`), `--md`, `--lg`, `--xl` con altura,
  padding, gap, icono, tipografía, radio cuadrado, radio pulsado, borde y
  elevación. Small sigue siendo el valor por defecto.
- **Variables internas nuevas**: `--m3-button-padding-inline`,
  `--m3-button-gap`, `--m3-button-square-radius`,
  `--m3-button-pressed-opacity`, `--m3-button-elevation` y cuatro
  `--m3-button-label-*`. `--m3-button-height`, `--m3-button-radius`,
  `--m3-button-pressed-radius` y `--m3-button-icon-size` conservan el nombre.
- **Forma**: `--square` cambia el radio de reposo; `aria-pressed="true"` toma la
  forma contraria (Round → cuadrado, Square → full). El pulsado baja al
  `PressedContainerShape` de la talla y no hay `translate` ni `scale`.
- **Capa pulsada**: 8 % local (`--m3-button-pressed-opacity`). No se cambió
  `--state-pressed` en `tokens.css`.
- **Elevación**: el elevado usa `level1`/`level2`/`level3` según talla y ya no
  cambia al pasar el ratón ni al pulsar. Se retiraron las sombras de hover y
  pressed de filled/tonal.
- **Deshabilitado**: una sola regla `on-surface` 10 % / 38 % para las cinco
  variantes, sombra `level0`; el outlined mantiene su borde.
- **Outlined**: el ancho del borde sale de `--m3-button-border-width`
  (1 en XS/S/M, 2 en L/XL).
- **Texto**: padding del kit (16 en S), sin borde.
- **Toggle**: `[aria-pressed="true"]` por variante con los pares del kit
  (primary, secondary, inverse-surface, surface-container) y radio contrario.
  El texto usa `secondary-container`/`on-secondary-container` como
  extrapolación (ver descartes).

`preview/button.html`: nuevas secciones de tamaños, forma, alternancia y estados
corregidos; se actualizó el texto de contrato y las medidas. El resto de
secciones (contexto, RTL, tema claro) se mantiene.

## 4. Antes / después medido

Medido con `tools/probes/button-kit.js` (249 comprobaciones, 0 fallos). Antes
solo existían S/XS y no había forma cuadrada ni toggle, así que la columna
«antes» es el valor único que aplicaba a todas las tallas.

| Métrica | Antes | Después (kit) |
|---|---|---|
| Alturas | 40 / 32 | 32 · 40 · 56 · 96 · 136 |
| Padding X | 16 / 16 (texto 12) | 12 · 16 · 24 · 48 · 64 (texto 16) |
| Gap | 8 / 8 | 4 · 8 · 8 · 12 · 16 |
| Icono | 20 | 20 · 20 · 24 · 32 · 40 |
| Etiqueta | 14/20 · 500 | 14/20 · 16/24 · 24/32 · 32/40 |
| Radio Square | — | 12 · 12 · 16 · 28 · 28 |
| Radio pulsado | 8 | 8 · 8 · 12 · 16 · 16 |
| Capa pressed | 10 % | 8 % |
| Elevado | level1 (hover 2, pressed 1) | level1 · level1 · level2 · level3 · level3 |
| Filled/tonal hover | level1 | sin sombra |
| Deshabilitado | 10 % por rol | on-surface 10 % + tinta 38 % |
| Toggle | — | color + forma por variante |
| Outlined L/XL | borde 1 | borde 2 |

Lecturas del probe: `h/pad/gap/icon/font/weight/radius/pressed` por talla y
variante, radios seleccionados por talla y forma, fondos y tintas de toggle,
deshabilitados, sombras y capas (`hover 0.08`, `focus 0.1`, `pressed 0.08`,
`transform: none`).

## 5. Verificación

```powershell
.\tools\ds-probe.ps1 -Page preview/button.html -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\button-kit.js
# {"checks":249,"failures":0,"console":[]}

.\tools\ds-probe.ps1 -Page preview/button.html -Width 320 -Height 800 -Mode json -Local
# {"ok":true,"console":[]}

# button-group / dialog / card a 320 con el probe de desborde
.\tools\ds-probe.ps1 -Page preview/button.html,preview/button-group.html,preview/dialog.html,preview/card.html -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\overflow-320.js
# overflow 0 en las cuatro páginas · console []

node tools/css-audit.js design-system
# 42 archivos · PROBLEMAS: 0 · ninguna variable nueva sin definir o sin uso

node tools/motion-audit.js design-system
# P1 0 · button.css sin hallazgos (los P2/P3 son previos y de otros archivos)
```

`preview/button-group.html`, `preview/dialog.html` y `preview/card.html` siguen
con consola limpia y sin desborde a 320. En el grupo conectado, el segmento con
`aria-pressed="true"` conserva los radios por esquina del grupo: la regla del
grupo se carga después y gana la cascada, así que no se abre ninguna muesca.

## 6. Desviaciones aceptadas

1. **Paleta.** Los roles coinciden con el kit, pero los valores del paquete
   salen de otra semilla (en oscuro, `secondary-container` es verdoso, no
   `#E8DEF8`). No se toca la paleta: es una decisión de tema, no del botón.
2. **Anillo de foco.** El kit dibuja el foco con `secondary` (`#625B71`, 3 px,
   offset 2). `base.css` usa `primary` para todo el paquete; cambiarlo aquí
   haría que Button fuese el único con anillo distinto. Se anota, no se cambia.
3. **Tracking de Medium.** El kit usa 0,15 px en 16 px; `title-medium` del
   paquete declara 0,0125 em (0,2 px). Se usa el token tipográfico.
4. **Alfa del deshabilitado.** El 38 % de la etiqueta vive en un *fill style*
   (`53699:35860`) que el espejo no exporta: el nodo aparece a alfa 1. Se
   mantiene el 38 % de M3, que es lo que ya usaba el paquete.
5. **Toggle de texto.** El kit no publica «Toggle button - text». Se usa
   `secondary-container`/`on-secondary-container`, el mismo par de selección
   que chips y segmentos, para no inventar roles. Queda como extrapolación
   documentada.
6. **`--sm` cambia de padding.** Era un alias de «32 con padding 16»; el kit
   pide 12. Se conserva la clase, no el valor. Es el único cambio visible para
   consumidores que ya usaban `--sm`.
7. **Grupo conectado + elevado M.** `button-group.css` forzaba `level1` en el
   hover del elevado; con la nueva elevación por talla, un segmento M perdía un
   nivel al pasar el ratón. Corregido en la re-verificación (§7): el grupo repite
   ahora `--m3-button-elevation`.
8. **Target táctil.** El kit envuelve cada talla en una caja de 48; en CSS se
   mantiene el `::after` de 48 (ya existente) en lugar de agrandar la caja, para
   no alterar la altura real del botón.
9. **Borde en L/XL.** El borde outlined de 2 px se declara con
   `--m3-button-border-width`, que también ajusta el target de `::after`; el
   resto de variantes conservan su borde transparente de 1 px.

## 7. Re-verificación adversaria

Fecha: 2026-12-02 · commit auditado `9405914` · rama `feat/m3-kit-parity`.

**Veredicto: paridad alta, verificada y corregida.** La matriz del kit está
completa y las alturas, el padding, el hueco, el icono, la tipografía, la forma,
los radios pulsados, la elevación por talla y la alternancia coinciden. Se
encontraron **dos defectos P2 de producto** que el informe anterior no medía
—el padding vertical del kit y la elevación del elevado dentro de
`button-group`—, un **error de contrato en el preview** y un acoplamiento en
`split-button` que apareció al corregir el padding. Los cuatro quedaron
corregidos. **Ningún P1.** También se descartó una sospecha de P1
(deshabilitado + `aria-pressed`) al medirla.

Esta pasada no se apoya en el informe: se volvieron a medir los nodos
`Content`/`State-layer` de las cinco tallas y se midió el DOM con estados
reales. Herramientas nuevas: `tools/cdp-states.js` (fuerza `:hover`, `:active`
y `:focus-visible` por CDP, emula `forced-colors` y puntero grueso, lee el
árbol de accesibilidad y compone los alfa sobre el fondo) y
`tools/probes/button-adversary.js` (73 casos: 6 tamaños × 5 variantes, forma,
alternancia, deshabilitados, desborde y objetivo táctil). Las transiciones se
desactivan solo para leer el estado final; la lista real de transiciones se
captura antes.

### 7.1 Lo que se volvió a medir en el kit

Nodos del frame interno: XS `58653:14007`, S `58653:14137`, M `58653:14061`,
L `58653:14091`, XL `58653:14115`. El `State-layer` hija declara padding y gap;
el `Content` mide la caja.

| `Size` | Alto | Padding X/Y | Gap | Icono/línea | Etiqueta | Square | Pulsado | Borde outlined |
|---|---:|---:|---:|---:|---|---:|---:|---:|
| XSmall | 32 | 12 / 6 | 4 | 20 / 20 | 14/20 · 500 | 12 | 8 | 1 |
| Small | 40 | 16 / 10 | 8 | 20 / 20 | 14/20 · 500 | 12 | 8 | 1 |
| Medium | 56 | 24 / 16 | 8 | 24 / 24 | 16/24 · 500 | 16 | 12 | 1 |
| Large | 96 | 48 / 32 | 12 | 32 / 32 | 24/32 · 400 | 28 | 16 | 2 |
| XLarge | 136 | 64 / 48 | 16 | 40 / 40 | 32/40 · 400 | 28 | 16 | 2 |

Elevado (`57994:2244`, `2246`, `2242`, `2240`, `2238`; estados S/M en
`58650:9371`/`9491`/`9611` y `9369`/`9489`/`9609`):
`level1`/`level1`/`level2`/`level3`/`level3` y **la misma sombra** en Enabled,
Hovered, Focused y Pressed. Deshabilitado: sin efectos. Alternancia
(`57994:2328` y los sets tonal/outline/elevated): seleccionado Round → radio
cuadrado (S 12, XL 28), seleccionado Square → full (nodo 100; en CSS, media
altura: 16/20/28/48/68), pulsado sin cambios (S 8, XL 16). Deshabilitado +
seleccionado (`58653:20686`, `18456`, `17154`, `15275`) **conserva el radio
seleccionado** y cambia relleno y tinta al par deshabilitado; el outlined
seleccionado pierde el borde. El espejo no exporta el alfa de los *fill styles*
de las capas, así que el 8/10/8 % sigue viniendo de los component tokens y de
la `Opacity-08`; lo que sí se mide en el DOM es que las reglas aplican esos
valores exactos.

### 7.2 Tallas en el DOM (reposo)

Medido a 1280 × 900, `deviceScaleFactor 1`, fuentes cargadas, con icono y
etiqueta reales. Alto computado, no variable CSS:

| Caso | Alto | `padX` | `padY` | Gap | Icono | Fuente | Redondo | Cuadrado | Pulsado |
|---|---:|---:|---:|---:|---:|---|---:|---:|---:|
| por defecto (Small) | 40 | 16 | 9 | 8 | 20 | 14/20 · 500 | 20 | 12 | 8 |
| `--xs` / `--sm` | 32 | 12 | 5 | 4 | 20 | 14/20 · 500 | 16 | 12 | 8 |
| `--md` | 56 | 24 | 15 | 8 | 24 | 16/24 · 500 | 28 | 16 | 12 |
| `--lg` | 96 | 48 | 30 | 12 | 32 | 24/32 · 400 | 48 | 28 | 16 |
| `--xl` | 136 | 64 | 46 | 16 | 40 | 32/40 · 400 | 68 | 28 | 16 |

`padY` es el padding computado; sumado al borde da el inset del kit:
6 / 10 / 16 / 31 / 47 en relleno y **32 / 48 exactos** en outlined L/XL. La
única diferencia es 1 px en relleno L/XL (47 frente a 48), porque
`--m3-button-border-width` vale 2 para el target mientras el borde pintado mide
1. Las cinco variantes comparten altura, padding, gap, icono y tipografía; el
outlined L/XL medido da borde 2 y el texto borde 0.

El probe anterior llamaba `sm` al valor por defecto (monta sin clase), así que
**nunca medía `.m3-button--sm`**. De ahí que no viera que la clase y la talla
«Small» del kit no son la misma cosa: la clase es XSmall (32) desde antes de
este cambio y ahora lleva el padding 12 del kit, no 16.

### 7.3 Estados

Medido con `:hover`, `:active` y `:focus-visible` reales sobre botones visibles
del preview (la capa `::before` no se propaga con `CSS.forcePseudoState` en
Chrome; con ratón sí se mide).

| Estado | Capa `::before` | Radio | Sombra (elevado XL) | `transform` |
|---|---:|---:|---|---|
| Reposo | 0 | 68 | level3 (0 1 3 / 0 4 8 3) | `none` |
| Hover | **0,08** | 68 | level3, idéntica | `none` |
| Pulsado | **0,08** | **16** | level3, idéntica | `none` |
| Foco visible | **0,10** | 68 | level3, idéntica | `none` |

En S el pulsado baja a 8 y el elevado a `level1`; M a 12/`level2`. La lista de
transiciones es `background-color, border-color, border-radius, box-shadow,
color` (0,15 / 0,15 / 0,35 / 0,2 / 0,15 s): no incluye `transform`, tamaño,
padding ni posición. El barrido de reglas `:hover`/`:active`/`:focus` de
`button.css` no declara sombra, `transform`, `scale`, `translate` ni `filter`.

Foco: anillo `3px solid primary` con `outline-offset: 2px`, visible en las cinco
variantes. Deshabilitado en las cinco: fondo `on-surface` 10 %, tinta 38 %,
`box-shadow: none`, contraste compuesto **3,03:1** sobre la superficie oscura
(no desaparece); el outlined conserva borde 1/2 y el texto no. En
`forced-colors`, el borde pasa a `ButtonText`, el deshabilitado a `GrayText` y
el botón de texto conserva borde 0 para no confundirse con outlined.

Alternancia (S): filled `surface-container`/`on-surface-variant` ⇄ `primary`/
`on-primary`; tonal `secondary-container` ⇄ `secondary`; outlined transparente
+ borde ⇄ `inverse-surface`/`inverse-on-surface` sin borde; elevado conserva su
sombra; texto usa el par extrapolado. Radio seleccionado 12 en S y 28 en XL;
Square seleccionado pasa a full (68 en XL). El árbol de accesibilidad devuelve
`role=button`, nombre correcto y **`pressed: true|false`**; el deshabilitado
expone `disabled: true`.

### 7.4 Objetivo, desborde y zoom

Con `pointer: coarse` el `::after` mide, sobre la caja de padding:
**48 / 48 / 64 / 106 / 146** de alto en XS/S/M/L/XL (≥ 48 en todos; el texto,
48 en S y 144 en XL). A 320 px las siete páginas (`button`, `button-group`,
`split-button`, `dialog`, `card`, `snackbar`, `date-picker`) dan
`scrollWidth - clientWidth = 0` y consola vacía. Una etiqueta larga envuelve sin
recortarse: M pasa a 80 de alto y XL a 294 (el kit daría 80 y 296); cero
desborde y `labelClipped: false`. Con el texto al 200 % (raíz a 32 px) XS/S
crecen a 42 y XL sigue en 136, sin desborde; solo el XL de 320 parte una palabra
larga («XLa/rge»), sin recorte ni scroll horizontal: es el precio de no
desbordar con 64 px de padding por lado.

### 7.5 Correcciones

**P2-1 · Falta el padding vertical del kit.** El informe decía que «basta
`min-height` + centrado». Es cierto para una línea, no cuando la etiqueta
parte: el botón crecía con el contenido pegado al borde. Medido antes:
`padding-block` 1 px (el del UA; `button.css` no lo declaraba), una etiqueta de
dos líneas en M metía 48 px en una caja de 56 y en XL 200 px en 204. Corregido
en `button.css` con `padding-block: max(0px, calc((alto − línea) / 2 − borde))`:
el inset exterior pasa a 6 / 10 / 16 / 31 / 47 (32/48 en outlined L/XL), el
alto de una línea no cambia (32/40/56/96/136) y la etiqueta partida recupera el
aire: M 80 y XL 294, frente a 80 y 296 del kit.

**P2-2 · `split-button --sm` y la altura del token.** La parte principal reusa
`.m3-button` pero no fijaba `--m3-button-height`. El padding vertical nuevo lo
destapó en esta pasada: el cálculo tomaba los 40 por defecto y `--sm` medía 40
en vez de los 32 del kit (SplitButtonXSmall). Corregido en `split-button.css`
heredando `--m3-button-height: var(--m3-split-button-height)`. Medido después:
40 por defecto y **32 en `--sm`**, con `padY` 9 y 5 y sin desborde. `--sm` no se
usa en ningún otro CSS; solo en `preview/button-group.html` y
`preview/button.html`, donde el alto sigue en 32.

**P2-3 · El elevado del grupo conectado perdía nivel al pasar el ratón.**
`button-group.css` forzaba `level1` en el hover. Medido antes: segmento M
`level2 → level1` y XL `level3 → level1`; el kit no cambia la sombra entre
estados. Corregido repitiendo `var(--m3-button-elevation)`; medido después: M se
queda en `level2` y XL en `level3` en reposo, hover y pulsado. Los radios por
esquina del grupo tampoco se rompen con `aria-pressed`: el segmento
seleccionado conserva 20/8 (S) y 16/8 (XS), sin muesca.

**P2-4 · El preview enseñaba dos veces XSmall.** La sección «Tamaños» rotulaba
`--sm` como «Small (--sm)», pero `--sm` mide 32: la fila mostraba 32 / 32 / 56
bajo un pie que decía «32 / 40 / 56». Corregido: el botón central es el valor
por defecto (40) y se rotula «Small»; el pie y la nota ya explican que `--sm` y
`--xs` son XSmall. **P3:** el ejemplo XL llevaba `m3-icon--32` mientras el CSS
pinta el icono a 40; se retiró la clase (el tamaño lo manda el botón).

### 7.6 Descartado, con argumento

- **Deshabilitado + `aria-pressed` (sospecha de P1, falsa).** Parecía que las
  reglas de alternancia (especificidad 0,2,0) iban a ganar a
  `.m3-button:disabled` (0,2,0). La regla deshabilitada va después, así que
  gana: medido, el toggle seleccionado y deshabilitado usa fondo 10 %, tinta
  38 % y conserva el radio 12. Coincide con `58653:20686`.
- **Tracking de Medium.** 0,2 px del token frente a 0,15 del kit. Cambiarlo
  desincroniza Button del resto del paquete; se mantiene el token (ya estaba
  documentado).
- **Anillo de foco con `secondary`.** El kit lo pinta así; `base.css` usa
  `primary` para todo el paquete. Se mantiene la coherencia global.
- **Radio interior 8 en el grupo XS.** El kit pide 4 para XS; `button-group.css`
  solo publica 8 (S/M). Es previo a este commit y no lo empeora: la clase `--sm`
  ya medía 32 antes. Queda para la campaña de `button-group`.
- **Inset de 47 en relleno L/XL.** El borde pintado es 1 pero el token de borde
  vale 2 (lo usa outlined y el target). Un píxel; corregirlo exigiría separar
  «borde pintado» de «borde del target» y no compensa.
- **XL a 320 parte palabra.** No hay recorte (`labelClipped: false`) ni scroll;
  con 128 px de padding horizontal el texto tiene que partirse y el kit no
  publica un comportamiento a 320.
- **Alfa del deshabilitado y toggle de texto.** Se mantienen las decisiones 4 y
  5 de §6: el espejo no exporta el alfa y el kit no publica toggle de texto.

### 7.7 Comandos de esta pasada

```powershell
# 73 casos × 4 estados, forced-colors, pointer: coarse, AX y contraste
node tools/cdp-states.js --url http://127.0.0.1:8123/preview/button.html `
  --width 1280 --height 900 --setup tools/probes/button-adversary.js `
  --json $env:TEMP\btn-final.json

# grupo conectado: radios por esquina y elevación en hover/pulsado
node tools/cdp-states.js --url http://127.0.0.1:8123/preview/button-group.html `
  --width 1280 --height 900 --setup tools/probes/button-group-adversary.js

# matriz del kit (249 comprobaciones, 0 fallos) y páginas a 320
.\tools\ds-probe.ps1 -Page preview/button.html -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\button-kit.js
.\tools\ds-probe.ps1 -Page preview/button.html,preview/button-group.html,preview/split-button.html,preview/dialog.html,preview/card.html,preview/snackbar.html,preview/date-picker.html -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\overflow-320.js

node tools/css-audit.js design-system    # 37 archivos · PROBLEMAS: 0
node tools/motion-audit.js design-system # P1 0 (los P2/P3 son previos y de otros archivos)
```

Cifras finales: **249/249** comprobaciones del kit, **292** medidas de estado
(73 × 4), **0** desbordes a 320 en siete páginas, **0** errores de consola,
**0** P1 y **4** P2 corregidos (tres de producto y uno de preview). La altura,
el padding, el gap, el icono, la tipografía, la forma, el pulsado, la elevación,
la alternancia, el deshabilitado y el objetivo táctil quedan alineados con el
kit; el único desvío medido es el píxel de inset en relleno L/XL y los ya
documentados de paleta, foco y tracking.
