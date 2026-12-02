# Navigation rail — auditoría de tipografía y etiquetas (collapsed, narrow y expanded)

Veredicto: **PASS con reservas — 0 P1, 2 P2, 4 P3.**

Rama `feat/nav-rail-expressive`, HEAD `7571d19`, árbol limpio. No se modificó el repo:
todo se midió sobre el preview con Chrome headless 1280 × 900 (`tools\ds-probe.ps1
-Local`), fuentes de Google cargadas antes de medir. La rama se movió dos veces durante la
auditoría (`ab003e2`, `7571d19`: `--center` sin `justify-content`, badge anclado por el
borde final del icono y un comentario sobre la píldora); **ninguno de esos cambios es
tipográfico** y la batería se repitió sobre el HEAD final con números idénticos. Respecto de
la versión anterior de este informe (`4bc277b`) se añade la medida a **320 px con texto al
200 %**, que antes no estaba (P3-4).

Reproducción:

```powershell
.\tools\ds-probe.ps1 -Page preview/navigation-rail.html -Local -Mode json `
  -Eval .\tools\probes\rail-labels-base.js      # escala, elipsis, envoltura
.\tools\ds-probe.ps1 -Page preview/navigation-rail.html -Local -Mode json `
  -Eval .\tools\probes\rail-labels-2x.js        # raíz a 32 px
.\tools\ds-probe.ps1 -Page preview/navigation-rail.html -Local -Mode json `
  -Eval .\tools\probes\rail-labels-rtl.js       # dir = rtl en <html>
.\tools\ds-probe.ps1 -Page preview/navigation-rail.html -Local -Mode json `
  -Eval .\tools\probes\rail-labels-hyphens.js   # punto de rotura y guion
.\tools\ds-probe.ps1 -Page preview/navigation-rail.html -Local -Mode json `
  -Width 320 -Eval .\tools\probes\rail-labels-320.js
```

Evidencia: `ds-reports\navigation-rail\tipografia\etiquetas-*.json`.

Método:

- 200 % de texto = `document.documentElement.style.fontSize = "32px"`. Todos los tokens
  tipográficos son `rem` (`tokens.css:73-81`), así que la etiqueta pasa de 12 a 24 px y de
  14 a 28 px exactos. El zoom de navegador produce el mismo efecto sobre `rem`.
- El punto de rotura se mide con un `Range` agrupando rects por `top`, no con
  `scrollWidth`: distingue «envuelve» de «parte la palabra» y dice en qué glifo cae el
  corte.
- Las palabras que el demo no trae se miden sustituyendo `textContent` de una etiqueta
  real y restaurándola en el mismo eval. El repo y el HTML no se tocan.
- No verificado en Firefox ni Safari (la partición con guion es dependiente del motor).

## 1. Collapsed: `label-medium` y énfasis del activo

| Variante | Ancho | Tamaño / interlínea | Tracking | Peso inactivo → activo | Alineación | Ítem |
|---|---|---|---|---|---|---|
| Collapsed | 96 (`:36`) | **12 / 16 px** | **0,5004 px** = 0,0417 em | 500 → **700** | `center` | 96 × 64 |
| `--narrow` | 80 (`:84-86`) | 12 / 16 | 0,5004 px | 500 → 700 | `center` | 80 × 64 (79 de contenido en el demo por `--divided`) |
| `--expanded` | 260 (clamp 220–360) | **14 / 20 px** | 0,0994 px = 0,0071 em | 500 → 700 | `start` | 260 × 64, sangría 16, gap 8 |

- Base de la etiqueta: `navigation-rail.css:285-304`; tokens en `tokens.css:78-81` y
  énfasis en `:115-116`. Activo vertical en `:362-367`, horizontal en `:454-460`.
- Medido: `Inicio` activo = 12 px / 16 px / 0,5004 px / **700**; `Explorar` inactivo =
  12 / 16 / 0,5004 / 500. En expandido, 14 / 20 / 0,0994 / 500 y 700 el activo.
- El 700 es el peso de la escala *emphasized*; `Roboto Flex` se carga con `wght
  100..1000`, así que **no hay negrita sintética**. No aparece ningún `font-size` en px
  para la etiqueta.
- El tracking sí llega al render (0,5 px por glifo a 12 px; 1,0 px a 24 px): no es una
  declaración muerta, y es parte del ancho que después fuerza la rotura (P2-2).
- Cumple la guía al 100 %: ninguna etiqueta real envuelve, no hay elipsis y el tamaño no
  se reduce en ningún breakpoint (solo hay tres `font-size` en el componente y ninguno
  está en una media query).

## 2. Expanded: ¿`label-large` es defendible?

Medido 14 / 20 / 0,0994 px, 500 → 700. **Sí, es defendible; mantenerlo** (queda P3-2, de
documentación).

A favor:

1. La guía del paquete dice que el rail expandido **sustituye al navigation drawer**, y el
   drawer rotula sus destinos con `label-large` 14/20 (`navigation-drawer.css:334-344`,
   con la misma decisión de envolver antes que truncar). Es el ancla publicada más
   cercana: M3 no publica tipografía propia para el estado expandido del rail.
2. La geometría del ítem horizontal (píldora de 56, 16 de sangría, 8 icono-etiqueta) es la
   configuración «full width» que imita al drawer, no un destino de rail de 96. Con 14/20
   el texto respira en 220–360: a 200 % la etiqueta más larga del demo (`Guardados`) mide
   133,78 px de los 196 disponibles.
3. El ítem de 64 con línea de 20 deja aire vertical incluso a 200 % (línea de 40): una
   etiqueta de una línea no cambia la píldora (56).

En contra, y por qué no basta para rechazarlo:

- Es un cambio de escala dentro del mismo componente: al alternar, la etiqueta salta de 12
  a 14 px (+17 %). La guía solo publica `label-medium` para el rail y exige etiquetas de
  una palabra; el expandido hereda esa restricción aunque tenga más ancho.
- Pero `label-medium` en el expandido dejaría la etiqueta más pequeña que la del drawer al
  que sustituye, y M3 no ofrece token propio: elegir el ancla del drawer es la lectura
  conservadora. Lo que **no** sería aceptable es el salto sin explicar, de ahí P3-2.

## 3. Envoltura real de una palabra larga (sin truncar)

Sustituyendo la etiqueta de un ítem real, a 100 %:

| Texto | Rail | Resultado | Ítem | Rail (`scrollWidth`) |
|---|---|---|---|---|
| `Notificaciones` (14) | 96 | 1 línea, 90,23 px | 64 | 96 / 96 |
| `Configuraciones` (15) | 96 | **2 líneas**, 95,2 + 7,03 px | **80** | 96 / 96 |
| `Electroencefalografia` (20) | 96 | 2 líneas, 32 px de caja | **80** | 96 / 96 |
| `Notificaciones` (14) | 80 | **2 líneas**, 75,83 + 14,41 px | **80** | 79 / 80 |
| `Configuraciones` (15) | 80 | **2 líneas**, 72,16 + 30,06 px | **80** | 79 / 80 |

- **Envuelve y no trunca**: `text-overflow` computado = `clip` en las 35 etiquetas del
  preview; no hay `ellipsis`, `line-clamp` ni `white-space: nowrap` en la etiqueta.
- **El ítem crece**: 64 → 80 conservando `padding-block: 6`; el rail no recorta
  (`min-block-size: min-content` `:73`, `overflow: visible` `:78`).
- **Sin desborde horizontal**: la caja de la etiqueta nunca sale del rail
  (`max-inline-size: 100%` `:290`, `overflow-wrap: anywhere` `:301`). El rail mide 96 y 80
  exactos incluso con la palabra de 20 caracteres.
- **No hay cortes de palabra en el caso normal**: las cuatro etiquetas del demo
  (`Inicio`, `Explorar`, `Guardados`, `Perfil`) ocupan una línea a 100 % en 96, 80 y 260.
- Lo que no gusta: la rotura de emergencia es **muda** (sin guion) y deja huérfanas de una
  o dos letras. Ver P2-1.

## 4. Texto al 200 %

| Caso | Etiqueta | Líneas | Ítem | Rail | Solape / recorte |
|---|---|---|---|---|---|
| Collapsed 96 · Inicio/Explorar/Perfil | 24 / 32 px | 1 / 1 / 1 | 80 | 96 / 96 | no |
| Collapsed 96 · `Explorar` **activo** (bold, rail «Explorar activo») | 24 / 32 | **2** | **112** | 96 / 96 | no |
| `--narrow` 80 · Explorar | 24 / 32 | 2 (64 px) | 112 | 79 / 80 | no |
| Expanded 260 · Inicio/Explorar/Guardados/Perfil | 28 / 40 | 1 / 1 / 1 / 1 | 64 | 260 / 260 | no |
| Expanded 260 · `Configuraciones` | 28 / 40 | 2 (80 px) | 92 | 260 / 260 | no; píldora 84, texto dentro con 2 px |

- La etiqueta completa se ve: `labH` = líneas × `line-height` exacto (32 = 2 × 16; 96 = 3 ×
  32; 80 = 2 × 40). Ningún caso da `scrollHeight > clientHeight`.
- No se solapa con el icono: 4 de gap + 8 de diferencia entre indicador de 32 e icono de
  24 en vertical, 8 en horizontal. El hueco se mantiene a 200 %.
- El icono **no** escala (24 px fijos, `:48`) mientras la etiqueta llega a 24/28 px. Ver
  P3-3.
- En la píldora del expandido, `inset-block: calc((64 − 56)/2)` (`:399-405`) define arriba
  y abajo, así que **la píldora crece con el ítem** (92 → 84) y el texto nunca se sale de
  ella.
- A 1280 no hay desborde de página (`scrollWidth` = `clientWidth` = 1280). A **320 px con
  texto al 200 %** la página desborda 125 px, pero **no por la etiqueta**: ver P3-4.

## 5. RTL (`document.documentElement.dir = "rtl"`)

- **Collapsed 96**: `text-align: center`; delta del centro del texto contra el del ítem =
  **0,01 px**, delta contra el del rail = **0,01 px**. Centrado real, no solo declarado.
- **Narrow 80**: delta contra el ítem = **0,01 px** (0,51 contra el borde del rail por el
  `1px` del `--divided`).
- **Expanded 260**: `text-align: start` resuelve a **derecha**; el icono queda a 16 del
  borde inicial (derecha) y el texto arranca a 48 de ese borde, o sea **16 + 24 + 8**: el
  hueco icono-etiqueta se conserva y el orden visual se espeja (icono a la derecha, texto a
  su izquierda). `padding-inline` 16/16 y píldora con `inset-inline` se espejan solos.
- La etiqueta latina dentro de RTL se alinea a la derecha y conserva el orden LTR de sus
  glifos: es el comportamiento bidi correcto.

Sin hallazgos en este eje.

## 6. Elipsis, `overflow-wrap`, `hyphens`, `text-wrap`

- Sin `text-overflow: ellipsis` en ningún estado. `white-space: normal`, `word-break:
  normal`: se envuelve, no se trunca.
- `overflow-wrap: anywhere` (`:301`) es la propiedad que impide el desborde; además
  mantiene el `min-content` de la etiqueta en un carácter, así que el rail nunca se ensancha
  por culpa de una palabra larga (rail `scrollWidth` = ancho en las tres variantes).
- `hyphens: auto` (`:302`) **no inserta ningún guion** en esta instalación: con
  `overflow-wrap: normal` la palabra ni se parte y desborda (102,22 px en una caja de 96);
  con `overflow-wrap: anywhere` parte sin guion (95,2 + 7,03 px, sin glifo añadido).
  Probado también `hyphens: none` y `overflow-wrap: break-word`: misma rotura. Ver P3-1.
- `text-wrap: balance` (`:300`) no reequilibra roturas de emergencia: sin puntos de corte no
  hay nada que repartir, y el resultado es 95,2 / 7,03.

## Hallazgos

### P2-1 · La rotura de una palabra larga queda sin guion y con huérfanas

En `--narrow` (79 px útiles) `Notificaciones` parte en «Notificacion / es» y a 200 %
`Explorar` —una etiqueta real del demo— parte en «Explor / ar». En 96, `Configuraciones`
parte en «Configuracion / es» (95,2 + 7,03). No es truncado: la etiqueta completa se ve, el
ítem crece y no hay elipsis, por eso no es P1; pero el resultado se lee como dos palabras y
deja una línea de dos letras.

La causa es la combinación `overflow-wrap: anywhere` + ancho fijo: la línea se llena hasta
el último glifo que cabe. La guía exige etiquetas de una palabra, así que no hay punto de
corte legal; a 2× envolver está permitido, pero la calidad del corte no está cuidada.

Opciones, en orden de coste:

1. Documentar el límite por variante en el preview/README: 96 admite ~11 caracteres a 100 %
   y ~7 a 200 %; 80 admite ~6 y ~4. Más allá, se parte sin guion.
2. Aceptar la rotura y no prometer guion (retirar `hyphens: auto`, ver P3-1).
3. Si el consumidor necesita palabras largas, usar 96 en vez de `--narrow` y asumir que a
   2× se parte igual.

Descartado: reducir tamaño o tracking para que quepa. La guía lo prohíbe y el tracking es
parte del rol.

### P2-2 · A 200 % el destino activo no cabe en 96 y cambia la altura del ítem al seleccionar

`Explorar` a 24 px mide **93,8** inactivo (2,2 px de holgura en 96) y **más de 96** en bold
(700): el activo envuelve en 2 líneas y su ítem mide **112** mientras los vecinos miden
**80**. Medido en el rail «Explorar activo» del demo (`etiquetas-activo-200.json`): mismo
texto, dos alturas según el estado. A 2× la selección mueve la geometría del rail 32 px.

La guía permite envolver a 2× y la etiqueta se ve completa, así que no es un fallo de
accesibilidad; es una inconsistencia visible justo en el umbral que la guía nombra.
Alternativas:

1. Reservar la altura de dos líneas cuando el texto escala (subir
   `--m3-navigation-rail-item-height` en una media query de texto grande) para que la
   selección no mueva nada, aunque quede aire vacío en los inactivos.
2. Aceptarlo y documentarlo: «a partir de 2× una etiqueta de 8 caracteres en bold ocupa dos
   líneas; el ítem crece».
3. No tocar nada más: el ítem ya crece y no recorta.

### P3-1 · `hyphens: auto` y `text-wrap: balance` no hacen lo que parecen

`hyphens: auto` no produce guion en español en esta build: con `overflow-wrap: normal` la
palabra no se parte y **desborda**. Si alguien cambia `overflow-wrap` confiando en la
partición, el resultado será desbordamiento, no un guion. `text-wrap: balance` solo actúa
sobre puntos de corte existentes; en una etiqueta de una palabra no cambia nada. Sugerencia:
retirar `hyphens: auto` o dejar escrito que la partición con guion no está disponible para
`es` y que el corte de emergencia es mudo.

### P3-2 · El salto 12 → 14 px al expandir no está contado en el preview

La decisión es correcta (§2), pero el `hint` de «Expandido» describe ancho, píldora y color
y no menciona que la etiqueta pasa de `label-medium` a `label-large`. Una línea lo evita:

> la etiqueta sube a `label-large` 14/20 por paridad con el drawer al que sustituye

### P3-3 · A 200 % el icono se queda en 24 px: la jerarquía icono/etiqueta pasa de 2:1 a 1:1

`--m3-navigation-rail-icon-size: 24px` está en píxeles (`:48`) mientras la etiqueta escala
con `rem`. No incumple WCAG 1.4.4 (los iconos no son texto) y 24 dp es el tamaño de la
especificación, pero a 2× el icono deja de leerse como el elemento primario. Si se quiere
mantener la jerarquía sin romper el token, la vía es una media query de texto grande que
suba el icono a 32 px, no ponerlo en `em`.

### P3-4 · El preview desborda 125 px a 320 con texto al 200 % (no es la etiqueta)

A 320 px y raíz de 32 px: `document.scrollWidth` = 445 vs 320 → **125 px de scroll
horizontal**; a 100 % no hay desborde (320 = 320). Los culpables no son las etiquetas: el
rail sigue midiendo 96 (y 260 el expandido, que cabe hasta 309), y ninguna etiqueta sale de
su rail (`pastRail ≤ 0`). El desborde viene del contenido de demostración:
`.shell__blocks` usa `minmax(min(100%, 12rem), 1fr)` y a 2× son 384 px, más el `padding`
del `body` en `rem` (48 por lado). Efecto colateral: el rail del ejemplo RTL queda 81 px
fuera del viewport porque su cáscara mide 338. Es CSS del preview, no del componente; se
arregla con `minmax(0, 1fr)` + `min-inline-size: 0` en `.shell__block` (o bajando el mínimo
a `8rem`).

## Resumen de la medida

- Escala exacta: 12/16/0,5004 px y 14/20/0,0994 px; 500 → 700 emphasized; sin `font-size` en
  px ni pesos sintéticos; el tamaño no se reduce para que quepa.
- 0 elipsis, 0 truncados, 0 desbordes horizontales del rail en las tres variantes a 100 % y
  a 200 %; la etiqueta completa siempre se ve y el ítem crece 64 → 80/112/144.
- RTL correcto: centrado a 0,01 px en collapsed, `start` con sangría 16 y hueco 8 en
  expanded.
- Reservas: rotura sin guion con huérfanas (P2-1), salto de altura al seleccionar a 2× en 96
  (P2-2), `hyphens` inerte (P3-1), salto 12 → 14 px sin documentar (P3-2), icono 24 fijo
  (P3-3) y desborde del preview a 320/200 % (P3-4).
