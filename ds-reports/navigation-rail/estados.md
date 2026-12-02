# Navigation rail — auditoría de estados e interacción

**Rama:** `feat/nav-rail-expressive` · **Commit auditado:** `8a8ea02`
(`src/components/navigation-rail.css` = blob `033bf99`, `preview/navigation-rail.html` =
blob `2b19874`). Incluye la verificación del cierre del P2 en `8a8ea02`.
**Veredicto:** **APTO** — 48/48 comprobaciones; **sin P1 ni P2**; quedan 3 **P3**.

> La rama se movió durante la auditoría (de `ab003e2` a `8a8ea02`); el árbol quedó limpio
> en la última pasada. Verifiqué los diffs: los cambios posteriores tocan el icono del menú, el FAB y
> el modal, nunca las reglas de estado de los destinos; el anillo HC se cerró en
> `8a8ea02` y se re-verificó por píxeles. El preview de `a0773d5` reduce el rail expandido
> a tres destinos y añade una demo con FAB; los ítems medidos (0 y 1) son los mismos.

## Método

- **Driver propio sobre DevTools Protocol** (`tools/probes/nav-rail-estados.mjs`): sirve
  el repo, abre `preview/navigation-rail.html` a 1280 × 900 (DPR 1) y usa entrada real:
  `Input.dispatchMouseEvent`, `Input.dispatchKeyEvent` (Tab) y `Input.dispatchTouchEvent`
  con `pointer: coarse`. Nada de `:hover` simulado por script en las fases 1–4.
- **Píxeles reales**: cada estado se captura con `Page.captureScreenshot` y se decodifica
  el PNG con `zlib`; el color medido se compara con la mezcla esperada (capa al 8/10 %
  sobre la base). Tolerancia ±1 por redondeo de Chrome.
- `tools/ds-probe.ps1 -Local -Eval` para dos mediciones estáticas (FILL/etiqueta y tokens)
  y para el *timeline* del cruce de `aria-current` (JS de página, sin entrada).
- Esperas de 300 ms tras cada transición de 150 ms y 600 ms tras el cambio de píldora
  (spring de 350 ms); sin ellas las opacidades se leen a media transición.
- **Limitación del arnés:** Chrome headless no sintetiza `:active` con
  `Input.dispatchTouchEvent` (`touchstart` llega al ítem, `document.body` no entra en
  `:active`). La regla `:active` se validó forzando el pseudo-estado con
  `CSS.forcePseudoState`; el requisito real de la fase táctil (que no quede capa) sí se
  mide con el toque real.

## Resultado por requisito

| # | Requisito | Resultado |
|---|---|---|
| 1 | Colapsado: capa en la píldora 56 × 32, no en el ítem de 96; también en el activo | **Cumple** |
| 2 | Expandido: capa en `::after` del ítem, 16 de sangría y 56 de alto; 8/10/10; no pinta el ítem completo; activo con tinta `on-secondary-container` | **Cumple** |
| 3 | Foco: anillo 3 px con radio de píldora; expandido `outline-offset −4`; no se recorta ni tapa la etiqueta con Tab real | **Cumple** |
| 4 | Táctil (`pointer: coarse` + toque real): no queda capa pegada | **Cumple** |
| 5 | `prefers-reduced-motion`: cero transiciones en píldora, capa, icono y etiqueta | **Cumple** |
| 6 | `forced-colors`: capa fuera, píldora `Highlight`, icono/etiqueta `HighlightText`, anillo del sistema | **Cumple** |
| 7 | Cambiar `aria-current`: la píldora anterior se apaga, la nueva se enciende, nunca dos activas | **Cumple** (cruce de 48 ms, P3) |

## 1. Colapsado

`#completo .m3-navigation-rail`: rail 96 × 542, ítem 96 × 64, píldora 56 × 32
(seudoelemento de 56 × 32, centrado exacto: `cx` del indicador − `cx` del ítem = 0;
arranca a 6 del borde superior del ítem).

- **Target de todo el ancho:** `elementFromPoint` a 3 px del borde izquierdo, a 4 px del
  derecho y en el centro devuelve siempre el ítem. Pulsar a 3 px del borde (fuera de la
  píldora) da `:active` y capa 0,10.
- **Hover inactivo:** opacidad 0,08 y solo sobre la píldora. Píxel en la píldora
  `#e9def5` frente a `#eadef5` esperado (Δ1); reposo `#f5eaff`. La banda superior del
  ítem (y + 2) y el borde izquierdo, medidos en el pulsado del activo (misma geometría),
  quedan en `#f5eaff` (Δ0): la capa no ocupa los 96.
- **Pulsado inactivo:** 0,10 (píxel `#e7dbf2` vs `#e7dbf3`, Δ1).
- **Activo en reposo:** relleno `secondary-container` `#def9cd` (píxel exacto, Δ0),
  icono `on-secondary-container` `rgb(74, 96, 63)` con `"FILL" 1`, etiqueta `secondary`
  `rgb(78, 101, 68)` en 700 (inactiva: 500 y `on-surface-variant`).
- **Activo + hover:** capa 0,08 con la tinta `on-secondary-container`; píxel `#d2edc1`
  frente a `#d2edc2` esperado y **12 puntos de diferencia** con el reposo: la capa se ve
  sobre el `secondary-container`.
- **Activo + pulsado:** 0,10.

Contraste de la señal de selección (no solo color: relleno + FILL + negrita):
etiqueta activa sobre el rail 5,54:1; icono sobre la píldora 6,11:1; etiqueta inactiva
5,53:1.

## 2. Expandido

`#expandido .m3-navigation-rail`: rail 260, ítem 260 × 64; la capa vive en el `::after`
del ítem con **228 × 56**, `inset-inline: 16` e `inset-block: 4`; el indicador queda con
`display: contents` (caja 0 × 0).

- **Hover/pulsado:** 0,08 / 0,10. Píxel en la píldora `#e9def5` (Δ1) y `#e7dbf2` (Δ1).
- **Desde el extremo derecho del ítem** (fuera de la píldora): el ítem entra en hover, la
  capa sigue en 0,08 y solo se pinta dentro de la píldora (borde derecho `#f5eaff`, Δ0).
- **No pinta el ítem completo:** banda superior (y + 1) y banda izquierda (x + 8) quedan
  en el fondo del rail, Δ0.
- **Activo:** relleno `#def9cd`; el ítem y la etiqueta comparten la tinta
  `on-secondary-container` `rgb(74, 96, 63)`, que es también el `currentColor` del que
  toma el color la capa; icono `"FILL" 1`. Activo + hover: `#d2edc1` (Δ1, 12 puntos sobre
  el reposo). Activo + pulsado: 0,10.

## 3. Foco (Tab real)

- **Colapsado:** Tab desde el documento enfoca el primer destino con `:focus-visible`.
  Anillo `3px solid rgb(111, 78, 161)` (`primary`), `outline-offset: 2px`, radio 999 (la
  píldora mide 56 × 32). Píxel del anillo en los **cuatro** lados: `#6f4ea1` (Δ0). La capa
  de foco es 0,10 y sigue midiendo 56 × 32: el borde del ítem queda en el fondo del rail.
- **Etiqueta:** borde inferior del anillo 445, cima del glifo 447 → **2 px de holgura**;
  entra 1 px en la caja de línea (ver P3-1).
- **Ratón:** clic real en un destino → `:focus` sí, `:focus-visible` no, `outline: none` y
  el píxel donde iría el anillo es el fondo del rail. No queda anillo tras el clic.
- **Expandido:** se entra con teclado (clic en el `h2` como punto de partida y Tab: menú →
  destino) sin tocar el estado. Anillo `3px solid primary`, `outline-offset: −4px`, radio
  999, capa de foco 0,10, **cuatro lados** en `#6f4ea1`. La etiqueta (x 129–166) no
  intersecta la banda del anillo (x 81–85): intersección 0.
  El anillo rodea el ítem y queda 12 px más ancho que la píldora por lado; el CSS lo
  documenta como consecuencia del target a todo el ancho y del offset uniforme.
  (El indicador `display: contents` conserva un `outline` heredado de la regla colapsada,
  pero no genera caja y no pinta: regla muerta, ver Observaciones.)

## 4. Táctil

`Emulation.setDeviceMetricsOverride{mobile:true}` + `setTouchEmulationEnabled`:
`matchMedia('(pointer: coarse)')` = true, `(hover: hover)` = false, escala 1, 1280 × 900.

- El toque llega al destino (`pointerdown` y `touchstart` sobre el ítem).
- **No queda capa pegada:** tras soltar, opacidad 0 a los 380 ms y a los 900 ms; el píxel
  de la píldora vuelve a `#f5eaff`. El toque deja el ítem en `:hover` (hover pegado, datos
  del navegador), pero como `(hover: hover)` es false la regla no aplica y no se pinta
  nada: esa es justo la prueba de que el `@media` está bien puesto.
- Sobre el destino **activo**, la píldora sigue en 1 y no aparece capa tras el toque.
- `:active` real no se puede observar con toque sintético en headless; forzando el
  pseudo-estado la capa da 0,10 y vuelve a 0 al soltarlo (regla correcta).

## 5. `prefers-reduced-motion`

Emulado con `Emulation.setEmulatedMedia`. `transition-property: none` en los seis
objetivos: `::before` y `::after` de la píldora, icono, etiqueta, y `::before`/`::after`
del ítem expandido. `document.getAnimations()` y `getAnimations({subtree:true})` del ítem
devuelven **0**. El hover salta a 0,08 en el primer fotograma.
(`transition-duration` computa `0.001s` por el `!important` global de `base.css`, pero con
`transition-property: none` no corre ninguna transición: el dato que manda es la lista de
propiedades y la ausencia de animaciones.)

## 6. `forced-colors`

Paleta emulada: `Canvas #000`, `CanvasText #fff`, `Highlight #1aebff`, `HighlightText #000`.

- **Capa fuera:** `content: none` en `::after` (colapsado y expandido).
- **Píldora `Highlight`:** `rgb(26, 235, 255)`, píxel exacto (Δ0). Icono activo
  `HighlightText` `#000`.
- **Etiquetas:** colapsada `CanvasText` `#fff` (está **fuera** de la píldora, sobre
  `Canvas`: `HighlightText` sería negro sobre negro); expandida `HighlightText` `#000`
  (va dentro de la píldora). Es la lectura correcta del requisito, no una omisión.
- **Anillo del sistema:** colapsado `Highlight` `#1aebff`, 3 px, offset 2, píxel exacto.
  Expandido `CanvasText` `#fff`, 3 px, **offset 0** (no −4): ver P2.

## 7. Cambio de `aria-current`

- Colapsado: antes 1 píldora encendida (`#def9cd`) y 2 en el fondo (`#f5eaff`); tras pasar
  `aria-current="page"` del primer destino al segundo, exactamente **1** activa, la
  anterior vuelve a `#f5eaff` y la nueva a `#def9cd` (Δ0). En el DOM nunca hay dos
  `page` después del cambio.
- Expandido: mismo resultado; la tinta del ítem y de la etiqueta sigue siendo
  `on-secondary-container` en el nuevo activo.
- `aria-current="true"` (válido en ARIA) **no** pinta: solo se reconoce `page`, igual que
  en `navigation-bar`. Dos `page` simultáneos sí pintan dos píldoras: es un contrato de
  autor (un solo `aria-current` por rail), no algo que el CSS pueda impedir.
- **Cruce:** muestreando cada fotograma, durante 48–64 ms las dos píldoras están
  parcialmente encendidas (0,67/0,33 → 0,38/0,62 → 0,19/0,81 → 0,09/0,91; máximo de la
  menor opacidad 0,38). Nunca las dos al 100 %; se lee como fundido, no como dos activas.

## Hallazgos

### P1
Ninguno.

### P2 — Anillo de foco del expandido en `forced-colors` (cerrado en `8a8ea02`)
En alto contraste el anillo del expandido se pinta con `outline-color: CanvasText`. La
historia: con `outline-offset: 0` caía fuera del ítem y el canto exterior desaparecía;
`956ff6e` lo puso a `-1px` y solo dejaba 1 px dentro (2 px seguían fuera y el canto se
recortaba). `8a8ea02` lo deja en `-3px`.

**Verificado por píxeles sobre el activo expandido (81, 183, 259 × 64) en `8a8ea02`:**
con `-3px` la banda de 3 px ocupa 0–3 por dentro del ítem y los cuatro tramos están
completos: `x0,x1,x2`, `y0,y1,y2`, `r-1,r-2,r-3` y `b-1,b-2,b-3` son `#ffffff`; todo el
exterior es `Canvas` `#000000` (el único blanco fuera es el borde de 1 px del `.shell`).
La píldora `Highlight` `#1aebff` empieza en `y+4`: hay 1 px de `Canvas` entre el anillo y
ella (`y3` negro, `y4` cian), así que no la toca. Contraste del anillo sobre `Canvas`:
**21:1**. Sin regresión en tema normal: `outline-offset: -4px`, anillo `#6f4ea1` en los
cuatro lados, Δ0.

### P3-1 — El anillo colapsado entra 1 px en la caja de línea de la etiqueta
`outline-offset: 2px` + 3 px de grosor = 5 px de anillo, y el hueco entre píldora y
etiqueta es de 4 px (`IconLabelSpace`). Medido: borde inferior del anillo 445, caja de
línea 444, cima del glifo 447 → el anillo pisa 1 px de la caja de línea, con 2 px hasta el
glifo. Hoy no tapa texto, pero no hay margen para una fuente de ascendentes más altas.
`outline-offset: 1px` (o subir el hueco a 5) lo deja limpio.

### P3-2 — Fundido simultáneo de las dos píldoras al cambiar de destino
48–64 ms con las dos encendidas (máximo 38 % en la saliente). Es coherente con el
movimiento documentado (entra/sale desde el centro del icono, sin deslizamiento) y nunca
son dos al 100 %, pero si la lectura de «la anterior se apaga y la nueva se enciende» es
estricta, hay que quitar la transición de `::before` al cambiar de destino (o encadenar
salida y entrada).

### P3-3 — Solo `aria-current="page"` ilumina
`aria-current="true"`, `"step"` y `"location"` son válidos en ARIA y un lector de pantalla
los anuncia como actuales, pero el rail no los pinta (igual que `navigation-bar`). Si se
quiere cubrir, el selector puede ser `[aria-current]:not([aria-current="false"])`; si no,
dejarlo escrito como contrato en el README (hoy el ejemplo solo usa `page`).

### Observaciones (no son defectos)
- **Sin ripple:** el DS no implementa ripple en ningún componente; el pulsado es la capa
  al 10 %. La referencia habla de «pasa un ripple»: aquí la señal equivalente es la capa.
- **Regla muerta:** el indicador `display: contents` del expandido sigue casando con
  `.m3-navigation-rail__item:focus-visible .m3-navigation-rail__indicator` (outline 3 px,
  offset 2). No pinta porque no genera caja; si alguien cambia ese `display`, saldrían dos
  anillos.
- **Demo interactiva:** el rail expandido del preview ya tiene `data-navigation-rail`;
  pulsar su menú lo contrae. El foco se midió entrando solo con teclado.

## Artefactos

- `ds-reports/navigation-rail/estados.json` — 48 comprobaciones (48 OK) con sus
  detalles y `console` vacío.
- `ds-reports/navigation-rail/estados/*.png` — 27 capturas (reposo, hover, pulsado, foco,
  táctil, `forced-colors` y cambio de `aria-current`) en colapsado y expandido.
- Driver: `tools/probes/nav-rail-estados.mjs`.

```powershell
& "C:\Program Files\nodejs\node.exe" tools\probes\nav-rail-estados.mjs `
  --repo design-system --out ds-reports\navigation-rail\estados.json `
  --shots ds-reports\navigation-rail\estados
```
