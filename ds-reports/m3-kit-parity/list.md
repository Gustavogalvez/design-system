# List — paridad con el Material 3 Design Kit

**Veredicto: paridad incompleta corregida.** Alturas, sangría, hueco, leading y
separadores ya coincidían, pero faltaban dos piezas del kit —el **slot trailing
con controles de selección** (checkbox, radio, switch) y la **subcabecera de
sección**— y la tipografía del trailing no era la del kit (body-medium 14/20 ·
400 · +0,25 frente a 14/20 · 500 · +0,1). Además, el ejemplo de tres líneas
medía **108** en vez de 88 porque la etiqueta envolvía. Se corrigen las tres
cosas y se documentan las desviaciones que no se pueden mover desde `list.css`.

Fecha: 2026-12-03 · Rama `parity/overlays` · Base `4767cd8`
Fuente: espejo `figma/material3` — página **Lists** (`55141:14249`, 14 011 nodos),
sus dos secciones (`55412:16936` Baseline y `59106:13013` expresiva), los doce
`COMPONENT_SET` y los nodos de texto y control. Consultas con `figma-local.mjs`
(`tree`, `node`) y `node:sqlite` sobre `nodes.db` para los nombres de variante.
Medición: `tools/ds-probe.ps1` + `tools/probes/list-kit.js` (1280 × 900 y
320 × 800, Chrome 158 local, `deviceScaleFactor 1`, fuentes cargadas) y
`tools/probes/list-styles.mjs` (DevTools Protocol con puntero y teclado reales
para hover, pulsado y foco).

## 1. Anatomía en el kit

La página tiene dos bloques con geometrías distintas:

| Bloque | Nodos | Geometría |
|---|---|---|
| `List item/List Item: 0 Density` | `51964:63037`, 238 variantes de 360 | **referencia de alturas**: 56 / 72 / 88; 8 de relleno vertical (12 a tres líneas), 16 de sangría y 16 de hueco |
| `List item/List Item: -2 y -4 Density` | `51964:65924`, `51964:68562` | 48 y 40 de alto (densidades compactas) |
| `List item` (expresivo) | `59106:13183`, 24 variantes de 280 | 80 de alto con tres filas de texto, relleno 16/10, hueco **12**, radio 4 |
| `List` | `59106:13028`, 12 variantes de 280 | listas de ejemplo (52/64/84 por densidad −4) |
| `List item - Accordion` / `Swipe` | `59106:13316`, `59106:13321` | patrones aparte (ver §7) |
| `Building blocks/*` | `59106:13333`…`59106:13414` | leading (10), trailing (8), content (2), reveal (9), botón de acordeón (8) |

Medidas del list item 0 Density (`state-layer` `51964:63040` y hermanos) y del
texto (`51964:63043`, `51964:63042`, `51964:63044`, `51964:63045`):

| Pieza | Kit |
|---|---|
| Alto | 56 (una línea), 72 (dos), 88 (tres). Con overline + apoyo de dos líneas, 104; con imagen de 114 × 64, hasta 144 |
| Relleno | 16 / 16 en línea; **8** en bloque en una y dos líneas; **12** en tres |
| Hueco entre slots | 16 |
| Etiqueta | Roboto 16/24 · 400 · +0,5 (body large) |
| Supporting | 14/20 · 400 · +0,25 (body medium) |
| Overline | 12/16 · 500 · +0,5 (label medium) |
| Trailing (expresivo) | 14/20 · 500 · +0,1 (label large, `I59106:13248;59106:13358`) |
| Trailing (baseline) | 11/16 · 500 · +0,5 (`51964:63045`, oculto en las variantes) |
| Icono líder | caja 24 × 24, glifo 16 × 16 |
| Avatar / monograma | 40 × 40, radio *full* |
| Imagen líder | 56 × 56, radio 0 |
| Checkbox trailing | caja de estado 40 dentro de un frame de 44 × 48 (target 48) |
| Radio trailing | icono 24 con capa 40 dentro de una caja de 24 × 24 |
| Switch trailing | 52 × 32 |
| Icono trailing | 24 × 24 (chevron 5 × 10) |
| Separador | 1 px `outline-variant`; 16 de sangría en el set expresivo (`I59106:13031`, 248 de 280); completo en el baseline |
| Estados (`List item`) | Enabled radio 4 · Hovered capa `on-surface` 8 % y capa de 12 · Focused capa 10 % + anillo 3 `secondary` por dentro (radio 13) · Pressed capa 8 % · Disabled sin capa · Dragged radio 16 con `surface-container` + capa 16 % · Selected radio 16 `secondary-container` / `on-secondary-container` |

La subcabecera **no existe** en esta página. La tabla de M3 la define como tile
de 48 dp con 16 de sangría y label large; el único nodo parecido del kit es el
`Subheader` de `Horizontal/Divider with subhead` (16 de sangría, 4 de hueco,
14/20 · 500), que ya usa el informe de `divider`.

## 2. Diferencias encontradas

| Categoría | Kit | Paquete (antes) | Resultado |
|---|---|---|---|
| Alturas 56 / 72 / 88 | 56 · 72 · 88 | 56 · 72 · **108** en el ejemplo de tres líneas | **corregido en el preview** (§3) |
| Sangría en línea | 16 / 16 | 16 / 16 | igual |
| Relleno en bloque | 8 · 8 · 12 | 4 · 4 · 12 | **se mantiene 4** (D1) |
| Hueco entre slots | 16 (baseline) / 12 (expresivo) | 16 | igual al baseline (D2) |
| Etiqueta / supporting / overline | 16/24 · 14/20 · 12/16 | iguales | igual |
| Trailing de texto | 14/20 · 500 · +0,1 (expresivo) | 14/20 · **400 · +0,25** | **corregido** |
| Icono 24 · avatar 40 · imagen 56 | 24 / 40 / 56 | 24 / 40 / 56 | igual |
| **Trailing con checkbox, radio o switch** | el set completo lo publica | **no existía** | **añadido al preview + slot adaptado** |
| **Subcabecera de sección** | 48 + 16 + label large (tabla de M3) | **no existía** | **añadida** |
| Separador | 1 px, inset 16 | igual | igual |
| Reposo / hover / foco / pulsado / seleccionado | 4 / 12 / 16 / 16 / 16 | iguales (medidos con puntero real) | igual |
| Selección | `secondary-container`, radio 16 | igual + peso 500 + check | igual (D7) |
| Deshabilitado | 38 % (tokens M3) | 0,38 y sin capa | igual (D6) |
| Anillo de foco | 3 `secondary` por dentro | 3 `primary` a 2 | se mantiene (D4) |

Origen del 108: en el ejemplo de tres líneas la etiqueta
«Servidor el servidor de ejemplo» envolvía a dos líneas a 1280 y la fila medía
12 + 16 + 48 + 20 + 12 = 108. La etiqueta pasa a «Servidor local» y la fila mide
88 (12 + 16 + 24 + 20 + 12 = 84, mínimo 88).

## 3. Cambios aplicados

`src/components/list.css` (solo tres bloques; el resto queda intacto):

```diff
+.m3-list__subheader {
+  display: flex;
+  align-items: center;
+  min-block-size: 48px;
+  margin: 0;
+  padding-block: 12px;
+  padding-inline: var(--m3-list-leading-space, 16px);
+  color: var(--md-sys-color-on-surface-variant);
+  font-family: var(--md-ref-typeface-plain);
+  font-size: var(--md-sys-typescale-label-large-size);
+  line-height: var(--md-sys-typescale-label-large-line);
+  letter-spacing: var(--md-sys-typescale-label-large-tracking);
+  font-weight: var(--md-sys-typescale-label-large-weight);
+}
```

```diff
 .m3-list__trailing {
   …
+  text-align: end;
   color: var(--md-sys-color-on-surface-variant);
   font-family: var(--md-ref-typeface-plain);
-  font-size: var(--md-sys-typescale-body-medium-size);
-  line-height: var(--md-sys-typescale-body-medium-line);
-  letter-spacing: var(--md-sys-typescale-body-medium-tracking);
+  font-size: var(--md-sys-typescale-label-large-size);
+  line-height: var(--md-sys-typescale-label-large-line);
+  letter-spacing: var(--md-sys-typescale-label-large-tracking);
+  font-weight: var(--md-sys-typescale-label-large-weight);
 }
+
+/* Con un control dentro, el slot deja de recortar. */
+.m3-list__trailing:has(> :is(.m3-checkbox, .m3-radio, .m3-switch)) {
+  display: flex;
+  align-items: center;
+  max-inline-size: none;
+  overflow: visible;
+  white-space: normal;
+}
```

Se ajustan además dos comentarios (cabecera del archivo y la excepción de la
imagen de 56) para que digan lo que el archivo hace.

`preview/list.html`:

- Nueva sección **Trailing** con tres demos: checkbox en fila de 56, radio en
  filas de 72 dentro de un `fieldset.m3-radio-group` con `legend` oculto, y
  switch en fila de 72. En las tres la fila es un `div` estático: **el control
  es el único interactivo** y su nombre sale de la etiqueta de la fila con
  `aria-labelledby`. Ningún `<a>`/`<button>` envuelve un control.
- Nueva sección **Subcabecera de sección** con dos `h3.m3-list__subheader`
  («Cuenta» y «Preferencias») fuera del `<ul>`, como encabezado del bloque.
- Se enlazan `checkbox.css`, `radio.css` y `switch.css` (los tres componentes ya
  alineados; no se modifican).
- El ejemplo de tres líneas usa «Servidor local» para medir 88.
- Las pistas de «Alturas» y «Seleccionada» dicen la verdad medida (colchón 4 /
  12 y peso enfatizado 500 en vez de «bold»).

No hay clases públicas nuevas salvo `.m3-list__subheader`. Las existentes
conservan su nombre y su contrato; `.m3-list__trailing` sigue aceptando texto,
icono o control.

## 4. Medición antes y después

Unidades en px. «Antes» es `4767cd8`; «después», esta rama. Mismo probe y misma
página.

| Medida | Kit | Antes | Después |
|---|---|---|---|
| Alturas del ejemplo (una / dos / tres) | 56 · 72 · 88 | 56 · 56 · 72 · 72 · **108** | **56 · 56 · 72 · 72 · 88** |
| `min-block-size` | 56 · 72 · 88 | 56 · 72 · 88 | igual |
| Sangría en línea | 16 / 16 | 16 / 16 | 16 / 16 |
| Relleno en bloque | 8 · 8 · 12 | 4 · 4 · 12 | 4 · 4 · 12 (D1) |
| Hueco | 16 | 16 | 16 |
| Etiqueta | 16/24 · 400 · +0,5 | 16/24 · 400 · +0,5008 | igual |
| Supporting | 14/20 · 400 · +0,25 | 14/20 · 400 · +0,2002 | igual (D12) |
| Overline | 12/16 · 500 · +0,5 | 12/16 · 500 · +0,5004 | igual |
| **Trailing** | 14/20 · 500 · +0,1 | 14/20 · **400 · +0,25** | **14/20 · 500 · +0,0994** |
| Icono / avatar / imagen | 24 · 40 · 56 | 24 · 40 · 56 | igual |
| **Subcabecera** | 48 · 16 · 14/20 · 500 · +0,1 | no existía | **48 · 16/16 · 14/20 · 500 · +0,0994** |
| **Controles trailing** | checkbox 40 (target 48) · radio 24/40 · switch 52 × 32 | no existía | **5 controles: 48 × 48 × 4 y 52 × 48; filas 56/56/72/72/72** |
| Slot trailing con control | sin recorte | `overflow: hidden` (recortaba el anillo) | **`visible`, `max-inline-size: none`** |
| Separador | 1 px · `outline-variant` · inset 16/16 | igual | igual |
| Seleccionado | `secondary-container`, 16 | igual + 500 + check | igual |
| Hover (puntero real) | capa 8 % · radio 12 | 0,08 · 12 | 0,08 · 12 |
| Pulsado | capa 8 % · radio 16 | 0,10 · 16 | 0,10 · 16 (D5) |
| Foco (teclado real) | 3 `secondary` por dentro | 3 `primary` a 2 · capa 0,10 | igual (D4) |
| Deshabilitado | 38 % | 0,38 y capa suprimida | igual |
| Desborde horizontal a 320 | — | 0 | 0 (`wide: []`) |
| Consola | — | `[]` | `[]` |

Consumidores (`bottom-sheet`, `search`, `side-sheet`), medidos con el CSS de
`4767cd8` y con el de esta rama, misma página y mismo probe:

| Consumidor | Antes | Después |
|---|---|---|
| `bottom-sheet`, alturas de fila | 56 · 56 · 56 · 56 | idénticas |
| `search`, alturas | 56 · 56 · 72 · 72 · 72 · 56 · 56 · 56 · 56 | idénticas |
| `side-sheet`, alturas | 72 · 72 · 72 · 72 | idénticas |
| `search` / `side-sheet`, trailing | 14/20 | 14/20 (solo peso 400 → 500 y tracking +0,25 → +0,1) |
| Desborde en los tres | 0 | 0 |

## 5. Verificación

```powershell
# 1280 × 900 con probe
.\tools\ds-probe.ps1 -Page preview/list.html -Repo design-system\.worktrees\overlays `
  -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\list-kit.js
#   → failed: []   ·   console: []   ·   42 comprobaciones

# 320 × 800 (pedido en el encargo y también con el probe)
.\tools\ds-probe.ps1 -Page preview/list.html -Repo design-system\.worktrees\overlays `
  -Width 320 -Height 800 -Mode json -Local
.\tools\ds-probe.ps1 -Page preview/list.html -Repo design-system\.worktrees\overlays `
  -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\list-kit.js
#   → failed: [] · docOverflowX: 0 · wide: [] · console: []

node tools/css-audit.js design-system\.worktrees\overlays
#   → PROBLEMAS: 0

node tools/motion-audit.js design-system\.worktrees\overlays
#   → P1 0 · P2 6 · P3 4; en list.css solo «sin bloque propio de movimiento
#     reducido» (P3), anterior a este commit: base.css ya lo resuelve en global.

node tools/probes/list-styles.mjs --repo design-system\.worktrees\overlays
#   → hover 12 / 0,08 · pulsado 16 / 0,10 · seleccionado 16 sin hover ·
#     foco 3 solid primary offset 2 · reduced-motion 0,001 s · forced-colors
#     capa `none`, selección con outline y deshabilitado 0,38.
```

`tools/probes/list-kit.js` es nuevo y vive en el workspace, fuera del paquete
(igual que el resto de probes): compara 42 medidas con los valores de este
informe y devuelve `failed: []`.

Accesibilidad comprobada en el probe y en el marcado:

- `<ul>`/`<li>` en todas las listas (el navegador ya expone `list`/`listitem`;
  no se añade ARIA redundante).
- Un solo interactivo por fila: en las filas con enlace o botón, 0 descendientes
  interactivos; en las filas con control, la fila no es interactiva.
- Todos los enlaces y botones tienen texto (nombre accesible) y los cinco
  controles resuelven su nombre desde el `aria-labelledby` de la fila.
- Target de los controles: 48 × 48 (checkbox y radio) y 52 × 48 (switch); la
  fila de una línea sigue midiendo 56.
- Foco visible: anillo de 3 con offset 2, medido con Tab real.
- Selección con tres señales: `aria-current`, contenedor `secondary-container` y
  etiqueta en peso 500 más el check en el leading.

## 6. Descartado, con argumento

1. **D1 · Relleno vertical de 8.** El kit mide 8 porque su `state-layer` tiene
   una caja de contenido fija de 40 (el frame cuenta el overline aunque esté
   oculto): 8 + 40 + 8 = 56. En el paquete la altura es un mínimo y el
   contenido real de una línea mide 24, así que cualquier colchón ≤ 16 da 56
   exactos. Trasplantar 8 no reproducía ninguna medida y **movía consumidores**:
   `bottom-sheet` escribe filas de dos líneas sin `--two-line` y sus filas
   pasaban de 56 a 60 (medido y revertido). Se conserva 4, que además deja
   entrar un control de 48 justo (48 + 4 + 4 = 56).
2. **D2 · Hueco de 12 del set expresivo.** El set `List item` de 280 usa 12,
   pero también usa 80 de alto y 10 de relleno: es otra densidad. Las alturas
   56/72/88 que el encargo fija son las del list item 0 Density, que mide 16. Se
   sigue el set dueño de las alturas.
3. **D3 · Trailing de 11/16.** El kit se contradice: el list item baseline
   publica «Trailing supporting text» 11/16 · 500 · +0,5, pero **ninguno de sus
   784 nodos es visible** en el espejo (0 con `visible: true`); el building
   block `Trailing element` del set expresivo —el que se ve en las instancias de
   Search (`I59178:5022;…`)— mide 14/20 · 500 · +0,1. Este componente toma forma,
   estados y selección del set expresivo, así que toma también su 14/20. El
   cambio real es peso 400 → 500 y tracking +0,25 → +0,1.
4. **D4 · Anillo de foco.** El kit dibuja 3 `secondary` **por dentro** (radio 13,
   caja 274 × 74 sobre 280 × 80). El paquete usa el anillo global de
   `base.css` —3 `primary` a 2— en 20 componentes, y `checkbox.md` §6.2 ya
   argumentó por qué no se cambia solo en un control. Se mantiene.
5. **D5 · Capa de pulsado al 10 %.** El kit mide 8 %, el token global
   `--state-pressed` vale 0,10 y M3 publica 10 % para pressed. Se conserva el
   token; no se toca `tokens.css` desde este commit.
6. **D6 · Deshabilitado.** La variante `Disabled` del kit no atenúa nada: el
   texto sigue en `#1D1B20` y solo desaparece la capa. Es un stub del archivo;
   el paquete aplica el 38 % de los tokens y de Compose.
7. **D7 · Peso de la etiqueta seleccionada.** El kit deja la etiqueta en 400 y
   señala la selección solo con el relleno. El encargo exige que el ítem
   seleccionado no dependa solo del color: se mantiene el peso enfatizado (500)
   y el check del marcado.
8. **D8 · Estado arrastrado.** El kit lo dibuja con `surface-container`, capa
   16 % y radio 16. No hay API de arrastre en el paquete ni estaba en la lista
   de estados pedida; añadirla sin comportamiento sería una clase muerta.
9. **D9 · Forma del hover.** El kit separa contenedor (4) y capa (12); el
   paquete mueve el radio de la fila a 12 y la capa lo hereda. El píxel pintado
   es el mismo (medido: capa 12, fila 12, fondo transparente), con un token
   menos y el morph ya documentado en `list.css`.
10. **D10 · Subcabecera.** No está en el kit de Lists, así que no hay nodo que
    copiar: se toma el tile de 48 dp, 16 de sangría y label large de la tabla de
    M3 y la etiqueta 14/20 · 500 del subhead del divisor. Se publica como clase
    (`.m3-list__subheader`) porque es estructura de la lista, y se coloca fuera
    del `<ul>` para no romper `list`/`listitem`.
11. **D11 · Tamaños de los controles.** No se reescribe ningún control: se usan
    `checkbox.css`, `radio.css` y `switch.css` tal como están (18/40/48,
    20/40/48 y 52 × 32/48). El frame de 44 × 48 del kit deja 2 px más de aire;
    el target de 48 y la altura de 56 se respetan igual.
12. **D12 · Tracking del supporting.** El kit mide +0,25 px; el token base
    `--md-sys-typescale-body-medium-tracking` vale 0.0143em = +0,2 px. Es una
    desviación de typescale global, no de list; se anota y no se toca.

## 7. Fuera de alcance, con motivo

- **Accordion y Swipe.** `List item - Accordion` (2 variantes), `List Item -
  Swipe` (4) y `Building blocks/Reveal element` (9) son patrones de interacción
  con comportamiento (expandir, revelar acciones), no variantes del list item.
  No hay componente `accordion` ni `swipe` entre los 37 del paquete y ninguno de
  los dos estaba en el encargo.
- **Controles como leading.** El kit también publica checkbox, radio y switch en
  `Building blocks/Leading element` (48 × 48 y 52 × 32). El encargo pedía el
  trailing; el slot leading ya acepta cualquier hijo y no necesita CSS nuevo.
- **Densidades −2 y −4.** Los sets de 48 y 40 existen, pero el paquete publica
  las alturas 56/72/88 y no tiene modificadores de densidad en `list.css`.

## 8. Cabos sueltos

- `ds-reports/m3-kit-parity/PLAN.md` sigue marcando `Lists` como pendiente; la
  tabla la actualiza la pasada de coordinación.
- `README.md` lista clases del paquete y no menciona `.m3-list__subheader`; este
  commit no puede tocarlo.
- El ejemplo de tres líneas del preview muestra overline + etiqueta + apoyo de
  una línea (84 de contenido, 88 por mínimo). El 88 del kit es etiqueta + apoyo
  de dos líneas, y su variante con overline y apoyo de dos líneas mide 104: el
  mínimo del paquete la absorbe igual, pero el preview no la duplica para no
  alargar la página.
- `search` y `side-sheet` usan `.m3-list__trailing`; heredan el peso 500 y el
  tracking +0,1. Las alturas no cambian (medido antes y después).
