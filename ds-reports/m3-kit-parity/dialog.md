# Dialog — paridad con el Material 3 Design Kit

**Veredicto: paridad alta.** El paquete acertaba en casi todo lo publicado por el kit
—ancho 280–560, radio 28, `surface-container-high`, 24 de relleno, icono de 24 en
`secondary` con 16 al titular, titular `headline-small` 24/32 centrado cuando hay icono,
cuerpo `body-medium` en `on-surface-variant`, 16 entre titular y cuerpo, acciones al
borde de fin con 8 de separación y 24 al borde, scrim al 32 %— pero se desviaba en
**seis cosas**, todas alrededor del text button de las acciones: la caja visible medía
48 en vez de 40 (radio 24 en vez de 20), el LeadingSpace era 12 en vez de 16, la capa
de pulsado iba al 10 % en vez del 8 %, el deshabilitado usaba el rol `primary` en vez de
`on-surface`, el bloque de acciones sumaba 96 en vez de 88 y el separador opcional
(`Show divider`) no existía. Al corregir la caja del botón, el total del diálogo básico
cae exactamente en la aritmética del kit: **240 sin icono y 280 con icono** con el texto
de ejemplo del kit. Se corrige además un recorte real a 320: el apilado de acciones por
debajo de 360 alcanzaba al pie de la pantalla completa y dejaba dos botones de 246 + 76
en una fila de 246.

No se tocó ningún behavior: el `<dialog>` nativo sigue aportando foco atrapado, `Esc`,
`:modal`, `::backdrop` e inerte del fondo; solo se comprobó que sigue funcionando (§5.4).
Las clases públicas (`m3-dialog`, `--full-screen`, `__icon`, `__headline`, `__body`,
`__actions`, `__action`, `__app-bar`, `__icon-button`, `__footer`) se mantienen; la única
nueva es `__divider`. Los tokens `--m3-dialog-*` anteriores siguen existiendo; los nuevos
son `--m3-dialog-action-height` y `--m3-dialog-action-pressed`.

Fecha: 2026-12-03 · Rama `parity/overlays` · Base `6d5df82`, árbol limpio.
Fuente: espejo `figma/material3` — página **Dialogs** (`55141:14176`), `COMPONENT_SET`
**Basic dialog** (`50723:10929`, 2 variantes), **List dialog** (`52112:28937`),
**Scrollable list dialog** (`52112:29186`) y **XR/XR Dialog** (`58108:87558`). Consultas
con `figma-local.mjs` (`tree`, `node`, `var`) leyendo `absoluteBoundingBox`, `padding`,
`itemSpacing`, `cornerRadius`, `minWidth`/`maxWidth`, `clipsContent`, `fills`, `effects`
y las variables ligadas. Medición: `tools/ds-probe.ps1` (Chrome local,
`deviceScaleFactor 1`, `document.fonts.ready`) con `tools/probes/dialog-kit.js`,
`dialog-geometry.js`, `dialog-motion.js`, `dialog-states.js` (vía `cdp-states.js`) y
`cdp-keys.js` con Tab y Escape reales. Los probes viven en
`C:\...\Proyecto predeterminado\tools`, fuera del repositorio, así que no entran en el
commit.

## 1. Matriz del kit

| Elemento | Nodo | Tamaño | Notas |
|---|---|---|---|
| `Basic dialog` | `50723:10929` | 352 × 580 | Set con **2 variantes**: `Icon=False\|True` |
| `Icon=False` | `50723:10948` | 312 × 240 | `cornerRadius 28`, `minWidth 280`, `maxWidth 560`, `clipsContent true` |
| `Icon=True` | `50723:10930` | 312 × 280 | Igual, con icono de 24 y titular centrado |
| `Content` (sin icono) | `50723:10949` | 312 × 152 | Relleno 24 en lados y arriba; 0 abajo |
| `Content` (con icono) | `50723:10932` | 312 × 192 | `padding 24/24/0/24`, `itemSpacing 16`, `counterAxisAlignItems CENTER` |
| `Icon` | `50723:10934` | 24 × 24 | `secondary` (`#625B71` en claro) |
| `Headline` | `50723:10935` | 264 × 32 | Roboto 24/32, peso 400, tracking 0, `on-surface`; `CENTER` con icono, `LEFT` sin él |
| `Supporting text` | `50723:10936` | 264 × 80 | Roboto 14/20, peso 400, tracking 0.25, `on-surface-variant` |
| `Actions` | `50723:10959` / `50723:11107` | 312 × 88 | `padding 20/24/20/8`, `itemSpacing 8`, `primaryAxisAlignItems MAX` |
| `Primary button` | `50723:10963` | 85 × 48 | Caja visible 85 × 40, radio 100 (= 20), LeadingSpace 16 |
| `Divider` | `52161:30304` | 312 × 17 | `Show divider`; `paddingTop 16` y línea de 1 × 312 (`51816:5860`) |
| `List dialog` | `52112:28937` | 352 × 968 | 2 variantes; cabecera con 24 abajo y lista a sangre |
| `Scrollable list dialog` | `52112:29186` | 352 × 968 | 2 variantes; misma estructura con el cuerpo con scroll |
| `XR/XR Dialog` | `58108:87558` | 688 × 580 | 4 variantes con `$E6E0E9`; **fuera de alcance** (XR) |

El set mide 352 porque ordena las dos variantes en una columna con 20 de padding; cada
diálogo mide **312** y declara `minWidth 280` / `maxWidth 560`, que es el rango que ya
usaba el paquete. La página no dibuja ninguna variante a pantalla completa ni ninguna
instancia de scrim: esas dos piezas se contrastan contra M3 y el paquete (§6).

### Colores resueltos contra las variables

| Uso | Variable | Claro | Rol |
|---|---|---|---|
| Fondo | `54778:454` | `#ECE6F0` | `surface-container-high` |
| Titular | `54778:427` | `#1D1B20` | `on-surface` |
| Cuerpo | `54778:429` | `#49454F` | `on-surface-variant` |
| Icono | — | `#625B71` | `secondary` |
| Separador | — | `outline-variant` | misma línea que `m3-divider--horizontal` |
| Scrim | `54778:433` (0.32) | `#000000` | `scrim` (no dibujado en esta página) |

### Elevación

Las dos variantes del kit declaran `effects: []`: el diálogo se dibuja sobre el lienzo y
la sombra no forma parte del componente. El paquete conserva el **nivel 3** que pide M3
y la propia campaña (§6.1).

## 2. Anatomía del kit, en dp

```
   0
  24  padding del contenedor (arriba y lados)
  24  icono (opcional, centrado)            ← solo en Icon=True
  16  hueco icono → titular                 ← solo en Icon=True
  32  titular 24/32
  16  hueco titular → cuerpo
  80  cuerpo (4 líneas de 20 en el texto del kit)
   0  el contenido no suma relleno inferior
  20  padding de la barra de acciones
  48  target del botón (40 visibles, radio 20)
  20  padding de la barra
  88  → bloque de acciones
```

- Total **240 sin icono** (24 + 32 + 16 + 80 + 88) y **280 con icono** (+24 +16).
- El aire **visible** sobre y bajo el botón es **24** en el kit: 20 de la barra + los 4
  que el target de 48 deja alrededor de la caja de 40.
- El borde de fin de la barra son **24**; el de inicio, **8** (el kit no envuelve
  acciones, así que ese 8 solo aparecería si la fila desbordara).
- El separador suma **16 + 1** entre el cuerpo y la barra.

## 3. Diferencias encontradas

| Medida | Kit | Antes | Después |
|---|---|---|---|
| Ancho | 312 dibujado; min 280, max 560 | 280–560 intrínseco | idem ✓ |
| Radio del contenedor | 28 | 28 | idem ✓ |
| Relleno del contenedor | 24 arriba y lados; 0 abajo | 24 los cuatro | idem ✓ (§6.2) |
| Fondo | `surface-container-high` | idem | idem ✓ |
| Elevación | sin sombra | nivel 3 | nivel 3 (§6.1) |
| Icono | 24 `secondary`, centrado, 16 al titular | idem | idem ✓ |
| Titular | 24/32, 400, tracking 0, `on-surface` | idem | idem ✓ |
| Titular con icono | centrado | centrado | idem ✓ |
| Cuerpo | 14/20, 0.25, `on-surface-variant` | idem | idem ✓ |
| Titular → cuerpo | 16 | 16 | idem ✓ |
| Cuerpo → acciones | 20 al target = **24 visible** | 24 | 24 visible ✓ |
| Caja del botón | **40 visible** (48 target), radio **20** | **48 visible**, radio **24** | 40 / 48 / 20 ✓ |
| Leading / trailing del botón | **16** | **12** | **16** ✓ |
| Separación entre botones | 8 | 8 | idem ✓ |
| Alto del bloque de acciones | **88** (20 + 48 + 20) | **96** (24 + 48 + 24) | **88** (24 + 40 + 24) ✓ |
| Aire al borde de fin | 24 | 24 | idem ✓ |
| Aire inferior | 20 al target = **24 visible** | 24 | 24 visible ✓ |
| Capa en hover / pulsado | 8 % / 8 % | 8 % / **10 %** | 8 % / 8 % ✓ |
| Etiqueta deshabilitada | **`on-surface` 38 %** | **`primary` 38 %** | `on-surface` 38 % ✓ |
| Separador opcional | 1 px `outline-variant`, 16 arriba, a sangre | **no existía** | `__divider` ✓ |
| Scrim | 32 % (no dibujado en la página) | 32 % | idem ✓ |
| Apilado < 360 | — (el kit no modela compacta) | afectaba también app bar y pie | solo al bloque de acciones ✓ |
| Pie de pantalla completa | — (no hay variante) | sin envolver: recorte a 320 | envuelve ✓ |

## 4. Cambios

### `src/components/dialog.css`

1. Nuevos `--m3-dialog-action-height: 40px` (Button Small) y
   `--m3-dialog-action-pressed: 0.08`. La caja del text button pasa de **48 × 48 con
   radio 24 y 12 de LeadingSpace** a **40 de alto, radio 20 y 16**; el target de 48 se
   mueve a `::after` con `inset: -4px` en `@media (pointer: coarse)`, igual que
   `button.css`. `min-inline-size: 48` se conserva.
2. El bloque de acciones queda en **24 + 40 + 24 = 88**, el mismo total que el kit
   (20 + 48 + 20) y con el mismo aire visible de 24 arriba y abajo. Como consecuencia,
   `--m3-dialog-chrome-block: 160px` pasa a ser **exacto para el caso canónico**
   (24 + 32 + 16 + 24 + 40 + 24) y el total del básico cae 8 px (16 cuando las
   acciones se apilan). Con el titular partido, las acciones apiladas o el
   separador el cromo real es mayor; quien encoge el cuerpo es el flex, así que
   el tope no recorta nada.
3. Pulsado: `--state-pressed` (10 %) → `--m3-dialog-action-pressed` (8 %), la capa
   Opacity-08 del kit y el mismo valor que `button.css`.
4. Deshabilitado: `primary` al 38 % → **`on-surface` al 38 %**, el rol que unifica el
   deshabilitado en el kit y en `button.css`.
5. **`.m3-dialog__divider`** nuevo: `border-block-start: 1px solid outline-variant`,
   `margin-block-start: 16` y `margin-inline: -24` para que la línea llegue a los bordes
   del contenedor (a sangre, como el kit). En pantalla completa el relleno es 0 y la
   línea ocupa el ancho completo sin reglas extra. En colores forzados el borde pasa a
   `CanvasText`. El marcado es opcional y va entre `__body` y `__actions`.
6. App bar y pie: el text button vuelve a `--space-3` (12) de padding. Con los 12 de la
   barra la etiqueta queda a **24** del borde, el mismo eje que el glifo del cierre (el
   icon button centra su icono de 24 en una caja de 48). En las acciones del cuerpo
   manda el LeadingSpace de 16 del kit.
7. El apilado de < 360 px se limita a `.m3-dialog__actions > .m3-dialog__action`: antes
   `inline-size: 100%` alcanzaba también al pie de la pantalla completa y a 320 los dos
   botones (75,6 + 8 + 246 = 329,6 en 246 de fila) se recortaban contra el
   `overflow: hidden` del diálogo. El pie gana además `flex-wrap: wrap` para envolver en
   vez de recortar.
8. Cabecera y comentarios: se documenta la aritmética del kit (40/48/88) y el contrato
   gana `__divider?`.

### `preview/dialog.html`

- El diálogo de cuerpo largo estrena el separador antes de las acciones, y la prosa y el
  pie de figura lo explican (a sangre, 16 sobre el cuerpo).
- La sección de estados dice la verdad nueva: 8 % en hover y pulsado, 10 % en foco,
  caja visible de 40 con target de 48 por pseudo-elemento y bloque de 24 + 40 + 24 = 88.
- `#basico-1` y `#basico-4` (acuses informativos) pasan a `role="dialog"`; las
  confirmaciones destructivas (`#basico-2`, `#basico-3`, `#largo`, `#estado`…) siguen
  con `alertdialog`. Así la página demuestra los dos roles del contrato.

## 5. Verificación

```powershell
.\tools\ds-probe.ps1 -Page preview/dialog.html -Repo design-system\.worktrees\overlays -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\dialog-kit.js
.\tools\ds-probe.ps1 -Page preview/dialog.html -Repo design-system\.worktrees\overlays -Width 320 -Height 800 -Mode json -Local
& "C:\Program Files\nodejs\node.exe" tools\css-audit.js (Resolve-Path design-system\.worktrees\overlays).Path
& "C:\Program Files\nodejs\node.exe" tools\motion-audit.js (Resolve-Path design-system\.worktrees\overlays).Path
```

Además: `dialog-geometry.js` (320, RTL y 200 %), `dialog-motion.js` (entrada/salida y
scrim), `cdp-states.js` con `dialog-states.js` (pseudo-estados, colores forzados,
puntero grueso y árbol de accesibilidad) y `cdp-keys.js` con Tab y Escape reales.

- **Consola**: `[]` en 1280 × 900 y en 320 × 800.
- **Desborde**: 0 horizontal en el documento y `[0, 0]` en los 11 diálogos en ambas
  anchuras; el cuerpo del diálogo largo conserva su scroll interno (154 px de más a
  1280, 854 a 320) y el de la pantalla completa con formulario, 314.
- **css-audit**: 42 archivos, **593 definidas / 570 usadas, 0 problemas** (antes 591 /
  568: los dos tokens nuevos quedan definidos y usados; los avisos de la base siguen
  igual).
- **motion-audit**: 37 archivos, **P1 0 · P2 6 · P3 4**, idéntico a la base;
  `dialog.css` no aparece en ningún aviso.

### 1280 × 900

| Escenario | Caja | Radio | Relleno | Acciones (bloque) | Botones | Aire visible |
|---|---|---|---|---|---|---|
| Básico, 1 acción | 302,66 × 200 | 28 | 24 los cuatro | 24 + 40 + 24 = 88 | 96,92 × 40, radio 20 | 24 arriba / 24 abajo / 24 al fin |
| Básico, 2 acciones | 302,67 × 220 | 28 | 24 | 88 | 89,13 + 8 + 94,67 | idem |
| Básico con icono | 302,66 × 260 | 28 | 24 | 88 | 89,67 + 8 + 84,38 | icono 24 a 24 del borde |
| Básico con icono, 1 acción | 302,66 × 252 | 28 | 24 | 88 | 82,05 × 40 | idem |
| Cuerpo largo + separador | 560 × 384 | 28 | 24 | 16 + 1 + 24 + 40 + 24 | 71,7 + 8 + 82,05 | línea 560 × 1 `#4F4261` |
| Tema claro | 318,86 × 220 | 28 | 24 | 88 | 89,67 + 8 + 92,95 | idem |
| RTL | 280 × 220 | 28 | 24 | 88 | 57,72 + 8 + 61,23 | fin (izquierda) 24 |
| Confirmación deshabilitada | 490 × 200 | 28 | 24 | 88 | 89,13 + 8 + 94,95 (`on-surface` 38 %) | idem |
| Etiquetas largas | 490 × 220 | 28 | 24 | 88 | 133,3 + 8 + 175,8 | idem |
| Pantalla completa | 358 × 638 | 0 | 0 | app bar 56 + cuerpo + pie 56 | app bar 40/12, pie 40/12 | etiqueta a 24 |

El titular mide 24/32 (0 de tracking) y el cuerpo 14/20 (0,2 px), el icono 24 en
`secondary` y el contenedor `surface-container-high` con sombra de nivel 3: los valores
del kit. Los altos absolutos no coinciden con los del kit porque los textos de la demo
son otros; lo que coincide es la aritmética: **24 + 32 + 16 + 80 + 88 = 240** y **+24 + 16
con icono = 280**.

### 320 × 800

| Escenario | Caja | Acciones | Nota |
|---|---|---|---|
| Básico, 1 acción | 224 × 232 | 88 (una fila) | el escenario mide 272 y deja 24 por lado |
| Básico, 2 acciones | 224 × 320 | 24 + 40 + 8 + 40 + 24 = 136 | apiladas, confirmación arriba |
| Básico con icono | 224 × 360 | 136 | idem |
| Cuerpo largo + separador | 224 × 384 | 16 + 1 + 24 + 40 + 8 + 40 + 24 | separador 224 × 1 |
| Pantalla completa | 270 × 638 | app bar 56, pie 56 | dos botones caben: 75,6 + 8 + 81,1 en 246 |

En compacta nada desborda: el ancho baja a `100 % − 48` (224 dentro del escenario de
272), las acciones del cuerpo se apilan por debajo de 360 y la app bar y el pie
conservan su tamaño natural.

### 5.4 Comportamiento y accesibilidad (sin tocar el behavior)

- **Abrir**: `showModal()` deja `:modal` en true, el árbol de accesibilidad informa
  `alertdialog` («¿Eliminar el proyecto?») con `modal: true`, `aria-labelledby` y
  `aria-describedby` resueltos, y el foco entra en la **primera acción** («Ahora no»).
- **Fondo inerte**: en el árbol, el diálogo de detrás pasa a `role: none`; forzar
  `.focus()` en un botón de la página no mueve el foco fuera del diálogo.
- **Trampa de Tab**: con 4 Tab reales (`cdp-keys.js`) el foco recorre
  `Ahora no → Eliminar → Ahora no → Eliminar`, sin salir del diálogo.
- **Escape**: cierra (`:modal` false), devuelve el foco al disparador («Abrir como
  modal») y la página vuelve a `overflow: visible`; el andamiaje del preview reabre la
  maqueta 550 ms después, como estaba documentado.
- **`close()`**: devuelve el foco al disparador; `:root:has(dialog:modal)` suelta el
  bloqueo del scroll con `scrollbar-gutter: stable` (sin salto de 7,5 px).
- **Scrim**: `oklab(0 0 0 / 0.32)` en el estado abierto, con la entrada y la salida
  fundidas (medido por rAF en `dialog-motion.js`: 0 → 0,32 en ~197 ms y vuelta a 0 en
  147 ms, cuando `display` pasa a `none`).
- **Colores forzados**: contenedor `Canvas` con borde `CanvasText`, acción `ButtonText`,
  deshabilitada `GrayText`, separador `CanvasText`, sin capas de estado.
- **Puntero grueso**: a 3 px por encima de la caja de 40 el hit sigue siendo el botón y a
  6 px ya es el diálogo: el target de 48 del `::after` funciona y no altera el layout.
- **Movimiento reducido**: `transition: none` en el panel y en el scrim; abre y cierra
  sin escala.

### Contraste (roles sin cambios)

| Elemento | Claro | Oscuro |
|---|---|---|
| Titular (`on-surface`) | 10,40:1 | 13,07:1 |
| Cuerpo (`on-surface-variant`) | 5,24:1 | 7,14:1 |
| Acción (`primary`) | 5,23:1 | 11,06:1 |
| Icono (`secondary`) | 5,25:1 | 9,59:1 |
| Acción deshabilitada (`on-surface` 38 %) | 2,07:1 | 3,06:1 |

El deshabilitado baja a 2,07 / 3,06 (antes 1,71 / 2,77 con `primary`), que es lo que
pinta el kit y queda exento de 1.4.3 por ser un componente inactivo. El `on-surface` al
38 % además deja de leerse como un texto teñido de primario.

## 6. Desviaciones y descartes

1. **Elevación de nivel 3.** El kit no declara `effects` en ninguna variante: dibuja el
   diálogo suelto sobre el lienzo. Se conserva el nivel 3 porque M3 y Compose lo asignan
   al diálogo y la campaña lo pide explícitamente; sobre el scrim la sombra es casi
   imperceptible. Mismo criterio que side sheet con su nivel 1.
2. **Relleno inferior de 24 frente al 0 del contenido del kit.** El kit pone 24 arriba y
   a los lados en el contenido y deja el aire inferior a la barra (20 al target). El
   paquete mantiene 24 en el contenedor y 24 de separación visible: con la caja de 40 el
   resultado es idéntico (24 visibles, 20 al target) y el bloque suma los mismos 88.
3. **`paddingLeft: 8` de la barra de acciones.** El kit lo necesita porque su fila mide
   312 fijos y no envuelve; el paquete envuelve y alinea al borde de fin, así que el 8
   del inicio nunca se ve. No se replica para no romper el ritmo de 24 del contenedor.
4. **Apilado por debajo de 360 px.** El kit no modela compacta y dibuja siempre una fila
   de 312. El paquete apila las acciones del cuerpo con la confirmación arriba, que es la
   recomendación de M3 para anchos estrechos; a 320 se miden dos filas de 40 con 8 entre
   ellas. La app bar y el pie quedan fuera del apilado tras la corrección (§4.7).
5. **Ancho intrínseco.** El kit dibuja 312 sobre un rango declarado de 280–560; el
   paquete usa `fit-content` dentro del mismo rango (Compose: `IntrinsicSize.Max` +
   `widthIn`). Las demos miden 280–560 según el texto; no se fija 312.
6. **Pantalla completa.** No está en esta página del kit. Se mantiene tal cual: 100dvh,
   radio 0, app bar de 56 con cierre de 48 y titular `title-large` 22/28 (M3 lo pide
   corto ahí), cuerpo con scroll y pie opcional de 56. El único cambio es que el text
   button de la app bar y del pie conserva 12 de padding para no desalinearse del glifo
   del cierre.
7. **Tipografía.** El kit usa Roboto; el paquete resuelve con los tokens
   `--md-ref-typeface-brand` (titular) y `--md-ref-typeface-plain` (cuerpo) sobre Roboto
   Flex. Tamaños, interlíneas, tracking y pesos coinciden; el token global no se toca.
8. **Scrim.** La página del kit no dibuja ningún scrim; se conserva el 32 % de M3 y del
   paquete, fundido en la entrada y en la salida.
9. **`text-wrap: balance` / `pretty`.** Decisiones del paquete para titulares y cuerpos;
   el kit no las expresa. No se retiran.

## 7. Cierre

Cambios en `src/components/dialog.css` (+93/−28 con el preview) y `preview/dialog.html`.
Sin cambios de behavior, sin tokens globales, sin tocar otros componentes. El commit es
`feat(dialog): paridad con el Material 3 Design Kit`.

## 8. Re-verificación adversaria

**Veredicto: paridad alta; 0 P1 abiertos.** El ataque encontró un P1 real en la
pantalla completa con texto al 200 % que la §5 no cubría (su probe de geometría
nunca abría el pie con formulario), más tres desviaciones menores. Se corrigieron
el P1, el separador en pantalla completa y el rol de `#largo`; queda **un P2**
de orden de foco en las acciones apiladas, medido y documentado abajo.

Medición: `tools/ds-probe.ps1` (1280 × 900 y 320 × 800), `tools/adv-run.js`
(`--root-font 32`, `--media forced-colors=active`), `cdp-states.js` (estados,
colores forzados, puntero grueso y árbol de accesibilidad) y `cdp-keys.js` (Tab y
Escape reales). Probes: `dialog-adv-geom.js`, `dialog-adv-states.js`,
`dialog-adv-200.js`, `dialog-adv-bp.js`, `dialog-adv-forced.js`,
`dialog-adv-tabs-*.js`, `dialog-adv-esc-*.js` y `dialog-adv-divider-fs.js`.

### 8.1 P1 corregido: la app bar a 320 y 200 %

Con la raíz a 32 px y la ventana a 320, la rejilla de la app bar
(`auto / minmax(0,1fr) / auto`) dejaba al titular **54,7 px** (0 en la maqueta de
222): el `overflow-wrap: break-word` lo partía a **un carácter por línea**, la
barra medía **672 de los 800** y el pie se iba a `720 → 812`. El `overflow:
hidden` del diálogo **recortaba los últimos 12 px del botón «Guardar»** y el
cuerpo se quedaba en 48.

Se corrige con una consulta de contenedor sobre el propio diálogo
(`container-type: inline-size` y `@container (max-inline-size: 13em)`): en texto
grande la app bar pasa a dos filas, el titular a ancho completo y el cierre y la
acción se reparten la primera. El umbral va en `em`, así que dobla con el tamaño
del texto (208 a 16 px, 416 a 32 px): a 320 no se activa al 100 % y sí al 200 %.

| `#fs-form` modal, 320 × 800 | Antes (32 px) | Después (32 px) |
|---|---|---|
| App bar | 672 | 192 |
| Titular | 54,7 × 672 (12 líneas) | 281 × 112 (2 líneas) |
| Cuerpo | 48 | 500 |
| Pie | 720 → 812 (**−12**) | 692 → 800 (0) |
| `scrollHeight` | 812 | 800 |

Matriz de la consulta (modal, `#fs-form`; «filas» = rejilla de la app bar):

| Ventana | Raíz | App bar | Filas | Pie | Recorte |
|---|---|---|---|---|---|
| 320 | 16 | 56 | 1 | 56 | 0 |
| 320 | 24 | 114 | 2 | 56 | 0 |
| 320 | 32 | 192 | 2 | 108 | 0 |
| 360 | 16 | 56 | 1 | 56 | 0 |
| 360 | 32 | 136 | 2 | 58 | 0 |
| 480 | 32 | 112 | 1 | 58 | 0 |
| 1280 | 32 | 56 | 1 | 58 | 0 |

Al 100 % el layout es idéntico al de §5: 305 × 800 con app bar de 56 y pie de 56
en el modal de 320. La captura a 320 y 32 px muestra el titular «Ficha de
contacto» en dos líneas, el cuerpo con scroll y los dos botones del pie enteros.

### 8.2 Separador en pantalla completa

`.m3-dialog--full-screen > .m3-dialog__divider` heredaba los `margin-inline:
−24` del básico: la línea medía **318 en un diálogo de 270** (48 de más) y solo
el `overflow: hidden` la dejaba a sangre. Ahora mide **270 = ancho del diálogo**
en `x = 25`, márgenes `0/0` y `scroll` `[0, 0]`.

En el básico no cambia nada: 1 px `outline-variant` (`#4F4261`), borde solo por
arriba (`1px/0/0/0`), ancho **560 = diálogo** a 1280 y **224 = diálogo** a 320,
16 px sobre el cuerpo y 24 hasta las acciones.

### 8.3 Caja 40 / target 48 / radio 20

| Escenario | Caja | Radio | Relleno | `::after` |
|---|---|---|---|---|
| Acción del cuerpo, 320 | 176 × 40 | 20 | 1/16/1/16 | `-4px` con puntero grueso |
| Acción del pie, 320 | 81,13 × 40 | 20 | 1/12/1/12 | `-4px` |
| Cierre de app bar | 48 × 48 | 24 | 0 | no lo necesita |

Con puntero grueso, a **3 px** del borde superior, inferior, izquierdo y derecho
el hit sigue siendo el botón; a 6 px deja de serlo (o cae en el botón vecino
cuando las acciones están apiladas: los targets 4 + 4 se tocan, sin hueco muerto
ni solape). Los cuatro puntos quedan dentro del diálogo
(`insideDialog: true/true/true/true`) pese al `overflow: hidden` y al radio 28.
El cierre no lleva `::after`: su caja ya mide 48.

### 8.4 Aritmética 240 / 280

Réplica del kit en la página (312 de ancho fijo, titular «Basic dialog title» y
el párrafo del kit, dos acciones):

| Variante | Alto medido | Titular | Cuerpo |
|---|---|---|---|
| Sin icono | **240** | 32 (1 línea) | 264 × 80 (4 líneas) |
| Con icono | **280** | 32 | 264 × 80 |

Coincide al píxel con el kit. `chromeActual` = `chromeVar` (160 / 200) en ese
caso canónico. La variable no es universal: `#basico-4` (titular a 2 líneas)
mide 232 de cromo con 200 declarados, a 320 las acciones apiladas suman 240/280
y el separador deja 177. Como el cuerpo es un ítem flex con `min-block-size: 0`,
el flex lo encoge y el tope nunca recorta; el comentario pasa a decir **mínimo**
(§4.2).

### 8.5 Modal, foco y roles

- `:modal` real; `role` resuelto en el árbol: `dialog` en `#basico-1`,
  `#basico-4`, `#fs` y `#largo`; `alertdialog` en `#basico-2`, `#basico-3`,
  `#claro`, `#rtl`, `#estado` y `#estado-2`. `aria-labelledby` y
  `aria-describedby` resueltos; `modal: true` con `showModal()`.
- **Cambio**: `#largo` («Condiciones del servicio», cuerpo con scroll) pasa de
  `alertdialog` a `dialog`: no es una alerta urgente, aunque pida una decisión.
- **Foco inicial**: la primera acción, la dismissiva («Ahora no»). **Trampa**:
  con Tab reales `Cancelar → Descartar → Cancelar`, sin salir del diálogo.
- **Escape**: cierra (`:modal` falso) y devuelve el foco a «Abrir como modal»;
  el `overflow` de la raíz vuelve a `visible`.
- **Fondo inerte**: forzar el foco en un botón de detrás lo deja dentro.
- Scrim `oklab(0 0 0 / 0.32)`; en colores forzados, `Canvas` opaco.

**P2 abierto (sin cambio):** con las acciones apiladas (< 360) el orden visual
es confirmación arriba y descarte abajo (M3), pero el DOM —y por tanto el Tab—
va descarte → confirmación: el foco sube. Se mantiene el orden del kit y el
contrato «la confirmación es la última del DOM»; alinearlos exige invertir el
markup del consumidor con `row-reverse`. Ambas acciones son alcanzables, la
dismisiva recibe el foco inicial y la trampa se mantiene. En el **pie** el orden
sí coincide (Cancelar → Guardar en DOM, tabulación y visual).

### 8.6 Contraste y colores forzados

Sin cambios: titular 13,07 / 10,40; cuerpo 7,14 / 5,24; acción 11,06 / 5,23;
icono 9,59 / 5,25 (oscuro / claro). Deshabilitado `on-surface` al 38 %: **3,06**
en oscuro y **2,09** en claro (el 2,07 de §5 era una décima de redondeo), exento
por componente inactivo.

Colores forzados: contenedor con borde `1px solid CanvasText`, fondo `Canvas` y
sin sombra; separador `1px CanvasText` y sin borde inferior; acción `ButtonText`
y deshabilitada `GrayText`; capas de estado `display: none`; scrim `Canvas`. El
anillo global (3 px `primary`, offset 2) pasa a `Highlight` por la regla del
componente.

### 8.7 P3 restantes

1. **Radio con la caja crecida.** A 200 % el text button mide 82 de alto y el
   radio sigue en 20 (mitad de la caja de diseño de 40), no en 41: la etiqueta
   envuelta deja de ser una píldora. Mismo criterio que `button.css`; se puede
   pasar a `calc(100% / 2)` cuando el spring espacial deje de interpolar.
2. **Formulario del demo a 200 %.** Con el diálogo a 222 de ancho (maqueta) el
   cuerpo scrollea 17 px en horizontal; es el `m3-field` del ejemplo, no el
   diálogo (en el modal de 305 no desborda).
3. **Anillo del cierre al 100 %.** La app bar mide 56 y la caja 48: el anillo de
   5 px se recorta 1 px contra el borde superior. Precedente del componente y
   sin efecto práctico; en la app bar de dos filas ya se reservan 8.

### 8.8 Cierre

`css-audit`: 42 archivos, **593 definidas / 570 usadas, 0 problemas**. Consola
`[]` en 1280 × 900 y 320 × 800; desborde horizontal del documento 0. El commit
es `fix(dialog): app bar a dos filas con texto grande y separador a sangre`.
