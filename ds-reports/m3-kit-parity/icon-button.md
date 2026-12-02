# Icon button — paridad con el Material 3 Design Kit

**Veredicto: paridad alta.** La matriz del kit queda cubierta: cinco tallas
(32 → 136), tres anchos (Narrow/Default/Wide), dos formas (Round/Square),
cuatro variantes (standard, filled, tonal, outlined), cuatro estados más
deshabilitado y la alternancia de los cuatro sets `togglable`. Se conservan
todas las clases públicas (`.m3-icon-button`, `--filled`, `--tonal`,
`--outlined`, `--xs`, `--md`, `--directional`) y solo se añaden `--standard`,
`--square`, `--narrow`, `--wide`, `--lg` y `--xl`. Ningún consumidor cambia de
tamaño. No se tocó ningún otro componente ni token global.

Fecha: 2026-12-02 · Rama `feat/m3-kit-parity` · Base `d264ac2`
Fuente: espejo `figma/material3` — página **Buttons** (`55141:14168`),
`COMPONENT_SET` «Icon button» (`57994:10081`), «- tonal» (`58665:33976`),
«- outline» (`58663:30359`), «- standard» (`58663:30358`) y los `Icon button
togglable*` (`57994:10368`, `58668:48104`, `58668:45603`, `58665:42416`).
Consultas con `figma-local.mjs` (`tree`, `node`) y lectura directa de
`nodes.db` para las 1.800 variantes (cuatro sets de 150 y cuatro togglable de
300).
Medición: `tools/ds-probe.ps1` + `tools/probes/icon-button-kit.js`, Chrome
local, `deviceScaleFactor 1`, fuentes cargadas.

## 1. Anatomía en el kit

Cada `COMPONENT` mide el target, no la caja: envuelve un frame `Content` (la
caja visual) dentro de un contenedor de `max(48, caja)` en cada eje. Medido el
frame interno:

### Tallas y anchos

| `Size` | Clase del paquete | Alto | Narrow | Default | Wide | Icono |
|---|---|---:|---:|---:|---:|---:|
| XSmall | `--xs` | 32 | 28 | 32 | 40 | 20 |
| Small | (por defecto) | 40 | 32 | 40 | 52 | 24 |
| Medium | `--md` | 56 | 48 | 56 | 72 | 24 |
| Large | `--lg` | 96 | 64 | 96 | 128 | 32 |
| XLarge | `--xl` | 136 | 104 | 136 | 184 | 40 |

El `Width` no es padding: cambia **solo el ancho** del frame `Content`. Alto,
icono, radio y target siguen dependiendo de la talla. La caja no cuadrada es un
estadio (radio = media altura), no un cuadrado con relleno.

Target del `COMPONENT` = `max(48, ancho) × max(48, alto)`: 48×48 en XS/S, 56×56
en M, 96×96 en L, 136×136 en XL, y 52×48 en S Wide, 72×56 en M Wide, 184×136 en
XL Wide.

### Forma (`Type`)

| `Size` | Round | Square | Round seleccionado | Square seleccionado | Pulsado |
|---|---:|---:|---:|---:|---:|
| XSmall | full (16) | 12 | 12 | full (16) | 8 |
| Small | full (20) | 12 | 12 | full (20) | 8 |
| Medium | full (28) | 16 | 16 | full (28) | 12 |
| Large | full (48) | 28 | 28 | full (48) | 16 |
| XLarge | full (68) | 28 | 28 | full (68) | 16 |

El radio pulsado es común a las dos formas y gana a la forma seleccionada
mientras dura el pulsado. El borde del outlined mide **1** en XS/S/M y **2** en
L/XL; el outlined seleccionado pierde el trazo. El `Focus indicator` mide
`caja + 4` con trazo de 3 hacia fuera, es decir, el anillo cubre de 2 a 5 px
por lado: el mismo que `base.css` pinta con `outline: 3px` y `offset: 2px`.

### Color por variante y estado

Medido sobre `Size=Small`, `Type=Round`; el resto de tallas repite el patrón.

| Variante | Contenedor | Tinta | Capa hover / foco / pressed |
|---|---|---|---|
| filled | `primary` | `on-primary` | on-primary 8 / 10 / **8** % |
| tonal | `secondary-container` | `on-secondary-container` | on-secondary-container 8 / 10 / 8 % |
| outline | transparente + borde `outline` | `on-surface-variant` | on-surface-variant 8 / 10 / 8 % |
| standard | transparente | `on-surface-variant` | on-surface-variant 8 / 10 / 8 % |

Deshabilitado: contenedor `on-surface` **10 %** en cualquier variante con
relleno; contenido `on-surface` al **38 %**. El outlined sin seleccionar
conserva el borde `outline` a contraste pleno; el seleccionado lo pierde y usa
el mismo contenedor del 10 %. La forma seleccionada se conserva.

### Alternancia (`Selected`)

| Toggle | Off | On |
|---|---|---|
| standard | transparente / `on-surface-variant` | transparente / `primary` |
| filled | `surface-container` / `on-surface-variant` | `primary` / `on-primary` |
| tonal | `secondary-container` / `on-secondary-container` | `secondary` / `on-secondary` |
| outline | transparente + borde `outline` / `on-surface-variant` | `inverse-surface` / `inverse-on-surface`, sin borde |

## 2. Diferencias encontradas

| # | Kit | Paquete (antes) | Impacto |
|---|---|---|---|
| 1 | XS 32 · S 40 · M 56 · L 96 · XL 136 | Solo XS, S y M | Faltaban Large y XLarge |
| 2 | Icono 20 / 24 / 24 / 32 / 40 | 20 / 24 / 24 | L y XL con icono pequeño |
| 3 | Width Narrow/Default/Wide en las cinco tallas | No existía | Sin cajas estrechas ni anchas |
| 4 | Type Round/Square | No existía | Sin forma cuadrada de reposo |
| 5 | Seleccionado 12 / 12 / 16 / 28 / 28 e invierte la forma | 12 (S/XS) y 16 (M) fijos | Square no invertía; L/XL sin radio |
| 6 | Pulsado 8 / 8 / 12 / 16 / 16 | 8 (S/XS) y 12 (M) | L/XL sin radio pulsado |
| 7 | Capa pressed 8 % | `--state-pressed` = 10 % | El pulsado se veía como el foco |
| 8 | Outlined con borde 2 en L/XL | 1 en todas | Borde fino en tallas grandes |
| 9 | Deshabilitado `on-surface` 10 % en todas | 10 % del rol de cada variante | Cinco deshabilitados distintos |
| 10 | Deshabilitado con tinta `on-surface` 38 % | `on-surface-variant` 38 % | Tinta distinta del kit |
| 11 | Outlined deshabilitado con borde pleno | Borde `outline` al 12 % | Borde casi invisible |
| 12 | Toggle seleccionado deshabilitado con contenedor `on-surface` 10 % | 10 % de `inverse-surface` / `secondary` | Contenedor de otro rol |
| 13 | `standard` publicada como variante | Solo el valor base | Sin clase explícita |
| 14 | Target por eje = `max(48, caja)` | 48 fijo | Wide > 48 no tenía target propio |

## 3. Cambios

`src/components/icon-button.css` (solo CSS):

- **Variables**: `--m3-icon-button-inline-size` (ancho, por defecto igual al
  alto), `--m3-icon-button-narrow` / `--m3-icon-button-wide`,
  `--m3-icon-button-square-radius`, `--m3-icon-button-outline-width`,
  `--m3-icon-button-pressed-opacity`, `--m3-icon-button-target-size` y los
  dos insets de target por eje. `--m3-icon-button-size` sigue siendo el alto
  (lo lee `search.css`) y conserva su valor por defecto de 40.
- **Tallas**: `--lg` (96/32) y `--xl` (136/40) nuevas; `--xs` y `--md`
  completan ancho, radio cuadrado, radio pulsado y borde outlined del kit.
- **Ancho**: `--narrow` y `--wide` cambian `inline-size` sin tocar alto, icono,
  radio ni target.
- **Forma**: `--square` fija el radio de reposo (12/16/28); `aria-pressed`
  invierte la forma (Round → Square y Square → Round). El pulsado baja al
  `PressedContainerShape` de la talla.
- **Capa pulsada**: 8 % local (`--m3-icon-button-pressed-opacity`). No se
  cambió `--state-pressed` en `tokens.css`.
- **Deshabilitado**: contenedor `on-surface` 10 % común a filled, tonal y
  outline seleccionado; tinta `on-surface` 38 %; el outlined conserva el borde
  a contraste pleno y el seleccionado lo pierde.
- **Outlined**: ancho de borde desde `--m3-icon-button-outline-width` (1 en
  XS/S/M, 2 en L/XL); el borde del target se descuenta por eje.
- **Variantes**: `--standard` explícita, sin cambio visual respecto al base.
- **Target**: `::after` con inset independiente por eje, calculado como
  `(caja − max(48, caja)) / 2`, menos el borde pintado. La caja visual no crece
  ni altera el layout.

`preview/icon-button.html`: se añadieron las variantes explícitas, la sección
de forma (Round/Square y su inversión), la de anchos (XS/S/M), los ejemplos de
L y XL, el target de caja estrecha/ancha, un deshabilitado tonal seleccionado,
el contrato actualizado y las notas de estados (pulsado 8 %, radios por talla).

## 4. Antes / después medido

### La matriz del componente

Medido con `tools/probes/icon-button-kit.js` (5 tallas × 3 anchos × 4
variantes, más formas, alternancia, deshabilitados, target y estados):

**389 comprobaciones · 0 fallos · consola vacía.**

| Comprobación | Antes | Después |
|---|---|---|
| Cajas | 32 / 40 / 56 | 28-184 × 32 · 32-52 × 40 · 48-72 × 56 · 64-128 × 96 · 104-184 × 136 |
| Icono | 20 / 24 / 24 | 20 / 24 / 24 / 32 / 40 |
| Round | full | full (16 · 20 · 28 · 48 · 68) |
| Square | — | 12 · 12 · 16 · 28 · 28 |
| Seleccionado | 12 / 12 / 16 | 12 · 12 · 16 · 28 · 28 (invierte la forma) |
| Pulsado | 8 / 8 / 12 | 8 · 8 · 12 · 16 · 16 |
| Capa pressed | 10 % | 8 % |
| Borde outlined | 1 | 1 · 1 · 1 · 2 · 2 |
| Target | 48 fijo | 48 · 48 · 56 · 96 · 136 y `max(48, ancho)` en Wide |

Estados reales con `tools/cdp-states.js` y `tools/probes/icon-button-states.js`
(ratón real sobre el preview; transiciones desactivadas solo para leer el
estado final): reposo `0` · hover `0.08` · pulsado `0.08` con radio `8` · foco
`0.1`, `transform: none` en los cuatro. La lista de transiciones es
`background-color, border-color, border-radius, color`; no incluye tamaño,
padding ni posición. Con `pointer: coarse` el target mínimo medido es **48×48**
(Wide S 52×48, L 96×96, XL 136×136). En `forced-colors` el borde pasa a
`ButtonText` (1 px), el seleccionado a `Highlight` y el deshabilitado a
`GrayText`. El árbol de accesibilidad devuelve `role=button`, nombre correcto,
`pressed: true` en los toggles y `disabled: true` en el deshabilitado.

### Consumidores: mismo tamaño antes y después

Medido con `tools/probes/icon-button-consumers.js` a 1280 × 900 en las nueve
páginas. La firma es `ancho × alto · icono · radio · borde`.

| Preview | Instancias `.m3-icon-button` | Antes | Después |
|---|---:|---|---|
| `icon-button` | 43 → 67 | 40×40·24·20 (27); 32×32·20·16 (3); 56×56·24·28 (2); seleccionados r12 (10); pulsado r8 (1) | Se añaden 24 casos nuevos; los 43 anteriores conservan exactamente caja, icono, radio y borde |
| `menu` | 1 | 40×40·24·20·0 | **40×40·24·20·0** |
| `navigation-rail` | 5 | 40×40·24·20·0 | **40×40·24·20·0** |
| `search` | 27 | 21 × 40×40·24·20 + 2 avatares 40×40 sin icono + 4 ocultas 0×0 | **idéntico** |
| `app-bar` | 0 | — | — |
| `tabs` | 0 | — | — |
| `dialog` | 0 | — | — |
| `snackbar` | 0 | — | — |
| `date-picker` | 0 | — | — |

`app-bar` y `dialog` dibujan su propio botón con clases privadas
(`.m3-app-bar__icon-button`, `.m3-dialog__icon-button`) y no instancian
`.m3-icon-button`; `tabs`, `snackbar` y `date-picker` tampoco lo instancian en
sus previews. En todos los casos el recuento es 0 y, por tanto, no hay cambio
posible de tamaño. En `search` las cuatro instancias de 0×0 son las de los
paneles inactivos (`display: none`), ya ocultas antes del cambio.

Medición extra: `preview/toolbar.html` (consumidor no listado en el encargo)
usa 38 instancias y todas miden **40×40·24·20** (34 redondas y 4 seleccionadas
con radio 12). Solo consume el valor por defecto, que es exactamente el que se
conserva.

## 5. Verificación

```powershell
.\tools\ds-probe.ps1 -Page preview/icon-button.html -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\icon-button-kit.js
# checks=389 failures=0 console=[]

.\tools\ds-probe.ps1 -Page preview/icon-button.html -Width 320 -Height 800 -Mode json -Local
# {"ok":true,"console":[]}

# desborde a 320 en los consumidores
.\tools\ds-probe.ps1 -Page preview/icon-button.html,preview/app-bar.html,preview/menu.html,preview/navigation-rail.html,preview/tabs.html,preview/search.html,preview/dialog.html -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\overflow-320.js
# overflow=0 y consola vacía en las siete páginas

node tools/cdp-states.js --url http://127.0.0.1:8123/preview/icon-button.html `
  --width 1280 --height 900 --setup tools/probes/icon-button-states.js --json out.json
# hover 0.08 · pressed 0.08 + radio 8 · foco 0.1 · target mínimo 48×48

node tools/css-audit.js design-system
# 42 archivos · PROBLEMAS: 0

node tools/motion-audit.js design-system
# P1 0 · icon-button.css sin hallazgos (los P2/P3 son previos y de otros archivos)
```

## 6. Desviaciones aceptadas

1. **Paleta.** Los roles coinciden con el kit, pero los valores del paquete
   salen de otra semilla y el preview mide en tema oscuro (el kit es claro):
   `primary` es violeta en ambos, `secondary-container` no es `#E8DEF8`. No se
   toca la paleta; es una decisión de tema.
2. **Anillo de foco.** El kit usa `secondary` (`#625B71`) con trazo de 3;
   `base.css` usa `primary` para todo el paquete. Se mantiene la coherencia
   global y se anota, igual que en la campaña de Button.
3. **Alfa del deshabilitado.** El 38 % de la tinta vive en un *fill style* que
   el espejo no exporta (el nodo aparece a alfa 1). Se mantiene el 38 % de M3,
   que es el valor que ya usaba el paquete.
4. **Eje FILL del icono.** El espejo no expone la variante del glifo. Se
   conserva la regla del paquete (acciones con icono relleno; los toggles
   alternan contorno → relleno), que no depende de la talla ni del ancho.
5. **Target.** El kit agranda el `COMPONENT` a `max(48, caja)`; en CSS se
   mantiene la caja visual y el target va en `::after`, con un inset por eje.
   Así ningún consumidor cambia de tamaño y el layout no se desplaza.
6. **`--sm` no se añade.** En este paquete `--sm` significa 32 en `button`;
   aquí Small es 40 y el valor por defecto. Para evitar la ambigüedad, XSmall
   se escribe `--xs` y Small no lleva clase.
7. **Valores de Width.** El espejo no publica los tres anchos como variables
   de componente; se guardan como `--m3-icon-button-narrow/wide` por talla, con
   los valores medidos.
8. **Outlined seleccionado sin borde.** Se pone `border-width: 0` en lugar de
   un borde transparente de 1 px: el resultado visual es el mismo y el cálculo
   del target por eje queda exacto.
9. **`--standard` es explícita.** El valor por defecto sigue siendo standard
   para no romper el marcado existente; la clase nueva permite nombrar la
   variante del kit sin depender del contenedor.
