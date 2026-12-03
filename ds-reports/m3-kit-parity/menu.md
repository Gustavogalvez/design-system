# Menu — paridad con el Material 3 Design Kit

**Veredicto: paridad alta.** El paquete mezclaba la geometría del menú
*baseline* con los colores del menú vertical expresivo: ya usaba
`tertiary-container` para el seleccionado, pero conservaba radio 4, elevación 2,
iconos de 24, gap de 12 y un encabezado de sección en `label-small`. El set
«Menu» del kit y la especificación de menús verticales fijan otra cosa: radio 16,
elevación 3, `surface-container-low`, iconos de 20, gap de 8, encabezado de 32
en `label-large` y divisor a 8 del borde. Se alinean las dos superficies (panel e
ítem) y el encabezado; no se toca el behavior, ni los roles, ni el contrato de
teclado. Quedan fuera, con argumento, el tema *vibrant*, los submenús y las
densidades del set baseline (**§6**).

Fecha: 2026-12-03 · Rama `parity/navigation` · Worktree `navigation`
Fuente: espejo `figma/material3` — página **Menu** (`55141:14250`),
`COMPONENT_SET` **Menu** (`58966:3975`, 6 variantes), **Menu item/Standard**
(`58966:4100`, 11 variantes), **Menu item/Vibrant** (`58966:4171`), los bloques
`Leading element` (`58966:4243`), `Content` (`58966:4249`) y
`Trailing element` (`58966:4255`), los ejemplos de `58966:3960` y el set
**Menu (baseline)** (`54061:36963`). Consultas con `figma-local.mjs` (`tree`,
`node`, `var`) sobre `absoluteBoundingBox`, `padding`, `itemSpacing`,
`cornerRadius`, `fills`, `effects`, `styles.effect` y `boundVariables`.
Medición: `tools/ds-probe.ps1` + `tools/probes/menu-kit.js` (Chrome local,
`deviceScaleFactor 1`, `document.fonts.ready`), 1280 × 900 y 320 × 800.

## 1. Matriz del kit

El set expresivo tiene **6 variantes** = `Theme` Standard/Vibrant × `Groups`
1/2/3. Las tres de Standard comparten contenedor, ítem y encabezado; solo
cambia cuántos slots de grupo apila:

| Variante | Nodo | Tamaño | Grupos |
|---|---|---:|---|
| Standard, 1 grupo | `58966:4078` | 208 × 292 | 1 slot de 208 × 292 |
| Standard, 2 grupos | `58966:4061` | 208 × 394 | 2 slots de 208 × 196 |
| Standard, 3 grupos | `58966:4036` | 208 × 592 | 3 slots |
| Vibrant, 1/2/3 | `58966:4018` / `4001` / `3976` | 208 × 292/394/598 | mismos slots |

Datos que fijan la anatomía (nodos `58966:4078`, `58966:4061`, `58966:4101`):

- **Contenedor**: 208 de ancho en el frame del kit (la medida publicada sigue
  siendo 112–280), radio **16** (`CornerLarge`, variable `55064:15591`),
  relleno de slot **2** arriba y abajo, `itemSpacing` **2** entre slots,
  `surface-container-low` (`54778:452`, claro `#F7F2FA`) y elevación
  `50732:11522` = `0 1 3 30 %` + `0 4 8 3 15 %`, la cadena exacta de
  `--md-sys-elevation-level-3`.
- **Ítem**: 48 de alto. El componente mide 228 × 48 con relleno 4/2 (deja el
  state layer a 4 del borde lateral) y el slot lo inserta a 208. El state layer
  mide **220 × 44** en el componente y **200 × 44** dentro del slot, radio
  **4** (`55064:15588`), relleno **12**, gap **8**, icono **20**. Etiqueta
  `label-large` (Roboto Medium 14/20/0.1) y apoyo `body-small` (12/16) cuando
  existe.
- **Seleccionado**: el content frame se pinta `tertiary-container`
  (`54778:418`, claro `#FFD8E4`) con tinta `on-tertiary-container`, radio 4. El
  check ocupa el slot leading. Los estados usan el state layer de
  `on-surface` al 8 % (hover/pressed) y 10 % (focus).
- **Encabezado de sección**: 208 × **32**, relleno 6 arriba/abajo y 16 a los
  lados (los 4 del inset más los 12 del frame interno), `label-large` 14/20/500,
  `on-surface-variant`, icono trailing opcional
  de 20.
- **Divisor**: línea de **1 dp**, dentro de un frame de 4 (2+2 de aire), con
  `paddingLeft/Right` **8**, color `outline-variant` (`54778:431`, claro
  `#CAC4D0`).
- **Atajo**: texto trailing `label-large` 14/20/500, `on-surface-variant`,
  alineado a la derecha.
- **Ejemplos**: dos menús desde text field (`58966:3961` y `58966:3964`,
  208 × 260 = campo de 56 + menú de 196), uno desde un botón tonal
  (`58966:3967`, botón de 95 × 40) y otro vibrant desde un icon button de 48
  (`58966:3970`). El ancho 208 es el frame de muestra, no un rango publicado.

El set **baseline** (`54061:36963`, densidades 0/−2/−4) confirma el contraste:
radio 4, elevación `50732:11523` (nivel 2), relleno 8, superficie
`surface-container`, ítems de 56/48/40, icono 24, gap 12 y divisor de 8 a todo
lo ancho. El paquete se declara *Material 3 Expressive* y ya usaba el color
expresivo del seleccionado, así que la referencia correcta es el set vertical.

## 2. Mediciones antes y después

`tools/probes/menu-kit.js` sobre `preview/menu.html`, tema oscuro.

| Medida | Kit vertical | Antes | Después |
|---|---|---:|---:|
| Radio del contenedor | 16 | 4 | **16** |
| Elevación | level-3 | level-2 | **level-3** |
| Fondo del panel | `surface-container-low` | `surface-container` | **`surface-container-low`** |
| Padding block del panel | 4 (2 slot + 2 ítem) | 8 | **4** |
| Inset lateral del ítem | 4 | 0 | **4** |
| Relleno del ítem | 12 | 16 inline / 12 block | **12 / 12** |
| Gap dentro del ítem | 8 | 12 | **8** |
| Icono leading/trailing | 20 | 24 | **20** |
| Alto del ítem | 48 | 48 | 48 |
| Etiqueta / apoyo | label-large / body-small | igual | igual |
| Atajo | label-large 14/20 | label-medium 12/16 | **label-large** |
| Encabezado | 32 · label-large · 6/16 (4 de inset + 12) | 28 · label-small · 8/4 · 16 | **32 · label-large · 6/16** |
| Divisor | 1 · inset 8 · 4 de aire | 1 · inset 0 · 8 de aire | **1 · inset 8 · 4** |
| Ancho | 208 en el frame; 112–280 publicado | 112–280, hug | 112–280, hug |
| Alto del menú de acciones | — (contenido distinto) | 273 | 241 |

El ancho no se fija a 208: el kit dibuja todos sus ejemplos con ese frame fijo
porque Figma no auto-dimensiona slots. La medida publicada (112 mínimo, 280
máximo) se mantiene y el panel sigue ajustándose al contenido; en la página el
menú de acciones mide 280, el de densidad 126,2 y el de tema 112 (el mínimo).

Contraste medido (tokens del paquete): etiqueta **14,8:1**, icono **8,08:1**,
apoyo y encabezado **8,08:1**, seleccionado `on-tertiary-container` sobre
`tertiary-container` **6,07:1** en oscuro. En claro: etiqueta 11,5:1, icono
5,79:1, seleccionado 6,07:1.

## 3. Cambios

### `src/components/menu.css`

- **Contenedor**: radio `--md-sys-shape-corner-large` (16), fondo
  `surface-container-low`, sombra `--md-sys-elevation-level-3`, padding block 4.
- **Tokens nuevos**: `--m3-menu-item-inset: 4px` y
  `--m3-menu-divider-inset: 8px`. El ítem pasa a
  `inline-size: calc(100% - 2 * inset)` + `margin-inline: inset`, de modo que el
  fondo del ítem (hover y seleccionado) nace a 4 del borde, como el state layer
  del kit. El texto sigue a 16 del borde (4 + 12).
- **Ítem**: relleno 12/12 (antes 16/12), gap 8 (antes 12), iconos 20 (antes 24).
- **Atajo**: de `label-medium` a `label-large`.
- **Encabezado**: 32 de alto con 6/16 de relleno y `label-large`; `on-surface-variant`
  se mantiene.
- **Divisor**: `margin-block` 4 (antes 8) y `margin-inline` 8 (antes 0).

No se añadió ningún color literal ni se renombró ninguna clase pública. El
behavior, los roles y el contrato de foco quedan intactos.

### `preview/menu.html`

- El lede anuncia la geometría expresiva (radio 16, icono 20, gap 8,
  `surface-container-low`, elevación 3).
- Sección «Paridad con el kit» al final: medidas del contenedor, del ítem, del
  encabezado y del divisor, y lo que queda fuera (vibrant, submenú).

### Herramientas (fuera del paquete)

- `tools/probes/menu-kit.js`: 60 comprobaciones de geometría, tipografía,
  colores por token, roles, foco y desborde.
- `tools/probes/menu-keys-setup.js` / `menu-keys-after.js`: apertura, flechas,
  Home/End, Escape y Tab con teclado real.
- `tools/probes/menu-forced.js`: colores forzados y movimiento reducido con
  `tools/ax-runner.js`.
- `tools/cdp-keys.js`: se añaden `Enter`, `Escape`, `Home`, `End` y `ArrowUp`
  al mapa de teclas (solo tooling).

## 4. Verificación

```
ds-probe 1280 · menu-kit.js   checks 60 · fallos 0 · overflow 0 · consola limpia
ds-probe 320  · menu-kit.js   checks 60 · fallos 0 · overflow 0 · consola limpia
css-audit.js                  42 archivos · problemas 0
motion-audit.js               37 archivos · P1 0 · P2 5 · P3 4 (ninguno en menu.css)
```

A 320 el menú más ancho mide 280 (el máximo), no hay desborde y todos los
paneles abiertos quedan a 7–8 del borde; el 7 es el redondeo de
`fitToViewport` (`Math.round` del desplazamiento), no del CSS.

### Teclado y foco (`cdp-keys`, 320 × 800)

- `Espacio` abre y enfoca el primer ítem; `↓` pasa a «Duplicar»; `↑` desde el
  primero envuelve al último («Mover a la papelera», `aria-disabled` y
  enfocable); `End` y `Home` van a los extremos.
- `Esc` cierra y devuelve el foco al disparador (`aria-expanded="false"`).
- `Tab` cierra y deja salir el foco; no queda un menú abierto sin salida.
- Anillo real tras teclado: `3px solid rgb(239 224 255)` con `offset -3px`
  (`on-surface`), visible dentro del ítem. Sobre el seleccionado cambia a
  `on-tertiary-container`: 6,07:1 en reposo y 5,28:1 con la capa de foco del
  10 % encima.
- Encabezados y divisores no son focusables (`tabIndex -1`); los ítems
  deshabilitados con `aria-disabled` sí reciben foco y no se activan.

### Colores forzados y movimiento reducido (`ax-runner`)

- `forced-colors: active`: fondo `Canvas`, tinta `CanvasText`, borde
  `1px solid CanvasText`, sombra `none`; divisor `CanvasText`; seleccionado
  `Highlight` / `HighlightText`.
- `prefers-reduced-motion: reduce`: transición del ítem a `0.001s`; el panel y
  el `::before` también quedan sin transición.
- Roles: `role="menu"` con `aria-label` en los siete menús, `menuitem` /
  `menuitemradio`, `aria-checked` en los radios (uno marcado por menú) y
  `role="separator"` en los divisores.

## 5. Grupo, submenú y estados

- **Grupo**: el kit apila slots de 208 de ancho con `itemSpacing` 2; el paquete
  usa `.m3-menu__group` + `.m3-menu__header` (32) y, opcionalmente,
  `.m3-menu__divider`. La separación visible la dan el encabezado y el divisor;
  no se añade gap entre grupos. Con `Groups=1/2/3` el kit demuestra que el
  patrón es el mismo con 1, 2 o 3 secciones; el HTML ya admite N grupos.
- **Submenú**: el kit no publica un componente de submenú; solo la guía de
  movimiento. El paquete conserva la flecha `chevron_right` como señal y no
  trae motor de submenús; no se inventa uno en CSS.
- **Selección**: `tertiary-container` / `on-tertiary-container`, check visible y
  reservado en todos los ítems de un menú seleccionable para que el texto no se
  desplace. Es el mapeo del estándar expresivo.

## 6. Lo que se descarta, con argumento

1. **State layer de 44 dentro de un target de 48.** El kit separa el target
   (ítem 48) del fondo (44, con 2+2 de relleno). El paquete pinta el box de 48
   como fondo del ítem: mantiene el target completo y evita una segunda capa de
   fondo con su propio radio. La diferencia visible es 2 arriba y 2 abajo.
2. **Ancho fijo 208.** Es el frame de los ejemplos del kit; la especificación
   publicada es 112–280 y el paquete sigue ajustándose al contenido.
3. **Tema Vibrant.** El kit lo publica (contenedor `tertiary-container`, tinta
   `on-tertiary-container`, seleccionado `tertiary` / `on-tertiary`). El paquete
   tiene un único mapeo estándar; añadir vibrant es una variante pública nueva
   con un segundo mapeo de selección y de anillo de foco. Queda anotado, no se
   introduce en esta pista.
4. **Densidades del set baseline** (56/48/40, radio 4, icono 24). Son la
   variante M3 original; el menú vertical expresivo es el recomendado por la
   guía y el que el paquete declara.
5. **Scrollbar dibujada** (riel de 12 con thumb de 4). El kit la ofrece como
   propiedad del componente; el paquete usa la barra nativa con
   `overflow-y: auto`. No se pinta una barra falsa.
6. **Icono trailing del encabezado** (20 × 20 en el kit). El contrato del
   paquete no expone icono en `.m3-menu__header`; añadirlo sería markup nuevo sin
   comportamiento asociado.
7. **Gap de 2 entre slots de grupo.** Es el `itemSpacing` del auto-layout del
   kit, no una medida publicada; el encabezado y el divisor ya separan.
   Medido en el espejo: el divisor del componente vive en un frame de **4**
   (1 de línea + 2+2 de aire) con 8 de `paddingLeft/Right` *dentro del state
   layer* (que ya está a 4), y la instancia es `FIXED` a 220: dentro del slot de
   208 desborda y se recorta. El paquete usa 8 desde el borde del panel y 4+4 de
   aire (`margin-block: 4`), es decir la huella del grupo es 9 y no 4. Se
   mantiene porque la composición del kit no es fiable en ese punto y porque 8/4
   son las medidas del brief y del set baseline; queda anotada la diferencia de
   5 en el ritmo entre grupos.
8. **Separación con el ancla (4).** No la publica el kit; se conserva la
   decisión del paquete y su `position-try-fallbacks`.

## 7. Archivos

- `src/components/menu.css` — superficie, ítem, encabezado, atajo y divisor.
- `preview/menu.html` — lede y sección «Paridad con el kit».
- `tools/probes/menu-kit.js`, `menu-keys-setup.js`, `menu-keys-after.js`,
  `menu-forced.js` — medición y verificación (tooling del workspace).
- `tools/cdp-keys.js` — teclas adicionales para el teclado real.
- `ds-reports/m3-kit-parity/menu.md` — este informe.
