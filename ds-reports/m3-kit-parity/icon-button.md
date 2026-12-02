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
Re-verificación adversaria: §7 (commit de corrección `224fa83`, sin push).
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

## 7. Re-verificación adversaria

**Veredicto: la paridad se mantiene, con tres correcciones.** No hay ningún P1:
la matriz, los consumidores, los estados, el contraste y el árbol de
accesibilidad aguantan una medición independiente. Aparecieron un P2 y tres P3.
El P2 es de accesibilidad: en `forced-colors` el outlined seleccionado medía un
target de 46×46 y no 48, porque el borde que pinta ese modo no entraba en el
cálculo del `::after`. Los P3 son del preview: la fila de anchos solapaba los
targets de XS (6×48), una etiqueta desbordaba 16 px con el texto al 200 % y la
nota de huecos no cubría el XS Narrow. Los cuatro están corregidos en
`224fa83`.

### 7.1 Método

No se reutilizó la sonda del informe: se escribieron sondas propias que miden el
target con hit-test real (`document.elementFromPoint`), no solo con
`getComputedStyle`.

| Herramienta | Qué mide |
|---|---|
| `tools/probes/icon-button-adv.js` | caja, icono, radio, `::after`, recorte por ancestros con `overflow`, alcance del puntero por lado (±1 px), solape de targets entre hermanos, interactivos ajenos bajo el target y quién gana el clic, centrado del icono, contraste compuesto, desborde a 320 y al 200 % |
| `tools/probes/icon-button-adv-states.js` | `:hover`, `:active` y `:focus-visible` forzados por CDP, `forced-colors`, `pointer: coarse` y árbol de accesibilidad |
| `tools/probes/icon-button-adv-media.js` | la matriz de variantes bajo `forced-colors` y `prefers-reduced-motion` |
| `tools/probes/icon-button-adv-ring.js` | anillo de foco con `:focus-visible` forzado **y** `forced-colors` activo a la vez |
| `tools/probes/icon-button-adv-inherit.js` | si un ancestro con `aria-pressed` / `aria-current` / `aria-selected` cambia forma, color, glifo o target |
| `icon-button-adv.js` sobre una copia del repo con el `icon-button.css` de `d264ac2` | antes/después de los consumidores aislando el CSS |

`tools/adv-run.js` es nuevo (extiende `cdp.js`): emula `forced-colors` y
`prefers-reduced-motion`, fija el `font-size` raíz y fuerza una pseudo-clase en
el mismo pase. Sin lo último no se puede medir el anillo de foco dentro de un
modo de color forzado.

### 7.2 Target: lo que el `::after` alcanza de verdad

Alcance medido con el puntero, en píxeles fuera del borde, contra lo que declara
el `::after` (tolerancia ±1 px: la sonda muestrea a 0,5 px del borde).

| Caso | Caja | Target declarado | Alcance izq · der · arriba · abajo |
|---|---:|---:|---|
| S default | 40×40 | 48×48 | 5 · 4 · 5 · 4 |
| XS default | 32×32 | 48×48 | 9 · 8 · 9 · 8 |
| XS narrow | 28×32 | 48×48 | 11 · 10 · 9 · 8 |
| XS wide | 40×32 | 48×48 | 5 · 4 · 9 · 8 |
| M / L / XL | 56 / 96 / 136 | la caja | 0 · 0 · 0 · 0 |

Cada valor coincide con `(max(48, ancho) − ancho) / 2`. Ningún contenedor recorta
el target en los cinco previews que consumen el componente (`clip: []`). El
único recorte visto a 320 es el `overflow: clip` del `stage` del preview de la
toolbar (48 → 42), no del componente.

**Clics de vecinos.** En las 67 instancias del preview y en las 38 + 23 + 4 + 1
de toolbar, search, navigation-rail y menu no se pierde ni un punto *dentro* de
la caja, salvo las cuatro esquinas del botón redondo: con radio 20 en 40×40 el
puntero sigue la forma y la esquina del border-box queda fuera. Es el
comportamiento normal de `border-radius`, no un fallo del target.

### 7.3 Hallazgos

| # | Gravedad | Qué | Medida | Estado |
|---|---|---|---|---|
| 1 | **P2** | En `forced-colors` se pinta un borde de 1 px en todas las variantes, pero `--m3-icon-button-border-width` seguía en 0 en el outlined seleccionado y en su deshabilitado: el `::after` resolvía los insets como si no hubiera borde | target **46×46** (el resto, 48×48) | corregido |
| 2 | P3 | La fila de anchos del preview dejaba 12 px entre cajas; con XS el target de 48 se solapaba y el hermano posterior se quedaba con el hueco | solape **6×48**; alcance derecho del XS narrow **3** de 10 | corregido (hueco 24) |
| 3 | P3 | `.widths__label` con `min-inline-size: 9rem` fijos: a 320 con el texto al 200 % la página desbordaba | `scrollWidth` **336** con `clientWidth` 320 | corregido (`min(9rem, 100%)`) |
| 4 | P3 | La nota decía «16 px entre XS», que no cubre el XS Narrow (caja 28 → 20 px) | — | nota corregida con la fórmula |

Corrección 1, en el bloque de `forced-colors` de `src/components/icon-button.css`:

    .m3-icon-button[aria-pressed="true"],
    .m3-icon-button[aria-pressed="true"]:disabled {
      --m3-icon-button-border-width: 1px;
    }

Los colores del modo no cambian: `ButtonText` en el borde, `Highlight` en el
seleccionado y `GrayText` en el deshabilitado (la regla de `:disabled` va
después y sigue ganando el color). Medido después: **todas las variantes a
48×48** (96×96 en L).

### 7.4 Lo que se descartó, con la medición en la mano

| Sospecha | Resultado |
|---|---|
| El target roba clics al campo de texto del `search` | **Cierto pero previo**: 4×48 px del `input`, y gana el botón. Idéntico con el CSS de `d264ac2` (3 casos, 4×48): el `::after` de 48 ya existía y el hueco del `search` mide 40. No es regresión de este commit y no se toca otro componente |
| Los targets invaden el botón de al lado en `toolbar` / `app-bar` | No. Toolbar: 38 instancias, hueco efectivo 12 px (margen 4 + gap 4 + margen 4) > 8; app-bar no instancia el componente (0). A 320 hay un solape de **1,3 px** entre las *cajas* de leading y actions en una toolbar docked, transparente y preexistente, en `toolbar.css` |
| El anillo de foco desaparece en alto contraste | No: `outline: 3px solid`, color forzado a `Highlight` (`rgb(26,235,255)`), offset 2 |
| `prefers-reduced-motion` no se aplica | Se aplica: 1 ms en el botón y en el glifo (el `!important` de `base.css`); el bloque propio del componente queda inerte pero es inocuo |
| El botón hereda la inversión de un `aria-pressed` / `aria-current` ancestro | No: forma, color, borde, glifo y target idénticos a la referencia en los tres casos |
| El pulsado se queda en 10 % o no llega al radio del kit | No: con la transición asentada (700 ms), capa `0.08` y radio exacto `8`; con ratón real, `0.08` y `8,1` |
| El contraste del glifo baja de 3:1 | No: mínimo **5,2** (search sobre `surface-container`), sobre el fondo compuesto. Deshabilitado 3,2–3,3, y 2,1 en el outlined seleccionado deshabilitado, exento por 1.4.3 (componente inactivo) |
| La caja no cuadrada rompe el estadio | No: en las 15 combinaciones talla × ancho, `2 × radio ≥ min(ancho, alto)`, así que el redondeo se recorta a estadio; el icono queda en el centro exacto (desvío 0,0) en todas |
| El texto al 200 % descoloca el componente | No: las 67 cajas del preview no cambian de tamaño y el icono sigue centrado. El desborde que había era de una etiqueta del preview (P3 nº 3) |
| Los consumidores cambian de tamaño | No. Con el CSS de `d264ac2` y el mismo marcado: `search` 23 instancias 40×40·24·20, `toolbar` 38 (34 redondas + 4 con radio 12), `navigation-rail` 4 visibles y `menu` 1; todas idénticas después |

Nota de recuento: el informe dice 5 instancias en `navigation-rail`; son 4
visibles más una oculta fuera del lienzo.

### 7.5 Verificación final

    .\tools\ds-probe.ps1 -Page preview/icon-button.html -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\icon-button-kit.js
    # checks=389 failures=0

    .\tools\ds-probe.ps1 -Page preview/icon-button.html -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\icon-button-adv.js
    # overflow 0 · text200 0 · siblingOverlap [] · clip [] · victims []

    node tools/adv-run.js --url http://127.0.0.1:8123/preview/icon-button.html --width 1280 --height 900 --media "forced-colors=active" --eval tools/probes/icon-button-adv-media.js
    # todas las variantes target 48x48 (96x96 en L)

    node tools/cdp-states.js --url http://127.0.0.1:8123/preview/icon-button.html --width 1280 --height 900 --setup tools/probes/icon-button-adv-states.js --statedelay 700
    # rest 0 · hover 0.08 · active 0.08 r8 · focus 0.1 + 3px solid · coarse 48x48
    # AX: role=button, nombre desde aria-label (el glifo es role=none), pressed y disabled

    node tools/css-audit.js design-system
    # 42 archivos · PROBLEMAS: 0

    node tools/motion-audit.js design-system
    # 37 archivos · P1 0 (los P2/P3 son previos y de otros archivos)
