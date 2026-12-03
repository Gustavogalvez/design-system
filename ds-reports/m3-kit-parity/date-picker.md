# Date picker — paridad con el Material 3 Design Kit

**Veredicto: paridad alta.** El paquete acertaba en la anatomía —tarjeta 360, radio 28,
`surface-container-high`, celda de día de 40 sobre un target de 48, rejilla de 42 celdas,
pie con dos text buttons en `primary`— pero se desviaba en **ocho medidas** y en una
**pieza de la fila de mes**: el hueco entre la etiqueta y la fecha era de 4 en vez de 36
(la cabecera lo escondía en 20 px de aire muerto al fondo), la fila de días de la semana
medía 32 en vez de 48, sus etiquetas iban en `label-large` 14/20 en vez del 16/24
`on-surface` del kit, la rejilla declaraba 8 de relleno inferior de más, el pie medía 64
en vez de 60 con text buttons de 48 visibles y radio 24 en vez de 40 y 20, el anillo de
hoy se dibujaba separado 2 px del círculo de 40 en vez de pegado por dentro, y el mes y
las flechas estaban en el orden antiguo (flecha · mes centrado · flecha) en vez del que
dibuja el kit (mes al inicio · dos flechas juntas al fin). Con los ajustes, la tarjeta
cae exactamente en la aritmética del kit: **120 + 56 + 336 + 60 = 572** y cada bloque
coincide al píxel con su nodo.

El kit publica el marco del modal en **360 × 524** porque su rejilla declara 288 de alto
teniendo dentro siete filas de 48 (336): la sexta semana se sale del marco y se pinta
debajo del pie (medido: filas en y = 713, 761, 809, 857, 905, 953 y **1001**, con el pie
empezando en 1001). La altura fiable es la de su propia variante docked —48 × 7 = 336
más 4 de relleno— así que el informe sigue esa aritmética y no el 524 del marco.

No se tocó ningún behavior: `src/behaviors/date-picker.js` sigue generando la rejilla y
resolviendo foco, roving tabindex, teclado, selección y modal; solo se comprobó que todo
sigue funcionando (§5.4). Las clases públicas (`m3-date-picker`, `--modal`, `--month-change`,
`__header`, `__label`, `__selected`, `__toolbar`, `__nav`, `__period`, `__calendar`,
`__grid`, `__weekdays`, `__weekday`, `__row`, `__day`, `--today`, `--outside`, `--selected`,
`__footer`, `__action`, `--confirm`) se mantienen, y también las de la capa modal. Los
tokens `--m3-date-picker-*` anteriores siguen existiendo con sus nombres; cambia el valor
de `--m3-date-picker-gap-header` (4 → 36) y se añaden `--m3-date-picker-action-block` y
`--m3-date-picker-action-radius`.

Fecha: 2026-12-03 · Rama `parity/overlays` · Base `c12502e`, árbol limpio.
Re-verificado por el agente adversario (§8): un **P2** corregido —el eje del toolbar con
el texto al 200 % por debajo de 400 px—, tres observaciones P3 y el resto del informe
confirmado con medida, incluida la aritmética de 572 y el estado hoy + elegido.
Fuente: espejo `figma/material3` — página **Date & time pickers** (`55141:14175`),
`COMPONENT_SET` **Modal date picker** (`51954:18136`, 3 variantes), **Input date picker**
(`51954:18540`), **Docked input date picker [desktop]** (`51954:18567`) y el bloque
**`.Building Blocks/Local M3 calendar cell`** (`51954:18817`, 22 variantes). Consultas
con `figma-local.mjs` (`tree`, `q`) y volcado directo de `nodes.db` leyendo
`absoluteBoundingBox`, `layoutMode`, `itemSpacing`, `padding*`, `cornerRadius`,
`strokeWeight`/`strokeAlign`, `fills`, `boundVariables`, `effects` y los estilos de texto.
Medición: `tools/ds-probe.ps1` (Chrome local, `deviceScaleFactor 1`, `document.fonts.ready`)
con los probes `date-picker-kit.js`, `date-picker-a11y.js`, `date-picker-contrast.js`,
`date-picker-modal-fit.js`, `date-picker-forced.js` y `overflow.js`, más `tools/adv-run.js`
(`--root-font 32`, `--media forced-colors=active`). Los probes viven en
`C:\...\Proyecto predeterminado\tools`, fuera del repositorio, así que no entran en el
commit.

## 1. Matriz del kit

| Elemento | Nodo | Tamaño | Notas |
|---|---|---|---|
| `Modal date picker` | `51954:18136` | 1148 × 724 | Set con **3 variantes**: `Type` = `Day`, `Year`, `Full-screen (range)` |
| `Type=Day` | `51954:18137` | 360 × 524 | `cornerRadius 28`, `clipsContent true`, `surface-container-high`, **sin sombra** |
| `Header` | `51954:18138` | 360 × 120 | Relleno 16/12/12/24, `itemSpacing 8`, tinta inferior de 1 en `outline-variant` |
| `Label and Date` | `51954:18139` | 268 × 92 | `itemSpacing 36` |
| `Supporting text` | `51954:18140` | 268 × 16 | Roboto 14/20 500, tracking 0.1, `on-surface-variant` |
| `Week day, Day` | `51954:18141` | 268 × 40 | Roboto 32/40 400, tracking 0, `on-surface` |
| `Icon button` (edit) | `51954:18142` | 48 × 48 | Small round, 40 visibles; es el cambio a entrada de texto |
| `Local Selection Row` | `51954:18143` | 360 × 56 | Relleno 4/12/4/16, `SPACE_BETWEEN` |
| `Menu button` (mes) | `51954:18144` | 119 × 40 | Etiqueta 14/20 500 `on-surface-variant` + chevron de 18; pastilla r20 |
| `Controls` | `51954:18145` | 96 × 48 | Dos icon buttons de 48 **pegados** (gap 0) |
| `Local Calendar grid` | `51954:18148` | 360 × 288 | Relleno inline 12; **siete** filas de 48 dentro (336) |
| `Days of the week` | `51954:18149` | 336 × 48 | Siete celdas de 48 con una letra 16/24 `on-surface` |
| `Week 1…6` | `51954:18164`…`18204` | 336 × 48 | Siete celdas de 48; y = 761…1001, paso **48** |
| `Local Actions` | `51954:18212` | 360 × 60 | Relleno 4/12/8/12, gap 8, `SPACE_BETWEEN` |
| `Clear button` | `51954:18214` | 66 × 48 | Text button con icono opcional; `Show clear button` = `true` |
| `Cancel` / `OK` | `54584:25498` / `51954:18215` | 76 × 48 / 51 × 48 | Caja visible 40, pill r20, relleno 16, 14/20 500 `primary` |
| Celda del calendario | `51954:18817` | 48 × 48 | 22 variantes `Type` × `State`; contenedor 40 r100 |
| `Type=Year` | `51954:18216` | 360 × 516 | Rejilla de años 312 × 312 con celdas 88 × 52 |
| `Type=Full-screen (range)` | `51954:18254` | 360 × 696 | App bar 48 + título 72; letras de 48; meses apilados con scroll; pie 60 |
| `Input date picker` | `51954:18540` | 716 × 314 | 2 variantes; tarjeta 328 × 278 r28 con campo, cabecera 128 y pie 60 |
| `Docked input date picker [desktop]` | `51954:18567` | 1147 × 583 | 3 variantes; popover 360 × 460 **r16**, sin cabecera, fila de menús 64, rejilla 340, pie 56 |

### Colores resueltos contra las variables

| Uso | Variable | Claro | Rol |
|---|---|---|---|
| Fondo de la tarjeta | `54778:454` | `#ECE6F0` | `surface-container-high` |
| Etiqueta y etiqueta del mes | `54778:429` | `#49454F` | `on-surface-variant` |
| Fecha y nombres de día | `54778:427` | `#1D1B20` | `on-surface` |
| Hoy (anillo y número) | `54778:407` | `#6750A4` | `primary` |
| Día elegido | `54778:407` | `#6750A4` | `primary` |
| Separador de cabecera | `54778:431` | `#CAC4D0` | `outline-variant` |
| Franja de rango | `54778:414` | `#E8DEF8` | `secondary-container` |
| Capa de hover / pulsado | `55001:406` / `55001:407` | `#1D1B20` al 8 % / 10 % | `on-surface` |
| Anillo de foco | `54778:412` | `#625B71` | `secondary`, 3 px |
| Texto deshabilitado | `54778:427` al 38 % | — | `on-surface` |

### Elevación

La variante `Day` declara `effects: []`: el kit la dibuja suelta sobre el lienzo, sin
sombra y sin borde. El paquete conserva el **nivel 3** en el modal y el anillo interior de
1 px en el docked (§6).

## 2. Anatomía del kit, en dp

```
   0
  16  relleno superior de la cabecera
  16  etiqueta   (label-large 14/20 en una caja de 16)
  36  hueco
  40  fecha      (headline-large 32/40)
  11  relleno inferior
   1  línea outline-variant
 120  → cabecera
   4  relleno de la fila
  48  icon buttons (el menú de mes mide 40 y se centra)
   4
  56  → fila de selección
  48  letras de los días (siete celdas de 48)
 288  seis semanas de 48            ← el marco declara 288; el contenido son 336
  60  → rejilla declarada / 336 real
   4  relleno del pie
  48  target del text button (40 visibles, r20)
   8  relleno inferior
  60  → pie
```

- Total con la sexta semana: **120 + 56 + 336 + 60 = 572**. El marco del kit suma 524
  porque su rejilla declara 288 y deja la sexta semana bajo el pie.
- El texto arranca a **24** del borde de inicio en la cabecera y en el menú de mes
  (16 de relleno + 8 del relleno interno del botón); la rejilla arranca a **12 + 4** de
  la celda de 48 = **16** visibles para el primer círculo.
- El target de cada día es la celda de **48**; el círculo visible, **40**.
- El anillo de hoy es de **1** dentro del círculo de 40; el de foco, de **3** por fuera,
  sobre una caja de 44.
- El día elegido invierte a `primary` / `on-primary`; el kit no dibuja el número del día
  en sus celdas (solo el texto de «Selected (Middle)», 16/24 400 tracking 0.5).

## 3. Diferencias encontradas

| Medida | Kit | Antes | Después |
|---|---|---|---|
| Tarjeta | 360 × 572 (aritmética real) | 360 × 568 | 360 × **572** ✓ |
| Radio / fondo | 28 / `surface-container-high` | idem | idem ✓ |
| Cabecera | 360 × 120 | 120 (por `min-block-size`, con 20 de aire muerto) | **120 exactos** ✓ |
| Etiqueta → fecha | **36** | **4** (+ 20 de aire al fondo) | **36** ✓ |
| Etiqueta | 14/20 500 `on-surface-variant` en caja de 16 | 12/16 500 idem | 12/16 (§6.2) |
| Fecha | 32/40 400 `on-surface` | idem | idem ✓ |
| Inicio del texto | 24 | 16 | 16 (§6.1) |
| Fila de mes | 360 × 56, 16 al inicio / 12 al fin | 56, 12/12 | **56, 16/12** ✓ |
| Orden de la fila | mes al inicio · prev+next al fin | prev · mes centrado · next | **mes · prev · next** ✓ |
| Flechas | 48 × 48 pegadas, 12 al fin | 48 × 48 separadas por 240, 12 al fin | **pegadas, 12 al fin** ✓ |
| Etiqueta del mes | 14/20 500 `on-surface-variant` | `primary`, centrada | **`on-surface-variant`, al inicio** ✓ |
| Altura del menú de mes | 40 | 20 (texto suelto) | **40** ✓ |
| Rejilla | 336 (48 + 6 × 48) | 328 (32 + 6 × 48 + 8) | **336** ✓ |
| Fila de letras | 48 | **32** | **48** ✓ |
| Letras | 16/24 400 `on-surface` | 14/20 500 `on-surface-variant` | **16/24 400 `on-surface`** ✓ |
| Día | 40 × 40, radio full, target 48 | idem | idem ✓ |
| Hoy | anillo 1 `primary` **dentro** del círculo | anillo 1 a **2 de separación** | **offset −1** ✓ |
| Día elegido | `primary` / `on-primary`, 40 | idem | idem ✓ |
| Días de otro mes | atenuados (no dibujado) | `on-surface-variant` | idem (decisión) |
| Pie | 360 × 60 (4 + 48 + 8) | **64** (8 + 48 + 8) | **60** ✓ |
| Text button | 40 visibles, radio 20, relleno 16, target 48 | **48 visibles, radio 24, relleno 12** | **40 / 20 / 16 / target 48** ✓ |
| Separación entre acciones | 8 | 8 | idem ✓ |
| Aire al fin del pie | 12 (más 16 hasta la etiqueta) | 16 | **12** ✓ |
| Deshabilitado | `on-surface` 38 % | `primary` 38 % | `on-surface` 38 % ✓ |
| Capas hover / pulsado | 8 % / 10 % | idem | idem ✓ |
| Elevación | ninguna | nivel 3 (modal) / anillo (docked) | idem (§6.3) |
| Botón «edit» en cabecera | 48 × 48 | no existe | no existe (§6.4) |
| Acción «Clear» en el pie | 66 × 48 al inicio | no existe | no existe (§6.5) |

## 4. Cambios

### `src/components/date-picker.css`

1. **Cabecera.** `--m3-date-picker-gap-header: 4px` → **`36px`** y el relleno inferior
   pasa de 24 a `calc(var(--space-3) - 1px)` = **11**: 16 + 16 + 36 + 40 + 11 + 1 (línea)
   = **120 exactos**, con la etiqueta a 16 arriba y la fecha de 68 a 108, las mismas
   coordenadas que el kit. El `min-block-size` se queda como suelo y deja de ser el que
   dicta la altura. El `11` lleva su comentario: el borde inferior de 1 px vive dentro de
   los 120 porque la cabecera es `border-box`.
2. **Fila de mes.** La retícula pasa a `minmax(0, 1fr) auto auto` con el periodo en la
   columna 1 y cada flecha en la 2 y la 3 (`:first-child` / `:last-child` del toolbar), y
   el relleno a **16 al inicio / 12 al fin**. El kit pone el mes en el borde de inicio y
   los dos icon buttons pegados al de fin; el `gap` de la retícula desaparece para que las
   dos flechas queden contiguas. **El orden del DOM no cambia** (anterior → periodo →
   siguiente): el tabulador entra por la flecha de la izquierda y sale por la de la
   derecha, igual que el orden visual, y ningún consumidor tiene que reordenar su marcado.
3. **Periodo.** `color: primary` → **`on-surface-variant`** (el `MenuButtonLabelColor` del
   kit), `text-align: center` → `start`, `min-block-size: 40` (el alto del menú de mes) y
   `display: flex` para centrar la línea sin `line-height` fija. Sigue siendo texto, no un
   botón: no pone el chevron ni promete un menú que el paquete no tiene.
4. **Rejilla.** La fila de letras pasa de 32 a **48** (`--m3-date-picker-target`), se quita
   el relleno inferior de 8 del calendario y el bloque crece a 336. Las letras pasan de
   `label-large` 14/20 500 `on-surface-variant` a **`body-large` 16/24 400 `on-surface`**,
   el cuerpo y el color de la cabecera de columna del kit.
5. **Hoy.** `outline-offset: 2px` → **`calc(-1 * var(--m3-date-picker-today-outline))`**:
   el anillo de 1 px queda dentro del círculo de 40, como el `stroke INSIDE` del kit. Con
   `0` se pintaría por fuera y el día mediría 42.
6. **Pie.** Relleno `8 / 16 / 8` → **`8 / 12 / 12`** = 60 con la caja de 40 (los 4 de
   arriba y los 4 de abajo que come el target de 48 quedan en el relleno, como en el kit).
7. **Acciones.** `--m3-date-picker-action-block: 40px` y `--m3-date-picker-action-radius:
   calc(block / 2)` = 20 nuevos; la caja pasa de 48 × 48 con radio 24 y 12 de relleno a
   **40 de alto, radio 20 y 16 de relleno** (`LeadingSpace 16` del kit), el target de 48
   se mueve a `::after` con `inset: -4px` en `@media (pointer: coarse)`, igual que
   `button.css` y `dialog.css`, y el deshabilitado pasa de `primary` 38 % a
   **`on-surface` 38 %**, el rol que usa el botón de texto del kit (capa al 0.38 sobre
   `on-surface`).
8. **La rejilla ya no se encoge.** `flex: 1 1 auto` → **`flex: 1 0 auto`**. En un modal al
   200 % de texto el flex encogía la rejilla por debajo de sus filas (284 para 384 de
   contenido) y la última semana se pintaba **100 px encima del pie**; ahora la tarjeta
   scrollea y las filas conservan su altura. El crecimiento también funciona al revés: si
   el consumidor da a la tarjeta más alto del natural, la rejilla se queda con el aire
   sobrante (medido: tarjeta de 700 → rejilla de 464). **Solo el modal scrollea**: el
   docked conserva `overflow: clip`, así que una altura fijada *menor* que 572 recorta el
   pie en vez de desplazarlo (§8, P3).
9. **320.** La consulta `< 400px` mantiene el 8 de relleno y da al toolbar **el mismo 8
   fijo** (`--m3-date-picker-padding-inline`, no `--space-2`, que es rem) para que la
   cabecera, el periodo y la rejilla compartan eje también con el texto al 200 %.
10. **Comentarios.** La cabecera del archivo publica la aritmética nueva (572 y el desfase
    del marco del kit) y cada bloque explica el número que ahora aplica. El bloque
    `forced-colors` no necesitó cambios: el anillo de hoy y el día elegido ya se
    resolvían con `Highlight`.

### `preview/date-picker.html`

- La prosa de la sección **Docked** dice la verdad nueva: hueco de 36 entre etiqueta y
  fecha, mes al inicio y flechas juntas al fin, fila de letras de 48, seis filas de 48,
  anillo de hoy pegado al círculo, pie de 60 con text buttons de 40 y total de 572.
- El pie de figura pasa de «360 × 6 filas · día 17 elegido · hoy día 1» a
  «360 × 572 · día 17 elegido · hoy con anillo» (el «hoy día 1» era falso: el behavior
  marca la fecha real, el 3 de diciembre).
- Sin cambios de marcado: el contrato sigue siendo el mismo y el behavior no lo lee de
  otra forma.

## 5. Verificación

```powershell
.\tools\ds-probe.ps1 -Page preview/date-picker.html -Repo design-system\.worktrees\overlays -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\date-picker-kit.js
.\tools\ds-probe.ps1 -Page preview/date-picker.html -Repo design-system\.worktrees\overlays -Width 320 -Height 800 -Mode json -Local
& "C:\Program Files\nodejs\node.exe" tools\css-audit.js (Resolve-Path design-system\.worktrees\overlays).Path
& "C:\Program Files\nodejs\node.exe" tools\motion-audit.js (Resolve-Path design-system\.worktrees\overlays).Path
```

- **Consola**: `[]` en 1280 × 900 y en 320 × 800.
- **Desborde**: `[0, 0]` en el documento a 1280 (`scrollWidth 1280`) y a 320
  (`scrollWidth 320`); las siete tarjetas del preview dan `[0, 0]` en su propio scroll.
- **css-audit**: 42 archivos, **595 definidas / 572 usadas, 0 problemas**. Las dos
  definidas nuevas (`--m3-date-picker-action-block` y `-action-radius`) quedan usadas.
- **motion-audit**: 37 archivos, **P1 0 · P2 6 · P3 4**, idéntico a la base;
  `date-picker.css` no aparece en ningún aviso.

### 1280 × 900

| Escenario | Caja | Cabecera | Fila de mes | Rejilla | Pie |
|---|---|---|---|---|---|
| Docked (diciembre) | 360 × 572 | 120, etiqueta a 16, fecha a 68, hueco 36 | 56; periodo 236 × 40 a 16; flechas 48 × 48 en 252 y 300 (0 entre ellas, 12 al fin) | 336; letras 328 × 48; 6 filas de 48 | 60; acciones 89,13 × 40 y 84,22 × 40, radio 20, 12 al fin |
| Tema claro | 360 × 572 | 120 | idem | idem | idem |
| RTL (`dir=rtl`, `lang=ar`) | 360 × 572 | 120 | periodo a la derecha; anterior a la derecha del siguiente; 12 al fin | 336; columnas invertidas (−48 de paso) | 60; `إلغاء` y `موافق`, 12 al fin |
| Seis filas (agosto) | 360 × 572 | 120 con «12 de agosto de 2026» | idem | 336 | 60 |
| Modal estático | 360 × 572 | 120 | idem | 336 | 60 |
| `.demo-phone` (tarjeta de 320 dentro de 1280) | 320 × 612 | 160 (la fecha envuelve) | 56 | 336 (círculos de 34,28 por la retícula fluida) | 60 |
| Modal real (`#dp-live`) | 360 × 572 | 120 | idem | 336 | 60 |

Medidas del día: caja **40 × 40**, radio full, paso de columna **48**, primer círculo a
**16** del borde, capa de estado de 40, `::after` a −4 (target 48), número 16/24 con
`line-height: 1` (16 px reales: el círculo lo fija el `aspect-ratio`). Hoy: `1px solid`
`primary` con `outline-offset: -1px`. Elegido: fondo `primary`, texto `on-primary`,
40 × 40. Fuera de mes: `on-surface-variant`. Deshabilitado (25 de diciembre en el modal
estático): `on-surface` al 38 % y `cursor: not-allowed`.

### 320 × 800

| Escenario | Caja | Cabecera | Rejilla | Pie |
|---|---|---|---|---|
| Docked | 294,41 × 612 | 160 (fecha en dos líneas) | 336; letras 278 × 48; círculos de 36,34 con paso 40,34 | 60; acciones 89,13 × 40 y 84,22 × 40 |
| Modal estático | 262,41 × 612 | 160 | 336 | 60 |
| Modal real | 262,41 × 612 | 160 | 336 | 60 |

Antes: 294,41 × 589 con cabecera de 141, rejilla de 328 y pie de 64. La tarjeta crece 23
porque la cabecera gana 32 de hueco (36 − 4), la rejilla 8 (fila de letras +16, relleno
inferior −8) y el pie baja 4. A 320 nada desborda y las dos acciones siguen cabiendo en
una fila (89,13 + 8 + 84,22 = 181,35 en 270,41).

### 5.4 Comportamiento y accesibilidad (sin tocar el behavior)

Medido sobre el modal real (`#dp-live`) con `date-picker-a11y.js`:

- **Apertura**: el disparador abre la capa; el foco entra en el **día elegido** (17/12/2026,
  `aria-label` «jueves, 17 de diciembre de 2026») dentro del `role="dialog"` con
  `aria-modal="true"` y `aria-labelledby` resuelto («Fecha de la cita»).
- **Rejilla**: `role="grid"` con **7 `columnheader`**, **42 `gridcell`**, un solo
  `aria-selected="true"` y un solo `aria-current="date"` (el día de hoy) en todo el
  componente, y **un solo** día con `tabindex="0"` (roving).
- **Teclado**: `→` 17 → 18, `↓` 18 → 25, `Inicio` → 21 (lunes de la semana), `Fin` → 27
  (domingo), `Av Pág` → 27/01/2027 y `Re Pág` de vuelta; `Enter` selecciona, actualiza
  `aria-selected`, el `headline` («27 de diciembre de 2026») y el tabbable.
- **Target de 48**: a **3 px** por fuera del círculo de 40 el `elementFromPoint` sigue
  devolviendo el mismo día por los cuatro lados; el `::after` no participa del layout.
- **Esc**: cierra la capa y devuelve el foco al disparador (`focusOnTrigger: true`).
- **Foco visible**: `outline` de 3 px en `primary` con 2 de separación sobre el círculo,
  el mismo anillo que el `Focus indicator` de 44 × 44 del kit (que usa `secondary`; el
  paquete mantiene `primary`, el color del anillo global de `base.css`, §6.6).
- **Colores forzados**: tarjeta con borde `1px CanvasText` sobre `Canvas` y sin sombra;
  cabecera `Canvas` con línea `CanvasText`; letras, números y acciones `CanvasText`; hoy
  `Highlight`; elegido `Highlight`/`HighlightText` con `forced-color-adjust: none`; fuera
  de mes al 0.65; capas de estado `display: none`.
- **Texto al 200 %** (raíz a 32 px, ventana de 360): sin desborde horizontal
  (`docOverflow [0, …]`), la fecha y las letras envuelven, y el modal **scrollea** su
  tarjeta en vez de pintar la última semana sobre el pie (antes se solapaba 100 px: §4.8).

### Contraste (roles medidos, no tokens)

| Elemento | Oscuro | Claro |
|---|---|---|
| Fecha de la cabecera (`on-surface`) | 13,07:1 | 10,40:1 |
| Etiqueta (`on-surface-variant`) | 7,14:1 | 5,24:1 |
| Periodo (`on-surface-variant`) | 7,14:1 | 5,24:1 |
| Letras de los días (`on-surface`) | 13,07:1 | 10,40:1 |
| Número del día (`on-surface`) | 13,07:1 | 10,40:1 |
| Día de otro mes (`on-surface-variant`) | 7,14:1 | 5,24:1 |
| Hoy (`primary`) | 11,06:1 | 5,23:1 |
| Acción (`primary`) | 11,06:1 | 5,23:1 |
| Elegido (`on-primary` sobre `primary`) | 6,10:1 | 6,09:1 |
| Deshabilitado (`on-surface` 38 %) | ≈3,08:1 | ≈2,06:1 |

El periodo baja de 11,06 a 7,14 en oscuro y de 5,23 a 5,24 en claro al dejar `primary`
por `on-surface-variant`: sigue por encima de 4,5 y deja de leerse como un enlace. Las
letras suben a 13,07 / 10,40 al pasar a `on-surface`. El deshabilitado queda exento de
1.4.3 por ser un componente inactivo, igual que en Dialog.

## 6. Desviaciones y descartes

1. **Inicio del texto a 16, no a 24.** El kit alinea la cabecera y el menú de mes a 24
   porque rotula con la forma corta («Mon, Aug 17»). Aquí la fecha se escribe con la forma
   larga española («17 de diciembre de 2026»), que a 32 px necesita **328** de ancho: con
   24 se parte en dos líneas y la tarjeta crece 41 por encima de los 120 publicados. Se
   conserva el 16 del paquete, que además es el eje del primer círculo de la rejilla.
2. **Etiqueta en `label-medium` 12/16.** El texto del kit es `label-large` 14/20, pero su
   caja mide **16**: el kit dibuja 120 porque recorta 4 px de interlínea. Con 14/20 la
   aritmética honesta da 124. Se mantiene 12/16, que es lo que M3 publica para la
   supporting text del date picker y lo que cierra los 120 al píxel.
3. **Elevación.** El kit no declara `effects`: dibuja la tarjeta suelta. Se conserva el
   nivel 3 en el modal (M3 y Compose lo asignan a la superficie modal) y el anillo interior
   de 1 px en el docked, que es la seña de límite del paquete cuando no hay scrim.
4. **Sin botón «edit» en la cabecera.** El kit lleva un icon button de 48 (icono `edit`)
   para cambiar al modo de entrada de texto. El paquete no tiene modo de entrada ni
   `Input date picker` (§6.9), así que un botón así sería decorativo.
5. **Sin acción «Clear».** El pie del kit abre con un text button de 66 × 48 (`Show clear
   button` = `true`). El contrato del paquete es Cancelar + Aceptar; añadir «Limpiar»
   exige decidir qué hace con la fecha confirmada y tocar el behavior. Se deja fuera y se
   anota.
6. **Anillo de foco en `primary`.** El `Focus indicator` del kit es de 3 px en
   `secondary`; el paquete usa el anillo global de `base.css` (3 px `primary`, offset 2),
   que es lo que ya hacían Button, Icon button y Dialog. La geometría (44 de caja, 3 px,
   2 de separación) coincide.
7. **Hoy + elegido.** Al pegar el anillo al círculo, un día que sea hoy **y** esté elegido
   lo pierde (el anillo es del mismo color que el relleno). Es lo que hacen el kit —que no
   modela la combinación— y Compose, que solo dibuja el borde de hoy cuando el día no está
   seleccionado. El `aria-current="date"` se mantiene, así que la información sigue
   disponible para tecnología de asistencia.
8. **Letras de los días: abreviatura, no inicial.** El kit rotula con una letra
   («S M T W T F S») porque su calendario está en inglés. El behavior genera la forma
   corta del locale (`Intl` con `weekday: "short"`), que en español da «lun mar mié…»; se
   adopta el cuerpo, el peso y el color del kit pero se conserva la abreviatura, que en
   español distingue «mar» de «mié» y no obliga a tocar el módulo. El nombre largo sigue en
   `title` y `aria-label`.
9. **Sin variantes de entrada, año y pantalla completa.** El paquete dibuja el calendario
   de día y su modal; `Input date picker` (328 × 278 con campo), `Type=Year` (rejilla de
   años) y `Type=Full-screen (range)` quedan fuera del contrato. El «rango» tampoco existe:
   el kit lo marca con `secondary-container` en las celdas `Selected (Middle)`.
10. **El docked no es el popover del kit.** El kit dibuja el docked como un popover de
    360 × 460, **radio 16**, sin cabecera y con dos menús (mes y año) que abren listas. El
    paquete usa la misma tarjeta del modal sin scrim (radio 28, con cabecera), que es la
    guía de M3 que documentaba el componente. Cambiarlo es otro componente, no un ajuste.
11. **«Aceptar» en peso 700.** El kit usa 500 en Cancelar y en OK. El paquete marca la
    acción de avance con el peso enfatizado expresivo (el mismo recurso que Button y
    Dialog) porque, sin contenedor distinto, el orden solo no la distingue en una lectura
    rápida. Se documenta como decisión propia.
12. **`text-wrap`, `unicode-bidi` y las animaciones de mes y de día** siguen siendo
    decisiones del paquete; el kit no las expresa y no se retiran.

## 7. Cierre

Cambios en `src/components/date-picker.css` (+136/−51 con el preview, más +6/−1 del
ajuste del eje que cierra el §8) y `preview/date-picker.html`. Sin cambios de behavior, sin
tokens globales, sin tocar otros componentes. Los commits son
`feat(date-picker): paridad con el Material 3 Design Kit` y, tras la re-verificación
adversaria, `fix(date-picker): mantiene el eje del toolbar con el texto al 200 %`.

## 8. Re-verificación adversaria

Segunda pasada, mismo espejo y medidas nuevas: `date-picker-adv.js` (cuatro bloques,
solape, eje, anillos contra el recorte, ajuste del pie), `date-picker-states.js` (puntero
grueso real y árbol de accesibilidad), `date-picker-today-selected.js`,
`date-picker-flex200.js`, `date-picker-height.js` y `date-picker-coarse.js`, además de los
probes del §5. **Un defecto corregido** (P2) y tres observaciones que se dejan como están.

### 8.1 La aritmética, contra el espejo y contra el navegador

El marco `Type=Day` (`51954:18137`) mide 524 porque su `Local Calendar grid`
(`51954:18148`) declara **288** con siete filas de 48 dentro: `Week 6` (`51954:18204`)
empieza en **y = 1001** y `Local Actions` (`51954:18212`) también, así que el kit pinta la
sexta semana (1001–1049) **debajo** del pie (1001–1061). La suma honesta es la que sigue el
paquete: **120 + 56 + 336 + 60 = 572**, y es lo que mide el navegador en las seis tarjetas
del preview: cabecera **120**, fila de mes **56**, rejilla **336** (fila de letras 48 +
seis de 48) y pie **60**, con `lastRowToFooter = 0` y `internalOverflow = [0, 0]` en cada
una. Las seis semanas caben.

### 8.2 El `flex: 1 0 auto` a 200 % (360 y 320)

| Escenario | Tarjeta | Bloques | Última fila → pie | Scroll |
|---|---|---|---|---|
| modal real, 360, raíz 32 | 328 × 768 | 364 + 80 + 384 + 140 | 0 | 200 px |
| modal real, 320, raíz 32 | 288 × 768 | 364 + 80 + 432 + 140 | 0 | 248 px |
| docked, 360, raíz 32 | 312 × 1016 | 364 + 80 + 432 + 140 | 0 | — |

Contraprueba del valor anterior en la misma ventana (360, raíz 32, modal real): con
`flex: 1 1 auto` la rejilla caía a **184** para 384 de contenido y la fila 6 acababa
**200 px dentro del pie**; con `1 0 auto` mide 384, el pie empieza justo donde termina la
fila y la tarjeta scrollea esos 200. Las filas conservan sus 48 en ambos casos, así que el
defecto era de encogimiento, no de contenido. El pie envuelve a dos filas (140) y el anillo
de foco de 5 px (3 + 2) sigue dentro del recorte.

### 8.3 Fila de mes, sin tocar el DOM

- DOM intacto (prev → periodo → next). Tabulación medida dentro del modal real:
  `Mes anterior` (x 712) → `Mes siguiente` (x 760) → día 17 → Cancelar → Aceptar. De
  izquierda a derecha, como el orden visual.
- Árbol de accesibilidad: la rejilla es `grid` con nombre **«diciembre de 2026»** (sale del
  `aria-labelledby` al periodo); los dos `nav` son `button` con nombre «Mes anterior» y
  «Mes siguiente». El periodo se anuncia en su sitio, entre las dos flechas, y sigue siendo
  `aria-live` (`paragraph`, `live: polite`).
- RTL: `prev` a la derecha de `next` (x 874 / 826) y el nombre de la rejilla es
  «ديسمبر 2026»; el tabulador entra por el borde de inicio.

### 8.4 Rejilla, hoy y hoy + elegido

- Paso de columna 48, círculo 40, fila de letras 48 con `body-large` 16/24/400
  `on-surface`; hoy con `outline 1px solid primary` y `offset −1`.
- **Hoy + elegido, medido** (no solo razonado): se selecciona el 3/12/2026 en el modal real
  → la celda acumula `--today --selected`, conserva `aria-selected="true"` **y**
  `aria-current="date"` (uno de cada en toda la tarjeta), círculo 39,98 con fondo `primary`,
  texto `on-primary`, y `outline 1px primary` con offset −1 sobre el mismo `primary`: el
  anillo desaparece y la información sigue en el DOM. La cabecera pasa a «3 de diciembre de
  2026» y el roving queda en esa celda.

### 8.5 Pie

- 60 (8/12/12) con cajas visibles de 40, radio 20 y relleno 16 a 100 %; a 320 × 200 %
  envuelve a dos filas (140) sin desbordar la tarjeta ni recortar el anillo.
- Target: con `Emulation.setTouchEmulationEnabled` (el `pointer: coarse` de verdad, no una
  media emulada) `elementFromPoint` a 3 px por fuera de la caja devuelve la acción por los
  cuatro lados en Cancelar y en Aceptar. En puntero fino no hay `::after`, igual que
  `button.css` y `dialog.css`.
- Los anillos del día en la primera y la última columna caen dentro de la tarjeta en las
  seis variantes y en los cuatro escenarios.

### 8.6 Accesibilidad

`date-picker-a11y.js` sobre `#dp-live`, idéntico antes y después del ajuste: `role="grid"`
con **7** columnheaders, **42** gridcells, **1** `aria-selected`, **1** `aria-current`, **1**
tabbable; foco inicial en el 17/12; `→` 18, `↓` 25, `Inicio` 21, `Fin` 27, `Av Pág`
27/01/2027, `Re Pág` de vuelta, `Enter` selecciona y actualiza cabecera y roving; target 48
a ±3 por los cuatro lados; `Esc` cierra y devuelve el foco al disparador. Colores forzados
con `adv-run --media forced-colors=active`: borde `1px CanvasText` sobre `Canvas`, sin
sombra, hoy y elegido en `Highlight`, capas de estado en `display: none`.

### 8.7 Regresión

- `preview/dialog.html` a 320 × 800: `scrollWidth 320`, sin desborde.
- `preview.html` a 320 sí desborda (504), pero es su andamiaje (`header`, `h1` y `section`
  de 504), no el date picker: ninguna regla del commit sale de `.m3-date-picker*` y el
  css-audit no encuentra selectores compartidos entre archivos. El commit no toca
  `preview.html` ni `index.css`.
- css-audit: 42 archivos, 595 definidas / 572 usadas, PROBLEMAS 0, con los mismos dos
  tokens ajenos de siempre (`--m3-slider-value`, `--m3-time-picker-angle`). motion-audit:
  37 archivos, P1 0 · P2 6 · P3 4, sin una línea de `date-picker.css`.
- `preview/date-picker.html` a 320 y a 1280: `[0, 0]` en el documento y en cada tarjeta.

### 8.8 Defecto corregido — P2

**El eje del toolbar se rompía con el texto al 200 % por debajo de 400 px.** La consulta
`<400px` daba al toolbar `padding-inline: var(--space-2)`, un token **en rem**: a 100 % son
8 y coincide con el 8 fijo de cabecera y rejilla, pero con la raíz a 32 px son **16**.
Medido a 360 × 200 %: cabecera 8, rejilla 8, periodo **16** — el mes arrancaba 8 px a la
derecha del eje que el §4.9 decía compartir. Ahora el toolbar toma
`--m3-date-picker-padding-inline`, que es 8 fijo a cualquier tamaño de texto (a 100 % el
valor no cambia: 8/8 en las seis tarjetas a 320, 16/16 a 1280). Criterio: los ejes que
dependen de la retícula van en px; solo el aire decorativo (`--space-*`) escala con el
texto. Commit `fix(date-picker): mantiene el eje del toolbar con el texto al 200 %`.

### 8.9 Observaciones que se dejan como están

- **P3 — docked con altura fijada menor que 572.** `flex: 1 0 auto` + `overflow: clip`
  dejan el pie fuera de la tarjeta (medido con `block-size: 400px`: el pie acaba en 1327 y
  la tarjeta en 1215). Antes el flex encogía la rejilla y el pie quedaba dentro, pero con
  las filas solapadas; es la misma disyuntiva que el kit resuelve recortando su sexta
  semana (`clipsContent: true`). El contrato no publica altura fija para el docked y el
  modal —el caso que sí la tiene— ya scrollea. Queda escrito en el §4.8.
- **P3 — los targets de 48 de los días se solapan 4 px entre columnas a ≤320.** Con
  `column-gap: 4` e `inset: -4`, el hueco entre dos círculos pertenece al día siguiente. El
  `::after` no cambió en este commit y el target resultante (44,3) sigue por encima de los
  24 px de la WCAG 2.5.8.
- **P3 — la retícula responde al viewport, no al contenedor.** Un docked de 320 dentro de
  una ventana de 1280 no entra en la consulta `<400px` y dibuja círculos de 34,28 con 8 de
  hueco; a 320 de ventana son 36,34 con 4 (tabla del §5). Es anterior al commit y
  arreglarlo pide una container query, no un ajuste de valores.
- **Corregido en este informe:** la tabla de contraste del §5 atribuía al «número del día»
  el 7,14 / 5,24, que es el valor del día de otro mes (el probe muestrea el primer
  `.m3-date-picker__day`, que es el 30 de noviembre). Un día del mes va en `on-surface`:
  **13,07 / 10,40**.
