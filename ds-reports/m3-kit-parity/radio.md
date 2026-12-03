# Radio button — paridad con el Material 3 Design Kit

**Veredicto: paridad alta. La geometría ya coincidía al dp —target 48, capa 40,
icono 20, anillo 2, punto 10— y lo que se separaba era el color de los estados:
el anillo sin seleccionar no subía a `on-surface` en hover, foco y pulsado, y la
capa de estado seguía a `currentColor`, así que se quedaba en
`on-surface-variant` y no hacía el intercambio del pulsado que sí hace el kit
(primary sin marcar, on-surface marcado). Corregido con una variable privada
para la capa y tres reglas de énfasis; el resto de lo que se aparta del kit son
decisiones de sistema ya documentadas (§6).**

No se tocó ningún otro componente. La clase pública, el contrato de markup (el
`<input type="radio">` nativo como hermano del `<label>`) y el foco del grupo con
flechas no cambian.

Fecha: 2026-12-03 · Rama `parity/inputs` · Base `f328f47` ·
Re-verificación adversaria: §9.
Fuente: espejo `figma/material3` — página **Radio button** (`55141:14253`),
`COMPONENT_SET` **Radio buttons** (`51739:4608`) y sus 10 componentes; el
`Header` de la página (`52040:21709`) no modela etiqueta. Los cortes de color y
opacidad se leen del nodo `state-layer`, del `container` y del vector `icon`; la
geometría del glifo, del vector dentro de la instancia de 24.

## 1. Matriz del kit

Dos ejes, **10 variantes**:

| Propiedad | Valores | Variantes |
|---|---|---:|
| `Selected` | `True` · `False` | 2 |
| `State` | `Enabled` · `Hovered` · `Focused` · `Pressed` · `Disabled` | 5 |
| Total | | **10** |

Hay además una propiedad booleana `Show focus indicator` (por defecto `false`)
que enciende la instancia del anillo en las dos variantes `Focused`. El kit no
modela el estado de error ni la etiqueta.

## 2. Anatomía del kit, en dp

| Medida | Valor del kit | Nodo |
|---|---|---|
| Control (target) | **48 × 48**, con la capa de 40 centrada | `51739:4609` |
| `container` | **40 × 40**, radio completo | `51740:4720` |
| `state-layer` | **40 × 40**, padding 8 | `51740:4710` |
| `icon` (instancia) | **24**, con el vector centrado | `51739:4612` |
| Vector del icono | **20 × 20**: anillo **2**, hueco **3**, punto **10** | `54616:25474` |
| Sin seleccionar | anillo `on-surface-variant` (`#49454F`) | `51739:4624` |
| Seleccionado | anillo y punto `primary` (`#6750A4`) | `51739:4612` |
| Hover · Foco · Pulsado (sin marcar) | anillo sube a `on-surface` (`#1D1B20`) | `4632` · `4640` · `4648` |
| Capa de estado | **8 % · 10 % · 10 %** (opacidad del relleno del `state-layer`) | `4711` · `4712` · `4713` |
| Capa al marcar | `primary` en hover y foco | `4628` · `4636` |
| Capa al pulsar | sin marcar **`primary`**; marcado **`on-surface`** | `4716` · `4713` |
| Deshabilitado | icono `on-surface` con **opacidad 0,38**, sin capa | `4613` · `4617` |
| Focus indicator | instancia **44 × 44**, trazo **3** `OUTSIDE`, radio completo, `secondary` | `58730:36909` |
| Transición | `SMART_ANIMATE` **200 ms**, bezier `(.2, 0, 0, 1)` | `51739:4609` |

El glifo del kit es el de Material Symbols a tamaño 20 pero **sin escalar**: el
vector mide 20 × 20 dentro de un icono de 24, así que el anillo conserva su
grosor de 2 y el punto sus 10 (a 20 px de caja, escalado, darían 1,67 y 8,33).
De ahí que el paquete, que dibuja el icono con CSS, ya midiera igual.

## 3. Diferencias encontradas

| # | Diferencia | Antes en el paquete | Kit | Severidad |
|---|---|---|---|---|
| 1 | Anillo sin seleccionar en hover, foco y pulsado | Se quedaba en `on-surface-variant` | Sube a `on-surface` | **P2**, corregido |
| 2 | Color de la capa sin seleccionar | `on-surface-variant` al 8 / 10 % (seguía a `currentColor`) | `on-surface` al 8 / 10 % | **P2**, corregido |
| 3 | Swap del pulsado | Marcado: capa `primary`; sin marcar: capa `on-surface-variant` | Marcado: capa `on-surface`; sin marcar: capa `primary` | **P2**, corregido |
| 4 | Anillo de foco | 3 px `primary` con offset 2 sobre el icono: **30** de exterior | Círculo de **44** + trazo 3 exterior (`secondary`) | P3, decisión (§6.1) |
| 5 | Etiqueta | `body-large` 16/24 | El kit no modela etiqueta | Decisión (§6.2) |
| 6 | Curva de movimiento | `effects-fast` 150 ms en color y opacidad | `SMART_ANIMATE` 200 ms `(.2, 0, 0, 1)` | Decisión (§6.3) |
| 7 | Error | Anillo, punto y capa en `error` | El kit no tiene variantes de error | Extensión (§6.4) |
| 8 | Error en fila suelta | Con `m3-radio-group--error` en la propia fila (sin `fieldset`), hover, foco y pulsado ganaban: anillo a `on-surface` y capa al swap | `error` en los cinco estados, también con la clase en la fila | **P2**, corregido (§9) |
| 9 | Capa de estado en alto contraste | Se forzaba a `Canvas`, invisible | `CanvasText` al 8 / 10 %, como Checkbox y Switch | **P2**, corregido (§9) |

Lo que ya estaba bien y no se tocó: target 48, capa de 40 centrada, icono de 20
con anillo de 2 y punto de 10 (idénticos al vector de 20 del kit), anillo
`on-surface-variant` en reposo, anillo y punto `primary` al marcar, capas 8 / 10
/ 10, punto visible solo al marcar, 38 % de `on-surface` en deshabilitado, capa
sin relleno en deshabilitado, `prefers-reduced-motion` y `forced-colors`, y el
grupo con `fieldset` + `legend` sin JS.

## 4. Cambios

Solo `src/components/radio.css` y `preview/radio.html`.

- **La capa de estado deja `currentColor`.** El control define
  `--_m3-radio-state-color: on-surface` y su `::before` la usa como `background`;
  así el anillo sin seleccionar puede seguir en `on-surface-variant` mientras la
  capa ya va en `on-surface`, como en el kit. Al marcar la capa pasa a `primary`.
- **Énfasis del anillo sin seleccionar.** En hover, foco y pulsado el control
  sube a `on-surface` (`md.comp.radio-button.unselected.*.icon.color`). El error
  conserva `error` en los cinco estados: el guard mira la fila
  (`.m3-radio:where(:not(.m3-radio-group--error *))`), así que una fila suelta,
  sin `fieldset`, sigue teniendo su énfasis.
- **Swap del pulsado.** Sin marcar la capa pasa a `primary`; marcada, a
  `on-surface` (mismo intercambio que Checkbox y que los tokens
  `md.comp.radio-button.*.pressed.state-layer.color`). El error no se toca: su
  regla, que va después, mantiene `error` en anillo, punto y capa.
- **La capa interpola su color.** `::before` añade
  `background-color var(--md-sys-motion-effects-fast)` junto a la opacidad, para
  que el swap del pulsado no salte; el bloque de movimiento reducido ya apagaba
  esa transición.
- **Comentarios** de cabecera y de cada bloque con las cifras y los nombres de
  token del kit.
- **Preview**: la nota del primer grupo explica la subida del anillo; la de
  error, que la capa también va en `error`; y una sección nueva,
  «Anatomía y medidas», con una ficha de 48 / 40 / 20 / 2 / 10 y el reparto de
  colores por estado.

Ninguna regla existente se movió de orden salvo las de estado, que se agruparon
en el mismo bloque; no se reformateó nada más y las clases públicas son las
mismas. No aparecen colores literales: todo son tokens (`on-surface`,
`on-surface-variant`, `primary`, `error`).

## 5. Medición

### 5.1 Matriz del kit (`radio-kit.js`)

2 seleccionados × 5 estados + 2 de error = **12 casos** montados en memoria,
más el barrido de las 19 filas del preview, el foco, el grupo, una fila suelta,
RTL y el desborde. `hover` y `pulsado` se miden sobre una copia del CSS con las
seudoclases trocadas por clases `m3-force-*` (misma especificidad) y con la
condición `(hover: hover)` abierta solo para medir; el error, además, en los
cinco estados.

```
.\tools\ds-probe.ps1 -Page preview/radio.html -Width 1280 -Height 900 `
  -Mode json -Local -Eval tools\probes\radio-kit.js
  → checks 385 · failures 0 · console [] · docOverflowX 0
.\tools\ds-probe.ps1 -Page preview/radio.html -Width 320 -Height 800 `
  -Mode json -Local -Eval tools\probes\radio-kit.js
  → checks 385 · failures 0 · console [] · docOverflowX 0 · wide 0
```

Antes del cambio, el mismo probe daba **385 comprobaciones y 12 fallos**, todos
de color: el anillo y el punto sin seleccionar en hover, foco y pulsado
(`#B4A5C8` en vez de `#EFE0FF`), la capa sin marcar en los tres estados, la capa
del marcado pulsado (primary en vez de on-surface) y la fila suelta en hover.
Aritmética y geometría ya pasaban.

| Caso | Antes | Después |
|---|---|---|
| Control / capa / icono | 48 / 40 / 20 | 48 / 40 / 20 |
| Anillo: caja / trazo | 20 × 20 · 2 | 20 × 20 · 2 |
| Punto | 10 × 10, centrado | 10 × 10, centrado |
| Anillo sin marcar (reposo → hover → pulsado) | `on-surface-variant` → `on-surface-variant` | `on-surface-variant` → **`on-surface`** |
| Capa sin marcar (8 % → 10 % → 10 %) | `on-surface-variant` | **`on-surface`**, y **`primary`** al pulsar |
| Capa marcada (8 % → 10 % → 10 %) | `primary` | `primary`, y **`on-surface`** al pulsar |
| Anillo y punto marcados | `primary` | `primary` |
| Deshabilitado | 38 % de `on-surface`, sin capa | 38 % de `on-surface`, sin capa |
| Error (5 estados) | `error` en anillo, punto y capa | `error` en anillo, punto y capa |
| Etiqueta | 16/24 `on-surface` | 16/24 `on-surface` |

### 5.2 Estados reales (`cdp-states.js`)

Con `CSS.forcePseudoState` sobre las filas y los `input` del preview:

| Nodo | Reposo | Hover | Pulsado | Foco (`focus-visible`) |
|---|---|---|---|---|
| Seleccionado | capa 0 · anillo y punto `primary` | capa **0,08** `primary` | capa **0,10** `on-surface` | capa **0,10** · anillo 3 px `primary` offset 2 |
| Sin marcar | capa 0 · anillo `on-surface-variant` | capa **0,08** `on-surface` · anillo **`on-surface`** | capa **0,10** `primary` · anillo **`on-surface`** | capa **0,10** `on-surface` · anillo **`on-surface`** + anillo de foco |
| Error sin marcar | capa 0 · `error` | 0,08 `error` · anillo `error` | 0,10 `error` · anillo `error` | 0,10 `error` + anillo de foco 3 px `primary` |
| Deshabilitado | sin capa · 38 % · sin foco | sin capa | sin capa | no enfoca (ni `focus-visible` forzado) |

### 5.3 Colores forzados y puntero grueso

`forced-colors: active` sobre las seis filas medidas:

| Caso | Anillo | Punto | Capa |
|---|---|---|---|
| Sin marcar | `CanvasText` | — | `CanvasText` |
| Seleccionado | `Highlight` | `Highlight` | `CanvasText` |
| Error sin marcar | `CanvasText` | — | `CanvasText` |
| Deshabilitado | `GrayText` | `GrayText` | sin capa |

La capa se fuerza a `CanvasText` en el bloque de alto contraste (ver §9): sin
eso el navegador la pinta con `Canvas` y el hover y el pulsado desaparecen.
`getComputedStyle` sigue devolviendo `rgb(0, 0, 0)` para ese fondo porque
resuelve `CanvasText` con la paleta normal; el píxel medido es el que manda
(`rgb(20, 20, 20)` al 8 % y `rgb(26, 26, 26)` al 10 % sobre `Canvas`).

Con `Emulation.setTouchEmulationEnabled` los siete nodos mantienen 48 de alto
(las de error crecen a 62,66 por el mensaje) y el hover no se queda pegado.

### 5.4 Teclado y accesibilidad

Teclado real (`cdp-keys.js`), foco en el radio marcado del primer grupo:

| Secuencia | Resultado |
|---|---|
| `↓` `↓` | «Igual que el sistema» marcado y enfocado |
| `↑` | «Igual que el sistema» (salto del primero al último) |

Árbol de accesibilidad (`Accessibility.getPartialAXTree`):

| Nodo | `role` | Nombre | Estado |
|---|---|---|---|
| `fieldset.m3-radio-group` | `group` | «Tema de la interfaz» | — |
| Radio marcado | `radio` | «Claro» | `checked=true`, `focusable` |
| Radio de error | `radio` | «Estándar» | **`invalid=true`**, `describedby=pv-envio-error` |
| Radio deshabilitado | `radio` | «Claro» | **`disabled=true`** |

El grupo es nativo: `fieldset` + `legend` dan el nombre y el navegador resuelve
la exclusividad y las flechas, sin `role="radiogroup"` ni roving tabindex. Cada
`input` lleva su `<label for>` con el texto visible como nombre accesible; el
control es decorativo (`aria-hidden`). El foco visible combina anillo de 3 px y
capa al 10 %; la selección combina forma (punto) y color.

### 5.5 320 y RTL

`0` de desborde horizontal a 320 × 800 (`scrollWidth = clientWidth`), sin
elementos fuera del viewport (`wide` vacío). Ninguna fila recorta
(`scrollWidth/Height − clientWidth/Height = 0`), tampoco las de texto al 200 %,
que miden 96 de alto y conservan icono, capa y punto en dp.

RTL montado en memoria con `dir="rtl"`: el control queda a **0** del borde
derecho, el texto a su izquierda y el punto centrado (0). No hay reglas RTL
propias: todo el layout es lógico (`flex` + `margin: auto`).

### 5.6 Auditorías

```
& $n tools/css-audit.js (Resolve-Path design-system).Path
  → PROBLEMAS: 0
& $n tools/motion-audit.js (Resolve-Path design-system).Path
  → 37 archivos · P1 0 · P2 4 · P3 4 (idéntico a la base; radio.css no aparece)
```

## 6. Desviaciones aceptadas

1. **Anillo de foco de 3 px `primary` sobre el icono.** El kit dibuja un círculo
   de 44 con trazo 3 `secondary` alrededor de la capa de 40 (y lo deja apagado
   por defecto con `Show focus indicator`). El paquete usa el anillo global de
   `base.css` —3 px, `primary`, offset 2— en Checkbox, Radio y Switch: es una
   decisión de sistema anterior a este commit, ya documentada en
   `checkbox.md` §6.2, con 6,0:1 de contraste contra `surface` en claro y 13:1
   en oscuro. Cambiarla solo aquí dejaría a los tres controles de selección con
   dos lenguajes de foco, y `base.css` no entra en este cambio.
2. **La etiqueta no está en el kit.** Se mantiene `body-large` 16/24 con
   `letter-spacing` 0,5 px y `on-surface` en todos los estados; el texto arranca
   en el borde del target de 48, a 4 dp de la capa de 40 (Compose usa 16 desde el
   target; el kit no publica la medida).
3. **Curva de movimiento.** El kit anima el cambio de variante con 200 ms y
   `(.2, 0, 0, 1)`; el paquete usa `effects-fast` (150 ms) para el color del
   control y la capa, y `spatial-fast` (350 ms) para la entrada del punto. Es la
   curva común del paquete y `motion-audit` no marca nada nuevo.
4. **El error es una extensión.** M3 no define estado de error para radio
   buttons; el paquete lo implementa con el rol `error`, el apoyo en `error` y
   `aria-invalid` + `aria-describedby`. El kit no tiene variantes con las que
   contrastarlo, así que se mantiene tal cual, y el error gana al énfasis de
   hover, foco y pulsado en los cinco estados.
5. **El deshabilitado mezcla alfa en vez de opacidad.** El kit aplica 0,38 al
   icono; el paquete usa `color-mix(in oklab, on-surface 38%, transparent)` sobre
   el control, el mismo patrón que Checkbox y Switch, para que el deshabilitado
   conserve el fondo real (`surface-container`, tarjeta, sheet).

## 7. Archivos

| Archivo | Cambio |
|---|---|
| `design-system/src/components/radio.css` | capa con color propio (`--_m3-radio-state-color`), énfasis del anillo sin marcar, swap del pulsado, transición del relleno de la capa, comentarios |
| `design-system/preview/radio.html` | notas de estado del primer grupo y del error; sección «Anatomía y medidas» con las cifras del kit |
| `ds-reports/m3-kit-parity/radio.md` | este informe |
| `tools/probes/radio-kit.js` | probe de la matriz del set (fuera del paquete) |
| `tools/probes/radio-states.js` | setup de `cdp-states`: estados reales, colores forzados, puntero grueso y AX |
| `tools/probes/radio-keys.js`, `radio-keys-after.js` | teclado del grupo con `cdp-keys` |

## 8. Cómo re-verificar

Desde la raíz del workspace (`Proyecto predeterminado`), que es donde vive
`tools/`; `-Repo` apunta al worktree.

```powershell
$n = "C:\Program Files\nodejs\node.exe"
.\tools\ds-probe.ps1 -Page preview/radio.html -Repo design-system\.worktrees\inputs -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\radio-kit.js
.\tools\ds-probe.ps1 -Page preview/radio.html -Repo design-system\.worktrees\inputs -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\radio-kit.js
& $n tools\css-audit.js (Resolve-Path design-system\.worktrees\inputs).Path
& $n tools\motion-audit.js (Resolve-Path design-system\.worktrees\inputs).Path

# estados reales, colores forzados, puntero grueso y AX (servidor propio)
& $n tools\serve.js (Resolve-Path design-system\.worktrees\inputs).Path 8347
& $n tools\cdp-states.js --url http://127.0.0.1:8347/preview/radio.html --width 1280 --height 900 --setup tools\probes\radio-states.js
& $n tools\cdp-keys.js --url http://127.0.0.1:8347/preview/radio.html --width 1280 --height 900 --setup tools\probes\radio-keys.js --keys ArrowDown,ArrowDown --after tools\probes\radio-keys-after.js
```

Esperado: `checks 385 / failures 0 / console []` a 1280 y a 320; `overflowX`
falso; anillo `on-surface` en hover, foco y pulsado sin marcar; capa
`on-surface` (8/10 %) y `primary` al pulsar sin marcar; capa `on-surface` al
pulsar marcado; anillo 2 y punto 10 en los 12 casos; en colores forzados
`CanvasText` / `Highlight` / `GrayText`; en el AX, grupo con nombre, radio
marcado, `invalid=true` con `describedby` en el error y `disabled=true` en el
deshabilitado; y `css-audit` sin problemas con `motion-audit` igual que la base.

## 9. Re-verificación adversaria

Fecha: 2026-12-03 · Rama `parity/inputs` · Base atacada: `640709b`.

Se revisó el commit contra el espejo del kit (`kit-sets.mjs` y
`figma-local.mjs`), se forzaron pseudo-clases reales con
`CSS.forcePseudoState` y se midió el **píxel compuesto** con
`Page.captureScreenshot` + canvas, además de `cdp-states`, `cdp-keys`,
`ds-probe` a 1280 y 320 y las dos auditorías. La matriz de las 10 variantes
del kit y los cinco estados de error se confirmaron sin cambios de color: lo
que fallaba eran dos casos de composición que el probe de paridad no cubría.

### 9.1 Hallazgos

| # | Severidad | Hallazgo | Estado |
|---|---|---|---|
| A1 | **P2** | Error en una fila suelta con la clase `m3-radio-group--error` en la propia fila (sin `fieldset`): el guard de énfasis solo miraba ancestros, así que en hover, foco y pulsado el anillo pasaba a `on-surface` («se volvía gris») y la capa hacía el swap (primary / on-surface). | Corregido |
| A2 | **P2** | En `forced-colors: active` la capa de estado se forzaba a `Canvas` y el hover y el pulsado desaparecían, a diferencia de Checkbox y Switch, que la pintan con `CanvasText`. | Corregido |
| A3 | P3 | `aria-invalid` sin la clase del grupo no pinta el error. La clase es la API visual documentada; se mantiene. | Aceptado |
| A4 | P3 | Anillo de foco de 30 (3 px `primary` offset 2) frente al indicador de 44 / 3 `secondary` del kit; 150 ms de color frente a 200 ms; etiqueta fuera del kit. | Decisiones §6 |
| A5 | P3 | `Home` y `End` no mueven la selección en Chrome; las flechas sí. No está en el contrato del componente. | Aceptado |
| A6 | P3 | Los comentarios de `radio.css` llegaron con doble codificación (34 secuencias de vocales y eñes). | Corregido (solo comentarios) |

Antes del arreglo, el probe adversario daba **30 comprobaciones y 6 fallos**,
todos de A1: anillo y color a `rgb(239, 224, 255)` en hover y foco, anillo y
capa a `primary` / `on-surface` en pulsado. Después: **30 / 0**.

Cambios en `src/components/radio.css`, sin tocar el markup ni las clases:

- Los cuatro selectores de énfasis pasan de
  `:not(.m3-radio-group--error *)` a
  `:not(.m3-radio-group--error, .m3-radio-group--error *)`. Así el error gana
  también cuando la clase va en la propia fila. El caso documentado (clase en
  el `fieldset`) no cambia.
- El bloque de alto contraste pinta `::before` con `background: CanvasText`,
  el mismo patrón que `.m3-checkbox__state` y `.m3-switch__state`.
- Los comentarios del archivo se normalizan a UTF-8: el commit original dejó
  34 secuencias de doble codificación. No cambia ninguna regla.

### 9.2 Píxeles compuestos (tema oscuro, `surface` `#110b1a`)

Medido sobre pseudo-clases forzadas, no sobre la variable:

| Caso | Anillo (píxel) | Capa (píxel) | Comprobación |
|---|---|---|---|
| Sin marcar, reposo | `rgb(180, 165, 200)` | invisible | `on-surface-variant` |
| Sin marcar, hover | `rgb(239, 224, 255)` | `rgb(34, 28, 43)` | `on-surface`; capa 8 % ≈ `rgb(35, 28, 44)` |
| Sin marcar, pulsado | `rgb(239, 224, 255)` | `rgb(38, 30, 49)` | swap a `primary` al 10 % |
| Marcado, pulsado | `rgb(225, 203, 255)` | `rgb(39, 32, 49)` | swap a `on-surface` al 10 % |
| Error, hover | `rgb(253, 111, 133)` | `rgb(35, 19, 33)` | `error` al 8 % |
| Deshabilitado | `rgb(101, 91, 113)` | — | `on-surface` al 38 % sobre `surface` |
| Foco sin marcar, radio 13 | `rgb(225, 203, 255)` | — | outline `primary` **encima** de la capa |
| Foco sin marcar, radio 16 | — | `rgb(39, 32, 49)` | capa al 10 % debajo, no tapa el anillo |

El barrido del píxel central confirma el glifo sin escalar: caja del anillo
**20**, trazo **2**, punto **10**, centrado. Con `deviceScaleFactor: 2` la
geometría CSS sigue en 48 / 20 / 2 (solo cambia la densidad del píxel).

En `forced-colors`, tras el arreglo: capa `rgb(20, 20, 20)` en hover (8 % de
`CanvasText` sobre `Canvas`) y `rgb(26, 26, 26)` en foco (10 %); anillo
`CanvasText` / `Highlight` / `GrayText`, punto `Highlight` / `GrayText` y
outline de foco `CanvasText`, todos visibles.

Con `prefers-reduced-motion: reduce`, `::before` queda en
`transition-duration: 0.001 s` y `transition-property: none` (base.css fuerza
la duración con `!important`; el componente apaga la propiedad). Es el mismo
resultado que Checkbox y Switch.

### 9.3 Teclado, AX y 320

`cdp-keys` con Tab reales: 1 → `pv-tema-claro` (marcado), 2 → `pv-idioma-es`
(primer radio del grupo sin selección), 3 → `pv-envio-estandar`, 4 →
`pv-zona-nacional` (marcado), 5 → `pv-anatomia-seleccionado`; el `fieldset`
deshabilitado no recibe Tab. Flechas: `↓ ↓` termina en el tercero marcado y
enfocado, `←` desde el primero salta al último y `→` vuelve al primero. El
foco de teclado conserva `:focus-visible`, outline de 3 px `primary` offset 2 y
capa al 10 %.

El árbol de accesibilidad no cambia: grupo `group` con nombre «Tema de la
interfaz», radios con nombre, `checked=true`, `invalid=true` +
`describedby=pv-envio-error` en el error y `disabled=true` en el deshabilitado.

A 320 × 800: `docOverflowX 0`, `wide []`, ninguna fila recorta; el texto al
200 % mide 96 de alto y conserva 48 / 40 / 20 / 2 / 10. El probe del kit sigue
en **385 / 0** a 1280 y a 320.

### 9.4 Regresión

`radio.css` no tiene ningún selector fuera de `.m3-radio*` (comprobado sobre
las preludes del archivo) y los previews de Checkbox y Switch no contienen
nodos `.m3-radio`: caja del checkbox 18 / 2 con capa 40, track del switch
52 × 32 con capa 40, sin desborde. `css-audit` → **PROBLEMAS: 0**;
`motion-audit` → 37 archivos, P1 0, P2 4, P3 4, idéntico a la base y sin
`radio.css`.

### 9.5 Cómo se repitió

```powershell
.\tools\ds-probe.ps1 -Page preview/radio.html -Repo design-system\.worktrees\inputs -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\radio-kit.js
.\tools\ds-probe.ps1 -Page preview/radio.html -Repo design-system\.worktrees\inputs -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\radio-adv.js
.\tools\ds-probe.ps1 -Page preview/radio.html -Repo design-system\.worktrees\inputs -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\radio-adv.js
& $n tools\css-audit.js (Resolve-Path design-system\.worktrees\inputs).Path
& $n tools\motion-audit.js (Resolve-Path design-system\.worktrees\inputs).Path
& $n tools\cdp-states.js --url http://127.0.0.1:8347/preview/radio.html --width 1280 --height 900 --setup tools\probes\radio-states.js
& $n tools\cdp-keys.js --url http://127.0.0.1:8347/preview/radio.html --width 1280 --height 900 --setup tools\probes\radio-keys.js --keys ArrowDown,ArrowDown --after tools\probes\radio-keys-after.js
```

`tools/probes/radio-adv.js` es el probe adversario (fila de error suelta,
geometría sin escalar, ausencia de selectores ajenos y desborde) y queda fuera
del paquete, como los demás probes. La medición de píxeles se hizo con un
driver CDP propio sobre `CSS.forcePseudoState` y `Page.captureScreenshot`,
también fuera del paquete.

**Veredicto de la re-verificación: 0 P1, 2 P2 corregidos (A1, A2); 3 P3
aceptados. La paridad con el kit se mantiene y el error ya gana en los cinco
estados en cualquier composición de la fila.**
