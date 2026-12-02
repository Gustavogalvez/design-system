# Split button — paridad con el Material 3 Design Kit

**Veredicto: paridad alta.** El paquete cubría **dos** de las **cinco** tallas del
kit y había tomado como fijas la flecha (48×40, icono 22) y la forma de los
estados. Se corrigen la escala completa (XSmall 32 → XLarge 136), el ancho y el
icono de la flecha por talla, el radio interior en reposo y en hover/pulsado, el
morfismo del borde al pulsar (el kit **no** toca el exterior), la capa del
pulsado (8 %, no 10 %), el borde `outlined` (`outline-variant`, no `outline`),
los colores del deshabilitado (`on-surface` 10/38 en las cuatro variantes, no el
rol de cada una) y el estado **Selected** de la flecha, que el paquete no tenía.
Queda una desviación consciente: el anillo de foco sigue siendo interior.

No se tocó `button.css`, `menu.css` ni ningún behavior. La clase pública y el
contrato de markup se conservan: se **añaden** los atajos de talla que leen la
mitad principal con `:has()`, `role="group"` en el contenedor y
`aria-pressed` para la flecha seleccionada. `aria-haspopup`,
`aria-expanded` y `aria-label` siguen igual.

Fecha: 2026-12-02 · Rama `feat/m3-kit-parity` · Base `08ddbe5`, árbol limpio.
Fuente: espejo `figma/material3` — página **Buttons** (`55141:14168`),
`COMPONENT_SET` **Split button** (`57994:15751`), 180 variantes. Consultas con
`figma-local.mjs` (`tree`, `node`) y lectura del JSON de cada nodo (fills,
`strokes`, `rectangleCornerRadii`, `itemSpacing`, `padding`, `effects`,
`opacity`), con los alias resueltos contra `variables.json`.
Medición: `tools/ds-probe.ps1` + `tools/probes/split-button-kit.js` (Chrome
local, `deviceScaleFactor 1`, fuentes cargadas) y estados reales con
`tools/cdp-states.js` + `tools/probes/split-button-states.js`
(`CSS.forcePseudoState` en las cinco tallas, ratón y foco reales, colores
forzados, puntero grueso y árbol de accesibilidad).

## 1. Matriz del kit

`Split button` (`57994:15751`) tiene **180 variantes**, no el producto completo
de sus ejes: el kit dibuja una rejilla diagonal (un estado por mitad a la vez).

| Propiedad | Valores |
|---|---|
| `Size` | XSmall · Small · Medium · Large · XLarge |
| `Color` | Filled · Tonal · Elevated · Outlined |
| `Leading state` | Enabled · Hovered · Focused · Pressed · Disabled |
| `Trailing state` | Enabled · Hovered · Focused · Pressed · Selected · Disabled |
| Variantes | 5 × 4 × **9** = 180 |

Los nueve pares que existen por talla y color: `Enabled/Enabled`,
`Enabled/{Hovered, Focused, Pressed, Selected}`, `Disabled/Disabled`,
`{Hovered, Focused, Pressed}/Enabled`. No hay, por ejemplo,
`Hovered/Hovered` ni `Enabled/Disabled`: las mitades se dibujan de una en una.

El paquete expresa cada mitad como un `<button>` independiente, así que puede
combinar cualquier par: `:hover`, `:active` y `:focus-visible` son de cada mitad
y el estado seleccionado de la flecha va por atributo.

## 2. Anatomía del kit, en dp

Auto-layout del `COMPONENT` (hijo `Leading button` / `Trailing button`) leído en
las cinco tallas con `Color=Filled, Leading state=Enabled, Trailing state=Enabled`:

| Talla | Nodo (leading/trailing) | Alto | Padding principal (ini/fin) | Flecha ancho × alto | Icono flecha | Desfase del icono |
|---|---|---:|---:|---:|---:|---:|
| XSmall | `57994:15753` / `57994:15757` | 32 | 12 / 10 | 48 × 32 | 22 | −1 |
| Small | `57994:16185` / `57994:16189` | 40 | 16 / 12 | 48 × 40 | 22 | −1 |
| Medium | `57994:15861` / `57994:15865` | 56 | 24 / 24 | 56 × 56 | 26 | −2 |
| Large | `57994:15969` / `57994:15973` | 96 | 48 / 48 | 96 × 96 | 38 | −3 |
| XLarge | `57994:16077` / `57994:16081` | 136 | 64 / 64 | 136 × 136 | 50 | −6 |

`itemSpacing` **2** en las cinco tallas; el frame del componente mide
`max(48, alto)` de alto (48 en XSmall y Small, la altura visible de Medium en
adelante), que es el target que el paquete resuelve con `::after`.

Radios por talla (esquina exterior = media altura; interior la que da al hueco):

| Talla | Exterior | Interior en reposo | Interior en hover / pulsado | Nodo |
|---|---:|---:|---:|---|
| XSmall | 16 | **4** | **8** | `57994:15752`, `57994:16292`, `57994:15784` |
| Small | 20 | **4** | **12** | `57994:16184`, `57994:16420`, `57994:16216` |
| Medium | 28 | **4** | **12** | `57994:15860`, `57994:16324`, `57994:15892` |
| Large | 48 | **8** | **20** | `57994:15968`, `57994:16356`, `57994:16000` |
| XLarge | 68 | **12** | **20** | `57994:16076`, `57994:16388`, `57994:16108` |

El par interior sale de la escala de formas: 4 = `corner-extra-small`, 8 =
`corner-small`, 12 = `corner-medium`, 20 = `corner-large-increased`.

Colores por variante (`Color`, `Enabled/Enabled`; los nodos son los de Small):

| Color | Contenedor (las dos mitades) | Tinta | Borde | Nodo |
|---|---|---|---|---|
| Filled | `primary` `#6750A4` | `on-primary` `#FFFFFF` | — | `57994:16184` |
| Tonal | `secondary-container` `#E8DEF8` | `on-secondary-container` `#4A4459` | — | `57994:16192` |
| Elevated | `surface-container-low` `#F7F2FA` | `primary` `#6750A4` | — | `57994:16208` |
| Outlined | transparente | `on-surface-variant` `#49454F` | **`outline-variant` `#CAC4D0`, 1 dp `INSIDE`** | `57994:16200` |

El borde outlined mide **1 dp en las cinco tallas** (`strokeWeight` 1, también en
Large y XLarge, donde `.m3-button--lg/--xl` publican 2). Las cuatro variantes
comparten el mismo par de colores en las dos mitades: no hay un segundo juego
para la flecha.

Deshabilitado (`57994:16760`, `57994:16768`, `57994:16784`, `57994:16776`): las
cuatro variantes colapsan a contenedor `on-surface` al **10 %** y contenido
`on-surface` al **38 %** (el frame `State-layer` lleva `opacity 0.38` y contiene
icono y etiqueta). El outlined deshabilitado conserva un borde de 1 dp
`on-surface` al 10 %.

Elevación: las variantes del **split** no llevan `effects` en ningún estado. El
botón elevado del mismo kit sí (`level1` en todas las variantes de Small), así
que se conserva la sombra del paquete como desviación razonada (§7).

## 3. Estados de la flecha

Leídos de `Trailing state` en Small (mismo patrón en las cinco tallas):

| Estado | Radios (exterior/interior) | Capa | Nodo |
|---|---|---|---|
| Enabled | 20 / 4 | — | `57994:16184` |
| Hovered | 20 / **12** | 8 % (`white` sobre filled) | `57994:16420` |
| Focused | 20 / 4 + **anillo exterior** | — | `57994:16596` |
| Pressed | 20 / **12** | 8 % + ripple 10 % | `57994:16216` |
| **Selected** | **20 / 20** (pastilla) | **10 %** | `57994:16256` |
| Disabled | 20 / 4 | — | `57994:16760` |

- **Hover y pulsado son idénticos en forma y capa.** El kit publica
  `hovered.inner.corner.size` = `pressed.inner.corner.size` y pinta la capa con
  `Opacity-08` en los dos; el 10 % que aparece al pulsar es el *ripple*
  transitorio (`VECTOR Ripple`, `Opacity-10`), no la capa de estado.
- **El exterior no se mueve al pulsar**: en las cinco tallas el radio exterior
  sigue en la media altura.
- **Selected** sube los **cuatro** radios a la media altura (la flecha queda como
  cápsula), centra el glifo (el `state-layer` pasa de 13/17 a 15/15) y pinta al
  10 %.
- **Foco**: instancia `Focus indicator` de 52×44 en Small (caja + 4), radio
  interior 6 y exterior 22 (radio de la mitad + 2), trazo `secondary` de 3
  `OUTSIDE`. En pulsado el radio interior sube a 14; en Selected, a 22.
- La mitad principal usa su propia tabla: al hacer hover o pulsar cambia solo
  `border-start-end` / `border-end-end` al valor de la fila correspondiente.

## 4. Diferencias encontradas

| # | Diferencia | Antes en el paquete | Kit | Severidad |
|---|---|---|---|---|
| 1 | Tallas | solo 40 y 32 (`--sm`) | 32 · 40 · 56 · 96 · 136 | P1 |
| 2 | Ancho de la flecha | 48 fijo | 48 · 48 · 56 · 96 · 136 | P1 |
| 3 | Icono de la flecha | 22 fijo | 22 · 22 · 26 · 38 · 50 | P2 |
| 4 | Desfase óptico del glifo | −1 fijo | −1 · −1 · −2 · −3 · −6 | P3 |
| 5 | Radio interior en reposo | 4 fijo | 4 · 4 · 4 · 8 · 12 | P2 |
| 6 | Radio interior en hover/pulsado | 12 fijo | 8 · 12 · 12 · 20 · 20 | P2 |
| 7 | Radio exterior al pulsar | bajaba a 8 | se queda en la media altura | P2 |
| 8 | Capa del pulsado | 10 % (`--state-pressed`) | 8 % | P2 |
| 9 | Borde outlined | `outline` | `outline-variant` | P2 |
| 10 | Deshabilitado | 10 % del rol de cada variante + 38 % de su tinta | `on-surface` 10 % / 38 % en las cuatro | P2 |
| 11 | Borde outlined deshabilitado | `outline` al 12 % | `on-surface` al 10 % | P3 |
| 12 | Sombra de filled/tonal | `level1` en hover, `level0` al pulsar | ninguna | P2 |
| 13 | Sombra del elevado en hover | subía a `level2` | fija (`level1/2/3` por talla, como `.m3-button`) | P2 |
| 14 | Estado **Selected** de la flecha | no existía | pastilla + capa al 10 % | P2 |
| 15 | Simulación del preview | hover con interior 8 y pulsado con exterior 8 | 12 y exterior intacto | P3 (contrato del preview) |

Lo que ya estaba bien y no se tocó: la parte principal reusa `.m3-button` (sin
duplicar reglas), el hueco de 2 dp, la media altura como radio exterior, el
padding de la principal en XSmall y Small (12/10 y 16/12), el target de 48 con
`::after`, el anclaje del menú a la flecha, la capa de estado con `currentColor`,
el giro de 180° al abrir, el espejo en RTL y el bloque de colores forzados.

## 5. Cambios

Solo `src/components/split-button.css` y `preview/split-button.html`.

- **Tallas leídas de la mitad principal.** La altura, el padding y la tipografía
  salen de la clase de `.m3-button` (`--md`, `--lg`, `--xl`) y el contenedor la
  detecta con `:has()` para escalar la flecha, el icono y los radios. XSmall
  conserva `m3-split-button--sm` en el contenedor (la tipografía no cambia en
  XSmall y Small), así que el atajo antiguo sigue funcionando igual.
- **Flecha cuadrada.** `--m3-split-button-toggle-size: max(48px, alto)`: 48×32 y
  48×40 en las pequeñas, cuadrado de la altura de Medium en adelante. El target
  se calcula con `min(0px, (alto − 48) / 2)`, de modo que de 56 en adelante no
  se infla ni invade el hueco.
- **Dos radios interiores por talla.** `--m3-split-button-inner-radius` (reposo)
  e `--m3-split-button-inner-radius-active` (hover y pulsado). Las reglas de
  estado solo cambian la variable de la mitad implicada; el exterior ya no se
  toca.
- **Capa del pulsado al 8 %** (`--state-hover`, con el comentario del ripple) y
  **Selected al 10 %** con `--m3-split-button-selected-layer`.
- **Selected por atributo.** `:is([aria-expanded="true"], [aria-pressed="true"])`
  comparte forma, capa y centrado del glifo; solo `aria-expanded` gira el icono.
- **Colores.** Outlined con `outline-variant`; deshabilitado con `on-surface`
  10/38 en las dos mitades y borde `on-surface` 10 %, igual que `button.css`.
- **Elevación.** Se eliminan las sombras de hover y pulsado de filled/tonal y el
  `level2` del elevado en hover. El elevado conserva una sombra fija por talla
  (`level1` XS/S, `level2` M, `level3` L/XL), espejo de `.m3-button`.
- **Borde de 1 dp** en la mitad principal también en Large y XLarge
  (`--m3-button-border-width: 1px`), como el kit.
- **RTL.** El desfase del icono se niega con `--m3-split-button-icon-shift` en
  lugar de un `1px` fijo, para que las tallas nuevas se espejen solas.

En el preview: sección **Tallas** con los cinco ejemplos y sus medidas, ejemplo
**Seleccionado 10 %** con `aria-pressed="true"`, simulaciones de hover y pulsado
corregidas a los valores reales, `role="group"` en los 23 contenedores, contrato
actualizado con la clase de talla y la variante `aria-pressed`, y textos que ya
no hablan de «48 × 40» como única medida.

## 6. Medición

`tools/probes/split-button-kit.js` monta en memoria **5 tallas × 4 colores**
(20 pares) y mide, en las cinco tallas, las dos mitades en reposo, hover,
pulsado, abierto y seleccionado, además del deshabilitado y el foco. Los
pseudo-estados se miden re-emitiendo las **reglas reales** del CSS como clases
(se leen del CSSOM, no se copian a mano), y se confirmaron con
`tools/cdp-states.js`:

| Talla | Reposo | Hover / pulsado | Capa | Abierto / seleccionado | Foco |
|---|---|---|---|---|---|
| XSmall | 16/4 · 4/16 | 16/8 · 8/16 | 0,08 | 16/16 | 3 px, offset −3 |
| Small | 20/4 · 4/20 | 20/12 · 12/20 | 0,08 | 20/20 | 3 px, offset −3 |
| Medium | 28/4 · 4/28 | 28/12 · 12/28 | 0,08 | 28/28 | 3 px, offset −3 |
| Large | 48/8 · 8/48 | 48/20 · 20/48 | 0,08 | 48/48 | 3 px, offset −3 |
| XLarge | 68/12 · 12/68 | 68/20 · 20/68 | 0,08 | 68/68 | 3 px, offset −3 |

(Principal · flecha, esquina interior. En hover/pulsado el exterior se queda en
la media altura.)

- **Probe del kit:** 204 comprobaciones, **0 fallos** a 1280×900 y a 320×800.
  Antes del cambio, el mismo probe daba **87 fallos de 201**.
- **Estados reales** (`cdp-states.js`, `CSS.forcePseudoState` con
  `(hover: hover)` = true): las cinco tallas repiten la tabla; el ratón real da
  pulsado 20/12 en Small con capa 0,08 y el foco `solid 3px -3px`.
- **Colores:** contenedor y tinta de las cuatro variantes iguales a las dos
  mitades; outlined con `rgb(79, 66, 97)` (= `outline-variant` en oscuro);
  deshabilitado con el mismo `color-mix` que `button.css`; elevado con sombra y
  las otras tres sin ella.
- **Fixtures del preview:** `role="group"` en 23/23 contenedores, cinco tallas
  presentes, 19 disparadores con su `aria-controls` resuelto y
  `aria-haspopup`/`aria-expanded` completos, 1 flecha con `aria-pressed`.
- **Árbol de accesibilidad:** grupo sin nombre, principal `button` «Enviar»,
  flecha `button` con `hasPopup: menu` y `expanded: false`, flecha seleccionada
  con `pressed: true`.
- **Targets:** 48 en XSmall y Small, 56 · 96 · 136 en Medium, Large y XLarge.
- **320 px:** sin desborde en `split-button`, `button-group`, `button` y `menu`
  (`scrollWidth − clientWidth` = 0 en las cuatro) y consola limpia.
- **`css-audit.js`:** 0 problemas. **`motion-audit.js`:** P1 0 y ninguna
  incidencia en `split-button.css` (conserva `forced-colors` y
  `prefers-reduced-motion`).

## 7. Desviaciones aceptadas

1. **Anillo de foco interior.** El kit lo dibuja **fuera** (2 dp de separación +
   3 dp de trazo, radio + 2) y lo deja detrás de la mitad vecina, que lo recorta
   en el hueco de 2 dp. Con `outline` eso no se puede reproducir: el trazo
   exterior se pinta **encima** de la mitad vecina y las dos acciones se leen
   como una. Se mantiene interior (3 px, `outline-offset: -3px`), ahora también
   en las tallas nuevas, y el color sigue saliendo de la tinta de la variante
   para que se vea sobre el relleno (`on-primary` en filled). Cambiarlo a
   `secondary` —lo que hace el kit— exigiría un anillo exterior.
2. **Capa de foco al 10 %.** El kit no pinta capa en `Focused`, solo el anillo.
   Se conserva la capa porque es la convención del paquete (`.m3-button`,
   `chip`, `checkbox`) y ayuda a leer el foco en alto contraste.
3. **Sombra del elevado.** Las variantes `Elevated` del split no llevan
   `effects` en el espejo, pero el botón elevado del mismo kit sí y el split
   comparte la mitad principal con `.m3-button`. Se conserva la sombra por talla
   para que las dos piezas del mismo color no se lean distinto. Es una
   incoherencia del archivo, no una decisión de M3.
4. **`XLarge, Trailing state=Focused`** publica el radio de la flecha en **14**
   (12 + 2) mientras su hermano Large lo deja en 8; el resto del set no infla la
   caja al enfocar. Se toma el valor de reposo y se documenta como errata del
   kit.
5. **Talla en la mitad principal.** Medium, Large y XLarge se piden con
   `m3-button--md/--lg/--xl` en el `<button>` (de ahí salen tipografía, icono y
   hueco icono-etiqueta, sin duplicar reglas de `button.css`). El contenedor las
   detecta con `:has()`; XSmall mantiene el atajo `--sm` en el contenedor porque
   su tipografía no cambia.
6. **XLarge a 320 px.** Con 136 de flecha y 64 + 64 de padding, la etiqueta solo
   recibe ~20 px y envuelve carácter por carácter («X» / «L»). La página no
   desborda (medido: `scrollWidth − clientWidth` = 0); es el límite físico del
   componente en ese ancho, no una regla nueva.

## 8. Archivos

| Archivo | Cambio |
|---|---|
| `src/components/split-button.css` | tallas, flecha, radios, estados, colores y elevación |
| `preview/split-button.html` | sección Tallas, Seleccionado, simulaciones corregidas, `role="group"`, contrato |
| `tools/probes/split-button-kit.js` | matriz 5 × 4 + estados + preview (204 comprobaciones) |
| `tools/probes/split-button-states.js` | setup de estados reales para `cdp-states.js` |
| `ds-reports/m3-kit-parity/split-button.md` | este informe |

`tools/` vive fuera del repositorio del paquete; el commit solo lleva el CSS y
el preview.

## 9. Cómo re-verificar

```powershell
# Matriz del kit (204 comprobaciones, 0 fallos esperados)
.\tools\ds-probe.ps1 -Page preview/split-button.html -Width 1280 -Height 900 `
  -Mode json -Local -Eval tools\probes\split-button-kit.js

# Sin desborde a 320
.\tools\ds-probe.ps1 -Page preview/split-button.html -Width 320 -Height 800 `
  -Mode json -Local -Eval tools\probes\split-button-kit.js

# Estado real de las cinco tallas con pseudo-clases forzadas
$node = "C:\Program Files\nodejs\node.exe"
Start-Process $node -ArgumentList @("`"$PWD\tools\serve.js`"", "`"$PWD\design-system`"", 8137)
& $node tools\cdp-states.js --url http://127.0.0.1:8137/preview/split-button.html `
  --setup tools/probes/split-button-states.js --json $env:TEMP\sb-states.json

& $node tools\css-audit.js (Resolve-Path design-system).Path
& $node tools\motion-audit.js (Resolve-Path design-system).Path
```
