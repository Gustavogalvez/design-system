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
7. **Grupo conectado + elevado M.** `button-group.css` fuerza `level1` en el
   hover del elevado; con la nueva elevación por talla, un segmento M pierde un
   nivel al pasar el ratón. Está en otro componente, fuera del alcance de este
   cambio; se anota para la campaña de `button-group`.
8. **Target táctil.** El kit envuelve cada talla en una caja de 48; en CSS se
   mantiene el `::after` de 48 (ya existente) en lugar de agrandar la caja, para
   no alterar la altura real del botón.
9. **Borde en L/XL.** El borde outlined de 2 px se declara con
   `--m3-button-border-width`, que también ajusta el target de `::after`; el
   resto de variantes conservan su borde transparente de 1 px.
