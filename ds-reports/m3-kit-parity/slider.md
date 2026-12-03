# Slider — paridad con el Material 3 Design Kit

**Veredicto: paridad alta. La geometría base ya coincidía con el kit (pista 16,
asa 4 × 44, hueco 6 + 6, capa 40, target 48, stop 4, colores primary /
secondary-container / on-secondary-container). Faltaba lo que el set publica
alrededor del control: las cinco tallas, el indicador de valor de 48 × 44, las
11 marcas de `Show stops`, la variante centrada, la de rango y el icono dentro
de la pista. También se corrigieron dos desviaciones medidas (el stop estaba 2
dp hacia dentro y el preview no inicializaba `aria-valuetext`) y tres huecos de
robustez. Queda fuera la orientación vertical.**

No se tocó ningún otro componente. La clase pública, el contrato de markup (el
`<input type="range">` nativo dentro de `.m3-slider__rail`) y el comportamiento
de teclado no cambian.

Fecha: 2026-12-03 · Rama `parity/inputs` · Base `a0a9d2f`
Fuente: espejo `figma/material3` — página **Sliders** (`55141:14255`), sets
**Standard slider** (`58008:10356`, 120 variantes), **Centered slider**
(`58008:10979`, 120) y **Range slider** (`58008:11810`, 60). El indicador de
valor es el building block `58008:12384`; las marcas, el nodo `Stops`
(`58008:10361`).

## 1. Matriz del kit

| Set | Ejes | Variantes |
|---|---|---:|
| Standard | `Orientation` 2 × `Size` 5 × `State` 4 × `Value` 3 | **120** |
| Centered | idem, con `Value` = `-50 / 0 / +50` | **120** |
| Range | solo horizontal, 5 × 4 × 3 | **60** |

`State` es `Enabled → Hovered → Pressed → Disabled`. No hay `Focused`: el foco
lo añade el paquete. `Value` en el set estándar es `0 / 50 / 100`; en centrada y
rango, `-50 / 0 / +50`. Hay tres propiedades booleanas: `Show value indicator`
(por defecto **true**), `Show stops` (**false**) e `Icon` / `Show icon`.

## 2. Anatomía del kit, en dp

| Talla | Pista | Asa | Icono | Componente |
|---|---:|---|---:|---:|
| XSmall | 16 | 4 × 44 | — | 44 de alto |
| Small | 24 | 4 × 44 | — | 44 |
| Medium | 40 | 4 × 52 | 24 | 52 |
| Large | 56 | 4 × 68 | 24 | 68 |
| XLarge | 96 | 4 × 108 | 32 | 108 |

| Medida | Valor del kit | Nodo |
|---|---|---|
| Asa | **4** de ancho (2 al pulsar), radio full | `58008:10359`, `58008:10385` |
| Hueco del asa | **6** a cada lado (14 en pulsado) | `58008:10357` / `58008:10383` |
| Capa de estado | 40 × 40 (token del paquete; el kit esconde una capa del tamaño del asa) | — |
| Target | 48 en XS/S; en M/L/XL manda el alto del asa | — |
| Indicador de valor | **48 × 44**, radio full, `inverse-surface` / `inverse-on-surface`, 4 dp sobre el asa | `58008:12384`, `58008:10387` |
| Marcas | **11** puntos de **4 × 4** cada 10 %, a 6 dp de los extremos; centro 6…W − 6 | `58008:10361` |
| Stop de extremo | **4 × 4** en el borde inactivo; coincide con la marca 0 / 100 | `58008:10360` |
| Pista activa | `primary` | `I58008:10358;58008:12383` |
| Pista inactiva | `secondary-container` | `I58008:10360;58008:12368` |
| Asa | `primary` | `58008:10359` |
| Stop y marcas inactivas | `on-secondary-container` | `I58008:10360;58008:21491` |
| Marcas activas | `on-primary` | `I58008:10374;58008:12372` |
| Deshabilitado | activo/asa/stop al **38 %**, inactivo al **10 %** | `58008:10399` |
| Icono | dentro de la pista a **8 dp** del inicio; 24 en M/L, 32 en XL | `58008:10472`, `58008:10603` |

En centrada, el relleno nace en el **50 %** y crece hacia el asa, sin hueco en el
ancla (`58008:10986`: 88 + 89 + 177). En rango hay dos asas, el tramo activo
entre ellas y un stop en cada extremo mientras quede pista inactiva
(`58008:11846`: 76 + 101 + 177). El ancho del asa también es 4 en el rango.

### 2.1 El 4 y el 20 del enunciado no están en el kit

La pista **no** mide 4 y el asa **no** mide 20. En `Standard slider` la pista mide
16 en XS y 96 en XL; el asa es una píldora de 4 × 44 (4 × 108 en XL). Los únicos
4 que aparecen son el **ancho del asa**, el **stop de extremo** y cada **marca**
(4 × 4). No hay ningún asa ni pista de 20: los únicos 20 son el alto de la línea
14/20 del texto del indicador. El pomo de 20 con pista de 4 pertenece al slider
web anterior. El paquete mantiene la familia de pistas
(Progress usa los mismos papeles `secondary-container` / `primary`).

## 3. Diferencias encontradas

| # | Diferencia | Antes en el paquete | Kit | Severidad |
|---|---|---|---|---|
| 1 | Indicador de valor | No existía | 48 × 44 sobre el asa, al pulsar | **P1**, corregido |
| 2 | Marcas (`Show stops`) | No existían | 11 puntos de 4 × 4, bicolor | **P2**, corregido |
| 3 | Tallas | Solo XS | XS/S/M/L/XL con pista y asa propios | **P2**, corregido |
| 4 | Variante centrada | No existía | Relleno desde el 50 % | **P2**, corregido |
| 5 | Variante de rango | No existía | Dos asas, tramo activo, stop por extremo | **P2**, corregido |
| 6 | Icono | Fuera de la pista y en `on-surface-variant` | Dentro de la pista a 8 dp, 24/32, `on-secondary-container` → `on-primary` | **P2**, corregido |
| 7 | Stop de extremo | Centro a 8 dp del borde | Centro a 6 dp | P3, corregido |
| 8 | Foco y pulsado con `disabled` | Las reglas `:focus-visible` / `:active` no excluían `:disabled`; con el pseudo forzado aparecían capa, anillo, indicador y asa de 2 | Sin foco, sin capa, sin indicador, asa de 4 | P3, corregido |
| 9 | `aria-valuetext` inicial | Se sincronizaba solo al mover | El preview lo deja escrito al cargar | P3, corregido |
| 10 | Cruce del rango | Mover el mínimo por encima del máximo empujaba el máximo | Se recorta el asa movida | P3, corregido (demo) |
| 11 | `--m3-slider-start/end` | Usadas sin registrar ni declarar | `@property` + valores por defecto | P3, corregido |

Lo que ya estaba bien y no se tocó: pista 16, asa 4 × 44, huecos 6/6, morph a 2
en pulsado, capa 40 centrada, anillo 48, colores de pista/asa/stop, deshabilitado
38/12, hover limitado a puntero fino, RTL del slider simple, `forced-colors`,
`prefers-reduced-motion`, target de 48 y rol/nombre nativos.

## 4. Cambios

Solo `src/components/slider.css` y `preview/slider.html` dentro del paquete.

### 4.1 `slider.css`

- **Escala de talla.** `.m3-slider--small`, `--medium`, `--large` y `--xlarge`
  sustituyen las constantes por variables (`--_track`, `--_handle-h`,
  `--_icon-size`). El target y el anillo se derivan (`max(48, asa)`,
  `max(48, asa + 4)`); el padding de 18 y la capa de 40 se mantienen.
- **Indicador de valor.** `.m3-slider__bubble`: 48 × 44, radio full,
  `inverse-surface` / `inverse-on-surface`, label-large, 4 dp sobre el asa. Se
  muestra al pulsar (como el kit) y con `:focus-visible` para no perder el valor
  al ajustar con flechas. El texto lo pone el consumidor, igual que el
  `<output>`.
- **Marcas.** `.m3-slider__ticks` con dos capas (inactiva y activa), 11 puntos de
  4 × 4, tamaño `calc((100% - 48px) / 10)` y posición 22 px (18 de padding + 4).
  La capa activa se recorta al tramo `--_ticks-active-start/end`; la inactiva se
  enmascara alrededor del asa (y de las dos asas en el rango) para que no quede
  un punto encima del asa. La marca 0/100 coincide con el stop de extremo, como
  en el kit.
- **Centrada.** `.m3-slider--centered` redefine el relleno con `min()`/`max()`
  alrededor del 50 %; el ancla toca el relleno y el hueco de 6 queda solo en el
  lado del asa. El path de Firefox tiene su propio degradado.
- **Rango.** `.m3-slider--range`, `.m3-slider__range`, `.m3-slider__track` y dos
  `.m3-slider__rail--start/--end` con dos `<input type="range">`. La pista
  combinada dibuja el tramo activo entre las asas, los stops de los extremos y
  el hueco de 6; los pseudo-tracks nativos se apagan y los eventos de puntero
  viven en las asas (`pointer-events: auto` sobre el thumb).
- **Icono en la pista.** `.m3-slider__icon--inset`, 24/32 dp a 8 dp del inicio
  de la pista; el color interpola de `on-secondary-container` a `on-primary`
  con `color-mix` según `--m3-slider-value`. La fila exterior
  (`.m3-slider__row`) se conserva como extensión.
- **Correcciones.** Stop de extremo de `calc(100% - 6px)` a
  `calc(100% - 4px)` (centro a 6 dp); `:not(:disabled)` en foco y pulsado;
  `@property` para `--m3-slider-start/end`; marcas, icono y pista combinada
  deshabilitados al 38/12; RTL para las marcas; `forced-colors` y movimiento
  reducido para las piezas nuevas.

### 4.2 `preview/slider.html`

- Secciones nuevas: **Tallas** (las cinco), **Stop y marcas** (40 y 80),
  **Iconos en la pista** (M con icono, 0 y 60), **Centrada** (−60 y +60) y
  **Rango** (30–70 y un rango deshabilitado).
- La preview sincroniza **al cargar**: `--m3-slider-value`, `--m3-slider-start/
  end`, `<output>`, texto del indicador y `aria-valuetext`. En el rango recorta
  el asa que se mueve (no la contraria) y permite arrastrar desde la pista:
  el clic elige el asa más cercana y la arrastra.
- Se actualizaron las notas de geometría, el contrato y las captions. El
  bloque de contrato documenta tallas, marcas, centrada y rango.

## 5. Medición

`tools/ds-probe.ps1` (Chrome local, `deviceScaleFactor 1`, fuentes cargadas) y
`tools/probes/slider-kit.js`: **139 comprobaciones, 0 fallos** a 1280 × 900 y a
320 × 800, en oscuro y en claro.

### 5.1 Matriz comprobada

| Comprobación | Resultado |
|---|---|
| Tallas: pista / asa / icono | 16/44/0 · 24/44/0 · 40/52/24 · 56/68/24 · 96/108/32 |
| Target | 48 · 48 · 52 · 68 · 108 (todos ≥ 48) |
| Capa | 40 × 40, centro exacto en 0/35/45/100 y en las cinco tallas |
| Indicador | 48 × 44, centrado en el asa, 2 px sobre el rail (4 sobre el asa), `inverse-surface` / `inverse-on-surface` |
| Marcas | 11 puntos, 4 × 4, `calc(10% - 4.8px)`, x = 22 px, `repeat-x`; activas `on-primary`, inactivas `on-secondary-container` |
| Clip de marcas | centro − 2 (el punto bajo el asa no se pinta) |
| Centrada | capa en 20 % / 80 %, relleno con `min()`/`max()`, ancla al 50 % |
| Rango | dos inputs con nombre, 30/70, track 16, x = padding, ancho − 36, stops a 4 px, activo `primary` |
| Rango deshab. | dos disabled, activo al 38 %, inactivo al 12 % |
| Estados | hover 8 %, pulsado 10 % + asa 2 + indicador, foco 10 % + anillo + indicador, deshabilitado 0 |
| Deshabilitado | asa 38 %, inactiva 12 %, marcas 38 %, texto 38 %, sin indicador |
| Icono | 24 dp, 8 dp tras la pista, centrado; inactivo `on-secondary-container`, activo `on-primary` |
| Nombres | los 23 inputs con nombre; `type=range`; min/max/value; target ≥ 48 |
| Sincronización | 60 → `--m3-slider-value: 60`, output “60 %”, indicador “60”, `aria-valuetext` “60 %” |
| Rango: cruce | mínimo a 80 → 69 (máximo 70 intacto), variables 69/70 |
| RTL | capa espejada al 30 %; `direction: rtl` |
| Desborde | 0 a 1280 y a 320 |

### 5.2 Píxeles (captura 1280 × 5200, escala 1)

Slider “Volumen” a 35, rail de 640 px:

| Medida | Valor medido |
|---|---|
| Pista | 16 px de alto (993–1008), empieza en x = 178 (padding 18) |
| Asa | 4 px de ancho (388–391), 44 de alto (979–1022, 42 sólidos + antialias) |
| Huecos | 6 px antes (382–387) y 6 después (392–397) |
| Activo | 178–381; 204 px = 35 % de 604 − 8 |
| Inactivo | 398–780 |
| Stop | 774–776 (centro 775,5), a 6,5 px del final de la pista |

Rango 30–70: activo 368–591, asas en 358–361 y 598–601, huecos 6/6, stops en
182–184 y 774–776, marcas 40/50/60 en oscuro sobre el activo y 80/90 en
`on-secondary-container`. Centrada: −60 rellena 280–311 (asa → centro) y +60
648–679 (centro → asa), sin hueco en el ancla.

### 5.3 Estados reales (CDP, `CSS.forcePseudoState`)

| Estado | Capa | Indicador | Asa |
|---|---:|---|---:|
| Reposo | 0 | 0 (scale 0,8) | 4 |
| Hover | 0,0796 (8 %) | 0 | 4 |
| Pulsado | 0,0999 (10 %) | 0,995 · scale 1,015 | **2** |
| Foco visible | 0,1 | 1 | 4 |
| Deshabilitado (hover/pulsado/foco forzado) | 0 | 0 | 4 |

El anillo de foco mide 48 × 48 con trazo 3 `primary`; el del demo forzado está
visible. El indicador mide 48 × 44 y su centro coincide con el del asa.

### 5.4 Teclado y ratón

- Tab 4 → `#pv-volumen`; `:focus-visible` verdadero, `PageUp` 35 → 45,
  `ArrowRight` ×2, `Home` → 0, `End` → 100; el `<output>`, el indicador, el
  anillo y `--m3-slider-value` siguen al valor.
- Tab 17 → asa mínima del rango; `ArrowRight` 30 → 31 y `End` → **69** (el
  máximo queda en 70), con `aria-valuetext` 69 % y anillo/indicador.
- Ratón real sobre el asa del rango: 30 → 45. Clic en la pista al 10 % y
  arrastre al 22 %: el mínimo pasa a 22 y el máximo sigue en 70.

### 5.5 Modos forzados y tema claro

- `forced-colors: active`: `appearance: auto`, padding 0, `accent-color`
  Highlight; capa, indicador, anillo, marcas, icono y pista combinada ocultos;
  los dos inputs del rango recuperan puntero; desborde 0.
- `prefers-reduced-motion: reduce`: `transition: none` en capa, indicador,
  anillo y los dos thumbs.
- Tema claro (`data-mode="light"`): **139/0**; roles medidos `primary` #6f4ea1,
  `secondary-container` #def9cd, `on-secondary-container` #4a603f,
  `inverse-surface` #120a1e.

### 5.6 Auditorías

- `tools/css-audit.js`: **PROBLEMAS: 0**. Las 4 P2 y 4 P3 son de
  `button-group`, `checkbox`, `divider`, `list` y `surface`.
- `tools/motion-audit.js`: ninguna entrada para `slider.css`; las transiciones
  declaran familia propia y el bloque de movimiento reducido cubre capa,
  indicador y anillo (los thumbs tienen su regla separada).

## 6. Accesibilidad

| Comprobación | Resultado |
|---|---|
| Rol | `slider` nativo (`<input type="range">`); AX: `role: slider` |
| Nombre | `<label for>` en el slider simple; `aria-label` en las filas sin label y en las dos asas del rango (“Volumen mínimo” / “Volumen máximo”) |
| Valor | `min`, `max`, `value` nativos; AX expone `valuemin`, `valuemax` y `valuetext` |
| `aria-valuetext` | “35 %”, “-60”, “69 %”, “30 % – 70 %” en el `<output>`; se actualiza al mover |
| Foco | anillo 3 px solo con `:focus-visible`; nunca en deshabilitado |
| Target | 48 en XS/S y rango; 52/68/108 en M/L/XL; el input entero es el área del slider simple |
| Teclado | flechas, Home, End, PageUp y PageDown nativos; el rango tiene dos paradas de tabulación |
| Deshabilitado | `disabled` nativo: sin foco, sin hover, sin capa, sin indicador y sin morph |
| Decoración | capa, marcas, pista combinada, icono, indicador y `<output>` llevan `aria-hidden` |
| Contraste (oscuro) | `primary`/página 13,06; `primary`/inactiva 10,27; `on-primary`/`primary` 6,10; stop/inactiva 6,04; indicador 7,06 |
| Contraste (claro) | `primary`/página 6,09; `primary`/inactiva 5,65; `on-primary`/`primary` 6,09; stop/inactiva 6,11; indicador 7,10 |

La pista inactiva no llega a 3:1 contra la página (1,27 en oscuro, 1,08 en
claro): es un relleno tonal, no texto. La información necesaria para identificar
el control y su estado la dan el asa y la pista activa (10,27 / 5,65 contra la
inactiva) y el stop (6,04 / 6,11); 1.4.11 no exige contraste al relleno
decorativo.

## 7. Desviaciones aceptadas

1. **Pista a 18 px del borde.** El rango nativo reserva `StateLayerSize / 2 −
   StopSize / 2` para que la capa de 40 quepa dentro del target. El kit dibuja la
   pista de borde a borde; el paquete mantiene el padding de 18 (ya documentado).
   Por eso la marca 0 se oculta con una máscara alrededor del asa: en el kit cae
   bajo el asa del extremo.
2. **Indicador en foco visible.** El kit solo lo instancia en `Pressed`; el
   paquete lo muestra también al llegar con teclado para que el valor no se
   pierda con las flechas.
3. **Indicador en los extremos.** Se limita al rail (24 px de margen); el kit lo
   deja salir 18 px por fuera en 0/100.
4. **Ancho fijo de 48.** El texto puede desbordar la caja de contenido de 16 px
   hacia el padding, como en el building block del kit; el pill sigue midiendo
   48.
5. **Capa de 40 en todas las tallas.** El kit no modela la capa web; 40 es el
   token y se mantiene en M/L/XL aunque el asa sea mayor.
6. **Anillo `max(48, asa + 4)`.** No hay variante de foco en el kit; un anillo de
   48 dentro de un asa de 108 no comunicaría nada.
7. **Hover al 8 %.** El `Hovered` del kit es visualmente idéntico a `Enabled`
   (la capa está escondida dentro del asa); el paquete conserva la capa de 8 %
   de Checkbox, Radio y Switch.
8. **Inactiva del deshabilitado al 12 %.** El kit usa 10 %; el paquete sigue el
   token de Compose (0,12), la misma elección que los otros inputs.
9. **Color del icono continuo.** El kit cambia el vector por variante de `Value`;
   el paquete interpola con `color-mix` y coincide en 0 y 100.
10. **Orientación vertical.** El kit tiene 60 variantes verticales; el paquete
    solo implementa horizontal. Añadirlas exige `writing-mode`/`appearance`
    verticales y queda fuera de este bloque.
11. **Hueco del rango en las dos asas.** El kit hace que el tramo activo toque
    el centro del asa inicial; el paquete usa el mismo hueco de 6 a cada lado
    que el slider simple, por consistencia.
12. **Asas coincidentes.** Con el mismo valor, las dos asas del rango se
    superponen exactamente (4 px); el kit las separa 6 px en el cero
    (`58008:11812`: 251–255 y 261–265). No hay desplazamiento artificial.
13. **Rango con JavaScript del consumidor.** El CSS dibuja y posiciona; el
    consumidor sincroniza `--m3-slider-start/end`, evita el cruce y puede
    arrastrar desde la pista. Sin ese sincronizador quedan el teclado y el
    arrastre nativo de cada asa de 4 px.
14. **Etiqueta/valor y fila de iconos exterior.** El kit no modela etiqueta; el
    `__head` y `.m3-slider__row` son extensiones del paquete. La paridad del
    icono se ofrece con `--inset`.

## 8. Archivos

| Archivo | Cambio |
|---|---|
| `src/components/slider.css` | tallas; indicador; marcas + máscara; centrada; rango; icono interior; stop a 6 dp; `:not(:disabled)`; `@property`; estados deshabilitados; RTL, alto contraste y movimiento reducido |
| `preview/slider.html` | secciones de tallas, marcas, icono interior, centrada y rango; sincronización inicial, `aria-valuetext`, cruce del rango y arrastre desde la pista; notas |
| `ds-reports/m3-kit-parity/slider.md` | este informe |
| `tools/probes/slider-kit.js` (fuera del paquete) | 139 comprobaciones de la matriz y del preview |

## 9. Cómo re-verificar

```powershell
.\tools\ds-probe.ps1 -Page preview/slider.html -Repo design-system\.worktrees\inputs -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\slider-kit.js
.\tools\ds-probe.ps1 -Page preview/slider.html -Repo design-system\.worktrees\inputs -Width 320 -Height 800 -Mode json -Local
& "C:\Program Files\nodejs\node.exe" tools\css-audit.js (Resolve-Path design-system\.worktrees\inputs).Path
& "C:\Program Files\nodejs\node.exe" tools\motion-audit.js (Resolve-Path design-system\.worktrees\inputs).Path
```

Debe salir `checks: 139, failures: 0` a 1280 y a 320, `ok: true` con
`console: []` en la pasada simple, `PROBLEMAS: 0` y ninguna entrada de
`slider.css` en `motion-audit`.

## 10. Re-verificación adversaria

Sonda propia (independiente de `slider-kit.js`), muestreo de píxeles sobre la
captura a escala 1, teclado real por CDP, árbol AX, `forced-colors` y
`prefers-reduced-motion` emulados, a 1280 × 900, 1280 × 7200 y 320 × 800, en
oscuro y en claro. **84/84 comprobaciones propias, 0 fallos, 0 desborde**, y la
matriz del autor sigue en **139/0** a 1280 y a 320. `css-audit` 0 problemas y
`motion-audit` sin entradas de `slider.css`.

### 10.1 Medido y confirmado sin cambios

| Comprobación | Medición |
|---|---|
| Tallas (1280 y 320) | pista 16/24/40/56/96; asa 4×44/44/52/68/108; icono 0/0/24/24/32; target 48/48/52/68/108; capa 40×40 centrada en el asa en las cinco |
| Geometría XS real (píxeles, 640 px de rail) | pista 194–798 (604 × 16); asa 494–497 × 5438–5481 (4 × 44); huecos 488–493 y 498–503 (6 + 6); relleno al 50 % termina en 487 = centro − 8 |
| Stop de extremo | centro 792 = 6 dp del borde de la pista; **coincide exactamente con la marca 0/100** (delta 0) — la fórmula `calc(100% - 4px)` sí da centro 6 porque el porcentaje resta el tamaño de la imagen |
| Marcas | 11 puntos de 4 × 4, primero y último a 6 dp; `on-primary` sobre activo, `on-secondary-container` sobre inactivo; a 0/50/80/100 y a 320 (paso 19,2) |
| Indicador | 48 × 44 exactos (offsetWidth/Height), 4 dp sobre el asa, centrado en el asa salvo ±4 en 0/100 por el clamp al rail; `inverse-surface`/`inverse-on-surface` (7,1 en claro, 7,06 en oscuro) |
| Centrada | relleno del asa (±8) al ancla del 50 %, sin hueco en el ancla (píxeles: 165–349 con asa en 156,8); RTL espeja correctamente porque la regla `:dir(rtl)` invierte el degradado (350–534 con asa en 543,2) |
| Rango 30–70 | tramo activo 384–607; asas en 374–377 y 614–617; huecos 6/6; stops a 6 dp en ambos extremos; el stop desaparece cuando no queda pista inactiva |
| Contrato mínimo | `<div class="m3-slider"><div class="m3-slider__rail"><input type="range">` sin variables: target 48, padding 18, relleno al 50 % del `@property`, 0 desborde; también funciona sin `.m3-slider__rail` |
| `@property` | `--m3-slider-value: 20%` (inválido) cae al inicial 50 (capa en el centro, no en el 20 %); `--m3-slider-start: 30%` cae a 0 y el degradado no se invalida |
| Teclado | Tab 4 → volumen; ArrowRight 35→36, Home→0, End→100; salida, indicador, `aria-valuetext` y `--m3-slider-value` siguen al valor. Rango: Tab 17 → mínimo, End→69 (máximo intacto en 70), ←→68; Tab 18 → máximo, Home→31 |
| AX | `role: slider` nativo; nombres «Volumen», «Volumen mínimo», «Volumen máximo»; `valuemin 0`, `valuemax 100`, valor 35/30/70; el deshabilitado expone `disabled` |
| Deshabilitado | foco/hover/pulsado forzados no encienden capa, anillo ni indicador; asa 4 |
| Contraste claro | 6,09 primary/página · 5,65 primary/inactiva · 6,09 on-primary/primary · 6,11 stop/inactiva · 7,10 indicador (recalculado, coincide con el informe) |
| `forced-colors` / motion | control nativo con `accent-color: Highlight`, decoración oculta, 0 desborde; `state`/`bubble`/`ring` con `transition: none` (el pomo hereda el 1 ms global de `base.css`) |

### 10.2 Diferencias encontradas y corregidas

| # | Severidad | Hallazgo | Evidencia | Corrección |
|---|---|---|---|---|
| A | **P2** | La variante centrada **no dibujaba el stop del extremo de inicio**. El kit lo repite en la pista inactiva izquierda (`58008:10982` lo instancia; `58008:10983` y el árbol de `Value=-50` muestran stops a 4–8 px de cada borde). Sin marcas, el control quedaba asimétrico. | Barrido de píxeles: extremo izquierdo 27–60 todo inactivo, sin punto; el derecho sí en 666–669. | Cuarta capa de stop en la pista WebKit (LTR y RTL) y en el path de Firefox (LTR y RTL), gobernada por `--_stop-left-alpha` = `clamp(0, value/5, 1)` en centrada. Verificado: 30–33 a la izquierda y 666–669 a la derecha; en RTL el stop del extremo alto pasa al lado físico correcto (valor 0 → solo izquierda; valor 100 → solo derecha). |
| B | **P3** | La **capa activa de marcas no estaba enmascarada** alrededor del asa: el clip acaba en `centro ± 2` y el relleno en `centro ± 8`, así que la marca del valor se repintaba en `on-primary` dentro del hueco de 6 dp. En 0 y 100 quedaba un punto suelto sobre el fondo (oscuro sobre oscuro en tema oscuro). | Píxeles: en 100, 789–793 = `on-primary` en el hueco; en 0, 198–202; en el rango 30–70, 612–613 y 378. | La misma `mask-image` de `::before` se aplica a `::after` (LTR y RTL). Verificado: los tres huecos quedan limpios (198-203 en 0, 790-793 en 100 y 608-623 en el asa final del rango) y las marcas del tramo activo siguen en `on-primary`. |
| C | **P2** | El arrastre desde la pista del **rango** mapeaba `clientX` sobre `.m3-slider__range` (640 px) en vez de sobre la pista (604 px, sangrada 18): el valor caía hasta **5 puntos** por encima en el 10 % y **7** al inicio de la pista a 320. | `pointerdown` sintético en el 10 % de la pista: 12 a 1280 y **15 a 320** (la versión anterior); en el 90 %: 88 y 85. | `valueAt` mide `.m3-slider__track`. Verificado: 10 % → 10 y 90 % → 90 exactos a 1280 y a 320. |
| D | **P2** | `forced-colors`: con `pointer-events: auto` en los dos inputs, el input superior (máximo) se tragaba **todos** los clics; el asa mínima no se podía arrastrar con puntero (solo con teclado). | `elementFromPoint` en 0/10/30/50/90 % devolvía `m3-slider__input--end`. | El puntero sigue apagado en la caja y activo en cada pomo, como en modo normal; la pista la resuelve el consumidor. Verificado: el 70 % devuelve el input del máximo y el resto la pista (arrastre del asa más cercana); los dos asas siguen pintadas. |
| E | **P2** | El rango **deshabilitado** de la preview se movía al arrastrar desde la pista: el listener de `pointerdown` no miraba `disabled` y `input.value` se puede escribir por JS. | Con la versión anterior, un `pointerdown` al 90 % dejaba `20/88` a 1280 y `20/85` a 320; con la guarda se queda en `20/60`. | Guarda `if (start.disabled || end.disabled) return;` en el handler. Verificado sin cambios de valor. |
| F | **P3** | El README no declaraba `--m3-slider-start/end`, que son contrato público del rango, y decía «Tres no las define el CSS». | Tabla de «Personalización por componente». | Fila nueva y frase ajustada. |
| G | **P3** | Los dos inputs del rango de la preview no tenían `name`, así que un formulario no enviaría los dos valores. | Atributos del markup. | `name="volumen-min"` / `name="volumen-max"`. |

### 10.3 Afirmaciones del informe que no se sostienen

- **`aria-valuetext` en AX.** Chrome **no** expone `aria-valuetext` en el árbol
  de accesibilidad de un `<input type="range">`: con `aria-valuetext="35 %"` el
  nodo sigue dando `valuetext: "35"` y `value: 35`. El atributo del DOM existe y
  lo usan los lectores que lo consultan, pero la fila «AX expone … valuetext
  «35 %»» de §6 es falsa. Comprobado con un input aislado y con el preview.
- **«Target 48 en el rango».** El target del rango es la pista completa (48 de
  alto) para el arrastre del consumidor, pero cada asa mide 4 de ancho y el
  input tiene `pointer-events: none`: sin el sincronizador, el blanco de puntero
  de cada asa es 4 × 44/68/108. Es la limitación ya aceptada en §7.13, no un
  target de 48 por asa.

### 10.4 Desviaciones que quedan

1. **Recorrido del asa 2…W−2 frente a 6…W−6 del kit.** El range nativo siempre
   centra el pomo a media anchura del borde de la pista; el kit lo separa 6 dp
   (su marca 0 cae bajo el asa). Por eso en 0 y 100 la marca del extremo queda
   4 dp al lado del asa. Con la máscara en las dos capas ya no se repinta en el
   hueco; el punto del extremo es el stop, que sí está a 6 dp.
2. **`forced-colors` pinta la unión de los dos progresos nativos** (0→máximo)
   en vez de solo el tramo 30–70. Los dos asas son visibles y operables (teclado
   y arrastre), pero la lectura visual del tramo activo no es la del rango.
   Corregirlo exige redibujar la pista con bordes/colores de sistema, fuera del
   alcance de este bloque.
3. **Firefox.** El espejo RTL de la centrada se añadió por simetría con el path
   WebKit, pero no se pudo medir: en este equipo solo hay Chrome. El path de
   Firefox no dibuja marcas, indicador, icono ni capa, y no reproduce el hueco
   de 6 dp (§7).

### 10.5 Re-medición tras las correcciones

`slider-kit.js` **139/0** a 1280 × 900 y a 320 × 800; sonda propia **84/84** a
1280 × 7200 y 320 × 9000, sin desborde; píxeles verificados en los cinco casos
corregidos (stop de inicio en 30–33, huecos de marcas limpios en 0/100 y en las
dos asas del rango, 10 % → 10 en el arrastre, hit-test de `forced-colors`,
rango deshabilitado inmóvil); `css-audit` 0 problemas y `motion-audit` sin
`slider.css`.

Commit: `fix(slider): stop de inicio en centrada, máscara activa y arrastre del rango`.

