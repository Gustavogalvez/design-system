# Navigation bar — paridad con el Material 3 Design Kit

**Veredicto: paridad alta tras corregir la píldora.** El paquete acertaba en
altura (80), reparto vertical (12 + 32 + 4 + 16 + 16), icono de 24, gap de 4,
tipografía `label-medium` (12 / 16 / 0.5), radios, roles de color, capa de
estado, target y foco. Se desviaba en **la píldora del destino activo, que
medía 56 × 32 y ahora mide 64 × 32**, y en **el orden del nombre accesible del
badge** («4 Avisos» → «Avisos 4»). Se añade el espécimen de **cuatro destinos**
(la matriz del kit es 3 / 4 / 5). Quedan, con argumento, la altura de 80 frente
al set compacto de 64, la tinta `secondary` de la etiqueta activa, el peso 700,
la sombra de nivel 2 y el ítem horizontal de 48.

Fecha: 2026-12-03 · Rama `parity/navigation` · Sin push.
Fuente: espejo `figma/material3` — página **Navigation** (`55141:14251`):
`COMPONENT_SET` **Navigation Bar: Vertical items** (`58016:37259`, 3 variantes),
**Navigation Bar: Horizontal items** (`58016:37236`, 4), **XR/XR Navigation
bar** (`57547:4795`, 3) y los bloques **Building Blocks/Navigation bars/Vertical
nav item** (`58016:36961`, 24) y **Horizontal nav item** (`58016:37099`, 24).
Consultas con `figma-local.mjs` (`tree`, `node`, `var`).
Medición: `tools/ds-probe.ps1` + `tools/probes/navigation-bar-kit.js` (Chrome
local, `deviceScaleFactor 1`, `document.fonts.ready`), 1280 × 900 y 320 × 800;
árbol real de accesibilidad, `forced-colors` y `prefers-reduced-motion` con
`tools/ax-runner.js` + `tools/probes/navigation-bar-media.js`.

## 1. Matriz del kit

| Conjunto | Nodo | Tamaño | Variantes | Ítem | Píldora | Reparto |
|---|---|---|---|---|---|---|
| Navigation Bar: Vertical items | `58016:37259` | 412 × **64** | `Nav items` 3 / 4 / 5 | 137,33 / 103 / 82,4 × 64 | **56 × 32** | 6 / 6, gap 4 |
| Navigation Bar: Horizontal items | `58016:37236` | 741 × **64** | `Nav items` 3 / 4 / 5 | 140,33 × 64 | **92 × 40** (hug) | píldora 16/16 + 8/8, gap 4 |
| XR/XR Navigation bar | `57547:4795` | 352 / 464 / 576 × **80** | `Segments` 3 / 4 / 5 | 112 × 80 | **64 × 32** | 12 / 16, gap 4 |

El set vertical reparte los destinos por igual (412 / 3 = 137,33; / 4 = 103;
/ 5 = 82,4) y usa `ItemBetweenSpace = 0`. El horizontal también: la píldora
abraza icono + etiqueta (16 + 24 + 4 + 32 + 16 = 92) y el ítem mide 140,33.

Anatomía del ítem, en dp:

| Medida | 80 de alto (`57547:4812`) | 64 de alto (`58016:37073`) |
|---|---:|---:|
| `paddingTop` / `paddingBottom` | 12 / 16 | 6 / 6 |
| Píldora (`Icon container`) | 64 × 32, radio 100 | 56 × 32, radio full |
| Icono | 24 (glifo 20 dentro de 24) | 24 |
| Hueco píldora → etiqueta | 4 | 4 |
| Etiqueta | 12 / 16 / 0.5 · 600 activa · 500 inactiva | 12 / 16 / 0.5 · 500 activa · 500 inactiva |
| Color de etiqueta activa | `on-surface` `#1D1B20` | `secondary` `#625B71` |
| Color de icono activo | `on-secondary-container` `#4A4459` | idem |
| Píldora / contenedor | `secondary-container` `#E8DEF8` / `surface-container` `#F3EDF7` | idem |
| Elevación | sin `effects` | sin `effects` |
| Forma del contenedor | radio 80 (XR) | `CornerNone` |

Los tokens públicos del kit (token catalog, Baseline) publican **80 de
contenedor, píldora 64 × 32, etiqueta activa `on-surface`, icono activo
`on-secondary-container` e indicador `secondary-container`**. Compose
(androidx-main, `41.1.19`) mantiene las dos alturas: `ContainerHeight 64` y
`TallContainerHeight 80`; el ítem expresivo usa `ActiveIndicatorWidth 56`,
`Height 32`, `IconLabelSpace 4`, `IconSize 24` e `HorizontalItemHeight 40`. El
paquete eligió la barra alta (80) con el reparto 12/16 y, hasta hoy, la píldora
del set compacto (56): una mezcla de las dos generaciones.

## 2. Diferencias encontradas

| Medida | Kit 80 | Kit 64 | Antes | Después |
|---|---|---|---|---|
| Alto de barra | 80 | 64 | 80 ✓ | 80 |
| Alto de ítem | 80 = 12+32+4+16+16 | 64 = 6+32+4+16+6 | 80 ✓ | 80 |
| **Píldora** | **64 × 32** | 56 × 32 | **56 × 32** | **64 × 32** |
| Icono (glifo) | 24 | 24 | 24 ✓ | 24 |
| Gap icono ↔ etiqueta | 4 | 4 | 4 ✓ | 4 |
| Etiqueta | 12/16/0.5 · 500 | idem | 12/16/0.5 · 500 ✓ | idem |
| Peso activo | 700 (token) / 600 (kit) | 500 | 700 | 700 |
| Contenedor | `surface-container` | idem | ✓ | ✓ |
| Inactivo | `on-surface-variant` | idem | ✓ | ✓ |
| Píldora | `secondary-container` | idem | ✓ | ✓ |
| Icono activo | `on-secondary-container` | idem | ✓ | ✓ |
| Etiqueta activa | `on-surface` | `secondary` | `secondary` | `secondary` |
| Elevación | ninguna (kit) | ninguna | nivel 2 | nivel 2 |
| Ítem horizontal | — | 64 | 48 | 48 |
| Píldora horizontal | — | 40 | 40 ✓ | 40 |
| Nombre accesible del badge | — | — | **«4 Avisos»** | **«Avisos 4»** |
| Anclaje del badge | — | — | 2 / 4 · 12 × 14 ✓ | idem |

El resto ya coincidía: `ItemBetweenSpace 0` (segmentos de igual ancho),
`CornerFull` en la píldora, `CurrentColor` en la capa de estado, `aria-current`
en el activo, radio 0 del contenedor, target de 80 × ≥ 54 y el anclaje del
badge, que se conserva intacto: 16 × 16, asoma 2 por arriba y 4 por el borde de
cierre, solapa 12 × 14 con el icono (la misma medida que auditó el badge).

## 3. Cambios

### `src/components/navigation-bar.css`

1. **Píldora 56 → 64.** `--m3-navigation-bar-indicator-inline` pasa a `64px`
   (`ActiveIndicatorWidth 64.0.dp`), que es el valor del token público y de la
   variante de 80 del kit. La píldora, la capa de estado y la caja del icono
   comparten `min(64px, 100%)`, así que a 320 con cinco destinos (segmento 54)
   se ciñen al segmento y no invaden al vecino.
2. **Entrada de la píldora.** Sigue creciendo desde 32 (su alto) hasta 64 por
   `inline-size`, con el spring espacial; no se toca la animación.
3. **Comentarios alineados** con 64 × 32 (cabecera, geometría del indicador,
   anillo de foco y nota del 320/5). Ningún cambio de contrato: no se renombró
   ninguna clase ni token y no se añadió ningún color literal.

### `preview/navigation-bar.html`

- El texto de cabecera dice 64 × 32.
- Nuevo espécimen **«Cuatro destinos»** (Inicio, Avisos con badge, Buscar
  activo, Perfil). Es la variante 4 del kit y comprueba el reparto por cuartos.
- **Badge accesible en los cuatro contadores** (`4`, `12`, `2`, `3`): el badge
  visible lleva `aria-hidden="true"` y el número se repite en un
  `.visually-hidden` detrás de la etiqueta. El orden del DOM no cambia (el badge
  sigue dentro del icono) y el lector de pantalla lee «Avisos 4». El punto sigue
  `aria-hidden` y sin texto.
- Notas nuevas: el patrón del badge y la relación 80 / 64 × 32 con el set
  compacto del kit.

### Informe

`ds-reports/m3-kit-parity/navigation-bar.md` (este archivo).

## 4. Verificación

```powershell
.\tools\ds-probe.ps1 -Page preview/navigation-bar.html `
  -Repo design-system\.worktrees\navigation -Width 1280 -Height 900 `
  -Mode json -Local -Eval tools\probes\navigation-bar-kit.js
.\tools\ds-probe.ps1 -Page preview/navigation-bar.html `
  -Repo design-system\.worktrees\navigation -Width 320 -Height 800 `
  -Mode json -Local
& "C:\Program Files\nodejs\node.exe" tools\css-audit.js (Resolve-Path design-system\.worktrees\navigation).Path
& "C:\Program Files\nodejs\node.exe" tools\motion-audit.js (Resolve-Path design-system\.worktrees\navigation).Path
```

- **Probe de paridad (1280 × 900): 25/25 comprobaciones, 0 fallos.**
  `pill64x32`, `icon24`, `labelType`, `labelTracking`, `gap4`, `bar80`,
  `target48`, `containerColor`, `inactiveColor`, `indicatorColor`,
  `activeIconColor`, `activeLabelColor`, `badgeCountAfterLabel`,
  `horizontalPill40`, `focusRing`, `rtlCentered`, `noClip`, `zoomNoClip`,
  `zoomNoOverflow`…
- **320 × 800: 25/25.** A 320 base la barra de 5 destinos crece a **96**
  (Guardados envuelve) y las de 3 y 4 siguen en **80**. A 200 % de texto, las
  de 3 y 4 suben a **96** y la de 5 a **160**. Las píldoras miden
  `min(64, segmento)`: 64 con 3 y 4 destinos base, 54 con 5. Ninguna etiqueta
  se recorta (`scrollHeight == clientHeight`) y las barras no aportan
  desborde al documento (medido con y sin barras a 200 %).
- **360 × 800 (medición auxiliar):** la barra queda en **310** por el marco de
  380 y el relleno de la página; con 5 destinos el segmento es 62 y la barra
  crece a 96. En una barra real de 360 el segmento sería 72 y «Guardados»
  entraría en una línea.
- **Consola vacía** en 1280 y 320.
- **Árbol de accesibilidad real** (`ax-runner --ax`): 7 `navigation` con
  **nombres únicos** («Navegación principal: tres/cinco/cuatro destinos»,
  «…: activo al final», «…: ítems horizontales», «…: tema claro») + 1 en árabe;
  enlaces **«Avisos 4»**, «Avisos 12», «Avisos 2», «Avisos 3» y «Avisos» para
  el punto. Un solo `aria-current="page"` por barra.
- **Foco visible**: anillo `3px solid primary` con `outline-offset: 1px` sobre
  la caja del icono (64 × 32; 54 × 32 con cinco destinos a 320), medido con
  `Tab` real y también forzando el selector por CSSOM. En `forced-colors` el
  anillo real es `CanvasText` (activo vertical), `Highlight` (inactivo) y
  `HighlightText` (horizontal activo, dentro de la píldora).
- **`forced-colors: active`**: contenedor `Canvas` + borde superior de 1 px
  `CanvasText`, sin sombra, píldora `Highlight`, icono activo `HighlightText`,
  etiqueta inactiva `CanvasText`, etiqueta activa `LinkText` (vertical) /
  `HighlightText` (horizontal), capa de estado oculta.
- **`prefers-reduced-motion: reduce`**: transiciones a ~0 (0,001 s de la base);
  geometría idéntica.
- **css-audit**: 42 archivos, 586 definidas / 564 usadas, **0 problemas**;
  `navigation-bar.css` no aparece en ninguna lista.
- **motion-audit**: 37 archivos, P1 0 · P2 5 · P3 4; `navigation-bar.css` no
  aparece.
- **Contraste** (texto sobre su fondo): etiqueta activa `#bccbb0` sobre
  `#1e162b` = **10,2:1** (oscuro) y `#4e6544` sobre `#f5eaff` = **5,45:1**
  (claro); icono activo `#99a88f` sobre `#1d2917` = **6,1:1**; inactivo
  `#b4a5c8` / `#685782` = 7,6 / 5,6:1. La píldora solo se distingue por tono
  (1,15:1 oscuro / 1,03:1 claro): la selección no depende de ella (icono
  relleno + etiqueta en negrita).

## 5. Desviaciones y descartes

1. **Alto 80 en vez de 64.** El set principal del kit mide 64, pero el paquete
   publica `TallContainerHeight 80` y el kit dibuja esa misma barra en su
   variante de 80 (XR: 12/16, píldora 64). Se mantiene 80 para no romper el
   contrato publicado ni a los consumidores; el set compacto se documenta como
   alternativa (64 = 6 + 32 + 4 + 16 + 6, píldora 56). Cambiar de generación
   habría exigido mover también la píldora a 56 y el reparto a 6/6.
   **Si el consumidor cambia solo `--m3-navigation-bar-height` a 64, la barra
   sigue midiendo 80**: el token es `min-block-size` y el contenido
   (12 + 32 + 4 + 16 + 16) ya llena la caja. El set compacto se consigue
   sobrescribiendo las cuatro custom properties (alto 64, inset 6/6, píldora
   56); medido a 1280 con 3 destinos: 64 de barra, 6/6 y píldora 56 × 32. No
   se expone como modificador para no añadir API en esta pasada.
2. **Etiqueta activa `secondary`, no `on-surface`.** Es la tinta del set
   compacto y del token expresivo (`md.comp.nav-bar.item.active.label-text`
   → `secondary`), y la que ya usa el rail colapsado auditado. La variante de 80
   del kit usa `on-surface`; se anota la diferencia y se conserva la coherencia
   del paquete. El contraste supera 4,5:1 en los dos esquemas.
3. **Peso 700 en la etiqueta activa.** El kit dibuja 600; el paquete usa su
   token `emphasized-label-medium-weight` (700), el mismo criterio que el rail.
4. **Sombra de nivel 2.** El kit no dibuja `effects`, pero el token M3
   (`ContainerElevation = level2`, 3 dp) existe en Baseline y en el set
   expresivo. Se conserva el token; quien venga del kit puede poner
   `box-shadow: none` sin tocar el componente.
5. **Ítem horizontal de 48, no 64.** La barra (64) y la píldora (40) coinciden
   con el kit; el ítem se queda en 48 (target mínimo y anillo de foco alineado
   con la píldora con `outline-offset: -4`). Ampliarlo a 64 obligaría a mover el
   anillo 12 px hacia dentro y a separarlo de la píldora. El precio es un target
   de 48 en vez de 64 (sigue por encima de los 44 de WCAG) y 4 px de aire
   alrededor de la píldora en vez de 12; el anillo queda alineado.
6. **Variante con FAB: no existe en la barra.** Los sets de `Navigation Bar`
   solo varían en 3 / 4 / 5 destinos. El **Menu & FAB** del kit vive en los
   sets del rail (`57547:2591` «Embedded FAB», `57547:2604` «No FAB»,
   `58016:36670` expandido), que corresponden a `navigation-rail`, no a esta
   barra. No se implementa aquí.
7. **Anillo de foco fuera (+1) y no dentro (−3).** El token M3 publica
   `outline.offset: -3dp`; el paquete dibuja el anillo por fuera de la píldora
   (rail +2, barra +1) para que no se confunda con la etiqueta ni con el borde
   de la barra. A 320 con 5 destinos el segmento mide 54 y la píldora lo ocupa
   entero: no queda margen transparente, así que el anillo asoma 4 px sobre la
   caja del icono del vecino (nunca sobre su glifo ni sobre otra píldora,
   porque solo hay un activo).
8. **Badge: el orden accesible no se puede arreglar solo con CSS.** El badge
   vive dentro del icono (anclaje auditado), así que el nombre accesible hereda
   «4» antes de la etiqueta. El preview usa el patrón recomendado
   (`aria-hidden` + `.visually-hidden` tras la etiqueta) y este informe lo
   documenta; el consumidor debe replicarlo. Sin él, el lector anuncia «4
   Avisos».
9. **Tecleado a 320 con 5 destinos.** «Guardados» necesita 62 px y el
   segmento mide 54, así que `overflow-wrap: anywhere` lo parte («Guardad /
   os») sin recortarlo ni desbordar; `hyphens: auto` no actúa en Chrome headless
   (sin diccionario). Hacen falta 5 × 62 = 310 px de barra: en un móvil real de
   360 dp (el mínimo de M3) el segmento mide 72 y entra; en este preview el
   marco de 380 y el relleno de la página dejan la barra en 310 a 360 y en 270
   a 320.
10. **Tokens globales fuera de alcance.** El paquete usa `Roboto Flex` y su
    propia paleta (el `secondary` es verde, no `#625B71`); no se tocan aquí.

## 6. Cierre

- Archivos: `src/components/navigation-bar.css`, `preview/navigation-bar.html`
  y este informe.
- Herramientas de medición (fuera del repositorio): `tools/probes/navigation-bar-kit.js`,
  `tools/probes/navigation-bar-media.js` y las sondas adversarias
  `navigation-bar-adv.js`, `navigation-bar-hc.js`, `navigation-bar-focus.js`,
  `navigation-bar-compact.js`.
- Commit: `feat(navigation-bar): paridad con el Material 3 Design Kit`.
  Sin push.

## 7. Re-verificación adversaria

**Veredicto: paridad alta confirmada. 0 P1 · 2 P2 · 6 P3.** La píldora de
64 × 32 y el reparto 12/16 son los de la variante de 80, no los del set de 64;
el badge no duplica el número en el árbol de accesibilidad; a 320 la píldora
nunca desborda su ítem; hay un solo `aria-current` por barra y el foco real por
`Tab` es visible. Los dos P2 son de documentación/API (el alto de 64 no se
alcanza cambiando solo el token) y de accesibilidad del preview (landmarks
repetidos); el primero se documenta (CSS, preview e informe) y el segundo se
corrige en el preview. Nada del componente se revierte.

Medición: Chrome 158.0.8127.89 headless, DPR 1, `document.fonts.ready`, 1280 ×
900, 320 × 800, 360 × 800 y 200 % de texto (raíz a 32 px). `ds-probe.ps1` +
`ax-runner.js` (árbol AX real, `forced-colors`, `prefers-reduced-motion`) +
`cdp-keys.js` con `Tab` real. El kit se leyó con `kit-sets.mjs` y
`figma-local.mjs`.

### 7.1 Alto 80 vs 64: la píldora es la del 80 (confirmado) y el token de 64 no basta (P2)

Los nodos del kit confirman la mezcla que denunciaba el informe:

| Nodo | Alto | Reparto | Píldora | Etiqueta activa |
|---|---:|---|---:|---|
| `57547:4812` (XR 80) | 80 | 12 / 16, gap 4 | **64 × 32** | `#1D1B20` (on-surface), SemiBold 600 |
| `58016:37073` (vertical 64) | 64 | 6 / 6, gap 4 | **56 × 32** | `#625B71` (secondary), Medium **500** |

El paquete toma del 80 el alto, el reparto y la píldora (correcto), y del set
compacto/expresivo la tinta `secondary` y el peso 700 (decisión documentada en
§5.2–5.3). No hay píldora de 56 con reparto de 12/16 ni al revés.

Lo que el informe no decía: **el alto es `min-block-size`, así que poner
`--m3-navigation-bar-height: 64px` no hace nada**. Medido a 1280 con 3
destinos:

| Overrides | Barra | Ítem | Padding | Píldora |
|---|---:|---:|---|---:|
| ninguno (base) | 80 | 80 | 12 / 16 | 64 × 32 |
| solo alto a 64 | **80** | 80 | 12 / 16 | 64 × 32 |
| alto 64 + inset 6/6 + píldora 56 | **64** | 64 | 6 / 6 | **56 × 32** |

El contenido (12 + 32 + 4 + 16 + 16) ya llena los 80: el token es un mínimo.
El set compacto es alcanzable con las cuatro custom properties, pero no está
expuesto como modificador; el informe y el comentario del CSS ahora lo dicen y
el preview lo advierte. Queda como **P2-1** (trampa de API silenciosa, sin
fallo visual en el defecto de 80).

### 7.2 Badge: nombre correcto y sin duplicar

`ax-runner --ax` sobre el preview real devuelve los enlaces **«Avisos 4»**,
**«Avisos 12»**, **«Avisos 2»** y **«Avisos 3»**; el punto, **«Avisos»**. El
badge visible lleva `aria-hidden="true"` y el número viaja en un
`.visually-hidden` **después** de la etiqueta: el nombre queda «Avisos 4», no
«4 Avisos» ni «Avisos 4 4». El orden del DOM no cambia y el anclaje sigue en
16 × 16, asoma 2 por arriba y 4 por el borde de cierre, con solape 12 × 14
(12: 21,63 de ancho, asoma 9,63). Si el consumidor no añade el
`.visually-hidden`, el badge `aria-hidden` no entra en el nombre: el enlace se
anuncia solo «Avisos» (verificado en la barra del punto y en las barras sin
contador). El punto no anuncia nada más que «Avisos»; es el patrón que ya usa
el rail y queda como **P3-1**, no como regresión.

### 7.3 Cuatro y cinco destinos a 320

| Barra (320, preview de 270) | Ítems | Ítem | Píldora | Etiquetas | Alto |
|---|---:|---:|---:|---|---:|
| 3 destinos | 3 | 90 | 64 × 32 | 1 línea | 80 |
| 4 destinos | 4 | 67,5 | 64 × 32 | 1 línea | 80 |
| 5 destinos | 5 | 54 | **54 × 32** | «Guardados» 2 líneas | **96** |
| 5 destinos, 200 % | 5 | 70,4 | 64 × 32 | 3 líneas («Guardados») | **160** |

La píldora mide `min(64, segmento)`: **0 de desborde** en las tres barras
(`pillW − destW` = −26 / −3,5 / 0). La etiqueta tampoco se sale del ítem
(`overItem` ≤ 0) y `scrollHeight == clientHeight` en todas. El reparto es
exacto (90 / 67,5 / 54) y el target vertical, 54 × 96 con cinco destinos.
A 200 % las de 3 y 4 suben a 96 y la de 5 a 160, sin recorte.

El único coste del anillo: con 4 destinos mide 72 (64 + 2 × (3 + 1)) en un
segmento de 67,5 y con 5, 62 en uno de 54; se sale 2,25 / 4 px sobre la **caja
del icono** del vecino, nunca sobre su glifo (24 centrado) ni sobre otra
píldora. El «margen transparente» que decía §5.7 no existe cuando la píldora
ocupa el segmento entero; corregido.

En la variante horizontal a 320 el carril mide 270 y los cuatro destinos suman
~411: el activo «Avisos» queda de 244 a 344, fuera del carril (295), y `Tab`
no lo desplaza (`scrollLeft` 0); al llegar a «Perfil» el carril salta a 157.
Es un caso de preview compacto (la horizontal es de ventana mediana) y el
carril es desplazable; queda como **P3-2**, no como fallo del componente.

### 7.4 `aria-current`, foco e icono

- Un solo `aria-current="page"` por barra en las 7 barras (incluida la
  horizontal y la RTL), comprobado en el DOM y en AX.
- `Tab` real: `:focus-visible` coincide, anillo `3px solid primary` con
  `outline-offset: 1px` sobre la caja del icono (64 × 32; 54 × 32 con cinco
  destinos a 320). No se depende del forzado por CSSOM.
- Icono activo siempre `m3-icon--filled` con `FILL 1`; inactivo `FILL 0`. La
  selección no depende del color: píldora + glifo relleno + etiqueta 700.
- El foco del activo en `forced-colors` es `CanvasText` (blanco sobre el
  `Canvas` negro); el inactivo, `Highlight` (cian); en horizontal el anillo va
  dentro de la píldora y usa `HighlightText` (negro sobre cian). Los tres
  medidos con teclado real, no solo por CSS.

### 7.5 Contraste y alto contraste

| Par | Oscuro | Claro |
|---|---:|---:|
| Etiqueta activa (`secondary`) sobre el contenedor | 10,22:1 | 5,54:1 |
| Etiqueta inactiva (`on-surface-variant`) | 7,60:1 | 5,53:1 |
| Icono activo (`on-secondary-container`) sobre la píldora | 6,04:1 | 6,11:1 |
| Píldora contra el contenedor | 1,15:1 | 1,02:1 |

La píldora no llega a 3:1, como ya decía el informe; la selección tiene dos
señales que no son color (glifo relleno y peso 700), así que no es un fallo de
1.4.11. En `forced-colors` la píldora es `Highlight`, el icono activo
`HighlightText` y el borde superior `CanvasText` de 1 px; la etiqueta **activa
vertical** no vuelve a `CanvasText`: al ser un enlace toma `LinkText`
(amarillo, 19:1 sobre negro), y la horizontal, dentro de la píldora,
`HighlightText` (negro sobre cian). El comentario del CSS y §4 ya lo reflejan;
la afirmación anterior («vuelve a CanvasText») era incompleta.

### 7.6 Landmarks: seis nombres iguales (P2-2, corregido)

El árbol AX tenía **seis** `navigation` llamados «Navegación principal» y uno
árabe. Con varios landmarks del mismo tipo, un nombre repetido no permite
elegir destino en la lista de regiones del lector. El preview ahora usa
nombres únicos: «Navegación principal: tres destinos», «…: cinco destinos»,
«…: cuatro destinos», «…: activo al final», «…: ítems horizontales» y «…: tema
claro»; el árabe conserva el suyo. AX devuelve **7 nombres distintos**. No
cambia el nombre accesible de los enlaces ni la geometría; `navNamed` y
`oneCurrent` siguen en verde.

### 7.7 Regresión y preview.html a 320

- `navigation-rail`: el commit no toca su CSS ni tokens compartidos. Medido a
  1280: 13 rails (diez de 96 y uno narrow de 80) con indicador **56 × 32** e
  ítem 64, sin desborde y consola limpia; los dos expandidos siguen en 260 de
  ancho.
- `preview/navigation-bar.html` a 320: **0 de desborde del documento**
  (`scrollWidth` 320 = viewport); a 200 % el documento mide 402 y sigue
  midiendo 402 con las barras ocultas (el desborde es del texto de la página,
  no de las barras). El `.phone` mide 354 a 200 % por el mismo texto y la barra
  lo acompaña; no hay recorte de etiquetas.
- `preview.html` (índice) a 320: **528** de ancho, 208 de desborde. Es
  preexistente: `f0b8d58` no toca ese archivo; el commit solo añade
  `preview/navigation-bar.html`. Queda como **P3-3** fuera del alcance.
- `css-audit`: 42 archivos, 586 / 564, **0 problemas**. `motion-audit`: 37
  archivos, **P1 0 · P2 5 · P3 4**, `navigation-bar.css` no aparece.
- Probe de paridad: **25/25** a 1280 y a 320; consola vacía en ambos.

### 7.8 P3 restantes

1. **Punto sin texto alternativo.** El badge de punto es `aria-hidden` y el
   enlace se anuncia «Avisos»; no se sabe que hay novedades. Mismo patrón que
   el rail; si se quiere anunciar, el consumidor añade un `.visually-hidden`
   («novedades»), no el componente.
2. **Horizontal a 320.** El activo puede quedar fuera del carril y `Tab` no lo
   revela si está parcialmente visible. Es una ventana compacta para una
   variante de ventana mediana; el carril se desplaza y el target sigue siendo
   48. No se toca sin JS.
3. **`preview.html` a 320** desborda a 528 (preexistente, fuera del commit).
4. **Peso de la etiqueta del 64.** El set de 64 dibuja la etiqueta activa en
   Medium 500, no en 600; el informe lo daba como «idem» del 80. Corregido en
   §1; el paquete usa 700 por su token, como ya documentaba §5.3.
5. **Anillo sobre el vecino.** 2,25 px con 4 destinos y 4 px con 5 sobre la
   caja del icono del vecino, nunca sobre su glifo. Se mantiene el offset +1
   por la razón de §5.7.
6. **Ítem horizontal de 48.** Target 48 (WCAG 44) y 4 px de aire frente a 64 y
   12 del kit; documentado en §5.5, sin cambio.

### 7.9 Cierre de la re-verificación

- Archivos corregidos: `preview/navigation-bar.html` (nombres de landmark
  únicos y nota del alto), `src/components/navigation-bar.css` (comentarios de
  alto mínimo y de la etiqueta en HC) y este informe.
- Commit: `fix(navigation-bar): corrige el informe y los landmarks del preview`.
  Sin push.

