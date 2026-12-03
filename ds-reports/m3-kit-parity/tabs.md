# Tabs — paridad con el Material 3 Design Kit

**Veredicto: paridad alta, con diez desviaciones reales corregidas y ocho
aceptadas.** El paquete dibujaba el **indicador primario a lo ancho de la
pestaña** (116 px en una de 120) cuando el kit lo ciñe al contenido (20 en una
etiqueta de 24, 33 en una de 37); no tenía **solo icono** (lo forzaba a 64) y
apilaba la **secundaria con icono** (64) donde el kit la pone en línea en 48.
Además usaba **8 de sangría** donde el kit publica **16**, separaba icono y
etiqueta **4** donde el kit mide **2**, y el anillo de foco era **primary con
radio 0** en vez de **secondary con radio 12**. El nombre accesible de las
pestañas con badge quedaba en «12 Bandeja» (el badge antes de la etiqueta) y
las pestañas solo-icono no tenían nombre. Las seis quedan resueltas y medidas
en las cinco configuraciones del set (etiqueta, icono + etiqueta, solo icono,
secundaria y secundaria con icono) y en sus estados.

No se tocó `badge.css`, `index.css`, `tokens.css`, `colors.css` ni ningún otro
componente. La clase pública y el contrato de markup no cambian: siguen
`role="tablist"`, `role="tab"`, `aria-selected`, `aria-controls`, el roving
tabindex y las flechas/Home/End de `src/behaviors/tabs.js` (sin modificarlo).

Fecha: 2026-12-03 · Rama `parity/inputs` · Base `5176d86`, árbol limpio.
Re-verificación adversaria: **§10** (commit auditado `5c142a1`; 0 P1 · 0 P2 ·
7 P3, uno corregido en el CSS).
Fuente: espejo `figma/material3` — página **Tabs** (`55141:14258`),
`COMPONENT_SET` **Tabs** (`54563:40023`) y los bloques
**Primary tabs/Label only** (`54563:40268`), **Primary tabs/Icon and label**
(`54563:40142`), **Primary tabs/Icon only** (`54563:40209`), **Secondary
tabs/Label only** (`54563:40319`) y **Secondary tabs/Icon and label**
(`54563:40366`), 8 variantes cada uno. Medición: `tools/ds-probe.ps1` +
`tools/probes/tabs-kit.js`, Chrome local, `deviceScaleFactor 1`, fuentes
cargadas; estados reales, colores forzados y árbol de accesibilidad con
`tools/cdp-states.js` y `tools/ax-runner.js`.

## 1. Matriz del kit

`Tabs` (`54563:40023`) tiene **10 variantes** y `scrollBehavior: SCROLLS`, con
tres ejes:

| Propiedad | Valores | Variantes |
|---|---|---:|
| `Configuration` | `Fixed` · `Scrollable` | 2 |
| `Style` | `Primary` · `Secondary` | 2 |
| `Layout` | `Label only` · `Label & icon` · `Icon only` | 3 |
| Total dibujado | (2 × 2 × 3 = 12, menos icono solo en secundaria) | **10** |

Los bloques de pestaña publican **8 variantes** cada uno:

| Propiedad | Valores |
|---|---|
| `Selected` | `True` · `False` |
| `State` | `Enabled` · `Hovered` · `Focused` · `Pressed` |

El grupo monta las pestañas en un `SLOT` de 47 (63 con icono) y **un divisor de
1** debajo: el alto total es 48/64 y el estado de la pestaña no cambia la caja.
La primaria con icono es `56 × 64`; la secundaria con icono, `88 × 48` con el
glifo **delante** de la etiqueta; la de solo icono, `56 × 48`.

## 2. Anatomía del kit, en dp

Leída del auto-layout de los bloques y del grupo:

| Medida | Valor del kit | Nodo |
|---|---|---|
| Alto | **48** etiqueta · **64** icono + etiqueta · **48** solo icono · **48** secundaria (con o sin icono) | `54563:40116`, `40093`, `40070`, `40047`, `40024` |
| Grupo | pestañas + **divisor 1**: 47/63 + 1 | `54563:40117`, `40123` |
| Sangría lateral | **16** en las cinco configuraciones | `54563:40315` |
| Contenido etiqueta | padding **14 / 14**, sin gap | `54563:40316` |
| Contenido icono + etiqueta | padding **10 / 8**, gap **2** | `54563:40173` |
| Contenido solo icono | padding **12 / 12** | `54563:40237` |
| Secundaria con icono | padding **12 / 12**, icono–etiqueta **8** | `54563:40393`, `40395` |
| Indicador primario | **3** de alto, ancho = contenido **− 4** (20 sobre 24; 33 sobre 37), centrado, 1 px sobre el divisor | `54563:40296`, `40179` |
| Indicador secundario | **2** de alto, **todo el ancho** (56, 88, 120), sin radios | `54563:40344`, `40399` |
| Icono | **24** de caja (glifo de 20 dentro) | `54563:40239`, `40396` |
| Etiqueta | `title-small`: 14 / 20 / 500 / 0,1 | `54563:40294`, `40397` |
| Etiqueta sin seleccionar | `on-surface-variant` (#49454F) | `54563:40294` |
| Etiqueta primaria activa | `primary` (#6750A4) | `54563:40294` |
| Etiqueta secundaria activa | `on-surface` (#1D1B20) | `54563:40397` |
| Capa de estado | `on-surface` 8 % hover · 10 % foco · 8 % pressed + ripple | `54563:40310`, `40305`, `40298` |
| Capa seleccionada | `primary` al 8/10 % | `54563:40285`, `40278` |
| Foco | **3** px `secondary` (`#625B71`), radio **12**, a 3 del borde | `58683:23015`, `58730:36935` |
| Divisor | 1 px `outline-variant` (#CAC4D0) | `I54563:40123;51816:5861` |
| Badge | punto 6 × 6 o grande de 16; `error` (#B3261E); 4 entre etiqueta y badge; sobre el icono, 12/14 | `54563:40297`, `40240` |

La etiqueta usa el mismo estilo (`53699:36025`) seleccionada o no: **no hay
énfasis** en la activa. La tercera señal de selección es el glifo relleno, que
aporta `m3-icon--filled` en el markup, no el CSS.

## 3. Diferencias encontradas

| # | Diferencia | Antes en el paquete | Kit / tokens | Severidad |
|---|---|---|---|---|
| 1 | Indicador primario | Ancho de la pestaña − 4: **116** en una de 120 | Ancho del **contenido** − 4: 20 sobre 24, 33 sobre 37, centrado | **P1** visual |
| 2 | Solo icono | **64** y en columna, como si tuviera etiqueta | **48**, en fila | **P2** |
| 3 | Secundaria con icono | **64** y apilada | **48**, glifo delante, hueco 8 | **P2** |
| 4 | Sangría lateral | **8** en fijas (16 solo en desplazables) | **16** en las cinco | **P2** |
| 5 | Icono–etiqueta apilado | **4** (decisión propia) | **2** | P3 |
| 6 | Foco | 3 px `primary`, radio **0**, offset −3 | 3 px `secondary`, radio **12**, 3 dentro | **P2** |
| 7 | Capa de estado | `currentColor`: `on-surface-variant` sin seleccionar | `on-surface` sin seleccionar; `primary` seleccionada | P3 |
| 8 | Altura del indicador | Apoyado en el borde, **sobre** el divisor | **1** px sobre el divisor | P3 |
| 9 | Nombre accesible con badge | «12 Bandeja» (icono) y «Mensajes4» (en línea) | «Bandeja, 12 sin leer»: etiqueta primero | **P2** a11y |
| 10 | Solo icono sin nombre | El preview no tenía la variante | `aria-label` obligatorio | **P2** a11y |
| 11 | Radio superior del indicador | 3 / 3 / 0 / 0 | El kit lo dibuja **cuadrado** | Decisión (§7) |
| 12 | Ripple de pulsado | Capa plana al 10 % | Ripple + 8 % | Decisión (§7) |

Lo que ya estaba bien y no se tocó: altura 48/64, target mínimo 48, icono 24,
etiqueta `title-small` 14/20/500/0,1, `primary`/`on-surface` en la activa,
`outline-variant` en el divisor, capas 8/10/10, `surface` en el contenedor,
badge tras la etiqueta con 4, `aria-selected` como único estado, roving
tabindex y flechas.

## 4. Cambios

Solo `src/components/tabs.css` y `preview/tabs.html`.

- **Indicador primario al contenido.** La pestaña primaria pasa a **rejilla**:
  el contenido ocupa columnas de ancho propio y el indicador se coloca
  `grid-column: 1 / 2` con `inset-inline: 2px`. Su caja de referencia es la
  columna del contenido, así que mide la etiqueta (o el icono) menos 4 **sin
  JS y sin envoltorio**. En el eje de bloque no lleva fila: la caja es el
  borde de la pestaña y `inset-block-end: 1px` lo deja sobre el divisor, con
  independencia de que la pestaña se estire (200 % de texto).
- **Solo icono.** La regla apilada exige ahora `:has(.m3-tabs__label)`: una
  pestaña con icono y sin etiqueta se queda en 48, con el icono centrado y el
  indicador de 20 (24 − 4).
- **Secundaria con icono en línea.** La pestaña secundaria vuelve a **flex**
  (su indicador no mide el contenido): glifo delante, hueco 8 repartido entre
  el gap de 4 y 4 de `margin-inline-end` del icono, etiqueta y badge detrás.
  48 de alto, sin subir a 64.
- **Sangría de 16 en px.** `--m3-tabs-padding-inline: 16px`, como las demás
  medidas del componente. En `rem` el relleno se duplicaba a 200 % de texto y
  se comía la etiqueta; con px conserva el ancho para envolver.
- **Icono–etiqueta 2** en el apilado (`row-gap`), con 10 arriba y 8 abajo:
  10 + 24 + 2 + 20 + 8 = **64**, y 8 de aire bajo la etiqueta para el
  indicador.
- **Foco del kit.** Anillo de 3 `secondary` con `outline-offset: -3px` y radio
  **12**, declarado solo en `:focus-visible` para no redondear el fondo del
  consumidor.
- **Capa de estado con los roles del kit.** `on-surface` sin seleccionar y
  `primary` en la seleccionada, en vez de `currentColor`.
- **Indicador 1 px sobre el divisor** en primaria y secundaria.
- **Badge decorativo y nombre en orden.** El preview marca los badges con
  `aria-hidden` y pone la cifra en el `aria-label` de la pestaña, después de la
  etiqueta: «Bandeja, 12 sin leer», «Mensajes, 4 sin leer», «Baratos, 2
  opciones».
- **Preview**: sección nueva **Solo icono** (4 pestañas de 48 con
  `aria-label`), fila nueva de **secundaria con icono** (Equipaje, Asientos,
  Recibos), notas con las cifras reales, el ancho del indicador y el anillo, y
  un ajuste de página (margen de 12 a ≤ 360 px y `overflow-wrap` en las
  muestras de código) para que a 320 no se parta «Resumen» ni desborde la
  página a 200 %.

## 5. Medición

### 5.1 Matriz del kit (`tabs-kit.js`)

8 fixtures montados en memoria (etiqueta, icono + etiqueta, solo icono,
secundaria, secundaria con icono, dos con badge y desplazable) con **48
comprobaciones** por viewport:

```
.\tools\ds-probe.ps1 -Page preview/tabs.html -Repo design-system\.worktrees\inputs -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\tabs-kit.js
  → 48 checks · failed [] · console []
.\tools\ds-probe.ps1 -Page preview/tabs.html -Repo design-system\.worktrees\inputs -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\tabs-kit.js
  → 48 checks · failed [] · console []
```

Antes de los cambios, el mismo probe daba **22 fallos**. Lecturas antes →
después (viewport 1280, fixture de 360):

| Caso | Antes | Después | Kit |
|---|---|---|---|
| Alto etiqueta / icono + etiqueta / solo icono | 48 / 64 / **64** | 48 / 64 / **48** | 48 / 64 / 48 |
| Alto secundaria / secundaria con icono | 48 / **64 (columna)** | 48 / **48 (fila)** | 48 / 48 |
| Sangría lateral | **8** | **16** | 16 |
| Indicador primario (pestaña 120, etiqueta 63,19) | **116** | **59,19** | contenido − 4 |
| Indicador solo icono | **116** | **20** | 20 |
| Indicador primario icono + etiqueta | 116 | 59,19 (= máx(24, 63,19) − 4) | ídem |
| Indicador secundario | 120 × 2 | 120 × 2 (ancho de pestaña) | ancho completo |
| Altura de indicador 1 / 2 | 3 / 2 | 3 / 2 | 3 / 2 |
| Distancia del indicador al borde inferior | **0** | **1** | 1 sobre el divisor |
| Radio superior del indicador | 3 | 3 | 0 (M3: 3) |
| Icono–etiqueta apilado / en línea | **4** / — | **2** / **8** | 2 / 8 |
| Alineación del indicador con la etiqueta | centro de la pestaña | centro del contenido (0,00 de desvío) | contenido |
| Pestañas fijas iguales / desplazable con scroll | sí / sí | sí / sí | sí / sí |

### 5.2 Estados reales (`cdp-states.js`)

Cinco pestañas, `CSS.forcePseudoState` y ratón real:

| Nodo | Reposo | Hover | Pulsado | Foco |
|---|---|---|---|---|
| Primaria activa | capa 0 · texto `primary` | capa **0,08** | capa **0,10** | capa **0,10** + anillo `solid 3px` `secondary`, offset −3, radio **12** |
| Primaria inactiva | capa 0 · `on-surface-variant` | 0,08 | 0,10 | 0,10 + anillo |
| Secundaria activa | capa 0 · `on-surface` | 0,08 | 0,10 | 0,10 + anillo |
| Solo icono (48) | capa 0 | 0,08 | 0,10 | 0,10 + anillo |
| Con badge (64) | capa 0 | 0,08 | 0,10 | 0,10 + anillo |

Anchos medidos: primaria **55,75** sobre una etiqueta de 59,75; solo icono
**20**; secundaria **359,34** (pestaña completa); badge **48,28**. Con ratón
real en la pestaña inactiva: reposo 0, hover **0,08**, pulsado **0,10**,
foco **0,10**.

### 5.3 Colores forzados y accesibilidad

`ax-runner --media forced-colors:active`: `Highlight` = rgb(26, 235, 255),
`CanvasText` = rgb(255, 255, 255). La barra usa `Highlight`; el texto normal
`CanvasText`; **el activo, `Highlight`** (medido sobre la etiqueta, no solo
sobre el contenedor). `cdp-states` resuelve la paleta del sistema de otra
forma y da el texto en blanco, pero la barra sigue en `Highlight`: la señal no
depende del color.

Árbol de accesibilidad:

| Comprobación | Resultado |
|---|---|
| Grupo | `role=tablist`, nombre «Detalle del viaje», orientación horizontal |
| Pestaña activa | `role=tab`, nombre «Resumen», `selected=true`, `focusable`, `controls=demo-panel-resumen` |
| Pestaña con badge | `role=tab`, nombre **«Bandeja, 12 sin leer»** (etiqueta primero) |
| Pestaña solo icono | `role=tab`, nombre «Inicio» (desde `aria-label`) |
| Badge | `aria-hidden="true"`; no entra en el nombre |
| Puntero grueso | target 359,33 × 64 (primaria), 359,34 × 48 (secundaria), 104,5 × 48 (solo icono) |
| Pestaña de 48 con icono solo | `aria-label` en el markup; el CSS no puede poner nombre |

### 5.4 320, 200 % y RTL (`tabs-fit.js`)

| Caso | Resultado |
|---|---|
| Página a 320 × 800 | `scrollWidth = clientWidth = 320`, desborde **0** |
| 200 % de texto a 320 | primaria **120** (3 líneas), icono + etiqueta **164** (3), solo icono **48**, secundaria con icono **240** (6); sin recorte (`scrollHeight − clientHeight = 0`) ni desborde de página (**0**) |
| RTL | la primera pestaña cae a la derecha y el indicador queda centrado en el contenido (0,00 de desvío) |
| Pestañas fijas | anchos iguales; el desplazable conserva scroll (`scrollWidth > clientWidth`) |

### 5.5 Auditorías

```
& $n tools/css-audit.js (Resolve-Path design-system\.worktrees\inputs).Path
  → PROBLEMAS: 0 (598 definidas · 574 usadas; sin cambios en la lista)
& $n tools/motion-audit.js (Resolve-Path design-system\.worktrees\inputs).Path
  → 37 archivos · P1 0 · P2 4 · P3 4 (idéntico a la base)
```

`tabs.css` no aparece en el listado de `motion-audit`: conserva su bloque de
`forced-colors` y el de movimiento reducido, y las dos transiciones siguen
usando tokens de movimiento.

## 6. Comportamiento y contrato

No se tocó `src/behaviors/tabs.js`. Siguen el roving tabindex, las flechas con
espejo en RTL, `Home`/`End`, la activación manual (Enter/Espacio) y el evento
`m3-tab-change`. Tampoco cambian las clases públicas; el markup sigue siendo:

```
<div class="m3-tabs">
  <div class="m3-tabs__scroller">
    <div class="m3-tabs__list" role="tablist" aria-label="…">
      <button class="m3-tabs__tab" role="tab" aria-selected="true">
        [<span class="m3-tabs__icon">…</span>]
        <span class="m3-tabs__label">…</span>
        [<span class="m3-badge">…</span>]
        <span class="m3-tabs__indicator" aria-hidden="true"></span>
      </button>
```

La única novedad es de uso: una pestaña **solo icono** necesita `aria-label`
(no hay texto que dar nombre), y una pestaña con badge pone la cifra en su
`aria-label` y marca el badge con `aria-hidden`.

## 7. Desviaciones aceptadas

1. **Radio superior del indicador primario (3).** El kit lo dibuja cuadrado;
   M3 publica 3, 3, 0, 0 y el paquete ya lo hacía. Se conserva y sigue
   documentado en el CSS.
2. **Pulsado al 10 % sin ripple.** El kit suma un `ELLIPSE` de ripple sobre la
   capa al 8 %; el paquete usa capas planas (8/10/10) en todos sus
   componentes. La señal de pulsado es la misma y no hay JS de ripple.
3. **Anillo de foco `secondary` y radio 12.** Es lo que mide el kit, pero se
   aparta del anillo global de `base.css` (3 px `primary`, offset 2). Se
   declara en el componente porque el foco de una pestaña es interior y con
   forma propia; el color sigue siendo un rol del esquema, no un literal.
4. **Indicador primario sin ancho mínimo.** Compose usa un indicador de 56 por
   defecto; el kit mide 20-33 ciñéndose al contenido. Se sigue el kit: el
   ancho es el del contenido − 4. Con etiquetas normales (más de 28 px) la
   diferencia con el mínimo de Compose es despreciable.
5. **Divisor con sombra interior.** El kit dibuja las pestañas de 47/63 y un
   `LINE` de 1 debajo; el paquete mantiene 48/64 y pinta el divisor con
   `box-shadow: inset 0 -1px`. El total y la posición del indicador (1 px
   sobre el divisor) coinciden; no se añade un nodo al markup.
6. **Secundaria con icono en línea.** La guía general de M3 describe las
   secundarias como etiqueta; el kit de este archivo sí publica «Secondary
   tabs/Icon and label» en 48 con el glifo delante y así se implementa. La
   primaria conserva el icono apilado.
7. **Sangría en px y no en `rem`.** El resto del paquete usa `--space-*`; aquí
   el relleno es una medida de contenedor (16 dp) que no debe crecer con el
   texto: con `1rem` a 200 % se duplicaba y dejaba la etiqueta sin ancho. Se
   documenta en el CSS.
8. **Pestaña desplazable con 16 de sangría.** El kit no dibuja un caso de
   scroll real; se conserva el ancho por contenido y el scroll del contenedor,
   que es lo que publica M3 para `Scrollable`.

## 8. Archivos

| Archivo | Cambio |
|---|---|
| `design-system/src/components/tabs.css` | indicador primario al contenido (rejilla); solo icono 48; secundaria con icono en línea (flex); sangría 16; icono–etiqueta 2; anillo `secondary` radio 12; capa `on-surface`/`primary`; indicador 1 px sobre el divisor; comentarios con las cifras del kit |
| `design-system/preview/tabs.html` | sección Solo icono; fila de secundaria con icono; badges con `aria-hidden` y nombre en orden; notas y cifras; ajuste de página a ≤ 360 y `overflow-wrap` en las muestras de código |
| `ds-reports/m3-kit-parity/tabs.md` | este informe |
| `tools/probes/tabs-kit.js` | matriz del kit (fuera del paquete) |
| `tools/probes/tabs-states.js` | setup de `cdp-states`: estados, colores forzados, puntero grueso y AX |
| `tools/probes/tabs-hc.js` | colores del sistema con `ax-runner` |
| `tools/probes/tabs-fit.js` | 320, 200 %, RTL y desborde |

## 9. Cómo re-verificar

```powershell
$n = "C:\Program Files\nodejs\node.exe"
.\tools\ds-probe.ps1 -Page preview/tabs.html -Repo design-system\.worktrees\inputs -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\tabs-kit.js
.\tools\ds-probe.ps1 -Page preview/tabs.html -Repo design-system\.worktrees\inputs -Width 320 -Height 800 -Mode json -Local
.\tools\ds-probe.ps1 -Page preview/tabs.html -Repo design-system\.worktrees\inputs -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\tabs-fit.js
& $n tools\css-audit.js (Resolve-Path design-system\.worktrees\inputs).Path
& $n tools\motion-audit.js (Resolve-Path design-system\.worktrees\inputs).Path

# estados reales, colores forzados y árbol de accesibilidad
& $n tools\serve.js (Resolve-Path design-system\.worktrees\inputs).Path 8791
& $n tools\cdp-states.js --url http://127.0.0.1:8791/preview/tabs.html --setup tools\probes\tabs-states.js
& $n tools\ax-runner.js --url http://127.0.0.1:8791/preview/tabs.html --media forced-colors:active --eval tools\probes\tabs-hc.js
```

Esperado: `failed: []` en las 48 comprobaciones a 1280 y a 320; `overflow 0` en
la página a 320 y a 200 %; alturas 48/64/48/48/48; indicador primario de
contenido − 4 (59,19 sobre una etiqueta de 63,19; 20 en solo icono) y
secundario de ancho completo; indicador a 1 px del borde inferior; anillo
`solid 3px secondary`, offset −3 y radio 12; `css-audit` sin problemas y
`motion-audit` sin cambios respecto a la base; y en accesibilidad «Bandeja, 12
sin leer» e «Inicio» como nombres, con `selected=true` y `controls`.

## 10. Re-verificación adversaria

Sobre `5c142a1`, en el mismo worktree y con la rama `parity/inputs` intacta.
Se repitieron las comprobaciones del informe con probes propios, sin reutilizar
`tabs-kit.js` salvo para confirmar sus 48/48: matriz de etiquetas de dos líneas,
badge en línea y sobre el icono, RTL de dos columnas, solo icono en 48, 53 y 56,
secundaria con badge, una palabra larga sin guiones, 320 y 200 % de texto. Los
estados y el anillo salen de `cdp-states` con `CSS.forcePseudoState`; el árbol
AX de `Accessibility.getFullAXTree`; el anillo se muestreó además **píxel a
píxel** (el `:focus-visible` no se puede forzar desde una eval: en headless el
documento no tiene foco y `matches(':focus')` es falso, así que el muestreo usa
las mismas declaraciones en línea).

Probes (fuera del paquete, en `tools/probes/`): `tabs-adv-recheck.js`
(geometría de los casos límite), `tabs-adv-tight.js` (badge asentado, muchas
fijas en 320), `tabs-adv-page.js` (preview real a 320 y 200 %), `tabs-adv-states.js`
(estados, anillo y AX), `tabs-adv-keys.js` (roving y teclado), `tabs-adv-final.js`
(punto del badge, contraste en claro, RTL y targets), `tabs-adv-ring-shot.js`
(recorte para el muestreo de píxeles).

### 10.1 Dos líneas: el indicador mide la etiqueta, no la pestaña

Fixtures de 330 px, animaciones de badge asentadas (la primera pasada midió el
badge a escala 0,6 por la animación de entrada: 12,97 en vez de 21,63 — no es
un defecto, es el `@keyframes` del badge).

| Caso (1280) | Pestaña | Etiqueta | Indicador | Desvío al centro de la etiqueta |
|---|---|---|---|---|
| Etiqueta, 2 líneas | 110 × **48** | 78 × 40 (2 líneas) | **74** | **0,00** |
| Icono + etiqueta, 2 líneas | 110 × **84** | 78 × 40 (2) | **74** | **0,00** |
| Etiqueta + badge en línea, 2 líneas | 110 × **48** | 52,38 × 40 (2) | **48,38** | **0,00** |
| Solo icono (56) | 56 × 48 | — | **20** | icono centrado, 24 en 24 de contenido |
| Solo icono (320/6 → 53,33) | 53,33 × 48 | — | **20** | el icono entra 1,34 en el padding, sin recorte ni solape |

El alto de 84 del caso icono + dos líneas sale de 10 + 24 + 2 + 40 + 8, y el
indicador sigue a 1 px del borde. En los tres casos de dos líneas el ancho es
`etiqueta − 4` y el centro coincide con el de la etiqueta: **no hereda el ancho
de la pestaña** (110 → 74) ni el del contenido completo cuando hay badge (78 →
48,38). La etiqueta nunca queda sin ancho: a 200 % miden 78, 78 y 39,86 (el
badge se lleva su columna) y no recortan (`scrollHeight − clientHeight = 0`,
`scrollWidth − clientWidth = 0`).

### 10.2 Rejilla, badge y RTL

- **Columna correcta.** En la primaria la columna 1 es la etiqueta (o
  `max(icono, etiqueta)` en el apilado): con icono y etiqueta de dos líneas el
  indicador mide `max(24, 78) − 4 = 74`, y con badge en línea mide la etiqueta
  y no la columna del badge (48,38 sobre 52,38).
- **RTL.** `grid-column: 1 / 2` es la columna de inicio, que en RTL es la
  derecha: el indicador queda centrado en la etiqueta (desvío 0,00) y con el
  badge en línea a su izquierda con los 4 publicados. La primera pestaña cae a
  la derecha (819,67 · 460,33 · 101) y `inset-inline` no invierte nada.
- **Secundaria.** Sigue en `flex` con su indicador a todo el ancho (180 en una
  pestaña de 180; 98 en 320; 90 a 200 %). Con icono y badge: 48 de alto, hueco
  icono–etiqueta **8,00** y etiqueta–badge **4,00** medidos entre cajas, y el
  indicador no se ciñe al contenido. La secundaria con dos líneas crece a 160 a
  200 % sin recorte.
- **Badge en línea.** La caja asentada es 21,63 × 16 con el mínimo de 16
  respetado, el hueco real es 4,00 y el grupo etiqueta + badge queda centrado
  en el contenido. El punto del badge mide **6 × 6** y no sube el alto de la
  pestaña (64 en icono + etiqueta).

### 10.3 Anillo de foco y contraste

`cdp-states` con el pseudo-estado forzado, en las seis pestañas de muestra:

| Nodo | Anillo | Capa | Contraste (oscuro) |
|---|---|---|---|
| Primaria activa | `solid 3px` `secondary`, offset −3, radio 12 | 0,10 `primary` | **9,37** sobre la capa · **11,33** sobre `surface` |
| Primaria inactiva | ídem | 0,10 `on-surface` | **9,18** · **11,33** |
| Secundaria activa | ídem | 0,10 `primary` | **9,37** · **11,33** |
| Solo icono / badge | ídem | 0,10 | **9,37** · **11,33** |

En claro, `secondary` = `#4E6544` sobre `#FEF7FF`: **6,11** contra `surface` y
**5,31** sobre la capa `primary` al 10 % (`#F0E6F6`). Todo por encima de 3:1 de
1.4.11; el anillo no depende del tamaño (3 px a 320 y a 200 %), y en
`forced-colors` toma `Highlight` (`ax-runner` da `rgb(26,235,255)` en la
etiqueta activa y en la barra).

**Muestreo de píxeles** (pestaña de 120 × 48, indicador 32,13–87,88 en las filas
44–46, anillo en las 45–47): la fila 47 sale `secondary` y las 44–46
`primary`; es decir, **el indicador tapa 2 de los 3 px del borde inferior del
anillo**. En el kit el anillo de foco es una instancia de `50 × 37` (48),
`50 × 38` (secundaria) y `50 × 53` (icono + etiqueta) a `(3,3)` con trazo de 3
`OUTSIDE` y radio 12 (`58730:36937`, `36941`, `36951`): su borde inferior queda
**5 px más arriba** y deja 2 px de aire sobre el indicador. Se anota como P3
(§10.7 #1): el anillo sigue completo por los lados y por arriba, la barra es
señal redundante y su color también supera 3:1 contra `surface`.

### 10.4 AX y teclado

| Comprobación | Resultado |
|---|---|
| Tablist | `role=tablist`, «Detalle del viaje», orientación horizontal |
| Nombres | «Resumen»; «Bandeja, 12 sin leer»; «Avisos, hay novedades»; «Inicio»; **ninguna pestaña sin nombre** en las 11 tablists |
| Badge | `aria-hidden="true"`, fuera del nombre (la cifra va en el `aria-label`, después de la etiqueta) |
| Panel | `role=tabpanel`, `aria-labelledby` = id de su pestaña, `aria-controls` resuelve en los tres |
| Roving | un solo `tabindex="0"`; las flechas mueven el foco y el índice (manual), con vuelta en los extremos; `Home`/`End` a los extremos |
| Clic | selecciona, mueve el roving, oculta los otros dos paneles y emite `m3-tab-change` con `tab`, `panel`, `previousTab` y `previousPanel` |
| IDs | sin duplicados |

Enter y Espacio **no están en `tabs.js`**: activan por el comportamiento nativo
del `<button>` (un `click` sintético no lo reproduce, un `click()` real sí). El
informe lo da por hecho y es correcto, pero conviene decirlo así: el behavior
solo resuelve flechas, `Home`/`End` y el roving.

### 10.5 Alturas y sangría a 200 % (320 × 800)

Raíz a 32 px, preview real, sin fixtures:

| Configuración | Alto | Etiqueta | Líneas | Indicador | Recorte |
|---|---|---|---|---|---|
| Texto (3 fijas) | **120** | 58 | 3 · 2 · 2 | 54 = 58 − 4 | 0 |
| Icono | **48** | — | — | 20 | 0 |
| Icono + texto | **164** | 35,5 | 3 · 2 | 31,5 | 0 |
| Con badge (fila) | **200** | 32,9–58 | 5 · 2 | 28,9–54 | 0 |
| Secundaria | **120** | 58 | 2 · 3 | 90 (ancho completo) | 0 |
| Secundaria + icono | **240** | 26 | 6 | 90 | 0 |
| Desplazable | **48** | 74–157 | 1 | etiqueta − 4 | 0 |

La página sigue en **320/320** (desborde 0) y ningún `.frame` desborda a 100 %
ni a 200 %; ninguna etiqueta recorta ni se queda sin ancho (mínimo 26). El
sangrado es 16 en las cinco configuraciones (dos a 200 % no cambia porque está
en px) y el indicador sigue a 1 px del borde con `bottom: 1` en todos los casos.
A 200 % el `padding-inline` del preview (que es `var(--space-3)` en `rem`) pasa
de 12 a 24, no el del componente.

### 10.6 Regresión

- `git show --stat 5c142a1`: solo `tabs.css`, `preview/tabs.html` y este
  informe. `badge.css` (y `index.css`, `tokens.css`, `colors.css`) con 0 líneas
  de diferencia; el preview no cambia `badge.css` ni sus cifras.
- `css-audit`: **PROBLEMAS: 0** (598 definidas · 574 usadas, misma lista).
- `motion-audit`: 37 archivos · P1 0 · P2 4 · P3 4, **sin entrada para
  `tabs.css`**, idéntico a la base.
- `tabs-kit.js`: 48 comprobaciones · `failed: []` a 1280 y a 320 (repetido).
- `preview/tabs.html` a 320 × 800: 320/320 y 0 desborde; a 200 %, 320/320.
- `tabs` dentro de `app-bar` o `navigation-rail`: **no existe** en el paquete
  (solo `tabs.css` menciona `m3-tabs`), así que no hay integración que medir.

### 10.7 Hallazgos

| # | Hallazgo | Severidad | Estado |
|---|---|---|---|
| 1 | El borde inferior del anillo de foco comparte filas con el indicador: el indicador tapa 2 de sus 3 px en la pestaña activa. En el kit el anillo termina 5 px más arriba (instancias de 37/38/53 de alto a 3 del borde). Solo afecta a la pestaña seleccionada y enfocada; el anillo sigue visible por los lados y arriba, y la barra es señal redundante. | P3 | Anotado, sin cambio: el brief fija `offset −3` y el anillo no se oculta ni baja de 3:1 |
| 2 | `.m3-tabs .m3-badge--dot` repite el `min-block-size: 6px` que `badge.css` ya pone en `.m3-badge--dot`, y el comentario afirmaba que badge.css «conserva el mínimo de 16». | P3 | **Comentario corregido** en `tabs.css` (sin cambio de comportamiento) |
| 3 | Con badge en línea se centra el grupo etiqueta + badge, así que la etiqueta queda 10 px (320) y 12,81 (fixture de 110) a la izquierda del centro de su pestaña y el indicador la sigue. El kit centra la etiqueta y deja que el badge asome al padding de cierre (badge en 44–50 con el contenido en 16–40 de una pestaña de 56). Es el mismo resultado que el `flex` anterior: no es regresión. | P3 | Anotado |
| 4 | La columna del indicador depende del orden del DOM (`grid-column: 1 / 2` con auto-colocación): un `<badge>` **antes** de la etiqueta —el patrón que el preview usaba antes— pondría la barra sobre la columna del badge. El orden documentado (icono → etiqueta → badge) es correcto. | P3 | Anotado; el contrato de §6 ya fija el orden |
| 5 | A 200 % y 320 las fijas degradan: la pestaña con badge en línea llega a 5 líneas (200 de alto) y la secundaria con icono a 6 (240) con una columna de 26. Sin recorte ni desborde; es consecuencia de pestañas fijas iguales, no del componente. | P3 | Anotado |
| 6 | El margen del preview a ≤ 360 px es `var(--space-3)`: 12 px a 100 % y **24 px a 200 %**, así que la pestaña fija baja de 98 a 90 de ancho. El informe dice «margen de 12»; solo vale a 100 %. | P3 | Informe precisado |
| 7 | Con seis etiquetas fijas en 320 la columna de texto queda en 21,33 y la etiqueta ocupa 3 líneas (60 de alto). Es la sangría de 16 del kit con pestañas iguales, no un defecto; el kit no dibuja un caso así. | P3 | Anotado |

Ningún hallazgo es P1 ni P2: los diez del §3 están corregidos y se reproducen,
y lo que aparece es aditivo (anillo y badge) o de documentación.

### 10.8 Veredicto

**Paridad confirmada.** El indicador primario mide el contenido − 4 y queda
centrado en etiquetas de una y dos líneas, con icono, solo icono, con badge en
línea, desplazable y en RTL; la rejilla toma la columna correcta y la secundaria
conserva `flex` con su indicador a todo el ancho; el anillo es `solid 3px`
`secondary`, offset −3 y radio 12 con 9,37 / 11,33 en oscuro y 5,31 / 6,11 en
claro; los nombres, el roving, las flechas, `Home`/`End`, `aria-controls` y el
panel funcionan; las alturas son 48/64/48/48/48 a 100 % y crecen sin recorte a
200 %, y la página no desborda a 320 en ninguno de los dos tamaños de texto.
**0 P1 · 0 P2 · 7 P3** (uno corregido: el comentario del punto del badge).
`badge.css` sigue intacto.
