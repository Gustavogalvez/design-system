# FAB — paridad con el Material 3 Design Kit

**Veredicto: paridad alta.** El set «FAB» del kit queda cubierto: tres tallas
(Default 56, Medium 80, Large 96), seis valores de `Color` (tres contenedores
y tres roles plenos) y los cuatro estados (Enabled, Hovered, Focused, Pressed),
más el deshabilitado propio del paquete. Se conservan todas las clases públicas
(`.m3-fab`, `--small`, `--large`, `--secondary`, `--tertiary`) y solo se añaden
`--medium`, `--primary-container`, `--secondary-container`, `--tertiary-container`,
`--primary-filled`, `--secondary-filled` y `--tertiary-filled`. Ningún consumidor
cambia de tamaño ni de color.

Fecha: 2026-12-02 · Rama `feat/m3-kit-parity` · Base `e777979`.
Fuente: espejo `figma/material3` — página **Buttons** (`55141:14168`),
`COMPONENT_SET` «FAB» (`57998:43426`, 72 variantes = 3 tallas × 6 colores ×
4 estados). Consultas con `figma-local.mjs` (`tree`, `node`) y lectura del JSON
de cada variante.
Medición: `tools/ds-probe.ps1` + `tools/probes/fab-kit.js`, Chrome local,
`deviceScaleFactor 1`, fuentes cargadas.

## 1. Anatomía en el kit

Cada `COMPONENT` mide la caja visual (56/80/96). Dentro, un frame
`State-layer` a ras (`inset: 0`) pinta la capa de estado y la `INSTANCE` del
icono va centrada. El estado `Focused` añade un `Focus indicator` de 3 px por
fuera.

### Tallas

| `Size` | Clase del paquete | Caja | Icono | Radio | `Focus indicator` |
|---|---|---:|---:|---:|---:|
| Default | (base) | 56 | 24 | 16 (`CornerLarge`) | 60 × 60, radio 18 |
| Medium | `--medium` | 80 | 28 | 20 (`CornerLarge increased`) | 84 × 84, radio 22 |
| Large | `--large` | 96 | 36 | 28 (`CornerExtraLarge`) | 100 × 100, radio 30 |

El set del kit no publica la talla de 40: su mínimo es 56. El `--small` de 40
se conserva por compatibilidad (ver §6).

### Colores

| `Color` | Relleno (light del kit) | Contenido | Clase del paquete |
|---|---|---|---|
| Primary container | `#EADDFF` | `#4F378A` | `.m3-fab` / `--primary-container` |
| Secondary container | `#E8DEF8` | `#4A4459` | `--secondary` / `--secondary-container` |
| Tertiary container | `#FFD8E4` | `#633B48` | `--tertiary` / `--tertiary-container` |
| Primary | `#6750A4` | `#FFFFFF` | `--primary-filled` |
| Secondary | `#625B71` | `#FFFFFF` | `--secondary-filled` |
| Tertiary | `#7D5260` | `#FFFFFF` | `--tertiary-filled` |

Los pares coinciden con los roles del esquema: `primary/on-primary`,
`secondary/on-secondary` y `tertiary/on-tertiary` para los roles plenos, y su
`*-container/on-*-container` para el resto.

### Estados (iguales en las 18 combinaciones talla × color)

| `State` | Capa | Elevación | Detalle |
|---|---|---|---|
| Enabled | 0 % | 3 (0 1 3 / 0 4 8 +3) | — |
| Hovered | 8 % | 4 (0 2 3 / 0 6 10 +4) | capa del color del contenido |
| Focused | 10 % | 3 | anillo 3 px **por fuera**, radio + 2 |
| Pressed | 8 % + ripple 10 % | 3 | el ripple es la animación congelada |

La capa es un frame a ras sobre el contenedor y bajo el icono; el color es el
del contenido (`on-*`). El anillo del kit es `secondary` en los seis colores.

## 2. Diferencias encontradas

| # | Kit | Antes (`e777979`) | Consecuencia |
|---|---|---|---|
| 1 | `Size=Medium` 80 / icono 28 / radio 20 | No existía; caía al default | Faltaba una talla entera |
| 2 | `Color=Primary` | Caía en primary container | Faltaba el rol pleno |
| 3 | `Color=Secondary` | Caía en primary container | Faltaba el rol pleno |
| 4 | `Color=Tertiary` | Caía en primary container | Faltaba el rol pleno |
| 5 | Icono de Large 36 | 36, pero el comentario decía «32 por encargo» | Solo documentación: el valor ya era el del kit |
| 6 | Anillo de foco `secondary` | `on-surface` | Se mantiene `on-surface` (ver §6) |
| 7 | Pressed 8 % + ripple | `--state-pressed` = 10 % estático | Se mantiene 10 % (ver §6) |

## 3. Cambios

`src/components/fab.css`:

- `--medium`: caja 80, icono 28 (`opsz` 28) y radio
  `--md-sys-shape-corner-large-increased` (20, el único 20 de la escala de
  forma y el valor medido en el kit).
- `--large`: se corrige el comentario del icono a 36 (valor del kit).
- Seis clases de color: `--primary-container` (explícita, igual que la base),
  `--secondary-container` y `--tertiary-container` (junto a las ya públicas
  `--secondary` y `--tertiary`) y `--primary-filled`, `--secondary-filled`,
  `--tertiary-filled` para los roles plenos.
- Comentarios: se documenta que `small` no está en el set y por qué el anillo
  de foco no usa `secondary`.
- Sin cambios en geometría, elevación, capas, icono ni estados: ya coincidían.

`preview/fab.html`:

- Tamaños: cuatro cajas (small 40, default 56, medium 80, large 96) con sus
  medidas en el pie.
- Color: seis variantes en dos filas de tres (contenedores y roles plenos),
  con el nombre de clase y el valor del kit.
- Estados: se añade la celda de foco (capa 10 % y anillo de 3 px) para cubrir
  los cuatro estados del kit.
- Tema claro: las seis variantes en vez de tres.
- Contrato: ejemplo de `--medium` y de `--primary-filled`.

## 4. Antes / después medido

### La matriz del componente

`tools/probes/fab-kit.js` monta 3 tallas × 6 colores (18 cajas) y comprueba
caja, radio, icono, relleno, tinta, capa en reposo, color de la capa y target;
después recorre los 72 cruces talla × color × estado aplicando las
declaraciones de la regla real de cada estado, y mide el contraste.

| Comprobación | Antes | Después |
|---|---:|---:|
| Checks del probe | 42 fallos / 370 | **0 fallos / 370** |
| Medium: caja · icono · radio · target | 56 · 24 · 16 · 56 | **80 · 28 · 20 · 80** |
| Primary: relleno / tinta | primary-container / on-primary-container | **primary / on-primary** |
| Secondary: relleno / tinta | primary-container / on-primary-container | **secondary / on-secondary** |
| Tertiary: relleno / tinta | primary-container / on-primary-container | **tertiary / on-tertiary** |
| Default y Large | 56 · 24 · 16 y 96 · 36 · 28 | igual |
| Contraste icono/relleno (6 colores × 2 modos) | 6,04 – 6,11 | 6,04 – 6,11 |

Estados medidos después: en los 72 cruces (3 × 6 × 4) la capa y la elevación
salen constantes: reposo 0 y nivel 3; hover 0,08 y nivel 4; foco 0,10 y nivel 3;
pressed 0,10 y nivel 3. En la talla default el foco mide `3px solid` con offset
2 y color `on-surface`; el deshabilitado queda sin capa, sin sombra, con fondo
`on-surface` al 10 % y tinta al 38 %. Las reglas `:hover`, `:focus-visible` y
`:active` conservan los tokens (`--state-hover`, `--state-focus`,
`--state-pressed`, niveles 3 y 4).

Nota de método: en headless la página no recibe el foco del sistema y
`:focus-visible` no se activa; el probe aplica en línea las declaraciones de la
propia regla (leídas de la CSSOM, sin duplicar valores) para medir el anillo.
La regla y sus tokens se comprueban aparte.

### Consumidores que anidan el FAB

Medidos con `tools/probes/fab-consumers.js` a 320 y a 1280, con el `fab.css` de
`e777979` y con el nuevo:

| Página | Elemento | Antes | Después |
|---|---|---|---|
| `navigation-rail` | `.m3-navigation-rail__fab` | 56 × 56 · r16 · icono 24 · sombra `none` · capa 0 | idéntico |
| `fab-menu` | `.m3-fab-menu__trigger` | 56 × 56 · r999 · icono 20 · nivel 3 · capa 0 | idéntico |
| `fab-menu` | `.m3-fab-menu__item` | 168,44 × 56 · r999 · icono 24 · nivel 3 | idéntico |
| las dos | desborde a 320 | 0 | 0 |

## 5. Verificación

    .\tools\ds-probe.ps1 -Page preview/fab.html -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\fab-kit.js
    # checks=370 failures=0 · consola 0

    .\tools\ds-probe.ps1 -Page preview/fab.html -Width 320 -Height 800 -Mode json -Local
    # data=null · consola 0

    .\tools\ds-probe.ps1 -Page preview/fab.html,preview/fab-menu.html,preview/navigation-rail.html,preview/extended-fab.html -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\overflow-320.js
    # overflow 0 en las cuatro páginas · consola 0

    node tools/css-audit.js design-system
    # 42 archivos · PROBLEMAS: 0

    node tools/motion-audit.js design-system
    # 37 archivos · P1 0 (los P2/P3 son previos y de otros archivos; el FAB no aparece)

También se revisó la vista a 1280 × 2400 y 320 × 2400: las dos filas de color
quedan equilibradas, las cuatro tallas se distinguen y el anillo de foco se ve
sobre el contenedor.

## 6. Desviaciones aceptadas

1. **Nombres de los roles plenos.** El kit llama `Color=Primary/Secondary/
   Tertiary` a lo que aquí es `--primary-filled/--secondary-filled/
   --tertiary-filled`, porque `--secondary` y `--tertiary` ya eran públicas con
   el significado de contenedor (y así siguen). `--primary-container` y sus dos
   hermanas explicitan la matriz del kit; `--secondary`/`--tertiary` quedan como
   alias de las de contenedor. Cambiar el significado de las clases existentes
   habría convertido un FAB tonal en uno de máximo énfasis sin avisar.
2. **Anillo de foco `on-surface`, no `secondary`.** El kit pinta el indicador
   con `secondary` en los seis colores; sobre el FAB `secondary` es el mismo
   color (1:1, invisible) y sobre `primary-container` en oscuro queda en 1,0
   con la paleta generada. El anillo se dibuja 2 px por fuera, así que su
   vecino inmediato es la superficie: `on-surface` da 15,4:1 (oscuro) y 12,1:1
   (claro) contra ella. Geometría idéntica al kit (3 px, radio + 2).
3. **Pressed al 10 %.** El kit congela la animación en 8 % de capa más un
   `Ripple` de 10 %. En CSS estático se usa el token `--state-pressed` (10 %),
   que es el valor de la especificación; no se replica el ripple congelado.
4. **`--small` (40) se conserva.** No está en el set del kit; retirarla rompería
   consumidores. Sigue con 40 · icono 24 · radio 12 y target de 48.
5. **Deshabilitado.** El kit solo publica cuatro estados; el paquete mantiene su
   `:disabled` (sin elevación, contenedor al 10 % y contenido al 38 %), que el
   kit no contradice.
6. **Radio medium.** No hay token de 20 en el sistema de forma salvo
   `--md-sys-shape-corner-large-increased` (20 px), que es el que se usa.
7. **Observación de tema, no del componente.** Con la paleta generada,
   `primary` (`#e1cbff`) y `primary-container` (`#d5bbfc`) son casi iguales en
   oscuro, así que los FAB `primary` y `primary container` se parecen. En claro
   difieren (`#6f4ea1` frente a `#d2b3ff`). Es una propiedad de los tokens; no
   se tocan aquí.

## 7. Archivos

- `src/components/fab.css` — tallas, colores y comentarios.
- `preview/fab.html` — matriz de tallas, seis colores, estado de foco, tema
  claro y contrato.
- `tools/probes/fab-kit.js` y `tools/probes/fab-consumers.js` — medición (viven
  fuera del paquete, como los probes de los componentes anteriores).
