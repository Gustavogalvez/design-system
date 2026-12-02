# Segmented button — paridad con el Material 3 Design Kit

**Veredicto: paridad alta, con tres desviaciones reales corregidas y cuatro
aceptadas.** Faltaba por completo la **densidad** que publica el kit (0 · −1 ·
−2 · −3), el segmento **solo-icono** usaba un glifo de 24 donde el kit y los
tokens piden 18, y el paquete **ocultaba las uniones** junto al segmento
seleccionado, cosa que el kit no hace. Las tres quedan resueltas y medidas en
las 16 variantes del set (2–5 segmentos × 4 densidades) por configuración
(etiqueta, icono + etiqueta, solo icono) y estado. El cuarto hallazgo —el rol
del borde deshabilitado— se alinea con los tokens de M3 (`on-surface` al 12 %).

No se tocó `button-group.css` ni ningún otro componente. La clase pública y el
contrato de markup no cambian: se **añaden** tres modificadores de densidad y se
mantienen `role="group"`, `aria-label` y `aria-pressed` como único estado.

Fecha: 2026-12-02 · Rama `feat/m3-kit-parity` · Base `4ece5d5`, árbol limpio.
Re-verificación adversaria: §10 (commit auditado `aa6ace6`; un P2 de colores
forzados en solo-icono, corregido sin push).
Fuente: espejo `figma/material3` — página **Buttons** (`55141:14168`),
`COMPONENT_SET` **Segmented button** (`53923:36615`) y los bloques
**Building Blocks/Segmented button/Button segment (start | middle | end)**
(`53923:36817`, `36691`, `36943`), 27 variantes cada uno. Consultas con
`figma-local.mjs` (`tree`, `node`) sobre el JSON de cada nodo; los cortes de
color y opacidad se leen del nodo `state-layer` y del `container`, y los valores
de token se contrastan con `OutlinedSegmentedButtonTokens` de Material 3.
Medición: `tools/ds-probe.ps1` + `tools/probes/segmented-button-kit.js`, Chrome
local, `deviceScaleFactor 1`, fuentes cargadas; estados reales, colores forzados,
puntero grueso y árbol de accesibilidad con `tools/cdp-states.js` y
`tools/ax-runner.js`.

## 1. Matriz del kit

`Segmented button` (`53923:36615`) no tiene propiedades de selección: es un
`COMPONENT_SET` de **16 variantes** formadas por dos ejes.

| Propiedad | Valores | Variantes |
|---|---|---:|
| `Segments` | 2 · 3 · 4 · 5 | 4 |
| `Density` | 0 · −1 · −2 · −3 | 4 |
| Total | | **16** |

Los bloques de segmento sí publican estado y configuración, **27 variantes**
cada uno (`Configuration` 3 × `State` 5 × `Selected` 2, menos las combinaciones
que el archivo no dibuja):

| Propiedad | Valores |
|---|---|
| `Configuration` | `Label only`, `Label & icon`, `Icon only` |
| `State` | `Enabled`, `Hovered`, `Focused`, `Pressed`, `Disabled` |
| `Selected` | `True`, `False` |

La selección se modela como propiedad del **segmento** (`Selected`), no del
grupo: el archivo del kit solo dibuja el caso de **una** opción seleccionada. El
paquete hace lo mismo con `aria-pressed` por botón, y por eso soporta las dos
políticas (ver §4).

## 2. Anatomía del kit, en dp

Leída del auto-layout de las 16 variantes y de los bloques de segmento:

| Medida | Valor del kit | Nodo |
|---|---|---|
| Alto del contenedor | **40 · 36 · 32 · 28** (density 0 · −1 · −2 · −3) | `53923:36685` … `36616` |
| Frame exterior (target) | **48 · 44 · 40 · 36** = contenedor + 8 | `53923:36685` … |
| Hueco entre segmentos | **−1** (`itemSpacing`) → unión de 1 px | `53923:36616` |
| Padding del grupo | 0 en horizontal, **4** por arriba y abajo | `53923:36938` |
| `state-layer` | padding **12 / 10**, `itemSpacing` **8** | `53923:36940` |
| Radio | `[100,0,0,100]` inicio · `[0,0,0,0]` medio · `[0,100,100,0]` fin | `53923:36939` |
| Borde | **outline** 1 px `INSIDE` en **todas** las variantes, también `Selected=True` | `53923:36939` |
| Relleno seleccionado | `secondary-container` + texto `on-secondary-container` | `53923:36939`, `36942` |
| Etiqueta | 14 / 20, peso 500, tracking 0,1 px (`label-large`) | `53923:36942` |
| Icono | **18 × 18** en las tres configuraciones | `53923:36941`, `36815`, `37067` |
| Hover · Focus · Pressed | capa `on-surface` al **8 % · 10 % · 10 %** | `53923:36912`, `36865`, `36837` |
| Deshabilitado | texto/icono al **38 %**, borde `on-surface` al **10 %** | `53923:36830`, `36827` |

El `Density` del kit **no toca** el texto, el icono ni el padding lateral: solo
el alto del contenedor, y el frame exterior lo sigue con el mismo hueco de 4 dp.

## 3. Diferencias encontradas

| # | Diferencia | Antes en el paquete | Kit / tokens | Severidad |
|---|---|---|---|---|
| 1 | Densidad | No existía (el paquete no expone densidad en ningún componente) | 0 · −1 · −2 · −3 → 40/36/32/28 y target 48/44/40/36 | **P2** |
| 2 | Icono en solo-icono | 24 px (segmento de 50) | **18 px**, `IconSize`; el suelo de 48 da el target | **P2** |
| 3 | Uniones junto al seleccionado | Se ponían `transparent` a los dos lados del borde compartido | El contenedor conserva `outline` 1 px en `Selected=True` | **P2** |
| 4 | Borde deshabilitado | `outline` al 12 % | `DisabledOutlineColor` = `on-surface`, `DisabledOutlineOpacity` 0.12 (el kit lo deja en 0.10) | **P3** |
| 5 | Check en solo-icono | No se usa | El kit dibuja check + icono superpuestos; el paquete no lo pone | Decisión (§6) |
| 6 | Morph de esquina al pulsar | 20 → 4 en las esquinas de fuera | No está en el kit | Decisión (§6) |
| 7 | Anillo de foco | 3 px `primary` + offset 2 (global) | El kit solo muestra la capa al 10 % | Decisión (§6) |

Lo que ya estaba bien y no se tocó: alto 40 y target 48 a densidad 0, padding
lateral 12, hueco icono-etiqueta 8, radio completo solo en los extremos (0 en el
cuerpo), borde `outline` 1 px compartido por solape de 1 px, `secondary-container`
/ `on-secondary-container` para el seleccionado, capas 8 / 10 / 10, deshabilitado
38 % de texto, tipografía `label-large` y `min-inline-size: 48` por segmento.

## 4. Selección única y múltiple

El kit **solo dibuja el caso de selección única**: `Segments × Density` describe
el grupo, y el estado seleccionado vive en el segmento (`Selected=True`). No hay
variante de «dos seleccionados».

El paquete cubre las dos con el mismo CSS porque el dibujo sale de
`aria-pressed` y no de una clase:

| Política | Cómo se hace | Dónde se ve |
|---|---|---|
| Única | El consumidor pone `aria-pressed="true"` en uno y `"false"` en el resto al recibir el clic | `preview/segmented-button.html`, grupos `data-selection="single"` |
| Múltiple | Cada botón alterna su propio `aria-pressed`; se puede llegar a cero | mismos grupos con `data-selection="multiple"` |

El script de la página es **solo demostración** (no forma parte del
componente). En múltiple, dos segmentos contiguos seleccionados suman un bloque
relleno y **conservan** la unión de 1 px, como el kit: no hay reglas especiales.

## 5. Cambios

Solo `src/components/segmented-button.css` y `preview/segmented-button.html`.

- **Densidad opt-in.** Tres modificadores nuevos sobre el grupo:
  `--density-1` → 36, `--density-2` → 32, `--density-3` → 28; el sufijo es el
  paso del kit (`Density` −1, −2, −3). Todos escriben la misma variable que ya
  existía, `--m3-segmented-button-height`, así que el radio de los extremos
  (`alto / 2` → 18 · 16 · 14) y el target salen solos: el padding del grupo sigue
  en 4 y el `::after` sigue en −5, o sea target = alto + 8 (44 · 40 · 36). El
  texto no cambia y cabe hasta en 28. A −3 el target queda en **36**, que es lo
  que publica el kit: por debajo de los 48 recomendados por M3 y por encima de
  los 24 que exige WCAG 2.2; por eso es opt-in.
- **Solo icono a 18.** `--icon-only` reafirma el `IconSize` de 18 en vez de
  24. El target no se pierde: 18 + 12 + 12 = **42** de contenido y
  `min-inline-size: 48` lo lleva a 48 exactos (medido: 48 × 40). La clase se
  conserva por contrato.
- **Uniones visibles.** Se elimina el bloque de cuatro reglas que ponía
  `border-inline-*-color: transparent` junto al seleccionado. El segmento
  seleccionado conserva el `outline`, como el contenedor del kit, y la unión
  sigue midiendo 1 px por el solape de `margin-inline-start: -1px`. Efecto
  secundario bueno: el componente deja de depender de `:has()` para la
  selección (solo lo usa el anillo interior de `forced-colors`).
- **Borde deshabilitado con el rol de los tokens.** `outline` al 12 % pasa a
  `on-surface` al 12 % (`DisabledOutlineColor` + `DisabledOutlineOpacity`). El
  kit lo pinta con la misma variable pero al 10 %; se respeta el 12 % publicado.
- **Comentarios y cabecera** del CSS con las cifras nuevas; ninguna regla
  existente se movió ni se reformateó.
- **Preview**: nota de cabecera, notas de múltiple / solo icono / estados /
  deshabilitados y contrato con las cifras reales; sección nueva **Densidad**
  con los cuatro pasos rotulados y un grupo de **5 segmentos solo-icono** a −3.
  El preview muestra 3 segmentos en cada densidad; la matriz completa
  2–5 × cuatro densidades la monta en memoria el probe (§6.1). Se conservan `role="group"`,
  `aria-label` y `aria-pressed` en todos los grupos.

## 6. Medición

### 6.1 Matriz del kit (`segmented-button-kit.js`)

4 densidades × 3 configuraciones × 2–5 segmentos = **48 grupos** montados en
memoria, más 12 combinaciones de selección (primero / medio / último × 4
densidades) y el barrido del propio preview:

```
.\tools\ds-probe.ps1 -Page preview/segmented-button.html -Width 1280 -Height 900 \
  -Mode json -Local -Eval tools\probes\segmented-button-kit.js
  → checks 1379 · failures 0 · console [] · spill 0
.\tools\ds-probe.ps1 -Page preview/segmented-button.html -Width 320 -Height 800 \
  -Mode json -Local -Eval tools\probes\segmented-button-kit.js
  → checks 1379 · failures 0 · console [] · spill 0
```

Antes de los cambios, el mismo probe daba **1379 comprobaciones y 324 fallos**.
Lecturas antes → después:

| Caso | Antes | Después |
|---|---|---|
| Densidad 0 (alto / target / radio) | 40 / 48 / 20 | 40 / 48 / 20 |
| Densidad −1 | 40 / 48 / 20 | **36 / 44 / 18** |
| Densidad −2 | 40 / 48 / 20 | **32 / 40 / 16** |
| Densidad −3 | 40 / 48 / 20 | **28 / 36 / 14** |
| Icono en solo-icono | 24 | **18** |
| Ancho del segmento solo-icono | 50 | **48** |
| Borde junto al seleccionado | `transparent` | **`outline`** |
| Borde deshabilitado | `outline` 12 % | **`on-surface` 12 %** |
| Padding lateral / hueco / borde | 12 / 8 / 1 | 12 / 8 / 1 |
| Radios: extremo / cuerpo | 20 / 0 | 20 / 0 (y 18 · 16 · 14 con densidad) |
| `min-inline-size` del segmento | 48 | 48 |
| 2 a 5 segmentos | ok | ok (sin cambios de geometría por el número) |

### 6.2 Estados reales (`cdp-states.js`)

Con `CSS.forcePseudoState` y con ratón real, sobre el preview:

| Nodo | Reposo | Hover | Pulsado | Foco |
|---|---|---|---|---|
| Seleccionado del medio (40) | capa 0 · `secondary-container` · borde `outline` | capa **0.08** | capa **0.10** | capa **0.10** + anillo 3 px `primary` |
| Sin seleccionar | capa 0 · fondo transparente · texto `on-surface` | 0.08 | 0.10 | 0.10 + anillo |
| Solo icono (48 × 40) | radios `20/0/0/20` | 0.08 | 0.10 | 0.10 + anillo |
| Densidad −3 (28) | radios `14/0/0/14` · target **36** | 0.08 | 0.10 | 0.10 + anillo |
| Deshabilitado | borde `on-surface` **0.12** · texto **0.38** · sin capa | — | — | — |

Al pulsar, las esquinas de fuera bajan a ~2.8 en la lectura forzada (el spring
espacial a mitad de camino) y el interior no se mueve: no se abre ninguna muesca
contra el vecino. Con `prefers-reduced-motion` la transición baja a 1 ms (la
regla global de `base.css`, que gana con `!important`): sin animación
perceptible.

### 6.3 Colores forzados

`ax-runner --media forced-colors:active` sobre las 17 grupos del preview:

| Caso | Resultado |
|---|---|
| `forced-color-adjust` | `none` en el grupo |
| Sin seleccionar | fondo **Canvas**, texto y borde **CanvasText** |
| Seleccionado | fondo **Highlight**, contenido **HighlightText** |
| Seleccionado sin check | anillo interior `inset 2px Canvas` (etiqueta y solo-icono, §10.5) |
| Deshabilitado | **GrayText** (sin seleccionar) y **GrayText** de fondo con texto Canvas (seleccionado) |
| Radios y alturas | intactos en las cuatro densidades (14 · 16 · 18 · 20) |

(`cdp-states.js` fuerza el media pero resuelve los colores de sistema de forma
distinta a `ax-runner`; la tabla anterior es la de `ax-runner`, que sí reproduce
la paleta forzada.)

### 6.4 Accesibilidad

| Comprobación | Resultado |
|---|---|
| Grupo | `role=group`, nombre «Filtrar por estado» / «Densidad menos tres» |
| Segmento seleccionado | `role=button`, nombre «Stock», **`pressed=true`**, `focusable` |
| Segmento sin seleccionar | `role=button`, nombre «Envío», **`pressed=false`**, `focusable` |
| Solo icono | `role=button`, nombre «Alinear a la izquierda» (desde `aria-label`), `pressed=true` |
| Icono y check | `aria-hidden="true"` en el contenedor; el nombre accesible es la etiqueta |

### 6.5 Puntero grueso, 320 y 200 %

| Caso | Resultado |
|---|---|
| Target en densidad 0 (40) | **48** (caja 88 × 40 + `::after`) |
| Target en densidad −3 (28) | **36**, como el kit |
| Solo icono | caja **48 × 40**, target 48 |
| 200 % de texto | segmento **44**, línea 40, target **52**, sin recorte ni scroll |
| RTL | primer hijo del DOM a la derecha con `20/0/0/20`; último a la izquierda con `0/20/20/0` |
| `--wrap` a 320 | 2 filas, cuatro radios de 20 en cada píldora, grupo 96 de alto |
| Desborde | `scrollW 320 / clientW 320` en `segmented-button`, `button-group`, `tabs` y `split-button` |

### 6.6 Auditorías

```
& $n tools/css-audit.js (Resolve-Path design-system).Path
  → PROBLEMAS: 0
& $n tools/motion-audit.js (Resolve-Path design-system).Path
  → 37 archivos · P1 0 · P2 6 · P3 4 (idéntico a la base)
```

`segmented-button.css` no aparece en el listado de `motion-audit`: tiene su
bloque de `forced-colors` y su bloque de movimiento reducido. `--m3-segmented-button-height`
sigue usándose (ahora también como gancho de las densidades).

## 7. Desviaciones aceptadas

1. **Radio 20 y no `corner-full` (999).** En una caja de 40 px la silueta es la
   misma y el morph del pulsado no puede pasar por valores negativos a mitad del
   spring. A 200 % de texto el extremo queda con 4 px de flanco recto: el límite
   de no poder leer el alto propio en CSS. Documentado en la cabecera del CSS.
2. **Morph de esquina al pulsar (20 → 4).** No está en el kit, que mantiene el
   contenedor `Pressing` con el mismo radio. Se conserva porque es la convención
   Expressive del paquete (`button.css`, `chip.css`, `side-sheet.css`) y solo
   afecta a las esquinas de fuera.
3. **Anillo de foco de 3 px.** El kit dibuja el foco solo con la capa al 10 %;
   el paquete añade el anillo global de `base.css`. Es una mejora de
   accesibilidad, no una divergencia de color: se conserva y el segmento enfocado
   sube a `z-index: 1` para que el anillo pise al vecino.
4. **Check en solo-icono.** El kit apila el check sobre el icono en la variante
   `Icon only` (dos instancias de 18 en la misma celda). El paquete no lo pone:
   sustituir el único glifo borra qué opción representa la selección, y la señal
   queda en el relleno, la unión y (en `forced-colors`) el anillo interior —que
   la re-verificación tuvo que extender a solo-icono, §10.5—. El check sigue
   disponible en icono + etiqueta.
5. **Densidad opt-in, no por defecto.** El kit la publica como propiedad del
   componente; aquí es un modificador para no bajar el target de 48 sin querer.
6. **`--wrap` y `--equidistant` no están en el kit.** Siguen siendo
   modificadores del paquete: el kit no permite envolver y describe el ancho
   como contenedor / segmentos, que es justo lo que hace `--equidistant` opt-in.
7. **`align-items: stretch` en el grupo.** El kit centra; el paquete estira para
   que todas las celdas de una fila midan lo mismo cuando una etiqueta parte en
   dos líneas, sin cambiar alturas a 100 %.
8. **`ds-docs/segmented-button.md` queda desactualizado** (dice «densidad no
   implementada», icono 24 en solo-icono y «los separadores desaparecen junto al
   seleccionado»). El alcance de este commit son el CSS, el preview y este
   informe; la página de docs se actualiza en una pasada aparte, como en
   `button-group`.

## 8. Archivos

| Archivo | Cambio |
|---|---|
| `design-system/src/components/segmented-button.css` | densidad 0 · −1 · −2 · −3; icono solo-icono a 18; uniones junto al seleccionado visibles; borde deshabilitado con `on-surface`; comentarios. En la re-verificación (§10.5): anillo interior de `forced-colors` para toda configuración sin check |
| `design-system/preview/segmented-button.html` | sección de densidad (4 pasos + 5 segmentos solo-icono); notas y contrato con las cifras nuevas |
| `ds-reports/m3-kit-parity/segmented-button.md` | este informe |
| `tools/probes/segmented-button-kit.js` | probe de la matriz del set (fuera del paquete) |
| `tools/probes/segmented-button-states.js` | setup de `cdp-states`: estados, colores forzados, puntero grueso y AX |
| `tools/probes/segmented-button-forced.js` | colores de sistema con `ax-runner` |
| `tools/probes/segmented-button-fit.js` | RTL, 200 % y `--wrap` a 320 |
| `tools/probes/segmented-button-adv.js` | re-verificación: densidades, hit-test, uniones y anillo |
| `tools/probes/segmented-button-states-adv.js` | re-verificación: `cdp-states` sobre seleccionado, −3 y claro |
| `tools/probes/segmented-button-adv-hc.js` | re-verificación: `forced-colors` y movimiento reducido |
| `tools/probes/overflow-adv.js` | re-verificación: 320 en los cuatro previews |
| `tools/probes/segmented-button-boxes.js` | re-verificación: cajas de los grupos para el escaneo de píxeles |

## 9. Cómo re-verificar

```powershell
$n = "C:\Program Files\nodejs\node.exe"
.\tools\ds-probe.ps1 -Page preview/segmented-button.html -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\segmented-button-kit.js
.\tools\ds-probe.ps1 -Page preview/segmented-button.html -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\segmented-button-kit.js
.\tools\ds-probe.ps1 -Page preview/segmented-button.html -Width 320 -Height 800 -Mode json -Local
& $n tools\css-audit.js (Resolve-Path design-system).Path
& $n tools\motion-audit.js (Resolve-Path design-system).Path

# estados reales, colores forzados y árbol de accesibilidad
& $n tools\serve.js (Resolve-Path design-system).Path 8797     # en otra consola
& $n tools\cdp-states.js --url http://127.0.0.1:8797/preview/segmented-button.html --setup tools\probes\segmented-button-states.js
& $n tools\ax-runner.js --url http://127.0.0.1:8797/preview/segmented-button.html --media forced-colors:active --eval tools\probes\segmented-button-forced.js
```

Esperado: `checks 1379 / failures 0 / console []` a 1280 y a 320; `overflow 0`
en las cuatro páginas; `css-audit` sin problemas y `motion-audit` sin cambios
respecto a la base; AX con `role=group` en el grupo y `pressed=true|false` en
los segmentos; y en colores forzados `Canvas`, `CanvasText`, `Highlight`,
`HighlightText` y `GrayText` con los radios intactos.

## 10. Re-verificación adversaria

Ataqué `aa6ace6` con medición propia, no con el probe del autor: barrido de
0,25 px con `elementFromPoint` sobre la línea media de seis grupos, escaneo de
píxeles sobre una captura a 1280 × 4200 (`System.Drawing`, `deviceScaleFactor
1`), pseudo-clases forzadas con `CSS.forcePseudoState`, `forced-colors` y
`prefers-reduced-motion` emulados, y las 4 densidades con etiqueta de hasta
cuatro líneas.

**Veredicto: «paridad alta» se sostiene.** Ningún P1 y **ningún número de
geometría, unión o target cambia**. Hay un P2 real de accesibilidad en colores
forzados —el anillo interior de selección no llegaba a solo-icono—, corregido
aquí; tres imprecisiones de redacción, también corregidas; y seis ataques
descartados con medición.

Probes nuevos (fuera del paquete): `tools/probes/segmented-button-adv.js`
(densidades, ajuste del texto, hit-test, uniones, cero seleccionados, anillo),
`segmented-button-states-adv.js` (`cdp-states`: foco forzado, hover, pulsado,
contraste y AX), `segmented-button-adv-hc.js` (`forced-colors` y movimiento
reducido con las transiciones asentadas) y `overflow-adv.js` (320 en las cuatro
páginas).

### 10.1 Densidad: los doce números del kit, y el texto a −3

| `Density` | Alto | Grupo | Target | Radio del extremo | Línea / etiqueta | Holgura arriba+abajo | Recorte |
|---|---:|---:|---:|---|---:|---:|---|
| 0 | **40** | 48 | **48** | 20 / 0 / 0 / 20 | 20 / 20 | 9 + 9 | 0 |
| −1 | **36** | 44 | **44** | 18 / 0 / 0 / 18 | 20 / 20 | 7 + 7 | 0 |
| −2 | **32** | 40 | **40** | 16 / 0 / 0 / 16 | 20 / 20 | 5 + 5 | 0 |
| −3 | **28** | 36 | **36** | 14 / 0 / 0 / 14 | 20 / 20 | **3 + 3** | 0 |

El radio no se lee de la variable sino de `border-start-start-radius` /
`border-end-start-radius` computados: es exactamente alto / 2 en las cuatro, y
el cuerpo queda a 0 en las cuatro. A −3 la caja de padding mide 26 (28 − 2 de
borde) y la línea 20: **3 px libres por arriba y por abajo**, sin recorte
(`scrollHeight − clientHeight` de la etiqueta = 0, `scrollWidth − clientWidth` =
0). El padding lateral de 12 no cambia en ninguna densidad (medido 12 · 12 · 12
· 12), y el ancho del grupo es idéntico en los cuatro pasos (254,89), así que la
densidad **no** toca el ancho.

Lo que el informe no decía y conviene saber: a −3 con una etiqueta que envuelve
(el grupo cabe en 132 px) el segmento crece a 84 y el radio se queda en 14 —la
misma limitación que el 200 % de texto, ya documentada en §7.1—, y `Semana` a
−3 en el preview no envuelve porque el grupo mide lo que su contenido.

### 10.2 Solo icono: glifo, caja y área táctil real

| Caso | Glifo | Caja | Hit-test propio | Extras del `::after` |
|---|---:|---|---|---|
| d0 | **18** (`font-size` 18, caja 18 × 18) | 48 × 40 | **46,75 × 48,5** | +4,75 arriba · +3,75 abajo · +0,75 izquierda · −2 derecha |
| d−3 | **18** | 48 × 28 | **46,75 × 36,5** | los mismos |

El `::after` es real: `inset-block: -5px` sobre la caja de padding deja
exactamente alto + 8 (48 y 36). El barrido mide medio píxel de más porque
`elementFromPoint` sigue devolviendo el elemento en el píxel del borde. El −2 de
la derecha no es un agujero: el `::after` del segmento siguiente gana los 2 px
solapados, y el barrido de la línea media no deja **ningún** punto del grupo sin
segmento (0 huecos en los seis grupos). A −3 el área propia es **46 × 36**:
cumple el mínimo de 24 × 24 de WCAG 2.2 (2.5.8) y no los 44 × 44 (2.5.5, AAA)
ni los 48 recomendados por M3; es justamente lo que hace que la densidad sea
opt-in.

### 10.3 Uniones: píxeles, no `getComputedStyle`

Escaneo horizontal sobre la captura, con el color exacto a cada lado:

| Grupo | Unión | Lo que pinta |
|---|---|---|
| Ordenar por (sel. primero) | 254 y 339 | **1 px** `125,111,144` entre `secondary-container` y el fondo |
| Filtrar por estado (dos sel.) | 251 y 339 | **1 px** de `outline` entre dos rellenos `29,41,23` |
| Densidad −3 | 232 y 336 | **1 px** de `outline`, sin muesca |
| Solo icono ×5 a −3 | 207 | **1 px** de `outline` |
| Cero seleccionados | 232 | **1 px** de `outline` con fondo transparente a los dos lados |
| Deshabilitado | 236 | **1 px** `65,58,74` = `on-surface` al 12 % (el kit lo deja al 10 %) |
| Deshabilitado → habilitado | 327 | **1 px** del `outline` opaco del vecino habilitado |

Ni muescas de 1 px ni dobles bordes: el `margin-inline-start: -1px` sigue
haciendo que los dos bordes caigan en la misma columna y Chrome los ajusta a la
rejilla aunque la posición sea fraccionaria (339,44 · 251,8 · 232,14). Que el
seleccionado conserve su `outline` —el cambio de este commit— es además lo que
el kit publica: el contenedor de `Selected=True`
(`I53923:36686;53923:37046`) tiene `strokeWeight: 1`, `strokeAlign: INSIDE` y el
color de `outline`, no `transparent`.

### 10.4 Selección, foco y contraste

Con `CSS.forcePseudoState` sobre el segmento **seleccionado** de densidad 0:

| Estado | Fondo | Capa | Borde | Anillo | `z-index` |
|---|---|---|---:|---|---:|
| Reposo | `secondary-container` | 0 | `outline` | — | auto |
| Hover | ídem | **0,08** | `outline` | — | auto |
| Pulsado | ídem | **0,10** | `outline` | — | auto |
| Foco | ídem | **0,10** | `outline` | **`solid 3px` `primary`, offset 2** | **1** |

El anillo no se recorta: ningún ancestro tiene `overflow` distinto de `visible`
en la cadena de los seis nodos medidos. Contraste del anillo: **10,27:1** contra
el relleno seleccionado y 13,06:1 contra el fondo en oscuro; **5,65:1** y
6,09:1 en claro. Pasa 3:1 en los cuatro pares. Al pulsar, las esquinas de fuera
bajan a 2,81 y las interiores se quedan en 0 —la muesca exige un radio interior
distinto de 0, y no lo hay—; con el foco además pulsado, 2,79.

A cero seleccionados (grupo de múltiple con los cuatro en `false`): cuatro
fondos `rgba(0,0,0,0)`, ningún hueco en el barrido y las uniones de 1 px
intactas. Árbol de accesibilidad: `role=group` con nombre, `role=button` con
nombre en cada segmento, `pressed=true|false`, `focusable=true`, y el
deshabilitado con `disabled=true` y `pressed=false`.

### 10.5 Colores forzados: el P2 que sí había

En `forced-colors: active` con las transiciones asentadas (700 ms), la selección
se leía así **antes** de esta pasada:

| Configuración | Fondo | Texto | ¿Check? | Anillo interior |
|---|---|---|---|---|
| Etiqueta | `Highlight` | `HighlightText` | no | **sí**, `inset 2px Canvas` |
| Icono + etiqueta | `Highlight` | `HighlightText` | sí | no (lo marca el check) |
| **Solo icono** | `Highlight` | `HighlightText` | **no** | **no** ← el fallo |

La regla era `[aria-pressed="true"]:not(:has(.m3-segmented-button__icon))`, que
pregunta por el **icono** cuando debería preguntar por el **check**. Solo-icono
tiene icono y no tiene check, así que quedaba fuera: su única señal era el
relleno `Highlight`, y como el borde también es `Highlight`, dos seleccionados
contiguos se fundían en un bloque sin separación. La §7.4 justificaba
precisamente no poner check en solo-icono diciendo que la señal queda «en el
relleno, la unión y (en `forced-colors`) el anillo interior»: la tercera parte
no existía. La regla es anterior a este commit; lo que el commit introduce es la
configuración solo-icono a 18 sin check y la justificación que se apoya en ella.

Corregido el predicado a `:not(:has(.m3-segmented-button__check))`, re-medido:
los dos grupos de solo icono pasan a `inset 0 0 0 2px Canvas`; los de icono +
etiqueta (con check) siguen sin anillo y los de etiqueta siguen con él. La
paleta forzada, los radios (20 · 18 · 16 · 14) y las alturas no cambian, y el
arreglo también separa dos seleccionados contiguos.

`prefers-reduced-motion: reduce`: la transición computada es 1 ms, no `none` —
la regla global de `base.css` (`transition-duration: 1ms !important`) gana a la
del componente. Sin animación perceptible, pero el informe decía «no hay
transición» y ahora dice lo que se mide.

### 10.6 Regresión: 320, 200 % y los otros previews

A 320 × 800 en `segmented-button`, `button-group`, `tabs` y `split-button`:
`scrollWidth = clientWidth = 320` y **0** de desborde de documento en las
cuatro. En `segmented-button` el grupo más ancho mide 264,78 con 272
disponibles, y el de 5 segmentos solo-icono a −3 mide 236. Los únicos elementos
que sobresalen del viewport están dentro de contenedores con scroll (`code` y la
lista de `tabs`), que es lo esperado.

200 % de texto: segmento **44**, línea 40, grupo **52** → target **52**, sin
recorte ni scroll. `--wrap` a 320: grupo 96 (dos filas de 40 + 8 de hueco + 8 de
padding), cuatro radios de 20 en cada píldora. RTL: primer hijo a la derecha con
`20/0/0/20`.

`button-group`, `tabs` y `split-button` no contienen `.m3-segmented-button` y no
se tocaron: la densidad son tres clases nuevas sobre el grupo, y ningún token
compartido cambió. `css-audit` → `PROBLEMAS: 0`; `motion-audit` → 37 archivos,
P1 0, P2 6, P3 4, con `segmented-button.css` fuera del listado, igual que antes
del commit.

### 10.7 Corregido y descartado

Corregido:

1. **P2** `src/components/segmented-button.css` — el anillo interior de
   `forced-colors` pregunta por el check y no por el icono (§10.5).
2. **P3** §5 — «18 + 12 + 12 = 44»: son **42** (y aun así el suelo de 48 da la
   caja de 48).
3. **P3** §5 — el preview no cubre 2–5 segmentos en las cuatro densidades: cubre
   3 por densidad y 5 solo-icono a −3; la matriz completa está en el probe.
4. **P3** §6.2 — «no hay transición» con movimiento reducido: son 1 ms.

Descartado, con la medición que lo descarta:

- **«El texto se recorta a −3».** 3 px de holgura por lado, `clip` 0.
- **«El target de 36 a −3 es insuficiente».** 46 × 36 propios, por encima del
  mínimo AA de 24 × 24; por debajo de 44/48, que es la desviación §7.5.
- **«Quedan muescas o dobles bordes al quitar los `transparent`».** 1 px exacto
  en las siete uniones muestreadas, incluidas las de dos seleccionados y la del
  deshabilitado.
- **«El anillo de foco no contrasta sobre `secondary-container`».** 10,27:1 en
  oscuro y 5,65:1 en claro.
- **«El segmento de 28 rompe el padding de 12».** El padding lateral es 12 en
  las cuatro densidades y el ancho del grupo no cambia.
- **«`--density-*` afecta a otros componentes».** Son tres clases sobre
  `.m3-segmented-button`; `button-group`, `tabs` y `split-button` no montan el
  componente y sus páginas siguen sin desbordar.

### 10.8 Cómo repetir esta re-verificación

```powershell
$n = "C:\Program Files\nodejs\node.exe"
.\tools\ds-probe.ps1 -Page preview/segmented-button.html -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\segmented-button-adv.js
.\tools\ds-probe.ps1 -Page preview/segmented-button.html,preview/button-group.html,preview/tabs.html,preview/split-button.html -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\overflow-adv.js

& $n tools\serve.js (Resolve-Path design-system).Path 8797     # en otra consola
& $n tools\cdp-states.js --url http://127.0.0.1:8797/preview/segmented-button.html --setup tools\probes\segmented-button-states-adv.js
& $n tools\ax-runner.js --url http://127.0.0.1:8797/preview/segmented-button.html --media forced-colors:active --eval tools\probes\segmented-button-adv-hc.js
& $n tools\ax-runner.js --url http://127.0.0.1:8797/preview/segmented-button.html --media prefers-reduced-motion:reduce --eval tools\probes\segmented-button-adv-hc.js
```

Esperado: `Densidad` 40/36/32/28 con target 48/44/40/36 y radios 20/18/16/14;
holgura 9/7/5/3; `holes: 0` en los seis barridos; anillo `solid 3px primary
offset 2` con `z-index: 1` al forzar `focus-visible`; y en colores forzados
`inset 0 0 0 2px Canvas` en las tres configuraciones **sin** check. El escaneo
de píxeles es una captura a 1280 × alto de página con `-Mode shot`, las cajas de
`segmented-button-boxes.js` y lectura de `GetPixel` sobre la línea media de cada
grupo.
