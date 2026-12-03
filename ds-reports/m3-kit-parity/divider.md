# Divider — paridad con el Material 3 Design Kit

**Veredicto: paridad incompleta corregida.** El grosor (1), el rol de color
(`outline-variant`) y las tres variantes horizontales ya coincidían, pero la
**vertical con sangría no existía**: la regla que anulaba los insets en línea
dejaba también el eje de bloque a 0, así que `Vertical/Inset` y
`Vertical/Middle-inset` del kit no tenían equivalente. Se añaden.
La cuarta variante del kit —`Horizontal/Divider with subhead`— se cubre por
composición, sin clase nueva, y se documenta en el preview.

Fecha: 2026-12-03 · Rama `parity/overlays` · Base `6a2ef9f`
Fuente: espejo `figma/material3` — página **Dividers** (`55141:14177`), sus siete
`COMPONENT` y los `LINE` hijos. Consultas con `figma-local.mjs` (`tree`, `node`,
`var`).
Medición: `tools/ds-probe.ps1` + `tools/probes/divider-kit.js`, Chrome local,
`deviceScaleFactor 1`, fuentes cargadas (`document.fonts.status = "loaded"`).

## 1. Anatomía en el kit

La página tiene 33 nodos: un marco de ejemplo (`52040:21769`, que a su vez
contiene una instancia de lista y otra de `Horizontal/Middle-inset`), dos
rótulos de texto y **siete componentes** (cuatro horizontales, tres verticales).
No hay `COMPONENT_SET`: son componentes sueltos, sin propiedades de variante.

| Variante | Nodo | Caja | Relleno | Línea |
|---|---|---|---|---|
| `Horizontal/Full-width` | `51816:5860` | 320 × 1 | — | 320 × 1 |
| `Horizontal/Inset` | `51816:5868` | 320 × 1 | 16 a la izquierda | 304 × 1 |
| `Horizontal/Middle-inset` | `51816:5870` | 320 × 1 | 16 / 16 | 288 × 1 |
| `Horizontal/Divider with subhead` | `51816:5872` | 320 × 25 | 16 / 16, hueco 4 | 288 × 1 + texto 288 × 20 |
| `Vertical/Full-width` | `51816:5862` | 1 × 120 | — | 0 × 120 |
| `Vertical/Inset` | `51816:5864` | 1 × 120 | 16 arriba | 0 × 104 |
| `Vertical/Middle-inset` | `51816:5866` | 1 × 120 | 16 / 16 | 0 × 88 |

Rasgos comunes de los siete:

- **Grosor 1.** Los siete `LINE` hijos son `strokeWeight: 1`; el grosor no es
  una propiedad del componente, así que no hay `strokeWeight` en el padre.
- **Color.** El trazo va enlazado a la variable `VariableID:54778:431`
  (`M3 · Schemes/Outline Variant`), no a un valor literal: `#CAC4D0` en Light,
  `#7D7983` en Light Medium Contrast, `#45414A` en Light High Contrast,
  `#49454F` en Dark, `#86818B` en Dark Medium Contrast y `#CEC8D4` en Dark High
  Contrast.
- **Forma, elevación y movimiento:** `fills` y `effects` vacíos, sin radio, sin
  sombra y sin `interactions`. No hay tokens de forma ni de movimiento.
- Los horizontales son marcos de auto-layout `VERTICAL` con el `LINE` a
  `layoutSizingHorizontal: FILL`; el relleno del marco **es** la sangría.
- En `Divider with subhead` el texto es «Subheader» (`51816:5874`): 288 × 20,
  Roboto Medium 14 / 20, tracking +0,1, color `M3 · Schemes/On Surface Variant`
  (`#49454F` en Dark). Separa 4 de la línea.

## 2. Diferencias encontradas

| Categoría | Kit | Paquete (antes) | Resultado |
|---|---|---|---|
| Grosor | 1 | 1 (`--m3-divider-thickness`) | igual |
| Color | `Outline Variant` | `--md-sys-color-outline-variant` | igual como rol; valor generado distinto (D1) |
| Horizontal completa | 320 × 1, sin margen | 100 % del contenedor, sin margen | igual |
| Horizontal inset | 16 / 0 | `margin-inline-start: 16` | igual |
| Horizontal middle-inset | 16 / 16 | `margin-inline: 16 16` | igual |
| Vertical completa | 1 × 120 | 1 × alto del padre | igual en el caso de 120; el paquete estira (D2) |
| **Vertical inset** | 16 arriba · línea 104 de 120 | **sin margen: línea 120** | **diferencia corregida** |
| **Vertical middle-inset** | 16 / 16 · línea 88 de 120 | **sin margen: línea 120** | **diferencia corregida** |
| **Con subcabecera** | línea + 4 + etiqueta 14/20 | **no existía** | cubierto por composición (§3) |
| Semántica | — | `role="separator"` + `aria-orientation="vertical"` en la vertical; `<hr>` nativo en la horizontal | igual (el kit no publica semántica) |

El origen del primer hueco: el bloque de la vertical decía «los insets
horizontales no aplican a la vertical: ahí el aire va en block» y, justo
después, ponía `margin-inline: 0` a las dos variantes. El aire en bloque nunca
se llegó a escribir, así que `--inset` sobre una vertical se quedaba en 0 en
los dos ejes.

## 3. Cambios aplicados

`src/components/divider.css` — solo el bloque de la vertical y su comentario de
cabecera. Las tres variantes horizontales, el alto contraste, la impresión y
`[hidden]` quedan intactos:

```diff
 .m3-divider--vertical {
+  --m3-divider-block-start: 0px;
+  --m3-divider-block-end: 0px;
+
   align-self: stretch;
   inline-size: 0;
   block-size: var(--m3-divider-length, auto);
   min-block-size: var(--m3-divider-length, 0);
   border: 0;
   border-inline-start: var(--m3-divider-thickness) solid
     var(--md-sys-color-outline-variant);
-  margin: 0;
+  margin-block: var(--m3-divider-block-start) var(--m3-divider-block-end);
+  margin-inline: 0;
 }

 .m3-divider--vertical:only-child {
-  min-block-size: var(--m3-divider-length, 100%);
+  min-block-size: var(
+    --m3-divider-length,
+    calc(100% - var(--m3-divider-block-start) - var(--m3-divider-block-end))
+  );
+}
+
+.m3-divider--vertical.m3-divider--inset {
+  --m3-divider-block-start: var(--m3-divider-inset-start);
+}
+
+.m3-divider--vertical.m3-divider--middle-inset {
+  --m3-divider-block-start: var(--m3-divider-inset-start);
+  --m3-divider-block-end: var(--m3-divider-inset-end);
 }

-/* Los insets horizontales no aplican a la vertical: ahí el aire va en block. */
-.m3-divider--vertical.m3-divider--inset,
-.m3-divider--vertical.m3-divider--middle-inset {
-  margin-inline: 0;
-}
```

Detalles de la implementación:

- El margen va en `block`, no en `padding`: la línea es un `border-inline-start`
  y un relleno la alargaría en vez de acortarla. Con `margin-block` + `stretch`
  el alto útil baja a 104 / 88, que es lo que mide el kit.
- Los dos únicos nombres nuevos son propiedades internas con valor por defecto
  (0), así que ninguna clase pública cambia y un consumidor que no las use no
  nota diferencia. El inset sale de los mismos tokens (`--space-4`), así que
  sigue el zoom del texto.
- `:only-child` resolvía el alto con `100 %`; con margen eso desbordaba la caja
  por arriba. Ahora descuenta los dos márgenes (`calc(100% - …)`) y, si el
  consumidor fija `--m3-divider-length`, manda la longitud explícita.
- Se elimina la regla combinada que anulaba `margin-inline` porque la base de la
  vertical ya lo hace y va después de `.m3-divider--inset` /
  `.m3-divider--middle-inset` en el mismo archivo.

`preview/divider.html`:

- Sección **Vertical**: nota con las medidas del kit (`104` y `88` dentro de la
  caja de 120) y dos filas nuevas, «Inset» y «Middle-inset», cada una con su
  panel de referencia «Sin inset» y el divisor con
  `role="separator"` + `aria-orientation="vertical"`. Van en dos filas y no en
  una de tres celdas: a 320 una fila de cinco ítems flexionables fuerza el ancho
  mínimo del grid y desbordaba 15 px (medido y corregido antes de cerrar).
- Sección nueva **Con subcabecera**: demuestra la composición del kit —
  contenedor con 16 de relleno lateral y hueco de `--space-1` (4), `<hr
  class="m3-divider">` y una etiqueta `m3-type-label-large` en
  `on-surface-variant`. La clase `.demo-subhead` es andamiaje del preview, no
  del componente.
- No se añaden clases al paquete: el kit no publica ninguna que el paquete no
  tenga ya.

`tools/probes/divider-kit.js` (nuevo, fuera del paquete): compara las seis
combinaciones contra los valores del kit y devuelve `failed: []`.

## 4. Medición antes y después

Unidades en px, medido con el probe en Chromium (`1280 × 900` y `320 × 800`).

| Medida | Kit | Antes | Después |
|---|---|---|---|
| Grosor en las seis variantes | 1 | 1 | 1 |
| Color de la línea | `Outline Variant` | `rgb(79, 66, 97)` en oscuro = token | token (igual) |
| Horizontal completa, ancho | 100 % | 880 (1280) | 880 |
| Horizontal inset, márgenes en línea | 16 / 0 | 16 / 0 | 16 / 0 |
| Horizontal middle-inset, márgenes | 16 / 16 | 16 / 16 | 16 / 16 |
| Inset, ancho | contenedor − 16 | 832 de 848 | 832 |
| Vertical completa | 1 × 120 | 1 × 120 | 1 × 120 |
| **Vertical inset, margen en bloque** | 16 / 0 | **0 / 0** | **16 / 0** |
| **Vertical inset, alto de la línea** | 104 | **120** | **104** |
| **Vertical middle-inset, margen** | 16 / 16 | **0 / 0** | **16 / 16** |
| **Vertical middle-inset, alto** | 88 | **120** | **88** |
| **Subcabecera, alto de la caja** | 25 | no existía | **25** = 1 + 4 + 20 |
| Subcabecera, hueco y relleno | 4 · 16/16 | — | 4 · 0/16/0/16 |
| Subcabecera, tipografía | 14/20 · 500 · +0,1 | — | 14/20 · 500 · 0,0994 |
| Subcabecera, color | `On Surface Variant` | — | `on-surface-variant` (medido igual al token) |
| Vertical como único hijo (caja 120) | 104 / 88 | 120 | 104 / 88, **sin desborde** |
| Focusables en la página | — | 0 | 0 |
| Verticales con `role` y `aria-orientation` | — | 1 de 1 | 3 de 3 |
| Desborde horizontal a 320 | — | 0 | 0 (`wide: []`) |
| Consola | — | `[]` | `[]` |

Las verticales miden 116 y 100 a 320 porque la fila crece a 132 con el texto;
el paquete estira y el kit fija 120 (D2). La diferencia de 16 por arriba y 16
por abajo se mantiene en todos los casos.

## 5. Verificación

```powershell
# 1280 × 900 con probe
.\tools\ds-probe.ps1 -Page preview/divider.html -Repo design-system\.worktrees\overlays `
  -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\divider-kit.js
#   → data.failed: []   ·   console: []   ·   63 comprobaciones

# 320 × 800
.\tools\ds-probe.ps1 -Page preview/divider.html -Repo design-system\.worktrees\overlays `
  -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\divider-kit.js
#   → failed: []   ·   docOverflowX: 0   ·   wide: []   ·   console: []

node tools/css-audit.js design-system\.worktrees\overlays
#   → PROBLEMAS: 0

node tools/motion-audit.js design-system\.worktrees\overlays
#   → P1 0 · P2 6 · P3 4; en divider.css: «sin bloque forced-colors» (P2) y
#     «sin bloque propio de movimiento reducido» (P3), ambos previos a este commit
```

Regresión comprobada en el consumidor que fija la longitud:
`preview/toolbar.html` sigue midiendo el divisor en **24 × 1**, con
`--m3-divider-length: 24px` y sin margen en bloque. `toolbar.css` no se tocó.

También se revisó a ojo con capturas: la línea vertical aparece en
`rgb(79, 66, 97)` (muestreada píxel a píxel en la captura a 1280) y, en las dos
filas nuevas, empieza 16 por debajo del borde superior y termina en el borde
inferior (inset) o 16 por encima (middle-inset).

## 6. Descartado, con argumento

- **D1 · Valor de la paleta.** El kit resuelve `Outline Variant` a `#49454F`
  (Dark) / `#CAC4D0` (Light); el paquete usa la paleta generada
  (`rgb(79, 66, 97)` = `#4F4261` en oscuro). Es el mismo rol y el mismo
  mecanismo de variable; cambiarlo es una decisión global de `colors.css`, que
  este commit no toca.
- **D2 · Alto fijo de la vertical.** El kit mide siempre 120 porque es un
  componente de muestra; el paquete estira al padre (y `--m3-divider-length`
  sigue disponible para una longitud fija). Imponer 120 rompería toolbar,
  side-sheet y el uso real en una fila.
- **D3 · Clase para la subcabecera.** `Horizontal/Divider with subhead` no es
  una variante del divisor sino una composición: caja con 16 de relleno, línea,
  4 de hueco y una etiqueta. Añadir `.m3-divider--with-subhead` duplicaría el
  marcado de `label-large` dentro de un `<hr>` (que no admite hijos) o forzaría
  un contenedor nuevo en el paquete. Se demuestra la composición y se mide; no
  se añade API.
- **D4 · `padding` en vez de `margin` para el inset vertical.** El relleno
  alargaría la caja y la línea seguiría midiendo 120. El margen es lo que
  reproduce los 104 / 88 del kit.
- **D5 · Inset físico (izquierda/derecha).** El kit usa `paddingLeft` físico;
  el paquete usa `margin-inline-start`, que en RTL salta al borde inicial. Es
  la lectura correcta de «inset» en M3 y no hay instancia RTL en el kit que la
  contradiga.
- **D6 · Bloque `forced-colors`.** El auditor pide uno (P2), pero ya está
  argumentado y comprobado en el archivo: la línea es un `border`, y el modo
  forzado reescribe `border-color` a `CanvasText`. Añadir la regla no cambiaría
  el resultado medido, así que se deja como estaba.

## 7. Cabos sueltos fuera de alcance

- `ds-reports/m3-kit-parity/PLAN.md` sigue marcando `Dividers` como pendiente;
  la tabla la actualiza la pasada de coordinación.
- No existe `ds-docs/divider.md`, así que no hay documentación de componente que
  desincronizar. `README.md` solo lista la clase y `--m3-divider-length`; no
  menciona los insets, así que tampoco queda desactualizado por este cambio.

## 8. Re-verificación adversaria

**Veredicto: la paridad es correcta y la regresión es cero, con un agujero real
en el caso límite del solo hijo que se corrige aquí.** Se atacó el commit con
probes nuevos que no repiten las comprobaciones del informe: matriz de
`:only-child` en bloque, bloque con relleno, fila y columna flex y grid (con y
sin `--m3-divider-length`); contraste calculado en los dos modos; RTL; 200 % de
texto; alto contraste forzado por CDP; árbol de accesibilidad; y medición
antes/después de los cuatro consumidores. Un solo defecto de código
(P2, corregido), un requisito del encargo que no se puede cumplir sin romper la
paridad (P2, argumentado) y dos P3 de preview/documentación.

### 8.1 Lo que se atacó

| Ataque | Medición | Resultado |
|---|---|---|
| `Vertical/Inset` en fila de 120 | margen 16/0, línea 104, empieza 16 abajo, termina en el borde | igual al kit |
| `Vertical/Middle-inset` en fila de 120 | margen 16/16, línea 88, 16 arriba y 16 abajo | igual al kit |
| `:only-child` en caja de 120, sin longitud, 5 contenedores | 104 / 88 (88 / 72 con 8 de relleno); desborde 0 | sin desborde |
| `:only-child` + `--m3-divider-length: 100%` | **línea 120 + 16 de margen → desborde 16** en bloque, fila, columna y grid; 8 con relleno 8 | **fallaba; corregido** |
| `:only-child` + longitud en px (104 / 88 / 24) | 104 / 88 / 24 exactos; 104 sobre middle se recorta a 88 porque 104 + 32 no cabe en 120 | se respeta lo que cabe |
| Horizontal completa / inset / middle | 880 / 832 / 816 a 1280 y 272 / 224 / 208 a 320; 1 px; `outline-variant` | igual al kit |
| Subcabecera como composición | caja 25 = 1 + 4 + 20; línea 848 (1280) y 240 (320); relleno 0/16/0/16; etiqueta 14/20 · 500 · +0,0994 en `on-surface-variant` | reproduce el kit sin clase nueva |
| `role`/`aria-orientation` | 3 de 3 verticales `separator` + `vertical`; horizontal `<hr>` sin `aria-orientation` | correcto |
| Árbol de accesibilidad (CDP) | verticales: `role=separator`, `orientation=vertical`, nombre vacío; horizontal: `separator`, `orientation=horizontal` | anuncia lo que debe |
| Foco | `tabIndex -1` en los 13, ninguno recibe foco programático, `pointer-events: none` | 0 focusables |
| Contraste de la línea | ver 8.2 | 1,83–2,10 : 1 |
| `forced-colors: active` (emulado de verdad) | línea 1 px, `rgb(255,255,255)` sobre `Canvas rgb(0,0,0)` → **21 : 1** | D6 confirmada con números |
| RTL | inset 32/16 → 16/32 (espejo), middle 32/32, vertical borde derecho 1 px y margen de bloque 16/0 intacto, sin desborde | correcto |
| 200 % de texto | inset 16 → 32, filas del divisor sin desborde, solo-hijo 56 dentro de 120, subcabecera 25 → 49 | correcto |
| 320 | `docOverflowX 0`, `wide []`, consola `[]` | sin desborde |
| Consumidores (antes/después) | ver 8.3 | idénticos |

La subcabecera del kit (`Horizontal/Divider with subhead`) **no se convierte en
un componente de facto**: no hay ninguna clase oculta de la que dependa. La
receta son tres declaraciones del consumidor (contenedor con `display: grid`,
`gap: 4px` y `padding-inline: 16px`) sobre `<hr class="m3-divider">` y
`m3-type-label-large`, y se reproduce igual a 1280 y a 320. Lo único que faltaba
era que el preview lo dijera con esas palabras y no con un panel duplicado.

### 8.2 Contraste: el 3 : 1 del encargo no lo cumple ni el kit

| Par | Paquete | Kit M3 | ¿3 : 1? |
|---|---|---|---|
| Claro, sobre `surface` | 2,02 | 1,62 | no |
| Claro, sobre `surface-container` | 1,83 | 1,48 | no |
| Oscuro, sobre `surface` | 2,10 | 1,83 | no |
| Oscuro, sobre `surface-container` | 1,90 | 1,74 | no |

`outline-variant` es el rol que el kit enlaza en los siete componentes y M3
declara el divisor decorativo, sin mínimo de contraste. Subir la línea a 3 : 1
obligaría a cambiar de rol o de paleta, que es una decisión global de
`colors.css` y rompería la paridad que este commit persigue. El paquete **ya
supera al kit en los cuatro pares**; se deja como está y se documenta el número.
En `forced-colors` el requisito sí se cumple con holgura (21 : 1) sin regla
propia, así que el P2 del auditor de movimiento sigue siendo innecesario.

### 8.3 Regresión en consumidores

Medido con el CSS del commit anterior (`6a2ef9f`) y con el de esta rama, misma
página y mismo probe:

| Consumidor | Antes | Después |
|---|---|---|
| `toolbar` | 1 × 24, `--m3-divider-length: 24px`, margen 0/0 | 1 × 24, igual |
| `navigation-drawer` | 6 líneas 360 × 1, margen 8/8 | igual |
| `list` (`::before` de fila) | 1 px, `inset-inline` 16/16 | igual |
| `side-sheet` (`--divided`) | 1 px | igual |

`list` y `side-sheet` no consumen `.m3-divider`: pintan su propio
`border-block-start` con el mismo rol (duplicación previa a este commit). Se
miden igualmente para descartar arrastre; no cambian.

### 8.4 Corrección aplicada

`src/components/divider.css`, solo la regla del solo hijo. El `min-block-size`
gana al `max-block-size` cuando es mayor (regla de CSS), así que recortar solo
con `max` no bastaba: medido, la línea seguía en 120 y desbordaba 16. Se recorta
también el mínimo:

```diff
 .m3-divider--vertical:only-child {
-  min-block-size: var(
-    --m3-divider-length,
-    calc(100% - var(--m3-divider-block-start) - var(--m3-divider-block-end))
-  );
+  min-block-size: min(
+    var(--m3-divider-length, 100%),
+    calc(100% - var(--m3-divider-block-start) - var(--m3-divider-block-end))
+  );
+  max-block-size: calc(
+    100% - var(--m3-divider-block-start) - var(--m3-divider-block-end)
+  );
 }
```

Consecuencia: dentro de un solo hijo, una longitud mayor que la caja se recorta
al espacio útil. Es lo único que puede significar «solo hijo»: la caja manda. Un
`--m3-divider-length: 104px` con inset 16 sigue midiendo 104; uno de 120 en la
caja de 120 con inset mide 104 y no desborda.

`preview/divider.html`: las dos filas nuevas repetían el panel «Sin inset» con
el texto «la línea va de borde a borde», describiendo un divisor que no estaba
en ese panel. Pasan a «Texto» / «Inset» y «Texto» / «Middle-inset», y la línea
de medidas de la sección nombra el inset de bloque (16 / 16+16).

### 8.5 Verificación

```powershell
.\tools\ds-probe.ps1 -Page preview/divider.html -Repo design-system\.worktrees\overlays `
  -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\divider-adversary.js
#   → checks 53 · failed [] · console [] · docOverflowX 0

.\tools\ds-probe.ps1 -Page preview/divider.html -Repo design-system\.worktrees\overlays `
  -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\divider-adversary.js
#   → checks 53 · failed [] · console [] · docOverflowX 0

# paridad del commit original, sin tocar
.\tools\ds-probe.ps1 -Page preview/divider.html -Repo design-system\.worktrees\overlays `
  -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\divider-kit.js   # 63 · failed []
.\tools\ds-probe.ps1 -Page preview/divider.html -Repo design-system\.worktrees\overlays `
  -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\divider-kit.js    # 63 · failed []

# consumidores y alto contraste forzado
.\tools\ds-probe.ps1 -Page preview/toolbar.html,preview/navigation-drawer.html,preview/list.html,preview/side-sheet.html `
  -Repo design-system\.worktrees\overlays -Width 1280 -Height 900 -Mode json -Local `
  -Eval tools\probes\divider-consumers.js                                     # sin cambios vs 6a2ef9f
node tools/cdp-states-hcfocus.js --url .../preview/divider.html --setup tools/probes/divider-hc.js
#   → forcedColors: 1 px, rgb(255,255,255) sobre Canvas rgb(0,0,0) = 21 : 1
#   → ax: 3 verticales separator/vertical, 1 horizontal separator/horizontal

node tools/css-audit.js design-system\.worktrees\overlays                        # PROBLEMAS: 0
node tools/motion-audit.js design-system\.worktrees\overlays                     # P1 0 · P2 6 · P3 4
```

A 320 con 200 % de texto la **página** desborda 176 px, pero no es el divisor:
las filas del divisor dan `overflowX 0` y la misma página en `6a2ef9f` desborda
193. Es el ancho mínimo del texto del preview (palabras largas y `code`), previo
a este commit.

### 8.6 Prioridades

- **P1: ninguna.** No hay pérdida de datos, ni regresión, ni bloqueo de
  accesibilidad.
- **P2 (corregido):** `:only-child` con `--m3-divider-length: 100%` (o una
  longitud mayor que la caja) desbordaba por el margen del inset. Ahora se
  recorta al espacio útil en los cinco contenedores.
- **P2 (aceptado, medido):** la línea no llega a 3 : 1 sobre `surface` ni
  `surface-container` en ninguno de los dos modos. Es el rol `outline-variant`
  del kit, que mide aún menos; no se toca la paleta en un commit de paridad.
- **P3 (corregido):** copia duplicada «Sin inset» en las dos filas nuevas del
  preview.
- **P3 (no tocado):** `README.md` no describe los insets verticales ni la receta
  de la subcabecera; el paquete no tiene documentación por componente, así que
  añadirlo solo aquí sería incoherente. Queda anotado para la pasada de
  documentación, igual que el `PLAN.md`.
