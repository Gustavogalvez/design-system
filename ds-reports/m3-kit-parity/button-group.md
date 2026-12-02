# Button group — paridad con el Material 3 Design Kit

**Veredicto: paridad alta, con una desviación de geometría exterior.** El paquete
cubre las **dos** formas del kit: el grupo estándar (botones separados) con
`.m3-button-group` y el conectado (segmentos unidos) con `.m3-button-group--connected`.
Faltaban la escala del hueco estándar y dos radios por talla: el interior del
conectado (el adversario de `button` midió 8 en XSmall donde el kit pide 4) y el
radio al que baja el extremo exterior al pulsar (estaba fijo en 8). Los tres
quedan resueltos y medidos en las cinco tallas, dos formas, tres colores y
Icon|Label, con 2 a 7 botones. No se tocó `button.css` ni se añadió ningún
color literal.

La clase pública y el contrato de markup no cambian; se añade
`--m3-button-group-pressed-radius` como variable interna y el grupo pasa a leer
la talla de sus botones con `:has()`, de modo que el hueco y los radios no pueden
desincronizarse de lo que se pinta.

Fecha: 2026-12-02 · Rama `feat/m3-kit-parity` · Base `438941a`, árbol limpio.
Fuente: espejo `figma/material3` — página **Buttons** (`55141:14168`),
`COMPONENT_SET` **Standard button group** (`58424:8117`), **Connected button
group** (`57998:47111`) y los bloques **Building Blocks/Button group/Connected
segments** (`57998:46886`, `46931`, `46976`, `47021`, `47066`). Consultas con
`figma-local.mjs` (`tree`, `node`) y lectura del JSON de cada nodo.
Medición: `tools/ds-probe.ps1` + `tools/probes/button-group-kit.js`, Chrome
local, `deviceScaleFactor 1`, fuentes cargadas; estados reales con
`tools/cdp-states.js` (`CSS.forcePseudoState`, colores forzados y puntero grueso).

## 1. Qué implementa el paquete de las dos formas del kit

| Forma del kit | Nodo | En el paquete | Cómo |
|---|---|---|---|
| Standard button group | `58424:8117` | `.m3-button-group` | flex con `gap`; cada botón conserva su forma y su borde |
| Connected button group | `57998:47111` | `.m3-button-group--connected` | `gap` de 2 dp, radios por esquina y target recortado a medio hueco |

El kit las modela como dos `COMPONENT_SET` distintos y el paquete también: la
primera no toca los botones y la segunda los une compartiendo la silueta
exterior. Ninguna de las dos reimplementa el botón, y la selección sigue siendo
del consumidor (`aria-pressed`), como en `segmented-button`.

Matriz del kit leída de los nodos:

| `Standard button group` | Valores |
|---|---|
| `Type` | Round, Square (solo cambia la forma de cada botón) |
| `Size` | XSmall, Small, Medium, Large, XLarge |
| `Color` | Filled, Tonal, Outline |
| `Button type` | Icon, Label |
| Booleanos | `Show 5th button`, `Show 6th button`, `Show 7th button` (4 a 7 botones) |
| Variantes | 60 (5 × 2 × 3 × 2) + los booleanos |

| `Connected button group` | Valores |
|---|---|
| `Type` | Round, Square |
| `Size` | XSmall … XLarge |
| Booleanos | `Show 3rd`, `Show 4th`, `Show 5th` segment |
| Variantes | 10 (5 × 2) |
| Segmento | `minWidth` 48, `BetweenSpace` 2 |

## 2. Anatomía del kit, en dp

`itemSpacing` y `padding` del auto-layout, leídos variante a variante (los hijos
miden lo mismo que su caja visual, así que el hueco es el que se ve):

**Standard button group** — hueco y medio hueco de padding en los extremos:

| Talla | Alto | `itemSpacing` | `padding` inline | Ejemplo medido |
|---|---:|---:|---:|---|
| XSmall | 32 | **18** | 9 / 9 | `58424:8118` (4 × 40 + 3 × 18 + 18 = 232) |
| Small | 40 | **12** | 6 / 6 | `58424:8270` (4 × 95 + 3 × 12 + 6 + 6 = 428) |
| Medium | 56 | **8** | 0 | `58424:8310` (4 × 72 + 3 × 8 = 312) |
| Large | 96 | **8** | 0 | `58424:8406` (536), `58424:8462` (820) |
| XLarge | 136 | **8** | 0 | `58424:8502` (760), `58424:8558` (1072) |

**Connected button group** — `itemSpacing` 2 en las cinco tallas; el contenedor
es "fully round" (radio = media altura del segmento) y el radio de cada segmento
sale de los bloques `Connected segments`, que publican `State` × `Selected`:

| Talla | Alto | Radio interior (`Selected=False`) | Radio pulsado | Radio del contenedor |
|---|---:|---:|---:|---:|
| XSmall | 32 | **4** (`57998:46887`) | **12** (`46913`) | 16 |
| Small | 40 | **8** (`46932`) | **12** | 20 |
| Medium | 56 | **8** (`46977`) | **16** (`46985`) | 28 |
| Large | 96 | **16** (`47022`) | **28** (`47030`) | 48 |
| XLarge | 136 | **20** (`47067`) | **32** (`47075`) | 68 |

El segmento deshabilitado conserva el radio interior y no la forma seleccionada
(`46923`, `47013`, `47058`), y el contenedor del grupo repite la media altura en
todas las tallas (16 · 20 · 28 · 48 · 68), que es lo que ya hacía el paquete con
`calc(--m3-button-height / 2)`.

## 3. Diferencias encontradas

| # | Diferencia | Antes en el paquete | Kit | Severidad |
|---|---|---|---|---|
| 1 | Hueco del grupo estándar | 8 en todas las tallas (`--space-2`, y `12` con `--sm`) | 18 / 12 / 8 / 8 / 8 | P2 |
| 2 | Radio interior del conectado en XSmall | 8 | 4 | P2 (señalado por el adversario de `button`) |
| 3 | Radio interior del conectado en Large y XLarge | 8 | 16 y 20 | P2 |
| 4 | Radio del extremo exterior al pulsar | 8 fijo | 12 / 12 / 16 / 28 / 32 | P2 |
| 5 | Target vertical del segmento `--xs` | 40 (la regla solo cubría `--sm`) | 48 | P3 |
| 6 | El preview rotulaba `--md` con botones de 40 y `--sm` con "separación 12" | etiquetas falsas | 12 / 18 | P3 (contrato del preview) |

Lo que ya estaba bien y no se tocó: hueco de 2 dp del conectado, radio exterior a
media altura, `min-inline-size: 48`, los radios por esquina con
`__item--line-start` / `--line-end` al envolver, el `z-index` del anillo de foco,
el target horizontal recortado a 2 px, la elevación por talla en hover y el
`fit-content` del grupo.

Las dos formas estaban cubiertas: no faltaba ninguna, faltaban escalas. Igual que
en `button`, el paquete había tomado la talla base como única.

## 4. Cambios

Solo `src/components/button-group.css` y `preview/button-group.html`.

- **Hueco por talla.** El valor por defecto pasa a 12 (`--space-3`), que es Small,
  la talla base del botón. `--sm` pasa a 18 y se añade `:has()` para leer la
  talla de los hijos:
  `:has(> :is(.m3-button--xs, .m3-button--sm, .m3-icon-button--xs))` → 18, y
  `:has(> :is(.m3-button--md, …--lg, …--xl))` → 8. Las clases `--sm` y `--md` se
  conservan: siguen siendo el atajo explícito cuando el grupo no puede leer la
  talla.
- **Radio interior y radio pulsado por talla**, en las mismas reglas `:has`:
  XS 4 / 8, S 8 / 12 (por defecto), M 8 / 16, L 16 / 28, XL 20 / 32. Se añade
  `--m3-button-group-pressed-radius`; los cuatro sitios que lo usan
  (`:first-child`, `:last-child`, `--line-start`, `--line-end`) dejan de repetir
  `--md-sys-shape-corner-small`.
- **XLarge** usa `--md-sys-shape-corner-large-increased` (20) y
  `--md-sys-shape-corner-extra-large-increased` (32): son los dos tokens de la
  escala que coinciden con el kit, así que no hace falta ningún literal.
- **Target de `--xs`**: la regla de `::after` de 32 pasa a
  `:is(.m3-button--sm, .m3-button--xs)` (medía 40 de alto en `--xs`).
- **Comentarios y cabecera** del CSS actualizados a las cifras nuevas; ninguna
  regla existente se reformateó ni se cambió de sitio salvo las citadas.
- **Preview**: nota de cabecera y de cada sección con las cifras reales; sección
  «Tamaños» rehecha con las cinco tallas del grupo estándar (XS con `--sm`, Small
  sin clase, M con `--md`, L y XL solo con la talla del botón) y tres conectados
  (XS, M, XL) para ver los radios interiores 4 · 8 · 20; ejemplo nuevo de
  `Button type = Icon` con cuatro `.m3-icon-button`; contrato con la nota de
  tallas. Se conservan `role="group"`, `aria-label` y `aria-pressed`.

## 5. Medición

### 5.1 Matriz del kit (`button-group-kit.js`)

1125 comprobaciones (5 tallas × 2 formas × 3 colores × Icon|Label, 2 a 7
botones, envoltura con clases de posición, envoltura a 320 y barrido del propio
preview), **0 fallos**, consola vacía, a 1280 y a 320.

Antes del cambio, el mismo probe en su versión previa daba **943 comprobaciones
y 198 fallos**; las del radio pulsado se añadieron después, y habrían fallado las
cinco tallas.

Lecturas antes → después:

| Caso | Antes | Después |
|---|---|---|
| Estándar XSmall | hueco 8 | **18** |
| Estándar Small (defecto) | hueco 8 | **12** |
| Estándar Medium / Large / XLarge | 8 | 8 |
| Conectado XSmall | `16/8/8/16`, medio `8/8/8/8` | **`16/4/4/16`**, medio `4/4/4/4` |
| Conectado Small | `20/8/8/20` | `20/8/8/20` |
| Conectado Medium | `28/8/8/28` | `28/8/8/28` |
| Conectado Large | `48/8/8/48` | **`48/16/16/48`** |
| Conectado XLarge | `68/8/8/68` | **`68/20/20/68`** |
| Radio pulsado (XS→XL) | 8 en todas | **12 · 12 · 16 · 28 · 32** |
| `min-inline-size` de segmento | 48 | 48 |
| 2 a 7 botones (Small) | hueco 2 / 8 | hueco 2 / **12** |

### 5.2 Estados reales (`cdp-states.js`)

Con `CSS.forcePseudoState`, sobre los grupos de `button-group-adversary.js`:

| Grupo | Reposo | Pulsado |
|---|---|---|
| conectado exacto S, primer segmento | `20/8/8/20` | `12/8/8/12` |
| conectado S, segmentos del medio | `8/8/8/8` | `8/8/8/8` |
| conectado XS, extremo | `16/4/4/16` | `12/4/4/12` |
| conectado elevado M, extremo | `28/8/8/28` (level2 en hover) | `16/8/8/16` |
| conectado elevado XL, extremo | `68/20/20/68` (level3 en hover) | `32/20/20/32` |

En los cuatro, el interior no se mueve al pulsar: no se abre ninguna muesca
contra el vecino. En `forced-colors` los fondos colapsan y los radios se
mantienen.

### 5.3 Desborde a 320 y auditorías

```
.\tools\ds-probe.ps1 -Page preview/button-group.html -Width 320 -Height 800 -Mode json -Local
  → scrollW 320, clientW 320, overflow 0, console []
.\tools\ds-probe.ps1 -Page preview/button-group.html,preview/button.html,preview/split-button.html,preview/segmented-button.html -Width 320 -Height 800 -Mode json -Local -Eval tools/probes/overflow-320.js
  → overflow 0 en las cuatro, console [] en las cuatro
.\tools\ds-probe.ps1 … -Width 320 … -Eval tools/probes/button-group-kit.js
  → 1125 comprobaciones, 0 fallos, 0 elementos fuera del viewport
```

`node tools/css-audit.js`: 0 problemas (559 definidas · 535 usadas; la variable
nueva se usa). `node tools/motion-audit.js`: **P1 0 · P2 6 · P3 4**, idéntico al
estado base; `button-group.css` conserva su P2 (`forced-colors`) y su P3
(movimiento reducido global) de antes, sin regresiones ni hallazgos nuevos.

## 6. Desviaciones aceptadas

1. **El grupo estándar no aplica el padding de medio hueco** (9 en XS, 6 en S, 0
   en el resto). En el kit es el margen interior de un auto-layout que se dibuja
   sobre un frame; en CSS el grupo es un contenedor transparente, y añadirlo
   desplazaría el primer botón 9 px respecto a la línea de texto de al lado. La
   geometría que se ve —el hueco entre botones— sí coincide. Quien quiera el
   ritmo del kit puede poner `padding-inline: calc(var(--m3-button-group-gap) / 2)`.
2. **El grupo conectado `Type=Square` del kit es incoherente** y no se replica:
   su primer segmento lleva radio 100 (redondo) y el último el interior (4 en XS,
   8 en S), o sea, entra redondo y sale recto. El paquete mantiene los dos
   extremos a media altura entre sí, que es la lectura de "el grupo es una
   píldora" y la única simétrica. Las formas cuadradas de los botones siguen
   disponibles fuera del grupo (`--square`).
3. **No se aplican los morphs de hover ni de selección del segmento.** Los
   bloques `Connected segments` suben el radio al pasar el puntero
   (12 / 12 / 16 / 28 / 32) y lo llevan a "full" al seleccionar (`57998:46891`,
   `46981`, …), pero en un grupo eso abre una muesca contra el vecino y rompe la
   lectura de superficie única; es la misma decisión que ya estaba documentada
   para `aria-pressed` en el informe de `button`. Solo morpha el extremo
   exterior, y ahora con el radio pulsado de la talla.
4. **`.m3-icon-button` no se conecta.** El hueco lo hereda cualquier hijo (el
   ejemplo de `Button type = Icon` lo demuestra), pero los radios compartidos y
   el recorte del target viven en el contrato de `.m3-button`
   (`--_m3-bg-radius-*`). Conectar icon buttons exigiría un mecanismo por esquina
   dentro de `icon-button.css`, que este pase no puede tocar; para un control
   conectado de solo iconos está `segmented-button`. Las tallas de
   `.m3-icon-button` sí se leen para el hueco (`:has`).
5. **Ancho `fit-content` del conectado.** Se mantiene la desviación ya
   documentada: M3 lo describe a ancho completo con segmentos que se ensanchan;
   aquí se prefiere no imponer el layout (`inline-size: 100%` + `flex: 1` lo
   consiguen).
6. **`ds-docs/button-group.md` queda desactualizado** (dice `--md` = 8 por
   defecto, `--sm` = 12 y radio interior 8). El alcance de este commit son el CSS
   y el preview; la página de docs se actualiza en una pasada aparte.
7. **`:has()` no está exenta de coste.** El grupo consulta a sus hijos para
   resolver hueco y radios. Es la misma técnica que ya usan `tooltip`, `switch`,
   `field`, `slider`, `dialog` y `segmented-button`; en un contenedor con 2–7
   hijos la invalidez de estilo es despreciable y evita el error de tener que
   sincronizar dos clases a mano.

## 7. Archivos

| Archivo | Cambio |
|---|---|
| `design-system/src/components/button-group.css` | hueco y radios por talla; `--m3-button-group-pressed-radius`; target del `--xs`; comentarios |
| `design-system/preview/button-group.html` | cifras, sección de tamaños completa, ejemplo Icon, contrato |
| `ds-reports/m3-kit-parity/button-group.md` | este informe |
| `tools/probes/button-group-kit.js` | probe nuevo (fuera del paquete) |

## 8. Cómo re-verificar

```powershell
$n = "C:\Program Files\nodejs\node.exe"
.\tools\ds-probe.ps1 -Page preview/button-group.html -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\button-group-kit.js
.\tools\ds-probe.ps1 -Page preview/button-group.html -Width 320 -Height 800 -Mode json -Local
& $n tools/css-audit.js (Resolve-Path design-system).Path
& $n tools/motion-audit.js (Resolve-Path design-system).Path
```

Esperado: `checks 1125 / failures 0 / console []`; `overflow 0`; audit sin
problemas y motion-audit sin cambios respecto a la base.

## 9. Re-verificación adversaria

**Veredicto: el commit se sostiene.** Ningún P1. Los cinco números que declara el
informe —hueco 18/12/8/8/8, interior 4/8/8/16/20, pulsado 12/12/16/28/32, target
48 y radios exteriores a media altura— se reproducen con medición independiente,
también con `<a>` y con las clases en otro orden. Aparecieron un P2 preexistente
(el anillo de foco sobre `filled`), un P3 del preview que quedó corregido aquí y
tres observaciones de contrato que no justifican tocar el CSS.

Probes nuevos: `tools/probes/button-group-adv.js` (matriz `:has`, tallas
mezcladas, hueco/posición, 320, `aria-pressed`), `button-group-adv-states.js`
(cdp-states: foco real, pulsado, puntero grueso, árbol de accesibilidad),
`button-group-fit.js` (320 y 200 %), `button-group-spill.js` y
`button-group-rtl.js`.

### 9.1 `:has()`: no depende del elemento ni del orden

48 combinaciones montadas en memoria —`<button>` y `<a href>`, seis tallas, orden
de clases normal e invertido, estándar y conectado— con el **mismo resultado en
las cuatro esquinas de las cuatro variantes**: `<a class="m3-button m3-button--sm">`
mide exactamente lo mismo que `<button>`, y `m3-button--outlined m3-button--sm` lo
mismo que `m3-button--sm m3-button--outlined`.

| Hijo | Hueco estándar | Interior conectado | Pulsado exterior |
|---|---:|---:|---:|
| `--xs` / `--sm` (32) | **18** | **4** | 12 |
| sin clase (40) | **12** | 8 | 12 |
| `--md` (56) | **8** | 8 | 16 |
| `--lg` (96) | **8** | 16 | 28 |
| `--xl` (136) | **8** | 20 | 32 |

El `>` es la única dependencia real: si un consumidor envuelve los botones en un
`<div>`, `:has(> …)` no los ve y el grupo cae a 12/8. Es el contrato que ya
declara el preview (hijos directos), pero conviene que quede escrito.

**Tallas mezcladas.** Gana la mayor por orden de regla, y no siempre por
propiedad: `--sm` + `--md` da hueco 8, pulsado 16 pero **interior 4** (la regla
de `--md` no reescribe el interior porque Medium comparte el 8 de Small);
`--sm` + `--xl` da 8 · 20 · 32 y `sin clase` + `--xl` da 8 · 20 · 32. Es decir,
el hueco y el pulsado suben a la talla mayor y el interior puede quedarse en el
de la menor. Un grupo conectado con tallas mezcladas ya es un error de uso, pero
el resultado no es "todo al mayor". P3: documentar o normalizar con una sola
regla de talla.

### 9.2 Huecos, medio hueco y 320

El grupo no aplica el padding del kit, y la medición lo confirma: en las cinco
tallas `firstLeft` y `lastRight` valen **0** y `padding-inline` del grupo es 0.
La cuenta del XSmall del kit (4 × 40 + 3 × 18 + 9 + 9 = 232) queda en 214 en el
paquete: los 18 px que faltan son exactamente el padding 9/9, y **no tocan el
hueco entre cajas**, que mide 18 reales (`b.left − a.right`), no solo declarados.
Sigue siendo una desviación aceptable y ya documentada.

**7 botones a 320** (marco de 320, dos formas, XS y M): `groupW` 320 exacto,
0 desborde, 2 líneas, y el hueco vertical es el mismo que el horizontal de la
talla (18 en XS, 8 en M). En el conectado el hueco horizontal sigue en 2 y el
vertical en 18/8. La segunda línea arranca con esquina interior
(`4/4/4/4` en XS) si no se ponen `--line-start` / `--line-end`: es la limitación
conocida de `flex-wrap`, no una regresión.

### 9.3 Conectado

Reproducidos por CDP con `CSS.forcePseudoState`, no solo leyendo variables:

| Grupo | Reposo extremo | Pulsado extremo | Interior pulsado |
|---|---|---|---|
| XS (`--sm`) | `16/4/4/16` | **`12/4/4/12`** | `4/4/4/4` |
| Small | `20/8/8/20` | **`12/8/8/12`** | `8/8/8/8` |
| Medium | `28/8/8/28` | **`16/8/8/16`** | `8/8/8/8` |
| XLarge | `68/20/20/68` | **`32/20/20/32`** | `20/20/20/20` |

- **`aria-pressed` en el extremo** no rompe nada: con `aria-pressed="true"` el
  primer segmento conserva `20/8/8/20` (Small) y `68/20/20/68` (XLarge) porque
  las longhands por esquina del grupo (0,2,0) ganan al shorthand del toggle
  (0,2,0, declarado antes). Su radio pulsado sigue siendo `12` y `32`.
- **Sin muescas**: el interior no cambia al pulsar en ninguna talla, y la caja no
  se mueve (solo cambia el radio).
- **Unión del outlined**: no hay borde duplicado; hay 1 px + 2 px de hueco + 1 px.
  El kit no publica un conectado outlined (sus 10 variantes son tonal/filled), así
  que el resultado —segmentos con arista interior recta a 2 px— es una invención
  del paquete, no una desviación del kit.
- **RTL**: el primer hijo del DOM, que en RTL cae a la derecha, lleva
  `tl 8 / tr 20` y el último `tl 20 / tr 8`. Los radios siguen al DOM, no a la
  dirección física.
- **Target `::after`** (el probe del informe mide `min-inline-size`, no el
  target; esto sí es el target): con puntero grueso emulado, Small mide
  38 + 10 = **48**, XS 30 + 18 = **48** (antes 40) y XLarge 132 + 12 = 144. El
  hit-test a 1 px dentro del hueco devuelve **el propio** segmento y a 2 px el
  vecino: el target come exactamente medio hueco y no invade.

### 9.4 Split button: sin regresión

No comparte selectores con el grupo (no usa `.m3-button-group`), así que la
comprobación es empírica: se sirvió el árbol base con el `button-group.css` de
`438941a` y se midieron los 20 splits del preview. **Las 20 filas son idénticas**
al byte: caja del grupo, caja de la parte principal, caja de la flecha, hueco de
2, alineación vertical 0/0, radios `20/4/4/20` + `4/20/20/4` y padding 16/12
(12/10 en `--sm`). El commit no toca tokens compartidos.

### 9.5 Accesibilidad

| Comprobación | Resultado |
|---|---|
| Árbol de accesibilidad del grupo | `role=group`, nombre «Acciones del documento» |
| Segmento con `aria-pressed` | `role=button`, nombre «Día», `pressed=true`, `focusable` |
| Anillo tapado por el vecino | **No**: `:focus-visible` fija `z-index: 1` frente a `auto` y el anillo (3 px, offset 2) pinta por encima |
| Contraste del anillo contra el vecino | filled **1,00**, tonal 10,27, outlined 13,06 |
| Contra la página | 13,06 en los tres |
| Colores forzados | radios intactos (16/4/4/16, 68/20/20/68), fondos a Canvas, borde del botón a ButtonText |
| 200 % de texto | sin recorte de etiqueta y el grupo cabe en su marco; el que se sale es el botón `--xl` (hallazgo 2) |

**P2 (preexistente, no de este commit):** en un conectado `filled` el anillo es
`--md-sys-color-primary`, el mismo color que el relleno del vecino. Como el
offset de 2 px arranca justo donde acaba el hueco, los dos lados verticales del
anillo caen **íntegros** sobre el vecino: contraste 1,00 y desaparecen; solo se
ven las dos barras horizontales. No está tapado (el `z-index` funciona), está
camuflado. Arreglarlo pide un anillo de dos tonos o cambiar el color global del
foco; es una decisión de `base.css`, no de este componente, y por eso queda
abierto y no corregido aquí.

**P2 (fuera del alcance: `button.css`):** a 320 px con texto al 200 % la página
desborda **21 px**. Los cuatro elementos que se salen son `.m3-button--xl`:
`padding-inline` pasa de 64 a **128 px por lado** (es `--space-8: 4rem`) y un
botón de 260 px no cabe en su contenedor de 158; `max-inline-size: 100 %` no
puede encoger una caja por debajo de su padding. Son las filas L/XL nuevas del
preview las que lo destapan, pero la causa está en la talla del botón. A 100 %
el 320 sigue dando `overflow 0` en las cuatro páginas.

### 9.6 Hallazgos

| # | Hallazgo | Sev. | Estado |
|---|---|---|---|
| 1 | Anillo de foco 1,00 sobre el vecino en conectado `filled` | P2 | Abierto (preexistente, `base.css`) |
| 2 | Desborde de 21 px a 320 con texto 200 % (padding de `--xl`) | P2 | Abierto (fuera del alcance: `button.css`) |
| 3 | El «Pulsado» simulado del conectado no morphaba: 20 en vez de 12 | P3 | **Corregido** en el preview |
| 4 | Tallas mezcladas resuelven hueco/pulsado al mayor pero interior al menor | P3 | Documentado |
| 5 | `.m3-button-group--sm` pasó de 12 a 18; el atajo ya no significa «Small» | P3 | Documentado, sin cambio |
| 6 | Conectado `outlined`: arista interior recta a 2 px (variante inventada) | P3 | Documentado |

Sobre el punto 5: el par que recomienda la documentación —grupo `--sm` con
botones `--sm`— sigue midiendo 18 porque llega por `:has`, así que el cambio solo
alcanza a quien puso `--sm` con botones de 40. Revertirlo a 12 dejaría el atajo
de 18 sin camino para navegadores sin `:has`; se deja como está y se anota.

### 9.7 Archivos de esta re-verificación

| Archivo | Cambio |
|---|---|
| `preview/button-group.html` | la simulación `.demo-pressed` repone las esquinas exteriores del conectado con `--m3-button-group-pressed-radius` (mostraba 20, ahora 12) |
| `tools/probes/button-group-adv.js` | matriz `:has` por etiqueta y orden, tallas mezcladas, hueco/posición, 320, `aria-pressed` |
| `tools/probes/button-group-adv-states.js` | setup de cdp-states: foco real, pulsado, puntero grueso, AX |
| `tools/probes/button-group-fit.js` | desborde, recorte y geometría a 320 y a 200 % |
| `tools/probes/button-group-spill.js` | culpable del desborde y radios del demo |
| `tools/probes/button-group-rtl.js` | radios físicos del conectado en RTL |
| `tools/probes/split-button-geom.js` | geometría del split para el antes/después |

Tras el cambio: `button-group-kit.js` sigue en **1125 comprobaciones / 0 fallos**
a 1280 y a 320, `overflow 0` en button-group/button/split-button/segmented y las
auditorías sin cambios (css-audit 0 problemas; motion-audit P1 0 · P2 6 · P3 4,
con el mismo P2 de `forced-colors` y el mismo P3 de movimiento reducido).

### 9.8 Cómo repetir esta re-verificación

```powershell
$n = "C:\Program Files\nodejs\node.exe"
.\tools\ds-probe.ps1 -Page preview/button-group.html -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\button-group-adv.js
& $n tools\serve.js (Resolve-Path design-system).Path 8791    # en otra consola
& $n tools/cdp-states.js --url http://127.0.0.1:8791/preview/button-group.html --setup tools/probes/button-group-adv-states.js
& $n tools/adv-run.js --url http://127.0.0.1:8791/preview/button-group.html --width 320 --root-font 32 --eval tools/probes/button-group-fit.js
& $n tools/adv-run.js --url http://127.0.0.1:8791/preview/button-group.html --eval tools/probes/button-group-rtl.js
```

Esperado: hueco 18/12/8/8/8 también con `<a>`, `firstLeft 0`, 7 botones a 320 en
2 líneas sin desborde, `12/4/4/12 · 12/8/8/12 · 16/8/8/16 · 32/20/20/32` al
pulsar, target 48 en XS, RTL `tl 8 / tr 20` en el primer hijo, y el desborde de
21 px a 320 con texto al 200 % (hallazgo 2, abierto).
