# Navigation rail — auditoría de badges

**Veredicto: PASS con reservas** — 0 P1, 2 P2, 4 P3.

Fecha: 2026-12-02 · Rama `feat/nav-rail-expressive` · HEAD `ab003e2` (0.3.0).
Archivos auditados: `src/components/navigation-rail.css` (bloque 490-506),
`src/components/badge.css` (82-157) y `preview/navigation-rail.html` (558-560).
Chrome 158.0.8127.89 headless por CDP (`deviceScaleFactor 1`, fuentes esperadas).
No se modificó el repositorio; los probes viven en
`%TEMP%\opencode\ds-badges\` y las capturas en
`ds-reports/navigation-rail/badges/`.

> Nota de trazabilidad: el árbol se movió durante la sesión
> (`0ea9ef8` → `ab003e2`, incluida la unificación de la tinta del activo
> horizontal). Todas las cifras de este informe se re-midieron contra
> `ab003e2`; el bloque de badge no cambió entre esas revisiones.

## Criterios

| # | Criterio | Resultado | Evidencia medida |
|---|---|---|---|
| 1 | Colapsado: esquina superior derecha **del icono**, con solape, en 96 y en narrow 80 | **PASS con reservas** (P3-1, P2-1) | 16×16: centro exactamente en el borde derecho del icono, 2 px por debajo de su borde superior; solape 8×10 px. Mismo anclaje relativo en 80. Punto: centro 5 px dentro, solape 0. `999+`: centro 9,5 px a la derecha de la esquina. |
| 2 | Expandido: badge **después de la etiqueta**, en la fila, sin desbordar 220–360 | **PASS** (P3-2) | Preview real tras pulsar el menú: etiqueta termina en 181,83, badge empieza en 193,83 (12 px), 16×16 centrado en el ítem de 64; `scrollWidth = clientWidth = 260`. En 220 y 360 igual; 999+ a 220 con etiqueta de 44 caracteres termina justo en el borde de la píldora, 16 px dentro del rail. |
| 3 | Punto de 6 y grande de 16; el contenedor no cambia la caja | **PASS** | `getBoundingClientRect` del badge = 6×6 y 16×16; el wrapper mide lo mismo que el badge; `min-inline/block-size` 6 y 16 intactos; sin padding ni borde añadidos por el rail. |
| 4 | El badge no intercepta el puntero ni altera el target | **PASS** | Wrapper y `.m3-badge` con `pointer-events: none`. `elementsFromPoint` en el centro del badge devuelve el indicador y el `<a>`, nunca el badge. Target 96×64 (colapsado) y 260×64 (expandido) sin cambios. |
| 5 | Estados: el badge no cambia; legible en activo | **PASS** | Hover (capa 0,08), foco (0,10 + anillo 3 px) y pulsado (0,10) reales por CDP: fondo `#ac3149`, texto `#fff7f7`, 16×16 y `transform: none` en los tres. Activo: texto 6,05:1 y badge contra la píldora 5,64:1 (claro) / 6,03 y 5,64 (oscuro). |
| 6 | `forced-colors`, `prefers-reduced-motion`, RTL real, 200 %, etiquetas largas | **PARCIAL** | FC: `CanvasText`/`Canvas`, `forced-color-adjust: none`, texto 21:1 (P3-1 para el punto). RM: `animation: none`, transiciones 0,001 s. RTL: espejado correcto en colapsado y expandido. 200 %: **falla** el 999+ colapsado (P2-1). Etiqueta larga: **falla** el alto del ítem expandido (P2-2). |
| 7 | No rompe el ítem: alto y alineación idénticos con y sin badge | **PASS / PARCIAL** | Etiquetas normales: delta 0 en alto de ítem, posición de icono, etiqueta e indicador, en 96 y en 260. Etiqueta de 44 caracteres a 220: el ítem crece 64 → 72 px solo por el badge (P2-2). |

## Hallazgos

### P1 — ninguno

El badge se pinta, se lee, no bloquea el enlace y no rompe el destino en los
tamaños publicados. No hay pérdida de contenido ni interacción rota en el uso
normal.

### P2-1 — El anclaje colapsado crece hacia fuera: el 999+ toca el borde y a 200 % sale del rail

`src/components/navigation-rail.css:494-501`

```css
inset-inline-start: calc(50% + var(--space-1));
```

Fija el **borde inicial** del badge a 8 px a la izquierda del borde derecho del
icono. Como el ancho del badge depende del número, todo lo que exceda 16 px
crece hacia el borde del rail, no hacia el icono:

| Badge (100 %) | Caja | Borde derecho respecto del rail (96) | Centro respecto de la esquina del icono |
|---|---|---|---|
| `3` | 16×16 | 28 px dentro | (0, +2) — en la esquina |
| punto | 6×6 | 38 px dentro | (−5, −3) — 5 px dentro |
| `999+` | 35×16 | **9 px dentro** | (+9,5, +2) |
| `999+` en narrow 80 | 35×16 | **1 px dentro** (con `--divided`, pegado al divisor) | (+9,5, +2) |

A 200 % (raíz a 32 px) el badge crece a **59,52 × 32** y el borde derecho queda
**19,52 px fuera** del rail de 96 y **27,52 px fuera** del de 80
(`insideRail: false`). Además el badge pasa a cubrir los 24 px de alto del icono
(solape 4×24): tapa el borde derecho del glifo y se sale por el lado del
contenido. El rail tiene `overflow: visible`, así que el número no se recorta
aquí, pero cualquier consumidor con `overflow: clip/hidden` (el patrón de la
cáscara del preview) pierde parte del `999+`. Incluso el contador de tres
cifras supera el rail de 96 a 200 %.

Causa: el anclaje está calibrado para el badge de 16 y no usa la caja del icono
(como sí hace `.m3-badge-anchor` en `badge.css:120-140`). Recomendación:
centrar el badge en el borde derecho del icono con
`inset-inline-start: calc(50% + 12px); translate: -50% 0` (crece hacia los dos
lados y a 200 % el 999+ cabe: borde derecho ≈ 89,75 < 96) o anclar el borde de
cierre al icono. Verificar después el punto y el 999+ en narrow 80.

### P2-2 — Expandido: el badge resta 28 px a la etiqueta y puede cambiar el alto del ítem

`navigation-rail.css:376-382` (`gap: 8px`) + `503-506` (`margin-inline-start: 4px`)

El badge es un ítem de flujo más de la fila: aporta 16 px de caja + 8 px de gap
+ 4 px de margen = **28 px** que dejan de estar disponibles para la etiqueta.

Medido a 220 (ancho mínimo), etiqueta «Guardados y favoritos de todos los
proyectos»:

| | Etiqueta | Ítem |
|---|---|---|
| sin badge | 156 px, 2 líneas | 64 px |
| con badge | 128 px, 3 líneas | **72 px (+8)** |

El icono y la etiqueta siguen centrados y el badge queda 12 px después de la
etiqueta, pero el alto del ítem deja de ser idéntico con y sin badge, que es
justo lo que pide el criterio 7. Con etiquetas cortas (Inicio, Explorar,
Guardados) el delta es 0, también a 260 y 360; a 200 % en 220 el 999+ cabe
(borde 691,59 de 716) y el punto también.

Recomendación: documentar que con etiquetas largas el badge fuerza una línea
más (el ítem crece 8 px), o soltar el `gap` entre etiqueta y badge
(`margin-inline-start: 0`, o `gap` solo icono-etiqueta) para devolver 8 px. El
espaciado real etiqueta-badge es 12 px, no los 4 que sugiere el comentario del
CSS (P3-2).

### P3-1 — El punto de 6 no solapa el icono ni queda centrado en la esquina

`navigation-rail.css:494-501`, `badge.css:81-87`

El anclaje por borde inicial funciona para 16 px, pero no para 6: el punto queda
en x 60-66 con el icono en 44-68 (centro 5 px dentro) y en y 56-62 con el icono
empezando en 62, es decir **tangente por arriba, solape 0×0**. La guía pide que
el badge se solape con el icono y `badge.md` lo centra en la esquina. El grande
sí cumple (centro 0, +2; solape 8×10). No es un fallo funcional, pero el punto
se lee como flotando encima del icono, no como su esquina.

Cuidado al corregirlo: en `forced-colors` el punto es `CanvasText` (blanco) sobre
un icono también blanco; hoy se salva porque no lo toca. Si se baja para
solaparlo, añadir un `outline: 1px solid Canvas` en
`@media (forced-colors: active)` o mantenerlo sobre el fondo `Canvas`.

### P3-2 — El hueco etiqueta-badge del expandido es 12 px, no 4

`navigation-rail.css:503-506`. El `gap: 8px` del ítem se suma al
`margin-inline-start: 4px`, así que el badge queda a 12 px de la etiqueta
mientras el icono queda a 8. Medido en el preview real (181,83 → 193,83) y en
las instancias sintéticas. Cosmético; M3 no publica token para esta pareja.

### P3-3 — Preview: una sola instancia y un nombre accesible ambiguo

`preview/navigation-rail.html:558-560`. Hay **un** badge en todo el preview
(grande, «3», en un destino inactivo). El rail del menú sí demuestra las dos
posiciones al expandirse, pero no hay punto, ni `999+`, ni badge sobre el
destino activo, ni caso a 200 %, ni badge en `--narrow`. Además el texto «3»
entra en el nombre del enlace sin `aria-hidden` ni sufijo: el nombre accesible
queda **«Explorar 3»**, mientras que `badge.md` modela «12 sin leer» con
`visually-hidden` y `aria-label`. El badge es opcional y el markup lo pone el
consumidor, pero el preview es la referencia: conviene enseñar punto + máximo +
activo y un nombre como «Explorar, 3 sin leer».

### P3-4 — La documentación del sitio sigue declarando los badges fuera de alcance

`ds-docs/navigation-rail.md:279` («Expansión | Menu, FAB, badges, divider |
Fuera de alcance») y `:324` («No hay rail expandido, modal, menú de expansión,
FAB, badges ni divider»). El `CHANGELOG.md` 0.3.0 sí los documenta. `ds-docs` no
es un repositorio git y queda fuera del paquete, así que se anota como deuda de
documentación, no como defecto del CSS.

## Qué se midió y con qué

Probes propios en `%TEMP%\opencode\ds-badges\` (fuera del repo). Se usó
`tools\ds-probe.ps1 -Local` para la geometría y una copia de `tools/cdp.js` en
temp ampliada con `Emulation.setEmulatedMedia` (`forced-colors`,
`prefers-reduced-motion`), `CSS.forcePseudoState` (foco) e `Input.dispatchMouseEvent`
(hover y pulsado reales). Servidor estático sobre el repo servido desde disco.

| Probe | Qué mide | Resultado clave |
|---|---|---|
| `probe-main.js` / `probe2.js` | colapsado 96/80, 3 / punto / 999+ / 12, control sin badge, tema oscuro, preview real colapsado y expandido | tablas de P2-1 y P3-1; delta 0 de ítem en colapsado; preview expandido 260 con badge a 12 px de la etiqueta; claro 6,05/5,64 y oscuro 6,03/5,64 |
| `probe3.js` | RTL colapsado y expandido, etiqueta de 44 caracteres a 220, 200 % expandido, badge oculto, icono de 32 | RTL espejado (centro en el borde izquierdo del icono; expandido a la izquierda de la etiqueta); 64→72 px con badge (P2-2); 200 % expandido sin desborde |
| `probe-state.js` + `Input`/`forcePseudoState` | hover, foco visible y pulsado reales sobre el badge del preview | capa 0,08/0,10/0,10; badge idéntico (16×16, mismo color, `transform: none`); anillo 3 px `primary`; hit test → indicador/`<a>` |
| `probe-active.js` | badge sobre el destino activo en el preview real | píldora `#def9cd` con badge `#ac3149`: 5,64:1; texto 6,05:1; badge por encima de la píldora |
| `probe-hc.js` / `probe-hc-zoom.js` | `forced-colors: active` y `prefers-reduced-motion: reduce` | badge `CanvasText`/`Canvas`, `forced-color-adjust: none`, 21:1; píldora `Highlight` (`#1AEBFF`); RM: `animation: none`, transiciones 0,001 s |
| `probe-visual.js`, `probe-zoom.js` | montaje 3× de las tres formas en 96/80/260/RTL | capturas `final-visual.png`, `zoom.png`, `final-hc.png`, `final-active.png`, `final-focus.png` |

Capturas y JSON en `ds-reports/navigation-rail/badges/`.

## Límites

- El 200 % se emula con la raíz a 32 px (el zoom de texto del navegador con
  tipografía en `rem`); el zoom de página completo escala también los px y no es
  el caso medido.
- `forced-colors` se emula por CDP sobre Chrome; no es una sesión real de Alto
  Contraste de Windows, aunque los colores del sistema emulados coinciden con el
  modo oscuro de HC.
- El árbol de trabajo se movió durante la sesión; las cifras finales son de
  `ab003e2`.
- No se probó lector de pantalla real: el nombre accesible se deduce del DOM
  (icono `aria-hidden`, badge con texto).
