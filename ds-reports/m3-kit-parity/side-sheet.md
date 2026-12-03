# Side sheet — paridad con el Material 3 Design Kit

**Veredicto: paridad alta.** El paquete acertaba en el relleno `surface-container-low`
de la modal, el scrim negro al 32 %, la elevación 0 de la standard, el ancho máximo
400 y el target de 48 con capa de 40 de los iconos, pero se desviaba en **ocho
cosas**: el ancho por defecto (360 frente a 320), la cabecera (72 de alto con 24 al
final y 16 de inicio con navegación, frente a 76 con 12 al final y 4 al inicio), el
hueco icono↔título (12 frente a 0), el título del modal (76 de x frente a 52), el
relleno del contenido por arriba (0 frente a 24), el fondo de la standard
(`surface-container-low` frente a `surface`), su radio (16 interior frente a 0, con
una línea de 1 en el borde interior) y el color del título (`on-surface` frente a
`on-surface-variant`). Se corrigen las ocho cosas; las acciones ya tenían el aire
del kit y la re-verificación adversaria devuelve a 81 el alto que este commit había
dejado en 73 (§8.1). Queda fuera de alcance el peso del título (500 del token
enfatizado frente al 400 del kit) y la sombra de la modal (nivel 1, que el kit no
dibuja), los dos documentados en §6.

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
| Acciones · aire al separador | 16 (12 al target + 4 de la caja) | 16 | 16 ✓ |
| Acciones · aire al borde inferior | 24 (20 al target + 4 de la caja) | 24 | 24 ✓ |
| Acciones · separación | 8 | 8 | idem ✓ |
| Acciones · alto total | 81 (1 + 12 + 48 + 20) | 81 (16 + 40 + 24) | 81 ✓ |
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
8. Las acciones conservan el aire de 16/24 de la base (el que ve el ojo) y el
   mínimo pasa a **80** = 12 + 48 + 20, el target del botón más el aire del kit.
   La revisión adversaria corrige aquí: el commit las había bajado a 12/20, que
   son las medidas del kit **respecto del target de 48**, no de la caja de 40 que
   dibuja el paquete (ver §8).
9. `.m3-side-sheet--standard`: fondo **`surface`**, radio interno **0**, y la línea
   del borde interior como **`inset 1px 0 0 outline-variant`** (token nuevo
   `--m3-side-sheet-divider`, con variante `inset -1px 0 0` en `:dir(rtl)`). Va como
   sombra interior y no como borde porque un borde de 1 desplazaría toda la
   retícula de 24 (medido: el título se iba a 25).
10. Cabecera del archivo: la geometría publicada y el párrafo del ancho se
    reescriben con las cifras del kit; el comentario del radio explica que solo la
    modal redondea y que la standard dibuja ahí su línea.

La re-verificación adversaria (§8) añade tres ajustes sobre este commit: la barra
de acciones vuelve a 16/24 con mínimo de 80, el anillo de foco del `back` se dibuja
dentro del target y desaparece la regla que forzaba el ancho completo por debajo de
400.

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
| Standard con subtítulo | 320 × 542 | `surface` | 0 | 80 / 12·12·16·24 | 24 · `on-surface-variant` | a 12 | 24 / 24 / 24 / 24 | 81, 16 / 24 |
| Standard sin subtítulo | 320 × 382 | `surface` | 0 | **76** / 12·12·16·24 | 24 | a 12 | 24 los cuatro | 81 |
| Modal con lista | 320 × 574 | `surface-container-low` | 16 0 0 16 | 80 / 12·12·16·4 | **52** | a 12 | flush 0 / 8 / 8 / 8 | 81 |
| Standard tema claro | 320 × 382 | `#FEF7FF` | 0 | 80 | 24 | a 12 | 24 los cuatro | — |
| Standard RTL | 320 × 382 | `surface` | 0 | 80 / 12·24·16·12 | 24 (espejo) | a 12 (desde el inicio) | 24 | — |
| Standard 200 % | 320 × 638 | `surface` | 0 | 280 | 24 (44/56 px) | a 12 | 187 + 205 de scroll | 171 |

Línea de la standard: `inset 1px 0 0` (LTR) y `inset -1px 0 0` (RTL), sin alterar
las cajas: el título, el contenido y las acciones caen en la retícula de 24 exacta.
La cabecera mide 76 con el título solo y 80 cuando el subtítulo (extensión del
paquete, el kit no lo tiene) la hace crecer.

### 320 × 800

| Escenario | Ancho × alto | Cabecera | Título x | Contenido | Acciones |
|---|---|---|---|---|---|
| Standard con subtítulo | 270 × 446 | 80 | 24 | 237 (287 de scroll) | 129 (botones envueltos) |
| Modal con lista | **270 = todo el escenario** | 100 | 52 | 265 (79 de scroll) | 81 |
| Tema claro | 230 × 350 | 80 | 24 | 270 | — |
| Standard RTL | 270 × 350 | 80 | 24 (espejo) | 270 | — |
| 200 % | 270 × 638 | 320 | 24 | 147 (365 de scroll) | 171 |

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
6. **Contenido por arriba.** El kit deja la zona segura de 24 del building block
   entre la cabecera y el primer elemento: con la cabecera a 76, el contenido
   arranca a 100. Antes no había relleno propio por arriba y el primer elemento
   caía justo bajo la cabecera (76). Se aplica 24 porque es lo que mide el
   building block; el `--flush` de listas conserva el 0 para no duplicar el
   colchón de la fila (extensión del paquete: el kit no modela listas).
7. **Acciones.** El kit ordena 1 + 12 + 48 + 20 porque sus botones son targets de
   48; la caja visible del paquete mide 40, así que el aire visible de la barra es
   16/24 y el total sigue siendo 81. El commit lo bajó a 73 al leer 12/20 como
   píxeles visibles; la revisión adversaria lo devuelve a 81 (§8.1).
8. **Cabecera de 80 con subtítulo.** El kit no tiene subtítulo; el paquete sí. Con
   el título solo mide **76** exactos. Sin subtítulo el título queda a 22 (centrado en
   el target de 48) frente a los 24 del kit, que empuja el texto 12 con un
   `paddingTop` propio: 2 px de diferencia que no se corrigen porque el paquete
   centra título y subtítulo como bloque.
9. **Ancho en compacta.** El kit dibuja 320 con tope 400 y no modela compacta. La
   revisión adversaria quita la regla que forzaba el ancho completo hasta 400: hacía
   la hoja más ancha que el kit en ese tramo y la encogía 80 px al pasar de 400 a 401
   (§8.2). Por debajo de 320 la hoja encoge con la ventana por el `min(100%, …)`.
10. **Cáscara al 200 %.** La demo sube a 40rem para que la hoja no tenga que
    desplazarse entera. Es andamiaje del preview, no del componente: en una ventana
    real de 800 de alto la hoja ocupa el alto disponible y el contenido scrollea
    dentro.

## 7. Cierre

Cambios de `feat(side-sheet)` en `src/components/side-sheet.css` (+60/−26) y
`preview/side-sheet.html` (+18/−14). La re-verificación adversaria suma +20/−13 y
+3/−2 y va en `fix(side-sheet): acciones, anillo de foco y ancho compacto`. Sin
cambios de markup del componente, sin behavior, sin tokens globales, sin tocar
bottom sheet ni dialog.

Commits `feat(side-sheet): paridad con el Material 3 Design Kit` y
`fix(side-sheet): acciones, anillo de foco y ancho compacto`.

## 8. Re-verificación adversaria

Fecha: 2026-12-02 · sobre `a2f4389`, árbol limpio. Medición con
`tools/ds-probe.ps1` (`side-sheet-kit.js`, `side-sheet-behavior.js`,
`side-sheet-rtl.js`, `sheets-overflow.js`, `side-sheet-adv.js`,
`side-sheet-adv-focus.js` y `page-hash.js`) y `tools/cdp-states.js` con
`:focus-visible` forzado, colores forzados y puntero grueso reales. Los probes
viven fuera del paquete y no entran en el commit.

**Veredicto: paridad alta confirmada, con dos P2 y un P3.** Lo que el informe
afirma se sostiene en la medición —ancho 320 sin franja clicable, standard plana
con línea que no duplica ni se recorta, cabecera 76/52 con cierre a 12, modal con
foco atrapado y `inert`, y cero regresión en bottom sheet y dialog—, pero el
commit se equivocó en la barra de acciones y dejó dos defectos colaterales: con el
relleno de 4 el anillo de foco del `back` se recorta, y la regla de ancho compacto
hace la hoja más ancha que el kit entre 320 y 400. Se corrigen las tres.

### 8.1 P2 · la barra de acciones bajó de 81 a 73

El informe atribuye los 73 a «los botones miden 41». Miden **40** (medido:
`padding-block` 9 y 9 + línea 20 + borde 2); el píxel 41 era el separador. La
cuenta real es 1 + 12 + 40 + 20 = 73.

El kit mide 61 + 20 porque sus botones son targets de **48** y la caja visible de
40 va centrada dentro. El paquete ya cumplía eso con `16/24`: 1 + 16 + 40 + 24 =
**81**, el mismo total y el mismo aire visible que el kit (12 + 4 y 20 + 4). El
commit leyó los 12/20 del kit como si fueran píxeles visibles y bajó la barra 8
px, con dos consecuencias: el botón quedaba 4 px más cerca del separador y 4 del
borde inferior que en el kit, y el contenido ganaba 8 px de alto que no le
corresponden (la hoja es más alta que el contenido que la llena).

Corregido: `--m3-side-sheet-actions-top/bottom` vuelven a **16/24**, con
`--m3-side-sheet-actions-height: 80px` (12 + 48 + 20) como mínimo, que es el target
del botón. Medido 320, 1280 y 200 %: barra **81**, botón de 40 a 17 del borde
superior del separador y 24 del borde inferior de la hoja — idéntico al kit.
El target táctil de 48 ya existía con puntero grueso (`.m3-button::after`,
`inset -4px`, medido `targetH: 48`); en puntero fino la caja es 40 porque así lo
define `button.css` en todo el paquete, y no se toca aquí.

El ritmo de 24 del contenido **no** se rompía con 73: el contenido cierra con sus
24 hasta el separador. Lo que se desviaba era la posición del botón dentro de la
barra y el alto total, no la retícula.

### 8.2 P2 · entre 320 y 400 la hoja era más ancha que el kit

`@media (max-width: 400px) { --m3-side-sheet-width: 100% }` sobrevivía al cambio
de 360 a 320. Con el ancho nuevo el tramo 321–400 no es el del kit: la hoja mide
lo que la ventana (360, 390, 400) en vez de 320, y al pasar de 400 a 401 se encoge
**80 px** de golpe. Medido con la hoja a ventana completa y un título realista:

| Ventana | Antes | Después |
|---|---|---|
| 320 | 320, scrim 0 | 320, scrim 0 |
| 360 | 360, scrim 0 | **320, scrim 40** |
| 390 | 390, scrim 0 | **320, scrim 70** |
| 400 | 400, scrim 0 | **320, scrim 80** |
| 401 | 320, scrim 81 | 320, scrim 81 |

La inversión era visible: el mismo título medía 56 de alto (2 líneas) a 400 y 84
(3 líneas) a 401, con la cabecera saltando 28 px al crecer la ventana 1 px.

Corregido: se quita la regla. `inline-size: min(100%, clamp(256, 320, 400))` ya
hace lo único que hace falta en compacta —por debajo de 320 la hoja encoge con la
ventana— y por encima se queda en los 320 del kit, con franja de scrim clicable
(medido: el píxel a 2 px de la hoja devuelve el scrim, y el clic en esa franja
llega a su listener). A 320 la hoja sigue ocupando todo el ancho, sin franja de
0 px y sin clic atravesado: el píxel pegado al borde interior devuelve la hoja.

### 8.3 P3 · el anillo de foco del `back` se recortaba

El relleno de 4 del kit deja el target del `back` a 4 del borde de la hoja, que
recorta con `overflow-x: clip`. El anillo global (3 + 2) se salía 1 px: medido
antes, el borde exterior del anillo caía a **−1 px** de la hoja y la captura lo
confirmaba (a 1 px por fuera del borde, color del scrim; el anillo solo se veía en
2 de sus 3 px). Es una regresión del commit: con el relleno de 16 anterior no se
recortaba.

Corregido con el mismo criterio que la app bar, donde los iconos también viven a
4 del borde: `.m3-side-sheet__icon-button.m3-side-sheet__back:focus-visible {
outline-offset: -3px }`. Medido: anillo de 3 px dentro del target, a 4 del borde
de la hoja; en colores forzados, 3 px `Highlight` a 5 (el borde de 1 desplaza la
caja). El cierre conserva el anillo exterior (7 px de aire) y el resto de icon
buttons de la hoja no cambian.

### 8.4 Lo que resistió

- **Ancho 320.** Hoja = ventana, scrim 0 visible, `hitAtInteriorEdge: hoja`,
  documento y hoja con desborde 0; el contenido scrollea dentro. A 320 el scrim no
  es alcanzable por definición, y el cierre y el `back` siguen ahí (los dos
  cierran y devuelven el foco).
- **Línea de la standard.** LTR `inset 1px 0 0`, RTL `inset -1px 0 0` y
  `border-inline-*` a 0: no hay borde duplicado en RTL ni en LTR. La línea no la
  tapa el contenido (el contenido es transparente y va a 24; el `--flush` es solo
  de la modal). En colores forzados la sombra se anula (`box-shadow: none`) y
  queda el borde de 1 `CanvasText` en el borde interior, también en RTL.
- **Cabecera.** 76 con el título solo y 80 con subtítulo; título a 24 (sin
  navegación) y 52 (con ella), cierre a 12 del borde final, `back` a 4 del inicial.
  Con un título de 45 caracteres a 320 y con navegación: cabecera 136, título
  208 × 84, sin solape con el cierre ni con el `back`, `scrollWidth` de la
  cabecera 0. Al 200 % (320, navegación y cierre, título de 44 px): cabecera 392,
  título 208 × 280, sin solape, cierre a 12, hoja sin desborde y contenido con
  scroll interno.
- **Modal.** Abrir, trampa de 8 enfocables en los dos sentidos, `Esc`, scrim y
  cierre, `inert` + `aria-hidden` al cerrar, foco de vuelta al disparador y scroll
  bloqueado: igual a 1280, 390 y 320. Al cambiar el ancho la hoja sigue dentro de
  la ventana y ningún enfocable queda recortado. RTL: entra desde `-100 %`, se
  asienta a ras del borde izquierdo, radio `0 16 16 0`, `back` a 4 del derecho,
  cierre a 12 del izquierdo y título a 52.
- **Regresión.** `page-hash.js` sobre `preview/bottom-sheet.html` y
  `preview/dialog.html` da el **mismo hash** que `1e7dfd7` en las cuatro
  combinaciones: bottom sheet `7256d186` (319 elementos) a 1280 y `3700a462` a
  320; dialog `90cae1a2` (255) a 1280 y `0a198b97` a 320. `side-sheet.css` no
  declara ningún selector fuera de `.m3-side-sheet*` (css-audit: 0 selectores en
  varios archivos) y `css-audit` sigue en 42 archivos, 570 definidas / 546 usadas,
  0 problemas; `motion-audit`, P1 0 · P2 6 · P3 4, sin `side-sheet.css` en los
  avisos. Desborde 0 también en las 10 hojas y 11 diálogos de esos previews.

### 8.5 Descartados

- «El hueco 0 pega el título al icono»: no. Con navegación el título arranca a 52;
  los 12 de aire salen del target de 48, como en el kit.
- «La línea se come la retícula o el foco»: no. El título sigue a 24/52, el
  contenido a 24 y las acciones a 24; la sombra interior no participa del layout.
- «La modal de 320 deja una franja de scrim de 0 px que roba clics»: no. A 320 no
  hay franja y el píxel del borde devuelve la hoja; entre 321 y 400 la franja
  existe y el clic en ella llega al scrim, que es la salida táctil que el kit
  dibuja.
- «El 200 % recorta el foco o desborda la hoja»: no. La hoja no desborda (320 ×
  638 con 187 de contenido y 205 de scroll interno; 270 × 638 con 147 y 365); es
  el contenido el que scrollea.
- «El título a 22 en vez de 24»: es real y se mantiene. El paquete centra título y
  subtítulo como bloque y el kit empuja el texto 12 con un `paddingTop` propio;
  forzar 24 con una regla `:has` cambiaría el alto de la cabecera en los títulos de
  dos líneas por 2 px de ganancia (§6.8).
- «La caja del botón de 40 incumple el target de 48»: en puntero grueso el target
  es 48 (`.m3-button::after`, medido); en puntero fino es una decisión de
  `button.css` para todo el paquete, no de la hoja.
- «El `--flush` de la lista rompe la zona segura de 24»: la fila trae 16 y el
  contenido 8, así que el texto cae a 24 y la primera fila empieza donde acaba la
  cabecera. El kit no modela listas dentro de la hoja.
