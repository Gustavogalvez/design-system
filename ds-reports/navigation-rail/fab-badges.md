# Auditoría — FAB anidado y badges del Navigation rail

**Rama:** `feat/nav-rail-expressive`
**Commit auditado:** `a027860` — *fix(navigation-rail): icono del FAB anclado y contenedor modal oculto al cerrar*
**Historial:** `7571d19` → `dde065d` (subrayado, elevación, anclaje, `:has`) → `0cb537b` (hover) → `2abf769` (morph reversible) → `8a4630d` (glifo del menú) → `a027860` (icono anclado)
**Archivos:** `src/components/navigation-rail.css`, `src/components/fab.css`, `src/components/badge.css`, `preview/navigation-rail.html`
**Método:** Chrome headless 158 vía CDP (1 440 × 1 100, DPR 1), muestreo por `requestAnimationFrame`, fotogramas congelados con `document.getAnimations()` + `currentTime` para inspeccionar el morph, `getBoundingClientRect`/`getComputedStyle`, `elementFromPoint`, lectura de píxel y `Accessibility.getPartialAXTree`. Nada del repo fue modificado; las mutaciones (narrow, 200 %, `aria-current`, tamaños, textos) se hacen solo en la página cargada.

> **Vigencia.** La suite se repitió sobre `a027860` (árbol limpio). Después llegó `2bd3a77`, que solo ajusta la especificidad del glifo del menú: no toca las reglas del FAB ni del badge. Las cifras son de `a027860`; las de commits anteriores solo aparecen en «Corregido».

---

## Veredicto

**Pasa, sin P1 ni P2.** El anclaje del icono está cerrado: a **16 px en el 100 % de los fotogramas** en ambos sentidos y en RTL (`maxDelta 0.00`), el morph es reversible y la etiqueta ya no se comprime a mitad de palabra. Solo quedan P3 de variantes y de detalle.

| # | Criterio | Resultado |
|---|---|---|
| 1 | FAB colapsado 56×56 centrado, elevación 0, sin tapar destinos; Extended al expandir | **Pasa** |
| 2 | Morph al alternar; etiqueta recortada; reduce inmediato | **Pasa** |
| 3 | Header crece y empuja; tab menú → FAB → destinos | **Pasa** |
| 4 | FAB sin etiqueta = 56 en ambos estados | **Pasa** |
| 5 | Badge colapsado en la esquina del icono; expandido junto a la etiqueta | **Pasa** (vertical aún del ítem, P3-4) |
| 6 | Punto 6 / grande 16, `pointer-events`, sin alterar target ni alto, legible sobre la píldora activa | **Pasa** |
| 7 | `forced-colors`, reduced, RTL real, 200 % de texto | **Pasa** (reduced a 1 ms, P3-5) |
| 8 | Regresiones en `.m3-fab` y `.m3-badge` fuera del rail | **Pasa** |

---

## Morph — anclaje verificado

El FAB del rail usa ahora `justify-content: flex-start`, `padding-inline: 16px` fijo y `max-inline-size: 100%`; la etiqueta, `flex: 0 1 auto`, `min-inline-size: 0`, `max-inline-size: 0 → 30ch`, `overflow: hidden` y `text-overflow: ellipsis`.

| Dirección | Ancho | Fotogramas con ancho distinto | `iconLeft` | Salto máximo del icono |
|---|---|---|---|---|
| Expandir | 56 → **99.45** (pico) → 98.86 | **29** | **16 en todos** | **0.00 px** |
| Colapsar | 98.86 → 92.33 → 74.61 → 58.89 → **56** | **13–14** | **16 en todos** | **0.00 px** |
| Colapsar en RTL | 96 → 79.03 → 63.14 → 56.03 → 56 | — | inset derecho **16 en todos** | **0.00 px** |

Coincide con `rail-fab-icon-anchor.js`: `iconJump: 0`, rango 16–16, FAB 56 ↔ 99.45. Desaparecen la excursión a 1,7/2,77 px y los saltos de 10,3/5,2 px de `2abf769`.

Etiqueta durante el morph (fotogramas congelados):

| t (ms) | Expandir: ancho / etiqueta | Colapsar: ancho / etiqueta |
|---|---|---|
| 0 | 56 / 0 | 96 / 40 |
| 100 | 83.69 / 19.69 | 70.39 / 14.39 |
| 250 | 99.36 / **34.86** (completa) | 56 / 0 |
| 400 | 99.03 / 34.86 | 56 / 0 |

Sin cambio de `display` (siempre `block`), sin compresión a mitad de palabra (la etiqueta sigue un ancho propio, no el `flex-shrink`) y sin tocar el icono. `22-collapsed-settled.png`: `+` centrado, sin elipsis suelta; `21-expanded-settled.png`: `Crear` completo.

### Etiquetas largas — corregido

`max-inline-size: 100%` ata el FAB al ancho útil del header (228 en el rail de 260) y la etiqueta recorta con elipsis:

| Etiqueta | FAB | ¿Cabe en 260? | Etiqueta |
|---|---|---|---|
| «Crear colección nueva» (21) | 206,2 | sí | completa |
| «Crear una colección de referencias visuales nueva» (49) | **228** | **sí** (antes 301, desbordaba 57 px) | 164 px, elipsis (scroll 319) |
| la misma a 200 % | **228** | **sí** (antes 554) | 124 px, elipsis (scroll 607) |

---

## Sin regresiones en lo ya corregido

| Punto | Medición en `a027860` |
|---|---|
| Subrayado del `<a>` | `none` en colapsado, expandido, hover, foco y `forced-colors` |
| Elevación del FAB anidado | Reposo, hover, foco y pulsado: `--m3-fab-elevation: none`, `box-shadow: none` (capa 0.08/0.10) |
| FAB sin etiqueta | **56 × 56** en ambos estados, icono a 16 |
| `.m3-fab--small` sin etiqueta | **40 × 40**, radio 12 — icono descentrado (P3-1) |
| Badge 16 | 197–213 × 427–443: borde derecho = icono (0), superior −6, solape 16 × 10, `pointer-events: none`, ítem 64, `aria-hidden` |
| Badge expandido | 8 px tras la etiqueta, por encima de la píldora activa |
| Nombre accesible | `link` «Explorar»; nodo del badge `ignored` |
| Reduced | FAB y etiqueta a 0.001 s (P3-5) |
| `forced-colors` | Etiqueta invisible en colapsado; FAB con borde `1px`; badge sólido |
| Regresiones externas | `fab.html` (level-3), `badge.html` (21.6×16, punto 6, ancla −3/−3), `navigation-bar.html` (−8/−4) intactos |

---

## Hallazgos restantes (todos P3)

### P3-1 · `.m3-fab--small` con el icono descentrado 8 px

El `padding-inline: 16px` fijo de la regla del rail también se aplica al FAB de 40: la caja de contenido queda en 8 px y el icono de 24 se coloca en 16–40, pegado al borde final (inset 16 / **0**; centro +8 respecto de la caja). Ocurre en colapsado y expandido. El tamaño y el radio son correctos (40 × 40, radio 12). Se arregla con `padding-inline: calc((var(--m3-fab-size) - var(--m3-fab-icon-size)) / 2)` o excluyendo `.m3-fab--small` de la regla.

### P3-2 · `.m3-fab--small` con etiqueta morpha a Extended

`:has(> .m3-navigation-rail__fab-label)` no distingue tamaño: small + etiqueta termina en **98,86 × 40 con radio 16** (el radio de small es 12).

### P3-3 · Elipsis transitoria durante el morph

`text-overflow: ellipsis` se aplica mientras la etiqueta está recortada por su propio ancho: al 100 % del expandir se lee **«C…»** (`19-expand-100ms.png`) antes de «Crear». En el estado final no aparece (scroll 35 = client 35) y en el colapsar la etiqueta se desvanece, pero el parpadeo de la elipsis durante 100–200 ms se nota. Se evita con `text-overflow: clip` mientras el ancho de la etiqueta anima (p. ej. aplicando la elipsis solo en el estado expandido ya asentado) o dejando que recorte el contenedor.

### P3-4 · El offset vertical del badge sigue anclado al ítem

`inset-block-start: var(--space-1)` no depende del icono: con 24 queda 6 px sobre su borde superior, con 20 son 8 y con 32 son 2; a 200 % el token sube a 8 px y el badge crece a 21 × 32. El horizontal ya es exacto en los tres tamaños.

### P3-5 · Con reduced motion el FAB y la etiqueta quedan en 1 ms, no en `none`

El bloque `prefers-reduced-motion` del rail sigue sin incluir `.m3-navigation-rail__fab` ni `.m3-navigation-rail__fab-label`. Funcionalmente es inmediato (0.001 s).

---

## Corregido en el camino

| Hallazgo | Estado |
|---|---|
| **P1** FAB `<a>` subrayado | Corregido (`text-decoration: none` en `.m3-fab`) |
| **P1** Morph solo al expandir | Corregido (`interpolate-size` en la base) |
| **P2** Hover/foco/pulsado con elevación del FAB suelto | Corregido (`level-0` en los tres) |
| **P2** Anclaje del badge con un `12` fijo | Corregido (token del icono) |
| **P2** `--expanded` imponía geometría Extended a cualquier FAB | Corregido con `:has(> label)` |
| **P2** Colapso no reversible (salto a 48 px) | Corregido (etiqueta en flujo) |
| **P2** Icono no anclado (1,7–2,8 px del borde) | **Corregido** (`flex-start` + padding 16 fijo): 16 px en todos los fotogramas |
| **P3** Badge sin nombre accesible | Corregido (`aria-hidden`, «Explorar») |
| **P3** Etiquetas largas desbordaban el rail | Corregido (`max-inline-size: 100%` + elipsis) |

---

## Evidencia

| Archivo | Contenido |
|---|---|
| `verify-a027860.json` | Suite completa en `a027860`: subrayado, elevaciones, morph con icono, anclaje, AX, badge, regresiones |
| `morph-2abf769.json` | Curva por fotograma del morph (ancho, icono, etiqueta) |
| `pass6-a027860.json` | Tamaños asentados, etiquetas largas, RTL, reduced y forced-colors |
| `pass7-a027860.json` | Icono en `--small`, frames de morph y longitudes |
| `pass8-a027860.json` | Fotogramas congelados (0/100/250/400 ms) con `getAnimations` |
| `19-expand-*.png`, `20-collapse-*.png` | Morph congelado; `19-expand-100ms.png` muestra la elipsis transitoria |
| `21-expanded-settled.png`, `22-collapsed-settled.png` | Estados finales limpios |
| `09`, `10`, `12`–`18`, `01`–`08` | Capturas de rondas anteriores |

Scripts de medición fuera del repo: `%TEMP%\opencode\ds-audit\` (`verify.mjs`, `morph2.mjs`, `pass6.mjs`, `pass7.mjs`, `pass8.mjs`).
