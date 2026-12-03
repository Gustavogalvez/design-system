# Chip — paridad con el Material 3 Design Kit

**Veredicto: paridad alta, con dieciséis diferencias resueltas y nueve
decisiones aceptadas.** El paquete modelaba un solo chip (filtro outlined con
selección en forma de píldora) y el kit publica **cuatro tipos, dos estilos de
contenedor, seis estados y dos configuraciones de icono**, además de un grupo.
Faltaban los
tipos sugerencia, asistencia y entrada; el estilo elevado; el padding
asimétrico del lado del icono; el avatar; el icono de cierre; la forma 8 del
seleccionado; los colores por tipo y estado del deshabilitado; y el grupo con
sus dos layouts. Todo lo anterior queda implementado y medido con la matriz del
kit, sin tocar ningún otro componente ni token global.

Las clases públicas se mantienen (`m3-chip`, `m3-chip--selected`) y el contrato
de markup de los consumidores actuales sigue valiendo. Se **añaden**
`m3-chip--suggestion`, `--assistive`, `--input`, `--elevated`,
`m3-chip__check`, `m3-chip__trailing`, `m3-chip__close`, `m3-chip__avatar`,
`m3-chip__media`, `m3-chip-group` y `m3-chip-group--scroll`. El estado
seleccionado ahora se dibuja también con `aria-pressed="true"` o
`aria-selected="true"` sin necesidad de la clase.

La **re-verificación adversaria** del mismo día confirmó la matriz y corrigió
cuatro defectos que la primera pasada no cubría: el check visible encima de la
etiqueta cuando el markup lo conserva sin seleccionar, el anillo de foco
recortado en el grupo con scroll, el glifo del avatar recortado a 200 % y el
padding vertical heredado del botón del navegador. También corrige un error
aritmético de este informe (el chip con icono crece **8**, no 18 px). Detalle en
§9.

Fecha: 2026-12-03 · Rama `parity/inputs` · Base `6a2ef9f`, árbol limpio.
Fuente: espejo `figma/material3` — página **Chips** (`55141:14174`),
`COMPONENT_SET` **Filter chip** (`53923:28270`, 96 variantes), **Suggestion
chip** (`53923:28679`, 48), **Assistive chip** (`53923:28089`, 48), **Input
chip** (`53923:27888`, 48) y **Chip groups** (`57376:5501`, 8). Consultas con
`figma-local.mjs` (`tree`, `node`) y `tools/kit-props.mjs`; los cortes de color
y opacidad se leen del frame `state-layer` y del contenedor de cada variante.
Medición: `tools/ds-probe.ps1` + `tools/probes/chip-kit.js`, Chrome local,
`deviceScaleFactor 1`, fuentes cargadas; estados reales con `cdp-keys.js`,
colores forzados y movimiento reducido con `ax-runner.js`.

## 1. Matriz del kit

Los cuatro sets suman **240 variantes** y el de grupos otras 8.

| Set | Propiedades | Variantes |
|---|---|---:|
| `Filter chip` `53923:28270` | `Style` 2 × `Configuration` 2 × `State` 6 × `Selected` 2 × `Show trailing icon` 2 | **96** |
| `Suggestion chip` `53923:28679` | `Style` 2 × `State` 6 × `Selected` 2 × `Show icon` 2 | **48** |
| `Assistive chip` `53923:28089` | `Style` 2 × `Configuration` 4 × `State` 6 | **48** |
| `Input chip` `53923:27888` | `Configuration` 3 × `State` 4 × `Selected` 2 × `Show closing icon` 2 | **48** |
| `Chip groups` `57376:5501` | `Type` 4 × `Layout` 2 | **8** |

| Propiedad | Valores |
|---|---|
| `Style` | `Outlined`, `Elevated` (el input siempre es outlined) |
| `Configuration` (filter) | `Label only`, `Label & leading icon` |
| `Configuration` (assistive) | `Label only`, `Label & icon`, `Label & favicon`, `Label & brand icon` |
| `Configuration` (input) | `Label only`, `Label & leading icon`, `Label & avatar` |
| `State` | `Enabled`, `Hovered`, `Focused`, `Pressed`, `Dragged`, `Disabled` (el input no dibuja `Pressed` ni `Disabled`) |
| `Selected` | `True`, `False` en filtro, sugerencia y entrada; la asistencia no tiene |
| Extras | `Show trailing icon` (filtro), `Show icon` (sugerencia), `Show closing icon` (entrada) |

La **selección se modela por chip**, no por grupo: el kit solo dibuja el caso de
un chip seleccionado. El paquete hace lo mismo con `aria-pressed` por botón, y
por eso sirve igual para selección única y múltiple (el consumidor decide).

## 2. Anatomía del kit, en dp

Leída del auto-layout de las 240 variantes:

| Medida | Valor del kit | Nodo |
|---|---|---|
| Alto del contenedor | **32** en las 240 | `53923:28676`, `28483`, `28845`, `28267`… |
| Radio | **8** en todos los estados, también `Selected=True` y `Pressed` | `53923:28483`, `28580` |
| Píldora del input con avatar | `cornerRadius` **30** sobre 32 de alto | `53923:28069` |
| Borde sin seleccionar | **1 px** `outline-variant`, `INSIDE` | `53923:28676` |
| Borde seleccionado | **0** (sin `strokes`) | `53923:28483` |
| Padding sin icono | **16 / 16** | `53923:28677` |
| Padding con icono líder | **8 / 16** | `53923:28662` |
| Padding con icono final | **16 / 8** | `53923:28670` |
| Padding del input sin icono | **12 / 12** | `53923:28087` |
| Input con icono | **8 / 12** | `53923:27979` |
| Input con cierre | **12 / 8** | `53923:28083` |
| Input con avatar | **4 / 12** (avatar 24 + gap 8) | `53923:28070` |
| Gap icono-etiqueta | **8** | todas |
| Icono · avatar · favicon | **18 · 24 · 18** | `53923:28485`, `28071`, `28254` |
| Etiqueta | **14 / 20**, peso **500**, tracking **0,1**, centrada | `53923:28678` |
| Capa hover · foco · pulsado · arrastrado | **8 % · 10 % · 10 % · 16 %** | `53923:28645`, `28613`, `28581`, `28549` |
| Indicador de foco | **3 px OUTSIDE**, radio 10, `secondary` | `58718:36679` |
| Deshabilitado | texto `on-surface` **38 %**, borde `on-surface` **10 %** | `53923:28518`, `28517` |
| Seleccionado deshabilitado | contenedor `on-surface-variant` **10 %**, sin borde | `53923:28303` |
| Elevado | `surface-container-low`, **level1**; hover **level2** | `53923:28673`, `28641` |
| Grupo | gap **8**, row-gap **16**, padding-block **8**, fila única con clip | `57376:5500`, `57377:5752` |

Colores por tipo:

| Tipo | Etiqueta | Icono líder | Seleccionado |
|---|---|---|---|
| Filtro | `on-surface-variant` | `primary` | `secondary-container` + `on-secondary-container` + check |
| Sugerencia | `on-surface-variant` | `primary` | `secondary-container` + `on-secondary-container`, **sin check**, icono `primary` |
| Asistencia | **`on-surface`** | `primary` | no tiene |
| Entrada | `on-surface-variant` | `primary` | `secondary-container` + `on-secondary-container`, **sin check** |

El filtro **sustituye** el icono líder por el check de 18 al seleccionar
(`53923:28465` no tiene icono líder). Sugerencia y entrada **conservan** su
icono, y por eso su `Selected=True` solo cambia el contenedor.

## 3. Diferencias encontradas

| # | Diferencia | Antes en el paquete | Kit / tokens | Severidad |
|---|---|---|---|---|
| 1 | Padding con icono líder | 8 / **8** (simétrico) | **8 / 16**: el lado del texto conserva el padding completo | **P2** |
| 2 | Icono final | No existía; se trataba como líder | 16 / **8** | **P2** |
| 3 | Chip de entrada | Sin modelo: 16 / 16 para todo | 12 / 12; con icono 8 / 12; con cierre 12 / 8 | **P2** |
| 4 | Avatar del input | Sin modelo: caja de 16,83 y chip de 8 | **24**, padding 4 / 12 y píldora | **P2** |
| 5 | Forma del seleccionado | Radio **16** (píldora) | **8**, igual que el contenedor | **P2** |
| 6 | Check del filtro | Caja de **10,8** (ancho de la ligadura) y hueco real de 15,2 | **18 × 18**, a 8 del borde y a 8 de la etiqueta | **P2** |
| 7 | Color del icono líder | Heredaba `on-surface-variant` | **`primary`** en los cuatro tipos | **P2** |
| 8 | Color de la asistencia | `on-surface-variant` | **`on-surface`** | **P2** |
| 9 | Estilo elevado | No existía | `surface-container-low` + level1, hover level2 | **P2** |
| 10 | Deshabilitado | Texto `on-surface-variant` 38 %, borde `outline-variant` 12 % | Texto `on-surface` 38 %, borde `on-surface` 10 % | **P2** |
| 11 | Seleccionado deshabilitado | `secondary-container` 12 % | `on-surface-variant` **10 %** | **P3** |
| 12 | Selección accesible | Solo la clase `--selected` dibujaba | `aria-pressed` y `aria-selected` también | **P3** |
| 13 | Icono de sugerencia/entrada seleccionados | Se teñía `on-secondary-container` | Conserva **`primary`** | **P3** |
| 14 | Padding final del seleccionado | 8 | **16** (8 solo si hay icono final) | **P3** |
| 15 | Grupo de chips | No existía | gap 8, row-gap 16, padding-block 8, fila con scroll | **P3** |
| 16 | `Show trailing icon` del filtro | No existía | Icono de 18 al final con 8 de padding | P3 (nuevo) |
| 17 | Estado `Dragged` | No existe | Capa 16 % + sombra + level2 | Decisión (§7.3) |

Lo que ya estaba bien y no se tocó: alto 32, radio 8 en reposo, borde
`outline-variant` de 1, gap 8, icono 18, `label-large` 14/20/500/0,1,
`secondary-container` / `on-secondary-container` para el seleccionado, capas
8/10/10, borde transparente (no 0) al seleccionar, target de 48 con `::after`
en puntero grueso y las salvaguardas de alto contraste y movimiento reducido.

## 4. Cambios

Solo `src/components/chip.css` y `preview/chip.html`; el informe es este
archivo. Nada de `index.css`, `tokens.css`, `colors.css`, `README.md`,
`CHANGELOG.md`, `package.json`, `preview.html` ni otro componente.

- **Tipos.** La base es el filtro. `--suggestion`, `--assistive` y `--input`
  añaden solo lo que cambia: el color de la etiqueta de asistencia y el padding
  de 12 del input. El resto (icono, gap, tipografía, estados) es común.
- **Padding del kit.** `16/16` por defecto; `:has(> .m3-icon:first-child)` pone
  8 al inicio y `:has(> .m3-chip__close / __trailing)` pone 8 al final. Por eso
  un chip con icono líder mide **8** px más que antes (79,19 → 87,19 con la
  etiqueta de prueba) y uno con icono final no cambia de ancho pero sí de
  reparto. El `padding-block` se declara en 0: antes lo aportaba el botón del
  navegador (1 px en Chrome) y el alto a 200 % dependía del motor.
- **Chasis.** `padding-block: 0` y `min-height: 32`; el texto de 20 queda
  centrado por `align-items` sin padding vertical, así el alto es 32 a tamaño
  normal y 42 a 200 % (40 de línea + 2 de borde), no 44 por el padding del UA.
- **Entrada.** `--input` baja a 12; el avatar de 24 entra con 4/12 y
  `corner-full`; el cierre aporta el 8 final. El chip del avatar conserva la
  píldora al seleccionar y al pulsar (el `:active` excluye la variante). El
  glifo de respaldo del avatar se queda en 11 px: es una imagen de 24 y, con
  `label-small` en rem, a 200 % medía 22 y recortaba dos iniciales.
- **Selección.** `--selected`, `[aria-pressed="true"]` y
  `[aria-selected="true"]` comparten regla. El radio ya no cambia: 8 en reposo,
  seleccionado y pulsado, como el kit. El borde sigue pintándose transparente
  para no mover el contenido 1 px.
- **Check.** La caja se fija en 18 × 18 (grid centrado) y el hueco de 34 se
  reserva por padding, así que el check entra con la animación de opacidad y
  escala sin empujar la etiqueta. La clase nueva es `m3-chip__check`; el markup
  anterior (icono primero sin clase) sigue funcionando por compatibilidad. El
  check **puede quedarse siempre en el DOM**: sin seleccionar se oculta
  (`visibility: hidden`, `animation: none`) y no reserva hueco, así que el
  consumidor solo cambia `aria-pressed` o la clase.
- **Colores por tipo.** El icono líder pasa a `primary`; cierre y desplegable
  heredan la tinta; la asistencia escribe `on-surface` y su capa
  `on-surface-variant`. Sugerencia y entrada conservan su icono `primary` al
  seleccionar; el filtro lo sustituye por el check.
- **Elevado.** `--elevated` (solo filtro, sugerencia y asistencia) pinta
  `surface-container-low` sin borde y con `--md-sys-elevation-level-1`; el hover
  sube a level2 con la misma variable y la sombra entra en la transición. El
  seleccionado mantiene el contenedor `secondary-container` y la sombra. El
  deshabilitado pierde la sombra y usa el relleno del 10 %.
- **Deshabilitado.** Texto al 38 % y borde al 10 % de `on-surface`; el icono
  hereda. El seleccionado deshabilitado usa `on-surface-variant` al 10 %, sin
  borde ni sombra, como el kit (no conserva `secondary-container`).
- **Grupo.** `.m3-chip-group` (flex, wrap, 8 de columna, 16 de fila, 8 arriba y
  abajo) y `--scroll` (nowrap, `overflow-x: auto`, `overscroll-behavior-x:
  contain`), con `flex: none` en los chips de la fila con scroll: sin eso el
  `flex-shrink` los dejaba en el ancho del padding y las etiquetas desaparecían
  (se vio en la captura de la primera pasada). Es lo que publican las dos
  variantes de `Layout`. La fila con scroll añade **8 inline** que el kit no
  publica: su puerto de scroll recortaba 5 px del anillo de foco del primer y
  último chip con el teclado.
- **Alto contraste.** Se añade la regla del elevado (sin ella el
  `surface-container-low` y la sombra sobrevivían a `forced-colors`), el icono
  líder pasa a `inherit` y la capa usa `currentColor`. La paleta Canvas /
  CanvasText / Highlight / HighlightText / GrayText se conserva.
- **Preview.** Reescrito por tipos: filtros con toggle real (Espacio/Enter),
  sugerencias, asistencia con favicon y logo, entrada con avatar, icono y
  cierre (borrado con clic, Suprimir y Retroceso, anuncio en `role="status"`),
  estilos, dos grupos (scroll y varias filas), estados, etiqueta larga, RTL,
  tema claro y contrato. Se corrige el grid de la página con
  `minmax(0, 1fr)`: el grupo con scroll tiene max-content de 769 y desbordaba a
  320 sin él.

## 5. Medición

### 5.1 Matriz del kit (`chip-kit.js`)

Monta en memoria las 12 configuraciones de geometría (4 tipos × etiqueta /
icono / final / avatar), la selección de filtro, sugerencia y entrada, el
estado por atributo, los tres estilos elevados, los cuatro deshabilitados, las
capas, el grupo y el contrato del preview. **178 comprobaciones.**

```
.\tools\ds-probe.ps1 -Page preview/chip.html -Width 1280 -Height 900 \
  -Mode json -Local -Eval tools\probes\chip-kit.js
  → checks 178 · failures 0 · console [] · overflow 0
.\tools\ds-probe.ps1 -Page preview/chip.html -Width 320 -Height 800 \
  -Mode json -Local -Eval tools\probes\chip-kit.js
  → checks 178 · failures 0 · console [] · overflow 0
```

Antes de los cambios, **el mismo probe daba 178 comprobaciones y 65 fallos** a
las dos anchuras (medido sobre `6a2ef9f`). Lecturas antes → después:

| Caso (etiqueta «Label») | Antes | Después |
|---|---|---|
| Filtro sin icono: padding / ancho | 16/16 · 69,19 | 16/16 · 69,19 |
| Filtro con icono: padding / ancho | 8/**8** · 79,19 | **8/16** · **87,19** |
| Filtro con icono final: padding | 8/8 | **16/8** |
| Seleccionado: radio / padding final | **16** / 8 | **8 / 16** |
| Check: caja / inset / hueco a etiqueta | 10,8 / 8 / **15,2** | **18 × 18 / 8 / 8** |
| Sugerencia seleccionada: icono | `on-secondary-container` | **`primary`**, en flujo |
| Asistencia: etiqueta | `on-surface-variant` | **`on-surface`** |
| Entrada sin icono: padding | 16/16 | **12/12** |
| Entrada con icono: padding | 8/8 | **8/12** |
| Entrada con cierre: padding | 8/8 | **12/8** |
| Entrada con avatar: padding / avatar | 16/16 · 16,83 · radio 8 | **4/12 · 24 · píldora** |
| Entrada con avatar y cierre | 8/8 · 16,83 | **4/8 · 24** |
| Icono líder (4 tipos) | `on-surface-variant` | **`primary`** |
| Deshabilitado: tinta / borde | `on-surface-variant` 38 % / `outline-variant` 12 % | **`on-surface` 38 % / `on-surface` 10 %** |
| Deshabilitado seleccionado: fondo | `secondary-container` 12 % | **`on-surface-variant` 10 %** |
| Elevado: fondo / borde / sombra | transparente / 1 px / sin sombra | **`surface-container-low` / 0 / level1** |
| `aria-pressed` / `aria-selected` | sin efecto visual | **selecciona** |
| Grupo: columna / fila / padding | no existía | **8 / 16 / 8** |
| Grupo con scroll: ancho de chip / desborde | no existía | **conserva su ancho (69,19) y desborda en horizontal** |

La etiqueta de prueba mide **37,19** con Roboto Flex y la del kit **35** con
Roboto; por eso todos los anchos salen 2,19 px por encima del kit (69,19 vs 67;
87,19 vs 85). Padding, gap y caja del icono coinciden al píxel.

### 5.2 Estados reales y teclado

Con `keys-adv.js` (copia de `cdp-keys.js` que añade Suprimir, Retroceso y
Enter; el arnés original solo mapea Tab, Espacio, flechas y PageDown):

| Comprobación | Resultado |
|---|---|
| Espacio en «Todos» | `aria-pressed=true`, clase `--selected`, check visible (ya en el DOM, oculto antes), fondo `secondary-container`, padding 34, foco conservado |
| Espacio en «Activos» | vuelve a `aria-pressed=false`, check oculto, padding 16, foco conservado |
| Retroceso / Suprimir / Enter en «Quitar Ana» | chip eliminado, foco a «Quitar Bruno», estado «Se ha quitado Ana. Quedan 2.» |
| Clic en los tres chips de entrada | 0 chips, foco al grupo, «Se ha quitado carpeta Diseño. No quedan etiquetas.» |
| Consola | `[]` en las dos pruebas |

El chip de entrada **no anida botones**: el chip entero es el botón de borrado,
con `aria-label="Quitar …"` y `aria-keyshortcuts="Delete Backspace"`. El árbol de
accesibilidad devuelve `button` con nombre «Quitar Ana», «Quitar Bruno» y
«Quitar carpeta Diseño», y el icono de cierre queda `aria-hidden`.

### 5.3 Colores forzados

`ax-runner --media forced-colors:active`:

| Caso | Fondo | Texto / borde |
|---|---|---|
| Sin seleccionar | **Canvas** | **CanvasText** |
| Seleccionado | **Highlight** | **HighlightText** |
| Elevado | **Canvas** | **CanvasText**, sin sombra |
| Deshabilitado | Canvas | **GrayText** |
| Deshabilitado seleccionado | **GrayText** | **Canvas** |

`forced-color-adjust` computa `none` en los siete casos. La regla del elevado
que faltaba se detectó en esta medición: sin ella el fondo seguía siendo
`surface-container-low` y la sombra level1 en modo de contraste.

### 5.4 Accesibilidad, 320, 200 % y RTL

| Comprobación | Resultado |
|---|---|
| Grupos | `role="group"` con nombre en filtros, sugerencias, asistencia, entrada, estilos, grupos, estados y RTL |
| Filtro seleccionado | `button`, nombre «Activos», `aria-pressed=true` |
| Check e iconos | `aria-hidden="true"`; el nombre accesible es la etiqueta |
| Entrada | `button` con nombre de acción; `role="status"` anuncia el borrado |
| 320 × 800 | `scrollWidth = clientWidth = 320`, **0** de desborde en las dos corridas |
| 200 % de texto | chip **42** de alto (40 de línea + 2 de borde, sin padding vertical del UA), padding **50/32**, gap **16**, check a **17** del borde, sin recorte ni scroll |
| RTL | check a **9** del borde derecho, cierre a **9** del izquierdo, etiqueta a **13** del derecho, padding 12/8 |

A 200 % el check sigue midiendo 18 y el hueco crece con el espacio (16), gracias
a que el hueco se reserva con `calc(var(--space-2) * 2 + 18px)` y no con un
ancho fijo de 34.

### 5.5 Auditorías

```
& $n tools\css-audit.js (Resolve-Path design-system\.worktrees\inputs).Path
  → archivos 42 · PROBLEMAS: 0
& $n tools\motion-audit.js (Resolve-Path design-system\.worktrees\inputs).Path
  → 37 archivos · P1 0 · P2 6 · P3 4 (idéntico a la base)
```

`chip.css` no aparece en las listas de propiedades sin definir ni sin usar, ni
en los hallazgos de movimiento: conserva su bloque de `forced-colors` y su
bloque propio de movimiento reducido. Con `prefers-reduced-motion: reduce` la
transición computada es **1 ms** (la regla global de `base.css` con
`!important` gana a la del componente), no `none`: el cambio no se percibe.

## 6. Desviaciones aceptadas

1. **Anillo de foco.** El kit dibuja 3 px `secondary` por fuera con radio 10; el
   paquete conserva el anillo global de `base.css` (3 px `primary`, offset 2).
   La geometría coincide (8 + 2), el color no; se mantiene por contraste y
   coherencia con el resto del paquete.
2. **Sombra del seleccionado en hover (outlined).** El kit añade level1 a
   cualquier chip seleccionado en hover (`53923:28447`, `28747`). El paquete
   solo eleva el estilo `--elevated`, donde la sombra es la seña del estilo.
   Añadirla al outlined convertiría un componente plano en flotante al pasar el
   ratón; se descarta.
3. **Estado `Dragged`.** El kit lo dibuja con capa del 16 %, sombra y level2
   (`53923:28549`). El paquete no tiene arrastre de chips; inventar un
   modificador sin interacción habría sido API muerta. Si un consumidor lo
   necesita, el patrón (capa + `--m3-chip-elevation`) ya está listo.
4. **Avatar seleccionado.** El kit cambia el avatar por una variante con check
   (`53923:27971`). El paquete no puede sustituir la imagen del consumidor:
   deja el avatar y el estado en el contenedor. Documentado en el preview.
5. **Check absoluto.** El kit lo coloca como instancia de 18 en flujo. El
   paquete lo saca del flujo para que la etiqueta se desplace con el spring al
   insertarlo; la caja final es la misma (18 × 18, inset 8, hueco 8) y el
   beneficio es no romper el vecino en un fotograma.
6. **El chip de entrada entero borra.** Un botón dentro de un botón no es HTML
   válido. El chip es el botón, con nombre de acción, y el preview demuestra
   `Delete`/`Backspace`. Si se necesita un objetivo separado para la X, el
   consumidor puede montar un contenedor con dos botones y la clase
   `m3-chip__close`; el CSS ya reserva el hueco.
7. **Píldora con `corner-full` (999) y no 30.** Sobre 32 de alto las dos son la
   misma silueta; 999 sigue siendo píldora si la etiqueta crece a 200 %. El kit
   publica 30 porque el avatar es una instancia redondeada, no un token.
8. **`aria-selected` como extra.** El kit no lo distingue de `aria-pressed`; se
   acepta porque hay consumidores que usan semántica de pestañas. No se usa
   `:checked`: el contrato es un `<button>` y un checkbox oculto perdería el
   anillo de foco visible.
9. **Etiqueta 2,19 px más ancha.** Roboto Flex frente a Roboto del kit. No se
   toca la tipografía: es un token global y la campaña no los reescribe.

## 7. Archivos

| Archivo | Cambio |
|---|---|
| `design-system/src/components/chip.css` | tipos, estilos, padding del kit, avatar, icono final, check 18, colores por tipo y estado, elevado, deshabilitado, grupo, `forced-colors` del elevado, `padding-block: 0`, check oculto sin seleccionar, avatar a 11 px, 8 inline en `--scroll` y comentarios |
| `design-system/preview/chip.html` | reescrito por tipos y estilos; toggle de filtros con el check siempre en el DOM, entrada con borrado por teclado, grupos, estados, RTL, claro y contrato; grid `minmax(0, 1fr)` |
| `ds-reports/m3-kit-parity/chip.md` | este informe, con la re-verificación adversaria en §9 |
| `tools/probes/chip-kit.js` | probe de la matriz de los cuatro sets (fuera del paquete) |
| `tools/probes/chip-adv*.js`, `tools/keys-adv.js` | sondas adversarias independientes (fuera del paquete) |

## 8. Cómo re-verificar

```powershell
$n = "C:\Program Files\nodejs\node.exe"
.\tools\ds-probe.ps1 -Page preview/chip.html -Repo design-system\.worktrees\inputs -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\chip-kit.js
.\tools\ds-probe.ps1 -Page preview/chip.html -Repo design-system\.worktrees\inputs -Width 320 -Height 800 -Mode json -Local
.\tools\ds-probe.ps1 -Page preview/chip.html -Repo design-system\.worktrees\inputs -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\chip-kit.js
& $n tools\css-audit.js (Resolve-Path design-system\.worktrees\inputs).Path
& $n tools\motion-audit.js (Resolve-Path design-system\.worktrees\inputs).Path

# estados reales, colores forzados y árbol de accesibilidad
& $n tools\serve.js (Resolve-Path design-system\.worktrees\inputs).Path 8797   # en otra consola
& $n tools\cdp-keys.js --url http://127.0.0.1:8797/preview/chip.html --setup <setup.js> --keys Space --after <after.js>
& $n tools\ax-runner.js --url http://127.0.0.1:8797/preview/chip.html --media forced-colors:active --eval <forced.js>
& $n tools\ax-runner.js --url http://127.0.0.1:8797/preview/chip.html --ax
```

Esperado: `checks 178 / failures 0 / console []` a 1280 y a 320; `overflow 0`;
`css-audit` sin problemas; `motion-audit` sin cambios respecto a la base (37
archivos, P1 0, P2 6, P3 4); en colores forzados Canvas / CanvasText /
Highlight / HighlightText / GrayText con el elevado en Canvas y sin sombra; y en
el árbol de accesibilidad `button` con nombre en los 50 chips, incluidos los de
entrada («Quitar …»).

## 9. Re-verificación adversaria

Sondas propias, sin reutilizar `chip-kit.js`: `chip-adv.js` (geometría,
selección, deshabilitado, elevado, contraste, grupo, RTL, contrato),
`chip-adv-200.js` (200 %), `chip-adv-hover.js` (hover forzado por CDP),
`chip-adv-forced.js` (colores forzados), `chip-adv-regression.js` (preview.html
y toolbar.html antes/después) y `keys-adv.js` (copia de `cdp-keys.js` con
Suprimir, Retroceso y Enter). Todo fuera del paquete, en `tools/`.

### 9.1 Veredicto adversario

**Paridad alta confirmada. P1: 0. P2: 2, ambos corregidos.** La matriz del kit
se reproduce al píxel en las 12 configuraciones de geometría (padding 16/16,
8/16, 16/8, 12/12, 8/12, 12/8, 4/12, 4/8; icono 18; avatar 24; gap 8; alto 32;
radio 8; borde 1). Los cuatro tipos, los estados, el elevado, el grupo, RTL y
los colores forzados quedan medidos. Quedan tres P3 de criterio (contraste del
borde, `aria-only` sin check y avatar en alto contraste) y dos P3 corregidos
(glifo del avatar a 200 % y padding vertical del navegador).

### 9.2 Defectos medidos y corregidos

| # | Sev. | Síntoma (medición) | Corrección |
|---|---|---|---|
| 1 | **P2** | Chip con `m3-chip__check` en el DOM y **sin** seleccionar: el check seguía visible, `padding-inline-start` 8 y `gap` **−18**; el glifo caía encima de la etiqueta. El consumidor que solo cambia `aria-pressed` (lo que el informe anuncia) rompía el chip al desmarcar. | Regla de inactivo: `visibility: hidden`, `opacity: 0`, `animation: none`; el hueco de 34 solo con selección y el padding vuelve a 16/16 (69,19 de ancho, igual que sin check). El preview deja el check siempre en el DOM y solo alterna `aria-pressed`. |
| 2 | **P2** | Grupo `--scroll`: el anillo de foco (3 + offset 2) se recortaba **5 px** en el primer chip (`clippedLeft = −5`). | `padding-inline: 8` en `--scroll` (el kit no lo publica); `clippedLeft = 3`. |
| 3 | P3 | Avatar con dos iniciales a 200 %: glifo de 22 px, `scrollWidth` **26 > 24**, recorte de 1.4.4. | Glifo de respaldo fijo en 11 px (el avatar es una imagen de 24); a 200 % mide 24/24 sin recorte. |
| 4 | P3 | `padding-block` computaba **1/1** (UA del botón); a 200 % el alto era 44 por ese padding, no por el texto. | `padding-block: 0`; 32 a tamaño normal, **42** a 200 % (40 de línea + 2 de borde). |
| 5 | P3 | `aria-pressed` sin check en el DOM: contenedor seleccionado pero **sin check** y 16 de padding (69,19 frente a 85 del kit con etiqueta de 35). | No se puede crear la ligadura desde CSS sin pisar el `::before` de la capa ni el `::after` del target. Se documenta: el check es markup; ahora puede quedarse siempre y el CSS lo gobierna. |
| 6 | P3 | Borde `outline-variant` contra superficie: **2,10** (oscuro) y **1,92** (claro), por debajo de 3:1. | Token heredado y idéntico al del kit; no se toca en esta campaña. El texto sí pasa: 8,43 / 15,44 / 6,04 / 8,08 en oscuro y 5,79 / 6,11 / 5,79 en claro. |
| 7 | P3 | El informe decía «18 px más» con las cifras 79,19 → 87,19, que son **8**. | Corregido en §4. |

Observaciones aceptadas: el avatar conserva sus colores M3 en `forced-colors`
(`forced-color-adjust: none` desactiva el ajuste del subárbol; es decorativo,
`aria-hidden`, y su texto mantiene 6:1); `aria-selected` en un `<button>` solo es
válido si el consumidor usa semántica de pestañas.

### 9.3 Evidencia

```
chip-adv.js        1280 y 320 → 119 checks · 0 failures · console []
chip-adv-200.js    320        →  15 checks · 0 failures
                   42 de alto · padding 50/32 · check 18 a 17 del borde · gap 16
                   avatar 24 sin recorte · página 320/320
chip-kit.js        1280 y 320 → 178 checks · 0 failures
css-audit          42 archivos · PROBLEMAS: 0
motion-audit       37 archivos · P1 0 · P2 6 · P3 4 (idéntico a 6a2ef9f)
```

Estados reales con `keys-adv.js`: Espacio y Enter marcan «Todos» (aria-pressed,
clase, check visible, padding 34, foco conservado) y desmarcan «Activos» (check
oculto, padding 16); Suprimir, Retroceso y Enter quitan «Ana» y enfocan
«Bruno» con «Se ha quitado Ana. Quedan 2.»; el clic quita igual; al quitar el
último chip el foco va al grupo y el estado dice «No quedan etiquetas»; el orden
de tabulación es Ana → Bruno → Diseño → siguiente sección (el `tabindex="-1"`
del grupo no entra). El árbol de accesibilidad da `button` con nombre en los 50
chips, incluidos «Quitar Ana», «Quitar Bruno» y «Quitar carpeta Diseño».

Colores forzados: sin seleccionar Canvas/CanvasText; seleccionado
Highlight/HighlightText; elevado Canvas/CanvasText **sin sombra**; deshabilitado
Canvas/GrayText; deshabilitado seleccionado GrayText/Canvas; `forced-color-adjust:
none` en los cinco y el anillo de foco en Highlight. Hover del elevado forzado
por CDP: sombra **level2** y capa del 8 %, fondo sin cambiar.

Regresión: en `preview.html` los tres chips crecen 8 px (108,31 → 116,31;
121,91 → 129,91; 89,22 → 97,22), el icono líder pasa a `primary` y el
seleccionado a radio 8, todo consecuencia del kit; `preview.html` ya desbordaba
a 320 en la base (columna de 504, `scrollWidth` 528) y sigue igual, así que no
hay desborde nuevo. El chip de `toolbar.html` («Lápiz», sin icono) queda idéntico
(68,48 × 32, 16/16) y la página sigue en 320/320.

### 9.4 Cómo repetir la re-verificación

```powershell
.\tools\ds-probe.ps1 -Page preview/chip.html -Repo design-system\.worktrees\inputs -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\chip-adv.js
.\tools\ds-probe.ps1 -Page preview/chip.html -Repo design-system\.worktrees\inputs -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\chip-adv.js
.\tools\ds-probe.ps1 -Page preview/chip.html -Repo design-system\.worktrees\inputs -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\chip-adv-200.js
.\tools\ds-probe.ps1 -Page preview.html,preview/toolbar.html -Repo design-system\.worktrees\inputs -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\chip-adv-regression.js
# con tools\serve.js en 8797:
& $n tools\keys-adv.js --url http://127.0.0.1:8797/preview/chip.html --setup tools\probes\chip-adv-keys-ana.js --keys Delete --after tools\probes\chip-adv-keys-after.js
& $n tools\adv-run.js --url http://127.0.0.1:8797/preview/chip.html --media "forced-colors=active" --eval tools\probes\chip-adv-forced.js
& $n tools\adv-run.js --url http://127.0.0.1:8797/preview/chip.html --force ".m3-chip--elevated:hover" --eval tools\probes\chip-adv-hover.js
```
