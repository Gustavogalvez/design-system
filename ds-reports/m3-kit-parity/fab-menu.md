# FAB menu — paridad con el Material 3 Design Kit

**Veredicto: paridad alta.** El set «FAB menu» del kit (`57998:42986`) queda
cubierto: FAB de 56 abajo, segmentos de 56 encima separados 4 dp, hueco de 8 dp
hasta el FAB, tres colores (`Primary container`, `Secondary container`,
`Tertiary container`) y los seis segmentos que admiten los booleanos «Show
3rd…6th segment». Se conservan todas las clases públicas y el contrato de
markup; se añaden los modificadores de color `--primary-container`,
`--secondary` y `--tertiary`, con el mismo vocabulario que `fab.css`. El
behavior no cambia en este commit; §8 corrige después el foco de `Tab`.

La diferencia real estaba en el color: el paquete pintaba el disparador en
`primary-container` y los segmentos en `surface-container`, mientras el kit pinta
el FAB con el **rol pleno** (`primary`/`secondary`/`tertiary`) y los segmentos con
el **contenedor** del mismo rol. El orden vertical del kit (FAB abajo) ya se
cumplía.

Re-verificación adversaria: §8 (commit auditado `2571221`, corrección
`3c6b4c3`, sin push).

Fecha: 2026-12-02 · Rama `feat/m3-kit-parity` · Base `dd8db8f`, árbol limpio.
Fuente: espejo `figma/material3` — página **Buttons** (`55141:14168`),
`COMPONENT_SET` «FAB menu» (`57998:42986`, 3 colores × «Segments»), y los bloques
`.Building Blocks/FAB Menu/{Primary,Secondary,Tertiary}/FAB` y `/Segment`
(4 variantes de estado cada uno). Consultas con `figma-local.mjs` (`tree`,
`node`) y lectura del JSON de cada nodo.
Medición: `tools/ds-probe.ps1` + `tools/probes/fab-menu-kit.js`, Chrome local,
`deviceScaleFactor 1`, fuentes cargadas.

## 1. Anatomía en el kit

El componente es una columna (`layoutMode: VERTICAL`) con
`primaryAxisAlignItems: MAX` y `counterAxisAlignItems: MAX`: **el FAB va abajo** y
la pila se alinea al borde final. Dentro, un frame «Menu» agrupa los segmentos
con `itemSpacing: 4`; entre ese frame y el FAB hay `itemSpacing: 8`.

| Parte | Caja | Radio | Icono | Relleno | Contenido |
|---|---|---:|---:|---|---|
| FAB | 56 × 56 | 28 (`Corner full`) | 20 | rol pleno | `on-*` |
| Segmento | alto 56, ancho *hug* (113–135 en el kit) | 28 | 24 | `*-container` | `on-*-container` |

Segmento: `padding` 24 en horizontal y 16 en vertical (24 de línea + 16 + 16 = 56 en
el kit), 8 entre icono y etiqueta. El kit rotula con 16 / 24, peso 500 y tracking
0,15; el paquete usa el token del sistema `label-large` (14 / 20, peso 500,
tracking 0,1), el mismo del resto de componentes, y la caja mide 56 por
`min-block-size` (ver §6.5 y §8.2).
Elevación: el FAB del kit lleva la sombra de nivel 3
(`0 1 3 30 % + 0 4 8 +3 15 %`); los segmentos, ninguna.

### Colores (valores light del kit)

| `Color` | FAB | Segmentos | Etiqueta | Clase del paquete |
|---|---|---|---|---|
| Primary container | `#6750A4` (`primary`) | `#EADDFF` (`primary-container`) | `#4F378A` | (base) / `--primary-container` |
| Secondary container | `#625B71` (`secondary`) | `#E8DEF8` (`secondary-container`) | `#4A4459` | `--secondary` |
| Tertiary container | `#7D5260` (`tertiary`) | `#FFD8E4` (`tertiary-container`) | `#633B48` | `--tertiary` |

El nombre de la variante describe el **contenedor de los segmentos**, no el FAB.
Las tres etiquetas se verificaron nodo a nodo (incluida la del segmento terciario,
`VariableID:54778:419`).

### Estados

| Estado | Capa | Detalle |
|---|---|---|
| Enabled | 0 % | — |
| Hovered | 8 % del contenido | la capa es `on-*` sobre el rol pleno y `on-*-container` sobre el segmento |
| Focused | 10 % | indicador de 3 px **por dentro**, del color del contenido |
| Pressed | 8 % + ripple | el paquete usa el token estático del 10 % |
| Deshabilitado | — | el kit no lo publica |

## 2. Diferencias encontradas

| # | Kit | Antes (`dd8db8f`) | Consecuencia |
|---|---|---|---|
| 1 | FAB = rol pleno | `primary-container` | El menú era tonal; el kit usa máximo énfasis en el FAB |
| 2 | Segmento = `*-container` | `surface-container` | Los segmentos no seguían al color del FAB |
| 3 | Etiqueta = `on-*-container` | `on-surface` | Tinta genérica sobre un contenedor de color |
| 4 | Tres variantes de color | Solo la primaria | Faltaban `Secondary container` y `Tertiary container` |
| 5 | Padding vertical 16 | 8 + `min-block-size` | Solo afectaba a la etiqueta de dos líneas |
| 6 | Indicador de foco del contenido | `on-surface` | Sobre `on-*-container` el anillo no se leía en oscuro |
| 7 | Orden FAB abajo | Ya correcto | — |
| 8 | Huecos 4 / 8 y tallas 56 / 56 | Ya correctos | — |
| 9 | Segmentos sin sombra | Nivel 3 | Se mantiene (ver §6) |

## 3. Cambios

`src/components/fab-menu.css`:

- Cuatro custom properties en `.m3-fab-menu`
  (`--m3-fab-menu-{trigger,item}-{container,content}`). El disparador y los
  segmentos consumen esas variables, así que un color se cambia en un solo sitio
  y la capa de estado (`currentColor`) sigue al contenido sin reglas extra.
- Disparador: `primary` / `on-primary` (antes `primary-container`).
- Segmento: `primary-container` / `on-primary-container` (antes
  `surface-container` / `on-surface`), `padding-block: 16px` en vez de
  `--space-2`.
- Nuevas clases de color: `--primary-container` (explícita, igual que la base),
  `--secondary` y `--tertiary`; mueven los cuatro roles a la vez
  (FAB `secondary`/`tertiary` + segmentos `*-container`).
- Anillo de foco del segmento en su contenido (el del disparador sigue en
  `on-surface`, ver §6) y tinta deshabilitada al 38 % del contenido del segmento.
- Comentarios: se documenta el reparto de roles del kit y de dónde sale cada
  medida. Sin cambios en geometría, huecos, radios, iconos, cascada ni orden.

`preview/fab-menu.html`:

- Introducción: color real del disparador y de los segmentos, y el orden del kit.
- Sección «Colores del kit y seis segmentos»: los tres colores con su clase y el
  caso de seis segmentos (con un ítem deshabilitado).
- El escenario de seis segmentos usa `.stage--stack` (38 rem): sin esa altura la
  lista tapaba la nota del escenario (medido: 54 px de solape → −58 px de holgura).
- La simulación de foco del preview usa el color del contenido del segmento.
- Notas de la sección «Abierto» y del contrato, ajustadas a la geometría real.

## 4. Antes / después medido

`tools/probes/fab-menu-kit.js` monta las 12 combinaciones (3 colores × 3, 4, 5 y 6
segmentos) y mide caja, radio, icono, padding, huecos, alineación, orden, colores,
elevación, estados y contraste; después abre y cierra el menú en vivo por rAF.

| Comprobación | Antes | Después |
|---|---:|---:|
| Checks del probe | 64 fallos / 264 | **0 fallos / 264** |
| FAB: caja · radio · icono · elevación | 56 · 999px (28) · 20 · nivel 3 | igual |
| FAB: relleno / tinta | primary-container / on-primary-container | **primary / on-primary** |
| Segmento: caja · radio · icono | 56 · 999px (28) · 24 | igual |
| Segmento: relleno / tinta | surface-container / on-surface | **primary-container / on-primary-container** |
| Padding del segmento | 24 / 8 | **24 / 16** |
| Huecos: entre segmentos / hasta el FAB | 4 / 8 | igual |
| Alineación al borde final (12 celdas) | 0 px de desvío | igual |
| Orden FAB abajo (12 celdas) | sí | sí |
| Contraste FAB (2 modos × 3 colores) | 6,05 – 6,10 | 6,05 – 6,11 |
| Contraste segmento (2 modos × 3 colores) | 10,96 – 13,92 | **6,04 – 6,11** |

Estados medidos después, con las declaraciones de las reglas reales aplicadas en
línea (sin duplicar valores):

| Estado | Capa | Elevación | Anillo |
|---|---:|---|---|
| Reposo | 0 | 3 | — |
| Hover (segmento) | 0,08 | 3 | — |
| Foco (segmento) | 0,10 | 3 | 3 px, offset −3, color = contenido |
| Pressed (segmento) | 0,10 | 3 | — |
| Hover (FAB) | 0,08 | **4** | — |
| Foco (FAB) | 0,10 | 3 | 3 px, offset +2, `on-surface` |
| Deshabilitado (segmento) | 0 | 1 | — (38 % del contenido) |

**Apertura y cierre.** Sobre el menú en vivo de 4 ítems: abre con clic
(`aria-expanded` y `--open`), la lista pasa a `visible`, el glifo rota de 0° a 45°
y los cuatro ítems quedan opacos y a `translateY(0)` a los **228–236 ms**; cierra a
los **231–233 ms**, la lista queda `hidden` y el glifo vuelve a 0°. La cascada de
30 ms se conserva y se invierte: al abrir, el ítem junto al FAB entra primero
(retardos 0,09 / 0,06 / 0,03 / 0 s); al cerrar, el de arriba sale primero
(0 / 0,03 / 0,06 / 0,09 s). `fab-menu-below-enter.js` sigue dando entrada negativa
(−8 px) cuando no hay sitio encima.

## 5. Verificación

    .\tools\ds-probe.ps1 -Page preview/fab-menu.html -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\fab-menu-kit.js
    # checks=264 failures=0 · consola 0 · contraste 6,04–6,11

    .\tools\ds-probe.ps1 -Page preview/fab-menu.html -Width 320 -Height 800 -Mode json -Local
    # data=null · consola 0

    .\tools\ds-probe.ps1 -Page preview/fab-menu.html,preview/fab.html,preview/extended-fab.html,preview/navigation-rail.html -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\overflow-320.js
    # overflow 0 en las cuatro páginas · consola 0

    node tools/css-audit.js design-system
    # 42 archivos · PROBLEMAS: 0 (las 4 custom properties nuevas están usadas)

    node tools/motion-audit.js design-system
    # 37 archivos · P1 0 · fab-menu no aparece

    .\tools\ds-probe.ps1 -Page preview/fab-menu.html -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\fab-menu-motion.js
    # geometría y cascada intactas · consola 0

También se revisó la captura a 1280 × 2400: las tres columnas de color quedan
equilibradas, el FAB se lee abajo en las cuatro pilas y los seis segmentos no
tocan la nota del escenario (holgura de 58 px a 1280 y a 320).

## 6. Desviaciones aceptadas

1. **Elevación de los segmentos.** El kit no pone sombra en los segmentos; el
   paquete mantiene `ListItemContainerElevation` nivel 3 (y nivel 1 deshabilitado),
   que es el token de `FabMenuBaseline` citado en la cabecera del CSS y lo que
   separa la pila de cualquier fondo. Es la única diferencia visual deliberada.
2. **Anillo de foco del disparador en `on-surface`.** El kit usa el color del
   contenido (`#FFFFFF` sobre `primary`), pero su indicador es **interior**; el
   del paquete va 2 px por fuera, sobre la superficie, donde `on-surface` da
   ≥ 11,5:1 en ambos modos. El anillo del segmento sí usa el contenido, como el
   kit, porque va por dentro del `*-container`.
3. **`Pressed` al 10 %.** El kit congela 8 % de capa más un ripple del 10 %; en CSS
   estático se usa `--state-pressed` (10 %), el valor de la especificación.
4. **Segmento deshabilitado.** El kit no publica ese estado. Se conserva el
   `:disabled` del paquete (sin capa, elevación 1) con la tinta al 38 % del
   contenido del segmento para que siga perteneciendo a su color.
5. **Padding vertical 16 con etiqueta envuelta.** El kit fija el alto en 56 y no
   permite dos líneas; el paquete mantiene `min-block-size: 56` y deja crecer el
   ítem, así que al 200 % de texto el segmento mide **72** (28 / 40 de
   `label-large` más 32 de padding) en vez de recortar. Con una línea, ambos
   miden 56. A 320 px al 100 % sigue en 56 con estas etiquetas.
6. **`--secondary` / `--tertiary` significan «contenedor».** Es el mismo
   significado que ya tienen en `fab.css`, y el kit nombra la variante por el
   contenedor. `--primary-container` se añade explícita para emparejar con
   `fab.css`; un consumidor que combine clases ve ganar a la última de la hoja
   (`--primary-container` → `--secondary` → `--tertiary`).
7. **Observación de paleta, no del componente.** En oscuro `primary`
   (`#e1cbff`) y `primary-container` (`#d5bbfc`) son casi iguales, así que la
   variante primaria pierde el escalón de énfasis que sí se ve en secundaria y
   terciaria y en el modo claro. Es la misma fragilidad anotada en
   `fab.md` §6.7; no se toca la paleta aquí.

## 7. Archivos

- `src/components/fab-menu.css` — reparto de color del kit, tres variantes y
  padding del segmento.
- `src/behaviors/fab-menu.js` — §8: `Tab` ancla el foco en el disparador y la
  lista cerrada pasa a `inert`.
- `preview/fab-menu.html` — sección de colores y seis segmentos, `.stage--stack`,
  simulación de foco, escenario de 320 como contenedor y textos.
- `tools/probes/fab-menu-kit.js` y `tools/probes/fab-menu-adversary.js` —
  medición (viven fuera del paquete, como los probes de los componentes
  anteriores). El segundo es el de la re-verificación de §8.

## 8. Re-verificación adversaria

Fecha: 2026-12-02 · commit auditado `2571221` · corrección `3c6b4c3` · rama
`feat/m3-kit-parity`, sin push.

**Veredicto: paridad alta confirmada. Un P2 y dos P3 corregidos; la matriz de
color, la geometría y la cascada aguantan la medición independiente.** El
contraste se midió con la capa de estado compuesta: el par más ajustado queda en
4,84:1 (etiqueta del FAB) y 5,07:1 (segmento). La revisión encontró un defecto de
teclado P2 que el informe no medía (`Tab` perdía el foco), dos P3 de escalado (el
hueco de 8 px se doblaba al 200 % y el escenario de 320 se salía a 1280) y tres
afirmaciones que la medición no reproducía.

### 8.1 Medición independiente

Probe propio `tools/probes/fab-menu-adversary.js`: monta las 12 combinaciones,
compone la capa de estado en sRGB y mide el preview real a 1280 y a 320, con texto
al 100 % y al 200 % (`adv-run --root-font 32`). Teclado con
`Input.dispatchKeyEvent` (no `dispatchEvent`) sobre Chrome local.

**Contraste con la capa de estado.** `::before` pinta `currentColor` al 8 %
(hover) y 10 % (foco/pulsado) sobre el contenedor; el contenido se mide contra la
mezcla real:

| Modo/color | FAB reposo | FAB hover | FAB foco | Segmento reposo | Segmento hover | Segmento foco |
|---|---:|---:|---:|---:|---:|---:|
| Oscuro / primary | 6,10 | 5,46 | 5,29 | 6,10 | 5,42 | 5,29 |
| Oscuro / secondary | 6,06 | 5,39 | 5,27 | 6,04 | 5,28 | 5,07 |
| Oscuro / tertiary | 6,10 | 5,47 | 5,31 | 6,07 | 5,44 | 5,29 |
| Claro / primary | 6,09 | 5,08 | 4,88 | 6,05 | 5,39 | 5,22 |
| Claro / secondary | 6,09 | 5,08 | 4,86 | 6,11 | 5,48 | 5,33 |
| Claro / tertiary | 6,05 | 5,05 | **4,84** | 6,07 | 5,44 | 5,29 |

Mínimos: **4,84:1** en la etiqueta del FAB (claro/tertiary, foco y pulsado) y
**5,07:1** en el segmento (oscuro/secondary, foco). Icono y etiqueta comparten
tinta, así que el icono nunca baja de 5,07:1 (≥ 3:1). La capa del segmento se
compone sobre `*-container`, no sobre la superficie, y su anillo de foco (3 px,
offset −3) queda a la misma distancia contra el contenedor ya velado. El informe
solo medía el reposo (6,04–6,11): correcto, pero incompleto.

**Geometría y color.** Las tres clases dan la misma caja: FAB 56 × 56, segmento
alto 56, padding 16/24, 4 entre segmentos y 8 hasta el FAB en las 12 celdas, con
anchuras de ítem idénticas entre colores (119,47–181,77 × 56).
`--primary-container` = base, verificado.

**Cascada y glifo.** 3 → 2 pasos, 4 → 3, 5 → 4, 6 → 5, de 30 ms: retardos de
entrada 0,06…0 / 0,09…0 / 0,12…0 / 0,15…0 s, siempre desde el ítem junto al FAB,
y 45° en los cuatro recuentos. El número de segmentos no descuadra ni la cascada
ni el glifo.

**Texto al 200 % (1280 × 900).** FAB 56 × 56; segmento **72** de alto (28/40 de
`label-large` más 32 de padding); seis segmentos, 468 de pila en 540 de
`max-block-size` (60 dvh); huecos 4 y 8 intactos; 0 de desborde. El 80 del
informe no se reproduce (ver 8.2).

**320 y 200 % a la vez.** Con la raíz a 32 px y 320 de ventana, el seis segmentos
mide 480 y hace scroll interno (`scrollHeight` 524) sin sacar la página de 320
(`scrollWidth` 320). El escenario «320 px» del preview tiene 158 px de caja
interior y las píldoras un mínimo de contenido de 208 (icono 24 + padding 48 +
palabra más larga a 28 px): se salen hacia el margen de la página, no del
viewport. Es un límite del escenario, no del componente (ver 8.3).

**Preview a 1280.** Las nueve listas abiertas quedan dentro de su escenario y con
66–210 px de holgura hasta la nota; antes, la de 320 medía 389 de caja, se salía
del escenario e invadía el vecino (7.125 px² de solape). Las tres columnas de
color y el seis segmentos conservan orden y alineación.

**Teclado con eventos reales.**

| Acción | Antes | Después |
|---|---|---|
| ↓ en el disparador | abre, foco en el primer ítem, `:focus-visible` | igual |
| ↑/↓/Home/End | recorren y dan la vuelta | igual |
| Esc | cierra y devuelve el foco al disparador | igual |
| `Tab` desde el primer ítem | cerraba, el foco se quedaba en un ítem que se ocultaba y terminaba en `body` | cierra y queda en el **siguiente** elemento tras el menú |
| `Tab` desde el disparador abierto | igual que arriba | siguiente elemento |
| `Shift+Tab` desde el primer ítem | cerraba y saltaba al anterior | igual (anterior, verificado) |
| Clic en un ítem | `select` + cierre + foco al disparador | igual |
| Clic fuera | cierra sin devolver el foco | igual |

Medido con un botón de prueba insertado tras el menú: `Tab` acaba en ese botón,
no en `body`. La lista cerrada pasa a `inert` en el mismo fotograma (`inert:
true`, `visibility: hidden`), así que no recibe `Tab` durante los ~350 ms de
salida; el fundido sigue corriendo (opacidad 0,037 a los 90 ms, `visibility:
visible`). `aria-expanded`, `aria-controls` y `aria-haspopup="menu"` se mantienen;
el árbol de accesibilidad omite los cuatro ítems con el menú cerrado y los expone
con el menú abierto.

**Orden de tabulación y árbol.** El DOM pone la lista antes del disparador
(`list, trigger`), que es el orden visual (pila arriba, FAB abajo) y el del árbol
de accesibilidad; cerrada, la lista no aporta tabulables (1 solo en el menú) y
abierta el foco entra en el primer ítem. `aria-controls` = id de la lista y
`aria-labelledby` = id del disparador (nombre «Compartir documento»).

### 8.2 Hallazgos

| # | Gravedad | Qué | Medida | Estado |
|---|---|---|---|---|
| 1 | **P2** | `Tab` cerraba y dejaba el foco en un ítem que la lista ocultaba 350 ms después; el navegador terminaba en `body` y se perdía el punto de tabulación | `item0 → body`; el segundo `Tab` volvía a caer en el disparador | **corregido** (`inert` + ancla en el disparador) |
| 2 | P3 | El hueco de 8 px hasta el FAB venía de `--space-2` (rem): al 200 % de texto medía 16, y la caja de la lista crecía con el texto | gap 8 → 16 al 200 %; padding 8 → 16 | **corregido** (`padding/margin: 8px`) |
| 3 | P3 | El escenario «320 px» del preview se medía contra la ventana: a 1280 la lista de etiquetas largas medía 389, se salía del escenario e invadía el vecino | 389 px de caja · 7.125 px² de solape | **corregido** (`container-type` + `100cqw` en el preview) |
| 4 | P3 documental | §1 decía «label-large (16 / 24, 0,15)»; el token del paquete es 14 / 20 / 0,1 (el kit usa 16/24 en su estilo local) | etiqueta medida: 14 px / 20 de línea al 100 % | **corregido** en §1 |
| 5 | P3 documental | §6.5 decía que al 200 % el segmento mide 80; mide **72** (28/40 + 32) | 6 × 72 + 5 × 4 = 468 | **corregido** en §6.5 |
| 6 | P3 documental | La nota de teclado del preview decía «Tab: orden superior → inferior → disparador», cuando el behavior cierra en el primer `Tab` | comportamiento real medido | **corregido** en el preview |

La corrección 1 añade `this.list.inert = !this.isOpen` en `_sync()` (y lo retira
en `destroy()`), ancla el foco en el disparador antes del `Tab` por defecto y no
lo difumina cuando ya está en él. La 2 cambia `padding`/`margin` de
`var(--space-2)` a `8px`. La 3 añade `container-type: inline-size` al escenario
de 320 y limita su lista a `100cqw`.

### 8.3 Sospechas descartadas, con la medida

| Sospecha | Resultado |
|---|---|
| La capa de estado baja el contraste por debajo de 4,5 | No: mínimo 4,84 en la etiqueta del FAB y 5,07 en el segmento; el icono, misma tinta, ≥ 5,07 |
| El anillo de foco del segmento se pierde sobre `*-container` | No: usa el contenido del segmento, 3 px por dentro, ≥ 5,07:1 contra el contenedor velado |
| El anillo del FAB se pierde sobre `primary` | No: va 2 px por fuera sobre la superficie; 12,10 (claro) / 15,44 (oscuro) contra ella |
| El 45° o la cascada cambian con 5 o 6 segmentos | No: 45° en los cuatro recuentos; retardos 0,12 y 0,15 en el primero de la pila |
| `--primary-container`, `--secondary` y `--tertiary` cambian la caja | No: 56/56, 16/24, 4/8 y anchuras idénticas en los tres |
| Combinar `--primary-container` con `--secondary` da primario | No: gana la última de la hoja (`--secondary`); está documentado en §6.6 y no hay consumidor que las combine |
| El `inert` de la lista cerrada rompe la salida animada | No: el fundido sigue (opacidad 0,037 a los 90 ms); `inert` no pinta |
| El `inert` deja ítems inalcanzables al abrir | No: se retira en `_sync()` antes de mover el foco al primer ítem |
| El preview desborda a 320 | No: `scrollWidth` 320 en fab-menu, fab, extended-fab y navigation-rail |
| `fab` y `extended-fab` cambian | No: `2571221` y esta corrección solo tocan `fab-menu.css`, `fab-menu.js` y `preview/fab-menu.html`; las dos páginas siguen a 0 de desborde |
| `navigation-rail` usa el CSS del FAB menu | No: 0 referencias a `m3-fab-menu` en `navigation-rail.css`; su FAB es `.m3-navigation-rail__fab` |
| El zoom al 200 % desborda el preview | No a 1280 (0 de desborde); a 320 + 200 % el escenario del preview es más estrecho que el mínimo de las píldoras, pero la página sigue en 320 |
| La paleta oscura separa el FAB del segmento en primary | No: `primary` (#e1cbff) y `primary-container` (#d5bbfc) quedan a **1,15:1**; es la fragilidad de paleta de §6.7, no del reparto de roles |

### 8.4 Verificación final

    .\tools\ds-probe.ps1 -Page preview/fab-menu.html -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\fab-menu-adversary.js
    # checks=175 fallos=0 · contraste 4,84–6,11 · consola 0

    node tools\adv-run.js --url http://127.0.0.1:PORT/preview/fab-menu.html --width 320 --height 800 --eval tools\probes\fab-menu-adversary.js
    # checks=175 fallos=0

    node tools\adv-run.js --url http://127.0.0.1:PORT/preview/fab-menu.html --width 1280 --height 900 --root-font 32 --eval tools\probes\fab-menu-adversary.js
    # checks=175 fallos=0 · segmento 72 · pila de seis 468

    .\tools\ds-probe.ps1 -Page preview/fab-menu.html -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\fab-menu-kit.js
    # checks=264 fallos=0 · abre 226 ms / cierra 232 ms · consola 0

    .\tools\ds-probe.ps1 -Page preview/fab-menu.html -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\fab-menu-motion.js
    # geometría y cascada intactas · 45° · consola 0

    node tools/css-audit.js design-system          # 42 archivos · PROBLEMAS: 0
    node tools/motion-audit.js design-system       # 37 archivos · P1 0 · fab-menu no aparece

    .\tools\ds-probe.ps1 -Page preview/fab-menu.html,preview/fab.html,preview/extended-fab.html,preview/navigation-rail.html -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\overflow-320.js
    # overflow 0 en las cuatro páginas

El teclado se comprobó con un driver CDP temporal (`Input.dispatchKeyEvent`:
↓, ↑, Home, End, Espacio, Esc, Tab y Shift+Tab) sobre el menú en vivo de la
sección «Comportamiento conectado», con un botón de prueba insertado detrás del
menú para saber a dónde llega el `Tab`. `Espacio` abre el menú; `Enter` es la
activación nativa del `<button>` y no pasa por el behavior.
