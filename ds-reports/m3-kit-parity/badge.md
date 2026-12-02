# Badge — paridad con el Material 3 Design Kit

**Veredicto: paridad total** en geometría, forma, color, tipografía y anclaje;
tres desviaciones aceptadas y argumentadas (ancho máximo, familia tipográfica y
*números tabulares*), más dos extras del paquete que el kit no publica (entrada
animada y bloque de alto contraste).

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
de varias letras, «New» 31 × 16, vive en un ítem de menú sin icono), así que la
dirección de crecimiento no está definida por el kit.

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
