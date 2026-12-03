# Progress — paridad con el Material 3 Design Kit

**Veredicto: paridad incompleta corregida.** El grosor (4dp), el radio
(`CornerFull`), los roles de color (`primary` sobre `secondary-container`), el
tamaño circular (40dp), la pista partida del anillo y los ciclos de animación
ya estaban bien. Faltaban tres cosas que sí modela el kit: el **stop** va al ras
del borde final de la pista (el paquete lo separaba 4dp y dejaba un hueco de
superficie), el **arco circular de 0 %** pintaba un punto que el kit no tiene, y
el **segmento indeterminado** se quedaba en 45 % de ancho cuando el kit publica
60 %. Se añade además la variante de **8dp**, que el kit publica y el preview no
mostraba.

Fecha: 2026-12-03 · Rama `parity/overlays` · Base `ef4159a`
Fuente: espejo `figma/material3` — página **Loading & progress** (`55141:14252`),
sus cuatro `COMPONENT_SET` y los *building blocks* de segmento. Consultas con
`figma-local.mjs` (`tree`, `node`, `var`).
Contraste secundario: tokens y código de `androidx.compose.material3`
(`ProgressIndicator.kt`, `ProgressIndicatorTokens.kt`,
`LinearProgressIndicatorTokens.kt`, `CircularProgressIndicatorTokens.kt`), que
es donde el kit y el paquete se separan sin que se note.
Medición: `tools/ds-probe.ps1` + `tools/probes/progress-kit.js` (272
comprobaciones), Chrome local, `deviceScaleFactor 1`, fuentes cargadas.

## 1. Anatomía en el kit

La página tiene dos secciones (`58005:8551` y `58005:7966`), dos cabeceras de
ejemplo, rótulos de texto y **cuatro conjuntos de componentes**; dentro de la
sección lineal vive además el marco `Building Blocks` (`58005:7967`) con las
piezas sueltas: segmentos de onda de 4dp y 8dp, pista de 40 × 12, stop de 4 × 8
y de 8 × 8.

| Conjunto | Nodo | Caja | Variantes |
|---|---|---|---|
| `Linear-determinate progress indicator` | `58005:7997` | 444 × 1235 | 24 = `Type` (Flat/Wave) × `Thickness` (4/8) × `Progress` (0,10,20,50,80,100) |
| `Circular-determinate progress indicator` | `58005:8459` | 320 × 427 | 24 = las mismas tres propiedades (Progress 0,10,30,50,80,100) |
| `Linear-indeterminate progress indicator` | `58005:8284` | 444 × 617 | 12 = `Type` × `Thickness` × `Step` (0,1,2) |
| `Circular-indeterminate progress indicator` | `58005:8525` | 320 × 159 | 8 = `Show track` × `Type` × `Thickness` × `Step` (1,2) |

Geometría medida en los nodos (todo en px del lienzo = dp):

- **Lineal determinado.** Caja 404 × 12 con relleno izquierdo 2. La pista mide
  **4dp de alto** y va centrada en los 12: los 12 son el alto que necesita la
  onda (`Wave height` 12), no el grosor. `LinearProgressIndicatorTokens.Height`
  vale 4dp, así que el paquete acierta con su pista de 4.
- **Reparto del ancho.** En cada variante el indicador activo reserva el hueco
  del stop: a 50 % mide 198 (0,5 × 396), a 80 % 317 (0,8 × 396), y el resto lo
  ocupan pista + slot del stop. A 100 % no hay pista ni stop: solo el activo de
  400 con los remates redondos.
- **Stop.** `4 × 4` con radio `CornerFull`. En la pista de 4dp el slot mide 6 y
  el punto queda **al ras del borde final** (x 1315–1319 de una pista que acaba
  en 1319). En la de 8dp el slot mide 8 y el punto se separa **2dp** del borde
  (x 1313–1317 de 1319). Coincide con `drawStopIndicator` de Compose:
  `desfase = min((alto − stop) / 2, 6)`.
- **Circular determinado.** Caja de **40dp** con `r = 18` y trazo de 4 centrado:
  el borde exterior cae justo en los 40. La caja crece a 44 con trazo de 8 y a
  48/52 en las variantes de onda, pero el radio no cambia. A 0 % solo hay pista
  (un vector de 40 × 40). A 50 % el activo mide 20 × 40 y la **pista 16 × 38**:
  la pista está partida, con un hueco a cada lado del arco. Ese hueco son
  `TrackActiveSpace` (4dp) + el trazo (4dp) = 8dp de línea central, 22,9° de
  circunferencia; con los remates redondos quedan 4dp visibles.
- **Colores.** Pista `#E8DEF8` (`secondary-container`), activo y stop `#6750A4`
  (`primary`) en el modo Light. `ProgressIndicatorTokens` confirma los cuatro
  roles: `ActiveIndicatorColor`/`StopColor` = Primary, `TrackColor` =
  SecondaryContainer, las tres formas `CornerFull`.
- **Lineal indeterminado (storyboard).** `Step 0` no dibuja segmento (solo
  pista); `Step 1` deja 40 de pista + un activo de **121 de 404 (30 %)** que
  arranca en el 11 %; `Step 2` deja 86 + un activo de **241 (60 %)** que arranca
  en el 20 %. El kit no publica en qué instante del ciclo cae cada paso.
- **Circular indeterminado.** Dos pasos: arco pequeño (caja 14 × 19) y arco
  casi completo (45 × 38), con la pista partida alrededor. `Show track` es un
  booleano (por defecto `true`).

## 2. Diferencias encontradas

| Categoría | Kit | Paquete (antes) | Resultado |
|---|---|---|---|
| Grosor lineal | 4dp (8dp en la variante grande) | `--m3-progress-thickness: 4px`, overridable | igual; se documenta el 8dp |
| Alto del componente lineal | 12 en Figma (bounding de la onda), 4 de token | 4 | igual: no se reserva el aire de la onda |
| Radio | `CornerFull` | `999px` | igual |
| Pista / activo / stop | `secondary-container` / `primary` / `primary` | los mismos roles | igual |
| **Posición del stop** | al ras del borde final, encima de los últimos 4dp | hermano flex tras `gap: 4px` → hueco de superficie de 4px y barra 8px más corta | **corregido**: absoluto al ras |
| Stop en 8dp | 4 × 4 separado 2dp del borde | 4 × 4 siempre al ras (no había variante) | **corregido**: `min((grosor − 4) / 2, 6)` |
| Stop al 100 % | desaparece (no hay stop) | quedaba un punto suelto tras el hueco | **corregido**: el relleno lo tapa |
| **Pista circular** | partida, hueco de 8dp a cada lado del arco | círculo completo bajo el arco | **corregido**: `stroke-dasharray` derivado de `--m3-progress-value` |
| **Circular a 0 %** | solo pista | el remate redondo de un dash 0 pintaba un punto de 4dp | **corregido**: arco apagado en 0 |
| **Indeterminado lineal** | pico de 60 % de ancho al 20 % de la pista | pico de 45 % al 30 % | **corregido** |
| Indeterminado circular | arco 10 → 87 % con giro | arco 2 → 60 % con giro (2 vueltas) | se mantiene (D5) |
| Variante de 8dp | publicada en lineal y circular | soportada por variables, sin demo | **añadida** al preview |
| Onda (`Type=Wave`) | amplitud 3dp, longitud 40/20dp | no | se mantiene (D2) |

El origen del hueco del stop: la cabecera daba `TrackActiveSpace = 4dp` por
«separación entre la barra y el stop» y el código la aplicaba con `gap` entre el
`<progress>` y el `.m3-progress__stop`. En el kit (y en Compose) ese espacio es
el que separa el **activo del resto de la pista**, y el stop no lleva aire por
detrás (`StopTrailingSpace = 0`).

## 3. Cambios aplicados

`src/components/progress.css` — stop, pista circular, storyboard indeterminado,
comentarios de cabecera y bloque de movimiento reducido. El resto (meta,
tipografía, variante deshabilitada, alto contraste, `[hidden]`) queda intacto.

```diff
-/* Stop indicator: solo en lineal determinado (StopSize 4dp). */
+/* Stop indicator: StopSize 4dp, al ras del borde final de la pista
+ * (StopTrailingSpace 0). … Compose lo separa `(grosor − stop) / 2` del borde,
+ * con tope de 6dp; a 4dp de pista el desfase es 0. Al 100 % el relleno primary
+ * lo tapa solo, sin leer el valor y sin anular el elemento. */
 .m3-progress__stop {
-  flex: none;
-  inline-size: 4px;
-  block-size: 4px;
+  position: absolute;
+  inset-block-start: 50%;
+  inset-inline-end: clamp(
+    0px,
+    calc((var(--m3-progress-thickness) - 4px) / 2),
+    6px
+  );
+  inline-size: min(4px, var(--m3-progress-thickness));
+  block-size: min(4px, var(--m3-progress-thickness));
+  translate: 0 -50%;
   border-radius: var(--md-sys-shape-corner-full);
   background: var(--md-sys-color-primary);
+  pointer-events: none;
 }
```

```diff
 .m3-progress__ring .m3-progress__ring-track {
   stroke: var(--md-sys-color-secondary-container);
+  /* Pista partida: … Con `min()` el hueco desaparece a 0 %. */
+  stroke-dasharray: calc(100 - 2 * min(var(--m3-progress-value), var(--m3-progress-gap)))
+    calc(2 * min(var(--m3-progress-value), var(--m3-progress-gap)));
+  stroke-dashoffset: calc(
+    -1 * var(--m3-progress-value) - min(var(--m3-progress-value), var(--m3-progress-gap))
+  );
+  transform: rotate(-90deg);
+  transform-box: view-box;
+  transform-origin: 50% 50%;
+  transition:
+    stroke-dasharray var(--md-sys-motion-spatial-default),
+    stroke-dashoffset var(--md-sys-motion-spatial-default);
 }
```

```diff
 .m3-progress {
+  /* Hueco de la pista circular, en % del pathLength: TrackActiveSpace (4dp) +
+     el grosor del trazo, sobre la circunferencia. A 40dp son 8dp de 125,66dp
+     = 6,37; a 8dp de trazo, 12dp = 9,55. */
+  --m3-progress-gap: calc(
+    (4px + var(--m3-progress-thickness)) / (3.1416 * var(--m3-progress-size)) * 100
+  );
```

```diff
 .m3-progress__ring .m3-progress__ring-active {
   …
+  /* Un dash de longitud 0 con remate redondo pinta un punto que el kit no
+   * tiene (su variante 0 % solo dibuja la pista). */
+  opacity: clamp(0, calc(var(--m3-progress-value) * 1000), 1);
 }

 .m3-progress--circular:has(> progress:indeterminate) .m3-progress__ring-active {
+  /* Sin valor no hay contrato de `--m3-progress-value` (queda en 0). */
+  opacity: 1;
   animation: …
 }
```

```diff
 @keyframes m3-progress-linear-indeterminate {
   0% {
-    inset-inline-start: -31%;
+    inset-inline-start: -30%;
     inline-size: 30%;
   }
   50% {
-    inset-inline-start: 30%;
-    inline-size: 45%;
+    inset-inline-start: 20%;
+    inline-size: 60%;
   }
   100% {
     inset-inline-start: 100%;
     inline-size: 30%;
   }
 }
```

`preview/progress.html`:
- El stop al 100 % se demuestra con un caso nuevo («Copia terminada»).
- El circular determinado suma **0 %** («Sin empezar») y **100 %** («Completo»).
- Sección nueva **«Grosor 8 dp (variante grande)»** con barra y anillo de 8dp.
- Se corrigen las notas (stop al ras, hueco circular, límite del hueco lineal).

## 4. Mediciones

`tools/probes/progress-kit.js` mide 17 indicadores (6 lineales determinados, 1
lineal indeterminado, 9 circulares determinados, 1 circular indeterminado) con
272 comprobaciones. Antes/después de los tres puntos corregidos:

| Medida | Antes | Después | Kit |
|---|---|---|---|
| Barra lineal / pista (640 de contenedor) | 632 px | **640 px** | pista completa |
| Stop: `position` | `static` | **`absolute`** | encima del extremo |
| Stop: hueco visual antes del punto | 4px de superficie | **0** | 0 |
| Stop 8dp: desfase al borde | 0 (no existía) | **2px** | 2px |
| Circular: `stroke-dasharray` de la pista | `none` (círculo entero) | **100−2·min(v, 6,37) / 2·min(…)** | pista partida |
| Circular: hueco de línea central | 0° | **22,9°** (4dp visibles) | 8dp − remates |
| Circular 0 %: arco | punto de 4dp | **`opacity: 0`** | solo pista |
| Indeterminado lineal en la mitad del ciclo | 30 % → 75 % de ancho | **20 % → 80 % (60 %)** | Step 2: 20 % → 80 % |

Estados medidos moviendo el reloj de la `CSSAnimation` (`currentTime`): en
1000 ms de 2000 el segmento arranca en 126 de 630 (20,0 %) y mide 378 (60,0 %),
exactamente el `Step 2` del kit. En 500 ms está en 13,9 % con 56,3 % de ancho:
el paso intermedio no se reproduce exacto porque el kit no publica su instante
(D3).

Captura ampliada a 240px con `--m3-progress-size` para leer el pintado: el hueco
del anillo queda a ambos lados del arco y a 0 % no hay punto.

## 5. Desviaciones y descartes

- **D1 · Hueco de 4dp del lineal.** No implementado. El relleno y la pista son
  el mismo pseudo-elemento del motor (`::-webkit-progress-value` sobre
  `::-webkit-progress-bar`) y CSS no puede leer el atributo `value` para
  recortar 4dp el relleno sin tocar el marcado. En el circular sí se hace porque
  el arco se dibuja con `--m3-progress-value`. Consecuencia: al 80 % el remate
  del relleno toca la pista en lugar de dejar una muesca de 4dp.
- **D2 · Onda.** `Type=Wave` (amplitud 3dp, longitud 40/20dp) sigue sin
  implementarse: exige un `path` medido o una máscara repetida que el marcado
  actual no tiene. Es la decisión que ya estaba documentada.
- **D3 · Storyboard indeterminado.** El kit da tres fotogramas sin tiempos.
  Se reproduce `Step 2` en la mitad del ciclo y `Step 0` en el borde del bucle;
  `Step 1` (30 % al 11 %) queda entre medias con el ancho ya crecido. La
  duración sigue siendo 2s (derivada de `duration-long`), no la de Compose
  (1750 ms), porque el kit no la publica.
- **D4 · Pista del indeterminado circular.** La pista no lleva el hueco que
  sigue al arco (el kit lo modela y Compose la gira con él): haría falta animar
  `stroke-dasharray` de la pista en paralelo al arco, con dos keyframes que
  dupliquen la curva. Se deja el círculo completo bajo el arco.
- **D5 · Rango del arco indeterminado.** El kit solo ofrece dos fotogramas; se
  mantiene 2 → 60 unidades y dos vueltas por ciclo. Compose usa 10 → 87 % en
  6s; no se copia para no romper el ciclo de 2s del paquete.
- **D6 · Hueco circular fuera de 40dp.** `--m3-progress-gap` sale de
  `(4 + trazo) / (π × tamaño)`, exacto a 40dp con trazo de 4 (6,37 %) y con
  trazo de 8 (9,55 %). En las escalas de 24/48dp que el paquete añade el token
  de 4dp no escala con el diámetro, así que la fórmula se queda corta: 10,6 %
  frente al 8,5 % ideal a 24dp y 5,3 % frente al 5,8 % a 48dp. A 40dp, que es
  lo que publica M3, el valor es exacto.
- **D7 · Movimiento reducido.** Se mantiene la receta de la familia: sin
  desplazamiento ni giro, con un pulso lento de opacidad (0,75–1) en lugar de
  congelar el segmento. No hay movimiento, y el arco indeterminado fuerza
  `opacity: 1` para que el apagado de 0 % no lo alcance.
- **D8 · Semántica ARIA.** No se duplican `role`/`aria-value*`: el
  `<progress>` nativo ya se expone como `progressbar` con `valuemin`,
  `valuemax` y `valuenow` (el máximo lo da el atributo `max`), y añadir ARIA
  crearía dos fuentes de verdad para el valor. El indeterminado no lleva
  `value` ni `aria-valuenow`, así que no anuncia porcentaje.
- **D9 · Alto del lineal.** Los 12dp del componente en Figma son el bounding de
  la onda; el token `Height` es 4dp y la barra plana no necesita reservarlos.

## 6. Verificación

```
.\tools\ds-probe.ps1 -Page preview/progress.html -Repo design-system\.worktrees\overlays -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\progress-kit.js
  → 272 comprobaciones, failed: [], console: []

.\tools\ds-probe.ps1 -Page preview/progress.html -Repo design-system\.worktrees\overlays -Width 320 -Height 800 -Mode json -Local
  → console: []; con el probe: docOverflowX 0, failed: []

node tools\css-audit.js <worktree>   → PROBLEMAS: 0 (588 definidas / 565 usadas)
node tools\motion-audit.js <worktree> → sin entradas de progress (P1 0)
```

RTL comprobado con `dir="rtl"`: el stop pasa al extremo izquierdo de la pista
(480 de 480) y el `<progress>` llena de derecha a izquierda.

## 7. Accesibilidad

- `role="progressbar"` implícito del `<progress>` en las 17 instancias (7
  lineales visibles + 10 circulares ocultas), con nombre desde `<label for>`; el
  `value`/`max` nativos dan el rango. Las indeterminadas no llevan `value` ni
  `aria-valuenow`.
- El porcentaje visible (`m3-progress__value`) y los puntos decorativos llevan
  `aria-hidden`; el stop es un `span` aria-oculto.
- `prefers-reduced-motion`: sin barrido ni giro; el lineal determinado cambia de
  valor sin transición y la pista circular tampoco anima el hueco.
- El 0 % circular no pinta arco (antes anunciaba visualmente un punto de
  «empezado» que el valor no respaldaba).
