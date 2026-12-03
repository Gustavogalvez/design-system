# Loading indicator — paridad con el Material 3 Design Kit

**Veredicto: anatomía equivocada corregida.** El paquete dibujaba un **arco con
trazo de 4 dp que gira y crece**, es decir, el *progress indicator* circular
indeterminado. El kit publica otra cosa: una **forma sólida** (relleno, sin
trazo) que muta entre **siete formas Material** con cadencias de 400 ms. Además
el ciclo era 1,5 s cuando el kit publica 2,8 s. Se reescribe la forma y el
movimiento; tamaño (48/38), colores (`primary`; `on-primary-container` sobre
`primary-container`) y la ausencia de caja ya estaban bien y se conservan.

Fecha: 2026-12-03 · Rama `parity/overlays` · Base `aa43c03`
Fuente: espejo `figma/material3` — página **Loading & progress** (`55141:14252`),
set `Loading indicator` (`58005:8555`), sus 14 variantes y las secciones
`58005:8551` / `58005:7966`. Consultas con `figma-local.mjs` (`tree`, `node`,
`var`, `kit-sets`).
Contraste secundario: tokens y código de `androidx.compose.material3`
(`LoadingIndicator.kt`, `LoadingIndicatorTokens.kt`, `MaterialShapes.kt`) y
`androidx.graphics.shapes` (`RoundedPolygon.kt`, `CornerRounding.kt`), que es
donde el kit y el paquete se separan sin que se note.
Medición: `tools/ds-probe.ps1` + `tools/probes/loading-indicator-kit.js`,
Chrome 158 local, `deviceScaleFactor 1`, fuentes cargadas.

## 1. Anatomía en el kit

El set `Loading indicator` (`58005:8555`) tiene dos propiedades: `Steps` (1–7) y
`Show container` (False/True) → **14 variantes**. Cada variante mide 48 × 48 y
contiene:

| Pieza | Nodo | Medida | Relleno |
|---|---|---|---|
| Contenedor (solo `Show container=True`) | `58005:8560` | elipse 48 × 48 | `primary-container` `#EADDFF`, sin efectos |
| «Shape container» | `58005:8557` | frame 38 × 38 | ninguno |
| «Shape» | `58005:8558` y ss. | vector 28–34 | `primary` `#6750A4`; contenido, `on-primary-container` `#4F378A` |

- **Sin trazo.** Los siete vectores del kit traen `strokes: []` y relleno
  sólido: la forma activa es una silueta rellena, no un arco. Compose lo
  confirma (`drawPath(..., style = Fill)`), y el `strokeWeight: 5.578` que queda
  en el JSON del nodo es residuo del original, no un trazo aplicado.
- **Caja estática por paso** (la del vector, dentro del frame de 38):
  33 × 34 · 34 × 34 · 34 × 32 · 30 × 30 · 34 × 34 · 28 × 28 · 30 × 30. La forma
  crece y se encoge al mutar; no hay «tamaño fijo».
- **Contenedor sin caja.** El círculo de 48 lleva solo `primary-container`: ni
  borde, ni sombra, ni elevación. **No existe variante `surface` + sombra**; el
  kit no publica `effects` en ninguna de las 14 variantes.
- **Cadencia.** Cada variante encadena a la siguiente con `AFTER_TIMEOUT` +
  `SMART_ANIMATE` de **400 ms** y curva `(0.2, 0, 0, 1)` — la `emphasized` de
  M3. Siete pasos → **ciclo de 2,8 s**. El kit no publica el giro; Compose lo
  reparte en 90° por mutación (`morphProgress · 90 + targetAngle`) más un giro
  global de 360° cada 4666 ms.
- **Formas.** Compose usa los siete polígonos `SoftBurst`, `Cookie9Sided`,
  `Pentagon`, `Pill`, `Sunny`, `Cookie4Sided` y `Oval`
  (`LoadingIndicatorDefaults.IndeterminateIndicatorPolygons`), y escala el
  conjunto por `ActiveSize / min(ContainerWidth, Height)` = 38/48.

## 2. Diferencias encontradas

| Categoría | Kit | Paquete (antes) | Resultado |
|---|---|---|---|
| Anatomía | forma **rellena** | **arco** con `stroke-width: 4` | **corregido**: relleno |
| Pasos | 7 formas que mutan | arco que crece 2→55 y gira | **corregido**: 7 fotogramas |
| Ciclo | 7 × 400 ms = **2,8 s** | 1,5 s (3 × `duration-long`) | **corregido**: 2,8 s |
| Giro | 90° por paso + 360° global = 990°/ciclo | 720°/ciclo (2 vueltas) | **corregido**: 3 vueltas (1080°) |
| Caja de la forma | 28–34 dp según el paso | 38 dp constante | **corregido**: cajas del kit |
| Tamaño / proporción | 48 · activo 38 | 48 · 38 | igual |
| Color suelto / contenido | `primary` · `on-primary-container` | los mismos | igual |
| Contenedor | `primary-container`, radio full, sin sombra | igual | igual (ya correcto) |
| Caja del contenedor | ninguna | ninguna | igual |
| `surface` + sombra | no existe | no existía | nada que hacer |
| Panel con etiqueta | no existe en el kit | extensión del paquete | se mantiene (D5) |

## 3. Cambios aplicados

`src/components/loading-indicator.css`

- La forma pasa a un **relleno** y la mutación se anima con
  `clip-path: polygon()` (128 vértices por fotograma, ocho fotogramas de
  0 % a 100 %, cerrando con el primero). No se anima `d`: **Chrome 158 no
  interpola `d`** (verificado con dos fotogramas y con el ciclo completo: el
  valor computado no cambia y `getKeyframes()` devuelve los fotogramas
  intermedios sin la propiedad). `polygon()` sí interpola, con los mismos 128
  vértices en los ocho fotogramas.
- El ciclo pasa a `7 × 0.8 · duration-long` = **2,8 s**; el giro a **1080°** por
  ciclo (154,29° por paso), lineal. Ver la re-verificación: con 990° el cierre
  no es continuo.
- El bloque de movimiento reducido deja la forma quieta (sin giro ni mutación) y
  conserva el pulso de opacidad 0,75–1 cada 1,5 ciclos (4,2 s).
- Los comentarios de cabecera documentan la geometría medida, la cadencia, la
  desviación de siluetas y el motivo de usar `clip-path`.

`preview/loading-indicator.html`

- Las 17 instancias cambian `<circle cx="19" cy="19" r="17">` por
  `<rect width="38" height="38">` (el SVG recorta con el polígono; la caja y el
  `viewBox` de 38 no cambian).
- Textos: «arco que gira y crece» → «forma sólida que gira y muta»; trazo de 4 →
  relleno de 28–34; «anillo» → «forma». La emulación de movimiento reducido
  pasa a `rotate: 0deg` + pulso.
- El resto del preview (tamaños, contraste, tema claro, RTL, panel) se conserva:
  ni los roles ni los textos de accesibilidad cambian.

La clase pública `.m3-loading-indicator__arc` se mantiene (ahora sobre un
`<rect>`); el contrato `raíz > __shape > __ring > __arc` no se rompe.

## 4. Mediciones

`tools/probes/loading-indicator-kit.js` mide las 17 instancias del preview y los
ocho fotogramas del ciclo. Antes/después:

| Medida | Antes | Después | Kit |
|---|---|---|---|
| Relleno / trazo | `stroke-width: 4`, `fill: none` | `fill`, `stroke: none` | relleno |
| Fotogramas del ciclo | 1 arco (dasharray 2→55) | **8 × 128 vértices** | 7 pasos + cierre |
| Caja del paso 1 | 38 | **33,14 × 34** | 33 × 34 |
| Caja del paso 2 | 38 | **34 × 33,61** | 34 × 33,58 |
| Caja del paso 4 | 38 | **29,99 × 30** | 30 × 30 |
| Caja del paso 6 | 38 | **28 × 28** | 28 × 28 |
| Ciclo | 1,5 s | **2,8 s** | 7 × 400 ms |
| Giro por paso | 240°/s continuo | **154,29°** por paso | 90° + global |
| Giro por ciclo | 720° | **1080° (3 vueltas)** | — (no publicado) |
| Proporción 24/48/96/240 | 19/38/76/190 | **19/38/76/190** | 38/48 |

Las cajas del kit salen del espejo (`absoluteBoundingBox` del vector dentro del
frame de 38): 33 × 34, 34 × 33,58, 34 × 32, 30 × 30, 34 × 34, 28 × 28 y 30 × 30.
La sonda las comprueba con 0,35 dp de tolerancia; con 1,2 dp una caja
transpuesta pasaba inadvertida.

Comprobado con el reloj de la animación (`currentTime`): en 100 ms el polígono
está entre el paso 1 y el 2 y el giro va en 38,6°; en 2800 ms el polígono y el
giro son idénticos a los de 0 ms (1080° ≡ 0, el ciclo cierra sin salto).

## 5. Desviaciones y descartes

- **D1 · Siluetas.** El kit publica siete trazados vectoriales que el espejo
  REST no expone. Se reconstruyen los siete polígonos de `MaterialShapes` con el
  algoritmo de esquinas de `RoundedPolygon` (`expectedRoundCut = R · cot(A/2)`,
  reparto por lado) y se muestrean a 128 vértices. La caja estática de cada paso
  coincide con la del kit (±0,2 dp), pero el contorno es una aproximación: no es
  el trazado original. Los vértices de `MaterialShapes` sí son los del código.
- **D2 · `d` no se anima.** Chrome 158 acepta `d` como propiedad
  (`CSS.supports` da `true`) pero no interpola sus fotogramas; con el ciclo
  completo, los seis fotogramas intermedios se quedan sin la declaración. Por
  eso la mutación usa `clip-path: polygon()`. Es la misma forma, con 128 vértices
  explícitos en lugar de 48 cúbicas.
- **D3 · Interpolación lineal.** Compose muta con un muelle (damping 0,6) y el
  kit encadena los pasos con `emphasized`. Aquí la interpolación es lineal: el
  ciclo del kit es de 400 ms por paso y con siete rebotes por ciclo el giro se
  lee como un tirón. Con lineal el giro queda a 386°/s constante.
- **D4 · Cadencia y cierre del giro.** Se toma la cadencia del kit (400 ms) y no
  la de Compose (650 ms por mutación, 4666 ms de giro global). La descomposición
  del giro (90° por paso + 360° global) viene de Compose, porque el kit no
  publica el giro, pero el total no puede ser 990°: una animación CSS reinicia el
  reloj en cada vuelta y el último fotograma tiene que coincidir con el primero.
  1080° (3 vueltas) es el múltiplo de 360 más cercano a 990°.
- **D5 · Panel con etiqueta.** `--panel` (surface-container-high, radio 28,
  etiqueta opcional) no existe en el kit: es una extensión del paquete y se
  mantiene tal cual. La variante del kit es `--contained`.
- **D6 · `surface` + sombra.** No se implementa porque **no existe**: el
  contenedor del kit es `primary-container` sin efectos. Cualquier variante con
  sombra sería invención, no paridad.
- **D7 · Marcado.** El `<circle>` pasa a `<rect>` clipeado. Un consumidor con el
  marcado antiguo vería un disco relleno: el cambio se documenta en la cabecera
  del componente y en el preview.

## 6. Verificación

```
.\tools\ds-probe.ps1 -Page preview/loading-indicator.html -Repo design-system\.worktrees\overlays -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\loading-indicator-kit.js
  → 65 comprobaciones, failed: [], console: []
.\tools\ds-probe.ps1 -Page preview/loading-indicator.html -Repo design-system\.worktrees\overlays -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\loading-indicator-kit.js
  → failed: [], console: [], docOverflowX 0
node tools\css-audit.js <worktree>     → PROBLEMAS: 0
node tools\motion-audit.js <worktree>  → P1 0; sin entradas de loading-indicator
```

Movimiento reducido medido con emulación real de Chrome
(`Emulation.setEmulatedMedia`, `prefers-reduced-motion: reduce`,
`tools/probes/loading-indicator-adv-perf.js`):

```
animation m3-loading-indicator-pulse · 4.2s · infinite
rotate 0deg · clip-path fijo en el paso 1 · opacidad 0.75 ↔ 1
consola: []
```

## 7. Accesibilidad

- `role="progressbar"` sin `aria-valuenow` en las 12 instancias sueltas y
  contenidas (las otras 5 son paneles `status`): indeterminado, no se anuncia
  porcentaje. Nombre desde `aria-label`; el SVG (`__shape`) sigue
  `aria-hidden="true"`.
- Los paneles usan `role="status"` con etiqueta visible o con texto oculto, y el
  contenedor que carga lleva `aria-busy="true"`.
- `prefers-reduced-motion: reduce`: sin giro ni mutación; queda el paso 1 quieto
  con un pulso de opacidad 0,75–1 cada 4,2 s (~0,24 Hz). Es un fundido, no un
  desplazamiento: no hay estímulo vestibular y queda lejos del umbral de
  parpadeo de 3 Hz. El suelo de 0,75 conserva el 3:1 de contraste para
  elementos no textuales; WCAG 2.3.3 no aplica (no lo dispara una interacción).
- Colores forzados: la forma pasa a `Highlight` y los contenedores recuperan
  borde de sistema sobre `Canvas`.
- La forma no lleva información: retirarla no cambia el nombre ni el estado que
  anuncia el rol.

## 8. Re-verificación adversaria

Sonda propia sobre el commit `d95a36d`, con Chrome 158 local. Tres hallazgos,
dos corregidos; el resto del informe se confirma.

### P1 · El ciclo no cerraba: salto de 270° cada 2,8 s (corregido)

El informe afirmaba «990° en total, múltiplo de 90°, así que el reinicio no
salta». Falso: una animación CSS reinicia el reloj en cada vuelta, así que lo que
importa es el resto módulo 360° (990 ≡ 270°), no que sea múltiplo de 90°. La
silueta del paso 1 (SoftBurst) solo tiene simetría de 180° — medido sobre una
rejilla de 1 dp: 0 px de diferencia a 180°, 200 px a 90° y a 270°.

Medición sobre píxeles pintados (`tools/probes/loading-indicator-adv-loop.js`,
máscara de tinta a 0,5 px por `elementFromPoint`):

| Comparación | Tinta distinta |
|---|---|
| 2799 ms → 0 ms (cierre del ciclo) | **193,5 px²** en un fotograma |
| 199 ms → 200 ms (referencia, 1 ms) | 3,5 px² |
| Nodos de paso, ±1 ms (peor: 1600 ms) | 13,0 px² |

Un 27 % de la silueta (193,5 de 710 px²) cambiaba en un solo fotograma: un giro
seco de 90° equivalente, una vez por ciclo, y repetido en la vuelta siguiente.

Corrección: el total pasa a **1080°** (tres vueltas, 154,29° por paso), el
múltiplo de 360° más cercano a 990°. Tras el cambio, la tinta del inicio de la
primera vuelta y de la tercera es idéntica (**0 px²**) y el residuo a 2799 ms es
el movimiento normal de 0,39° en 1 ms. El giro sigue siendo monótono (sin
retrocesos), sin acumularse con la mutación: 1079,6° recorridos en 2,8 s.

### P2 · Facetas en el tamaño máximo (corregido)

Con 64 vértices, la cuerda se separaba del contorno de referencia **0,568 dp**,
que a 240 dp son **3,6 px**: en la captura a 3× se veían tramos rectos y esquinas
achafianadas donde el kit tiene curvas, justo en el tamaño que el preview anuncia
como máximo. Sube a **128 vértices**: la separación máxima queda en 0,193 dp
(**1,2 px** a 240 dp, 0,19 px a 48 dp) y el contorno ya no muestra facetas.
El coste medido no cambia: 180 fotogramas en 3 s, p95 16,7 ms y ningún fotograma
por encima de 20 ms con las 17 instancias animando. El bloque de fotogramas pasa
de 8,1 a 15,4 KB de CSS.

Escalado comprobado con la tinta real, no con la caja del elemento:

| Tamaño | Área de tinta / 48² | Caja / 48 |
|---|---|---|
| 24 | 0,250 | 0,49 |
| 48 | 1,000 | 1,00 |
| 96 | 4,000 | 2,00 |
| 240 | 25,00 | 5,00 |

El `clip-path` resuelve en unidades del `viewBox` (38), no en px CSS: a 240 no se
convierte en un cuadrado ni se degrada el contorno.

### P2 · La caja del paso 1 estaba transpuesta (corregido)

El informe daba por buena «34 × 33,03» contra «33 × 34» del kit. Es una
transposición, no una coincidencia: la tolerancia de ±1,2 dp de la sonda la
tragaba. Del espejo, el `absoluteBoundingBox` de cada vector dentro del frame de
38 da 33 × 34, 34 × 33,58, 34 × 32, 30 × 30, 34 × 34, 28 × 28 y 30 × 30; los
otros seis pasos coincidían a 0,01–0,03 dp. Se gira el conjunto de SoftBurst 90°
(la orientación no la expone el espejo, que no tiene trazados) y la caja queda en
33,14 × 34. La sonda oficial pasa a comprobar las cajas con 0,35 dp.

### P2 · El centro de masas del pentágono orbita 1,15 dp (documentado, no se toca)

El pivote del giro es el centro de la caja (`transform-box: view-box`,
`transform-origin: 50% 50%`). En seis de los siete pasos el centro de masas
coincide con él (0,00 dp); en el pentágono está 1,15 dp por debajo, así que al
girar describe un círculo de ese radio (medido también sobre la tinta: 1,12 px a
48 dp). Es consecuencia de centrar por caja, que es lo que hacen el kit y
Compose; recentrar por centro de masas quitaría la órbita pero movería la caja
estática del paso. Se deja y se documenta.

### Confirma lo que el informe ya decía

- **Sin trazo**: `stroke: none` en las 17 instancias, `stroke-width` con el valor
  por defecto del SVG (1) pero sin pintar; en colores forzados `fill: Highlight`
  (medido `rgb(26, 235, 255)`) y sin trazo.
- **Caja 48 y forma dentro**: raíz 48 × 48, activa 38, radio máximo de la tinta
  18,24 dp (el contenedor admite 24); 0 muestras de tinta fuera de la caja.
- **Ocho fotogramas, sin repetidos ni congelados**: áreas 704,4 / 842,6 / 808,4 /
  681,3 / 765,0 / 440,1 / 630,3 dp²; ningún par de muestras a 10 ms con
  desplazamiento < 15 % de la media ni > 3,2×; sin autocortes ni pliegues
  angulares en los ocho fotogramas **ni en los 21 intermedios** de la
  interpolación (comprobado en matemáticas, no solo en pantalla).
- **400 ms por paso**: `offsets` 1/7 exactos y duración 2800 ms.
- **Contraste**: 13,06:1 la forma suelta sobre `surface` y 6,10:1 la contenida;
  con el suelo del pulso (0,75) quedan 7,62:1 y 3,60:1, por encima de 3:1.
- **Movimiento reducido**: con emulación real de `prefers-reduced-motion`,
  `animation: m3-loading-indicator-pulse 4.2s` es la única animación viva,
  `rotate: 0deg` constante, `clip-path` congelado en el paso 1 y opacidad
  0,75 ↔ 1 a 0,24 Hz. Sin giro, sin mutación, sin estímulo vestibular.
- **Accesibilidad**: el árbol real de Chrome da 12 `progressbar` con nombre y
  `value: null` (indeterminado; `valuemin`/`valuemax` por defecto 0/100) y 5
  `status`; todas con `aria-label` o etiqueta visible/oculta. El contrato
  `raíz > __shape > __ring > __arc` se cumple en las 17 instancias y no queda
  ningún `__track`.
- **320 px**: sin desborde horizontal con texto al 100 % y al 200 %; el panel
  mide 224 y su etiqueta no se recorta. (`preview.html`, el índice del paquete,
  desborda 208 px a 320 desde la versión inicial `49a115e`: es anterior a este
  componente y queda fuera del alcance.)
- `css-audit` PROBLEMAS 0; `motion-audit` P1 0 y sin entradas de
  loading-indicator.

### Sondas

| Archivo | Qué mide |
|---|---|
| `tools/probes/loading-indicator-adv-motion.js` | anatomía, 8 fotogramas, giro, centro, tinta, reduced, a11y |
| `tools/probes/loading-indicator-adv-loop.js` | continuidad del cierre sobre píxeles pintados |
| `tools/probes/loading-indicator-adv-geom.mjs` | 128 vértices, autocortes y pliegues, cajas |
| `tools/probes/loading-indicator-adv-centre.mjs` | centro de masas y simetría rotacional |
| `tools/probes/loading-indicator-adv-sizes.js` | escalado 24/48/96/240 por área de tinta |
| `tools/probes/loading-indicator-adv-perf.js` | fotogramas reales y movimiento reducido |
| `tools/probes/loading-indicator-adv-a11y.js` | árbol de accesibilidad y colores forzados |
| `tools/probes/loading-indicator-adv-320.js` | 320 px y texto al 200 % |
| `tools/probes/loading-indicator-shapes.mjs` | autoría: regenera los 8 polígonos (`--check`, `--metrics`, `--write`) |

