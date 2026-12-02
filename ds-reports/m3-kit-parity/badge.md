# Badge — paridad con el Material 3 Design Kit

**Veredicto: paridad total** en geometría, forma, color, tipografía y anclaje;
tres desviaciones aceptadas y argumentadas (ancho máximo, familia tipográfica y
*números tabulares*), más dos extras del paquete que el kit no publica (entrada
animada y bloque de alto contraste).

> Re-verificación adversaria (§8, 2026-12-02): el anclaje vertical y el del
> punto de `dfdc248` son correctos, pero el horizontal crecía **sobre** el icono
> y lo tapaba con dos o más caracteres (P1). Corregido en un commit aparte:
> el ancho se ancla por el borde de inicio, como la instancia del kit.

Fecha: 2026-12-02 · Rama `feat/m3-kit-parity` · Base `b3b7bbe`
Fuente: espejo `figma/material3` — página **Badges** (`55141:14167`),
`COMPONENT_SET` «Badges» (`51592:4768`) e instancias de icono de las páginas
Navigation, Tabs y Menu. Consultas con `figma-local.mjs` (`tree`, `node`, `var`).
Medición: `tools/ds-probe.ps1` + `tools/probes/badge-kit.js`, Chrome local,
`deviceScaleFactor 1`, fuentes cargadas (`document.fonts.status = "loaded"`).

## 1. Anatomía en el kit

El `COMPONENT_SET` tiene **dos variantes** (`Size = Large | Small`) y una
propiedad de texto (`Badge label`, por defecto «3»). El conjunto en sí mide
498 × 56 con relleno 20: es solo el contenedor que ordena las variantes.

### Variantes y medidas

| | `Size=Large` (`51592:4770`) | `Size=Small` (`51592:4769`) |
|---|---|---|
| Caja | 16 × 16 (`minWidth` 16, `maxWidth` 34) | 6 × 6 |
| Relleno | 4 (izquierda y derecha) | 2 · 2 · 2 · 2 |
| Radio | 100 → *full* | 100 → *full* |
| Relleno (fondo) | `M3 · Schemes/Error` | `M3 · Schemes/Error` |
| Texto | `M3 · Schemes/On Error` | — |
| Tipografía | `Roboto` Medium, 11 / 16 / +0,5 | — |
| `clipsContent` | `true` | `false` |
| Hijos | `TEXT` «Badge label» 8 × 16, centrado | `FRAME` vacío 2 × 2 |

Notas del kit:

- El `FRAME` de 2 × 2 dentro de la variante Small es un artefacto del
  auto-layout: con relleno 2 por lado da los 6 × 6. En CSS se consigue con
  `inline-size`/`block-size` de 6, sin relleno.
- El `maxWidth` de 34 corresponde a la caja de cuatro caracteres (`999+`); con
  `clipsContent: true`, Figma recorta lo que exceda.
- El texto va centrado horizontal y verticalmente y su caja coincide con el
  alto del contenedor (16), así que no hay relleno vertical.

### Color resuelto contra las variables

`var "error"` y `var "on error"` devuelven los roles del esquema, no valores
literales: el kit los enlaza a `VariableID:54778:420` (fondo) y `54778:421`
(texto), con estos valores por modo:

| Modo | Error | On Error |
|---|---|---|
| Light | `#B3261E` | `#FFFFFF` |
| Dark | `#F2B8B5` | `#601410` |

Es exactamente el par `error` / `on-error` que ya usa el paquete.

### Anclaje medido en instancias

Todas las instancias ancladas a un icono usan iconos de **24 × 24** (glifo de
20 × 20 centrado, como un `.m3-icon`). El badge es hijo absoluto del contenedor
del icono, así que sus coordenadas se leen contra la caja de 24:

| Instancia | Icono | Badge | Por encima | Por fuera (borde de cierre) |
|---|---|---|---|---|
| Icon button 56 × 56 (`58016:36552`) | `1405,4272` | `1417,4270` 16 × 16 | 2 | 4 |
| Nav item 92 × 40 (`58016:37232`) | `644,2356` | `656,2354` 16 × 16 | 2 | 4 |
| Nav item 56 × 32 (`58016:37030`) | `290,1710` | `302,1708` 16 × 16 | 2 | 4 |
| Tab 24 × 24 (`54563:40265`) | `272,1338` | `290,1338` 6 × 6 | 0 | 0 |

De ahí salen las dos reglas del kit:

- **Grande:** el borde de cierre queda 4 por fuera del icono y el borde superior
  2 por encima. Con 16 de caja, el solape con el icono es **12 × 14**.
- **Punto:** borde superior y de cierre a 0, es decir, el punto se sienta dentro
  de la esquina con **6 × 6** de solape.

Son las distancias 12 y 14 que publica M3 contadas **desde la esquina del icono
hacia dentro**. La versión anterior del paquete las había leído como
desplazamientos hacia fuera (8 y 3), que es el origen de la diferencia.

El ancho crece hacia la derecha en Figma porque la caja está anclada por la
izquierda; el kit no instancia ninguna etiqueta larga sobre un icono (la única
de varias letras, «New» 31 × 16, vive en un ítem de menú sin icono). La
dirección **sí** queda definida por la instancia: `layoutPositioning:
ABSOLUTE` con `constraints {vertical: TOP, horizontal: LEFT}`,
`layoutSizingHorizontal: HUG` y `maxWidth: 34`, o sea borde de inicio clavado
en 12 y crecimiento hacia el borde de cierre. La re-verificación adversaria
(§8) corrigió el paquete en ese punto.

## 2. Diferencias encontradas

| Categoría | Kit | Paquete (antes) | Resultado |
|---|---|---|---|
| Geometría grande | 16 × 16, mínimo 16 | 16 × 16, mínimo 16 | igual |
| Ancho máximo | 34 | sin límite (35 con `999+`) | desviación aceptada (D1) |
| Relleno | 4 horizontal | 4 horizontal | igual |
| Punto | 6 × 6 | 6 × 6 | igual |
| Forma | *full* | `corner-full` (999 → 8 / 3 efectivos) | igual |
| Fondo / texto | `error` / `on-error` | `error` / `on-error` | iguales como rol; valores de paleta distintos (D2) |
| Tipografía | Roboto Medium 11 / 16 / +0,5 | label-small 11 / 16 / +0,5 · 500 | igual, salvo familia (D3) |
| Cifras | proporcionales | `tabular-nums` | desviación propia (D4) |
| Variantes | `Size=Large` / `Size=Small` | base + `--large` / `--dot` | igual (sin clase nueva) |
| **Anclaje grande** | 2 arriba · 4 a la derecha · solape 12 × 14 | 8 arriba · 4 a la derecha · solape 12 × **8** | **diferencia corregida** |
| **Anclaje punto** | 0 · 0 · solape 6 × 6 | −3 · −3 · solape **3 × 3** | **diferencia corregida** |
| Entrada animada | el kit no publica movimiento | spring espacial + opacidad | extra del paquete, se conserva |
| Alto contraste | el kit no lo cubre | `CanvasText` / `Canvas` | extra del paquete, se conserva |
| Oculto / vacío | el kit no lo cubre | `--hidden` / `:empty` | extra del paquete, se conserva |

## 3. Cambios aplicados

`src/components/badge.css` (solo el bloque de anclaje; ninguna otra regla se
tocó):

```diff
 .m3-badge-anchor > .m3-badge {
   position: absolute;
-  inset-block-start: -8px;
+  inset-block-start: -2px;
   inset-inline-end: -4px;
   z-index: 1;
 }
 
 .m3-badge-anchor > .m3-badge--dot {
-  inset-block-start: -3px;
-  inset-inline-end: -3px;
+  inset-block-start: 0;
+  inset-inline-end: 0;
 }
```

El comentario del bloque se reescribe para citar la fuente (el `COMPONENT_SET` y
las cuatro instancias medidas) y para dejar claro que las distancias 12/14 se
cuentan hacia dentro. `inset-inline-end` sigue siendo lógico: en RTL el badge
salta al borde inicial sin reglas extra.

`preview/badge.html`: nueva sección **«Anclaje sobre el icono»** con los tres
casos que el kit distingue (grande de 16, punto de 6 y máximo de 34) y una nota
con las medidas del anclaje y el límite de cuatro caracteres. No se cambió nada
del resto del preview.

No se añaden clases: `Size=Small` del kit ya está expuesto como
`.m3-badge--dot`, y `Size=Large` es la base (con el alias `--large`).

## 4. Medición antes y después

`tools/probes/badge-kit.js` compara la página contra los valores del kit y
devuelve `failed: []` cuando todo cuadra. Unidades en px.

| Medida | Kit | Antes | Después |
|---|---|---|---|
| Grande, caja | 16 × 16 | 16 × 16 | 16 × 16 |
| Grande, relleno en línea | 4 | 4 | 4 |
| Grande, radio efectivo | 8 | 8 | 8 |
| Punto, caja | 6 × 6 | 6 × 6 | 6 × 6 |
| Punto, radio efectivo | 3 | 3 | 3 |
| `font-size` / `line-height` | 11 / 16 | 11 / 16 | 11 / 16 |
| `letter-spacing` / `weight` | 0,5 / 500 | 0,5005 / 500 | 0,5005 / 500 |
| Ancho con «3» / «12» / «128» / «999+» | 16 / — / — / 34 | 16 / 21,63 / 28,44 / 35 | 16 / 21,63 / 28,44 / 35 |
| **Anclaje grande: por encima** | 2 | **8** | **2** |
| **Anclaje grande: por fuera** | 4 | 4 | 4 |
| **Anclaje grande: solape X × Y** | 12 × 14 | 12 × **8** | **12 × 14** |
| **Anclaje punto: por encima / por fuera** | 0 / 0 | **3 / 3** | **0 / 0** |
| **Anclaje punto: solape X × Y** | 6 × 6 | **3 × 3** | **6 × 6** |
| RTL | espeja al borde inicial | sí | sí |
| `--hidden` / `:empty` | — | `display: none` | `display: none` |
| Desborde horizontal a 320 | ninguno | ninguno | ninguno |
| Consola | — | `[]` | `[]` |

Cifras del probe: antes `failed: ["anchorLarge", "anchorDot", "empty"]` —el
tercer fallo era del propio probe, que no encontraba el caso vacío porque el
preview lo marca `aria-hidden`; corregido en el script—; después `failed: []`.

### Contraste resultante

| Par | Claro | Oscuro | Umbral |
|---|---|---|---|
| Texto `on-error` sobre `error` | 6,05:1 | 6,03:1 | 4,5:1 ✔ |
| Contenedor `error` sobre `surface` | 6,07:1 | 7,17:1 | 3:1 ✔ |

El punto de 6 no lleva texto: solo cuenta como elemento no textual, y supera
3:1 en ambos modos. No hay ningún par por debajo del umbral, así que no se
tocó la paleta.

## 5. Verificación

```powershell
# 1280 × 900 con probe
.\tools\ds-probe.ps1 -Page preview/badge.html -Width 1280 -Height 900 `
  -Mode json -Local -Eval tools\probes\badge-kit.js      # console: [] · failed: []
# 320 × 800
.\tools\ds-probe.ps1 -Page preview/badge.html -Width 320 -Height 800 -Mode json -Local
node tools\css-audit.js design-system                    # PROBLEMAS: 0
node tools\motion-audit.js design-system                 # sin líneas de badge
```

También se revisaron las capturas de `preview/tabs.html` y
`preview/navigation-bar.html`, que reutilizan `.m3-badge-anchor`: el badge baja
6 px y entra 3 px (punto) y sigue sin tapar la etiqueta ni desbordar. Ninguna
de esas páginas se modificó.

## 6. Descartado, con argumento

- **D1 · Ancho máximo de 34.** En Figma se consigue con `clipsContent: true`;
  en CSS exigiría `overflow: hidden` sobre un contenedor de 34 y cortaría el
  `+` del `999+`, que mide 35 por `tabular-nums`. El paquete documenta que el
  dato se trunca antes de pintarlo, no con CSS. No se impone límite.
- **D2 · Valores de la paleta.** El kit usa `#B3261E` / `#FFFFFF`; el paquete
  usa la paleta generada (`#AC3149` / `#FFF7F7` en claro, `#FD6F85` / `#490013`
  en oscuro). Los roles son los mismos y el contraste sube, no baja. Es un
  token global: se anota, no se cambia aquí.
- **D3 · Familia tipográfica.** El kit fija «Roboto»; el paquete usa
  `--md-ref-typeface-plain` («Roboto Flex», «Roboto», sistema). El tamaño, el
  interlineado, el tracking y el peso coinciden; cambiar la familia es una
  decisión global de `tokens.css`.
- **D4 · `tabular-nums`.** El kit no lo pide. Se conserva porque evita que el
  contador baile al cambiar de dígito; su único efecto medible es el ancho del
  caso de cuatro caracteres (35 frente a 34), ya cubierto por D1.
- **Crecimiento del ancho.** Figma ancla la caja por la izquierda (crecería
  hacia el destino vecino); el CSS ancla el borde de cierre y crece hacia el
  icono. El kit no instancia etiquetas largas sobre iconos, así que no hay
  medida que contradiga la elección, y evita el recorte en contenedores con
  `overflow: hidden` que ya documentaba el bloque.
- **Movimiento y alto contraste.** El kit no publica ninguno de los dos. Se
  mantienen la entrada con spring espacial (con `prefers-reduced-motion`) y el
  bloque `forced-colors`, que son contrato del paquete.

## 7. Cabos sueltos fuera de alcance

`ds-docs/badge.md` (líneas 104-114) describe el anclaje como «centrado en la
esquina con `translate: 50% -50%`» e invoca una regla `:dir(rtl)` que el CSS no
tiene: ya estaba desactualizado antes de este cambio y ahora tampoco coincide
con la geometría nueva. `tabs.css` (comentario del bloque de badge) afirma que
`.m3-badge--dot` conserva el mínimo de 16 de alto, que `badge.css` ya no hace.
Este commit solo toca el componente, su preview, el probe y este informe; los
dos comentarios quedan para la pasada de documentación.

## 8. Re-verificación adversaria

Fecha: 2026-12-02 · Base revisada `dfdc248` · Corrección en `fix(badge): ancla
el ancho por el borde de inicio y recorta el punto con etiqueta`.

**Veredicto sobre `dfdc248`: con reservas.** La forma, el color, la tipografía,
el anclaje vertical (−2) y el del punto (0 / 0) son correctos: coinciden con
las coordenadas de las instancias del kit y con la especificación publicada.
Lo que no cuadra es el **anclaje horizontal del contador**: al fijar el borde de
cierre, cualquier etiqueta de dos o más caracteres crece hacia el icono y lo
tapa (P1). Corregido. Con la corrección, **apto**.

### 8.1 Fuente: qué dicen el kit y la especificación

Se re-derivaron las medidas sin mirar el informe anterior:

- 137 instancias de «Badges» ancladas a un icono de 24 en el espejo. Las 56 del
  tamaño grande miden 16 × 16 y están en **dx +12, dy −2**: 48 en el icon
  button de 56 × 56, el nav item de 92 × 40 y el de 56 × 32; las otras 8 van en
  un contenedor de 123 × 56 con dx +75, fuera de la esquina. Los 81 puntos:
  73 en **dx +18, dy 0**, 4 en +18,13 (redondeo del espejo) y 4 en dy +5, que
  son otro contexto.
- La instancia del badge (`58016:36554`) es `layoutPositioning: ABSOLUTE`,
  `constraints {vertical: TOP, horizontal: LEFT}`,
  `layoutSizingHorizontal: HUG`, `minWidth 16`, `maxWidth 34`. El borde de
  **inicio** queda clavado y la caja se ensancha hacia fuera.
- Especificación M3 (m3.material.io/components/badges/specs): «Large badge:
  distance from top trailing icon corner to bottom leading badge corner
  (HxW) 14x12dp». Es decir: la esquina inferior **de inicio** del badge queda
  12 hacia dentro y 14 hacia abajo desde la esquina superior de cierre del
  icono. El solape con la caja del icono es 12 × 14 y el badge asoma 4 por el
  cierre y 2 por arriba. La lectura del informe anterior es correcta.

### 8.2 P1 — el ancho crecía sobre el icono

Con el borde de cierre fijo en +4 (estado de `dfdc248`), el borde de inicio se
mueve hacia atrás a medida que la etiqueta crece. Medido en el DOM (icono de
24, caja de tinta de 20):

| Etiqueta | Ancho | Borde de inicio | Caja del icono tapada | Tinta tapada |
|---|---|---|---|---|
| `3` | 16 | 12 | 12 × 14 (50 %) | 10 × 12 |
| `12` | 21,63 | **6,37** | **17,62 × 14 (73 %)** | **15,62 × 12** |
| `128` | 28,44 | **−0,44** | **24 × 14 (100 %)** | 20 × 12 |
| `999+` | 35 | **−7** | 24 × 14 + 7 por el otro lado | 20 × 12 |

En `preview/badge.html` eso deja el icono del destino reducido a una franja en
«Comentarios 128» y **desaparecido** en «Seguidores 999+»: el badge ocupa toda
la caja del icono. El fallo se veía en la propia sección «Anclaje sobre el
icono» que añadió el commit.

Corregido anclando por el borde de inicio (`inset-inline-start: 50%`, que para
un icono de 24 son los 12 del kit). El solape pasa a ser constante:

| Etiqueta | Antes: inicio · tapado | Después: inicio · tapado | Asoma por el cierre |
|---|---|---|---|
| `3` | 12 · 12 × 14 | 12 · 12 × 14 | 4 |
| `12` | 6,37 · 17,62 × 14 | 12 · 12 × 14 | 9,63 |
| `128` | −0,44 · 24 × 14 | 12 · 12 × 14 | 16,44 |
| `999+` | −7 · 24 × 14 | 12 · 12 × 14 | 23 |

El punto no cambia: borde de inicio `auto` y de cierre 0, 6 × 6 de solape.

`tools/probes/badge-kit.js` (el probe del commit anterior) sigue pasando, antes
y después: solo mide el caso de una cifra (`3`), donde los dos anclajes dan lo
mismo (16 de ancho, inicio 12, cierre +4).

### 8.3 P2 — punto con etiqueta

`.m3-badge--dot` impone 6 de ancho, así que un `12` dentro medía
`scrollWidth` 10 en un `clientWidth` 6: los dígitos se derramaban 2 por cada
lado, en `on-error` sobre el fondo, justo encima del icono. Se añadió
`overflow: clip`; el punto sigue midiendo 6 × 6 y el texto deja de sangrar.
No se convierte en pastilla porque `:empty` no distingue un punto vacío de uno
con espacios, y esa conversión rompería el caso normal.

### 8.4 Otros casos extremos medidos

| Caso | Medida | Resultado |
|---|---|---|
| `999+` | 35 × 16 | sin recorte; ver 8.6 |
| `+` | 16 × 16 | correcto |
| Etiqueta vacía (`:empty`) | `display: none` | correcto |
| Etiqueta con solo espacios | 16 × 16, `display: flex` | no se oculta: `:empty` exige el nodo sin nodos de texto. Anotado en el preview; no es corregible en CSS |
| `--dot` con etiqueta | 6 × 6, texto recortado | corregido en 8.3 |
| `--hidden` y `hidden` | `display: none` | correcto en ambos |
| `--small` con texto | no existe como variante | el punto es `--dot`; no hay clase `--small` que probar |
| Zoom 200 % (640 × 450) | sin desborde, caja intacta | correcto |
| `forced-colors: active` | `CanvasText` sobre `Canvas`, 21:1 | correcto; el punto se ve |
| Movimiento reducido | `animation: none`, `transform: none` | correcto |

### 8.5 Accesibilidad medida

- **Nombre accesible (árbol AX de Chrome, no `innerText`).** En
  `preview/badge.html` los nombres son exactamente los `aria-label`
  («Bandeja de entrada, 12 sin leer»): el badge con `aria-hidden` no entra.
- **Puntero.** `elementFromPoint` sobre el centro del badge devuelve el icono o
  el propio destino; el badge nunca es el que recibe el clic.
- **Contraste contra el fondo real** (no contra `surface` genérico): texto
  6,03:1 en oscuro y 6,05:1 en claro; contenedor 7,17:1 / 6,46:1 en oscuro y
  5,5:1 en claro, también sobre `secondary-container`. Todos por encima de
  4,5:1 y 3:1.
- **Reserva, fuera de `badge.css`.** En `preview/tabs.html` y
  `preview/navigation-bar.html` el badge va dentro del ancla del icono, que
  precede a la etiqueta, así que el árbol AX lee **«12 Bandeja»** y
  **«4 Avisos»**: el número antes del destino, al revés de lo que dice
  `ds-docs/badge.md` («se lee después del destino»). Es markup anterior a este
  commit y de otros componentes; queda para la pasada de documentación.

### 8.6 Descartado, con medición

- **Imponer el ancho máximo de 34.** Se midió también con cifras
  proporcionales: `999+` da **34,75** (35 con `tabular-nums`). Los 34 del kit
  no son un ancho natural: con `clipsContent` recortan medio píxel por lado y
  cortarían el `+`. Se mantiene D1 (no se recorta; el dato se trunca antes).
- **Volver a −8 arriba.** El kit y la especificación dicen 14 × 12 hacia
  dentro; −8 dejaba el solape en 12 × 8.
- **Volver a 3 / 3 en el punto.** El kit lo sienta en 0 / 0, con 6 × 6.
- **Hacer que el crecimiento no se salga nunca del contenedor.** Con el borde
  de inicio en el centro, un `999+` asoma 23 por el cierre: en una caja de 56
  son 7 de recorte si el consumidor tiene `overflow: hidden` (medido). En los
  contenedores reales del paquete —caja del icono de 56 × 32, tab, celda de
  90— el recorte medido es **0**; ningún preview desborda a 320.
- **Cambiar los previews de tabs y navigation-bar** para arreglar el orden del
  nombre accesible: son otros componentes y el defecto es previo a este commit.

### 8.7 Regresión medida

| Página | 320 × 800 | Consola |
|---|---|---|
| `preview/badge.html` | sin desborde (`scrollWidth = clientWidth`); badge 12 asoma 9,63 por el cierre dentro de su celda | `[]` |
| `preview/tabs.html` | badge 12 asoma 9,63; recorte del `scroller` **0** y sin ancho extra de scroll | `[]` |
| `preview/navigation-bar.html` | «4» sigue en 16 × 16 con 4 de asomo; «12» asoma 9,63; recorte del teléfono 0 | `[]` |
| `preview/icon-button.html` | no enlaza `badge.css` ni monta ningún badge; sin desborde ni cambios | `[]` |

`node tools/css-audit.js design-system` → `PROBLEMAS: 0`.
`node tools/motion-audit.js design-system` → `P1 0`; ninguna línea de badge.

Instrumentos (fuera del repo, junto a `tools/`): `tools/probes/badge-adversary.js`
(geometría, casos límite, contraste y puntero, con animaciones terminadas antes
de medir), `tools/ax-runner.js` (emulación de `forced-colors` y
`prefers-reduced-motion` más árbol AX) y `tools/probes/badge-edge-mount.js`
(los casos límite montados para revisarlos a ojo).
