# Bottom sheet — paridad con el Material 3 Design Kit

**Veredicto: paridad alta.** El paquete acertaba en el radio (28 solo arriba), el
relleno `surface-container-low`, el ancho completo, el scrim negro al 32 %, la
elevación 1 de la hoja standard y la barra de 32 × 4, pero se desviaba en **tres
medidas del kit y un color**: el borde superior al asa era 22 en vez de 16, la
cabecera arrancaba a 48 en vez de 36, el padding en línea era 24 en vez de 16
(cabecera, contenido, acciones y posición del título) y el asa usaba
`on-surface-variant` en vez de `outline` (`#79747E` en claro). Se corrigen las
cuatro cosas; el target accesible de 48 × 48 del asa se conserva y se resuelve
sin cambiar el contrato del marcado.

No se tocó `src/behaviors/bottom-sheet.js`, ni el scrim, ni el foco atrapado, ni
la alternancia de altura: solo se comprobó que siguen funcionando. Las clases
públicas (`--standard`, `--docked`, `--modal`, `--expanded`,
`.m3-bottom-sheet-container`, `__scrim`, `__handle`, `__handle-bar`, `__header`,
`__headline`, `__close`, `__content`, `__content--flush`, `__actions`) y los
tokens `--m3-bottom-sheet-*` se mantienen; el único token nuevo es
`--m3-bottom-sheet-handle-area`.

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
| Área del asa | 36 (16 + 4 + 16) | **48** (22 + 4 + 22) | 36 en flujo, target 48 ✓ |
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
3. Nuevo `--m3-bottom-sheet-handle-area: 36px` y geometría del asa:
   - `place-items: start center` (la barra va arriba del target, no centrada);
   - `padding-block-start: calc((área − alto de la barra) / 2)` = **16**;
   - `margin-block-end: calc(área − target)` = **−12**, para que el target de 48
     no sume alto: el flujo del asa mide 36 y el hueco bajo la barra vuelve a
     ser 16.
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

Mismas medidas; la hoja ocupa el ancho disponible (272 dentro del escenario,
320 en la capa real), el título de la modal con lista envuelve a dos líneas
(cabecera 56) y nada desborda. En el escenario «320 px y 200 %» la hoja queda
igual y sin asa, con la cabecera a 12 del borde.

### Ventanas muy bajas

Con 320 × 320 y 320 × 240 la modal mide 172 (el mínimo nuevo): asa visible
arriba, contenido con scroll interno y acciones dentro de la hoja. Con el
mínimo anterior (196) la hoja desbordaba más el margen superior.

### Comportamiento y accesibilidad (sin tocar el behavior)

- **Abrir**: la capa pasa a `--open`, la hoja queda 640 × 450 apoyada al borde
  inferior (bottom = 900), el foco entra en la hoja
  (`document.activeElement` = `.m3-bottom-sheet__handle`), el contenido scrollea
  dentro (310 / 480) y el scroll de la página no se mueve (400 → 400).
- **Alternar altura**: 400 → 728 con el spring espacial (primer cambio en 3 ms,
  asentada a ~490 ms) y sin salirse del borde inferior.
- **Esc / scrim / botón de cierre**: los tres cierran y devuelven el foco al
  disparador (`escCloses`, `scrimCloses`, `closeButtonCloses` = true;
  `escFocusBack`, `closeFocusBack` = true). La capa queda `inert` al cerrar.
- **Foco atrapado**: con 11 enfocables en la hoja, `Tab` desde el último vuelve
  al primero.
- **Rol modal**: los 8 diálogos del preview conservan `role="dialog"`,
  `aria-modal="true"`, `tabindex="-1"` y `aria-labelledby` resuelto.
- **Foco en el asa**: el anillo de 48 se dibuja dentro de la hoja (verificado
  en captura con `:focus-visible` forzado); no lo recorta el `overflow: clip`.
- **Contraste del asa**: 3,83:1 en claro y 4,01:1 en oscuro sobre
  `surface-container-low` (antes 8,08:1 con `on-surface-variant`). Supera el
  3:1 de componentes no textuales; el asa es decorativa cuando es un `div` y el
  botón conserva anillo de foco y etiqueta accesible.

## 6. Desviaciones y descartes

1. **Ancho.** El kit es full-width (412 en un lienzo de 480) y no modela
   ventanas grandes. Se conserva el tope de 640 y los 56 de margen lateral por
   encima de 640 porque vienen de la guía de bottom sheets, no del set; el
   preview lo documenta y a 320 × 800 la hoja ocupa todo el ancho.
2. **Target del asa.** El kit dibuja 32 × 4 con 16 de aire a cada lado (36) y no
   dibuja targets. El paquete mantiene el target de 48 × 48 (`DragHandle` de
   Compose: 22 + 4 + 22) porque es el que ya declaraba y el que necesita el
   botón que alterna la altura. La barra se coloca a 16 del borde —como el kit—
   y los 12 de target sobrantes se solapan con la cabecera (transparente) en vez
   de sumar alto. Efecto lateral asumido: la capa de estado de 40 y el anillo de
   foco siguen centrados en el target, así que la barra queda 6 px por encima de
   su centro; el target completo (48 × 48) sigue siendo clicable y el anillo no
   se recorta.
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

## 7. Cierre

Cambios en `src/components/bottom-sheet.css` (+43/−17) y
`preview/bottom-sheet.html` (+23/−5). Sin cambios de markup del componente, sin
behavior, sin tokens globales. Commit `feat(bottom-sheet): paridad con el
Material 3 Design Kit`.
