# Navigation rail — verificación por característica (2026-12-02)

> Los subagentes adversarios se quedaron sin saldo a mitad de la campaña y este
> documento recogió una verificación directa con probes como respaldo. Después
> se recargó el saldo y cada característica tiene su **informe propio** en esta
> misma carpeta (`geometria-expanded.md`, `color.md`, `tipografia.md`,
> `estados.md`, `menu-behavior.md`, `modal.md`, `fab-badges.md`,
> `conformidad.md`, `accesibilidad.md`, `modificadores.md`). Esos informes son
> la fuente autoritativa; este resumen conserva las mediciones de la primera
> pasada.

Rama: `feat/nav-rail-expressive` (PR #1). Estado final: **0 P1 y 0 P2 en las
diez características**, cada una con su informe y su ronda de re-verificación
adversaria. Los P3 restantes se listan al final de cada apartado; los aceptados
con argumento están en el README y en los comentarios del CSS.

## 1. Geometría (collapsed, expanded, narrow)

Probe: `rail-expanded.js`, `pill-width-entrance.js`.

| Medida | Esperado (token) | Medido |
|---|---|---|
| Ancho collapsed / narrow | 96 / 80 | 96 / 80 |
| TopSpace | 44 | 44 sin header; el header ocupa esa franja |
| Separación de destinos | 4 collapsed · 6 expanded | 4 · 6 |
| Ítem | 64 | 64 (fila en expanded, columna en collapsed) |
| Indicador vertical | 56 × 32 | 56 × 32 |
| Indicador horizontal | 56 de alto, ancho completo | 56 × 228 (260 − 2×16) |
| Sangría / icono / hueco | 16 / 24 / 8 | 16 · icono a 16 · etiqueta a 48 |
| Ancho expanded | 220–360 | 260 por defecto; `clamp` verificado con 200 → 220 y 400 → 360 |
| Header | mínimo 40 | 56 con menú + FAB |
| Píldora al cambiar | ancho 32 → 56 sin `scaleX` | 32 → 56, `transform: none`, radio 999 siempre |
| Halo pill/capa en reposo | 0 | 0 |

P3: el header con menú y FAB mide 56 y no 44; M3 solo publica mínimo (40) y
TopSpace (44), así que crece con el contenido.

## 2. Color y roles

Ver `color.md` (agente). Resumen: 6/6 roles correctos, etiqueta activa vertical
`secondary` y horizontal `on-secondary-container`, contraste de texto 4,83:1
(claro) y 5,07:1 (oscuro), relleno apagado 5,79:1. Cerrado el P2 de la capa del
ítem activo horizontal (teñía con `on-surface-variant`).

## 3. Tipografía

Probe: `rail-type-200.js`.

| Caso | Medido |
|---|---|
| Collapsed normal | etiqueta 12/16, una línea, sin recorte |
| Expanded normal | etiqueta 14/20 (`label-large`), una línea |
| Collapsed 200 % | ítem 64 → 80; etiquetas de hasta 93,8 px caben en 96 sin recorte |
| Expanded 200 % | etiqueta 40 px de alto dentro de ítem de 64; sin recorte |
| Narrow 200 % | ítem 112 con dos líneas, `overflowRight: 0` |
| Desborde de página | 0 en todos los casos |

P3: M3 no publica tipografía para el rail; `label-large` en expanded es decisión
propia por paridad con el drawer, documentada en el CSS.

## 4. Estados

Medido con CDP real (ratón, Tab y toque), muestreo por fotograma y PNG
decodificado: 48/48 comprobaciones (ver `estados.md`).

- Capas 8 / 10 / 10 solo sobre la píldora; activo horizontal con tinta
  `on-secondary-container` y +12 de capa.
- El target abarca todo el ancho del ítem: hover y pulsado también desde el
  borde.
- Foco: anillo de 3 px `#6f4ea1` en los cuatro lados (offset 2 en collapsed,
  −4 en expanded, sin tapar la etiqueta). El clic no deja anillo.
- `forced-colors`: el anillo del expandido pasa a `CanvasText` con offset −3,
  así queda entero dentro del ítem (0–3), sobre `Canvas` (21:1), con 1 px de
  separación antes de la píldora `Highlight`.
- `prefers-reduced-motion`: `transition-property: none` y cero animaciones.
- Táctil: sin capa pegada aunque quede `:hover`.

P3: 1 px del anillo dentro de la caja de línea de la etiqueta en collapsed;
cruce de ~50 ms al cambiar de destino con las dos píldoras parcialmente
encendidas (máx. 38 %); solo `aria-current="page"` pinta el activo (`true` y
`step` se aceptan en el marcado pero no cambian el estilo).

Desviaciones aceptadas: contraste píldora/rail 1,02:1 claro y 1,15:1 oscuro
(consecuencia de la paleta M3: `secondary-container` sobre
`surface-container`); anillo de foco expanded 252 px, 24 más ancho que la
píldora, porque el target es todo el ancho y el `outline-offset` es uniforme.

## 5. Menú y behavior

Probe: `rail-keyboard.js`.

| Comprobación | Resultado |
|---|---|
| `aria-expanded` y etiqueta del disparador | false → true, «Expandir» → «Contraer» |
| Flechas ↓ ↑, Home, End entre destinos | 5/5 |
| Tab atrapado en el modal (ida y vuelta) | sí, 4 focusables |
| Escape cierra y devuelve el foco al disparador | sí (con el disparador enfocado al abrir) |
| Scroll bloqueado/restaurado | sí / sí |
| Estado inicial coherente | sí (`aria-expanded` del marcado) |
| Sin JS | el estado es una clase; un rail estático expandido funciona |

P3: si el disparador no tenía el foco antes de abrir (apertura por API), el foco
vuelve al último elemento enfocado, que es el comportamiento esperado. El
estado interno no se observa si alguien muta la clase `--expanded` por fuera; y
sin JS la etiqueta del menú interno del modal debe traer el valor correcto en el
marcado.

Icono del menú: dos glifos (`--expand` / `--collapse`) alternados por
`aria-expanded` del propio disparador, con especificidad (0,3,0 / 0,4,0) que gana
a `.m3-icon-button .m3-icon` sin depender del orden de hojas. Medido: un solo
glifo visible en los cinco disparadores (tres del rail, el interno y el externo
del modal), en ambos estados.

## 6. Modal

Probes: `rail-modal.js`, `rail-modal-release.js`, `rail-keyboard.js`.

- `role="dialog"` + `aria-modal` en el **contenedor** (el `<nav>` conserva su
  landmark); el fondo se aísla por la cadena de ancestros hasta `body` y se
  libera antes de devolver el foco.
- Cierre: `--closing` bloquea el puntero y el scroll hasta que el panel sale
  realmente de la ventana; se vigila por fotograma, no por duración nominal
  (medido: fuera y liberado en el mismo fotograma, ~209 ms, antes 232/515).
- `translate` de −100 % a 0 con `spatial-default`; scrim 0 → 0,32; clic en el
  scrim cierra.
- Radio `large` (16) en el borde interior, elevación 2, ancho 260, alto completo.
- RTL: `translate` desde +100 % (regla `:dir(rtl)`), radio en el borde izquierdo.
- El disparador externo (`aria-controls`) y el menú interno funcionan a la vez;
  los tres cierres devuelven el foco al disparador.

P3: el scrim 0,32 es decisión del paquete (M3 no publica valor); `TopSpace` de
62 en el panel por el header; estado por clase (`.m3-navigation-rail--open`), no
por atributo.

## 7. FAB anidado

Probes: `rail-fab-badge.js`, `rail-fab-morph.js`, `rail-fab-icon-anchor.js`.

- Colapsado: 56 × 56, `--m3-fab-elevation` = `none` (level 0), etiqueta oculta
  y sin subrayado en `<a>`.
- Expandido: morph a Extended FAB; 56 → 99,45 → 98,86 al abrir y 98,86 → 56 al
  cerrar, monotónico en ambos sentidos.
- Icono anclado a 16 px en el **100 % de los fotogramas** (antes saltaba 16 →
  1,7); la etiqueta se recorta con elipsis si no cabe y no desborda el rail
  (tope 228 en el de 260, también a 200 %).
- Un `.m3-fab--small` no morpha y conserva 40 × 40 con radio 12.

P3: el morph usa `interpolate-size: allow-keywords`; en navegadores sin esa
propiedad el ancho cambia sin animar. Con reduced el FAB queda en 1 ms en vez de
`none`. Offset vertical del badge anclado al ítem (−6/−8/−2 con icono 24/20/32).

## 8. Badges

- Colapsado: absoluto en la esquina superior derecha del icono (empieza 8 px
  antes del borde del icono y 6 px por encima), 16×16 para el grande.
- Expandido: estático después de la etiqueta, sin empujar la píldora.
- El contenedor no intercepta el puntero y no altera el target.

## 9. Modificadores

Ver `modificadores.md` (agente). `--narrow` 80 exacto, `--divided` 1 px a cada
lado según el sentido, `--elevated` nivel 1 y `forced-colors` con borde. El P1 de
`--center` (centraba también el header) quedó cerrado con márgenes automáticos
en el primer y último destino.

## 10. Conformidad y accesibilidad

Conformidad: **apto**, con los cuatro diseños comunes en el preview (3; 3+menú;
3+FAB; 3+menú+FAB), el glifo del menú en sus cinco disparadores y las
desviaciones argumentadas (píldora full-width, transición collapsed↔expanded
instantánea, anillo 252 sobre píldora 228).

Accesibilidad: **apto**, sin P1 ni P2. Nombres accesibles sin el badge, foco
inicial en el primer destino del modal, trampa de 4 Tabs sin fugas, foco
devuelto al disparador en los tres cierres, fondo inerte por ancestros, anillo
legible en `forced-colors` y `2×` sin truncado. P3: doce `aria-current="page"`
en la maqueta (solo una debería serlo), etiqueta oculta que exige `aria-label`
(documentado en el README) y `aria-modal` sin `role` si el consumidor lo pone a
mano en un panel que el behavior no inicializa.

## 11. Paquete

`npm run check` limpio (`tsc --noEmit` + `vitest`), `tsc --strict` de un
consumidor contra los tipos publicados, `motion-audit` sin P1, 36/36 previews con
la consola vacía y cero desborde a 320.
