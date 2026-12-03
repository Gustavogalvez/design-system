# Time picker — paridad con el Material 3 Design Kit

**Veredicto: paridad alta.** El paquete acertaba en la anatomía —tarjeta 328, radio
28, `surface-container-high`, selector de 96 × 80 por campo, periodo de 52, esfera de
256 con handles de 48 y manecilla de 2— pero se desviaba en **ocho medidas** y en el
ritmo vertical del bloque: los huecos eran de 16 en vez de 20 (y de 36 entre el
selector y la esfera), el separador medía 8 en vez de 24, el periodo crecía a 98 para
meter dos targets de 48, los números de la esfera quedaban a radio 96 en vez de 102,
el campo de la entrada usaba display-medium (45/52) en vez de display-large (57/64),
el pie medía 48 en vez de 68, sus text buttons eran de 48 visibles con radio 24 y
relleno 12, y el borde del docked pagaba 2 px de caja. Con los ajustes, las dos
tarjetas caen en la aritmética del kit: **328 × 520** la del dial y **328 × 243** la
de la entrada de texto, con cada bloque en su coordenada.

No se tocó ningún behavior: `src/behaviors/time-picker.js` sigue resolviendo la
selección de la esfera, el salto de hora a minuto, la conmutación de vista, la
validación de los campos, el roving tabindex y el evento `time-picker:change`. Las
clases públicas (`m3-time-picker`, `--docked`, `__header`, `__label`, `__view`,
`__selector`, `__time`, `__separator`, `__period`, `__period-button`, `__dial`,
`__track`, `__center`, `__ticks`, `__tick`, `__number`, `__input-group`, `__input`,
`__input-label`, `__actions`, `__actions-group`, `__icon-button`, `__action` y la
capa modal) se mantienen. Los tokens `--m3-time-picker-*` anteriores siguen
existiendo salvo `--m3-time-picker-padding`, que se parte en
`--m3-time-picker-padding-inline` / `-padding-block`; se añaden
`--m3-time-picker-gap-dial`, `-actions-padding-bottom`, `-action-inset`,
`-period-bleed`, `-field-gap`, `-action-block` y `-action-radius`. El marcado no
cambia.

Fecha: 2026-12-03 · Rama `parity/overlays` · Base `7d2fee2`, árbol limpio.
Fuente: espejo `figma/material3` — página **Date & time pickers** (`55141:14175`),
`COMPONENT_SET` **Dial picker** (`52949:27916`, 4 variantes), **Keyboard picker**
(`52949:28053`, 2), y los bloques `.Building Blocks/Input` (`52949:28114`),
`Direct Input (keyboard) input` (`52949:28121`), `Period Selector` (`52949:28132`),
`Hour` (`52949:28086`) y `Clock face - 12 hour` (`54504:33970`). Consultas con
`figma-local.mjs` (`tree`, `node`, `var`) y volcado directo de `nodes.db` leyendo
`absoluteBoundingBox`, `layoutMode`, `itemSpacing`, `padding*`, `cornerRadius`,
`strokeWeight`/`strokeAlign`, `fills`, `boundVariables`, `effects` y los estilos de
texto. Medición: `tools/ds-probe.ps1` (Chrome local, `deviceScaleFactor 1`,
`document.fonts.ready`) con el probe `time-picker-kit.js`, y `tools/adv-run.js`
(`--root-font 32`, `--media forced-colors=active`, `--force` para el anillo de foco)
más `tools/keys-adv.js` para el teclado real. Los probes viven en
`C:\...\Proyecto predeterminado\tools`, fuera del repositorio, así que no entran en
el commit.

## 1. Matriz del kit

| Elemento | Nodo | Tamaño | Notas |
|---|---|---|---|
| `Dial picker` | `52949:27916` | 960 × 1119 | Set con **4 variantes**: `Format` 12/24 h × `Orientation` vertical/horizontal |
| `12 h · Vertical` | `52949:27917` | 328 × 520 | Radio 28, `surface-container-high`, `effects: []` (sin sombra) |
| `12 h · Horizontal` | `52949:27985` | 572 × 384 | Selector 216 × 256 a la izquierda; esfera 256 a la derecha; periodo horizontal 216 × 38 |
| `24 h · Vertical` | `52949:27946` | 328 × 520 | Selector 256 × 80 (116 + 24 + 116), sin periodo |
| `24 h · Horizontal` | `52949:28014` | 572 × 384 | Igual que 12 h horizontal sin periodo |
| `Keyboard picker` | `52949:28053` | 368 × 846 | **2 variantes**: 328 × 243 (12 h) y 264 × 243 (24 h) |
| `Header` | `52949:27918` | 328 × 40 | Relleno 24/24/0, `itemSpacing 10`; etiqueta 66 × 16 |
| `Title` | `52949:27919` | 66 × 16 | Roboto 12/16 500, tracking 0.5, `on-surface-variant` |
| `Input Selection` (dial) | `52949:27920` | 328 × 372 | Relleno inline 24, `itemSpacing 36`, centrado |
| `Input` (dial) | `52949:27921` | 280 × 80 | `itemSpacing 12`; caja de campos 216 × 80 sin huecos + periodo 52 × 80 |
| `Hour/Minute Input` | `52949:28115`/`28118` | 96 × 80 | Radio 8; el elegido `primary-container`, el otro `surface-container-highest` |
| `Separator` | `52949:27924` | 24 × 80 | Texto ":" 57/64, `on-surface` |
| `Period Selector` | `52949:28133` | 52 × 80 | Radio 8, contorno 1 dentro; dos mitades de 52 × 40 |
| `AM` / `PM` | `52949:28136`/`28139` | 52 × 40 | 16/24 500; elegido `tertiary-container` / `on-tertiary-container`; divisor 1 abajo |
| `Clock face - 12 hour` | `54504:33970` | 256 × 256 | Radio full, `surface-container-highest` |
| `Hour` (handle) | `52949:28087`…`28109` | 48 × 48 | 6 variantes de estado; centro a **102** del centro de la esfera (inset 2) |
| Texto de la esfera | `52949:28099` | 19 × 24 | Roboto 16/24 400, tracking 0.5; elegido `#FFFFFF` |
| `Center Ellipse` | `54504:33919` | 8 × 8 | `primary` |
| `hour-line` | `52949:28096` | 2 × 102 | `primary`, del centro al handle elegido |
| `Actions` | `52949:27941` | 328 × 68 | Relleno 12/20/24 (izq/abajo/der), `SPACE_BETWEEN` |
| `Icon button` | `52949:27942` | 48 × 48 | Contenido 40 (capa de estado), icono 24, `on-surface-variant` |
| `Cancel` / `OK` | `52949:27943` (bloque) | 76 × 48 / 51 × 48 | Contenido visible 40, radio 20, relleno 16, 14/20 500 `primary`, gap 8 |
| `Input Selection` (teclado) | `52949:28057` | 328 × 95 | Campos 96 × 72 + etiqueta 16, hueco 7; ":" 24 × 72 |
| `Period` (teclado) | `52949:28063` | 52 × 72 | Dos mitades de 52 × 36 |

### Colores resueltos contra las variables

| Uso | Variable | Claro | Rol |
|---|---|---|---|
| Fondo de la tarjeta | `54778:454` | `#ECE6F0` | `surface-container-high` |
| Esfera y campos | `54778:455` | `#E6E0E9` | `surface-container-highest` |
| Etiqueta, rótulo de campo | `54778:429` | `#49454F` | `on-surface-variant` |
| Hora, número no elegido | `54778:427` | `#1D1B20` | `on-surface` |
| Handle y manecilla | `54778:407` | `#6750A4` | `primary` |
| Texto del handle | `54778:409` | `#FFFFFF` | `on-primary` |
| Campo elegido | `54778:411` | `#EADDFF` / `#4F378A` | `primary-container` / `on-primary-container` |
| Periodo elegido | — | `#FFD8E4` / `#633B48` | `tertiary-container` / `on-tertiary-container` |
| Contorno del periodo | `54778:430` | `#79747E` | `outline` |
| Acciones | `54778:407` | `#6750A4` | `primary` |

### Elevación

La variante vertical declara `effects: []`: el kit la dibuja sin sombra y sin borde.
El paquete conserva el **nivel 3** en la tarjeta flotante (la que vive en el
`<dialog>`) y aplana el docked con un anillo interior de 1 px (§6.2).

## 2. Anatomía del kit, en dp

```
   0
  24  relleno superior
  16  Select time (12/16 500 on-surface-variant)
  20  hueco (itemSpacing de la tarjeta)
  80  selector: 96 hora · 24 ":" · 96 minuto · 12 · 52 periodo
  36  hueco (itemSpacing del cuerpo)
 256  esfera (handles de 48 a radio 102; centro 8; manecilla 2)
  20  hueco
  68  acciones: 48 de target (40 visibles) + 20 de relleno inferior
 520  → tarjeta del dial
```

```
   0
  24  relleno superior
  16  Enter time
  20
  95  95 = 72 de campo + 7 + 16 de etiqueta; ":" 24 × 72; periodo 52 × 72
  20
  68
 243  → tarjeta de la entrada de texto
```

- El texto de la hora arranca a 24 del borde (el `Header` es full-bleed con relleno
  propio); en las acciones el icon button arranca a **12** y su capa visible a 16.
- La caja de campos mide **216** sin huecos: los 24 del ":" son el único aire entre
  las dos horas. El periodo entra 12 después.
- Las dos mitades del periodo suman los 80 del contenedor; el contorno de 1 px es un
  trazo interior y no engorda la caja.
- El handle elegido es un disco de 48 `primary`; el no elegido no dibuja fondo.

## 3. Diferencias encontradas

| Medida | Kit | Antes | Después |
|---|---|---|---|
| Tarjeta dial | 328 × 520 | 326 × 516 (borde de 2 px) | **328 × 520** ✓ |
| Tarjeta entrada | 328 × 243 | 326 × 244 | **328 × 243** ✓ |
| Relleno | 24 arriba/lados · 20 abajo | 24 en los cuatro lados | **24 / 0 + 20 en acciones** ✓ |
| Ritmo vertical | 20 · 36 (selector→esfera) | 16 · 16 | **20 · 36** ✓ |
| Selector | 280 × 80 | 276 × 98 | **280 × 80** ✓ |
| Separador | 24 | 8 | **24** ✓ |
| Separador (entrada) | 24 × 72 | 24 × 80 (el mínimo de la esfera ganaba al 72) | **24 × 72** ✓ |
| Huecos del selector | 0 dentro de la caja; 12 al periodo | 8 entre todo | **0 + 12** ✓ |
| Periodo (dial) | 52 × 80 (2 × 40) | 52 × 98 (2 × 48) | **52 × 80** ✓ |
| Periodo (entrada) | 52 × 72 (2 × 36) | 52 × 98 | **52 × 72** ✓ |
| Texto del periodo | 16/24 500 | 14/20 500 | **16/24 500** ✓ |
| Target del periodo | 40 (mitad del kit) | 48 dentro del grupo | **48 hacia fuera** (40 visibles) ✓ |
| Esfera | 256 · handle a 102 (inset 2) | 256 · handle a 96 (inset 8) | **102 / 2** ✓ |
| Anillo de foco de los números | — | se recortaba con el handle a 2 | **`overflow-clip-margin: 5px`** ✓ |
| Campo de texto | 96 × 72 · 57/64 · hueco 7 | 96 × 72 · 45/52 · hueco 8 | **57/64 · 7** ✓ |
| Acciones | 328 × 68 (12/20/24) | 276 × 48 (24/24) | **292 × 68 (12/20/24)** ✓ |
| Text buttons | 40 visibles, radio 20, relleno 16, target 48 | 48 visibles, radio 24, relleno 12 | **40 / 20 / 16 / 48** ✓ |
| Icon button | 48 con capa de 40 | idem | idem ✓ |
| Deshabilitado de acción | `on-surface` 38 % | `primary` 38 % | **`on-surface` 38 %** ✓ |
| Borde del docked | ninguno | 1 px (2 px de caja) | **anillo interior** ✓ |
| Elevación | ninguna | nivel 3 por defecto / docked plano | idem (§6.1) |
| 320: tarjeta | — | 254 × 464 | **252 × 476** |
| 320: campos de hora | — | 68 × 80 | **66 × 80** |
| 320: handle | — | 41,25 a radio 81,38 | **41,25 a radio 87,38** |
| 320: periodo | — | 98 | **80** |
| 24 h y horizontal | 2 + 2 variantes | no existen | no existen (§6.5) |

## 4. Cambios

### `src/components/time-picker.css`

1. **Ritmo vertical.** `--m3-time-picker-gap: 16` → **20** (`itemSpacing` de la
   tarjeta) y un `--m3-time-picker-gap-dial: 36` nuevo para la vista
   (`itemSpacing` del cuerpo). El relleno se parte en
   `--m3-time-picker-padding-inline` (24) y `-padding-block` (24) y el contenedor
   suelta el relleno inferior: los 20 del pie los pone la fila de acciones. Así
   24 + 16 + 20 + 80 + 36 + 256 + 20 + 68 = **520** y la entrada 24 + 16 + 20 + 95 +
   20 + 68 = **243**.
2. **Selector de 280.** Separador de 8 → **24**; `gap` del selector a **0** y margen
   de inicio de 12 en el periodo. La caja hora·":"·minuto mide 96 + 24 + 96 = 216 y
   con el periodo y su margen suma los 280 del kit. El mismo selector sirve a la
   vista de texto.
3. **Periodo del kit.** `--m3-time-picker-period-height: 96` → **80** (y 72 en la
   vista de texto con una sobreescritura en `.__view--input .__period`), con dos
   mitades de 40/36. El contorno de 1 px pasa de `border` a un `::after` con
   `border` y `pointer-events: none`: es el trazo interior del kit y ya no suma
   2 px (antes el grupo medía 82/98 y las mitades bajaban a 39/47). El target de 48
   se recupera con un `::after` en cada botón que crece **hacia fuera** del grupo
   (8 abajo/arriba en el dial, 12 en la entrada): las dos mitades son de 40/36, el
   aire sobrante del bloque es de 20/36 y no se pisa ningún otro control. El texto
   pasa de label-large a **title-medium** (16/24 500).
4. **Esfera.** `--m3-time-picker-dial-inset: 8` → **2**: el centro del handle cae a
   **102** del centro de la esfera (medido en el kit: 12 a `y = 2` con caja de 48).
   La manecilla, que usa el mismo radio, queda a la altura del handle. Como el
   anillo de foco (3 px, offset 2) sobresale 3 px del círculo, el `overflow: clip`
   gana `overflow-clip-margin: 5px`: sigue recortando las esquinas de los
   contenedores girados (no hay scroll) y deja ver el anillo entero (verificado con
   `--force` y captura, §5).
5. **Docked sin pagar caja.** `border: 1px` → `box-shadow: inset 0 0 0 1px`: el
   contorno sigue separando la superficie sobre el fondo, pero la tarjeta mide 328
   y no 326. En colores forzados el contorno pasa a `outline` con offset −1 por la
   misma razón.
6. **Entrada de texto.** Los campos pasan de display-medium (45/52) a
   **display-large (57/64)**, como el `TimeField` del kit; el hueco campo→etiqueta
   baja de 8 a **7** para que el bloque mida 95. El ancho del campo es
   `max(96px, 1.3em)`: a tamaño normal son los 96 del kit y a 200 % de texto crece
   con los dígitos en vez de recortarlos (§5). El separador de esta vista se ata al
   campo: el `min-block-size` de 80 de la esfera ganaba al `block-size` de 72 y la
   caja medía 24 × 80, con los dos puntos 4 px por debajo del kit; se iguala al
   campo y vuelve a los **24 × 72**.
7. **Acciones.** La fila mide **68** (48 + 20 de relleno inferior), arranca a 12 del
   borde con `margin-inline-start: calc(12px − relleno-inline)` y deja las acciones
   a 24 del fin. Los text buttons pasan a **40 visibles, radio 20 y relleno 16**
   (`--m3-time-picker-action-block` / `-action-radius`), con el target de 48 en un
   `::after` de `inset: -4px` que no participa del layout; el gap de 8 entre
   acciones no se toca. El deshabilitado pasa de `primary` 38 % a **`on-surface`
   38 %**, el rol del text button del kit (mismo criterio que `date-picker.css`).
8. **320.** Relleno 16, campos de **66** (66 + 24 + 66 + 12 + 52 = 220, que es el
   contenido que deja la página) y la hora y los campos a display-medium. La esfera
   se queda en los 220 disponibles y los números a 41,25; con 48 se solaparían
   (§6.4).
9. **Colores forzados.** La tarjeta usa `outline` interior en vez de `border`
   (sigue midiendo 328 × 520); el seleccionado de hora, número y periodo lleva
   `forced-color-adjust: none` para conservar `Highlight`/`HighlightText` —sin él
   el modo volvía a forzar ambos roles a Canvas/CanvasText y el relleno y el texto
   se aplanaban al mismo color—; el periodo declara el color de su contorno.
10. **Comentarios.** La cabecera del archivo publica la aritmética nueva (520/243 y
    el desfase del marco del kit) y cada bloque explica el número que aplica.

### `preview/time-picker.html`

- La sección **Acoplado · esfera** añade la ficha de medidas (328 × 520, 24/20, 36
  hasta la esfera, esfera 256 con números a 48 y radio 102).
- La sección **Acoplado · entrada** añade la suya (328 × 243, campo 96 × 72 en
  display-large, etiqueta a 7, periodo 52 × 72, pie 68) y aclara que el nombre
  accesible del campo está en su `<label>` y que las flechas del teclado suben y
  bajan el valor.
- La nota de **320** dice la verdad nueva (66 de campo, esfera 220, números a 41,25)
  y la de **200 %** explica el crecimiento de la tarjeta en vez del máximo fijo.
- La **demo de 320** (marco de 320 dentro de la página) recibe los mismos tokens de
  la consulta `< 400px` y el display-medium: la consulta mira el viewport, así que a
  1280 el marco enseñaba la tarjeta de escritorio. Ahora la demo enseña la variante
  estrecha (286 × 510 con esfera de 254) y la prosa distingue la ventana de 320.
- Sin cambios de marcado: el contrato sigue siendo el mismo y el behavior no lo lee
  de otra forma.

## 5. Verificación

```powershell
.\tools\ds-probe.ps1 -Page preview/time-picker.html -Repo design-system\.worktrees\overlays -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\time-picker-kit.js
.\tools\ds-probe.ps1 -Page preview/time-picker.html -Repo design-system\.worktrees\overlays -Width 320 -Height 800 -Mode json -Local
& "C:\Program Files\nodejs\node.exe" tools\css-audit.js (Resolve-Path design-system\.worktrees\overlays).Path
& "C:\Program Files\nodejs\node.exe" tools\motion-audit.js (Resolve-Path design-system\.worktrees\overlays).Path
```

- **Consola**: `[]` en 1280 × 900 y en 320 × 800; también con la raíz a 32 px y con
  `forced-colors`.
- **Desborde**: documento `[0, …]` a 1280 y a 320 (0 px de diferencia entre
  `scrollWidth` y `clientWidth`). Ninguna tarjeta desborda su contenedor a 320 con
  el texto al 100 %.
- **css-audit**: 42 archivos, **603 definidas / 580 usadas, 0 problemas**. Las
  cuatro definidas nuevas quedan usadas.
- **motion-audit**: 37 archivos, **P1 0 · P2 6 · P3 4**, idéntico a la base;
  `time-picker.css` no aparece en ningún aviso.

### 1280 × 900

| Escenario | Tarjeta | Cabecera | Selector | Esfera | Acciones |
|---|---|---|---|---|---|
| Dial (`#tp1`) | 328 × 520 | 40; etiqueta a 24; hueco 20 | 280 × 80; 96 + 24 + 96 + 12 + 52; periodo 52 × 80 (2 × 40) | 256; handles de 48 a radio 102; centro 8; manecilla 2 | 292 × 68; icono a 12; text buttons 89,13 × 40 y 51,16 × 40, radio 20, relleno 16 |
| Entrada (`#tp2`) | 328 × 243 | 40; etiqueta a 24; hueco 20 | 280 × 95; campos 96 × 72 + 7; ":" 24 × 72; periodo 52 × 72 | — | 292 × 68; 12 al inicio, 24 al fin |
| Claro (`#tp4`) | 328 × 520 | idem dial | idem | idem | idem |
| RTL (`#tp5`) | 328 × 520 | etiqueta a 24 | periodo a la izquierda; las acciones al espejo (icono a 12 de la derecha) | números en sentido antihorario; manecilla espejada | icono 48 y text buttons de 40 |
| Demo de 320 dentro de 1280 (`#tp6`) | 286 × 510 | 40 | 254 × 80; 66 + 24 + 66 + 12 + 52 | 254; números de 47,63 | 258 × 68 |
| Modal (`#tp7`) | 328 × 520 | 40 | idem dial | idem | idem |
| Deshabilitado (`#tp8`) | 328 × 520 | idem | idem | handles deshabilitados al 38 % | acciones al 38 % |

Medidas del detalle: periodo con `targetUp = 8` en AM y `targetDown = 7` en PM
(48 efectivos: el último píxel es el límite), `::after` del text button a −4 (48) y
`::after` del periodo a −8/−12. El icon button mide 48 con capa de 40. Los handles
de la esfera miden 48 y su centro cae a 102 del centro.

### 320 × 800

| Escenario | Tarjeta | Selector | Esfera | Periodo | Acciones |
|---|---|---|---|---|---|
| Dial (`#tp1`) | 252 × 476 | 220 × 80; 66 + 24 + 66 + 12 + 52 | 220; handles de 41,25 a radio 87,38 | 52 × 80 (2 × 40), target 48 | 224 × 68; text buttons de 40 |
| Entrada (`#tp2`) | 252 × 235 | 220 × 95; campos 66 × 72; ":" 24 × 72 | — | 52 × 72 (2 × 36), target 48 | 224 × 68 |
| Modal | 252 × 476 | idem | idem | idem | idem |

Antes: 254 × 464 y 254 × 228, con el periodo de 98 y el handle a 81,38. La tarjeta
gana 12 de alto (los gaps 20/36 y el pie de 68) y a 320 nada desborda.

### Texto al 200 %

Con la raíz a 32 px en 1280: dial **412,38 × 600**, entrada **444,38 × 347**, campo
de **148,19** de ancho (dos dígitos de 114 ya caben), sin desborde horizontal y sin
avisos de consola. La tarjeta crece porque `fit-content` + `max-inline-size: 100%`
ceden ante los textos; el campo usa `max(96px, 1.3em)` para acompañar en vez de
recortar los dígitos.

### Colores forzados

Tarjeta de **328 × 520** con contorno `CanvasText` de 1 dentro; hora, número y
periodo elegidos con `Highlight` de fondo y `HighlightText` de texto (medido
`rgb(26, 235, 255)` / `rgb(0, 0, 0)`); números no elegidos en `CanvasText`; manecilla
y centro en `CanvasText`; campos con borde `CanvasText`; capas de estado apagadas.
Antes el seleccionado se aplanaba (fondo y texto al mismo rol) y la tarjeta medía
330 × 522 por el borde.

### 5.4 Comportamiento y accesibilidad (sin tocar el behavior)

- **Esfera**: `role="group"` con etiqueta («Esfera de horas»), **12 botones** reales,
  **un solo** `tabindex="0"` (roving) y **un solo** `aria-pressed="true"`. Con
  teclado real (`keys-adv`): foco en «Hora 10» → `→` mueve a «Hora 11» → `Enter`
  selecciona, el salto automático lleva el foco a «Minuto 10» y el estado queda en
  **11:10 AM**. No hace falta el ratón para elegir.
- **Entrada**: `ArrowDown` dos veces en el campo de hora de `#tp2` lleva 10 → **08**,
  sincroniza el campo de la vista de esfera y el `status` a **08:10 AM**; los campos
  son `type="number"` con `min`/`max`/`step` nativos.
- **Periodo**: `Tab` de AM a PM y `Espacio` deja **10:10 PM** con
  `aria-pressed` actualizado.
- **Nombres accesibles**: los campos se llaman por su `<label for>` visible
  («Hora»/«Minuto»); no se duplica en `aria-label` (§6.6).
- **Targets**: números 48, periodo 48 (extensión exterior), acciones 48 (40
  visibles), icon button 48. A 320 el dial baja a 41,25 (§6.4).
- **Foco visible**: anillo de 3 px `primary` con 2 de separación; en el número de
  las 12 se ve completo gracias al margen de recorte (verificado con
  `adv-run --force` y captura).

### Contraste (roles medidos, no tokens)

| Elemento | Oscuro | Claro |
|---|---|---|
| Hora no elegida (`on-surface`) | 13,07:1 | 10,40:1 |
| Etiqueta (`on-surface-variant`) | 7,14:1 | 5,24:1 |
| Hora elegida (`on-primary-container` sobre `primary-container`) | 6,10:1 | 6,05:1 |
| Número elegido (`on-primary` sobre `primary`) | 6,10:1 | 6,09:1 |
| Periodo elegido (`on-tertiary-container` sobre `tertiary-container`) | 6,07:1 | 6,07:1 |
| Acción (`primary`) | 11,06:1 | 5,23:1 |
| Deshabilitado (`on-surface` 38 % compuesto) | 3,06:1 | 2,07:1 |

## 6. Decisiones y desviaciones

### 6.1 Elevación

El kit no dibuja sombra (`effects: []`). El paquete mantiene el **nivel 3** como
valor por defecto de la tarjeta (para quien la monta suelta sobre un fondo) y el
`--docked` va plano con el anillo. El preview usa `--docked` también dentro del
`<dialog>`, así que lo que se mide es el anillo. Mismo criterio que
`date-picker.css`.

### 6.2 Anillo del docked

El kit dibuja la tarjeta docked sin borde. El paquete la separa con un anillo
interior de 1 px `outline-variant` porque el preview y los consumidores la montan
sobre `surface`/`surface-container-low`. Al pasar de `border` a `box-shadow inset`
deja de costar 2 px de caja.

### 6.3 Periodo: 40 visibles, 48 de target

El kit publica dos mitades de 40 en un contenedor de 80 y no reserva target táctil.
El paquete necesita 48 por control: en vez de crecer el grupo a 96 (que desplazaba
16 px el resto de la tarjeta y rompía la aritmética de 520) o de meter dos targets
de 48 solapados en el mismo borde, cada mitad gana 8/12 px **hacia fuera** del
grupo con un `::after`. El aire de 20 (dial) y 36 (entrada) lo absorbe sin tocar la
cabecera ni la esfera; en la entrada el target superior llega 12 px al hueco de 20
que deja la etiqueta. Medido: `elementFromPoint` devuelve AM 8 px por encima y PM
7 px por debajo (12 y 11 en la entrada, el último píxel es el límite de la caja).

### 6.4 La esfera a 320

A 320 la esfera mide 220 y el handle 41,25. Con 48 los centros de dos números
vecinos quedan a 45,2 y las cajas se solaparían 2,8 px (el último pintado ganaría
el clic). El paquete prefiere reducir el handle y mantener los doce números
separados; la entrada de texto sigue siendo la alternativa a ese ancho. De 280 de
esfera para arriba el target vuelve a ser 48.

### 6.5 24 h y horizontal

El kit trae `Format=24 hour` (sin periodo, selector 256 × 80) y `Orientation=
Horizontal` (572 × 384, selector a la izquierda y esfera a la derecha). El paquete
solo implementa la esfera de 12 h en vertical: el behavior siempre pinta AM/PM y el
contrato de marcado no tiene variante de orientación. No es una regresión de este
trabajo y cambiarlo exige tocar behavior y marcado, fuera del alcance de la
campaña (solo CSS y HTML). Se anota como límite.

### 6.6 Tipografía y nombres accesibles

- Los números de la esfera usan `title-medium` del paquete (16/24 500, tracking
  0.2); el kit los dibuja en 16/24 **400** con tracking 0.5. Se mantiene el token
  (`title-medium`) para no romper la escala; la diferencia es de peso, no de caja.
- Los rótulos «Hora»/«Minuto» usan `label-medium` (12/16 500); el kit los pone a
  400. Mismo criterio: el token manda y el tamaño/línea coinciden.
- Los campos ya llevan `<label for>` visible, que es su nombre accesible. Añadir
  `aria-label` con el mismo texto lo duplicaría y, si la etiqueta se traduce, se
  desincronizaría. Se verificó que `labels` resuelve «Hora»/«Minuto».
- El dial y el periodo son grupos de botones con `aria-pressed`, no `radiogroup`:
  el behavior escribe `aria-pressed` y hacerlos radios exige cambiar
  `time-picker.js` y el contrato de marcado. La lista de doce botones con roving
  tabindex cumple la opción «lista» del encargo y el teclado funciona sin ratón.

### 6.7 320 + texto al 200 %

El preview a 320 con la raíz a 32 px deja a la tarjeta 190 px de ancho (158 de
contenido; los rellenos del marco de demostración también crecen con `rem`) mientras
el selector necesita 220 de mínimo: el documento no gana scroll horizontal, pero el
selector se sale del marco del preview. Es un límite del marco de la demo en ese
extremo, no del componente a tamaño normal; a 320 × 100 % la tarjeta mide 252 y todo
cabe.

## 7. Lo que se descarta

- **Copiar el `Header` full-bleed del kit** con padding propio en cada bloque: el
  paquete usa un relleno único de 24 en el contenedor y ajusta las acciones con un
  margen negativo. El resultado medido es el mismo (etiqueta a 24, icono a 12,
  acciones a 24) y el CSS queda con una sola fuente de verdad para el ancho.
- **Igualar el tracking del kit en los números** (0.5): rompería `title-medium`.
- **Un `radiogroup` en el dial**: ver §6.6.
- **Las variantes de 24 h y horizontal**: ver §6.5.
- **El borde visible del kit en el campo de la hora**: el kit no dibuja borde; el
  paquete tampoco (solo el contorno de foco y el relleno). Se conserva.

## 8. Re-verificación adversaria

Fecha: 2026-12-03 · mismo worktree (`parity/overlays`), sobre `55e21fa`. Sondas
nuevas fuera del repositorio: `tools/probes/time-picker-adv.js`, `-ring-setup.js` y
`-hc-adv.js`, más `tools/adv-run.js` (`--root-font 32`, `--media
forced-colors=active`, `--force`), `tools/cdp-keys.js` y muestreo de píxel del PNG
con `System.Drawing`. Sin cambios de behavior ni de marcado.

### 8.1 Ataques y mediciones

| Ataque | Medición | Resultado |
|---|---|---|
| Aritmética 1280 | dial **328,00 × 520,00**; entrada **328,00 × 243,00**; pie 292 × 68 en ambas | ✓ |
| Aritmética 320 | **252 × 476** y **252 × 235**; selector 220 × 80/95; pie 224 × 68 | ✓ |
| Aritmética 200 % (raíz 32) | **412,38 × 600** y **444,38 × 347**; campo 148,19 × 144; pie 68 | ✓ |
| Desborde de bloques | selector, esfera y fila de acciones dentro de la caja de contenido; la fila arranca a 12 del borde por diseño (`margin-inline-start: -12`), no desborda la tarjeta | ✓ |
| Anillo de foco de la esfera | el contorno (3 + offset 2) sobresale **3 px** del círculo en 12/3/6/9 y 131 de radio frente a 133 de recorte (1280), 113 frente a 115 (320); `overflow-clip-margin: 5px`; píxel del PNG en el 12: `#BCA9D6`/`#C3B0DD` sobre `#20172C` justo fuera de la esfera | ✓ |
| Handles vecinos | 48 con centros a 52,8 → separación **4,79**; 41,25 con centros a 45,21 → **3,97**; 41,63 → 4,01 | ✓ |
| Número seleccionado | 16 px; contraste **6,10** (oscuro) y **6,09** (claro); no elegido 12,19 / 9,85 | ✓ |
| Periodo | `elementFromPoint` en los cuatro lados: arriba **8**, abajo **7** (dial) y **12 / 11** (entrada); izquierda/derecha 0 porque la caja ya mide 52; sin solape con separador, números, esfera ni acciones; la tarjeta no cambia de alto | ✓ |
| Acciones | text buttons de 40, radio 20, relleno 16; `::after` = 48 y queda **20 px dentro** del borde derecho/inferior de la tarjeta; no se pisan entre sí (se tocan en los 8 de gap) ni con el icon button; pie completo a 320 | ✓ |
| Entrada display-large | campo 96 × 72, hueco **7**; "10" mide 54,5 en 88 interiores; a 200 % el campo crece a 148,19 y el texto (100,97) cabe en 132,19 (`scrollWidth === clientWidth`) | ✓ |
| Nombre accesible | `<label for>` visible → `labels` = «Hora»/«Minuto»; `aria-label` nulo, sin duplicado | ✓ |
| Teclado | 2 × `ArrowDown` en el campo: 10 → **08** y `status` 08:10 AM; `ArrowRight` en la esfera: foco a «Hora 11»; **un solo** `tabindex="0"` y un `aria-pressed="true"`; `Tab` sale del grupo al conmutador; `Tab` + `Espacio` en el periodo deja **PM** y 10:10 PM | ✓ |
| Colores forzados | hora, número y periodo elegidos con **Highlight `#1AEBFF` + HighlightText `#000`**; resto Canvas/CanvasText; tarjeta 328 × 520 con `outline` de 1 dentro; anillo del handle elegido visible (`#B5A4CE` sobre negro); deshabilitados en GrayText | ✓ |
| `dialog` y `preview.html` a 320 | `dialog`: sin consola ni desborde; `preview.html`: consola limpia, pero `scrollWidth` 528 > 320, que **ya existía** (el archivo no se toca en este commit) | ✓ (sin regresión) |
| css-audit / motion-audit | 42 archivos, 603/580, **0 problemas**; motion **P1 0 · P2 6 · P3 4**, igual que la base y sin time-picker | ✓ |

La matriz de §1 y las tablas de §5 se reproducen medida a medida salvo el
separador de la entrada, que era el único número falso.

### 8.2 Corregido (P2)

**Separador de la entrada: 24 × 80 en vez de 24 × 72.** El `min-block-size: 80` de
la esfera ganaba al `block-size: 72` de la vista de texto, así que la caja medía 24
× 80 y los dos puntos caían 4 px por debajo del kit: a 100 % el centro de tinta del
":" estaba en 434,5 y el de los dígitos en 422,5 (12 px). Se iguala el mínimo al
campo (`min-block-size: var(--m3-time-picker-field-height)`): el separador mide
**24 × 72** en 1280, 320, 200 % y colores forzados, el centro de tinta sube a 430,5
(8 px, la geometría del kit de 72) y la tarjeta sigue en 328 × 243 (252 × 235 a
320). El dial conserva su separador de 24 × 80.

### 8.3 Veredicto

**P1: 0.** **P2: 1, corregido** (separador de la entrada). No se encontró ningún
desborde, recorte de anillo, solape de targets ni pérdida de texto en los tres
tamaños pedidos; el comportamiento y el contrato accesible quedan intactos.

P3 anotados, sin tocar: (a) en `forced-colors` la tarjeta de la entrada mide 328 ×
245 porque el borde de 1 px del campo suma 2 al mínimo de 72 — solo en ese modo;
(b) a 320 + 200 % la demo del preview deja 190 de tarjeta (158 de contenido) y los
hijos del selector (232) se salen del marco: es el límite del marco, no del
componente, que en una tarjeta de 320 cabe; (c) `cdp-keys` envía `rawKeyDown` y
Chrome no sintetiza el clic nativo de `Enter` (tampoco en un botón suelto), así que
el «Enter selecciona» se verificó por el camino real del clic con `Espacio`
(`detail === 0`), que es el que usa el behavior; (d) la tabla de soporte del README
no lista `overflow-clip-margin`, la única dependencia nueva de este cambio.

```powershell
.\tools\ds-probe.ps1 -Page preview/time-picker.html -Repo design-system\.worktrees\overlays -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\time-picker-adv.js
.\tools\ds-probe.ps1 -Page preview/time-picker.html -Repo design-system\.worktrees\overlays -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\time-picker-adv.js
node tools\adv-run.js --url http://127.0.0.1:PORT/preview/time-picker.html --width 1280 --root-font 32 --eval tools\probes\time-picker-adv.js
node tools\adv-run.js --url http://127.0.0.1:PORT/preview/time-picker.html --media "forced-colors=active" --eval tools\probes\time-picker-hc-adv.js
node tools\cdp-keys.js --url http://127.0.0.1:PORT/preview/time-picker.html --setup tools\probes\time-picker-key-dial.js --keys ArrowRight,Enter --after tools\probes\time-picker-key-after.js
```
