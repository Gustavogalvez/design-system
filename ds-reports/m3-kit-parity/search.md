# Search — paridad con el Material 3 Design Kit

**Veredicto: paridad alta, con una corrección de fondo.** La barra ya estaba a 56, radio
full, `surface-container-high`, targets de 48 y hover del 8 %, pero el texto arrancaba a
**48** y el slot inicial medía **24** (caja) en lugar del rango de 48 del kit. Ahora el
contenedor lleva **padding 4**, el slot inicial es un **target de 48** y el texto empieza a
**56**; la lupa sigue a 16 del borde y el target de la última acción a 4. También se
incorpora la anatomía de los layouts activos del kit (volver y cerrar **dentro** de la
barra). La primera pasada **no corrigió** el limpiar sin `placeholder`: añadió
`placeholder` a los seis campos del preview, pero el CSS solo no puede describir el campo
vacío sin `:placeholder-shown`. La re-verificación adversaria lo corrige con
`data-m3-search-filled`, que mantiene `behaviors/search.js`, y deja el caso con
`placeholder` resuelto en CSS. Se alinea el `:hover` del campo compuesto con la guarda de
puntero fino. Se conservan todas las clases públicas (`.m3-search`, `__leading`,
`__input`, `__actions`, `__clear`, `__avatar`, `--docked`, `.m3-search-view*`).

Fecha: 2026-12-03 · Rama `parity/inputs` · Worktree
`design-system/.worktrees/inputs`
Fuente: espejo `figma/material3` — página **Search** (`55141:14254`),
`COMPONENT_SET` «Search bar» (`52977:33813`, 6 variantes), «Search docked layout»
(`59178:4992`), «Search full-screen layout» (`59178:4963`) y las versiones *baseline*
(`52977:33958`, `52977:34015`). Nodos medidos: `52977:33948` (Enabled),
`33941` (Hovered), `33931` (Pressed), `33925` (avatar), `33950`/`33952`/`33953`
(leading, texto y trailing), `59178:4995`/`4997`/`5001` (barra docked),
`59178:4965`/`4966`/`4968` (cabecera de pantalla completa) y `52977:33986` (tarjeta).
Medición: `tools/ds-probe.ps1`, `tools/cdp-states.js`, `tools/cdp-keys.js` y
`tools/adv-run.js`, Chrome local, `deviceScaleFactor 1`, fuentes cargadas.

## 1. Anatomía en el kit

| Pieza | Kit | Notas |
|---|---|---|
| Barra | 360 × **56**, radio **28** (`CornerFull`), `padding 4` | `cornerRadius 28`; radio = alto/2 |
| Contenedor | `surface-container-high` (#ECE6F0 en claro) | `ContainerColor` |
| Separación | `itemSpacing 4` entre icono, texto y acciones | |
| Icono inicial | icon button de **48 × 48** a 4 del borde: 40 de caja, glifo 24, centro en 28 | `LeadingIconButton 48.0.dp`; glifo de 16 a 40 |
| Texto | body-large **16/24**, tracking **0.5**, x **56**, `on-surface-variant` | `52977:33952` a x 162 con contenedor en 106 |
| Acciones | **48** por acción, sin hueco entre targets; la última a **4** del borde | 48 (1), 96 (2) y 98 (con avatar) |
| Avatar | **30** dentro de la acción de 48 | `SearchBar AvatarSize 30.0.dp` |
| Hover | `on-surface` al **8 %** sobre el contenedor | `52977:33941`, capa de opacidad 0.08 |
| Pulsado | el kit repite la capa al **8 %** en `State=Pressed` | `52977:33932` |
| Límites | mínimo **360**, máximo **720** | `Search bar container` |
| Docked | barra 360 × 56 arriba de la tarjeta (radio **28**, mismo tono), resultados 360 × 192 a 2 | `59178:4993` |
| Pantalla completa | cabecera **56** con `padding 12`; la barra (388 en 412) lleva volver en el slot inicial y cerrar en el trailing | `59178:4965`/`4966` |
| Baseline | docked: tarjeta 360 × 273, radio 28, barra 56 + divisor 1 + lista de 72 · full-screen: cabecera **72** con 48 + 300 + 48 y padding 4 | `52977:33986`, `52977:34044` |

La página publica también la variante con avatar (`Show avatar=True`) y la de dos acciones
trailing (`Show 2nd trailing icon`). El icono inicial es un *instance swap*: el kit dibuja
`menu` por defecto y admite cualquier otro; el paquete usa la lupa como icono decorativo.

## 2. Diferencias encontradas

| # | Kit | Paquete (antes) | Impacto |
|---|---|---|---|
| 1 | Texto a **56** del borde | A **48** | 8 px de aire de menos; el campo empezaba antes |
| 2 | Slot inicial de **48** (40 + 4) | Caja de **24** con 16 de padding | Sin target de 48 si el consumidor pone un botón de navegación |
| 3 | Contenedor con **padding 4** | `padding-inline: 16 8` | La geometría interior no era la del kit |
| 4 | Cabecera activa de **56** con volver y cerrar **dentro** de la barra | Cabecera de 72 con los botones **fuera** | Anatomía del layout activo sin cubrir |
| 5 | Layout activo con la barra a **12** del borde | Cabecera con padding 4 sin token de inset | Faltaba el valor publicado |
| 6 | El limpiar aparece **solo con texto** | Con valor y sin `placeholder`, seguía visible tras vaciar (Esc) | Botón de limpiar sobre un campo vacío |
| 7 | Hover del campo dentro de la guarda de puntero fino | `:hover` fuera de `@media (hover: hover)` | P2 del `motion-audit` |
| 8 | — | Preview: a 200 % de texto y 320 px la página medía 335 | Desborde horizontal del demo, no de la barra |

## 3. Cambios

`src/components/search.css`:

- **Tokens de la barra**: `--m3-search-edge: 4px`, `--m3-search-leading-target: 48px`,
  `--m3-search-leading-gap: 4px` y `--m3-search-trailing-space: 4px` sustituyen a
  `--m3-search-leading-space: 16px` y al antiguo gap de 8. El padding del contenedor pasa a
  `4` y el texto a **56**.
- **Slot inicial de 48**: `__leading` mide 48 × 48 con el glifo de 24 centrado, así la lupa
  queda a 16 y el texto a 56 tanto con icono decorativo como con un `.m3-icon-button`
  dentro. Se retira el parche `:has(> .m3-icon-button)` (caja de 40 con margen negativo),
  que ya no hace falta y desalineaba el glifo.
- **Acciones**: `margin-inline-end: 4px` conserva la última acción con la caja a 8 y el
  target a **4** del borde, como el bloque trailing del kit. El hueco entre cajas sigue en
  8 para que dos targets de 48 queden contiguos.
- **Limpiar**: el CSS lo muestra con `:placeholder-shown`, que exige que el campo
  declare un `placeholder`; el behavior añade `data-m3-search-filled` en `input` y
  `search` (el evento con el que el navegador vacía `type=search` al pulsar Esc), así
  que un campo **sin** `placeholder` también retira el botón al vaciarse. Sin behavior
  y sin `placeholder` el botón queda oculto por defecto: nunca visible sobre un campo
  vacío.
- **Composición con `.m3-field`**: el reset de geometría del `:hover` se mueve dentro de
  `@media (hover: hover) and (pointer: fine)`, como el hover del propio campo. Sin cambio
  visual; desaparece el P2 del `motion-audit`.
- **Cabecera de la vista**: nuevo token `--m3-search-view-inline` (4 por defecto) para el
  aire lateral; el kit usa 12 cuando la barra ocupa el ancho del layout activo. El bloque
  de comentarios documenta las dos anatomías (botones fuera, la del behavior, o dentro de
  la barra, la del kit).

`preview/search.html`:

- **Anatomía del kit** como tercera demo de «Vista de búsqueda»: cabecera de 56 con
  `--m3-search-view-inline: 12px`, volver en `__leading` (sin `aria-hidden`) y cerrar en
  `__actions`. Mide lo que el kit: cabecera 56, barra a 12, glifo a 16, texto a 56 y
  cierre con la caja a 8 y el target a 4 del borde de la barra.
- **Placeholders** en los seis campos que solo tenían valor (`informes 2026`, `registros`,
  `servidor apagado`, `claro`, `سجل`, `notas`) para que el limpiar se retire al vaciar
  también sin behavior.
- **Demo sin `placeholder`** al final de «Barra»: campo con valor y limpiar, sin
  `placeholder`. Es el caso que el CSS solo no puede resolver y que el behavior cubre con
  `data-m3-search-filled`; Esc y el propio botón lo vacían y lo retiran.
- **Medidas**: bloque nuevo con los valores del kit (56, 28, 4, 48, 56, 8/10 %, avatar 30,
  38 %, 360–720 y cabeceras 72/56).
- **Textos de la barra** actualizados (target de 48, texto a 56) y **cortes de palabra** en
  `code`, `.states` y los títulos: a 200 % de texto el preview medía 335 en 320.

## 4. Antes / después medido

Barra de reposo a 1280 × 900 (DOM, sin zoom):

| Métrica | Antes | Después (kit) |
|---|---|---|
| Alto | 56 | 56 |
| Radio | full (999) | full (999), 28 con 56 |
| `padding` | `0 8 0 16` | **`0 4 0 4`** |
| Slot inicial | 24 × 24 a 16 | **48 × 48 a 4** |
| Glifo | 16..40 | 16..40 (no se mueve) |
| Texto (x) | 48 | **56** |
| Acciones | caja 40, target 48, caja a 8 / target a 4 | igual (el margen nuevo lo conserva) |
| Contenedor | `surface-container-high` | igual (oscuro `rgb(37,27,51)`, claro `rgb(241,227,255)`) |
| Texto | 16/24, tracking 0.5008 | igual (`body-large`) |
| Color de texto / placeholder | `on-surface` / `on-surface-variant` | igual |
| Límites | 360 / 720 | igual (`--docked` los libera) |
| Sombra | nivel 3 | igual (desviación 2) |

Estados con `CSS.forcePseudoState` sobre la barra: reposo 0, hover **0.08**, pulsado
**0.10**, deshabilitada sin capa y con el 38 % del contenedor; foco `2px solid primary`
con `outline-offset: 2px` (`-2px` en la tarjeta docked). Lecturas del layout activo del
kit en el preview: cabecera **56** con `padding 0 12`, barra **318** a 12 en una vista de
342, volver 40 a 8 (target 48 a 4), glifo a 16, texto a 56 y cerrar 40 a 8 (target 48 a 4).

RTL: el slot inicial queda a la derecha (left 442 de 494, glyph 454, texto a 56 desde la
derecha, acciones a 8 del borde izquierdo) y el texto del campo usa `padding-inline`
lógico. 320 px: dieciséis barras (incluye la demo sin `placeholder` y el modal cerrado),
alto 56, texto a 56, `scrollWidth = clientWidth = 320`.

## 5. Verificación

```powershell
# Geometría del kit (1280 × 900 y 320 × 800)
.\tools\ds-probe.ps1 -Page preview/search.html -Repo design-system\.worktrees\inputs `
  -Width 1280 -Height 800 -Mode json -Local -Eval tools\probes\search-adv-geom.js
.\tools\ds-probe.ps1 -Page preview/search.html -Repo design-system\.worktrees\inputs `
  -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\search-adv-geom.js
# 16 barras · padding 0/4 · leading 48 a 4 · glifo 16 · texto 56 · caja 8 / target 4 ·
# targets contiguos (188-236-284 a 320) · texto fuera de los targets · consola []

# Limpiar: Esc, Espacio y campo sin placeholder (barra real del demo)
node tools/cdp-keys.js --url http://127.0.0.1:PORT/preview/search.html#real-a `
  --setup tools/probes/search-adv-real-setup.js --keys Escape `
  --after tools/probes/search-adv-real-after.js
# con placeholder: value "" · display none · fuera del orden · filled false
node tools/cdp-keys.js --url …/preview/search.html#real-b --setup … --keys Escape --after …
# sin placeholder: value "" · display none · fuera del orden · filled false
node tools/cdp-keys.js --url …/preview/search.html#real-clear --setup … --keys Space --after …
# Espacio en el limpiar: value "" · foco vuelve al input · display none

# Estados, forced-colors, puntero grueso y árbol de accesibilidad
# (serve.js + tools/cdp-states.js --url http://127.0.0.1:PORT/preview/search.html)
# hover 0.08 · active 0.10 · foco 2px + offset 2 · HC borde 1px (desfase 1px) · AX limpio

# 200 % de texto
# (adv-run.js --root-font 32) 320: scrollWidth 320 = clientWidth 320 · 1280: 1280

# Regresión de field y de la galería a 320
.\tools\ds-probe.ps1 -Page preview/field.html -Repo <b5bf1e9^> … -Eval tools\probes\search-adv-field.js
# 14 campos idénticos antes/después a 1280 y 320
.\tools\ds-probe.ps1 -Page preview.html -Repo … -Width 320 -Eval tools\probes\page-overflow.js
# desborde 208 preexistente de la galería, idéntico antes/después (no es del componente)

node tools/css-audit.js ...    # 42 archivos · PROBLEMAS: 0
node tools/motion-audit.js ... # P1 0 · P2 4 · search.css sin hallazgos
```

Árbol de accesibilidad: el `<form>` expone `role=search` con nombre «Búsqueda»; el input
`role=searchbox` con «Buscar en el sistema»; el limpiar es un `button` con «Limpiar
búsqueda» cuando está visible (con `display:none` sale del orden de tabulación y del
árbol); la cabecera de la vista es `sectionheader`. El behavior deja `aria-expanded` en el
disparador (`hasPopup: dialog`) y devuelve el foco al cerrar.

**Nota**: `tools/probes/search-kit.js`, que aparece en el enunciado, no existe en el repo
(como pasó con `field-kit.js`); la medición se hizo con un probe equivalente fuera del
árbol de trabajo. La re-verificación adversaria usa `tools/probes/search-adv-geom.js`,
`search-adv-states.js`, `search-adv-real-setup.js`, `search-adv-real-after.js`,
`search-adv-modal-setup.js`, `search-adv-modal-after.js`, `search-adv-token.js`,
`search-adv-field.js` y `page-overflow.js`, todos fuera del paquete. No se añadieron
ficheros de sondeo al paquete.

## 6. Desviaciones aceptadas

1. **Anatomía de la cabecera.** Las demos clásicas mantienen volver y cerrar **fuera** de la
   barra: es el contrato que documenta `src/behaviors/search.js` y el que usan las vistas
   del preview desde antes. El componente admite la del kit sin clases nuevas y el preview
   la demuestra (cabecera de 56, barra a 12). No se reescriben las seis vistas existentes
   para no romper ese contrato en la misma pasada.
2. **Sombra.** El kit dibuja la barra plana (`effects: []`); el paquete conserva
   `elevation-level-3`, el valor de `ContainerElevation` de la especificación de Search y
   el que usan el resto de superficies elevadas.
3. **Icono inicial decorativo.** En el kit es un icon button con hover propio
   (`State=Enabled/Hovered/Pressed`). El paquete lo mantiene decorativo (sin foco ni hover)
   porque el comportamiento documentado es que la acción, si hace falta, la aporte un
   `.m3-icon-button`; cuando se coloca, ocupa el target de 48 y se ve igual que el kit.
4. **Glifo por defecto.** El kit dibuja `menu` en el slot inicial; el paquete usa `search`
   (la guía admite los dos y el *instance swap* del kit lo permite).
5. **Limpiar condicionado.** El kit publica el trailing siempre; el paquete muestra el
   limpiar solo con texto. Con `placeholder`, `:placeholder-shown` lo resuelve sin JS. Sin
   `placeholder`, `behaviors/search.js` mantiene `data-m3-search-filled` (tecleo, pegado,
   Esc y el propio botón). Sin behavior y sin `placeholder` el botón queda oculto por
   defecto en lugar de quedar visible sobre un campo vacío.
6. **Radios y tokens de motion.** Se mantiene `--md-sys-shape-corner-full` (999) en lugar
   de 28: a 56 de alto el resultado es el mismo círculo y el token es el publicado para
   `ContainerShape CornerFull`.
7. **Medidas del preview a 200 %.** Los cortes de palabra (`overflow-wrap: anywhere` en
   `code`, `.states` y los títulos) son del demo: sin ellos el título «comportamiento» a
   44 px empujaba la página 15 px. La barra no desborda en ningún caso.
8. **Alto contraste.** La barra añade `border: 1px CanvasText`; como el `box-sizing` es
   `border-box`, el contenido se desplaza 1 px (glifo a 5, texto a 57). Se acepta como
   señal de sistema, igual que en el campo de texto.
9. **Capa de pulsado.** El kit dibuja `State=Pressed` con la misma capa del 8 % que el
   hover; el paquete conserva el 10 % de `--state-pressed` (la opacidad de estado pulsado
   de M3 y la que usan el resto de componentes). Se ve un 2 % más oscuro al pulsar.
10. **Tokens renombrados.** `--m3-search-leading-space` desaparece (padding del contenedor
    pasa a `--m3-search-edge`); los tokens son internos del componente y no hay consumidores
    en el paquete fuera de `search.css`.
## 7. Re-verificación adversaria

Pasada independiente sobre `b5bf1e9` con `tools/probes/search-adv-*.js` (geometría,
estados, teclado, modal y regresión). **Un P1** corregido y tres hallazgos menores
documentados.

### P1 — El limpiar sin `placeholder` seguía roto (corregido)

El commit afirmaba haberlo corregido, pero solo añadió `placeholder` a los seis campos
del preview. Reproducción sobre una barra real con `value="informes 2026"` y el atributo
`placeholder` retirado: Esc vaciaba el campo (`value ""`, eventos `input` y
`search`) y el limpiar seguía en `display:grid` y en el orden de tabulación.
`:placeholder-shown` no puede describir un campo sin `placeholder`, así que el CSS
solo no alcanza.

Corrección:

- `behaviors/search.js` mantiene `data-m3-search-filled="true|false"` en el formulario
  desde `input` y `search` (Esc nativo de `type=search`), al cablear y al copiar el
  valor a la vista.
- `search.css` exige `[placeholder]` en la regla de `:placeholder-shown` y añade la
  regla de `data-m3-search-filled`. Sin behavior y sin `placeholder` el botón queda
  oculto; con behavior funciona en ambos casos.

Medido con `cdp-keys` (Esc real):

| Caso | Valor | Limpiar | En tabulación | `filled` |
|---|---|---|---|---|
| con `placeholder` + Esc | `""` | `none` | no | `false` |
| **sin** `placeholder` + Esc | `""` | **`none`** | **no** | `false` |
| sin `placeholder`, con valor | `informes 2026` | `grid` | sí | `true` |
| Espacio sobre el limpiar | `""` | `none` | no | `false` (foco al input) |

### Geometría (sin cambios tras la corrección)

16 barras a 1280 y 320, todas: alto 56, `padding 0 4`, slot 48 a 4, glifo a 16, texto a
56, última caja a 8 y target a 4, targets contiguos y texto (caja de contenido) fuera de
todo target. A 320 con dos acciones el input mide 136 y su contenido termina exactamente
donde empieza el target del limpiar (188); no hay texto bajo el botón ni solape entre
targets (188-236-236-284). RTL: texto a 56 desde la derecha y acciones a 4 del borde
izquierdo. 200 % de texto: 320/320 y 1280/1280, barras de 56, sin desborde.

**Token `--m3-search-view-inline`**: declarado en `.m3-search-view`, así que un valor
en `html`/`body` no lo filtra: las seis vistas clásicas siguen a `4px` y la del kit a
`12px` con `--m3-search-view-inline: 20px` en la raíz. Cabecera del kit 56, barra a
12, volver/cerrar con caja a 8 y target a 4 dentro de la barra.

### Contraste, foco y alto contraste

`surface-container-high` generado: oscuro `rgb(37,27,51)` / claro `rgb(241,227,255)`.

| | Texto | Placeholder / icono |
|---|---|---|
| Oscuro | 13.07:1 | 7.14:1 |
| Claro | 10.40:1 | 5.24:1 |

Foco: `2px solid primary` con `outline-offset: 2px` (dentro de la tarjeta docked,
`-2px`). `forced-colors`: borde `1px CanvasText`, sin sombra; el contenido se
desplaza exactamente 1 px (input x 57, glifo 17) y la caja sigue a 56.

### AX y modal

`search` con nombre, `searchbox` con nombre, botones con nombre, limpiar fuera del
orden cuando está oculto. Modal a 320: `dialog.open`, `:modal`, foco en el input,
`aria-expanded="true"` y `aria-haspopup="dialog"`; Esc cierra, `aria-expanded`
vuelve a `false` y el foco regresa al disparador; la página no desborda (305/320 con el
diálogo abierto).

### Regresión

- `preview/field.html`: 14 campos idénticos antes/después de `b5bf1e9` a 1280 y 320
  (medido sobre el árbol de `b5bf1e9^`).
- `preview.html` a 320: desborde de 208 px **preexistente** (idéntico en `b5bf1e9^`),
  de la galería; no lo introduce el componente. Queda como P2 fuera de este alcance.
- `css-audit`: 0 problemas. `motion-audit`: P1 0, P2 4 (ninguno en `search.css`).

### Hallazgos restantes

- **P2** `preview.html` a 320 desborda 208 px (preexistente, ajeno a Search).
- **P3** `--m3-search-view-inline` solo se puede sobrescribir en la propia vista o con
  una regla que la apunte; un valor heredado se ignora por diseño para no filtrar a las
  vistas clásicas. No está documentado fuera de este informe.
- **P3** la demo del kit fija `--m3-search-view-inline` y
  `--m3-search-view-header-height` con `style` en línea; un modificador público sería
  más reutilizable.
