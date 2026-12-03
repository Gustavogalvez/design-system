# Tooltip — paridad con el Material 3 Design Kit

**Veredicto: paridad completa en la geometría y la tipografía; no hizo falta
tocar ninguna regla funcional.** El set `Plain Tooltip` (`54061:33881`) tiene dos
variantes, `Type=Single line` (104 × 24) y `Type=Multi line` (200 de ancho fijo;
200 × 72 con el texto largo del kit), y el paquete ya reproducía las dos: 24 de
alto mínimo, radio 4, padding 8 × 4, `body-small` 12/16 con tracking 0,4,
`inverse-surface` / `inverse-on-surface`, tope de 200 (184 de texto), ninguna
sombra y ninguna flecha por defecto. Con la cadena exacta de la instancia del
kit la burbuja mide **200 × 72** y parte en **4 líneas de 16**, igual que el
nodo `54877:30904`.

Lo que sí faltaba era de la vista previa. El commit original hizo dos cambios y
la re-verificación adversaria (§9) añadió dos correcciones más, una de ellas en
el behavior:

1. **La variante Multi line no estaba demostrada.** El set publica dos
   variantes y el preview solo enseñaba burbujas de una línea. Hay una sección
   nueva con la misma caja de 200 × 72 del kit.
2. **La página ganaba 23 px de scroll horizontal a 320** por la burbuja
   `--end` de «Posiciones»: el escenario ponía dos celdas por fila y la de la
   derecha dejaba el tooltip —cerrado, `visibility: hidden`— fuera del
   viewport. Se arregla con andamiaje del preview (columna y `overflow-x:
   clip` por debajo de 600), no con reglas del componente.

El rico no es un `COMPONENT_SET`: es un `COMPONENT` suelto (`54061:33872`) y
coincide en radio 12, padding 16 / 12 / 8, gap 4, `title-small` + `body-medium`,
`on-surface-variant` sobre `surface-container` y elevación 2. Quedan tres
desviaciones de 4 px como máximo, todas documentadas en §6.

Fecha: 2026-12-03 · Rama `parity/navigation` · Base `6a2ef9f`; el commit
original dejó el árbol limpio y §9 añade las correcciones de la pasada
adversaria.
Fuente: espejo `figma/material3` — página **Tooltips** (`55141:14261`), sección
`55412:16992`, set **Plain Tooltip** (`54061:33881`), componentes
`54061:33882` / `54061:33884`, instancias `54877:30904` / `54877:30902` y
componente **Rich Tooltip** (`54061:33872`).
Medición: `tools/ds-probe.ps1` + `tools/probes/tooltip-kit.js` (Chrome local,
fuentes cargadas) y, para el comportamiento, el probe ya existente
`tools/probes/tooltip-styles.js`.

## 1. Matriz del kit

El set no tiene eje de estado: el archivo no modela hover, foco, pulsado ni
prototipo, así que **la aparición no se puede comparar** (es decisión propia del
paquete, §6.5). Un eje, dos variantes:

| Propiedad | Valores | Variantes |
|---|---|---:|
| `Type` | `Single line` · `Multi line` | 2 |
| Total | | **2** |

Propiedad de texto compartida: `Supporting text#2609:2`, por defecto
«Supporting text». La página añade un `COMPONENT` **Rich Tooltip** con
propiedades `Show subhead`, `Subhead text`, `Supporting text`, `Show actions` y
`Show secondary button`; las dos últimas encienden una fila de botones que el
paquete no ofrece (§6.2).

## 2. Anatomía del kit, en dp

| Medida | Valor del kit | Nodo |
|---|---|---|
| Caja simple (1 línea) | **104 × 24**, HUG, `minHeight 24` | `54061:33882` |
| Caja multilínea | **200** de ancho fijo, alto HUG | `54061:33884` |
| Instancia con texto largo | **200 × 72**; texto **184 × 64** = 4 líneas | `54877:30904` |
| Radio | **4** | ambos |
| Padding | **8** lateral · **4** arriba y abajo | ambos |
| Relleno | `inverse-surface` `#322F35` | `54778:434` |
| Texto | `inverse-on-surface` `#F5EFF7` | `54778:435` |
| Tipografía | **body-small 12/16**, tracking **0,4**, peso **400** | `53699:36028` |
| Alineación | izquierda; la línea simple se centra en vertical dentro de la caja | — |
| Sombra | ninguna | — |
| Flecha | ninguna | — |
| Rico: caja | **312 × 136**; sin acciones **312 × 88** | `54061:33872` |
| Rico: radio / padding | **12** · **16** lateral, **12** arriba, **8** abajo | `54061:33873` |
| Rico: gap subhead-texto | **4** (y 4 más de padding inferior del bloque) | `54061:33873` |
| Rico: relleno / texto | `surface-container` `#F3EDF7` · `on-surface-variant` `#49454F` | `54778:453` |
| Rico: tipografía | subhead **title-small 14/20/500** · texto **body-medium 14/20/400** | `54061:33874` · `54061:33875` |
| Rico: elevación | **2** (0 2 6 2 al 15 % + 0 1 2 al 30 %) | `50732:11523` |

Artefacto del set, no del componente: el nodo del `COMPONENT_SET` declara
`cornerRadius: 16`, pero las dos variantes llevan 4. Se usa el de la variante.

## 3. Diferencias encontradas

| # | Diferencia | Antes en el paquete | Kit | Severidad |
|---|---|---|---|---|
| 1 | Variante Multi line en el preview | Solo burbujas de una línea; la de 200 dp no se veía en la página | 200 × 72 con 4 líneas | **P2**, corregido (preview) |
| 2 | Scroll horizontal a 320 | 23 px: la `--end` de «Posiciones» salía 23 px del viewport estando cerrada | El kit no tiene página responsive que comparar | **P2**, corregido (preview) |
| 3 | Rico sin fila de acciones | 84 de alto con el texto del kit | 88 con la misma instancia sin acciones (4 de padding interno que separa del bloque de botones) | P3, §6.2 |
| 4 | Ancho máximo del rico | 320 (tope de la especificación) | La instancia mide 312 porque su texto mide 280 | P3, §6.3 |
| 5 | Tracking del rico | 0,2 px | 0,25 px (`body-medium`) | P3, §6.4 (token global) |
| 6 | Ancho de la línea simple | 105,36 (texto 89,36) | 104 (texto 88) | P3, §6.1 (métricas de fuente) |
| 7 | Flecha | Opcional, 8 × 4, apagada | No existe | P3, §6.5 |
| 8 | Aparición | Fundido 150 ms + escala 0,96 → 1 | No modelada | P3, §6.5 |

Lo que ya estaba bien y no se tocó: alto mínimo 24 con el alto exacto de una
línea, radio 4, padding 8 × 4, `body-small` 12/16/0,4/400, `inverse-surface` /
`inverse-on-surface`, tope de 200 con 184 de texto, envoltura en 4 líneas y
crecimiento en alto, `text-align: start`, sin sombra, sin flecha por defecto,
`pointer-events: none`, separación de 4 (8 con `--loose`) y el rico entero
(radio, paddings, gap, tipografías, color y elevación 2).

## 4. Cambios

El commit original tocó solo `src/components/tooltip.css` (comentarios) y
`preview/tooltip.html`; la pasada adversaria añade dos correcciones en el
preview y dos en `src/behaviors/tooltip.js` (§9).

- **Sección «Multilínea»** con un disparador y un texto de 4 líneas: la burbuja
  mide 200 × 72, el mismo alto que la instancia del kit. La ficha cita las
  cifras (200 dp de ancho, 184 de texto, 72 de alto) y explica que el paquete no
  separa variantes en el marcado: se ajusta al texto hasta 200 y crece.
- **Cabecera del CSS** con el set, las dos variantes, los nodos del rico y la
  lista de lo que ya coincide, incluida la flecha como decisión propia.
- **Andamiaje del preview por debajo de 600 px**: `.stage--wide` pasa a columna
  (una celda por fila, centrada) y `.stage` baja el padding lateral y añade
  `overflow-x: clip`. Con una celda por fila la `--end` queda a 282 px del
  borde; el `clip` se queda como red para lo que se salga en horizontal. `clip`
  deja visible el eje vertical, así que las burbujas siguen sobresaliendo por
  arriba y por abajo. La pasada adversaria corrigió las dos burbujas que el
  `clip` recortaba (§9.2).

Ninguna regla del CSS del componente cambió: ni una propiedad, ni el orden, ni
la especificidad. Las clases públicas (`m3-tooltip-anchor`, `m3-tooltip`,
`--rich`, `--arrow`, `--top/--bottom/--start/--end`, `--align-*`, `--open`,
`--loose`) y el contrato (`role="tooltip"` + `aria-describedby`) siguen igual.
El behavior solo recibe las dos correcciones medidas de §9.

## 5. Medición

### 5.1 Matriz del kit (`tooltip-kit.js`) — 1280 × 900

53 comprobaciones, **0 fallos**, `console []`. Monta las dos variantes del set
con las cifras del kit (incluida la cadena exacta de la instancia multilínea) y
el rico, y barre los 23 tooltips del preview.

| Caso | Kit | Paquete |
|---|---|---|
| Simple, caja | 104 × 24 | **105,36 × 24** |
| Simple, texto | 88 × 16 | 89,36 × 16 |
| Simple, alto mínimo / radio / padding | 24 · 4 · 8 × 4 | **24 · 4 · 8 × 4** |
| Simple, tipografía | 12/16 · 0,4 · 400 | **12/16 · 0,4 · 400** |
| Simple, relleno / texto | `inverse-surface` / `inverse-on-surface` | **idénticos** |
| Simple, sombra / flecha | ninguna / ninguna | **`none` / sin `::before`** |
| Multilínea, caja | 200 × 72 | **200 × 72** |
| Multilínea, texto | 184 × 64, 4 líneas | **184 × 64, 4 líneas** |
| Multilínea, alineación | izquierda y arriba | **`start`** |
| Rico, radio / padding | 12 · 16 / 12 / 8 | **12 · 16 / 12 / 8** |
| Rico, gap subhead-texto | 4 | **4** |
| Rico, tipografías | 14/20/500 · 14/20/400 | **14/20/500 · 14/20/400** |
| Rico, colores | `surface-container` / `on-surface-variant` | **idénticos** |
| Rico, elevación | 2 | **2 sombras** |
| Rico, ancho máximo | 312 (instancia) | 320 (tope de la especificación) |
| Flecha opcional | — | 78,09 × 24 + triángulo 8 × 4 |

El ancho de la línea simple difiere 1,36 px por las métricas de **Roboto Flex**
frente a **Roboto** (el paquete solo carga Roboto Flex); el alto, el padding y el
corte de línea coinciden, y con el texto largo el ancho y el alto son exactos.

### 5.2 320 × 800

```
tooltip-kit.js   → 53 comprobaciones · 0 fallos · console []
overflow.js      → scrollWidth 320 · clientWidth 320 · overflowX false
```

Antes de este commit, `overflow.js` daba **343 / 320**: 23 px de scroll por
`#tt-end` (`--end` con el ancla en `201…249` y la burbuja de 90 px en
`253…343`). Después del cambio, 320, 640, 900 y 1280 dan `scrollWidth` igual a
`clientWidth`.

Con todas las burbujas abiertas a 320 (sin el behavior, que solo se inicializa
en «Comportamiento opcional») **ninguna queda recortada** tras §9.2: la rica
ocupa `16…304` y la RTL `--start` `192…295,8`. Antes de esa corrección la rica
`--align-end` se salía 104 px (`left −104`) y la RTL 11,8 px (`right 331,8`);
el `clip` del escenario las dejaba ilegibles, porque no abre scroll. Con el
behavior cargado las laterales se voltean y ninguna tapa a su ancla (§9.1).

### 5.3 Accesibilidad y contraste

| Comprobación | Resultado |
|---|---|
| `role="tooltip"` | 23/23 |
| `id` propio | 23/23 |
| `aria-describedby` del disparador → su burbuja | 23/23 |
| `pointer-events: none` | 23/23 |
| Burbuja simple que tapa a su disparador | **0** (separación mínima 4, 8 con `--loose`) |
| Fuera del viewport, cerradas, a 1280 | 0 |
| Apertura sin ratón | `:has(:focus-visible)` sobre el ancla; `Esc` con el behavior |
| Contraste simple, tema oscuro | texto `#5a5264` sobre `#fef7ff` = **7,06:1** |
| Contraste simple, tema claro | texto `#a498b3` sobre `#120a1e` = **7,10:1** |
| Contraste rico, tema oscuro | **7,60:1** (subhead y texto) |
| Contraste rico, tema claro | **5,53:1** (subhead y texto) |

El contraste se calcula sobre los colores ya resueltos en cada tema (el preview
mezcla `data-mode="dark"` en la raíz y paneles claros), no comparando tokens.

### 5.4 Auditorías

```
& $n tools/css-audit.js (Resolve-Path design-system\.worktrees\navigation).Path
  → PROBLEMAS: 0
& $n tools/motion-audit.js (Resolve-Path design-system\.worktrees\navigation).Path
  → 37 archivos · P1 0 · P2 6 · P3 4 (idéntico a la base)
```

`tooltip.css` no aparece en ninguno de los avisos de `motion-audit`.

### 5.5 El comportamiento sigue cumpliendo (20/20)

`tooltip-styles.js` (probe anterior a este commit) da **20/20 verdaderos** en
`verdict`: radio 4, padding 8 × 4, alto 24, `inverse-surface` sin sombra,
`body-small` 12/16, primer fotograma no final, origen del escalado en el borde
del ancla, orígenes estables en RTL, sin `:hover` sin guarda, movimiento
reducido, colores forzados, persistencia y fundido de salida, y dentro del
viewport en LTR y RTL. La persistencia medida es **1518 ms** (1,5 s + fundido)
y el origen del escalado sigue siendo `0.5/1` arriba y `0/0.5` en el `--start`
RTL. El contrato de marcado no cambió; el behavior solo recibe las dos
correcciones de §9 (Escape con `--persist` y `show()` repetido).

## 6. Desviaciones aceptadas

1. **La línea simple mide 105,4 y no 104.** El kit compone con Roboto; el
   paquete carga Roboto Flex (variable) para todo el sistema. El texto de la
   misma cadena mide 89,36 frente a 88. La diferencia desaparece en la variante
   multilínea, donde manda el tope de 200 y el corte en 4 líneas: la caja es
   idéntica.
2. **El rico no lleva fila de acciones y mide 4 px menos.** El kit separa el
   texto de los botones con 4 de padding interno más 8 de `itemSpacing`; sin
   acciones, la instancia conserva esos 4 y mide 88. El paquete cierra con los
   8 publicados de padding inferior, así que con el texto del kit mide 84. Con
   acciones el tooltip tendría que quedarse abierto mientras se interactúa con
   él (popover, foco, `Esc`), y eso es otra variante que este componente no
   ofrece a propósito.
3. **El rico se limita a 320 y no a 312.** 312 es el ancho de la instancia (280
   de texto + 32 de padding), no un máximo del kit. El tope que publica M3 para
   el rico es 320 y es el que usa el paquete.
4. **El tracking del rico mide 0,2 y el del kit 0,25.** Viene de
   `--md-sys-typescale-body-medium-tracking` (0,0143em), un token global del
   paquete; tocarlo cambiaría todos los componentes y `tokens.css` está fuera
   del alcance de esta campaña. A 14 px son 0,05 px por carácter.
5. **Flecha y aparición.** El kit no dibuja flecha y no modela la aparición. La
   flecha del paquete es opcional (`--arrow`), está apagada por defecto y se
   documenta como decisión propia; el fundido de 150 ms con escala 0,96 → 1 y la
   persistencia de 1,5 s también. `motion-audit` no marca nada nuevo.
6. **Sin `docs/tooltip.md`.** La cabecera de `tooltip.css` y la de
   `behaviors/tooltip.js` remiten a `docs/tooltip.md`, que no existe en el
   paquete (no hay carpeta `docs/`). Es una deriva anterior a este commit y no
   se toca aquí porque el README y la documentación quedan fuera del alcance.

## 7. Archivos

| Archivo | Cambio |
|---|---|
| `design-system/src/components/tooltip.css` | cabecera con el set, las dos variantes y las cifras del kit; «simple (una o varias líneas)». Sin cambios funcionales |
| `design-system/preview/tooltip.html` | sección «Multilínea» (200 × 72); entradilla con el tope de 200; andamiaje ≤ 600 px (columna, padding y `overflow-x: clip`) que quita los 23 px de scroll a 320; rica centrada y panel RTL en columna (§9.2) |
| `design-system/src/behaviors/tooltip.js` | `show()` no se cierra a sí mismo; `Esc` retira `--persist` para cerrar al instante (§9.2) |
| `ds-reports/m3-kit-parity/tooltip.md` | este informe |
| `tools/probes/tooltip-kit.js` | probe del set: dos variantes montadas con las cifras del kit, el rico, barrido de los 23 tooltips, contraste por tema y comprobaciones de ARIA |
| `tools/probes/tooltip-adv-geom.js` | sonda adversaria: caja, líneas reales, recorte y legibilidad de las 23 burbujas abiertas a cualquier ancho |
| `tools/probes/tooltip-adv-a11y.js` | sonda adversaria para `cdp-states.js`: ARIA, hover/foco reales, volteo, salida, Escape y `show()` |

## 8. Cómo re-verificar

Desde la raíz del workspace (`Proyecto predeterminado`), que es donde vive
`tools/`.

```powershell
$n = "C:\Program Files\nodejs\node.exe"
.\tools\ds-probe.ps1 -Page preview/tooltip.html -Repo design-system\.worktrees\navigation -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\tooltip-kit.js
.\tools\ds-probe.ps1 -Page preview/tooltip.html -Repo design-system\.worktrees\navigation -Width 320 -Height 800 -Mode json -Local
.\tools\ds-probe.ps1 -Page preview/tooltip.html -Repo design-system\.worktrees\navigation -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\tooltip-kit.js
.\tools\ds-probe.ps1 -Page preview/tooltip.html -Repo design-system\.worktrees\navigation -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\tooltip-adv-geom.js
& $n tools\css-audit.js (Resolve-Path design-system\.worktrees\navigation).Path
& $n tools\motion-audit.js (Resolve-Path design-system\.worktrees\navigation).Path
```

Esperado: `checks 53 · failures 0 · console []` a 1280 y a 320; `overflowX`
falso a 320, 640, 900 y 1280; `PROBLEMAS: 0` y `37 archivos · P1 0 · P2 6 · P3 4`;
multilínea de **200 × 72** con **4 líneas**; contraste ≥ 5,5:1 en los cuatro
pares; y el `verdict` de `tooltip-styles.js` 20/20. `tooltip-adv-geom.js` debe
devolver `clipped: []` y `unreadable: []`.

Para volver a leer las cifras del kit:

```powershell
& $n "tools\kit-sets.mjs" 55141:14261
& $n "figma\figma-local.mjs" node 54061:33881
& $n "figma\figma-local.mjs" node 54061:33882
& $n "figma\figma-local.mjs" node 54877:30904
& $n "figma\figma-local.mjs" node 54061:33872
```

## 9. Re-verificación adversaria

Segunda pasada sobre `f4f0f2a` con el espejo del kit, `cdp-states.js` (hover y
foco reales, `forced-colors`, árbol AX) y dos sondas nuevas,
`tooltip-adv-geom.js` y `tooltip-adv-a11y.js`.

### 9.1 Lo que se confirmó

| Ataque | Medición |
|---|---|
| Contraste simple, oscuro / claro | **7,06:1** / **7,10:1** sobre los colores resueltos |
| Contraste rico, oscuro / claro | **7,60:1** / **5,53:1**; 14/20/400 es texto normal, exige 4,5:1 |
| `forced-colors: active` | fondo `Canvas` y texto `CanvasText`: **21:1**; borde de 1 px en simple y rico, sombra del rico a `none`, flecha oculta |
| Borde del rico en tema normal | sin borde, como el kit: se separa por `surface-container` (`#1e162b`) sobre `surface-container-low` (`#171022`, contraste tonal ≈ 1,06:1) más elevación 2; en forzado, el borde de 1 px es la garantía |
| Multilínea | **200 × 72**, texto 184, **4 líneas** de 16, sin recorte; `overflow-wrap: break-word` solo parte una palabra si ella sola supera 184 (no ocurre con el texto del kit ni con el del preview) |
| ARIA | 23/23 `role="tooltip"`; 23/23 `aria-describedby` apunta a su burbuja y, en el árbol AX, los cuatro disparadores muestreados resuelven la descripción **con la burbuja cerrada** («Guardar en favoritos», «Pulsa Esc para cerrarlo», «Atajos de teclado …»); 0 burbujas focusables (`tabIndex −1`, sin `tabindex`) |
| Salir | tras `mouseleave` + `blur` la burbuja queda `visibility: hidden`, `opacity: 0`, sin `--visible`, `--dismissed` ni `--persist` |
| Behavior a 320 | los cuatro bordes voltean (`top→bottom`, `bottom→top`, `start→end`, `end→start`), `gap` 8 y **ninguno tapa el ancla** (`overlapsTrigger: false`); con foco, igual |

### 9.2 Lo que se corrigió

1. **La rica se recortaba 104 px a 320.** El ejemplo `--rich --bottom
   --align-end` cuelga de un ancla centrada (x ≈ 160): la burbuja de 288 crecía
   desde su borde de fin hasta `left −104`, y el `overflow-x: clip` la dejaba al
   **64 % visible y sin scroll**, es decir, ilegible. El informe anterior lo
   llamaba «límite conocido», pero el behavior no lo arregla: esa ancla no se
   inicializa (solo `#comportamiento`) y el volteo de `--bottom` no mueve el eje
   horizontal. Se quita `--align-end` del ejemplo rico: queda centrado
   (`16…304` a 320, `372…692` a 1280) y el modificador sigue demostrado en
   `#tt-align-end` (164 px, cabe a 320). Caption actualizado a `--rich --bottom`.
2. **La RTL `--start` se recortaba 11,8 px** (`right 331,8`) y el `clip` le
   comía la primera letra. El panel RTL pone dos celdas en fila; a ≤ 600 pasa a
   columna y la burbuja queda `192…295,8`.
3. **`Esc` no era inmediato si quedaba `--persist`.** Al reentrar en el
   disparador antes de 1,5 s, `onKeyDown` añadía `--dismissed` sin retirar
   `--persist`, así que `--dismissed.--persist` esperaba el retardo de cierre:
   a 120 ms la burbuja seguía visible. Ahora `onKeyDown` retira `--persist` y
   a 120 ms ya está `hidden` con `--dismissed`.
4. **`show()` dos veces cerraba la burbuja.** La instancia seguía en
   `openInstances` y el bucle «cierra las demás» se incluía a sí misma
   (`visibility: hidden`, `--dismissed`). Se salta la propia instancia; el
   segundo `show()` mantiene `visibility: visible`, `opacity: 1`.

Ninguna de las dos correcciones del behavior toca el contrato ni el CSS; el
`verdict` de `tooltip-styles.js` sigue 20/20 y la persistencia medida, 1664 ms
(1,5 s + fundido).

### 9.3 Riesgos residuales

- **P2, preexistente y ajeno al diff: `preview.html` (índice) desborda 208 px a
  320** (`scrollWidth 528`). Los grids `auto-fill` de su andamiaje resuelven
  `.swatches` a `160px × 3`, `.cards` a `248px × 2` y `.fields` a `240px × 2`
  (504), y el documento no se adapta. El archivo no se tocó en este commit; se
  deja fuera porque no es la página del tooltip ni una regla del componente.
- **P3: `docs/tooltip.md` sigue sin existir** (§6.6), referenciado desde el CSS
  y el behavior.

**Veredicto de la pasada: P1 0 · P2 0 abiertos en el tooltip** (los dos P2 de
preview quedaron corregidos); queda **1 P2 preexistente** en `preview.html`
(índice), ajeno al diff, y **1 P3** (`docs/tooltip.md`).
`tooltip-kit.js` 53/0 a 1280 y 320, `tooltip-styles.js` 20/20, `css-audit`
`PROBLEMAS: 0` y `motion-audit` sin cambios (37 archivos · P1 0 · P2 6 · P3 4).
