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
componente (ver §6.2).

### Consumidores

`preview/navigation-rail.html` medido con el mismo probe antes y después
(`tools/probes/extended-fab-rail.js`, 1280 × 900):

| Medida | Antes (`568dc56`) | Después |
|---|---|---|
| FAB en reposo | 56 × 56 · r16 · icono 24 · padding 16/16 · sin sombra · capa 0 | idéntico |
| FAB expandido | 98,86 × 56 · r16 · hueco 8 · etiqueta 14/20·500 | idéntico |
| Vuelta a reposo | 56 × 56 | idéntico |

El rail no carga `extended-fab.css`: morpha el `.m3-fab` con sus propias reglas
en `navigation-rail.css` y la etiqueta `label-large`. No se tocó.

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
   Diferencia de 0,05 px, propiedad de la escala tipográfica, no del componente.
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
