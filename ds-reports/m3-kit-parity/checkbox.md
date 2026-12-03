# Checkbox — paridad con el Material 3 Design Kit

**Veredicto: paridad alta, con una sola diferencia real corregida; el resto de
lo que se separa del kit son decisiones ya documentadas (§6).** El guion del
estado mixto era la ligadura `remove`, que a 18 px mide **10 × 2**; el kit
dibuja un vector de **12 × 2**. Ahora es un relleno de 12 × 2. Todo lo demás ya
coincidía y queda medido en las **30 variantes** del set: contenedor de 18 con
radio 2 y trazo 2, capa de estado de 40, target de 48, relleno
`primary`/`error`, icono de 18 con el check de 12 × 9,4 del kit, capas
8 / 10 / 10 y los seis tipos × cinco estados, incluidos error e indeterminado.

No se tocó ningún otro componente. La clase pública, el contrato de markup y el
`<input type="checkbox">` nativo no cambian: solo deja de depender de la
ligadura para el guion.

Una **re-verificación adversaria** posterior (§9) confirmó el guion a nivel de
píxel (12 × 2 exactos, centrado, sin teñido por la capa, sin saltos) y encontró
un P2 que este informe daba por bueno: tres de los cuatro errores del preview
anunciaban «no válido» sin mensaje. Corregido en el preview y en el probe.

Fecha: 2026-12-02 · Rama `feat/m3-kit-parity` · Base `6b183b6`, árbol limpio.
Fuente: espejo `figma/material3` — página **Checkboxes** (`55141:14173`),
`COMPONENT_SET` **Checkboxes** (`51859:5628`) y sus 30 componentes. Los cortes
de color y opacidad se leen del nodo `state-layer`, del `container` y del
`icon`; el deshabilitado, de la opacidad del componente.
Medición: `tools/ds-probe.ps1` + `tools/probes/checkbox-kit.js` (Chrome local,
`deviceScaleFactor 1`, fuentes cargadas), estados reales con
`tools/cdp-states.js` y `tools/probes/checkbox-states.js`, y colores forzados /
movimiento reducido con `tools/ax-runner.js` y
`tools/probes/checkbox-forced.js`.

## 1. Matriz del kit

El set no tiene un eje «label»: el control es un cuadrado de 48 y la etiqueta no
se modela. Dos ejes, **30 variantes**:

| Propiedad | Valores | Variantes |
|---|---|---:|
| `Type` | `Selected` · `Unselected` · `Indeterminate` · `Error unselected` · `Error selected` · `Error indeterminate` | 6 |
| `State` | `Enabled` · `Hovered` · `Focused` · `Pressed` · `Disabled` | 5 |
| Total | | **30** |

Hay además una propiedad booleana `Show focus indicator` (por defecto `false`)
que enciende la instancia del anillo en las variantes `Focused`.

## 2. Anatomía del kit, en dp

| Medida | Valor del kit | Nodo |
|---|---|---|
| Control (target) | **48 × 48**, padding 4, centrado | `51859:5629` |
| `state-layer` | **40 × 40**, padding 11, radio completo | `51859:5630` |
| `container` | **18 × 18**, radio **2**, borde **2** `INSIDE` | `51859:5631` |
| Contenedor marcado | relleno `primary` (`#6750A4`), **sin** borde | `51859:5631` |
| Check | vector **12 × 9,4** en una instancia de 24, relleno `on-primary` | `54616:25514` |
| Guion | vector **12 × 2**, relleno `on-primary` | `I51859:5640;54616:25516` |
| Sin marcar | borde `on-surface-variant` (`#49454F`) | `51859:5665` |
| Hover · Foco · Pulsado (sin marcar) | borde sube a `on-surface` (`#1D1B20`) | `5711` · `5717` · `5671` |
| Capa de estado | **8 % · 10 % · 10 %** (opacidad del relleno del `state-layer`) | `5680` · `5718` · `5672` |
| Error | contenedor o borde `error` (`#B3261E`), glifo `on-error` | `5633` · `5668` · `5641` |
| Deshabilitado | **opacidad 0,38** en todo el componente | `5723` · `5739` · `5731` |
| Focus indicator | instancia aparte **44 × 44**, trazo **3** `OUTSIDE`, radio completo, `secondary` | `58718:35985` |
| Transición | `SMART_ANIMATE` **200 ms**, bezier `(.2, 0, 0, 1)` | `51859:5629` |

Artefacto del archivo, no del componente: las variantes `Pressed` llevan un
vector `Ripple` de **50 × 35** al 20 % colocado fuera del control (x = 356).
No se replica.

## 3. Diferencias encontradas

| # | Diferencia | Antes en el paquete | Kit | Severidad |
|---|---|---|---|---|
| 1 | Guion del estado mixto | Ligadura `remove` a 18 px: tinta **10 × 2**, caja de texto de 18 | Vector **12 × 2** | **P2**, corregido |
| 2 | Anillo de foco | 3 px `primary` con offset 2 sobre la caja: **28** de exterior | Círculo de **44** + trazo 3 exterior (`secondary`) | P3, decisión (§6.2) |
| 3 | Composición de la capa | Encima del contenedor, con `on-primary` / `on-error` al marcar | Debajo del contenedor, con el color del contenedor | Decisión (§6.3) |
| 4 | Deshabilitado | Contenedor `on-surface` al 38 % + glifo `surface` opaco | 38 % al control entero, glifo incluido | Decisión (§6.4) |
| 5 | Trazado del check | Glifo `check` a 18 px: **12 × 8** | Vector **12 × 9,4** | Decisión (§6.1) |
| 6 | Etiqueta | `body-large` 16/24, 12 dp tras la caja | El kit no modela etiqueta | Decisión (§6.5) |

Lo que ya estaba bien y no se tocó: contenedor 18, radio 2, trazo 2 `INSIDE` y
transparente al marcar (sin desplazar el layout), capa de 40 centrada en la caja,
target de 48 con la caja a 15 del borde, relleno `primary`/`error`, glifo
`on-primary`/`on-error`, capas 8 / 10 / 10, contorno que sube a `on-surface` en
hover/foco/pulsado, los seis tipos con sus tres modos de error, tipografía
`body-large` y apoyo `body-small`, y `min-inline-size: 48`.

## 4. Cambios

Solo `src/components/checkbox.css` y `preview/checkbox.html`.

- **Guion de 12 × 2.** `::before` deja de ser un glifo (`content: "remove"`) y
  pasa a ser un relleno: `content: ""`, `width: 12px`, `height: 2px`,
  `background: var(--m3-checkbox-icon-color)`. Se mantienen posición centrada,
  escala 0,6 → 1, origen, opacidad y la entrada al spring espacial; la
  transición cambia de `color` a `background-color`. El guion ya no necesita la
  fuente para nada.
- **Deshabilitado y colores forzados con `background`.** El guion es relleno, no
  texto: en `:disabled` pasa a `background: var(--md-sys-color-surface)` y en
  `forced-colors` a `HighlightText` / `Canvas`, igual que el resto del control.
- **Las dos marcas, sobre la capa de estado.** `::before` y `::after` llevan
  `z-index: 1`. Antes el guion era el primer hijo generado de la caja y la capa
  (40, posicionada) se pintaba encima: al 8 % de hover lo teñía mientras el
  check, que es el último hijo, quedaba limpio. Ahora las dos marcas van por
  encima de la capa y el reparto de orden es el mismo para ambas.
- **Comentarios** de cabecera y del bloque del guion con las cifras del kit
  (12 × 2, y por qué no vale la ligadura).
- **Preview**: la ficha de anatomía rotula el check de 12 × 9,4 y el guion de
  12 × 2, y una nota nueva recoge las cifras del set (contenedor, trazo, capa,
  target y trazados). No se movió ninguna sección ni se cambió el markup del
  contrato.

Ninguna regla existente se movió de orden ni se reformateó. `--m3-checkbox-*`
siguen siendo los mismos ganchos públicos.

## 5. Medición

### 5.1 Matriz del kit (`checkbox-kit.js`)

6 tipos × 5 estados = **30 casos** montados en memoria, más el barrido de los 18
controles del preview, el foco, el grupo, RTL y el desborde. `hover` y `pulsado`
se miden sobre una copia del CSS con las seudoclases trocadas por clases
`m3-force-*` (misma especificidad: así se lee el estado final sin ratón) y con
la condición `(hover: hover)` abierta solo para medir.

```
.\tools\ds-probe.ps1 -Page preview/checkbox.html -Width 1280 -Height 900 \
  -Mode json -Local -Eval tools\probes\checkbox-kit.js
  → checks 556 · failures 0 · console [] · docOverflowX 0
.\tools\ds-probe.ps1 -Page preview/checkbox.html -Width 320 -Height 800 \
  -Mode json -Local -Eval tools\probes\checkbox-kit.js
  → checks 556 · failures 0 · console [] · docOverflowX 0 · wide 0
```

Antes del cambio, el mismo probe daba **556 comprobaciones y 38 fallos**, todos
del guion (18 de `indeterminate` y 18 de `error-indeterminate`: ancho 18, alto
18, `content` `"remove"`, y el color leído en `color` en vez de en
`background`). Lecturas antes → después:

| Caso | Antes | Después |
|---|---|---|
| Contenedor (marcado, mixto, error) | 18 × 18 · radio 2 · trazo 2 | 18 × 18 · radio 2 · trazo 2 |
| Capa de estado | 40 × 40, centrada (0,0) | 40 × 40, centrada (0,0) |
| Guion: caja / tinta | 18 × 18 / **10 × 2** | **12 × 2** |
| Guion: `content` | `"remove"` | `""` (relleno) |
| Color del guion | `color` | `background` |
| Target de la fila | 48 (50 con apoyo) | 48 (50 con apoyo) |
| Separación caja-texto | 12 | 12 |
| Caja desde el borde | 15 | 15 |

Todas las comprobaciones de geometría y color de la matriz pasan: `unselected`
(borde `on-surface-variant`), `selected` e `indeterminate` (`primary` + glifo
`on-primary`), los tres de error (`error` + `on-error`) y los cinco estados con
capa 0 / 0,08 / 0,10 / 0,10 / 0.

### 5.2 Estados reales (`cdp-states.js`)

Con `CSS.forcePseudoState` sobre los cinco controles del preview y sobre los dos
`input` (el anillo vive en `.m3-checkbox__input:focus-visible`):

| Nodo | Reposo | Hover | Pulsado | Foco |
|---|---|---|---|---|
| Sin marcar | capa 0 · borde `on-surface-variant` | capa **0,08** · borde `on-surface` | capa **0,10** · capa `primary` · borde `on-surface` | capa **0,10** · anillo **3 px `primary` offset 2** |
| Marcado | capa 0 · relleno `primary` · check 1 | capa **0,08** | capa **0,10** (`on-surface`) | capa **0,10** + anillo |
| Mixto | capa 0 · guion 12 × 2 · opacidad 1 | 0,08 | 0,10 | 0,10 + anillo |
| Error sin marcar | borde `error` | 0,08 · borde `error` | 0,10 · borde `error` | 0,10 + anillo |
| Deshabilitado marcado | sin capa · check `surface` | sin capa | sin capa | no enfoca |

El guion mide 12 × 2 en los cinco estados y en los tres tipos que lo usan.

### 5.3 Colores forzados y movimiento reducido (`ax-runner`)

`forced-colors: active` sobre los 18 controles:

| Caso | Borde | Fondo | Glifo / guion |
|---|---|---|---|
| Sin marcar | `CanvasText` | `Canvas` | — |
| Marcado / mixto | `Highlight` | `Highlight` | `HighlightText` (check y guion de 12 × 2) |
| Error sin marcar | `CanvasText` | `Canvas` | — |
| Deshabilitado sin marcar | `GrayText` | `Canvas` | — |
| Deshabilitado marcado / mixto | `GrayText` | `GrayText` | `Canvas` |

`prefers-reduced-motion: reduce`: la transición computada es **0,001 s** (la
regla global de `base.css`), tanto en la caja como en el guion.

### 5.4 Accesibilidad

Árbol de accesibilidad (`Accessibility.getPartialAXTree`):

| Control | `role` | Nombre | Estado |
|---|---|---|---|
| Sin marcar | `checkbox` | «Sin marcar» | `focusable` |
| Padre mixto | `checkbox` | «Seleccionar todos» | **`mixed`**, `focusable` |
| Hijo sin marcar | `checkbox` | «el equipo de pruebas ComfyUI y modelos locales.» | `focusable` |
| Error sin marcar | `checkbox` | «Sin marcar Debes aceptar para continuar.» | **`invalid=true`**, `describedby=err-sin` |
| Deshabilitado | `checkbox` | «Sin marcar» | **`disabled=true`** |

| Comprobación | Resultado |
|---|---|
| Etiqueta asociada | los 18 controles llevan el `input` dentro del `<label>` (asociación implícita) |
| `input` oculto sin desaparecer | `position: absolute`, `opacity: 0`, 1 × 1 (enfocable) |
| Error | `.m3-checkbox--error` siempre con `aria-invalid="true"` y `aria-describedby` al apoyo (§9.5: no era cierto en 3 de los 4 controles; ya lo es) |
| Indeterminado | `input.indeterminate`; el navegador lo expone como `mixed` sin `aria-checked` |
| Target | mínimo medido **48** de alto y `min-inline-size: 48` en los 18 |
| Puntero grueso | 48 de alto en los siete nodos medidos con `Emulation.setTouchEmulationEnabled` |

### 5.5 320 y RTL

`0` de desborde a 320 × 800 en `checkbox` (§9.6 corrige la versión anterior de
esta línea, que citaba `list` y `field`: esas dos páginas no contienen ningún
`.m3-checkbox`, así que no medían nada; el consumidor real es `side-sheet`).
En el barrido del preview, ninguna fila recorta (`scrollWidth/Height −
clientWidth/Height = 0`), tampoco la de «Indeterminado con checked», que envuelve
a 2–3 líneas y mide 80 de alto.

RTL montado en memoria con `dir="rtl"`: la caja queda a **15** del borde derecho,
el texto a su izquierda y la capa centrada (0). El `padding-inline-start` y el
orden de flex son simétricos, así que no hay reglas RTL propias.

### 5.6 Auditorías

```
& $n tools/css-audit.js (Resolve-Path design-system).Path
  → PROBLEMAS: 0
& $n tools/motion-audit.js (Resolve-Path design-system).Path
  → 37 archivos · P1 0 · P2 6 · P3 4 (idéntico a la base)
```

`checkbox.css` aparece en `motion-audit` con el `:hover` dentro del bloque de
`forced-colors` (el mismo aviso que ya estaba antes del commit: la regla existe
para devolver el borde a `CanvasText`); el resto del archivo cumple.

## 6. Desviaciones aceptadas

1. **El check mide 12 × 8, no 12 × 9,4.** El kit dibuja un vector propio;
   el paquete usa el glifo `check` de Material Symbols a 18 px —el contrato de
   todos los iconos del sistema—, que da el mismo ancho y 1,4 px menos de alto
   (algo más plano). Cambiarlo obligaría a un SVG por componente y rompería la
   regla «el glifo lo pone la fuente».
2. **Anillo de foco de 3 px `primary` sobre la caja.** El kit dibuja un círculo
   de 44 con trazo 3 `secondary` alrededor de la capa de 40 (es lo que hace
   Material Web). El paquete usa el anillo global de `base.css` —3 px,
   `primary`, offset 2— en Checkbox, Radio y Switch: es una decisión de sistema
   anterior a este commit, con 6,0:1 de contraste contra `surface` en claro y
   13:1 en oscuro, y cambiarla solo aquí dejaría a los tres controles de
   selección con dos lenguajes de foco.
3. **La capa de estado se compone encima del contenedor.** El kit la pinta
   debajo y con el color del contenedor (en marcado, `primary` al 8 %), así que
   solo se ve el halo de fuera. El paquete la pone encima, igual que Material
   Web, y por eso en marcado usa `on-primary` (y `on-error` en error): así el
   pulsado también se ve sobre el relleno y no se pierde el feedback dentro de
   la caja. Coincide con los tokens del componente
   (`selected.{hover,focus}.state-layer.color = on-primary`) y con el intercambio
   que el propio paquete ya documentaba (`unselected.pressed` pasa a `primary`).
4. **Deshabilitado: 38 % al contenedor y glifo `surface` opaco.** El kit aplica
   0,38 al control entero, glifo incluido, que es el atajo de Figma; los tokens
   y Compose piden contenedor `on-surface` al 38 % con el check en `surface`.
   El resultado del paquete es el del token (check más legible) y es el patrón
   que ya usan `switch.css` y el resto del paquete.
5. **La etiqueta no está en el kit.** Se mantiene `body-large` 16/24 con
   `letter-spacing` 0,5 px y apoyo `body-small` 12/16, y la separación de 12 dp
   tras la caja (el círculo de 40 sobresale 11 y no toca el texto), la misma que
   Radio y Switch. Compose usa 16 desde el target de 48; el kit no publica la
   medida, así que se conserva la convención del paquete.
6. **Curva de movimiento.** La duración coincide (200 ms), pero el paquete usa
   `--md-sys-motion-effects-default` y el kit anima con `(.2, 0, 0, 1)`. Es la
   curva común de todos los componentes; `motion-audit` no marca nada nuevo.
7. **El `Ripple` de las variantes `Pressed`.** Vector de 50 × 35 al 20 %,
   colocado fuera del control en el archivo del kit. No se replica: el paquete
   resuelve el pulsado con la capa de 40 y su intercambio de color.

## 7. Archivos

| Archivo | Cambio |
|---|---|
| `design-system/src/components/checkbox.css` | guion de 12 × 2 como relleno (antes ligadura `remove` de 10 × 2); `background` en deshabilitado y colores forzados; transición del guion; marcas sobre la capa de estado; comentarios |
| `design-system/preview/checkbox.html` | rótulos de anatomía con el trazado del check y del guion; nota con las cifras del kit; apoyo + `aria-describedby` en los tres errores que no lo tenían (§9.5) |
| `ds-reports/m3-kit-parity/checkbox.md` | este informe |
| `tools/probes/checkbox-kit.js` | probe de la matriz del set; el error descrito se comprueba con `every`, no con «alguno» |
| `tools/probes/checkbox-states.js` | setup de `cdp-states`: estados reales, puntero grueso y AX |
| `tools/probes/checkbox-forced.js` | colores de sistema y movimiento reducido con `ax-runner` |
| `tools/probes/checkbox-adv-*.js` · `checkbox-adv-pixels.ps1` | batería adversaria de §9 (fuera del paquete) |
| `tools/cdp-keys.js` | tecla `Space` en el mapa, para probar el contrato de teclado |

## 8. Cómo re-verificar

Desde la raíz del workspace (`Proyecto predeterminado`), que es donde vive
`tools/`; `-Repo design-system` es el valor por defecto.

```powershell
$n = "C:\Program Files\nodejs\node.exe"
.\tools\ds-probe.ps1 -Page preview/checkbox.html -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\checkbox-kit.js
.\tools\ds-probe.ps1 -Page preview/checkbox.html -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\checkbox-kit.js
.\tools\ds-probe.ps1 -Page preview/checkbox.html,preview/list.html,preview/field.html -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\overflow.js
& $n tools/css-audit.js (Resolve-Path design-system).Path
& $n tools/motion-audit.js (Resolve-Path design-system).Path

# adversaria (§9): contraste, hit-test, teclado, zoom y píxeles
.\tools\ds-probe.ps1 -Page preview/checkbox.html -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\checkbox-adv-core.js
.\tools\ds-probe.ps1 -Page preview/checkbox.html -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\checkbox-adv-core.js
.\tools\ds-probe.ps1 -Page preview/checkbox.html -Width 640 -Height 450 -Mode json -Local -Eval tools\probes\checkbox-adv-zoom.js
.\tools\ds-probe.ps1 -Page preview/checkbox.html -Mode both -Local -Eval tools\probes\checkbox-adv-tint.js -OutDir tmp\tint
.\tools\ds-probe.ps1 -Page "preview/checkbox.html#plain" -Mode both -Local -Eval tools\probes\checkbox-adv-tint.js -OutDir tmp\plain
.\tools\probes\checkbox-adv-pixels.ps1 -Tint tmp\tint -Plain tmp\plain
& $n tools/cdp-keys.js --url http://127.0.0.1:8090/preview/checkbox.html --tabs 1 --keys Space --after tools\probes\checkbox-adv-key.js

# estados reales y árbol de accesibilidad (servidor de medición ya levantado)
& $n tools/cdp-states.js --url http://127.0.0.1:8090/preview/checkbox.html --width 1280 --height 900 --setup tools\probes\checkbox-adv-states.js
& $n tools/ax-runner.js --url http://127.0.0.1:8090/preview/checkbox.html --media forced-colors:active --eval tools\probes\checkbox-adv-forced.js
& $n tools/ax-runner.js --url http://127.0.0.1:8090/preview/checkbox.html --media prefers-reduced-motion:reduce --eval tools\probes\checkbox-adv-forced.js
```

Esperado: `checks 556 / failures 0 / console []` a 1280 y a 320; `overflowX`
falso en las tres páginas; guion de **12 × 2** en los tres tipos y los cinco
estados; en colores forzados `CanvasText` / `Highlight` / `HighlightText` /
`GrayText` con el guion como `HighlightText`; en el AX, `mixed` en el padre y
`invalid=true` con `describedby` en el error; y `css-audit` sin problemas con
`motion-audit` igual que la base.

## 9. Re-verificación adversaria

Segunda pasada independiente sobre `6a2ef9f`, sin dar por buenas las cifras de
§5. Busca lo que aquel probe no medía: contraste calculado, píxeles, hit-test,
teclado real, zoom de texto y consumidores. Probes nuevos en `tools/probes/`:
`checkbox-adv-core.js`, `checkbox-adv-tint.js`, `checkbox-adv-pixels.ps1`,
`checkbox-adv-forced.js`, `checkbox-adv-states.js`, `checkbox-adv-key.js`,
`checkbox-adv-zoom.js`, `checkbox-adv-consumer.js`. También se añadió la tecla
`Space` a `tools/cdp-keys.js` (no existía; sin ella no se puede probar el
contrato de teclado de un checkbox).

### 9.1 El guion nuevo, a nivel de píxel

| Comprobación | Resultado |
|---|---|
| Tinta pintada | **24 px = 12 × 2 exactos**, en fondo oscuro y en la tarjeta clara |
| Centro respecto de la caja | **0,00 / 0,00** (caja 18, padding box 14, `translate(-50 %)` sobre 12) |
| Con la caja marcada (borde transparente) | mismo centro: el borde no desplaza la marca |
| Check | 8 px de alto, centro (41, 37) = centro de la caja de 18 |
| `::before` declarado | `content:""`, `12px`, `2px`, `background: on-primary` |

**No se tiñe con la capa de estado.** Se forzó la capa a rojo **opaco**
(`opacity: 1 !important`, `transition: none`) en cinco controles montados en un
panel fijo y se muestreó el PNG contra una pasada de control sin capa: los 49
píxeles dentro de la capa salen `#ff0000`, el relleno de la caja sale `#ff0000`
y **el guion conserva sus 14 px de `#543e76` idénticos** (14 px = las 7 columnas
muestreadas de sus 2 filas); el check conserva `#fef7ff`. El `z-index: 1` hace
lo que promete la cabecera, también en error y en la tarjeta clara.

**La animación 0,6 → 1 no salta.** Muestreo por `requestAnimationFrame` del
`transform` computado:

| Tramo | Primer fotograma | Último | Máx. por fotograma | Forma |
|---|---|---|---|---|
| Entrada (indeterminado) | 0,68 a 16 ms | 1 a 533 ms | **0,08** | sube a 1,04 (spring) y vuelve a 1 |
| Salida | 0,87 a 17 ms | 0,6 y opacidad 0 a 334 ms | **0,12** | monótona, sin rebote |

Duraciones computadas: `0,2 s · 0,15 s · 0,35 s` (relleno, opacidad, forma).
Ningún fotograma se clava en 1 al arrancar ni retrocede.

### 9.2 Matriz, estado real y AX

- `:indeterminate` es la propiedad nativa: los 5 inputs mixtos cumplen
  `input.matches(":indeterminate")`; no hay ninguna clase en juego.
- Árbol de accesibilidad: `role=checkbox` en los 7 nodos consultados,
  `checked=mixed` en «Seleccionar todos» y en el mixto suelto, `invalid=true` y
  `describedby` en los errores, `disabled=true` en el deshabilitado.
- 18 controles, `docOverflowX 0`, `console []` a 1280 y a 320.

### 9.3 Contraste, compuesto sobre el fondo efectivo

Calculado con el color real de cada capa (incluye la tarjeta clara), no
comparando tokens:

| Caso | Medida | Oscuro | Claro |
|---|---|---:|---:|
| Sin marcar | contorno vs fondo | **8,43** | **5,79** |
| Marcado / mixto | relleno vs fondo | **13,06** | **5,78** |
| Marcado / mixto | marca vs relleno | **6,10** | **6,09** |
| Error sin marcar | contorno vs fondo | **7,17** | — |
| Error marcado | marca vs relleno | **6,03** | **6,05** |
| Etiqueta | texto vs fondo | 15,44 | 11,50 |
| Apoyo (y apoyo de error) | texto vs fondo | 8,43 | 5,77 |
| Deshabilitado | contorno/relleno/marca | 3,05 | sin caso en el preview; calculado 2,13 (exento) |

Todo lo exigible supera 3:1 (gráficos) y 4,5:1 (texto) en las dos superficies.
El deshabilitado queda por debajo en claro — es lo que exime 1.4.11 y coincide
con `radio`/`switch`.

### 9.4 Target y teclado

- **Hit-test**: 7 puntos por control (4 esquinas, borde inferior centrado,
  centro de la fila, centro de la caja) × 18 controles = **126/126 dentro del
  label**, a 1280 y a 320. El target real es el `label` completo, con
  `padding-inline-start: 15px` incluido.
- **Clic** en la esquina del padding (zona sin caja): alterna en 3/3.
- **Tab real** (`cdp-keys.js`): el foco cae en `input.m3-checkbox__input`
  (1 × 1, `opacity: 0`), `:focus-visible` coincide, anillo **`solid 3 px @2`** y
  capa **0,10**. **Space** alterna: el check pasa a opacidad 1.
- Puntero grueso (`Emulation.setTouchEmulationEnabled`): 7/7 ≥ 48 de alto.

### 9.5 Corrección aplicada (P2)

Tres de los cuatro controles de error del preview —«Marcado», «Indeterminado» y
«Error marcado» de la tarjeta clara— llevaban `aria-invalid="true"` **sin**
`aria-describedby` y sin mensaje: el lector anunciaba «no válido» sin decir por
qué, y §5.4 afirmaba lo contrario. El probe no lo veía porque pedía
`error && describedBy` en **al menos uno** (`.length > 0`).

Corregido:

| Archivo | Cambio |
|---|---|
| `preview/checkbox.html` | apoyo + `aria-describedby` en los tres errores (`err-marcado`, `err-mixto`, `err-claro`); la fila pasa de 48 a 50 de alto |
| `tools/probes/checkbox-kit.js` | la comprobación pasa a `every`: si un solo error queda sin describir, falla |

Ahora `errorWithoutDescription: 0` en el AX y los cuatro errores anuncian
nombre + mensaje. Re-medido: `556 / 0` (kit) y `67 / 0` (adversario) a 1280 y 320.

### 9.6 Regresión en consumidores

`list.html` y `field.html` **no contienen ningún `.m3-checkbox`** — ni una
referencia a la clase —, así que la frase de §5.5 sobre su desborde no medía
nada. El único consumidor real es `preview/side-sheet.html` (16 controles, 7 de
ellos dentro del panel cerrado, con caja 0 × 0 como antes).

| Medida en `side-sheet.html` | Base `6b183b6` | `6a2ef9f` |
|---|---|---|
| Controles | 16 | 16 |
| Alto de fila | 48 / 50 | 48 / 50 |
| Caja | 18, desde 15, centrada (0) | igual |
| Guion declarado | 18 × 18, `content:"remove"` | **12 × 2, relleno** |
| `docHeight` / `docOverflowX` | 5515 / 0 | 5515 / 0 |

El cambio no altera el alto de ninguna fila: el alto lo fija el target de 48 y
el guion es absoluto.

### 9.7 Zoom y preferencias

| Escenario | Resultado |
|---|---|
| 200 % de texto (tamaño y alto de línea duplicados) | caja **18 × 18** intacta y centrada (0); 0 filas recortadas; 0 desborde; filas de 48 → 56 y de dos líneas → 90 |
| 200 % de zoom de página (640 × 450) | matriz completa, `docOverflowX 0` |
| `forced-colors: active` | 45 comprobaciones, 0 fallos: contorno 21:1, relleno `Highlight` 14,37:1, guion y check 14,37:1, deshabilitado 13,98:1 |
| `prefers-reduced-motion: reduce` | 46 comprobaciones, 0 fallos: las nueve transiciones a **0,001 s** |

En colores forzados el guion se atenúa (`Canvas` sobre `GrayText`) sin
desaparecer: 13,98:1.

### 9.8 Descartado (no es defecto)

- **El check mide 12 × 8 y no 12 × 9,4**: el glifo es de la fuente. Medido en
  píxel (núcleo de tinta 10–11 px por el antialias, 8 de alto) y en canvas
  (`w 12 · h 8`). Es la desviación §6.1.
- **Anillo `primary` de 3 px**, capa encima del contenedor, atenuado del
  deshabilitado con glifo `surface`, etiqueta `body-large` y curva de
  movimiento: §6.2–6.6, confirmadas por medición; ninguna es una regresión de
  este commit.
- **El guion no lleva `border-radius`**: el vector del kit es un rectángulo de
  12 × 2 sin esquinas redondeadas.
- **La caja no escala con el zoom de texto**: todo el paquete usa px y
  `radio`/`switch` hacen lo mismo. Coherente, no se toca aquí.
- **La ficha de anatomía rotula «check 12 × 9,4»** (cifra del kit) mientras el
  glifo del paquete mide 12 × 8; la nota de debajo lo explica. Se deja como
  está: es la lectura del kit, no una medida del componente.

### 9.9 Resumen de la pasada

```
checkbox-kit.js      1280 y 320 → 556 comprobaciones, 0 fallos
checkbox-adv-core.js 1280 y 320 →  67 comprobaciones, 0 fallos
forced-colors                     →  45 comprobaciones, 0 fallos
prefers-reduced-motion            →  46 comprobaciones, 0 fallos
css-audit PROBLEMAS 0 · motion-audit 37 archivos · P1 0 · P2 6 · P3 4 (igual)
```

