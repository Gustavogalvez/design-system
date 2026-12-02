# FAB menu — paridad con el Material 3 Design Kit

**Veredicto: paridad alta.** El set «FAB menu» del kit (`57998:42986`) queda
cubierto: FAB de 56 abajo, segmentos de 56 encima separados 4 dp, hueco de 8 dp
hasta el FAB, tres colores (`Primary container`, `Secondary container`,
`Tertiary container`) y los seis segmentos que admiten los booleanos «Show
3rd…6th segment». Se conservan todas las clases públicas y el behavior; solo se
añaden los modificadores de color `--primary-container`, `--secondary` y
`--tertiary`, con el mismo vocabulario que `fab.css`.

La diferencia real estaba en el color: el paquete pintaba el disparador en
`primary-container` y los segmentos en `surface-container`, mientras el kit pinta
el FAB con el **rol pleno** (`primary`/`secondary`/`tertiary`) y los segmentos con
el **contenedor** del mismo rol. El orden vertical del kit (FAB abajo) ya se
cumplía.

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

Segmento: `padding` 24 en horizontal y 16 en vertical (24 de línea + 16 + 16 = 56),
8 entre icono y etiqueta, `label-large` (16 / 24, peso 500, tracking 0,15).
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
   ítem, así que a 320 px o al 200 % el segmento mide 80 en vez de recortar. Con
   una línea, ambos miden 56.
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
- `preview/fab-menu.html` — sección de colores y seis segmentos, `.stage--stack`,
  simulación de foco y textos.
- `tools/probes/fab-menu-kit.js` — medición (vive fuera del paquete, como los
  probes de los componentes anteriores).
