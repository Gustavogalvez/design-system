# Bottom sheet — paridad con el Material 3 Design Kit

**Veredicto: paridad alta.** El paquete acertaba en el radio (28 solo arriba), el
relleno `surface-container-low`, el ancho completo, el scrim negro al 32 %, la
elevación 1 de la hoja standard y la barra de 32 × 4, pero se desviaba en **tres
medidas del kit y un color**: el borde superior al asa era 22 en vez de 16, la
cabecera arrancaba a 48 en vez de 36, el padding en línea era 24 en vez de 16
(cabecera, contenido, acciones y posición del título) y el asa usaba
`on-surface-variant` en vez de `outline` (`#79747E` en claro). Se corrigen las
cuatro cosas; el target accesible del asa se resuelve sin cambiar el contrato
del marcado y sin invadir la cabecera (48 × 36: el alto es el área de 36 del
kit). La re-verificación adversaria (§7) encontró y corrigió un P2: el target
de 48 × 48 se comía clics del primer renglón del título.

No se tocó `src/behaviors/bottom-sheet.js`, ni el scrim, ni el foco atrapado, ni
la alternancia de altura: solo se comprobó que siguen funcionando. Las clases
públicas (`--standard`, `--docked`, `--modal`, `--expanded`,
`.m3-bottom-sheet-container`, `__scrim`, `__handle`, `__handle-bar`, `__header`,
`__headline`, `__close`, `__content`, `__content--flush`, `__actions`) y los
tokens `--m3-bottom-sheet-*` se mantienen; los únicos tokens nuevos son
`--m3-bottom-sheet-handle-area` y `--m3-bottom-sheet-handle-state-layer`.

Fecha: 2026-12-02 · Rama `feat/m3-kit-parity` · Base `9154f4f`, árbol limpio.
Fuente: espejo `figma/material3` — página **Sheets** (`55141:14170`),
`COMPONENT_SET` **Bottom sheet** (`51827:5859`, 2 variantes) y **Building
Blocks/Bottom sheets/Content** (`57314:35893`, 2 variantes). Consultas con
`figma-local.mjs` (`tree`, `node`, `var`) leyendo `absoluteBoundingBox`,
`padding`, `itemSpacing`, `rectangleCornerRadii`, `fills`, `effects`,
`opacity` y las variables ligadas.
Medición: `tools/ds-probe.ps1` + `tools/probes/bottom-sheet-kit.js` (Chrome
local, `deviceScaleFactor 1`, `document.fonts.ready`), 1280 × 900 y 320 × 800.

## 1. Matriz del kit

| Elemento | Nodo | Tamaño | Notas |
|---|---|---|---|
| `Bottom sheet` | `51827:5859` | 480 × 1588 | Set con **2 variantes** |
| `Modal=False` | `51827:5860` | 412 × 480 | Standard |
| `Modal=True` | `51827:5863` | 412 × 480 | Modal; su `Scrim` (`55412:16964`, 480 × 794) es absoluto y no suma al flujo |
| `Bottom Sheet` (frame) | `51827:5861` / `5865` | 412 × 480 | `rectangleCornerRadii = [28, 28, 0, 0]`, `clipsContent` |
| `Header` | `52101:25676` / `25677` | 412 × **36** | `padding 16` en los cuatro lados, `itemSpacing 12`, `primaryAxisAlign MAX` |
| `Drag handle` | `51827:5862` | **32 × 4** | `cornerRadius 100`; visible ligado a `Show drag handle` |
| `Content` (slot) | `59251:2412` / `2413` | 412 × 444 | Sin padding propio |
| Building block `Layout=Slot` | `57314:35895` | 320 × 444 | `Safety-zone` 288 × 412 → **16 de padding** en los cuatro lados |
| Building block `Layout=Empty` | `57314:35894` | 320 × 444 | Zona segura vacía |

El set mide 480 de ancho porque es un lienzo con 34 de margen a cada lado: la
hoja ocupa **412, el ancho completo del lienzo**. El kit no dibuja ninguna
variante de ancho máximo.

### Colores resueltos contra las variables

| Uso | Variable | Claro | Rol |
|---|---|---|---|
| Fondo de la hoja | `54778:452` | `#F7F2FA` | `surface-container-low` |
| Asa | `54778:430` | `#79747E` | `outline` |
| Scrim | `54778:433` (opacidad 0.32) | `#000000` | `scrim` |
| Título del bloque | `54778:429` | `#49454F` | `on-surface-variant` (solo en el placeholder) |

### Elevación

`Modal=False` lleva el estilo de efecto `50732:11522`:
`0 1 3 rgba(0,0,0,.30)` + `0 4 8 **spread 3** rgba(0,0,0,.15)` (nivel 1 del
juego nuevo de tokens). **`Modal=True` no declara `effects` ni estilo de
efecto**: sobre el scrim, el kit no dibuja sombra.

### Comportamiento

Ningún nodo del set declara `interactions` ni `transition`. El kit **no modela
arrastre** ni posiciones preajustadas: la hoja es estática y el asa solo se
muestra u oculta por propiedad (`Show drag handle`).

## 2. Anatomía del kit, en dp

Leída de `Modal=False` (`51827:5860`):

```
borde superior
  16  padding del Header
   4  asa (32 × 4, radio 100)
  16  padding del Header
 444  Content
```

- Cabecera = **36** de alto (16 + 4 + 16), centrada en horizontal.
- Contenido = el resto del lienzo (444 de 480), con 16 de padding según el
  building block.
- No hay fila de título: la cabecera del kit contiene solo el asa. El título que
  pinta el paquete vive donde el kit empieza el contenido.

## 3. Diferencias encontradas

| Medida | Kit | Antes | Después |
|---|---|---|---|
| Asa · borde superior → barra | 16 | **22** | 16 ✓ |
| Asa · barra | 32 × 4, radio full | 32 × 4, radio full | igual ✓ |
| Asa · color | `outline` | **`on-surface-variant`** | `outline` ✓ |
| Asa · área | 36 (16 + 4 + 16) | **48** (22 + 4 + 22) | 36 en flujo; target 48 × 36 ✓ |
| Cabecera · top | 36 | **48** | 36 ✓ |
| Cabecera · padding | 16/16/16/16 | **12/24/0/24** | 0/16/0/16 con asa ✓ |
| Contenido · padding en línea | 16 | **24** | 16 ✓ |
| Título · x desde el borde | (16) | **24** | 16 ✓ |
| Acciones · padding en línea | — (no modelado) | **24** | 16 ✓ |
| Radio | 28/28/0/0 | 28/28/0/0 | igual ✓ |
| Fondo | `surface-container-low` | idem | igual ✓ |
| Scrim | negro 32 % | negro 32 % | igual ✓ |
| Ancho | 412 = todo el lienzo | 100 %, tope 640 | igual ✓ |
| Elevación standard | nivel 1 (token nuevo) | nivel 1 (token viejo) | nivel 1 (token del paquete) |
| Elevación modal | ninguna | nivel 1 | nivel 1 |
| Mínimo de la modal replegada | — | 196 | 172 |

## 4. Cambios

### `src/components/bottom-sheet.css`

1. `--m3-bottom-sheet-padding-inline`: `var(--space-5)` (24) →
   `var(--space-4)` (16). Arrastra cabecera (y por tanto el título), contenido
   y acciones, que ya compartían el token.
2. `--m3-bottom-sheet-handle-color`: `on-surface-variant` →
   `var(--md-sys-color-outline)`, el rol de la variable `54778:430`.
3. Nuevos `--m3-bottom-sheet-handle-area: 36px` (el área del kit) y
   `--m3-bottom-sheet-handle-state-layer: 32px`, y geometría del asa:
   - `inline-size: 48`, `block-size: 36`: el target es 48 de ancho por 36 de
     alto, el mismo alto que el área del kit. Un target de 48 × 48 solo cabe
     solapando 12 con la cabecera, y ese solape robaba clics del título (§7);
   - `place-items: center`: la barra queda a 16 del borde y centrada en el área
     de 36, igual que en el kit;
   - la capa de estado baja de 40 a **32**: una de 40 en un área de 36
     sobresale 2 por el borde superior de la hoja, que recorta con
     `overflow: clip`. Barra, capa y anillo comparten centro (18).
4. `.m3-bottom-sheet__handle + .m3-bottom-sheet__header { padding-block-start: 0 }`:
   con asa delante, el área de 36 ya separa; sin asa se conserva el 12 de antes.
5. `--m3-bottom-sheet-min-block-size`: 196 → **172**, con la aritmética nueva
   (36 + 48 + 32 + 56). Solo actúa en ventanas de menos de ~344 de alto.
6. Comentarios de cabecera y del asa reescritos con las cifras del kit.

### `preview/bottom-sheet.html`

- La nota de la standard dice ahora «área de 36 (16 + 4 + 16)» y «padding de 16
  en cabecera y contenido».
- La nota de 320 dice 16 en vez de 24; la de tema claro separa el asa
  (`outline`) del cierre (`on-surface-variant`).
- Las dos hojas de «Altura expandida» llevan dos párrafos más: al pasar el
  padding en línea de 24 a 16 el texto envuelve en menos líneas y la pareja
  replegada/expandida quedaba con la misma altura (196 y 196). Con el contenido
  largo vuelven a distinguirse (218,39 y 276) y la replegada scrollea.

## 5. Verificación

```powershell
.\tools\ds-probe.ps1 -Page preview/bottom-sheet.html -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\bottom-sheet-kit.js
.\tools\ds-probe.ps1 -Page preview/bottom-sheet.html -Width 320 -Height 800 -Mode json -Local
& "C:\Program Files\nodejs\node.exe" tools\css-audit.js (Resolve-Path design-system).Path
& "C:\Program Files\nodejs\node.exe" tools\motion-audit.js (Resolve-Path design-system).Path
```

- **Consola**: `[]` en 1280 × 900 y en 320 × 800.
- **Desborde**: 0 en el documento, en las 10 hojas y en los 8 `[role=dialog]`
  (`scrollWidth == clientWidth`, `scrollHeight == clientHeight`) en ambas
  anchuras.
- **css-audit**: 42 archivos, 565 definidas / 541 usadas, 0 problemas. Las 2
  «usadas y no definidas» y las 26 «definidas y no usadas» son las de la base;
  `--m3-bottom-sheet-handle-area` queda definida y usada.
- **motion-audit**: 37 archivos, P1 0 · P2 6 · P3 4, idéntico a la base;
  `bottom-sheet.css` no aparece en ningún aviso.

### 1280 × 900 (medido con `bottom-sheet-kit.js`)

| Escenario | Ancho × alto | Asa · y | Cabecera · top / alto | Contenido · top / padding | Título x |
|---|---|---|---|---|---|
| Standard | 640 × 200 | 16 | 36 / 28 | 64 / 16 | 16 |
| Standard `--docked` | 640 × 88 | 16 | — | 36 / 16 | — |
| Modal con lista | 640 × 340 | 16 | 36 / 48 | 84 / 0 (flush) | 16 |
| Modal con formulario | 640 × 320 | 16 | 36 / 48 | 84 / 16 | 16 |
| Modal replegada | 542 × 218,39 | 16 | 36 / 28 | 64 / 16 | 16 |
| Modal `--expanded` | 542 × 276 | 16 | 36 / 28 | 64 / 16 | 16 |
| Modal clara | 640 × 172 | — (sin asa) | 0 / 60 | 60 / 16 | 16 |
| Modal RTL | 640 × 220 | 16 | 36 / 48 | 84 / 16 | 60 (espejo) |

La pareja replegada/expandida conserva el comportamiento: 218,39 con 58 px de
scroll interno y 276 con el contenido entero a la vista. La hoja `--docked`
reproduce el kit al píxel (asa a 16, contenido a 36 con 16 de padding → primer
texto a 52).

### 320 × 800

Las mismas cotas de asa, cabecera y padding; la hoja ocupa el ancho disponible
(272 dentro del escenario, 320 en la capa real) y las alturas cambian con el
contenido: la modal con lista mide 348 (el título envuelve a dos líneas,
cabecera 56), la replegada 218,39 con 218 de scroll y la expandida 386,39 con 50.
Nada desborda. En el escenario «320 px y 200 %» la hoja queda igual y sin asa,
con la cabecera a 12 del borde.

### Ventanas muy bajas

Con 320 × 320 y 320 × 240 la modal mide 172 (el mínimo nuevo): asa visible
arriba, contenido con scroll interno y acciones dentro de la hoja. Con el
mínimo anterior (196) la hoja desbordaba más el margen superior.

### Comportamiento y accesibilidad (sin tocar el behavior)

- **Abrir**: la capa pasa a `--open`, la hoja queda 640 × 450 apoyada al borde
  inferior (bottom = 900), el foco entra en la hoja
  (`document.activeElement` = `.m3-bottom-sheet__handle`), el contenido scrollea
  dentro (310 / 480) y el scroll de la página no se mueve (400 → 400).
- **Alternar altura**: 400 → 620 a 320 × 800 (450 → 620 a 1280 × 900) con el
  spring espacial, sin salirse del borde inferior; el tope de 728 de una ventana
  de 800 no se alcanza porque el contenido natural mide 620 (primer cambio en
  3 ms, asentada a ~490 ms).
- **Esc / scrim / botón de cierre**: los tres cierran y devuelven el foco al
  disparador (`escCloses`, `scrimCloses`, `closeButtonCloses` = true;
  `escFocusBack`, `closeFocusBack` = true). La capa queda `inert` al cerrar.
- **Foco atrapado**: con 11 enfocables en la hoja, `Tab` desde el último vuelve
  al primero.
- **Rol modal**: los 8 diálogos del preview conservan `role="dialog"`,
  `aria-modal="true"`, `tabindex="-1"` y `aria-labelledby` resuelto.
- **Foco en el asa**: el anillo de 48 × 36 se dibuja dentro de la hoja
  (verificado en captura con `:focus-visible` por teclado); no lo recorta el
  `overflow: clip` y queda concéntrico con la barra (centro 18).
- **Contraste del asa**: 3,83:1 en claro y 4,01:1 en oscuro sobre
  `surface-container-low` (antes 5,79:1 y 8,08:1 con `on-surface-variant`).
  Supera el 3:1 de componentes no textuales; el asa es decorativa cuando es un
  `div` y el botón conserva anillo de foco y etiqueta accesible.

## 6. Desviaciones y descartes

1. **Ancho.** El kit es full-width (412 en un lienzo de 480) y no modela
   ventanas grandes. Se conserva el tope de 640 y los 56 de margen lateral por
   encima de 640 porque vienen de la guía de bottom sheets, no del set; el
   preview lo documenta y a 320 × 800 la hoja ocupa todo el ancho.
2. **Target del asa.** El kit dibuja 32 × 4 con 16 de aire a cada lado (36) y no
   dibuja targets. El target es **48 × 36**: 48 de ancho (la barra de 32 más 8 de
   aire a cada lado, como el `DragHandle` de Compose) y 36 de alto, el alto del
   área del kit y el máximo que cabe sin invadir la cabecera. Un target de 48 de
   alto obliga a que 12 de su caja se pinten sobre la cabecera; con el título
   centrado debajo, esa franja se comía el primer renglón (§7). Barra, capa de
   estado (32) y anillo comparten centro a 18. Área efectiva 48 × 36 = 1728 px²,
   por encima de los 24 × 24 de WCAG 2.5.8 y equivalente en uso al círculo de 48
   que resultaba de `border-radius: full`; no cumple los 48 × 48 de la guía de
   Material en el eje vertical, que tampoco caben con la cabecera a 36.
3. **Título.** El kit no tiene fila de título: su cabecera es solo el asa. Se
   conserva `title-large` 22/28 enfatizado y la fila con el cierre. En la modal,
   el cierre de 48 fija la altura de la cabecera y el título (28) se centra en
   ella: arranca a 46 del borde, 10 por debajo del inicio del contenido del kit.
   En la standard, sin cierre, el título arranca exactamente a 36.
4. **Separación título↔cierre.** 8 (el `gap` de la fila) frente al
   `itemSpacing 12` del kit, que separa asa y contenido en un bloque que el kit
   no usa con título. No hay nada comparable en el kit.
5. **Elevación.** El kit usa el nivel 1 del juego nuevo
   (`0 1 3 .30` + `0 4 8 spread 3 .15`); el paquete tiene el nivel 1 anterior
   (`0 1 2 .30` + `0 1 3 spread 1 .15`) en `src/tokens.css`. Es un token global:
   se anota para la campaña de tokens, no se cambia aquí.
6. **Sombra en la modal.** `Modal=True` no declara efecto en el kit. Se conserva
   el nivel 1 porque M3 y Compose lo asignan a la hoja modal y sobre el scrim la
   diferencia es imperceptible; quitarlo no aporta paridad visible y sí cambia
   el aspecto de la hoja cuando el scrim aún está entrando.
7. **Alto y posiciones.** El 50 % de la ventana, el margen superior de 72/56 y
   el scroll interno del contenido son guía, no kit (el kit dibuja 444 fijos
   sobre un lienzo de 480). Se mantienen.
8. **Mínimo de la modal.** Baja de 196 a 172 solo porque la aritmética de la
   cabecera cambió; en cualquier ventana de más de ~344 de alto no se alcanza.
9. **Arrastre.** El kit no modela arrastre (`interactions` vacías). Se conserva
   la alternancia por clic/Enter/Espacio del asa y no se implementa drag, que
   además necesitaría JS nuevo.
10. **Desborde a 200 % de texto.** El documento del preview desborda 124 px por
    el bloque de cabecera de la página (texto de andamiaje, fuera de la hoja),
    igual antes y después del cambio (medido sobre `9154f4f`): no lo introduce
    este commit y no se toca aquí.

## 7. Re-verificación adversaria

Chrome 158.0.8127.89 headless en local (DPR 1, `document.fonts.ready`), 1280 × 900,
320 × 800, 320 × 320 y 320 × 240. `tools/ds-probe.ps1` más una sonda propia por
CDP con clics, `Tab`, `Shift+Tab` y `Esc` reales (`Input.dispatch*`),
`Emulation.setEmulatedMedia` para `forced-colors: active` y
`prefers-reduced-motion: reduce`, y el árbol de `9154f4f` servido aparte para
comparar. El hit-test se hace con `elementFromPoint` píxel a píxel sobre las
cajas de texto reales, no sobre el listado del preview: también con títulos
largos inyectados en la hoja viva.

### 7.1 P2 corregido — el target de 48 × 48 se comía el primer renglón del título

| Comprobación | Antes (59ab95f) | Después |
|---|---|---|
| Caja del asa | 48 × 48, 12 px sobre la cabecera | 48 × 36, 0 px de solape |
| Puntos del título que devuelven el asa | **296 px²** (y 37–48, x 140–179) | **0** de 5 256 muestreados |
| Clic real en el primer renglón (160, 440) | `aria-expanded` → `true` | sin cambio (`false`) |
| Clic real en la barra (160, 418) | — | `aria-expanded` → `true` |
| Barra / capa de estado / anillo | 18 / 24 / 24 (6 px descuadrados) | 18 / 18 / 18 |
| Puntos del cierre que devuelven el asa | 0 | 0 |

El preview no lo delataba porque ningún título suyo cruza el centro: en la hoja
viva a 320, con un título realista de dos líneas («Acciones del cuaderno de
campo compartido»), la cabecera mide 56, el título arranca a 36 y la franja
inferior del target caía justo sobre la primera línea. El asa ahora mide 36 de
alto —el área del kit— así que no hay solape que comprobar: el título empieza
donde termina el asa. El cierre queda fuera del alcance del asa hasta una hoja
de 152 de ancho (el mínimo del preview es 272 dentro del escenario y 320 en la
capa real).

### 7.2 Comprobaciones que se mantienen

- **Kit**: cabecera 36, barra 16, contenido 64 (standard) y 84 (modal),
  `--docked` 36, padding 16 en cabecera, contenido y acciones, título a 16.
  Alturas 200 / 88 / 340 / 320 / 218,39 / 276 / 172 / 220 sin cambios, 58 de
  scroll en la replegada.
- **Texto y bordes**: distancia mínima al borde de la hoja 16 en título,
  contenido y última acción; el `--flush` conserva los 16 de la lista. A 320
  con seis párrafos largos y una palabra de 72 caracteres: hoja 0, contenido 0
  y texto a 16 / 17,27. Con texto al 200 % (raíz 32 px): 0 de desborde en las
  hojas a 1280 y 320; los 124 px del documento son la cabecera del preview y
  son idénticos sobre `9154f4f` (mismos 6 elementos).
- **Alturas**: 320 × 240 y 320 × 320 dan 172 con asa visible, 32 de contenido,
  448 de scroll interno y acciones dentro. A 240 la hoja arranca en 68 frente al
  margen de 72 (4 px dentro del margen, 24 menos que con 196).
- **Modal**: `role="dialog"`, `aria-modal="true"`, `tabindex="-1"`,
  `aria-labelledby` resuelto; foco inicial en el asa y visible; 11 enfocables;
  `Tab` va asa → cierre; 11 `Tab` desde el asa vuelven al asa (trampa); `Esc`,
  cierre y scrim cierran y devuelven el foco al disparador; la capa queda
  `inert` y `aria-hidden` al cerrar; `html` con `overflow: hidden`; contenido
  con scroll interno; hoja a ras del borde inferior. Ningún elemento enfocado
  quedó oculto por el cambio de padding.
- **Alto contraste**: borde 1 px `CanvasText`, fondo `Canvas`, sin sombra,
  barra `CanvasText` (blanco sobre negro), anillo `Highlight`
  (`rgb(26, 235, 255)`), capa de estado desactivada, scrim `CanvasText` al 50 %.
- **Movimiento reducido**: `transition: none` en replegada y expandida; abrir y
  cerrar son inmediatos (a los 40 ms la hoja ya está `display: none` al cerrar).
- **Regresión**: `preview/dialog.html` y `preview/side-sheet.html` dan el mismo
  hash de geometría y estilos que `9154f4f` a 1280 y 320 (253, 295 y 271
  elementos). `css-audit` sigue en 0 problemas y `motion-audit` en P1 0 ·
  P2 6 · P3 4.

### 7.3 Descartados

- «El asa roba clics al cierre»: no, solape 0 entre las dos cajas desde 240.
- «El padding de 16 deja texto pegado»: no, mínimo 16 en las tres zonas.
- «El mínimo de 172 rompe el scroll»: no, scrollea dentro; sí deja el área de
  contenido en solo su padding cuando la ventana baja de ~344, y entonces no se
  ve texto hasta desplazar. Se acepta: es el precio de no invadir el margen
  superior, y el mínimo solo actúa ahí.
- «El 200 % de texto desborda por la hoja»: no; los 124 px son andamiaje del
  preview, idénticos en la base.
- Dos detalles heredados que no toca este commit: el «mínimo» de la modal no es
  un mínimo real (`block-size: min(contenido, replegada)`, la fórmula ya era
  así) y la modal conserva la elevación 1 donde el kit no declara sombra (§6.6).

## 8. Cierre

Cambios en `src/components/bottom-sheet.css` (+43/−17 en `59ab95f`, más el
target de 48 × 36 de la re-verificación) y `preview/bottom-sheet.html`
(+23/−5). Sin cambios de markup del componente, sin behavior, sin tokens
globales. Commits `feat(bottom-sheet): paridad con el Material 3 Design Kit` y
`fix(bottom-sheet): el target del asa deja de robar clics al título`.
