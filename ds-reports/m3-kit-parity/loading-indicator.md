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
| Giro | 90° por paso + 360° global = 990°/ciclo | 720°/ciclo (2 vueltas) | **corregido**: 990° |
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
  `clip-path: polygon()` (64 vértices por fotograma, ocho fotogramas de
  0 % a 100 %, cerrando con el primero). No se anima `d`: **Chrome 158 no
  interpola `d`** (verificado con dos fotogramas y con el ciclo completo: el
  valor computado no cambia y `getKeyframes()` devuelve los fotogramas
  intermedios sin la propiedad). `polygon()` sí interpola, con los mismos 64
  vértices en los ocho fotogramas.
- El ciclo pasa a `7 × 0.8 · duration-long` = **2,8 s**; el giro a **990°** por
  ciclo (141,43° por paso), lineal.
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
| Fotogramas del ciclo | 1 arco (dasharray 2→55) | **8 × 64 vértices** | 7 pasos + cierre |
| Caja del paso 1 | 38 | **34 × 33,03** | 33 × 34 |
| Caja del paso 4 | 38 | **29,99 × 30** | 30 × 30 |
| Caja del paso 6 | 38 | **28 × 28** | 28 × 28 |
| Ciclo | 1,5 s | **2,8 s** | 7 × 400 ms |
| Giro por paso | 240°/s continuo | **141,43°** por paso | 90° + global |
| Proporción 24/48/96/240 | 19/38/76/190 | **19/38/76/190** | 38/48 |

Comprobado con el reloj de la animación (`currentTime`): en 100 ms el polígono
está entre el paso 1 y el 2 y el giro va en 35,36°; en 2800 ms el polígono es
idéntico al de 0 ms (el ciclo cierra sin salto).

## 5. Desviaciones y descartes

- **D1 · Siluetas.** El kit publica siete trazados vectoriales que el espejo
  REST no expone. Se reconstruyen los siete polígonos de `MaterialShapes` con el
  algoritmo de esquinas de `RoundedPolygon` (`expectedRoundCut = R · cot(A/2)`,
  reparto por lado) y se muestrean a 64 vértices. La caja estática de cada paso
  coincide con la del kit (±1 dp), pero el contorno es una aproximación: no es
  el trazado original. Los vértices de `MaterialShapes` sí son los del código.
- **D2 · `d` no se anima.** Chrome 158 acepta `d` como propiedad
  (`CSS.supports` da `true`) pero no interpola sus fotogramas; con el ciclo
  completo, los seis fotogramas intermedios se quedan sin la declaración. Por
  eso la mutación usa `clip-path: polygon()`. Es la misma forma, con 64 vértices
  explícitos en lugar de 48 cúbicas.
- **D3 · Interpolación lineal.** Compose muta con un muelle (damping 0,6) y el
  kit encadena los pasos con `emphasized`. Aquí la interpolación es lineal: el
  ciclo del kit es de 400 ms por paso y con siete rebotes por ciclo el giro se
  lee como un tirón. Con lineal el giro queda a 354°/s constante.
- **D4 · Cadencia.** Se toma la del kit (400 ms) y no la de Compose (650 ms por
  mutación, 4666 ms de giro global). Son dos relojes distintos: el kit manda
  como referencia de la campaña; la descomposición del giro (90° por paso + 360°
  global) sí viene de Compose, porque el kit no publica el giro.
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
  → 63 comprobaciones, failed: [], console: []
.\tools\ds-probe.ps1 -Page preview/loading-indicator.html -Repo design-system\.worktrees\overlays -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\loading-indicator-kit.js
  → failed: [], console: [], docOverflowX 0
node tools\css-audit.js <worktree>     → PROBLEMAS: 0
node tools\motion-audit.js <worktree>  → P1 0; sin entradas de loading-indicator
```

Movimiento reducido medido con Chrome real
(`--force-prefers-reduced-motion`, `tools/probes/loading-indicator-reduced.js`):

```
reduce true · animation m3-loading-indicator-pulse · 4.2s · infinite
rotate 0deg · clip-path fijo en el paso 1 · keyframes solo de opacidad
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
