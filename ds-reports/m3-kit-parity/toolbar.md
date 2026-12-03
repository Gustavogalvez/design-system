# Toolbar — paridad con el Material 3 Design Kit

**Veredicto: paridad alta.** El paquete ya acertaba en casi todo: alto 64, radio
`CornerFull` en la píldora, relleno lateral 8/16, target de 48 con la caja de 40
dentro, separación de 4, elevación 3 en la flotante y ninguna en la docked, y
los dos pares de color `surface-container` / `primary-container`. El contraste
con el kit encontró **una desviación real**, medida a 320: la píldora se capaba
a `100% - 32px` y, cuando el contenido no cabía, los 12 px que faltaban los
pagaba el relleno: el último icono tocaba la curva y **4 px de su target**
quedaban fuera del contenedor. Se corrige el techo de ancho, se completa la
matriz del preview con la píldora `--vibrant` (faltaba la cuarta combinación) y
se documenta en la página lo que el kit dibuja y el paquete no publica. No se
tocó ningún behavior, ni `divider.css`, ni tokens.

Fecha: 2026-12-03 · Rama `parity/navigation` · Worktree `navigation`
Fuente: espejo `figma/material3` — página **Toolbars** (`58295:22726`),
`COMPONENT_SET` **Toolbar** (`58467:8206`, 6 variantes), **Examples and Usage**
(`58027:76453`) y los bloques de construcción `Building Blocks/{Standard,
Vibrant}/Icon button` (`58694:34208`, `58694:35488`) y `…/Icon button
toggleable` (`58027:76098`, `58027:76201`). Consultas con `figma-local.mjs`
(`tree`, `node`, `var`) leyendo `absoluteBoundingBox`, `padding`, `itemSpacing`,
`cornerRadius`, `fills`, `effects`, `styles.effect` y los `boundVariables`.
Medición: `tools/ds-probe.ps1` + `tools/probes/toolbar-kit.js` (Chrome local,
`deviceScaleFactor 1`, `document.fonts.ready`), 1280 × 900 y 320 × 800.

## 1. Matriz del kit

El set tiene **6 variantes** = 2 configuraciones × 2 colores, con la orientación
vertical solo en la flotante:

| `Configuration` | `Color` | Nodo | Tamaño | Radio | Pad-i | Pad-b | Gap | Sombra |
|---|---|---|---:|---:|---:|---:|---:|---|
| Floating H | Standard | `58467:8210` | 168 × 64 | 32 | 8 | 8 | 4 | Level3 |
| Floating H | Vibrant | `58467:8260` | 168 × 64 | 32 | 8 | 8 | 4 | Level3 |
| Docked H | Standard | `58467:8235` | 412 × 64 | 0 | 16 | 8 | 8 | ninguna |
| Docked H | Vibrant | `58467:8285` | 412 × 64 | 0 | 16 | 8 | 8 | ninguna |
| Floating V | Standard | `58467:8325` | 64 × 168 | 32 | 12 | 8 | 4 | Level3 |
| Floating V | Vibrant | `58467:8350` | 64 × 168 | 32 | 12 | 8 | 4 | Level3 |

`paddingTop/Bottom` declara **12** en las cuatro variantes horizontales, pero el
frame es de alto fijo 64 con un slot de 48: `12 + 48 + 12 = 72` no cabe, así que
el slot se centra y el alto real deja **8 arriba y 8 abajo** (medido en
`58467:8210` y `58467:8235`: el slot arranca en `y + 8`). El valor efectivo es
8; el 12 declarado es el que sobrepasa el frame.

Datos que fijan el resto de la geometría:

- **Slot** `59293:6691` («Content (standard)»): 152 × 48 = 48·3 + 4·2, con
  `itemSpacing` 4. El del docked (`59293:6936`) usa 106 porque es el reparto del
  ejemplo, no una medida del componente.
- **Anchos de la píldora** en «Examples and Usage»: `58468:12680` 168 × 64 con
  tres acciones y `58468:11876` 220 × 64 con cuatro, es decir
  `8 + 48 + 4 + 48 [+ 4 + 48] + 8`. Con `58468:12743` (309 × 64) el kit mezcla
  icon buttons con **text buttons** de 40 de alto y 96/76/105 de ancho: la barra
  también admite botones de texto, no solo iconos.
- **Elevación**: `styles.effect` `50732:11522` = `0 1 3 #000 30%` +
  `0 4 8 3 #000 15%`, la cadena exacta de `--md-sys-elevation-level-3`
  (`src/tokens.css:156`). Las dos variantes docked no declaran `effects`.
- **Color**: relleno ligado a `54778:453` (`surface-container`, claro
  `#F3EDF7`) en standard y a `54778:410` (`primary-container`, claro `#EADDFF`)
  en vibrant. El icon button estándar del kit (`58694:34208`) pinta el glifo
  `#49454F` (`on-surface-variant`); el vibrant (`58694:35488`), `#4F378A`
  (`on-primary-container`). Caja 40, target 48, glifo 20 dentro de un marco de
  24.
- **Separadores**: `strokes: []` en las seis variantes. El kit no dibuja borde
  en la docked; el paquete ofrece `--separated` como extra para web.

## 2. Anatomía medida, sin diferencias

Contra `preview/toolbar.html` a 1280 × 900 (15 barras), todas las comprobaciones
del probe pasan:

| Medida | Kit | Paquete | |
|---|---:|---:|---|
| Alto docked / flotante | 64 / 64 | 64 / 64 | ✓ |
| Radio docked / flotante | 0 / 32 | 0 / 32 (efectivo; token `999`) | ✓ |
| Padding lateral docked / flotante | 16 / 8 | 16 / 8 | ✓ |
| Target de la acción al borde, docked | 16 | 16 | ✓ |
| Target de la acción al borde, píldora | 8 | 8 | ✓ |
| Separación entre acciones | 4 | 4 (`gap` 4 + margen 4 sobre caja 40) | ✓ |
| Píldora con 3 acciones | 168 | 168 | ✓ |
| Píldora con 4 acciones | 220 | 220 | ✓ |
| Sombra flotante | Level3 | `--md-sys-elevation-level-3` | ✓ |
| Sombra docked | ninguna | `none` | ✓ |
| Docked / vibrant (fondo) | `surface-container` / `primary-container` | mismos roles | ✓ |
| Tinta vibrant | `on-primary-container` | mismo rol | ✓ |

El ancho de la píldora sale de la misma aritmética que el kit: el margen de 4
que `.m3-toolbar__action` aporta por lado es lo que convierte la caja de 40 en el
target de 48 del kit, así que `8 + 48·n + 4·(n−1) + 8` da 168 y 220 exactos.

## 3. Diferencias encontradas

| # | Kit | Paquete (antes) | Impacto |
|---|---|---|---|
| 1 | Píldora con 8 de relleno en los dos extremos, sin comprimirse | `max-inline-size: 100% − 32px` sobre el contenedor: una píldora de 4 acciones en una pista de 240 medía **208**, el último icono tocaba la curva y su target asomaba **4 px** | Layout a 320: el borde redondeado se come el relleno |
| 2 | Cuarta combinación dibujada (floating + vibrant) | El preview solo tenía vibrant en docked | Ejemplo de la matriz incompleto |
| 3 | Píldora vertical 64 × 168 | No existe | Fuera de alcance, ver §6 |
| 4 | Sin borde en la docked | `--separated` opcional de 1 px | Extra del paquete, documentado |
| 5 | El set no dibuja texto | Título propio en `title-medium` (16/24) | Sin referencia en el kit |

## 4. Cambios

### `src/components/toolbar.css`

El techo de ancho de `.m3-toolbar--floating` deja de restar el margen externo al
contenedor y pasa a ser `min(100%, 100dvw − 2·16px)`:

```css
max-inline-size: min(
  100%,
  calc(100dvw - 2 * var(--m3-toolbar-external-margin))
);
```

- `100%` sigue evitando que la píldora se salga de su pista (el caso de la pista
  dimensionada por `max-content` que documentaba el comentario original).
- `100dvw − 32` conserva el margen de 16 con el borde de la pantalla cuando el
  contenedor llega al borde (la receta `position: fixed` de la página).
- Quien la coloca dentro de un contenedor con padding ya tiene su margen: restar
  los 16 otra vez era doble descuento y lo pagaba el relleno interior, que es
  justo lo que el kit mide.

No se añadió ningún token, clase ni color literal, y no se reformateó el resto
del archivo.

### `preview/toolbar.html`

- La píldora `--vibrant` entra en «Vibrant y estados»: la matriz del kit queda
  completa (docked/floating × standard/vibrant) y sirve de caso para el probe.
- Copia de «Floating» con los dos anchos del kit (168/220) y el motivo de que no
  se comprima; el pie de la píldora con título deja de prometer truncado cuando
  el texto cabe.
- Sección «Paridad con el kit» con lo medido y la razón por la que no hay
  orientación vertical.
- La receta de colocación fija ya no habla de `100% − 32px`.

## 5. Mediciones antes y después

`tools/probes/toolbar-kit.js` sobre `preview/toolbar.html` (tema del paquete,
modo oscuro).

| Caso | Antes | Después |
|---|---:|---:|
| Píldora de 4 acciones en pista de 240 (320 × 800) | 208, target final a **−4** | **220**, target a **8** |
| Píldora con título «Nota del lunes» (320) | 208, título truncado | 226, título completo |
| Píldora con título largo en caja de 320 (1280) | 262 | 294 (llena la caja; sigue truncando) |
| Píldora de 3 / 4 acciones (1280) | 168 / 220 | 168 / 220 |
| Desborde de página a 320 y a 1280 | 0 | 0 |

El cambio también mueve la píldora con título largo de 182 a 214 a 320: antes
heredaba el doble descuento y truncaba antes de tiempo.

### Comprobaciones automáticas

```
ds-probe 1280 · toolbar-kit.js   checks 21 · fallos 0 · overflow 0 · consola limpia
ds-probe 320  · toolbar-kit.js   checks 21 · fallos 0 · overflow 0 · consola limpia
css-audit.js                     42 archivos · problemas 0
motion-audit.js                  37 archivos · P1 0 · P2 6 · P3 4 (ninguno en toolbar.css)
```

### Accesibilidad

- `role="toolbar"` en las 15 barras, todas con `aria-label`. `aria-orientation`
  no se declara porque el valor por defecto ya es `horizontal` y la barra es
  horizontal; el kit solo dibuja la vertical, que no se publica (§6).
- Roving tabindex comprobado con teclado real (`tools/cdp-keys.js`, 1280 × 900):
  `Tab` enfoca «Volver» y `ArrowRight` pasa a «Compartir» **cruzando del grupo
  inicial al de acciones**; los `tabindex` quedan `[-1, 0, -1]`. Una sola
  parada de tabulación por barra en las 15.
- Foco visible: anillo de `3px solid rgb(225 203 255)` con `offset 2px`
  (`base.css`), `:focus-visible` activo tras la tecla. La barra no recorta
  (`overflow: visible`) y el slot central reserva 5 px para que el anillo del
  chip no se pierda.
- Contraste medido: tinta estándar **7,6:1** en oscuro y **5,5:1** en claro sobre
  el contenedor; tinta vibrant **6,1:1**. La barra contra la página queda en
  **1,06:1** (oscuro) y **1,10:1** (claro), la misma relación que el kit
  (`surface-container` sobre `surface`): el separador opcional y la elevación de
  la píldora son los que despegan la barra, como en el kit.

## 6. Lo que se descarta, con argumento

1. **Orientación vertical (64 × 168).** El kit la dibuja con el mismo relleno 8
   y radio 32. Publicarla exige que el behavior mueva el foco con arriba/abajo
   (hoy solo atiende izquierda/derecha, con espejo en RTL): un
   `role="toolbar" aria-orientation="vertical"` que no responde a las flechas
   verticales es peor que no ofrecer la variante. El behavior queda fuera del
   alcance de esta pista; se anota como pendiente para cuando se toque.
2. **Separación de 8 en la docked.** El kit la declara en las dos variantes
   docked, pero su único hijo es el slot y el `itemSpacing` del slot (106) es el
   reparto del ejemplo, no una medida. Los anchos de la píldora (168/220) sí son
   medidas y salen exactos con 4, que además es el «ContainerMinSpacing» de la
   guía y el aire que el divisor vertical de la barra (revisado en la pista C)
   ya da por supuesto. Se mantiene 4 en las dos configuraciones.
3. **Seleccionado dentro de una barra vibrant.** El bloque
   `Building Blocks/Vibrant/Icon button toggleable` pinta el seleccionado con
   contenedor `surface-container` lleno, glifo `on-surface` relleno y forma
   redonda. Ninguno de los ejemplos del kit muestra una acción seleccionada
   dentro de una barra vibrant (todas las instancias son el bloque no
   conmutable), así que la única fuente es el bloque suelto; el paquete conserva
   el modelo único de `icon-button` (tinta `primary` y forma cuadrada al
   seleccionar) para no tener dos verdades del mismo estado. El resultado sigue
   legible: 6,1:1 sobre la píldora vibrant.
4. **XR Toolbar** (`58823:1688`, 8 variantes) y los bloques XR de la misma
   página: son otra familia (botones de 88/119 de alto, superficies propias) y
   no hay componente XR en el paquete.
5. **Alto fijo 64.** El kit fija el frame; el paquete usa `min-block-size` para
   que la barra crezca con el zoom de texto en vez de recortar los targets. Se
   mantiene: a 200 % el kit recortaría.
6. **Título.** El set no dibuja texto, así que su tipografía no se puede
   contrastar; se deja `title-medium` como contrato del paquete.

## 7. Archivos

- `src/components/toolbar.css` — techo de ancho de la píldora + comentario con
  la medición.
- `preview/toolbar.html` — píldora vibrant, sección «Paridad con el kit» y copia
  ajustada.
- `tools/probes/toolbar-kit.js` — probe nuevo (vive en el tooling del
  workspace, fuera del paquete): geometría, colores por token, anchos 168/220,
  relleno conservado, roving tabindex y desborde.
- `ds-reports/m3-kit-parity/toolbar.md` — este informe.
