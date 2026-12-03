# Snackbar — paridad con el Material 3 Design Kit

**Veredicto: paridad alta.** Se corrigen cinco medidas que el kit publica y no
coincidían (hueco texto–controles, alto y forma de la acción, tamaño del círculo
del cierre y los dos márgenes al borde), se lleva el target de la acción a los
48 de M3 sin mover la caja de 40 y se añade la variante que faltaba: la
**apilada**, donde el kit baja la acción a una fila propia cuando el texto ocupa
dos líneas y la etiqueta es larga. El resto —contenedor de 48 / 68, radio 4,
relleno 16 × 14, colores inversos, elevación 3 y tipografía— ya era correcto.
Se mantienen todas las clases públicas (`.m3-snackbar`, `-region`, `--open`,
`--start`, `--end`, `__text`, `__message`, `__action`, `__action-label`,
`__close`, `__icon`) y solo se añade `--stacked`.

Fecha: 2026-12-03 · Rama `parity/overlays` · Base `1a8b70f`
Fuente: espejo `figma/material3` — página **Snackbar** (`55141:14256`),
`COMPONENT_SET` «Snackbar» (`53977:33575`, 10 variantes) y los bloques
`53977:33615` («Snackbar-action») y `53977:33628` («Snackbar-close-affordance»).
Consultas con `figma-local.mjs` (`tree`, `node`, `var`).
Medición: `tools/ds-probe.ps1` + `tools/probes/snackbar-kit.js` (44
comprobaciones) y `tools/cdp-states-hcfocus.js` +
`tools/probes/snackbar-adversary.js` (pseudo-estados forzados, alto contraste,
puntero grueso y árbol de accesibilidad). Re-verificación adversaria con
`snackbar-adv-hard.js`, `snackbar-adv-zoom.js`, `snackbar-adv-ring.js` y
`snackbar-adv-fc-close.js` (ver §8). Chrome local, `deviceScaleFactor 1`,
fuentes cargadas (`document.fonts.status = "loaded"`).

## 1. Anatomía en el kit

La página tiene un título, un `SECTION` con la cabecera y las muestras, un
`FRAME` de ejemplos (`53977:34279`) y otro con los bloques de construcción
(`53977:33613`). No hay párrafos de guía: lo único que dice el texto de la
página es «Snackbars provide brief messages about app processes at the bottom of
the screen». El kit **no modela** la distancia al borde, el ancho máximo, la
duración en pantalla ni la entrada/salida; solo la anatomía y los estados de
hover y pressed de los dos botones.

Cinco propiedades de variante dan las diez combinaciones:

| `Configuration` | `# of lines` | Cierre | Nodo | Caja | Relleno (L/R/T/B) | Hueco |
|---|---|---|---|---:|---|---:|
| Text only | One line | False | `53977:33611` | 344 × 48 | 16 / 16 / 14 / 14 | 4 |
| Text only | One line | True | `53977:33608` | 344 × 48 | 16 / 0 / 0 / 0 | 4 |
| Text only | Two lines | False | `53977:33598` | 344 × 68 | 16 / 16 / 14 / 14 | 10 |
| Text only | Two lines | True | `53977:33595` | 344 × 68 | 16 / 0 / 10 / 10 | 4 |
| Text & action | One line | False | `53977:33605` | 344 × 48 | 16 / 8 / 4 / 4 | 4 |
| Text & action | One line | True | `53977:33600` | 344 × 48 | 16 / 0 / 0 / 0 | 4 |
| Text & action | Two lines | False | `53977:33592` | 344 × 68 | 16 / 8 / 14 / 14 | 4 |
| Text & action | Two lines | True | `53977:33587` | 344 × 68 | 16 / 0 / 10 / 10 | 4 |
| Text & longer action | Two lines | False | `53977:33582` | 344 × 112 | 0 / 0 / 0 / 0 | 14 |
| Text & longer action | Two lines | True | `53977:33576` | 344 × 112 | 0 / 0 / 0 / 0 | 10 |

Las dos últimas son la **apilada**: el contenedor es una columna con dos marcos,
`content` de 344 × 54 (16 de relleno lateral y 14 arriba, con el texto de 40) y
una fila de controles de 344 × 44 (acción de 40 más 4 de aire abajo) o 344 × 48
(con el cierre, que es quien manda en la altura). El texto ocupa la fila
completa y los controles se pegan al borde final.

Rasgos comunes de las diez:

- **Forma:** `cornerRadius: 4` en el contenedor. Nada de píldora.
- **Color:** relleno `Schemes/Inverse Surface` (`#322F35` en Light, `#F5EFF7`
  como texto) y `Schemes/Inverse On Surface` para el texto. La acción va en
  `Schemes/Inverse Primary` (`#D0BCFF`).
- **Elevación:** dos sombras, `0 1 3 / 30 %` y `0 4 8 +3 / 15 %`, exactamente
  `--md-sys-elevation-level-3`.
- **Tipografía del mensaje:** Roboto Regular 14 / 20, tracking +0,25,
  alineado a la izquierda.
- **Acción** (`53977:33616`): text button de **59 × 40**, `cornerRadius: 100`
  (píldora completa), `state-layer` con 12 de relleno lateral y 10 vertical,
  etiqueta label-large 14 / 20 · 500 · +0,1.
- **Cierre** (`53977:33629`): target de **48 × 48** con un `Container` de
  **40 × 40** (`cornerRadius: 100`) y 8 de relleno; el icono mide 24. Nombre
  accesible en el único texto que no es el mensaje.
- **Estados:** las cuatro variantes de cada bloque son `Enabled`, `Hovered`,
  `Focused` y `Pressed`. El cambio va con *Smart Animate* de **200 ms** y
  `cubic-bezier(0.2, 0, 0, 1)`. El indicador de foco es un `BOOLEAN` aparte y
  mide 44 × 44 en el cierre (40 + 2 de aire) y 63 × 44 en la acción.
- No hay token de componente en `variables.json`: los 197 nombres que responden
  a «snackbar» son los roles de los esquemas. Los tamaños viven en el nodo.

## 2. Diferencias encontradas

| Categoría | Kit | Paquete (antes) | Resultado |
|---|---|---|---|
| **Hueco texto → controles** | 4 | 8 (`--space-2`) | **corregido** |
| **Alto de la acción** | 40 | 48 (target y caja) | **corregido** |
| **Target de puntero de la acción** | caja 40 · target 48 (M3) | 48, pero con la caja (píldora de 48) | **corregido**: caja 40 + target 48 de `::after` |
| **Forma de la acción** | píldora (radio 100) | 4 (extra-small) | **corregido** |
| Capa de estado de la acción | 40 × ancho de la etiqueta | 48 × ancho | **corregido** (deriva del alto) |
| Relleno vertical de la acción | 10 (40 − 20) | 0 + 1 del agente de usuario | **corregido** |
| **Círculo del cierre** | 40 dentro de 48 | 48 dentro de 48 | **corregido** |
| **Cierre al borde final** | 0 | 8 | **corregido** |
| **Acción + cierre pegados** | 0 | 8 | **corregido** |
| Acción al borde final | 8 | 8 | igual |
| Contenedor 1 línea | 48 | 48 | igual |
| Contenedor 2 líneas | 68 | 68 | igual |
| Radio del contenedor | 4 | 4 | igual |
| Relleno 16 / 14 | 16 / 14 | 16 / 14 | igual |
| Color, elevación, tipografía | `inverse-*`, nivel 3, 14 / 20 | tokens equivalentes | igual como rol |
| **Dos líneas + acción larga** | 112, acción en su fila | **no existía** | **añadida** (`--stacked`) |
| Indicador de foco | 44 (acción) / 44 (cierre) | 42 / 42 dentro de la caja | corregido a 44 / 46 |
| Entrada y salida | no modeladas | 8 px + fundido, 500 / 150 ms | se mantiene (D2) |
| Ancho máximo | no modelado (todo 344) | 672 | se mantiene (D3) |
| Distancia al borde | no modelada | 16 | se mantiene (D4) |

El origen del hueco de 8: la región y el contenedor usaban `--space-2` para
todo, pero el kit separa el texto de la acción con **4** y pega la acción al
cierre. Y el de la acción de 48: la caja era el target, así que la píldora
quedaba del alto del contenedor y el hover/ pressed pintaban un rectángulo de
48 en lugar de la píldora de 40 del kit.

## 3. Cambios aplicados

`src/components/snackbar.css` — solo contenedor, controles y la variante nueva.
La región, la visibilidad (`--open`, `[hidden]`, `@starting-style`), el recorte
a dos líneas, el deshabilitado defensivo, el movimiento reducido y el alto
contraste quedan intactos salvo donde se indica.

```diff
 .m3-snackbar {
   --m3-snackbar-icon-size: 24px;
+  --m3-snackbar-control-target: 48px; /* cierre: target de 48 × 48 del kit */
   ...
-  gap: var(--space-2);
+  gap: var(--space-1); /* Snackbar: hueco texto → controles de 4 dp */
 }
```

```diff
-.m3-snackbar__action,
-.m3-snackbar__close {
-  min-inline-size: 48px; /* target 48 × 48 */
-  min-block-size: 48px;
-  ...
-}
+.m3-snackbar__close::before {
+  inset: 4px; /* círculo de 40 dentro del target de 48 */
+}
+
+.m3-snackbar__action {
+  min-inline-size: 48px;
+  block-size: 40px; /* el alto de la píldora del kit */
+  padding: 0 12px;
+  ... /* label-large, inverse-primary, elipsis */
+}
+
+.m3-snackbar__action:last-child {
+  margin-inline-end: calc(var(--space-4) / -2); /* 8 al borde */
+}
+
+.m3-snackbar__action + .m3-snackbar__close {
+  margin-inline-start: calc(var(--space-1) * -1); /* 0 entre acción y cierre */
+}
+
+.m3-snackbar__close {
+  inline-size: var(--m3-snackbar-control-target);
+  block-size: var(--m3-snackbar-control-target);
+  margin-inline-end: calc(var(--space-4) * -1); /* 0 al borde */
+}
```

```diff
+/* El recorte vive en `__action-label`, no en el botón. */
+.m3-snackbar__action:not(:has(.m3-snackbar__action-label)) {
+  overflow: hidden;
+}
+
+/* Target táctil de 48: la caja visual sigue midiendo 40. */
+.m3-snackbar__action::after {
+  content: "";
+  position: absolute;
+  inset-block: -4px;
+  inset-inline: 0;
+  border-radius: inherit;
+}
```

```diff
+/* --- Dos líneas con acción larga (`--stacked`) -------------------------- */
+.m3-snackbar--stacked {
+  justify-content: flex-end;
+  row-gap: 14px;
+  padding-block-end: 4px;
+}
+
+.m3-snackbar--stacked:has(.m3-snackbar__close) {
+  row-gap: 10px;
+  padding-block-end: 0;
+}
+
+.m3-snackbar--stacked .m3-snackbar__text {
+  flex: 1 0 100%;
+  padding-block: 14px 0;
+}
+
+.m3-snackbar--stacked .m3-snackbar__action {
+  max-inline-size: 100%;
+  flex-shrink: 1;
+}
+
+.m3-snackbar--stacked:has(.m3-snackbar__close) .m3-snackbar__action {
+  max-inline-size: calc(
+    100% - var(--m3-snackbar-control-target) + var(--space-1)
+  );
+}
```

Detalles de la implementación:

- **La píldora es la caja, no la capa.** En vez de dejar el botón a 48 y pintar
  la capa a 40, la caja baja a 40 y la capa se queda en 0. Así el alto medido
  del botón coincide con el del kit (40) y el hover y el pressed tienen el
  tamaño correcto sin trucos.
- **Target de 48 sin tocar la caja.** El alto de 40 solo cumple el mínimo de 24
  de WCAG 2.2; M3 pide 48 para un text button. El `::after` invisible (inset
  −4 en el eje de bloque) lleva el área de puntero a los 48 de la barra y deja
  la píldora en 40, igual que `icon-button.css`. Para que no lo recorte nada,
  el `overflow: hidden` sale del botón: el recorte de la etiqueta ya vive en
  `__action-label`. Solo el contrato antiguo (texto suelto, sin span) lo
  conserva, vía `:not(:has(...))`. Verificado con hit-test a ±1, ±3 y ±5 px.
- **El cierre conserva los 48.** Es un icon button: el kit separa target (48) y
  círculo (40) y reproducirlo con `::before { inset: 4px }` deja las dos capas
  en su sitio.
- **Márgenes en `rem`.** Los 8 y 16 que se descuentan del relleno van en
  múltiplos de `--space-4`, y el hueco anulado en `--space-1`, para que la
  alineación al borde aguante el zoom del texto igual que el relleno.
- **`--stacked` con `flex-wrap`.** El texto pide el 100 % de la fila y no se
  encoge (`flex: 1 0 100%`), así que los controles caen a la segunda línea sin
  cambiar el `flex-direction` ni añadir un contenedor nuevo al contrato. El
  hueco entre filas baja de 14 a 10 cuando hay cierre porque su target de 48
  manda en la altura de la fila: en los dos casos la acción queda a 4 del borde
  inferior y el cierre a 0.
- **`max-inline-size` del cierre.** En su fila la acción puede usar todo el
  ancho, pero con cierre descuenta 48 menos el hueco anulado; sin eso, con el
  texto al 200 % el cierre saltaba a una tercera línea.
- **Foco.** El anillo global mide 3 con desplazamiento 2. Sobre la píldora de 40
  eso se salía 1 px de la barra, así que la acción usa −1 (anillo de 44, el
  mismo que dibuja el kit) y el cierre −4 (46, ceñido al círculo de 40 y a 1 px
  del borde de la barra). Los dos conservan su color inverso.

`preview/snackbar.html`:

- Sección nueva **Dos líneas con acción larga** con los dos casos del kit
  (112 sin cierre y 112 con cierre), en escenarios de 344.
- Se actualiza la copia de **Con acción** (píldora de 40 con target de 48
  dentro de 48) y el bloque de contrato: `--stacked` y la etiqueta siempre en
  `__action-label`, que es el nodo que trunca.
- La nota de cabecera dice que cada escenario es una pantalla distinta: una
  sola snackbar por pantalla y ninguna región fija a la ventana. Todos los
  escenarios llevan `data-demo` para que el probe los encuentre sin depender
  del orden ni del texto.

`tools/probes/snackbar-kit.js` y `tools/probes/snackbar-adversary.js` (nuevos,
fuera del paquete): el primero compara las diez geometrías contra el kit y
devuelve `failed: []`; el segundo fuerza los pseudo-estados y mide el anillo, el
alto contraste y el árbol de accesibilidad.

## 4. Medición antes y después

Unidades en px, `1280 × 900`, `deviceScaleFactor 1`. «Antes» es el CSS de
`1a8b70f` medido con el mismo probe (se cambió solo el archivo, se midió y se
restauró; hash verificado).

| Medida | Kit | Antes | Después |
|---|---|---|---|
| Hueco texto → controles | 4 | **8** | **4** |
| Acción, caja | 59 × 40 | 84,58 × **48** | 84,58 × **40** |
| Acción, target de puntero | 48 (M3) | 48 (la caja) | 48 (`::after`, caja 40) |
| Acción, radio | píldora | **4** | **999** |
| Acción, relleno vertical | 10 | 1 (UA) | 0 |
| Acción, capa de estado | 40 de alto | 48 de alto, radio 4 | 40, radio 999 |
| Acción al borde final | 8 | 8 | 8 |
| Cierre, target | 48 × 48 | 48 × 48 | 48 × 48 |
| Cierre, círculo | 40 | **48** | **40** (`inset: 4px`) |
| Cierre al borde final | 0 | **8** | **0** |
| Acción → cierre | 0 | **8** | **0** |
| Una línea | 344 × 48 | 344 × 48 | 344 × 48 |
| Dos líneas | 344 × 68 | 344 × 68 | 344 × 68 |
| Radio del contenedor | 4 | 4 | 4 |
| Relleno | 16 / 14 | 16 / 14 | 16 / 14 |
| Sombra | nivel 3 | nivel 3 | nivel 3 |
| Texto | 14 / 20 · 400 · `inverse-on-surface` | igual | igual |
| Acción | 14 / 20 · 500 · `inverse-primary` | igual | igual |
| **Apilada sin cierre** | 344 × 112 | **68 (no existía)** | **112**, acción a 4 abajo y 8 a la derecha |
| **Apilada con cierre** | 344 × 112 | **68 (no existía)** | **112**, cierre a 0 / 0, acción a 4 |
| Apilada, hueco entre filas | 14 / 10 | — | 14 / 10 |
| RTL, cierre al borde de inicio | sí | 8 | 0 |
| Contraste del texto (oscuro) | — | 7,06 | 7,06 |
| Contraste de la acción (oscuro) | — | 6,09 | 6,09 |
| Contraste del texto (claro) | — | 7,1 | 7,1 |
| Contraste de la acción (claro) | — | 8,67 | 8,67 |
| Comprobaciones del probe | — | 28 / 44 | **44 / 44** |

## 5. Verificación

```powershell
# 1280 × 900, probe de paridad
.\tools\ds-probe.ps1 -Page preview/snackbar.html -Repo design-system\.worktrees\overlays `
  -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\snackbar-kit.js
#   → passed 44 / total 44 · failed [] · console []

# 320 × 800
.\tools\ds-probe.ps1 -Page preview/snackbar.html -Repo design-system\.worktrees\overlays `
  -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\snackbar-kit.js
#   → passed 44 / 44 · failed [] · noOverflow true · console []

node tools/css-audit.js design-system\.worktrees\overlays
#   → PROBLEMAS: 0 · las dos «usadas y no definidas» son de slider y time-picker

node tools/motion-audit.js design-system\.worktrees\overlays
#   → P1 0 · P2 6 · P3 4, ninguno en snackbar.css
```

Estados reales con `cdp-states-hcfocus.js` + `snackbar-adversary.js`
(servidor propio en un puerto libre, cerrado al terminar):

| Prueba | Acción | Cierre |
|---|---|---|
| `:focus-visible` | anillo 3 sólido `inverse-primary`, caja exterior 44 de alto, desplazamiento −1 | anillo 46 × 46, desplazamiento −4 |
| Contraste del anillo sobre `inverse-surface` | 6,09 : 1 | 7,06 : 1 |
| Capa `:hover` / `:active` / foco | 0,08 / 0,10 / 0,10 | 0,08 / 0,10 / 0,10 |
| Capa, caja | 84,58 × 40, `inset: 0` | 40 × 40, `inset: 4px` |
| Alto contraste forzado | anillo → `Highlight`, texto → `CanvasText`, capa a 0 | igual, anillo → `Highlight` |
| Puntero grueso | target 84,58 × **48** (caja 40 + `::after`) | 48 × 48 |
| Árbol de accesibilidad | `role=status`, `live=polite`, `atomic=true`, `relevant=additions text` | `button` «Cerrar», focusable |

Comprobaciones de contrato medidas en la página: 13 snackbars abiertas, todas
con `role="status"` y `aria-live="polite"`; **máximo una por región** (13
regiones, 13 barras); **ninguna región con `position: fixed`** (los escenarios
las anclan a su marco); 10 acciones focusables; todos los cierres con
`aria-label`.

También se midió a **320 × 800** y con la raíz al **200 %** (320 y 1280), y con
el servidor local, sin tocar el de `ds-probe`:

- 320: la barra ocupa el ancho útil (240), el texto recorta a dos líneas, la
  apilada sigue en 112 y la etiqueta larga cabe en su fila. `noOverflow: true`.
- 200 %: los contenedores crecen con el texto (108 en una línea con dos líneas
  de texto, 112 → 152 en la apilada), la píldora se queda en 40 y trunca la
  etiqueta con puntos suspensivos, y la fila de controles no salta de línea.

## 6. Descartado, con argumento

- **D1 — Tracking del mensaje.** El kit marca +0,25; el paquete usa
  `--md-sys-typescale-body-medium-tracking` (+0,2, medido 0,2002). Es un token
  global de la escala tipográfica; cambiarlo aquí desalinearía la snackbar del
  resto de componentes. La etiqueta de la acción sí coincide (+0,0994 vs +0,1).
- **D2 — Movimiento.** El kit solo modela el cambio de estado con *Smart
  Animate* de 200 ms y `cubic-bezier(0.2, 0, 0, 1)`. El paquete usa
  `--md-sys-motion-effects-fast` (150 ms) para las capas y deja la entrada y la
  salida en `spatial-default` + `effects-fast`, igual que `button.css`. Es una
  decisión de movimiento del paquete, coherente entre componentes; la salida de
  la snackbar ni siquiera está modelada en el kit.
- **D3 — Ancho máximo.** El kit dibuja las diez variantes a 344 fijas y no
  publica un máximo. El paquete mantiene 672 como tope de lectura en pantallas
  anchas. Sin cambio.
- **D4 — Distancia al borde.** El kit no modela la región; lo único que dice es
  «at the bottom of the screen». Se mantienen los 16 de la región, que es la
  guía de M3 y lo que ya usaban los consumidores.
- **D5 — Target vertical de la acción.** El kit mide 40 y el paquete también
  (caja y layout). Pero M3 pide 48 de target para un text button y el alto del
  contenedor lo permite, así que el target sube a 48 con un `::after` invisible
  y la caja sigue en 40: ninguna medida de paridad cambia y el área de puntero
  llena el alto de la barra. El primer intento de este informe descartaba el
  `::after` porque `overflow: hidden` lo recortaba; la premisa era cierta pero
  el recorte sobraba: la elipsis ya vive en `__action-label` y
  `icon-button.css` aplica el mismo patrón (clip en el nodo del texto, target
  en el botón). Se conserva `overflow: hidden` solo para el contrato antiguo
  (texto suelto, sin span), con `:not(:has(...))`.
- **D6 — Composición con envoltorio para la fila de controles.** El kit envuelve
  acción y cierre en un marco propio. Reproducirlo en el paquete obligaría a
  cambiar el contrato (un nodo nuevo) para un caso que `flex-wrap` resuelve sin
  marcado extra; se prefiere no tocar el HTML del consumidor.
- **D7 — Sangría del texto en la apilada.** El kit da 16 al `content` y 8 a la
  fila de controles. El paquete deja el relleno del contenedor en 16 y descuenta
  con márgenes negativos (8 tras la acción, 0 tras el cierre), que da las mismas
  coordenadas sin duplicar el relleno por dentro.

## 7. Cabos sueltos fuera de alcance

- `ds-reports/m3-kit-parity/PLAN.md` sigue marcando `Snackbar` como pendiente; la
  tabla la actualiza la pasada de coordinación.
- No existe `docs/snackbar.md` en el repositorio, así que el comentario de
  cabecera del CSS que lo cita sigue apuntando a un documento que vive fuera.
- En `forced-colors` el bloque existente añade `border: 1px solid CanvasText`;
  con el contenido a 48 la barra mide 50. Es previo a este commit y no afecta a
  la paridad (el kit no tiene modo de alto contraste).
- La acción mide 84,58 de ancho con «Deshacer» porque el kit solo trae la
  etiqueta «Label» (59): el ancho es del contenido, no del componente.

## 8. Re-verificación adversaria

Pasada independiente sobre `6d8ceb2` con `figma-local.mjs` (posiciones exactas de
las variantes) y tres sondas nuevas, fuera del paquete:
`tools/probes/snackbar-adv-hard.js` (hit-test, huecos, apilada, contrato y RTL),
`snackbar-adv-zoom.js` (raíz al 200 %) y `snackbar-adv-ring.js` +
`snackbar-adv-fc-close.js` (anillo forzado y alto contraste). Chrome local,
`deviceScaleFactor 1`, fuentes cargadas.

**Hallazgo P2 — target de la acción.** La caja medía 40 × 84,58 y el área de
puntero era exactamente esa: `elementFromPoint` devolvía la barra 1 y 3 px por
encima y por debajo del botón. Cumplía WCAG 2.2 AA (24) pero no los 48 de M3.
El motivo que D5 daba para no arreglarlo era real a medias —un `::after` de
−4 px se recortaba—, pero el `overflow: hidden` que lo recortaba sobraba.
Corregido: `::after { inset-block: −4px }`, caja intacta en 40 y `overflow`
movido al caso sin `__action-label`. Ahora el hit-test gana el botón a ±1 y
±3 px y el alto efectivo del target mide 48 (±0,5 de resolución del sondeo);
la caja sigue midiendo 40 y el `::before` de estado sigue en `inset: 0`.

Lo demás se confirma con medida:

| Punto | Resultado |
|---|---|
| **Huecos** | texto → controles 4 · cajas acción/cierre **0** · círculo del cierre a 4 del borde de la píldora (`visual: 4`) · acción al borde 8 · cierre al borde 0 |
| **Hit-test de la frontera** | `close.left == action.right` exactos (485,6875). Con `elementFromPoint` el cierre gana solo 0,5 px dentro de la acción por redondeo a píxel entero; a −1 px y más allá gana la acción. Los 4 px «vacíos» del cierre son su target de 48, igual que en el kit (instancia de 48 con círculo de 40) |
| **`--stacked` 1280** | 112 exactos; acción a 4 del borde inferior y 8 del final; con cierre, cierre a 0 / 0 y acción a 48 del final; `scrollHeight == clientHeight` |
| **`--stacked` 320** | barra 240, sigue en 112, etiqueta «Reintentar la carga» en 144,92 dentro de su fila, `noOverflow: true` |
| **`--stacked` 200 %, 1280** | 152 (94 de texto + 14 + 40 + 4), acción 40, etiqueta de 230 en 253,69: **cabe**. Con cierre la etiqueta baja a 216 y trunca: artefacto del ancho fijo de 344 del escenario, no del componente |
| **`--stacked` 200 %, 320** | 152, acción 139,66 (99,66 con cierre), sin desborde de página; la etiqueta trunca con puntos suspensivos |
| **`--stacked` RTL** | cierre al borde de inicio (0) y acción a su lado, 48..192,92: espejo exacto del LTR |
| **Colores** | oscuro 7,06 (cuerpo) / 6,09 (acción) / 7,06 (cierre) · claro 7,1 / 8,67 · los tres roles son `inverse-*` |
| **forced-colors** | borde `1px` presente, sombra fuera, cuerpo 21 : 1, capa suprimida, anillo del cierre **`Highlight`** (no `CanvasText`, como decía la tabla) |
| **Anillo de foco** | acción 3 sólido, desplazamiento −1, caja exterior 44, **2 px de holgura** con el borde de la barra; cierre 3 sólido, −4, exterior 46, 1 px de holgura; ninguno recortado (`overflow: visible` en la barra y en la acción). Captura revisada |
| **ARIA** | 13 barras, todas `role=status` + `aria-live=polite`; el árbol devuelve `atomic=true` y `relevant=additions text` **implícitos** por `role=status` (no hay `aria-atomic` declarado y no hace falta) |
| **Una por región** | 13 regiones, 13 barras, máximo 1; ninguna región `fixed`; 10 acciones focusables; 0 botones sin nombre; 0 botones fuera de su barra |
| **Apilada 200 %, 320** | El escenario se quedaba corto: la barra de 152 con 32 de aire se salía 14 px del marco de 170. Corregido con `stage--tall` en los dos escenarios apilados (holgura 35,91) |
| **Contrato antiguo** | texto suelto: sigue recortando (`overflow: hidden` vía `:not(:has())`). Con `__action-label`: `overflow: visible` y la elipsis la hace el span |
| **Regresión** | `snackbar-kit.js` 44/44 a 1280 y a 320 antes y después; `css-audit` PROBLEMAS 0; `motion-audit` P1 0 sin nada en `snackbar.css`; `preview.html` y `gallery.html` a 320 sin errores de consola |

Quedan como P3, sin tocar: la demo de 13 snackbars simultáneas (una por
escenario, declarado en la cabecera), el borde de 1 px que lleva la barra a 50
en alto contraste y el truncado de la etiqueta a 320 con la raíz al 200 %,
que es del ancho fijo del escenario.
