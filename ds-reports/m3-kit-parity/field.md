# Text field — paridad con el Material 3 Design Kit

**Veredicto: paridad alta tras la re-verificación adversaria.** El paquete implementaba solo la mitad del
`COMPONENT_SET`: outlined. El kit publica **120 variantes**
(`Style` 2 × `State` 5 × `Text configurations` 3 × `Leading icon` 2 ×
`Trailing icon` 2). Ahora están las dos familias (outlined y filled), los cinco
estados, las tres configuraciones de texto y los iconos inicial y final, con las
medidas del kit: alto 56, radio 4 (4/4/0/0 en filled), outline 1 → **3** en foco
(antes 2), indicador inferior 1 → 3, etiqueta 16/24 → 12/16, apoyo 12/16 y capa
de hover del 8 % en filled. Se conservan todas las clases públicas
(`.m3-field`, `__control`, `__input`, `__label`, `__support`, `--error`,
`--disabled`) y solo se añaden `--filled`, `__leading`, `__trailing` y
`__counter`. Nada de Search cambia: lo nuevo está acotado a `.m3-field--filled`
/ `.m3-field__*` y la regla del anillo sigue bajo `.m3-field__control`.

Fecha: 2026-12-03 · Rama `parity/inputs` · Base `main` del worktree
`design-system/.worktrees/inputs`
Fuente: espejo `figma/material3` — página **Text fields** (`55141:14259`),
`COMPONENT_SET` «Text field» (`52798:24373`). Nodos medidos: outlined
`52798:24386` (Enabled), `24671` (Focused), `24771` (Error), `24479` (Disabled),
`24578` (Hovered), `25336`/`24386` (Label/Input text), `24407` (iconos);
filled `52798:24374`, `24658`, `24758`, `24466`, `24566`, `25326`, `24441`,
`25381`/`25631`. Tokens contrastados en el catálogo de M3
(`md.comp.{filled,outlined}-text-field.*`).
Medición: `tools/ds-probe.ps1` + `tools/cdp-states.js`, Chrome local,
`deviceScaleFactor 1`, fuentes cargadas.

## 1. Anatomía en el kit

### Outlined (el estilo que ya existía)

| Pieza | Kit | Notas |
|---|---|---|
| Contenedor | 210 × **56**, radio **4** en las cuatro esquinas | `cornerRadius 4`, `strokeAlign INSIDE` |
| Outline | **1** `outline` (#79747E) | hover 1 `on-surface`; foco **3** `primary`; error **3** `error` |
| State-layer | padding 4 arriba/abajo, **16** a la izquierda, gap 4 | reserva el target de 48 del icono |
| Etiqueta en reposo | 16/24, `on-surface-variant`, x 16, caja 16..40 | `Label text` (`52798:25336`) |
| Etiqueta flotada | 12/16, x 16, caja −8..8 (centrada en el outline) | parche de fondo = `surface`, 4 de padding por lado |
| Texto de entrada | 16/24, `on-surface`, x 16, y 16..40 | |
| Iconos | 48 × 48 en cada extremo (40 de caja, glifo 20); texto a **52** | icono inicial pegado a x 0 |
| Apoyo | frame 210 × 20 a 56, padding 4/16, texto 12/16 `on-surface-variant` | contenedor con gap 4 |
| Deshabilitado | contenedor y piezas al **38 %**; outline `on-surface` (token 12 %) | + rectángulo `on-surface` al 4 % |

### Filled (no existía en el paquete)

| Pieza | Kit | Notas |
|---|---|---|
| Contenedor | 210 × **56**, relleno `surface-container-highest` (#E6E0E9), radio **4/4/0/0** | sin outline |
| Indicador inferior | **1** `on-surface-variant` en el borde inferior | foco **3** `primary`; error **3** `error`; hover 1 `on-surface` |
| Etiqueta en reposo | 16/24, x 16, caja 16..40 | centrada, igual que outlined |
| Etiqueta flotada | 12/16, x **16** (52 con icono inicial), caja **8..24** | sin parche: no hay outline que tapar |
| Texto de entrada | 16/24, x 16, y **24..48** | `Input text container` con padding 4 |
| Hover | capa `on-surface` al **8 %** sobre el contenedor | `hover.state-layer.opacity` |
| Iconos y apoyo | idénticos a outlined | apoyo a 16, iconos a 52 |
| Deshabilitado | contenedor al 38 % + overlay 4 %; etiqueta/texto 38 % | |

Los tres `Text configurations` del kit (`Input text`, `Label text`,
`Placeholder text`) son el mismo campo con contenido distinto: con valor, vacío
y con placeholder visible. No añaden anatomía.

### Contador, prefijo y sufijo

La página **no publica** variantes ni nodos de contador, prefijo o sufijo: el
`COMPONENT_SET` solo tiene `Show supporting text`, los textos, `Style`, `State`,
`Text configurations` y los dos iconos. Los tokens de M3 existen
(`input-text.prefix/suffix.color`), pero el kit no los dibuja, así que no se
inventa estructura. El hueco del contador queda en la fila de apoyo, que ya
existe.

## 2. Diferencias encontradas

| # | Kit | Paquete (antes) | Impacto |
|---|---|---|---|
| 1 | `Style=Filled` con su matriz completa | No existía | 60 de 120 variantes sin cubrir |
| 2 | Foco outlined **3** (`focus.outline.width`) | 1 de borde + 1 de sombra = **2** | Anillo de foco más fino que el kit |
| 3 | Hover sube la etiqueta a `on-surface` (outlined) | La etiqueta no cambiaba | Hover incompleto |
| 4 | Filled: relleno `surface-container-highest`, radio 4/4/0/0 | — | Sin contenedor |
| 5 | Filled: indicador inferior 1 → 3 | — | Sin indicador |
| 6 | Filled: texto de 24 a 48 | — | Sin desplazamiento para la etiqueta flotada |
| 7 | Filled: hover con capa del 8 % + indicador `on-surface` | — | Sin estado hover |
| 8 | Etiqueta flotada de filled a 8, sin parche ni desplazamiento | — | Sin regla |
| 9 | Error en foco **3** en ambos estilos | 2 | Borde de error más fino |
| 10 | Iconos inicial/final de 48 y texto a 52 | Sin slots | Sin iconos |
| 11 | Etiqueta flotada a 20 de texto cuando hay icono inicial | — | Sin regla |
| 12 | Filled: capa de autofill con el tono del contenedor | Solo `surface` | Amarillo de Chrome sobre otro fondo |

## 3. Cambios

`src/components/field.css`:

- **Tokens internos nuevos**: `--m3-field-label-float-y`,
  `--m3-field-label-inset`, `--m3-field-label-float-inset`,
  `--m3-field-label-hover-color` y `--m3-field-indicator`. `height` pasa a
  `3.5rem` (56 con raíz 16); `padding` y `label-gap` conservan valor.
- **Foco outlined 3 px**: el borde sigue en 1 y el anillo interior pasa de 1 a
  **2** (`FocusOutlineWidth 3.0.dp`). Sin reflow y sin mover el texto.
- **Hover de la etiqueta**: outlined la sube a `on-surface`; filled la deja en
  `on-surface-variant` (el kit no la cambia), vía token.
- **Error**: el hover que fuerza `error` se movió dentro de
  `@media (hover: hover) and (pointer: fine)` (deja de ser un P2 del
  `motion-audit`) y la etiqueta en error no vuelve al gris al pasar el ratón.
- **Filled**: `--filled` pinta `surface-container-highest`, radio 4/4/0/0,
  padding de bloque `1.5rem/0.5rem` (24/8 a raíz 16; texto 24..48), indicador
  inferior con sombra inset (1 reposo, 3 foco, sin el filo neutro encima),
  capa de hover del 8 % mezclada con `color-mix` sobre el fondo (animable),
  etiqueta flotada a 8 sin parche (texto 10..22, centro 16) y error con
  indicador `error` que también se conserva en hover. El autofill usa el tono
  del contenedor.
- **Iconos**: `__leading` y `__trailing` son cajas de 48 centradas a 4 del
  borde; `:has()` añade 52 de padding al lado ocupado y mueve la etiqueta en
  reposo. El inicial es decorativo (`pointer-events: none`, el clic enfoca el
  campo); el final es un pasillo sin puntero y solo sus controles reales
  (botón, enlace, campo, `[tabindex]`) lo recuperan.
- **Multilínea y contador**: `<textarea class="m3-field__input">` crece con
  las filas (`block-size: auto`, mínimo 56, padding de bloque en outlined);
  `__counter` dentro del apoyo se alinea a la derecha con una rejilla opt-in.
- **Alto contraste**: filled conserva un borde inferior de 1 (3 en foco) y el
  foco de outlined pasa a 3 para igualar el anillo normal; en filled sin error
  el padding no se compensa porque no hay borde lateral.

`preview/field.html`:

- Secciones **Outlined**, **Filled**, **Iconos**, **Multilínea y contador**,
  **Sobre contenedor tonal** y **Medidas**. Todos los campos con `label for`,
  `placeholder=" "`, `aria-describedby` cuando hay apoyo y `aria-invalid="true"`
  en los dos errores.
- Se carga Material Symbols **solo en esta página** para que los iconos del
  ejemplo se vean con la ligadura real (el paquete no carga fuentes).

## 4. Antes / después medido

Probe original de la pista: 36 comprobaciones, 0 fallos (el archivo del
enunciado, `tools/probes/field-kit.js`, no existe en el repo). La
re-verificación adversaria amplió a **67 comprobaciones** y encontró 10 fallos
en `39bc416` (ver §7); el estado corregido pasa las 67.

| Métrica | Antes | Después (kit) |
|---|---|---|
| Familias | outlined | outlined + filled |
| Alto | 56 | 56 / 56 |
| Radio | 4/4/4/4 | 4/4/4/4 · 4/4/0/0 |
| Outline foco | 1 + 1 = 2 | 1 + 2 = **3** |
| Indicador filled | — | 1 · foco 3 · error 3 |
| Relleno filled | — | `surface-container-highest` |
| Padding texto | 16 | 16 · filled 24/8 (texto 24..48) |
| Etiqueta reposo | 16/24, x 16, y 20 | igual en los dos estilos |
| Etiqueta flotada | 12/16, x 12, y −6 | outlined igual · filled x 16, y 10 |
| Parche de etiqueta | `surface` | outlined `surface` · filled ninguno |
| Hover etiqueta | sin cambio | outlined `on-surface` · filled sin cambio |
| Hover filled | — | fondo +8 % `on-surface`, indicador `on-surface` |
| Apoyo | 12/16, padding 16, gap 4 | igual |
| Iconos | — | 48 con texto a 52 · etiqueta flotada a 20 con icono inicial |
| Deshabilitado | 38 % | 38 % (ver desviación 1) |

Lecturas del DOM a 1280 × 900: outlined `0/16/0/16`, borde 1/1,
radio 4/4/4/4, etiqueta 16→12, x 16→12 (texto 16), y 20→−6; filled
`24/16/8/16`, borde 0, radio 4/4/0/0, fondo `rgb(43, 32, 61)` (oscuro),
indicador `inset 0 −1px`, etiqueta 16→12, y 20→10; apoyo 12/16 con 16 de
padding; iconos: `0/16/0/52` y `24/52/8/52` con etiqueta a 52.

Estados con `CSS.forcePseudoState` y ratón real (`tools/cdp-states.js`):
outlined hover borde `on-surface` y etiqueta `on-surface`; foco borde `primary`
+ anillo inset 2; error foco anillo `error`; filled hover `oklab` equivalente a
`on-surface` 8 % sobre `surface-container-highest` con indicador `on-surface`;
filled foco indicador `−3px` `primary` y etiqueta `primary`; filled error foco
`−3px` `error`. En `forced-colors`: outlined foco borde 3, filled borde inferior
1/3, error `double` 3. Árbol de accesibilidad: `role=textbox`,
`name` = etiqueta, `describedby` = apoyo, `invalid=true` en los errores; una
sola etiqueta por campo (no se duplica el texto en el AX).

## 5. Verificación

```powershell
# Estados (hover/foco/error/forced-colors/AX) con foco emulado y sin transiciones
field-states-probe.ps1 -Setup tools/probes/field-adv-states.js
# {"checks":67,"failures":[]} · console []

.\tools\ds-probe.ps1 -Page preview/field.html -Repo design-system\.worktrees\inputs -Width 320 -Height 800 -Mode json -Local
# {"ok":true,"console":[]} · scrollWidth = clientWidth = 320

adv-run.ps1 -Page preview/field.html -Width 320 -RootFont 32
# raíz 32: campos de 112, scrollWidth 320, sin desborde

node tools/css-audit.js (Resolve-Path design-system\.worktrees\inputs).Path
# archivos: 42 · PROBLEMAS: 0

node tools/motion-audit.js ...
# P1 0 · field.css sin hallazgos (antes: P2 `:hover` fuera de la media query)
```

`preview/search.html` sigue con consola limpia y la barra intacta: Search no
entra en `.m3-field__control` ni usa `--filled`, así que conserva su geometría,
su radio full y su deshabilitado.

**Nota**: `tools/probes/field-kit.js` no existía al empezar esta pista, así que
el `-Eval` del enunciado no se puede ejecutar tal cual; la medición se hizo con
un probe equivalente fuera del repo (36 comprobaciones) y con
`tools/cdp-states.js` para hover/foco/alto contraste/AX.

## 6. Desviaciones aceptadas

1. **Deshabilitado por opacidad.** El kit apaga las piezas al 38 % y añade un
   overlay del 4 %; los tokens piden `on-surface` al 12 % para el outline. Se
   mantiene la opacidad global del 38 %, que es la convención del paquete (la
   usa Search) y evita quince colores calculados por pieza. Medido: texto
   3,06:1 y etiqueta 2,16:1 sobre el fondo compuesto. WCAG 1.4.3 excluye los
   controles deshabilitados y el kit usa el mismo 38 %.
2. **Anillo de foco outlined.** El kit dibuja un trazo único de 3; aquí son
   1 de borde + 2 de sombra interior con el mismo color. Se ve igual y evita el
   reflow de `border-width` (verificado: `clientWidth` 250 antes y después).
3. **Hover del error.** El kit usa `on-error-container` para etiqueta e
   indicador en hover; se mantiene `error` para no introducir un rol que el
   resto del paquete no usa. Resuelto para outlined y filled: el indicador ya
   no vuelve a `on-surface` al pasar el ratón.
4. **Error en reposo.** La variante `State=Error` del kit lleva caret y trazo
   de 3, es decir, es un error **enfocado**. En reposo el campo queda con 1 px
   (el token de error solo publica color); el 3 aparece al enfocar.
5. **Paleta.** Los roles coinciden, pero los valores salen de otra semilla
   (en oscuro `surface-container-highest` es `#2b203d`, no `#36343B`). Es
   decisión de tema, no del campo.
6. **Prefijo, sufijo y contador.** El kit no los dibuja; no se inventan roles
   ni estructura de campo. El contador usa el hueco del apoyo con una pieza
   opt-in (`__counter`) que solo cambia el apoyo cuando existe, y el
   `<textarea>` reutiliza `__input` con alto automático.
7. **README.** Actualizado con `--filled`, `__leading`/`__trailing`, textarea y
   contador.
8. **Fuente de iconos.** El preview carga Material Symbols para que los ejemplos
   se vean; el paquete sigue sin cargar fuentes (contrato actual).
9. **Alto en rem.** El campo pasa de `56px` a `3.5rem` (56 con raíz 16). A 200 %
   de texto mide 112 y la etiqueta flotada no pisa el valor; a tamaño normal no
   cambia ni un píxel. Es la desviación deliberada del "56dp fijo" para cumplir
   1.4.4. Padding de filled `1.5rem/0.5rem` y recorrido `+1rem`, equivalentes a
   24/8 y 16 con raíz 16.
10. **Alto contraste en filled con error.** El error pinta un borde doble de
    3 en los cuatro lados (el estilo filled solo tiene indicador inferior); se
    acepta como señal no cromática y el foco añade un `outline` de sistema. El
    texto se desplaza 1 px respecto al reposo.

## 7. Re-verificación adversaria (2026-12-03)

Re-medido el commit `39bc416` contra el espejo del kit y contra el propio
preview. Los 120 nodos del `COMPONENT_SET` siguen cuadrando (radio, 56, 48 de
icono, etiqueta 8..24 / 16..40, indicador 1/3, hover 8 %), pero el borde de
algunos estados no estaba donde el informe decía. Se corrigió en
`fix(field): …` y se volvió a medir todo.

### Hallazgos

| # | Sev. | Qué pasaba | Evidencia |
|---|---|---|---|
| 1 | **P1** | Filled enfocado: el indicador de reposo (1 px `on-surface-variant`) seguía pintándose **encima** del anillo de 3 px `primary` (la primera sombra va delante). El foco no era un 3 px limpio: dejaba un filo gris en el borde inferior. | `box-shadow` medido: `rgb(180,165,200) 0 -1px inset, rgb(225,203,255) 0 -3px inset`; captura a 4× con la línea gris bajo el primary. |
| 2 | **P1** | Filled a 200 % de texto: la etiqueta flotada bajaba hasta 28,1 y el valor empezaba a 24 → **4,1 px de solape** visible. El outlined no solapa, pero el filled nuevo sí. | 1280×900, raíz 32: etiqueta 3,87..28,13; `padding-top` 24. Captura con "Nombre" encima de "Gustavo Gálvez". |
| 3 | **P2** | Error en filled + hover: el hover de filled (0,6,0) ganaba a la base de error (0,5,0) y devolvía el indicador a `on-surface`. El campo parecía válido al pasar el ratón. | `:hover` forzado: `box-shadow: rgb(239,224,255) 0 -1px` en `#filled-error`. |
| 4 | **P2** | El `__trailing` era un pasillo de 48 con `pointer-events: auto`: un icono final decorativo se tragaba el clic y **no enfocaba el campo**. Con botón funcionaba por accidente. | Campo con `<span class="m3-field__trailing"><span class="m3-icon">scale</span></span>`: `elementFromPoint` = `m3-icon`, `activeElement` ≠ input. |
| 5 | **P2** | `<textarea class="m3-field__input">` heredaba `block-size: 56px`: dos líneas visibles y scroll interno; en outlined el texto empezaba a 0 con la etiqueta encima. | `height 56`, `padding-block 0/0`, 4 líneas → `scrollHeight 96 > clientHeight 54`. |
| 6 | **P2** | El informe decía que "el hueco del apoyo" era el sitio del contador, pero un contador en el apoyo quedaba **pegado al texto**, a 242 px del borde derecho. | `<p class="m3-field__support"><span>Apoyo</span><span>3/20</span></p>`: `display: block`, `rightGap 242,28`. |
| 7 | **P3** | `forced-colors`: la compensación de padding del foco (16−2) se aplicaba a filled, que no tiene borde lateral → el texto se movía 2 px a la izquierda al enfocar. | Padding 14 con `border-left: 0`; `clientWidth` 256 vs 252. |
| 8 | **P3** | 320 px + 200 %: la rejilla no podía encogerse por el ancho intrínseco del input y la página desbordaba 12 px (332 vs 320). También el input tonal se salía de su campo (152,88 en una caja de 96). | `scrollWidth 332`, `clientWidth 320`; input 152,88 > field 96. |
| 9 | **P3** | El README no mencionaba `--filled`, los iconos, textarea ni contador. | Sección "Campo de texto" solo con outlined. |

Los puntos 1, 2 y 3 no los cubría el probe de 36 comprobaciones del informe
original: medía el anillo de foco como "hay un `-3px` primary" sin mirar que
hubiera otra sombra delante, y solo comprobaba la etiqueta a 100 %.

### Correcciones aplicadas

`src/components/field.css`:

- **Foco filled**: en `:focus` el indicador de reposo pasa a transparente; el
  anillo inferior de 3 px es la única señal. Igual en error.
- **Error filled en hover**: regla propia dentro de
  `@media (hover: hover) and (pointer: fine)` que conserva el indicador
  `error`.
- **Trailing**: el contenedor de 48 pasa a `pointer-events: none`; solo
  `button`, `a`, `input`, `select`, `textarea` y `[tabindex]` recuperan el
  puntero. El icono decorativo deja pasar el clic al campo.
- **Alto elástico**: `--m3-field-height: 3.5rem`, padding de filled
  `1.5rem 0.5rem` y recorrido `+1rem`. A raíz 16 son los 56/24/8/16 de
  siempre; a 32 el campo mide 112, el texto empieza a 48 y la etiqueta acaba a
  43,7 → 4,3 px de aire en vez de 4,1 de solape.
- **Rejilla**: `grid-template-columns: minmax(0, 1fr)` y `min-inline-size: 0`
  en `.m3-field` y `.m3-field__control`; el input ya no impone su ancho
  intrínseco y 320 + 200 % no desborda.
- **Textarea**: `block-size: auto`, `min-block-size` del campo, `resize:
  vertical`; en outlined `padding-block: 16` para no tocar la etiqueta.
- **Contador**: `.m3-field__support:has(.m3-field__counter)` pasa a rejilla
  `minmax(0,1fr) auto`; el contador se alinea a la derecha. Sin contador el
  apoyo sigue siendo un bloque normal.
- **Alto contraste**: en filled sin error, el foco conserva `padding-inline:
  16` (no hay borde lateral que compensar).

`preview/field.html`: sección **Multilínea y contador** con un `<textarea>`
filled y un campo con `maxlength`/`__counter`.

`README.md`: bloque de variantes, iconos, textarea y contador.

### Re-medición

```powershell
# Estados (hover/foco/error/forced-colors/AX) con foco emulado y transiciones a 0
field-states-probe.ps1 -Setup tools/probes/field-adv-states.js
# 67 comprobaciones, 0 fallos (commit 39bc416 sin corregir: 10 fallos)

# Escala
ds-probe ... -Width 320 -Height 800       # scrollWidth 320 = clientWidth; consola []
adv-run ... -RootFont 32 -Width 320      # scrollWidth 320; campos de 112
adv-run ... -RootFont 32 -Width 1280     # filled label bottom 43,69 < text top 48

# Regresión de Search (preview/search.html, 1280)
# antes 39bc416^ vs después: JSON idéntico (14 barras, alto 56, iconos 24/48,
# padding 0/8, radio 0, borde 0, consola [])

node tools/css-audit.js ...   # 42 archivos, PROBLEMAS: 0
node tools/motion-audit.js ...# P1 0; field.css sin hallazgos
```

| Métrica | 39bc416 | Corregido |
|---|---|---|
| Foco filled, sombra inferior | 1 px gris + 3 px primary | **3 px primary** |
| Filled a 200 %, etiqueta/valor | −4,1 px (solape) | **+4,3 px** |
| Error filled en hover | indicador `on-surface` | **`error`** |
| Trailing decorativo | clic en el icono, sin foco | **clic en el campo** |
| Textarea | 56 fijo, 0 de padding | **106 (3 filas), 16/16** |
| Contador | inline, 242 px del borde | **derecha, 16 de padding** |
| `forced-colors` filled foco | padding 14, texto −2 px | **padding 16** |
| 320 + 200 % página | 332 × 320 | **320 × 320** |
| Search | — | **idéntico** |

Estado final de los 120 nodos del kit: radio 4/4/0/0, 56 de alto, iconos de
48 con texto a 52, etiqueta de 16 a 12/16, indicador 1→3, hover del 8 % y
apoyo 12/16. AX: `role=textbox`, nombre una sola vez desde `<label>`,
`description` desde `aria-describedby` e `invalid=true` con mensaje; el
`textarea` expone `multiline=true` en cuanto se usa. En `forced-colors` hay
borde (3 en foco), caret `CanvasText`, etiqueta con fondo `Canvas` y apoyo
`GrayText`.
