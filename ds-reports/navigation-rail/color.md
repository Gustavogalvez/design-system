# Navigation rail — auditoría de color y roles (collapsed + expanded)

Veredicto: **PASS con reservas** — 0 P1, 3 P2, 3 P3.
Rama `feat/nav-rail-expressive`, `d8c20f8`. Solo lectura: no se modificó el repo.
Chrome headless 1280 × 1000, `tools\ds-probe.ps1 -Page preview/navigation-rail.html -Local`.
Medición con `getComputedStyle` sobre el elemento y sobre `::before` / `::after`, composición
alfa real y contraste WCAG 2.2 con los RGB calculados.

> **Actualización 2026-12-03 (`06f15f0`, rama `parity/navigation`).** El rail acoplado
> pasó de `surface-container` a **`surface`** (`#fef7ff` claro / `#110b1a` oscuro); el
> modal conserva `surface-container` (`#f5eaff`). Los pares «sobre rail» de §2 y el
> número de P2-1 se movieron con el fondo y están re-medidos en §8 de
> `ds-reports/m3-kit-parity/navigation-rail.md`: etiqueta activa **6,11 / 11,33**,
> inactivo **6,10 / 8,43**, anillo **6,09 / 13,06** y píldora **1,08 / 1,27**
> (antes 1,02 / 1,15 sobre `surface-container`). Las cifras de esta auditoría para
> `surface-container` siguen siendo válidas como el caso `--modal`.

Reproducción:

```powershell
.\tools\ds-probe.ps1 -Page preview/navigation-rail.html -Local -Mode json `
  -Eval C:\Users\gus\AppData\Local\Temp\opencode\nav-rail-color-probe.js
```

Método y honestidad de la medida:

- Las transiciones de `color` (150 ms) falsean `getComputedStyle`: el probe inyecta
  `*, *::before, *::after { transition: none !important }` y espera dos frames tras
  cambiar `data-mode`. Sin eso se lee el color del esquema anterior.
- `:hover`, `:focus-visible` y `:active` no se pueden forzar sin CDP, así que el probe
  inyecta reglas con **las mismas declaraciones** (`opacity: var(--state-*)`) sobre un
  atributo `data-probe-state`; las opacidades base (0,08 / 0,10 / 0,10) son las reales del CSS.
- `forced-colors` no se puede emular desde el eval: se inyecta el **bloque real** de
  `navigation-rail.css` (10 reglas) y se leen los colores de sistema que resuelve Chrome
  (`CanvasText` #000/#fff, `Highlight` #0078d7 / #1967d2, `HighlightText` #fff).
  Eso valida roles y selectores, no el render del sistema operativo.

## 1. Roles: lo que pide la guía vs. lo medido

### Claro (`data-mode="light"`) — rail `#f5eaff` (surface-container), cáscara `#faf0ff`

| Parte | Rol esperado | Medido | |
|---|---|---|---|
| Collapsed · píldora | `secondary-container` | `rgb(222,249,205)` #def9cd, opacidad 1 | ✅ |
| Collapsed · icono activo | `on-secondary-container` | `rgb(74,96,63)` #4a603f | ✅ |
| Collapsed · etiqueta activa | `secondary` | `rgb(78,101,68)` #4e6544, 12 px/700 | ✅ |
| Expanded · etiqueta activa | `on-secondary-container` (no `secondary`) | `rgb(74,96,63)` #4a603f, 14 px/700 | ✅ |
| Expanded · icono activo | `on-secondary-container` | `rgb(74,96,63)` #4a603f | ✅ |
| Inactivo | `on-surface-variant` | `rgb(104,87,130)` #685782 (icono y etiqueta) | ✅ |
| Fondo del rail | `surface-container` (opcional) | `rgb(245,234,255)`, anulable a `transparent` | ✅ |

### Oscuro (`data-mode="dark"`) — rail `#1e162b`, cáscara `#171022`

| Parte | Medido | |
|---|---|---|
| Collapsed · píldora | `rgb(29,41,23)` #1d2917 | ✅ |
| Collapsed · icono activo | `rgb(153,168,143)` #99a88f (on-secondary-container) | ✅ |
| Collapsed · etiqueta activa | `rgb(188,203,176)` #bccbb0 (secondary) | ✅ |
| Expanded · icono y etiqueta activos | `rgb(153,168,143)` #99a88f | ✅ |
| Inactivo | `rgb(180,165,200)` #b4a5c8 | ✅ |
| Fondo | `rgb(30,22,43)` #1e162b | ✅ |

Los seis roles de la referencia están implementados y **el horizontal usa
`on-secondary-container`, no `secondary`** en ambos esquemas.

## 2. Contraste real (texto 4,5:1 · icono/objeto 3:1)

| Par | Claro | Oscuro | Umbral |
|---|---|---|---|
| Icono activo sobre píldora | **6,11** | **6,04** | 3:1 ✅ |
| Etiqueta activa sobre píldora (expanded) | **6,11** | **6,04** | 4,5:1 ✅ |
| Etiqueta activa sobre rail (collapsed), 12 px | **5,54** | **10,22** | 4,5:1 ✅ |
| Inactivo (icono y etiqueta) sobre rail | **5,53** | **7,60** | 4,5:1 ✅ |
| Icono sobre capa + píldora (hover/foco/pulsado) | 5,48 / 5,33 / 5,33 | 5,28 / 5,07 / 5,07 | 3:1 ✅ |
| Etiqueta expanded sobre capa + píldora | 5,48 / **4,83** / 5,34 | 5,24 / 5,07 / 5,07 | 4,5:1 ✅ (margen 7 %) |
| Píldora sobre rail | **1,02** | **1,15** | — (ver P2-1) |
| Píldora sobre cáscara | 1,02 | 1,22 | — |
| Anillo de foco `primary` sobre rail | **5,52** | **11,78** | 3:1 ✅ |

El peor par de texto del componente es **4,83:1** (etiqueta inactiva del rail expandido
en claro, bajo la capa de foco/pulsado). Cumple, con poco margen. Ningún par baja de 4,5
ni de 3 en iconos.

## 3. Píldora y capa de estado

Forma y ubicación medidas (rect real del pseudo contra el rect del ítem):

| Variante | Ítem | Píldora `::before` | Capa `::after` | Opacidades |
|---|---|---|---|---|
| Collapsed | 96 × 64 en (81,402) | 56 × 32 en (101,408), radio 999 px | 56 × 32, idéntica | 0,08 / 0,10 / 0,10 |
| Expanded | 260 × 64 en (81,3519) | 228 × 56 en (97,3523) `inset-block: 4`, `inset-inline: 16` | 228 × 56, idéntica | 0,08 / 0,10 / 0,10 |

- La capa y la píldora comparten caja exacta: **la capa no se dibuja sobre los 260 × 64
  del ítem ni sobre los 16 de sangría**. Punto 6 del encargo: correcto.
- Collapsed activo: la tinta de la capa es `on-secondary-container` (#4a603f / #99a88f),
  la del contenido. ✅
- Expanded activo: la tinta de la capa es **`on-surface-variant`** (#685782 / #b4a5c8),
  distinta del contenido. Ver P2-2.
- El contraste no se pierde en ningún estado: la capa aclara la píldora clara y la
  oscurece en oscuro, y el contenido sigue ≥ 4,83 / ≥ 5,07.

## 4. Relleno apagado (`--m3-navigation-rail-background: transparent`)

Medido con la custom property puesta a `transparent` (rail `rgba(0,0,0,0)`), sobre
`surface` y sobre la cáscara real:

| | Claro · surface | Claro · cáscara | Oscuro · surface | Oscuro · cáscara |
|---|---|---|---|---|
| Icono inactivo | 6,10 | 5,79 | 8,43 | 8,08 |
| Etiqueta inactiva | 6,10 | 5,79 | 8,43 | 8,08 |
| Icono activo | 6,58 | 6,25 | 7,69 | 7,37 |
| Etiqueta activa | 6,11 (6,58 exp.) | 5,80 (6,25 exp.) | 11,33 (7,69 exp.) | 10,86 (7,37 exp.) |

Todo por encima de 3:1 (iconos) y 4,5:1 (etiquetas). La regla de accesibilidad de la
referencia se cumple con holgura. Nota: apagar el relleno **no mejora** la visibilidad de
la píldora (1,02 → 1,08), solo cambia el fondo del rail.

## 5. `forced-colors`

Bloque presente (10 reglas) y verificado inyectando las reglas reales:

| | Collapsed | Expanded |
|---|---|---|
| Píldora activa | `Highlight` (opacidad 1, 56 px) | `Highlight` (227 px, `inset-inline: 16`) |
| Icono activo | `HighlightText` | `HighlightText` |
| Etiqueta activa | `CanvasText` (queda fuera de la píldora) | `HighlightText` (va dentro) |
| Inactivo | `CanvasText` | `CanvasText` |
| Capa de estado | `content: none` | `content: none` |
| Borde del rail | `1px solid CanvasText` | `1px solid CanvasText` |
| Anillo de foco | `Highlight` | `Highlight` |

- `HighlightText` sobre `Highlight` = **4,54:1** (claro, #0078d7) y **5,43:1** (oscuro,
  #1967d2), suficiente para icono y etiqueta.
- La selección **no depende del color**: píldora del sistema + icono `FILL 1` + etiqueta
  en 700 (medido `font-weight: 700` en ambos esquemas).
- El reparto collapsed/expanded es el correcto en cada caso (etiqueta fuera → `CanvasText`;
  etiqueta dentro → `HighlightText`).

## 6. Hallazgos

### P1 — ninguno

Ningún par de texto o icono baja de su umbral, ningún rol está mal asignado, la capa
respeta la geometría de la píldora y el alto contraste conserva las tres señales.

### P2-1 · La píldora activa casi no se separa del rail (1,02:1 claro / 1,15:1 oscuro)

El rol es el correcto, pero la paleta generada deja `secondary-container` y
`surface-container` a la misma luminancia: `#def9cd` sobre `#f5eaff` = **1,02:1**, y
`#1d2917` sobre `#1e162b` = **1,15:1** (1,02 / 1,22 contra la cáscara). En escala de grises
la píldora desaparece; la selección se sostiene por el icono relleno y la etiqueta bold.
M3 no exige contraste a un indicador que no es el único portador del estado (el informe
anterior aceptó 1,10:1 para el rail por el mismo motivo), pero es una reserva medible y el
número conviene documentarlo. Opciones: dejarlo documentado o añadir un modificador
opcional con borde `secondary`/`outline` en la píldora para consumidores que necesiten una
señal más fuerte.

### P2-2 · En `--expanded` la capa de estado del activo usa el rol equivocado

En collapsed el color del contenido viaja en `.m3-navigation-rail__indicator`
(`on-secondary-container`) y `currentColor` de la capa acierta. Al mover la píldora al
ítem, el `color` del ítem se quedó en `on-surface-variant`: medido `::after` =
`rgb(104,87,130)` / `rgb(180,165,200)` **con el ítem activo**, cuando icono y etiqueta son
`on-secondary-container`. Efecto: el hover/foco del activo tiñe la píldora verde con
lavanda (`rgb(213,236,199)` en vez del `rgb(210,237,194)` que produce collapsed) y en
oscuro la aclara con un tono ajeno al contenido. El contraste aguanta (5,48 / 5,34), pero
mezcla dos roles y contradice el comentario de `navigation-rail.css:293-299` («el icono usa
on secondary container y arrastra la capa de estado de la píldora»), que dejó de ser cierto
en la variante nueva. Arreglo de una línea:

```css
.m3-navigation-rail--expanded
  .m3-navigation-rail__item[aria-current="page"] { color: var(--md-sys-color-on-secondary-container); }
```

### P2-3 · El anillo de foco del expandido no rodea la píldora: la desborda 12 px por lado

`.m3-navigation-rail--expanded .m3-navigation-rail__item:focus-visible` pone el `outline`
en el **ítem** con `outline-offset: calc(-1 * (64 - 56) / 2)` = −4 px. Ese −4 solo corrige
el eje vertical. Medido: ítem 260 × 64 en x = 81, píldora 228 × 56 en x = 97. El anillo
queda en 252 × 56 desde x = 85 (81 + 4), es decir **12 px más ancho que la píldora a cada
lado**; el comentario de la línea 416 («el anillo sigue la píldora») solo es cierto en
vertical. Contraste correcto (5,52 claro / 11,78 oscuro) y 3 px de grosor, así que es
pulido, no accesibilidad: se lee como un anillo descentrado respecto del relleno que
señala. Para ceñirlo a la píldora hace falta `inset-inline: 16px` en el outline (no
existe) o dibujar el anillo con un pseudo del mismo tamaño que `::before`.

### P3-1 · El doc de color sigue describiendo solo el rail collapsed

`ds-docs/navigation-rail.md` mantiene «Fondo del rail: `surface`», «Etiqueta activa:
`secondary`» y «Contraste: `secondary` sobre `surface` …» (líneas 211-222, 314-317), sin la
fila del horizontal (`on-secondary-container`) ni el par píldora/rail. También afirma
`outline-offset: -3px` (línea 201) cuando el CSS usa `2px`, y sigue diciendo «Solo variante
collapsed» (257, 323). Los contrastes citados siguen cumpliéndose, pero con otro fondo
(`surface-container`, 5,54 / 5,53 en claro).

### P3-2 · Sin roles de badge (`Error` / `On error`)

La referencia los incluye para el rail expandido. El componente no tiene slot de badge en
el markup ni reglas de color; el doc lo declara fuera de alcance. Si la variante expanded
sustituye al drawer, conviene al menos documentar dónde iría y con qué rol.

### P3-3 · Resto de `forced-colors` con una declaración muerta

`navigation-rail.css:463` conserva `transform: none` en la píldora, herencia de la antigua
animación `scaleX` que ya no existe. Inocuo, pero es ruido en el único bloque que un
consumidor de alto contraste va a leer.

## Resumen de la medida

- Roles: 6/6 correctos en claro y oscuro, incluido el horizontal con `on-secondary-container`.
- Texto: mínimo 4,83:1 (claro) y 5,07:1 (oscuro); iconos ≥ 5,07:1.
- Píldora/capa: cajas idénticas (56 × 32 y 228 × 56) y opacidades reales 0,08 / 0,10 / 0,10.
- Relleno apagado: mínimo 5,79:1 en el peor par, muy por encima de 3:1.
- `forced-colors`: píldora `Highlight`, contenido `HighlightText`/`CanvasText`, borde del
  sistema y selección con tres señales; 4,54:1 en el peor caso.
