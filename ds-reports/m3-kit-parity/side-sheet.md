# Side sheet — paridad con el Material 3 Design Kit

**Veredicto: paridad alta.** El paquete acertaba en el relleno `surface-container-low`
de la modal, el scrim negro al 32 %, la elevación 0 de la standard, el ancho máximo
400 y el target de 48 con capa de 40 de los iconos, pero se desviaba en **nueve
cosas**: el ancho por defecto (360 frente a 320), la cabecera (72 de alto con 24 al
final y 16 de inicio con navegación, frente a 76 con 12 al final y 4 al inicio), el
hueco icono↔título (12 frente a 0), el título del modal (76 de x frente a 52), el
relleno del contenido por arriba (0 frente a 24), las acciones (16/24 frente a
12/20), el fondo de la standard (`surface-container-low` frente a `surface`), su
radio (16 interior frente a 0, con una línea de 1 en el borde interior) y el color
del título (`on-surface` frente a `on-surface-variant`). Se corrigen las nueve
cosas; queda fuera de alcance el peso del título (500 del token enfatizado frente
al 400 del kit) y la sombra de la modal (nivel 1, que el kit no dibuja), los dos
documentados en §7.

No se tocó `src/behaviors/side-sheet.js`, ni el scrim, ni el foco atrapado, ni
`inert`: solo se comprobó que siguen funcionando. Las clases públicas
(`--standard`, `--modal`, `.m3-side-sheet-container`, `--open`, `--closing`,
`__scrim`, `__header`, `__heading`, `__title`, `__subtitle`, `__back`,
`__icon-button`, `__content`, `__content--flush`, `__divider`, `__actions`,
`__actions--divided`) se mantienen, y todos los tokens `--m3-side-sheet-*`
anteriores siguen existiendo; los nuevos son `--m3-side-sheet-header-top`,
`--m3-side-sheet-header-bottom`, `--m3-side-sheet-header-end` y
`--m3-side-sheet-divider`.

Fecha: 2026-12-02 · Rama `feat/m3-kit-parity` · Base `1e7dfd7`, árbol limpio.
Fuente: espejo `figma/material3` — página **Sheets** (`55141:14170`), `COMPONENT_SET`
**Side Sheet** (`53198:27851`, 4 variantes), **Building Blocks/Side sheets/Content**
(`57314:35886`, 2 variantes), el `Scrim` de la página (`55412:16962`) y la instancia
`53198:27850` abierta sobre él. Consultas con `figma-local.mjs` (`tree`, `node`,
`var`) leyendo `absoluteBoundingBox`, `padding`, `itemSpacing`, `cornerRadius`,
`clipsContent`, `fills`, `strokes`, `effects`, `opacity` y las variables ligadas.
Medición: `tools/ds-probe.ps1` (Chrome local, `deviceScaleFactor 1`,
`document.fonts.ready`) con `tools/probes/side-sheet-kit.js`,
`side-sheet-behavior.js`, `side-sheet-rtl.js`, `side-sheet-media.js` y
`sheets-overflow.js` (los probes viven en `C:\...\Proyecto predeterminado\tools`,
fuera del repositorio del paquete, así que no entran en el commit).

## 1. Matriz del kit

| Elemento | Nodo | Tamaño | Notas |
|---|---|---|---|
| `Side Sheet` | `53198:27851` | 744 × 755 | Set con **4 variantes**: `Type=Standard\|Modal` × `Show back=False\|True` |
| `Type=Standard, Show back=False` | `53198:27873` | 320 × 700 | Fondo `surface`, radio 0, `clipsContent: false` |
| `Type=Standard, Show back=True` | `53198:27884` | 320 × 700 | Igual, con `Back affordance` delante |
| `Type=Modal, Show back=False` | `53198:27852` | 320 × 700 | Fondo `surface-container-low`, `cornerRadius 16`, `clipsContent: true` |
| `Type=Modal, Show back=True` | `53198:27862` | 320 × 700 | Igual, con navegación |
| `Header` | `53211:27628` / `53198:27885` | 320 × **76** | `padding 12/24/16/12` sin navegación y `12/12/16/4` con ella |
| `Content` (título) | `53211:27629` / `53211:27476` | 236 × 40 / 208 × 40 | `paddingTop 12`; el texto mide 236 × 28 |
| `Headline text` | `53211:27630` | 236 × 28 | Roboto 22/28, `letterSpacing 0`, peso 400, `on-surface-variant` |
| `Close affordance` | `53211:27631` | 48 × 48 | A 12 del borde final |
| `Back affordance` | `53198:27887` | 48 × 48 | A 4 del borde inicial (el icono queda a 16) |
| `Slot` (contenido) | `59251:2417`… | 320 × 543 | El building block deja **24 de zona segura** por los cuatro lados |
| `Actions` | `53198:27878` | 320 × 61 | 1 de línea + 60 de botones |
| `Buttons` | `53198:27880` | 320 × 60 | `padding 12/24/0/24`, `itemSpacing 8`; botones de 63/76 × 48 |
| `Vertical divider` | `53198:27883` | 1 × 701 | Solo en la standard: borde interior, `outline-variant` |
| `Scrim` (instancia) | `55412:16962` | 1548 × 781 | `scrim` al `opacity 0.32` |

El set mide 744 de ancho porque ordena las cuatro variantes en dos columnas; cada
hoja mide **320** con `maxWidth: 400` y no modela ningún ancho máximo dibujado. La
altura de 700 es la del lienzo del componente (76 + 543 + 61 + 20), no una altura
de producto.

### Colores resueltos contra las variables

| Uso | Variable | Claro | Rol |
|---|---|---|---|
| Fondo standard | `54778:426` | `#FEF7FF` | `surface` (la misma que usan las tarjetas y las pestañas del kit) |
| Fondo modal | `54778:452` | `#F7F2FA` | `surface-container-low` (la misma que bottom sheet, menú y navigation drawer) |
| Línea interior de la standard | `54778:431` | `#CAC4D0` | `outline-variant` |
| Título | `54778:429` | `#49454F` | `on-surface-variant` |
| Scrim | `54778:433` (0.32) | `#000000` | `scrim` |

Que la standard use `surface` y la modal `surface-container-low` es del kit, no una
lectura forzada: son dos variables distintas y la primera coincide con la que el kit
liga a tarjetas y pestañas.

### Elevación

Ninguna de las dos variantes declara `effects` ni estilo de efecto. La modal se
apoya sobre el `Scrim` y el kit no le dibuja sombra. El paquete conserva el nivel 1
en la modal (§7.3), como ya hizo bottom sheet.

## 2. Anatomía del kit, en dp

```
   0
  12  padding del Header
  48  target del cierre (icono 24, capa 40)     título 12 más abajo, 24 desde arriba
  16  padding del Header
  76  → empieza el contenido
  24  zona segura del building block
 495  contenido
  24  zona segura
 543  → empieza la línea de acciones
   1  línea
  12  padding de los botones
  48  target de los botones (40 de caja)
  20  aire inferior de la hoja
 700
```

- Cabecera = **76** = 12 + 48 + 16. Sin navegación el título arranca a 24 y acaba a
  248 (236 de ancho); con navegación, a 52 y acaba a 260 (208).
- El hueco icono↔título del kit es **0**: los 12 de aire salen del propio target de
  48 (12 a cada lado del icono de 24).
- Contenido con **24** por los cuatro lados.
- Acciones: 12 arriba, 8 entre botones, 20 debajo (el `paddingBottom: 20` es de la
  hoja, no del bloque de botones).

## 3. Diferencias encontradas

| Medida | Kit | Antes | Después |
|---|---|---|---|
| Ancho por defecto | 320 | **360** | 320 ✓ |
| Ancho máximo | 400 | 400 | 400 ✓ |
| Fondo standard | `surface` | **`surface-container-low`** | `surface` ✓ |
| Radio standard | 0 | **16 en el borde interior** | 0 ✓ |
| Línea de la standard | 1 px `outline-variant` en el borde interior | **no existe** | 1 px ✓ |
| Fondo modal | `surface-container-low` | idem | idem ✓ |
| Radio modal | 16 | 16 en el borde interior | idem ✓ |
| Cabecera · alto (solo título) | 76 | **72** | 76 ✓ |
| Cabecera · padding en bloque | 12 / 16 | **12 / 12** | 12 / 16 ✓ |
| Cabecera · padding al final | 12 | **24** | 12 ✓ |
| Cabecera · padding al inicio con navegación | 4 | **16** | 4 ✓ |
| Hueco icono ↔ título | 0 | **12** | 0 ✓ |
| Título · x | 24 (52 con navegación) | 24 / **76** | 24 / 52 ✓ |
| Título · color | `on-surface-variant` | **`on-surface`** | `on-surface-variant` ✓ |
| Título · tamaño / interlínea | 22 / 28 | 22 / 28 | idem ✓ |
| Título · peso | 400 | 500 | 500 (§7.4) |
| Contenido · padding | 24 los cuatro lados | **0 / 24 / 24 / 24** | 24 ✓ |
| Acciones · arriba | 12 | **16** | 12 ✓ |
| Acciones · abajo | 20 | **24** | 20 ✓ |
| Acciones · separación | 8 | 8 | idem ✓ |
| Acciones · alto total | 80 (12 + 48 + 20) | **81** (16 + 41 + 24) | 73 (12 + 41 + 20) |
| Elevación standard | ninguna | nivel 0 | nivel 0 ✓ |
| Elevación modal | ninguna | nivel 1 | nivel 1 (§7.3) |
| Scrim | negro 32 % | negro 32 % | idem ✓ |

## 4. Cambios

### `src/components/side-sheet.css`

1. `--m3-side-sheet-width`: 360 → **320** (kit). Se conservan el mínimo 256 y el
   tope 400: el kit solo publica 320 con `maxWidth 400`.
2. `--m3-side-sheet-padding-with-icon`: 16 → **4**. Con el target de 48 el icono
   queda a 16 del borde, que es lo que mide el kit; antes quedaba a 28.
3. Nuevos `--m3-side-sheet-header-top: 12`, `--m3-side-sheet-header-bottom: 16` y
   `--m3-side-sheet-header-end: 12`; la cabecera pasa de `padding: 12 24` a
   `padding-block: 12 16` + `padding-inline: 24 12` (4 al inicio con navegación) y
   su `min-block-size` se calcula como 12 + 48 + 16 = **76**.
4. `gap: 12` → `gap: 12 0` en la cabecera: el hueco horizontal con el icono es 0
   como en el kit y el aire lo aporta el target. El título del modal pasa de 76 a
   **52** de x; el ancho del bloque de título coincide con el kit (236 / 208).
5. `.m3-side-sheet__title`: color `on-surface` → **`on-surface-variant`**, el rol de
   la variable `54778:429`.
6. `.m3-side-sheet__content`: `padding-block: 0 24` + `padding-inline: 24` →
   **`padding: 24`**, la zona segura del building block de contenido.
7. `.m3-side-sheet__content--flush`: `padding: 0 8 8` explícito. La lista conserva
   su geometría (fila a 24 del borde, primera fila pegada a la cabecera) porque el
   kit no modela listas dentro de la hoja y las filas traen su propio colchón.
8. `--m3-side-sheet-actions-top`: 16 → **12** y `--m3-side-sheet-actions-bottom`:
   24 → **20**; `--m3-side-sheet-actions-height` sigue en 72 (12 + 40 + 20) como
   mínimo.
9. `.m3-side-sheet--standard`: fondo **`surface`**, radio interno **0**, y la línea
   del borde interior como **`inset 1px 0 0 outline-variant`** (token nuevo
   `--m3-side-sheet-divider`, con variante `inset -1px 0 0` en `:dir(rtl)`). Va como
   sombra interior y no como borde porque un borde de 1 desplazaría toda la
   retícula de 24 (medido: el título se iba a 25).
10. Cabecera del archivo: la geometría publicada y el párrafo del ancho se
    reescriben con las cifras del kit; el comentario del radio explica que solo la
    modal redondea y que la standard dibuja ahí su línea.

No se toca el movimiento, el scrim, los icon buttons, el alto contraste ni
movimiento reducido.

### `preview/side-sheet.html`

- Standard permanente: la nota dice 320 (no 360), `surface`, línea de 1 sin radio ni
  sombra, cabecera 24/12/16 y contenido 24. Se corrige de paso la frase que decía
  «La cabecera no lleva cierre» y luego lo daba por obligatorio.
- Modal con lista: se añade el radio de 16 del borde interior y se mantiene
  `surface-container-low` + elevación 1.
- Tema claro: «la hoja standard no lleva radio; la línea de 1 separa».
- RTL: «la línea del borde interior pasa al lado derecho» en vez de «las esquinas
  redondeadas».
- Texto al 200 %: la nota dice 320 y la cáscara sube de 30 a **40rem** con el
  comentario de la aritmética (cabecera 280 con la hoja a 320 y 376 a 270, acciones
  163): sin ese alto la hoja entera tenía que desplazarse (13 px a 1280 × 900 y 109
  a 320 × 800 con el relleno nuevo) y el criterio de desborde no se cumplía.

## 5. Verificación

```powershell
.\tools\ds-probe.ps1 -Page preview/side-sheet.html -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\side-sheet-kit.js
.\tools\ds-probe.ps1 -Page preview/side-sheet.html -Width 320 -Height 800 -Mode json -Local
& "C:\Program Files\nodejs\node.exe" tools\css-audit.js (Resolve-Path design-system).Path
& "C:\Program Files\nodejs\node.exe" tools\motion-audit.js (Resolve-Path design-system).Path
```

- **Consola**: `[]` en 1280 × 900 y en 320 × 800.
- **Desborde**: 0 en las 8 hojas y en los 8 `[role=dialog]`
  (`scrollWidth == clientWidth`, `scrollHeight == clientHeight`) en ambas anchuras,
  y 0 en el documento. También 0 en `preview/bottom-sheet.html` (10 hojas) y
  `preview/dialog.html` (11 diálogos) a 1280 y 320, sin regresión.
- **css-audit**: 42 archivos, 570 definidas / 546 usadas, **0 problemas**. Las 2
  «usadas y no definidas» y las 26 «definidas y no usadas» son de la base; los cuatro
  tokens nuevos quedan definidos y usados.
- **motion-audit**: 37 archivos, P1 0 · P2 6 · P3 4, idéntico a la base;
  `side-sheet.css` no aparece en ningún aviso.

### 1280 × 900

| Escenario | Ancho × alto | Bg | Radio | Cabecera (alto / padding) | Título x · color | Cierre | Contenido | Acciones |
|---|---|---|---|---|---|---|---|---|
| Standard con subtítulo | 320 × 542 | `surface` | 0 | 80 / 12·12·16·24 | 24 · `on-surface-variant` | a 12 | 24 / 24 / 24 / 24 | 73, 12 / 20 |
| Standard sin subtítulo | 320 × 382 | `surface` | 0 | **76** / 12·12·16·24 | 24 | a 12 | 24 los cuatro | 73 |
| Modal con lista | 320 × 574 | `surface-container-low` | 16 0 0 16 | 80 / 12·12·16·4 | **52** | a 12 | flush 0 / 8 / 8 / 8 | 73 |
| Standard tema claro | 320 × 382 | `#FEF7FF` | 0 | 80 | 24 | a 12 | 24 los cuatro | — |
| Standard RTL | 320 × 382 | `surface` | 0 | 80 / 12·24·16·12 | 24 (espejo) | a 12 (desde el inicio) | 24 | — |
| Standard 200 % | 320 × 638 | `surface` | 0 | 280 | 24 (44/56 px) | a 12 | 195 + 197 de scroll | 163 |

Línea de la standard: `inset 1px 0 0` (LTR) y `inset -1px 0 0` (RTL), sin alterar
las cajas: el título, el contenido y las acciones caen en la retícula de 24 exacta.
La cabecera mide 76 con el título solo y 80 cuando el subtítulo (extensión del
paquete, el kit no lo tiene) la hace crecer.

### 320 × 800

| Escenario | Ancho × alto | Cabecera | Título x | Contenido | Acciones |
|---|---|---|---|---|---|
| Standard con subtítulo | 270 × 446 | 100 | 24 | 225 (299 de scroll) | 121 (botones envueltos) |
| Modal con lista | **270 = todo el escenario** | 100 | 52 | 273 (71 de scroll) | 73 |
| Tema claro | 230 × 350 | 100 | 24 | 250 | — |
| Standard RTL | 270 × 350 | 80 | 24 (espejo) | 270 | — |
| 200 % | 270 × 638 | 376 | 24 | 99 (413 de scroll) | 163 |

En compacta la modal ocupa el ancho del escenario (270 dentro de la cáscara) y
conserva el radio de 16 en el borde interior; la standard se queda en el ancho
disponible. Nada desborda.

### Comportamiento y accesibilidad (sin tocar el behavior)

- **Abrir**: la capa pasa a `--open`, la hoja entra desde el 100 % de su ancho y se
  asienta a ras del borde; el foco entra en el primer enfocable (`Volver a la
  bandeja`) y el scroll de la página queda bloqueado (`html { overflow: hidden }`).
- **Trampa de foco**: con 8 enfocables, `Tab` desde el último vuelve al primero y
  `Shift+Tab` desde el primero vuelve al último.
- **Esc / scrim / botón de cierre**: los tres cierran y devuelven el foco al
  disparador (medido con eventos reales sobre el DOM).
- **`inert`**: al cargar la capa está `inert` + `aria-hidden="true"` con
  `display: none`; tras la salida (520 ms) vuelve al mismo estado.
- **Rol**: `role="dialog"`, `aria-modal="true"`, `tabindex="-1"` y
  `aria-labelledby` resuelto («Nuevo mensaje») tanto en LTR como en RTL.
- **RTL al abrir**: arranca en `translate: -100%`, a mitad de camino va por
  `-71 %` y se asienta en `0px` pegada al borde izquierdo del contenedor
  (`gapFromContainerLeft: 0`), con el radio en `0 16 16 0`, el `back` a 4 del borde
  derecho, el cierre a 12 del izquierdo y el título a 52 del derecho.
- **Alto contraste**: fondo `Canvas`, borde de 1 `CanvasText` en el borde interior
  (sustituye a la línea), sin sombra, título `CanvasText`, scrim `CanvasText` al
  50 % y cada icon button con borde y glifo `ButtonText`.
- **Movimiento reducido**: `transition: none` y `translate: none` en la modal; abre
  y cierra sin deslizamiento.

### Contraste

| Elemento | Claro | Oscuro |
|---|---|---|
| Título sobre la hoja | 6,10:1 | 8,43:1 |
| Contenido | 6,10:1 | 8,43:1 |
| Línea de la standard | 2,02:1 | 2,10:1 |

El título baja de `on-surface` a `on-surface-variant` (lo pide el kit) y sigue por
encima de 4,5:1. La línea es decorativa, del mismo rol y grosor que
`m3-divider--vertical` (`outline-variant`), no un control: no le aplica el 3:1 de
componentes de 1.4.11 y no es la única señal de la hoja (el contenido empieza con
su propio ritmo y, en la modal, hay además scrim y sombra).

## 6. Desviaciones y descartes

1. **Ancho.** El kit dibuja 320 con `maxWidth 400`; se adopta 320 y se conserva el
   mínimo 256 del rango de trabajo de M3, que el kit no modela. Un consumidor puede
   pedir 400 sin tocar el componente.
2. **Radio de la modal.** El kit redondea 16 en las cuatro esquinas porque dibuja la
   hoja suelta sobre el lienzo; en producto la hoja va pegada al borde de la ventana
   y solo puede redondear el lado interior. Se mantiene 16 ahí (y 0 en el de
   anclaje), igual que hacía el paquete.
3. **Sombra de la modal.** El kit no declara `effects` en ninguna variante. Se
   conserva el nivel 1 porque M3 y Compose lo asignan a la hoja modal y sobre el
   scrim la diferencia es imperceptible; mismo criterio que bottom sheet (§6.6 de su
   informe). La standard se queda en nivel 0, como el kit.
4. **Peso del título.** El kit usa Roboto 400; el paquete usa el token
   `emphasized-title-large-weight` (500) en todos los títulos de contenedor. Se
   mantiene el token: es la voz tipográfica del sistema y cambiarlo aquí abriría una
   divergencia con bottom sheet y dialog. Tamaño (22), interlínea (28) y tracking
   (0) coinciden.
5. **Línea de la standard como sombra interior.** `border-inline-start` también
   daría una línea de 1 `outline-variant`, pero con `box-sizing: border-box` desplaza
   1 px el contenido: el título caía a 25 y el bloque de título a 235/207. La sombra
   interior pinta la línea sin tocar la retícula. En alto contraste el borde de
   `CanvasText` que ya existía la sustituye.
6. **Contenido por arriba.** El kit separa la zona segura 24 de la cabecera, así que
   el primer elemento del contenido queda a 40 del bloque de título. Antes el
   contenido arrancaba a 0 (16 del bloque). Se aplica 24 porque es lo que mide el
   building block; el `--flush` de listas conserva el 0 para no duplicar el colchón
   de la fila (extensión del paquete: el kit no modela listas).
7. **Acciones de 73 y no 80.** El kit mide 60 + 20 porque sus botones son targets de
   48; los del paquete miden 41 de caja. Los 12 de arriba, los 8 de separación y los
   20 de abajo son los del kit; el bloque solo es 7 más bajo.
8. **Cabecera de 80 con subtítulo.** El kit no tiene subtítulo; el paquete sí. Con
   el título solo mide **76** exactos. Sin subtítulo el título queda a 22 (centrado en
   el target de 48) frente a los 24 del kit, que empuja el texto 12 con un
   `paddingTop` propio: 2 px de diferencia que no se corrigen porque el paquete
   centra título y subtítulo como bloque.
9. **Ancho en compacta.** Por debajo de 400 la modal sigue ocupando todo el ancho.
   El kit no modela compacta; se conserva la regla existente.
10. **Cáscara al 200 %.** La demo sube a 40rem para que la hoja no tenga que
    desplazarse entera. Es andamiaje del preview, no del componente: en una ventana
    real de 800 de alto la hoja ocupa el alto disponible y el contenido scrollea
    dentro.

## 7. Cierre

Cambios en `src/components/side-sheet.css` (+60/−26) y `preview/side-sheet.html`
(+18/−14). Sin cambios de markup del componente, sin behavior, sin tokens globales,
sin tocar bottom sheet ni dialog.

Commit `feat(side-sheet): paridad con el Material 3 Design Kit`.
