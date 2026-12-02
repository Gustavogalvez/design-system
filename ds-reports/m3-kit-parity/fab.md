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
Re-verificación adversaria: §8 (commit auditado `1c751af`, corrección
`a7e6b2b`, sin push).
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

## 8. Re-verificación adversaria

Fecha: 2026-12-02 · commit auditado `1c751af` · commit de corrección `a7e6b2b`
· rama `feat/m3-kit-parity`, sin push.

**Veredicto: paridad alta confirmada. Ningún P1.** Se corrigieron dos defectos
—uno **P2** de producto que el informe no medía y un **P3** de precedencia de
clases— y quedan tres límites documentados y una deuda de documentación
externa. La matriz del kit (3 tallas × 6 colores × 4 estados), el centrado del
icono, los estados, los consumidores y los contrastes se volvieron a medir de
forma independiente del informe.

### 8.1 Medición independiente

Sin tocar el paquete se montaron los casos que el preview no cubre (`small`,
cruces de pseudo-clases, combinaciones de color) y se midieron con Chrome local
a 1280 × 900, `deviceScaleFactor 1` y fuentes cargadas.

**Tallas y target.** Cuatro tallas, icono centrado y `opsz` del icono:

| Talla | Clase | Caja | Icono | `opsz` | Radio | Target | Desvío del icono |
|---|---|---:|---:|---:|---:|---:|---:|
| Small | `--small` | 40 × 40 | 24 | 24 | 12 | **48 × 48** | 0,0 · 0,0 |
| Default | (base) | 56 × 56 | 24 | 24 | 16 | 56 × 56 | 0,0 · 0,0 |
| Medium | `--medium` | 80 × 80 | 28 | 28 | 20 | 80 × 80 | 0,0 · 0,0 |
| Large | `--large` | 96 × 96 | 36 | 36 | 28 | 96 × 96 | 0,0 · 0,0 |

El `--small` conserva 40, icono 24 y `opsz` 24: no hereda nada de Medium. El
desvío es el del centro del glifo respecto del centro de la caja.

**Estados, con pseudo-clases reales.** Se forzaron `:hover`, `:focus-visible`,
`:active` y los cruces con CDP (no declaraciones en línea) sobre 4 tallas y 6
colores, 9 nodos × 6 combinaciones:

| Combinación | Capa | Elevación | Anillo |
|---|---:|---|---|
| Reposo | 0 | 3 | — |
| Hover | 0,08 | 4 | — |
| Foco | 0,10 | 3 | 3 px, offset 2 |
| Pressed | 0,10 | 3 | — |
| **Hover + foco** | **0,10** | **3** | 3 px, offset 2 |
| **Foco + pressed** | **0,10** | **3** | 3 px, offset 2 |

El hover no sube el nivel de un FAB enfocado: el foco gana por orden de hoja y
la capa se queda en una sola. Idéntico en los 9 nodos medidos (4 tallas y las 6
familias de color, con la base como `primary container`).

**Contraste.** Icono/relleno en los 12 pares: **6,04–6,11** (mínimo en
`secondary-container` oscuro). Anillo `on-surface` contra su vecino real (el
hueco de 2 px, que muestra la superficie):

| Modo | vs `surface` | vs `surface-container-low` | vs el relleno del FAB |
|---|---:|---:|---:|
| Oscuro | 15,44 | 14,80 | 1,02–1,36 (5 de 6) |
| Claro | 12,10 | 11,50 | 1,98–11,23 |

El anillo no es adyacente al relleno: entre ambos quedan 2 px del fondo, así
que el vecino que cuenta es la superficie (≥ 11,5). En oscuro, cinco rellenos
claros quedan a 1,02–1,36 del anillo; se ven separados por el hueco, pero es
una fragilidad de la paleta, no del anillo (ver 8.2, P3-4).

Deshabilitado, compuesto sobre la superficie: **3,03** (oscuro) y **2,06**
(claro). Es un componente inactivo, exento de 1.4.3, y repite el patrón del
paquete (tinta `on-surface` al 38 %, fondo al 10 %, sin sombra).

**Consumidores.** Medidos antes y después del commit con el mismo marcado:

| Página | Elemento | Medida |
|---|---|---|
| `navigation-rail` | `.m3-navigation-rail__fab` | 56 × 56 · r16 · icono 24 · sombra `none` en reposo, hover, foco y pressed · capa 0 / 0,08 / 0,10 / 0,10 |
| `navigation-rail` | morph | 56 → 98,86 → 56, monótono en ambos sentidos (41 y 40 fotogramas) |
| `fab-menu` | `.m3-fab-menu__trigger` | 56 × 56 · r999 · icono 20 · nivel 3 · capa 0 |
| `fab-menu` | `.m3-fab-menu__item` | 168,44 × 56 · r999 · icono 24 · nivel 3 |
| `extended-fab` | página | sin cambios en el commit; 0 de desborde a 1280 y 320 |

El FAB del rail conserva elevación 0 en los cuatro estados y el anillo de 3 px;
el morph sigue funcionando con el FAB de 56 y su icono de 24. Un `--medium`
dentro del rail es otro caso, con su límite en P3-6.

**Colores forzados.** Antes y después de la corrección:

| Caso | Antes (`1c751af`) | Después (`a7e6b2b`) |
|---|---:|---:|
| Small 40 | target **46 × 46** | **48 × 48** |
| Default 56 | target **54 × 54** | **56 × 56** |
| Medium 80 | target **78 × 78** | **80 × 80** |
| Large 96 | target **94 × 94** | **96 × 96** |
| Foco | anillo 3 px `Highlight` (`rgb(26,235,255)`), offset 2 | igual |
| Silueta | borde 1 px `ButtonText`, fondo negro, tinta blanca | igual |

El FAB no desaparece y el anillo tampoco. El anillo forzado con `CSS.forcePseudoState`
sobre un FAB real mide `3 solid rgb(26,235,255)` con offset 2.

**Movimiento reducido.** `transition-duration` del FAB y de su `::before`:
**0,001 s** (el `!important` global de `base.css`), es decir, cambio inmediato.

**320 px y texto al 200 %.** `scrollWidth` 320 con `clientWidth` 320 en `fab`,
`fab-menu`, `navigation-rail` y `extended-fab`. Con la raíz a 32 px, las diez
variantes del preview conservan caja e icono y el glifo sigue centrado (0,0).

### 8.2 Hallazgos

| # | Gravedad | Qué | Medida | Estado |
|---|---|---|---|---|
| 1 | **P2** | El borde de 1 px de `forced-colors` encogía el `::after`: el inset se resuelve contra el padding box, no contra el border box. Es previo a `1c751af` (`e777979` ya lo tenía) y el informe no lo medía | small **46 × 46** (debía 48), default **54 × 54**, medium 78, large 94 | **corregido** (`a7e6b2b`) |
| 2 | P3 | En una combinación, `--primary-container` perdía contra `--secondary` porque el alias se declaraba después: la clase «explícita» no reseteaba nada | `--primary-container --secondary` → contenedor secundario | **corregido** (`a7e6b2b`) |
| 3 | **P2 documental (abierto)** | `ds-docs/fab.md` (fuera del repo, no se toca) contradice el vocabulario nuevo: llama «Medium (defecto)» al de 56, dice que el de 80 **«no se incluye»** y solo documenta tres contenedores. Además da radio 28 al default, cuando CSS y kit usan 16 | 0 referencias a `--medium`, `--*-filled` o `--*-container` | pendiente de la campaña de docs |
| 4 | P3 | En oscuro, cinco rellenos quedan a 1,02–1,36 del anillo `on-surface`; se ven por el hueco de 2 px, pero un FAB sobre un fondo del mismo tono que el anillo lo perdería. Es el mismo problema de paleta que §6.7 (`primary` y `primary-container` casi iguales en oscuro) | anillo/relleno 1,02 (tertiary container) | aceptado, no se toca la paleta |
| 5 | P3 | `--small` + `--medium` resuelve a **medium 80** con independencia del orden de las clases (gana la hoja, no el atributo). No hay consumidor que las combine, pero la API no lo dice | 80 × 80 · icono 28 · r20 en los dos órdenes | documentado aquí; una sola talla por FAB |
| 6 | P3 | Un `--medium` dentro del rail morpha con radio 16 y padding 16 (el icono salta de 26 a 16) porque la regla del rail solo excluye `--small`. No es una regresión: antes `--medium` no existía y `--large` ya morfaba así | expandido 102,86 × 80 · r16 · icono 28 | limitación documentada; `navigation-rail.css` no se toca |
| 7 | P3 | El informe dice «72 cruces (3 × 6 × 4)» en §4, pero `fab-kit.js` mide **54** celdas de estado (3 estados × 18) más el reposo una vez, y su lista de tallas **no incluye small** | `stateMatrix.cells = 54` | corregido el alcance en esta sección |

La corrección 1 añade `--m3-fab-border-width` (0 por defecto, 1 px en colores
forzados) y el `::after` lo descuenta:

    inset: min(
      calc(-1 * var(--m3-fab-border-width)),
      calc((var(--m3-fab-size) - 2 * var(--m3-fab-border-width) - 48px) / 2)
    );

Así el target vuelve a ser `max(caja, 48)` también con borde. La corrección 2
solo reordena las clases: alias heredados → contenedores explícitos → roles
plenos. Ningún valor cambia y los alias siguen funcionando solos (verificado en
la matriz de 18 cajas, 370/370).

### 8.3 Sospechas descartadas, con la medida

| Sospecha | Resultado |
|---|---|
| Algún consumidor usa `--secondary`/`--tertiary` esperando el rol pleno | No. En el repo solo las usa `preview/fab.html`, y `ds-docs/fab.md` las documenta como contenedor, que es lo que siguen siendo. `fab-menu` y `extended-fab` no usan `.m3-fab` |
| Un FAB con dos clases de color queda ambiguo | No: los roles plenos ganan siempre (las dos órdenes dan `primary`/`secondary`/`tertiary`), y tras el arreglo los contenedores explícitos ganan a los alias. Solo siguen combinándose mal dos tallas (P3-5) |
| El hover sube de nivel un FAB enfocado | No: `hover + focus-visible` da capa 0,10 y elevación 3 en las 4 tallas y los 6 colores |
| El `--small` hereda el icono o el `opsz` de Medium | No: 24/24, radio 12 y target 48 |
| El anillo desaparece sobre alguno de los seis colores | No: mínimo 11,5 contra el hueco/superficie en claro y 14,8 en oscuro |
| En `forced-colors` desaparecen el FAB o el anillo | No: fondo negro, tinta blanca, borde `ButtonText`, anillo `Highlight` de 3 px |
| Los consumidores cambian de tamaño, radio, icono o elevación | No: rail 56/r16/sin sombra y fab-menu 56/r999/nivel 3, idénticos antes y después |
| A 320 o con el texto al 200 % desborda o se descentra | No: 0 de desborde en las cuatro páginas; caja e icono estables y centrados |
| El deshabilitado conserva sombra, capa o hover | No: sombra `none`, capa 0, `cursor: not-allowed`, sin transición |

### 8.4 Verificación final

    .\tools\ds-probe.ps1 -Page preview/fab.html -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\fab-kit.js
    # checks=370 failures=0 · consola 0

    .\tools\ds-probe.ps1 -Page preview/fab.html -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\fab-adversary.js
    # small 40/24/r12/target 48 · default 56/24/16 · medium 80/28/20 · large 96/36/28
    # anillo 15,44 / 12,10 contra superficie · icono 6,04–6,11

    node tools/cdp-states.js --url http://127.0.0.1:8123/preview/fab.html --setup tools/probes/fab-states.js
    # reposo 0/3 · hover 0,08/4 · foco 0,10/3 · pressed 0,10/3
    # hover+foco 0,10/3 · foco+pressed 0,10/3 · target 48/56/80/96 en coarse y forced-colors

    node tools/adv-run.js --url http://127.0.0.1:8123/preview/fab.html --media "forced-colors=active" --force ".preview section:nth-of-type(1) .m3-fab:focus-visible" --eval tools/probes/fab-adv-media.js
    # target 48x48 · 3 solid rgb(26,235,255) offset 2 · borde 1 ButtonText

    node tools/adv-run.js --url http://127.0.0.1:8123/preview/fab.html --width 320 --root-font 32 --eval tools/probes/fab-text200.js
    # overflow 0 · 4 tallas estables · icono 0,0 / 0,0

    .\tools\ds-probe.ps1 -Page preview/navigation-rail.html -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\rail-fab-morph.js
    # 56 → 98,86 → 56, monótono

    node tools/css-audit.js design-system
    # 42 archivos · PROBLEMAS: 0

    node tools/motion-audit.js design-system
    # 37 archivos · P1 0 (los P2/P3 son previos y de otros archivos; el FAB no aparece)

Los probes de esta pasada viven fuera del paquete, en `tools/probes/`:
`fab-adversary.js`, `fab-states.js`, `fab-adv-media.js`, `fab-disabled.js`,
`fab-rail-medium.js`, `fab-rail-states.js` y `fab-text200.js`.

### 8.5 Archivos de la corrección

- `src/components/fab.css` — `--m3-fab-border-width`, inset del `::after` y
  orden de las clases de color.
- `preview/fab.html` — la nota de color nombra las tres clases `-container`
  (antes solo se veían en el CSS).
- `ds-reports/m3-kit-parity/fab.md` — esta sección.
- `ds-docs/fab.md` **no se toca**: queda como deuda de la campaña de docs
  (P2-3).
