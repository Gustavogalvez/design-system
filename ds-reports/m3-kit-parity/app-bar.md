# App bar — paridad con el Material 3 Design Kit

**Veredicto: paridad alta.** El paquete acertaba en la rejilla, el reparto de
4 de `Leading/TrailingSpace`, la capa de 40 dentro del target de 48 y el color
de reposo/desplazado, pero se desviaba en **todo el eje vertical del kit** y en
la escala tipográfica de medium y large: medium usaba `headline-small` (24/32)
en vez de `headline-medium` (28/36); large medía **152** con `headline-medium`
en vez de **120** con `display-small` (36/44); la fila de iconos arrancaba a 4
en vez de 8; el bloque de texto quedaba a 16 del borde inferior en vez de 12;
el titular de small con navegación empezaba a 64 en vez de 56; y el estado
desplazado llevaba sombra de nivel 2 cuando la variante **On-scroll** del kit
no tiene ninguna. Se corrige todo eso, se añade el título centrado
(`Small-centered`) como modificador y se conservan las clases y los tokens
públicos. Quedan fuera, con argumento, la **bottom app bar**, la search app
bar, `Small-image` y la XR app bar.

No se tocó `icon-button.css`, `search.css` ni ningún behavior. El botón de la
barra sigue siendo la copia propia `.m3-app-bar__icon-button` (target 48, capa
40) que ya reproduce el Icon button auditado; las clases públicas
(`--small`, `--medium`, `--medium-flexible`, `--large`, `--large-flexible`,
`--scrolled`, `--sticky`, `__leading`, `__title-group`, `__title`,
`__subtitle`, `__actions`, `__icon-button`, `__avatar`) y los tokens
`--m3-app-bar-*` se mantienen.

Fecha: 2026-12-02 · Rama `feat/m3-kit-parity` · Base `dffd38d`, árbol limpio.
Fuente: espejo `figma/material3` — página **App bars** (`55141:14169`),
`COMPONENT_SET` **App bar** (`58114:20565`, 12 variantes), **Bottom app bar**
(`51159:5105`, 4), **XR/XR App Bar** (`58108:88092`, 6) y los bloques
`App bar/Content/{Text Small, Text Medium, Text Large, Avatar}`
(`58114:20537`, `20544`, `20551`, `20560`). Consultas con `figma-local.mjs`
(`tree`, `node`) leyendo `absoluteBoundingBox`, `padding`, `itemSpacing`,
`fills`, `effects` y el estilo de cada nodo de texto.
Medición: `tools/ds-probe.ps1` + `tools/probes/app-bar-kit.js` (Chrome local,
`deviceScaleFactor 1`, `document.fonts.ready`), 1280 × 900 y 320 × 800.

## 1. Matriz del kit

`App bar` tiene **12 variantes** = 6 configuraciones × 2 elevaciones:

| `Configuration` | Nodo Flat | Nodo On-scroll | Tamaño |
|---|---|---|---|
| Small-centered | `58114:20566` | `58114:20608` | 412 × 64 |
| Search | `58114:20571` | `58114:20613` | 412 × 64 |
| Small-image | `58114:20578` | `58114:20620` | 412 × 64 |
| Small | `58114:20585` | `58114:20627` | 412 × 64 |
| Medium | `58114:20592` | `58114:20634` | 412 × 112 |
| Large | `58114:20600` | `58114:20642` | 412 × 120 |

Propiedades además de los dos ejes: `Image` (`INSTANCE_SWAP`, avatar),
`Show 1st/2nd/3rd trailing action` (booleanos). El set está dibujado a 412 de
ancho, con 3 acciones posibles pero solo la primera cabe en el frame; el
paquete limita a dos acciones, como su contrato.

`Elevation=On-scroll` **solo cambia el relleno** a la variable
`VariableID:54778:453` (`surface-container`, `#F3EDF7` en claro) y **no lleva
`effects`**: no hay sombra. `Elevation=Flat` no declara relleno propio.
Colores de texto: titular `#1D1B20` (`on-surface`, `54778:427`), apoyo
`#49454F` (`on-surface-variant`, `54778:429`).

Fuera de este set, pero en la misma página:

| Conjunto | Nodos | Variantes | Tamaño |
|---|---|---|---|
| Bottom app bar | `51159:5105` | 4 | 412 × 80 |
| XR/XR App Bar | `58108:88092` | 6 | 412 × 72 |
| Search bar - Modified (Flat / On-scroll) | `58114:20523` / `58114:20530` | 2 + 2 | 324 × 160 |

## 2. Anatomía del kit, en dp

Leída de `Small` (`58114:20585`), `Medium` (`58114:20592`) y `Large`
(`58114:20600`). El contenedor mide 4 de padding lateral en las tres tallas.

| Talla | Alto | Fila de iconos | Icono (y) | Hueco fila→texto | Bloque de texto | Hueco inferior |
|---|---:|---:|---:|---:|---:|---:|
| Small | 64 | 48 | 8 | — (centrado) | 28 | 18 (centrado) |
| Medium | 112 | 56 (icono a 8) | 8 | 8 | 36 | 12 |
| Large | 120 | 56 (icono a 8) | 8 | 8 | 44 | 12 |

El alto del kit cuadra exacto con `8 arriba + 48 de icono + 8 + texto + 12`:

- Medium: 8 + 48 + 8 + 36 + 12 = **112**; con apoyo (36 + 4 + 20) = **136**.
- Large: 8 + 48 + 8 + 44 + 12 = **120**; con apoyo (44 + 8 + 24) = **152**.

Tipografía (nodos de texto del kit):

| Talla | Titular | Apoyo | Gap título↔apoyo |
|---|---|---|---|
| Small | `title-large` 22 / 28 / 400 / 0 · `I…;58114:20542` | `label-medium` 12 / 16 / 500 / 0.5 · `I…;58114:20543` | 0 |
| Medium | `headline-medium` 28 / 36 / 400 / 0 · `I58114:20599;58114:20549` | `label-large` 14 / 20 / 500 / 0.1 · `I58114:20599;58114:20550` | 4 |
| Large | `display-small` 36 / 44 / 400 / 0 · `I58114:20607;58114:20556` | `title-medium` 16 / 24 / 500 / 0.15 · `I58114:20607;58114:20557` | 8 |

Posición horizontal del texto:

- Medium y Large: `Text content` a x = 0 con 16 de padding → **16 desde el
  borde**.
- Small: `Text content` a x = 56 → **16 después del círculo visible** del
  icono de 24 (target de 4 a 52; 4 + 48 + 4 = 56). Sin navegación, la
  especificación del paquete deja 16 desde el borde.

`Small-centered` (`58114:20566`) usa la misma caja de 300 de ancho (56 a cada
lado) y **`textAlignHorizontal = CENTER`**; la navegación y las acciones
siguen en los bordes.

## 3. Diferencias encontradas

| Medida | Kit | Paquete antes | Después |
|---|---|---|---|
| Small alto | 64 | 64 | 64 ✓ |
| Small titular x con navegación | 56 | **64** | 56 ✓ |
| Small titular x sin navegación | 16 | 16 | 16 ✓ |
| Small icono y | 8 | 8 | 8 ✓ |
| Medium alto | 112 | 112 | 112 ✓ |
| Medium titular | 28/36 `headline-medium` | **24/32 `headline-small`** | 28/36 ✓ |
| Medium titular y | 64 | 64 | 64 ✓ |
| Medium hueco inferior | 12 | **16** | 12 ✓ |
| Medium icono y | 8 | **4** | 8 ✓ |
| Medium + apoyo | 136 | 136 | 136 ✓ |
| Medium gap título↔apoyo | 4 | **0** | 4 ✓ |
| Large alto | 120 | **152** | 120 ✓ |
| Large titular | 36/44 `display-small` | **28/36 `headline-medium`** | 36/44 ✓ |
| Large titular y | 64 | **88** | 64 ✓ |
| Large hueco inferior | 12 | **28** | 12 ✓ |
| Large + apoyo | 152 | 152 | 152 ✓ |
| Large gap título↔apoyo | 8 | **0** | 8 ✓ |
| On-scroll fondo | `surface-container` | `surface-container` | igual ✓ |
| On-scroll sombra | ninguna | **nivel 2** | ninguna ✓ |
| Título centrado | sí (`Small-centered`) | **no existía** | `--centered` ✓ |

El resto ya coincidía: padding lateral 4, target de 48 con capa de 40, icono
de 24, avatar de 32, `IconButtonSpace` 0, esquina `CornerNone`, colores de
titular/apoyo/iconos y altura de small.

## 4. Cambios

### `src/components/app-bar.css`

1. **Alturas y tipografía por variante.** `--medium` y `--medium-flexible`
   comparten 112 y `headline-medium` + apoyo `label-large`; `--large` y
   `--large-flexible` comparten 120 y `display-small` + apoyo `title-medium`.
   Es la lectura literal del kit: su Medium y su Large son las flexibles sin
   subtítulo. Se van las referencias a `headline-small` y al alto 152.
2. **Reparto vertical del kit.** En medium/large/flexibles:
   `padding-block-end: 12px`, `row-gap: 8px`, fila de 48 y bloque de texto
   alineado al borde inferior. El icono queda a 8 y el titular a 64, como el
   kit. Se eliminan los `:has()` de 136/152: ahora el alto lo produce el
   contenido (8 + 48 + 8 + texto + 12), sin mínimos especiales.
3. **Gap título↔subtítulo** por talla (`--m3-app-bar-title-gap`: 0 / 4 / 8),
   con `row-gap` en `.m3-app-bar__title-group`.
4. **Sangría del titular en small con navegación**: el bloque arranca a 52 de
   la barra, así que su inset pasa de 12 a 4 (4 + 48 + 4 = 56). Sin
   navegación sigue en 12 (4 + 12 = 16). Se resuelve con el selector de
   hermano `.m3-app-bar__leading + .m3-app-bar__title-group`, sin `:has()`.
5. **`--centered`** (nuevo modificador, aditivo): padding simétrico de 16 y
   `text-align: center` en el bloque de título. Centra respecto de la barra
   aunque la navegación y las acciones no midan lo mismo. Cubre la
   configuración `Small-centered` del kit sin tocar el resto del contrato.
6. **Estado desplazado sin sombra.** `--m3-app-bar-scrolled-elevation` pasa de
   `level-2` a `level-0` (ninguna) y se documenta cómo subirlo: la variante
   On-scroll del kit no publica `effects`. El fondo sigue siendo
   `surface-container`.
7. Comentarios de cabecera y de bloque actualizados al reparto real (8/48/8/
   texto/12) y a las nuevas alturas 64 / 112 / 112–136 / 120 / 120–152.

No se renombró ninguna clase, no se añadieron colores literales y no se tocó
la copia del Icon button, los estados, `forced-colors` ni `sticky`.

### `preview/app-bar.html`

- Medium: pasa a «Medium · 112» con `headline-medium` y apoyo a 12 del borde.
- Large: pasa a «Large · 120» con `display-small`.
- Nuevo espécimen «Título centrado · configuración Small-centered» con
  `--centered`.
- Las notas de scroll explican que el kit no lleva sombra y cómo activar la
  de Compose por token.
- «Límites» ya no dice que no hay título centrado; enumera lo que sigue
  fuera (search app bar, `Small-image`, bottom app bar).

### Cómo se activa el estado on-scroll sin JS

El CSS no detecta scroll. El consumidor añade `m3-app-bar--scrolled` cuando la
página deja de estar arriba (listener pasivo o `IntersectionObserver`); la
clase cambia el fondo a `surface-container` y deja la sombra en el token
`--m3-app-bar-scrolled-elevation` (nivel 0 por defecto). `--sticky` no la
activa sola. Es el mismo contrato que ya documentaba el paquete; solo cambia
el valor por defecto de la sombra.

## 5. Verificación

```powershell
.\tools\ds-probe.ps1 -Page preview/app-bar.html -Width 1280 -Height 900 `
  -Mode json -Local -Eval tools\probes\app-bar-kit.js
.\tools\ds-probe.ps1 -Page preview/app-bar.html -Width 320 -Height 800 -Mode json -Local
& "C:\Program Files\nodejs\node.exe" tools\css-audit.js design-system
& "C:\Program Files\nodejs\node.exe" tools\motion-audit.js design-system
```

- **Consola**: `[]` en 1280 y en 320 (sin errores ni avisos).
- **Desborde a 320**: 0 en `app-bar`, `navigation-rail`, `tabs` y `dialog`
  (`scrollWidth == clientWidth`; `overflowX: false`).
- **css-audit**: 42 archivos, 564 propiedades definidas / 540 usadas, 0
  problemas. Las dos «usadas y no definidas» y las 26 «definidas y no usadas»
  son las mismas de la base.
- **motion-audit**: 37 archivos, P1 0 · P2 6 · P3 4, idéntico a la base;
  `app-bar.css` no aparece en ningún aviso.

Medición 1280 × 900 (ancho de barra 438 en el marco de 440; el ancho no afecta
a las medidas verticales ni a la sangría):

| Escenario | Antes | Después | Kit |
|---|---|---|---|
| Small con nav · titular x | 64 | **56** | 56 |
| Small con nav (sin subtítulo) · titular y | 18 | 18 | 18 |
| Small con subtítulo · bloque y | 10 | 10 | 10 |
| Small con nav · icono y | 8 | 8 | 8 |
| Small sin nav · titular x | 16 | 16 | 16 |
| Small alto | 64 | 64 | 64 |
| Medium · alto / titular / y / hueco inferior | 112 / 24/32 / 64 / 16 | **112 / 28/36 / 64 / 12** | 112 / 28/36 / 64 / 12 |
| Medium · icono y | 4 | **8** | 8 |
| Medium flexible · alto / gap / apoyo inferior | 136 / 0 / 16 | **136 / 4 / 12** | 136 / 4 / 12 |
| Large · alto / titular / y / hueco inferior | 152 / 28/36 / 88 / 28 | **120 / 36/44 / 64 / 12** | 120 / 36/44 / 64 / 12 |
| Large flexible · alto / titular y / inferior | 120 / 60 / 16 | **120 / 64 / 12** | 120 / 64 / 12 |
| Large flexible + apoyo · alto / gap / inferior | 152 / 0 / 16 | **152 / 8 / 12** | 152 / 8 / 12 |
| `--scrolled` · fondo | `surface-container` | `surface-container` | idem |
| `--scrolled` · sombra | nivel 2 | **`none`** | `none` |

El bloque de texto de small se centra en la fila de 48: con subtítulo mide 44
y deja 10 arriba y 10 abajo (10 + 44 + 10 = 64); sin subtítulo mide 28 y deja
18 + 28 + 18 = 64. En `--centered`, la caja del titular va de 68 a 370 en una
barra de 438: centro 219 = centro de la barra.

A 320 × 800 las mismas medidas se mantienen; las barras crecen en vertical
cuando el titular envuelve (small con subtítulo 88, large flexible con
subtítulo 196), sin recortar y sin desbordar el documento.

## 6. Desviaciones y descartes

1. **Bottom app bar: no implementada.** Es un `COMPONENT_SET` aparte
   (`51159:5105`): 412 × 80, `surface-container`, FAB de 56
   (`secondary-container`, a 16 del borde final) con 1–4 iconos de 48 (8 entre
   ellos) a la izquierda. No existe clase pública para ella en el paquete y
   añadirla exigiría un componente nuevo (FAB incluido) y su documentación;
   queda fuera del alcance de `app-bar`. El preview lo dice en «Límites».
2. **Search app bar: no es una variante de `app-bar`.** El kit la compone con
   el bloque `Search bar - Modified` (`58114:20523`), que el paquete ya cubre
   en `search.css`. No se mezcla la barra de búsqueda con estas variantes.
3. **`Small-image`: no implementada.** El kit sustituye el bloque de texto por
   una imagen de 300 × 40 (`58114:20578`). El paquete solo tiene logo/avatar
   de 32 en un target de 48 (`__avatar`), no un titular-imagen.
4. **XR/XR App Bar: no implementada.** Set de 412 × 72 con tres colores
   (`surface-container`, `surface-container-high`, `…-highest`); es una
   variante de dispositivo XR, no una talla de esta barra.
5. **Elevación al desplazar.** El kit no lleva sombra; la tabla de Compose del
   propio paquete publicaba `OnScrollContainerElevation = Level2`. Se sigue al
   kit (nivel 0) y se deja el override por token para quien venga de Compose.
   Es un cambio de valor por defecto, no de contrato.
6. **Tokens globales que no coinciden con el kit** (no se tocan aquí):
   `on-surface` del paquete es `#3A2B53` frente a `#1D1B20` del kit;
   la familia es `Roboto Flex` frente a `Roboto`; `title-medium` usa
   `0.0125em` (0.2 px a 16) frente a `0.15 px`. Se anotan para la campaña de
   tokens.
7. **`ds-docs/app-bar.md` queda desactualizado** en las alturas (152) y en la
   tipografía de medium/large. Vive fuera del repositorio del paquete, así que
   no se edita en este commit; hay que actualizarlo con la 152 → 120 y
   `headline-small` → `headline-medium`.
8. **Botón de icono propio.** La barra no usa `.m3-icon-button`; mantiene su
   copia `.m3-app-bar__icon-button` (target 48, capa 40) porque con
   `IconButtonSpace 0` los targets de 48 de `.m3-icon-button` se solaparían.
   `icon-button.css` no se ha tocado y no cambia su medición.

## 7. Cierre

- Archivos: `src/components/app-bar.css`, `preview/app-bar.html` y este
  informe. Probe de medición en `tools/probes/app-bar-kit.js` (herramienta,
  fuera del repositorio).
- Commit: `feat(app-bar): paridad con el Material 3 Design Kit`. Sin push.
