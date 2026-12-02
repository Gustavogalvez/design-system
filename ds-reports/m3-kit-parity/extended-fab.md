# Extended FAB — paridad con el Material 3 Design Kit

**Veredicto: paridad alta.** El set «Extended FAB» del kit queda cubierto: tres
tallas (Small 56, Medium 80, Large 96), seis valores de `Color` (tres
contenedores y tres roles plenos) y los cuatro estados (Enabled, Hovered,
Focused, Pressed), más el deshabilitado propio del paquete. Se conservan todas
las clases públicas (`.m3-extended-fab`, `--primary`, `--secondary`,
`--tertiary`, `--medium`, `--large`, `--collapsed`) y solo se añaden seis de
color. La geometría interior (padding, hueco, icono y radio) y la tipografía
pasan a ser las del kit.

Fecha: 2026-12-02 · Rama `feat/m3-kit-parity` · Base `568dc56`.
Re-verificación adversaria: §8 (commit auditado `09fb5ba`, corrección
`f035308`, sin push).
Fuente: espejo `figma/material3` — página **Buttons** (`55141:14168`),
`COMPONENT_SET` «Extended FAB» (`57998:43095`, 72 variantes = 3 tallas × 6
colores × 4 estados). Consultas con `figma-local.mjs` (`tree`, `node`, `var`) y
lectura del JSON de cada variante.
Medición: `tools/ds-probe.ps1` + `tools/probes/extended-fab-kit.js`, Chrome
local, `deviceScaleFactor 1`, fuentes cargadas.

## 1. Anatomía en el kit

Cada `COMPONENT` mide la caja visual (56/80/96) y contiene un frame
`State-layer` a ras (`inset: 0`) con el padding y el hueco reales. Dentro van la
`INSTANCE` del icono y un `TEXT` «Label»; el estado `Focused` añade un
`Focus indicator` de 3 px **por fuera**, con el radio + 2. El `State-layer` mide
exactamente lo mismo que el componente: la diferencia entre la caja del kit y
el frame es cero.

### Tallas (medidas dentro del frame)

| `Size` | Caja del kit («Label») | Alto | Icono | Hueco | Padding | Radio | Tipografía | Escala |
|---|---|---:|---:|---:|---:|---:|---|---|
| Small | 104 × 56 | 56 | 24 | 8 | 16 / 16 | 16 | 16 / 24 · 0,15 · 500 | `title-medium` |
| Medium | 146 × 80 | 80 | 28 | 12 | 26 / 26 | 20 | 22 / 28 · 0 · 400 | `title-large` |
| Large | 167 × 96 | 96 | 36 | 16 | 28 / 28 | 28 | 24 / 32 · 0 · 400 | `headline-small` |

La suma cuadra con el ancho HUG: 16+24+8+40+16 = 104; 26+28+12+54+26 = 146;
28+36+16+59+28 = 167. El texto mide 40/54/59 de ancho y 24/28/32 de alto (el
alto es la interlínea del rol). El padding vertical del frame (16/26/30) no
aporta: el componente tiene alto fijo y centra el contenido.

### Colores

| `Color` | Relleno (light del kit) | Contenido | Clase del paquete |
|---|---|---|---|
| Primary container | `#EADDFF` | `#4F378A` | base / `--primary` / `--primary-container` |
| Secondary container | `#E8DEF8` | `#4A4459` | `--secondary` / `--secondary-container` |
| Tertiary container | `#FFD8E4` | `#633B48` | `--tertiary` / `--tertiary-container` |
| Primary | `#6750A4` | `#FFFFFF` | `--primary-filled` |
| Secondary | `#625B71` | `#FFFFFF` | `--secondary-filled` |
| Tertiary | `#7D5260` | `#FFFFFF` | `--tertiary-filled` |

Los pares son los roles del esquema (`*-container`/`on-*-container` y
`primary`/`on-primary`, etc.). La capa de estado usa el color del contenido.

### Estados (constantes en las 18 combinaciones talla × color)

| `State` | Capa | Elevación (kit) | Detalle |
|---|---:|---|---|
| Enabled | 0 % | 3 (`0 1 3` / `0 4 8 +3`) | — |
| Hovered | 8 % | 4 (`0 2 3` / `0 6 10 +4`) | fundido de la capa |
| Focused | 10 % | 3 | anillo 3 px por fuera, radio + 2 |
| Pressed | 8 % + `Ripple` 10 % | 3 | el ripple es la animación congelada |

El indicador de foco del kit se pinta con `secondary` en los seis colores (es
un componente compartido, `58687:29680`, visible solo en la variante enfocada).

## 2. Diferencias encontradas

| # | Kit | Antes (`568dc56`) | Consecuencia |
|---|---|---|---|
| 1 | Medium: hueco 12 | 16 | 4 px de más entre icono y etiqueta |
| 2 | Medium: radio 20 (`CornerLarge increased`) | 16 (heredado de `CornerLarge`) | Esquina menos redonda que la talla 56 |
| 3 | Large: icono 36 | 32 | Icono 4 px pequeño |
| 4 | Large: hueco 16 | 20 | 4 px de más |
| 5 | `Color=Primary/Secondary/Tertiary` | No existían: todo caía en primary/secondary/tertiary container | Faltaban los tres roles plenos |
| 6 | `Color=* container` explícito | Solo alias `--secondary`/`--tertiary` | La matriz del kit no se podía declarar sin ambigüedad |
| 7 | Small: 56 · icono 24 · hueco 8 · padding 16 · radio 16 · 16/24 | igual | — |
| 8 | Elevación 3 → 4 → 3 → 3 | igual | — |
| 9 | Tipografía 22/28·400 y 24/32·400 | igual (`title-large` y `headline-small`) | — |

## 3. Cambios

`src/components/extended-fab.css`:

- `--medium`: hueco 12 (antes 16) y radio
  `--md-sys-shape-corner-large-increased` (20), el valor que publica el set.
- `--large`: icono 36 y `opsz` 36 (antes 32) y hueco 16 (antes 20). El radio
  sigue en `--md-sys-shape-corner-extra-large` (28).
- Seis clases de color con el mismo vocabulario que `fab.css`:
  `--primary-container`, `--secondary-container`, `--tertiary-container`
  (explícitas) y `--primary-filled`, `--secondary-filled`, `--tertiary-filled`
  (roles plenos). Orden: alias → contenedores → roles plenos, para que la clase
  explícita gane si se combinan.
- Comentarios: geometría medida del set, que el small liga **Title Medium** (no
  `label-large`) y por qué medium usa el token de 20.
- Sin cambios en elevación, capas, foco, deshabilitado, colapso ni en la API de
  tamaños.

`preview/extended-fab.html`:

- Sección «Seis colores»: primera fila con los tres contenedores y segunda con
  los tres roles plenos; la nota nombra las clases `*-container` y `*-filled`.
- Tamaños: medidas corregidas («80 · 28 · hueco 12», «96 · 36 · hueco 16») y
  radio 20 del medium; la talla 56 estrena la clase explícita
  `--primary-container`.
- Encabezado: seis colores e iconos 24/28/36.
- Tema claro: las seis variantes además del deshabilitado.
- Contrato: ejemplos de `--primary-filled` y `--tertiary-container`.

## 4. Antes / después medido

`tools/probes/extended-fab-kit.js` monta 3 tallas × 6 colores (18 cajas) y
comprueba alto, ancho derivado (padding + icono + hueco + etiqueta), radio,
icono, padding, hueco, tipografía (tamaño, interlínea, peso), fondo, tinta y
elevación. Después recorre las 54 celdas talla × color × estado (más las 18 de
reposo) clonando las declaraciones reales de cada regla de estado, y comprueba
también colapso, clases de color, precedencia, anillo de foco y contraste.

| Comprobación | Antes | Después |
|---|---:|---:|
| Checks del probe | **50 fallos / 430** | **0 fallos / 430** |
| Medium: hueco · radio | 16 · 16 | **12 · 20** |
| Large: icono · hueco | 32 · 20 | **36 · 16** |
| Primary / Secondary / Tertiary | contenedor primario (3 colores) | **rol pleno con `on-*`** |
| `--primary-container`, `--secondary-container`, `--tertiary-container` | inexistentes | **presentes y con precedencia** |
| Small: 56 · 24 · 8 · 16 · 16 | igual | igual |
| Colapso large: padding | 32 | **30** |

Estados medidos en las 54 celdas: reposo 0 y nivel 3; hover 0,08 y nivel 4;
foco 0,10 y nivel 3; pressed 0,10 y nivel 3. En todas las celdas la capa es
`currentColor` y la elevación coincide exactamente con el token del nivel.

Anillo de foco: la regla global de `base.css` es `outline: 3px solid
var(--md-sys-color-primary); outline-offset: 2px`, es decir, la misma geometría
del indicador del kit (3 px por fuera, radio + 2).

Contraste contenido/contenedor en los 12 pares (6 colores × 2 modos):
**6,04 – 6,11**, por encima de 4,5.

### Anchura de la etiqueta

La caja es HUG: el ancho propio sale de la etiqueta. Con la misma palabra del
kit («Label»):

| Talla | Ancho medido | Ancho del kit | Etiqueta medida / kit |
|---|---:|---:|---:|
| Small | 104,33 | 104 | 40,33 / 40 |
| Medium | 143,25 | 146 | 51,25 / 54 |
| Large | 163,34 | 167 | 55,34 / 59 |

La diferencia (0,33 – 3,66 px) está entera en el avance tipográfico: el preview
carga Roboto Flex variable y Figma usa Roboto estático. Padding, hueco, icono y
alto coinciden al píxel, así que no es una desviación de geometría del
componente (ver §6.2 y la descomposición medida en §8.2).

### Consumidores

`preview/navigation-rail.html` medido con el mismo probe antes y después
(`tools/probes/extended-fab-rail.js`, 1280 × 900):

| Medida | Antes (`568dc56`) | Después |
|---|---|---|
| FAB en reposo | 56 × 56 · r16 · icono 24 · padding 16/16 · sin sombra · capa 0 | idéntico |
| FAB expandido | 98,86 × 56 · r16 · hueco 8 · etiqueta 14/20·500 | idéntico |
| Vuelta a reposo | 56 × 56 | idéntico |

El rail no carga reglas del Extended FAB: `src/index.css` importa
`extended-fab.css` para todos los previews (§8.5), pero el FAB del rail lleva
`.m3-fab` y sus propias reglas en `navigation-rail.css`, y la etiqueta
`label-large`. No se tocó.

## 5. Verificación

    .\tools\ds-probe.ps1 -Page preview/extended-fab.html -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\extended-fab-kit.js
    # checks=430 failures=0 · consola 0

    .\tools\ds-probe.ps1 -Page preview/extended-fab.html -Width 320 -Height 800 -Mode json -Local
    # data=null · consola 0

    .\tools\ds-probe.ps1 -Page preview/extended-fab.html,preview/fab.html,preview/fab-menu.html,preview/navigation-rail.html -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\overflow-320.js
    # overflow 0 en las cuatro páginas · consola 0

    node tools/css-audit.js design-system
    # 42 archivos · PROBLEMAS: 0

    node tools/motion-audit.js design-system
    # 37 archivos · P1 0 (los P2/P3 son previos y de otros archivos; el Extended FAB no aparece)

También se revisó la vista a 1280 × 1400 y 320 × 1400: las dos filas de color
quedan equilibradas, las tres tallas se distinguen por icono y radio, y a 320
los FAB se apilan sin desbordar.

## 6. Desviaciones aceptadas

1. **Tipografía del small: el kit no usa `label-large`.** El brief la nombra,
   pero el `TEXT` del kit está ligado a la variable Typescale **Title Medium** y
   mide 16/24, 0,15 y peso 500. `label-large` (14/20) reduciría la etiqueta 2 px
   por línea. Se usa el token `title-medium`, que es lo que ya hacía el
   componente. Medium y large sí coinciden con lo publicado (22/28·400 y
   24/32·400).
2. **Avance de la etiqueta.** El paquete usa la familia de
   `--md-ref-typeface-plain` (Roboto Flex variable); el kit, Roboto estático.
   Con «Label» la etiqueta mide 0,33 px más en small y 2,75/3,66 px menos en
   medium/large. La geometría interior no cambia; solo el ancho HUG.
3. **Tracking del small.** El kit mide 0,15 px; el token
   `--md-sys-typescale-title-medium-tracking` es `0.0125em` → 0,2 px a 16 px.
   La diferencia no es 0,05 px sueltos: `letter-spacing` se aplica a cada uno de
   los cinco caracteres de «Label», así que son 0,25 px (medido en §8.2) y
   explican el 76 % del +0,33 px del small. Es propiedad de la escala
   tipográfica, no del componente.
4. **Anillo de foco `primary`, no `secondary`.** El kit dibuja el indicador con
   `secondary`; sobre el FAB secondary-container sería el mismo color (1:1) y el
   anillo desaparecería. Se mantiene el anillo global del paquete (`primary`,
   3 px, offset 2), idéntico en geometría. Nota P3: `fab.css` lo pinta con
   `on-surface`; unificar el color del anillo entre FAB y Extended FAB es una
   decisión de paquete pendiente, no de este componente.
5. **Pressed al 10 %.** El kit congela 8 % de capa más un `Ripple` de 10 %. En
   CSS estático se usa `--state-pressed` (10 %), el valor de la especificación;
   no se replica el ripple.
6. **Deshabilitado.** El kit solo publica cuatro estados; se conserva el
   `:disabled` del paquete (contenedor `on-surface` al 10 %, contenido al 38 %,
   sin sombra), que el kit no contradice.
7. **Ancho mínimo 80 px.** No es un dato del kit (sus frames son HUG); viene del
   baseline de M3 y no se ejerce con etiquetas de una palabra.
8. **Colapso.** El kit no tiene estado colapsado. El cuadrado del paquete usa el
   alto como lado (56/80/96) y centra el icono con padding
   `(alto − icono)/2` = 16/26/30; medium conserva radio 20 y large 28.
9. **`--primary` se mantiene** como alias de primary container, igual que
   `--secondary`/`--tertiary`. Los roles plenos no reutilizan esos nombres para
   no cambiar el significado de clases ya públicas.
10. **Padding vertical del kit.** El frame usa 16/26/30 arriba y abajo con alto
    fijo; aquí el componente usa `min-block-size`, así que el alto crece si la
    etiqueta envuelve (200 % de texto o contenedor estrecho). Es el
    comportamiento del paquete y no afecta a la matriz medida.

### Deuda de documentación (P2, fuera del repo)

`ds-docs/extended-fab.md` contradice lo medido y **no se toca** en esta rama:

- da `label-large`, hueco 12 y padding 16/20 al tamaño de 56 (el kit mide
  16/24, hueco 8 y 16/16);
- da icono 28, hueco 16, radio 16 y `title-medium` al medium (el kit: 28, 12,
  20 y `title-large`);
- da icono 32, hueco 20 y `title-large` al large (el kit: 36, 16,
  `headline-small`);
- solo documenta tres parejas de color y no menciona `--*-filled` ni
  `--*-container`.

Queda para la campaña de docs, como en `fab.md`.

## 7. Archivos

- `src/components/extended-fab.css` — tallas, seis colores y comentarios.
- `preview/extended-fab.html` — seis colores, medidas de tallas, tema claro y
  contrato.
- `ds-reports/m3-kit-parity/extended-fab.md` — este informe.
- `tools/probes/extended-fab-kit.js` y `tools/probes/extended-fab-rail.js` —
  medición (viven fuera del paquete, como los probes anteriores).

## 8. Re-verificación adversaria

Ataqué `09fb5ba` con medición propia, no con el probe del autor: 18 cajas
(3 tallas × 6 `Color` del kit) bajo seis combinaciones de pseudo-clase forzadas
con `CSS.forcePseudoState` (`hover`, `focus-visible`, `active` y sus cruces),
ratón real por `Input.dispatchMouseEvent`, `forced-colors` emulado, texto al
200 % de verdad (`--root-font 32`) y consulta al árbol de accesibilidad.

**Veredicto: se mantiene «paridad alta».** Ningún valor de geometría, color,
tipografía o estado necesita cambio: lo que aparece en esta pasada es de
demostración y de redacción, no de comportamiento. Dos correcciones
(`f035308`), ninguna toca una declaración de estilo: el preview no renderizaba
dos de las seis clases nuevas y un comentario describía mal la precedencia.

### 8.1 Tipografía y caja real del texto

El rol ligado a cada talla sale del CSS y se mide sobre el `TEXT` real, no
sobre tokens:

| Talla | Rol | `font` | Caja de la etiqueta | Caja del botón | Holgura vertical | Recorte |
|---|---|---|---:|---:|---:|---|---|
| Small | `title-medium` | 16/24 · 500 · 0,2 px | 40,33 × 24 | 104,33 × 56 | 32 px (16+16) | no |
| Medium | `title-large` | 22/28 · 400 · 0 | 51,25 × 28 | 143,25 × 80 | 52 px (26+26) | no |
| Large | `headline-small` | 24/32 · 400 · 0 | 55,34 × 32 | 163,34 × 96 | **64 px dentro de 96** | no |

`labelInside`, `labelFitsLine` y `clipped` dan `true/true/false` en las tres:
la caja de línea (`line-height`) es exactamente la del rol, está centrada en el
alto y no se recorta pese a `overflow: hidden`. El ancho de la etiqueta, medido
con `getBoundingClientRect`, es el avance del texto: no hay padding de más (ver
§8.2). La única desviación de rol es el tracking del small: 0,2 px frente a
0,15 px del kit.

**200 % de texto** (tokens del rol duplicados, y también `--root-font 32`
sobre la página real):

| Talla | Rol ×2 | Caja del botón | Etiqueta | Líneas | Holgura por lado | Recorte |
|---|---:|---:|---:|---:|---:|---|
| Small | 32/48 | 139,64 × 56 | 75,64 × 48 | 1 | 4 px | no |
| Medium | 44/56 | 185,30 × 80 | 93,30 × 56 | 1 | 12 px | no |
| Large | 48/64 | 208,78 × 96 | 100,78 × 64 | 1 | 16 px | no |

Con `--root-font 32` (200 % real de zoom) a 1280 × 900: 293,80 × 56,
398,83 × 80 y 439,63 × 96, `clipped = 0`, `overflow = 0` y el icono sigue
centrado (0,0 px de desvío). Forzando `max-inline-size: 120px` la etiqueta
envuelve (2/5/5 líneas) y el botón crece en alto (96/280/320) sin recortar: es
lo que documenta la desviación §6.10.

### 8.2 HUG: la geometría interior es exacta y el ancho lo mueve la fuente

La suma interior del paquete es la del kit, sin sobrantes:

| Talla | `padding + icono + hueco` (paquete) | `caja − etiqueta` (kit) | Etiqueta forzada al ancho del kit | Caja resultante / kit |
|---|---:|---:|---:|---:|
| Small | 16+16+24+8 = **64** | 104−40 = **64** | 40 px | **104 / 104** |
| Medium | 26+26+28+12 = **92** | 146−54 = **92** | 54 px | **146 / 146** |
| Large | 28+28+36+16 = **108** | 167−59 = **108** | 59 px | **167 / 167** |

Con la etiqueta del kit, la caja es el ancho del kit al píxel: lo que queda en
la tabla de §4 es avance de glifo. Descompuesto midiendo el mismo texto con y
sin cada eje:

| Talla | Δ caja | `letter-spacing` | Eje óptico (`opsz`) | Familia y métricas | Σ |
|---|---:|---:|---:|---:|---:|
| Small | +0,33 | **+0,25** (5 × 0,05) | −0,31 | +0,39 | +0,33 |
| Medium | −2,75 | 0 | **−2,13** | −0,62 | −2,75 |
| Large | −3,66 | 0 | **−2,88** | −0,78 | −3,66 |

El eje óptico es el factor dominante en medium y large: con
`font-optical-sizing: auto` la variable dibuja el glifo con el trazo de 24 px,
más estrecho que el Roboto estático del kit; al fijar el eje
(`font-variation-settings: normal; font-optical-sizing: none`) la etiqueta sube
a 53,38 y 58,22, casi el valor del kit. En el small ese −0,31 y el +0,39 de
familia se cancelan casi del todo, y el +0,33 es tracking. No se toca: el
paquete usa la misma familia con el mismo ajuste en botones, app bar y el resto
de la escala, y forzar el ancho con padding sería alejarse del kit.
**Descartado como defecto.**

### 8.3 Colores: nueve clases, sin ambigüedad

Las nueve clases y sus pares, medidos en claro y oscuro (12/12 fondo y tinta
iguales al rol):

| Clase | Contenedor | Contenido |
|---|---|---|
| (base) / `--primary` / `--primary-container` | `primary-container` | `on-primary-container` |
| `--secondary` / `--secondary-container` | `secondary-container` | `on-secondary-container` |
| `--tertiary` / `--tertiary-container` | `tertiary-container` | `on-tertiary-container` |
| `--primary-filled` | `primary` | `on-primary` |
| `--secondary-filled` | `secondary` | `on-secondary` |
| `--tertiary-filled` | `tertiary` | `on-tertiary` |

Las 20 parejas posibles de dos clases (10 sin orden × los dos órdenes en el
atributo `class`) dan siempre el mismo resultado: **rol pleno → contenedor
explícito → alias**. No hay ambigüedad ni dependencia del orden del HTML; la
precedencia es el orden de declaración en el archivo, porque las tres familias
pesan una sola clase. El comentario del CSS decía «la clase más específica
gana» y se corrigió.

Contraste (texto e icono, que heredan el mismo `color` en 12/12):

| Modo | Reposo | Hover (capa 8 %) | Foco/pulsado (capa 10 %) |
|---|---|---|---|
| Oscuro (6 colores) | 6,04 – 6,10 | 5,28 – 5,47 | 5,07 – 5,31 |
| Claro (6 colores) | 6,05 – 6,11 | 5,05 – 5,48 | **4,84 – 5,33** |

Todo ≥ 4,5, incluido el peor caso (claro, `tertiary-filled` enfocado, 4,84).
La capa de estado es `currentColor` en las 12 combinaciones, así que no hay
capa blanca ni color fijo.

Anillo: `primary` contra la superficie del preview da **13,06** (oscuro) y
**6,09** (claro), y contra `surface-container-low` 12,52 / 5,78. Sí coincide
con el relleno cuando el FAB es del mismo rol (`primary` = 1,00; contra
`primary-container` 1,15 en oscuro), pero el `outline-offset: 2px` deja una
franja de superficie entre contenedor y anillo, así que el anillo no toca el
relleno. Elegir `secondary` (lo que hace el kit) no arregla ese caso: chocaría
igual con `secondary-container`. La decisión de §6.4 se mantiene; lo que se
corrige es el motivo, no la elección.

### 8.4 Estados: pseudo-clases reales

18 cajas × 6 combinaciones (108 celdas) más el deshabilitado y el «sin icono»,
forzando la pseudo-clase en el motor y repitiendo con ratón real sobre dos FAB
del preview:

| Combinación | Capa | Elevación | Anillo |
|---|---:|---|---|
| Reposo | 0 | 3 | — |
| `:hover` | **0,08** | **4** | — |
| `:focus-visible` | **0,10** | 3 | 3 px `primary`, offset 2 |
| `:active` | **0,10** | 3 | — |
| `:hover` + `:focus-visible` | 0,10 | **3** | 3 px `primary`, offset 2 |
| `:hover` + `:active` | 0,10 | **3** | — |
| Deshabilitado (+ `:hover` forzado) | 0 | `none` | — |

Con ratón real: reposo 0/3 → hover 0,08/4 → pulsado 0,10/3 → foco 0,10/3 +
anillo. Es decir, **el hover sí sube a nivel 4 cuando está solo** (es lo que
publica el kit para `Hovered`) y **no sube cuando coincide con foco o pulsado**,
porque la regla de nivel 3 se declara después con la misma especificidad. Las
dos lecturas posibles del brief quedan cubiertas.

En `forced-colors: active`: fondo `Canvas` (#000), tinta `CanvasText` (#FFF),
borde `1 px solid ButtonText`, sombra `none`, anillo **`3 px solid Highlight`
(#1AEBFF) con offset 2** y capa 0,10. El borde suma 2 px al ancho HUG
(104,33 → **106,33**) y al cuadrado colapsado (56 → 58); es el precio de
conservar la silueta cuando el relleno y la sombra desaparecen, y ya estaba
antes de `09fb5ba`. Deshabilitado en colores forzados: tinta `GrayText`.

Árbol de accesibilidad: un FAB `--collapsed` **sin `aria-label`** conserva el
nombre (`button`, «Crear aviso») aunque la etiqueta esté a ancho 0 y opacidad 0,
así que el `aria-label` del contrato es una recomendación y no la única fuente
del nombre.

### 8.5 Consumidores: el rail no cambia

`preview/navigation-rail.html`, mismo probe: 56 × 56, radio 16, padding 16/16,
icono 24, sin sombra, capa 0 → 98,86 × 56, radio 16, hueco 8, etiqueta
14/20 · 500 → 56 × 56 al volver. Idéntico a §4.

La frase «el rail no carga `extended-fab.css`» era falsa: `src/index.css:18` lo
importa para todos los previews. No hay fuga porque el FAB del rail lleva
`.m3-navigation-rail__fab` + `.m3-fab` y ninguna clase `m3-extended-fab*`; se
comprobó el `className` medido y las seis reglas nuevas no lo alcanzan.

### 8.6 Regresión

| Página (320 × 800) | Desborde | Consola |
|---|---:|---|
| `preview/extended-fab.html` | 0 | 0 |
| `preview/fab.html` | 0 | 0 |
| `preview/fab-menu.html` | 0 | 0 |
| `preview/navigation-rail.html` | 0 | 0 |
| `gallery.html` | 0 | 0 |

`css-audit`: 42 archivos, `PROBLEMAS: 0`, ningún selector en varios archivos.
`motion-audit`: 37 archivos, P1 0; los P2/P3 son previos y de otros archivos
(button-group, checkbox, divider, field, list, search, surface); el Extended FAB
no aparece.

320 px **y** 200 % de texto a la vez: la página desborda 89 px, pero el commit
base `568dc56` da exactamente los mismos 89 px. La causa es el `min-content` del
`h1` (361,27 px), no el componente: las etiquetas de las tres tallas envuelven
(2 líneas en medium y large), `clipped = 0` y ningún FAB se sale de su sección.
Fuera del alcance de esta rama.

### 8.7 Correcciones a este informe

1. §4 «El rail no carga `extended-fab.css`» → lo importa `index.css`; lo que
   evita la fuga es el prefijo de clase. Corregido en el texto.
2. §6.3 «Diferencia de 0,05 px» → son 0,25 px (5 caracteres × 0,05), el 76 % del
   +0,33 del small. Corregido en el texto.
3. §4 avance de la etiqueta: queda descompuesto por eje óptico, tracking y
   métricas (§8.2). La conclusión no cambia.
4. §1 y §4 anillo: el indicador del kit es una caja de 108 × 60 con trazo de
   3 px centrado, o sea una banda de 0,5 a 3,5 px por fuera; el anillo global
   del paquete va de 2 a 5 px por fuera. El radio coincide (`radio + offset` =
   18/22/30, el radio + 2 del kit). Equivalente, no idéntico.
5. §3 «primera fila con los tres contenedores» → el preview usaba los alias y
   `--secondary-container`/`--tertiary-container` **no se renderizaban en
   ninguna parte** (solo los construía el probe). Corregido en `f035308`: las
   filas de «Seis colores» y «Tema claro» usan los seis nombres explícitos y
   los alias siguen en el resto de la página.
6. §3 precedencia: el comentario decía «gana la clase más específica»; las tres
   familias pesan lo mismo y gana la última declarada. Corregido.

### 8.8 Sospechas descartadas, con la medida

| Sospecha | Resultado |
|---|---|
| El kit liga el small a `label-large` | No: el `TEXT` es Roboto Medium 16/24, `letterSpacing` 0,15, peso 500 → `title-medium` |
| Medium a `title-medium` o Large a `title-large` | No: 22/28 · 400 y 24/32 · 400, leídos del `TEXT` de cada variante |
| 32 px de interlínea recortados dentro de 96 | No: sobran 32 px por lado; al 200 % (64) sobran 16 y el botón no crece |
| Hay padding de más en el HUG | No: 64/92/108 interiores = `caja − etiqueta` del kit; con la etiqueta del kit la caja da 104/146/167 exactos |
| Dos clases de color son ambiguas | No: 20 parejas × 2 órdenes, siempre rol pleno → contenedor → alias |
| El texto o el icono bajan de 4,5 con la capa de estado | No: mínimo 4,84 (claro, tertiary, enfocado) |
| El anillo desaparece sobre algún color | No contra la superficie (13,06/6,09); coincide con el relleno del mismo rol (1,00) pero el offset de 2 px lo separa |
| El hover sube de nivel un FAB enfocado o pulsado | No: 0,10 y nivel 3 en los cruces; solo sube a 4 cuando está solo |
| `forced-colors` pierde el borde, la sombra o el anillo | Conserva borde `ButtonText`, quita la sombra y pinta el anillo `Highlight` de 3 px |
| El colapsado sin `aria-label` queda sin nombre | No: el árbol de accesibilidad conserva «Crear aviso» |
| Las clases nuevas se filtran al FAB del rail | No: el rail solo lleva `.m3-fab`; 56 → 98,86 → 56, icono 24, sin sombra |
| El cambio mueve `fab`, `fab-menu` o `gallery` | No: 0 desborde y consola limpia en las cinco páginas |

### 8.9 Verificación

    node tools/serve.js design-system 8137
    node tools/cdp-states.js --url http://127.0.0.1:8137/preview/extended-fab.html \
      --width 1280 --height 900 --setup tools/probes/extended-fab-adv.js --json efab.json
    # 20 nodos × 6 estados: reposo 0/3 · hover 0,08/4 · foco 0,10/3+anillo
    # pulsado 0,10/3 · hover+foco 0,10/3 · hover+pulsado 0,10/3
    # deshabilitado 0/none · AX «Crear aviso» en el colapsado sin aria-label

    node tools/adv-run.js --url http://127.0.0.1:8137/preview/extended-fab.html \
      --media "forced-colors=active" \
      --force "main .m3-extended-fab--primary:focus-visible" \
      --eval tools/probes/extended-fab-adv-media.js
    # borde 1 ButtonText · sombra none · anillo 3 Highlight offset 2 · 106 × 56

    node tools/adv-run.js --url http://127.0.0.1:8137/preview/extended-fab.html \
      --root-font 32 --eval tools/probes/extended-fab-text200.js
    # 200 %: 3 tallas, 1 línea, clipped 0, overflow 0, icono centrado

    .\tools\ds-probe.ps1 -Page preview/extended-fab.html -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\extended-fab-kit.js
    # checks=430 failures=0 · consola 0

    .\tools\ds-probe.ps1 -Page preview/extended-fab.html,preview/fab.html,preview/fab-menu.html,preview/navigation-rail.html,gallery.html -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\overflow-320.js
    # overflow 0 en las cinco · consola 0

    node tools/css-audit.js design-system    # 42 archivos · PROBLEMAS: 0
    node tools/motion-audit.js design-system # 37 archivos · P1 0

### 8.10 Archivos de la corrección

- `preview/extended-fab.html` — las filas de seis colores usan `--*-container`.
- `src/components/extended-fab.css` — solo el comentario de precedencia.
- `ds-reports/m3-kit-parity/extended-fab.md` — esta sección y las correcciones
  de §4, §6.3 y §7.
- `tools/probes/extended-fab-adv.js`, `extended-fab-adv-media.js` y
  `extended-fab-text200.js` — medición de esta pasada.
- `ds-docs/extended-fab.md` **no se toca**: sigue como deuda P2 de la campaña
  de docs.
