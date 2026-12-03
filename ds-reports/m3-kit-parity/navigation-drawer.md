# Navigation drawer — paridad con el Material 3 Design Kit

**Veredicto: paridad alta tras corregir cabecera, secciones, divisor y el aire
vertical de la fila.** El paquete ya acertaba en lo estructural: panel de 360,
píldora de 336 × 56 con radio 28, icono de 24 a 28 del borde, etiqueta a 64,
hueco de 12, tipografía `label-large` (14 / 20 / 0,1), roles de color, estados,
radios 0/16, elevación 0 standard / 1 modal y todo el contrato del modal
(diálogo, foco, trampa, Esc, scrim y retorno del foco). Se desviaba en la
**cabecera y las etiquetas de sección**, que medían 44 y 36 de alto en vez de la
fila de 56 del kit y usaban `title-small` enfatizado; en el **divisor**, que iba
a todo el ancho con 8 de margen vertical en vez de 304 con sangría de 28 y sin
aire propio; y en el **aire vertical de la fila**, que se había resuelto con un
alto mínimo y 0 de padding, de modo que una etiqueta de dos líneas quedaba a 8
del divisor (y a 0 al 200 %). Quedan, con argumento, la forma 0/16 del panel
frente al 16 en las cuatro esquinas del kit, el target de 360 frente al ítem de
336, el peso 700 de la etiqueta activa, la ausencia de badge y el `inert` del
fondo. La re-verificación adversaria del §7 no encontró P1 y dejó un solo P2
abierto (ese `inert`, con decisión argumentada).

Fecha: 2026-12-03 · Rama `parity/navigation` · Sin push.
Fuente: espejo `figma/material3` — página **Navigation** (`55141:14251`) y
`COMPONENT` **Navigation Drawer** (`51593:5827`, 360 × 754), con sus bloques
**Building Blocks / Headline** (`53033:28556`), **Section header**
(`51593:5251`), **Nav item** (`51593:5254`, variantes `Selected` × `State`) y
**Horizontal/Middle-inset** divider (`51816:5870`). Consultas con
`figma-local.mjs` (`tree`, `node`, `var`) y contraste con la tabla de medidas
publicada por M3 (contenedor 360; forma 0,16,16,0; indicador 336 × 56; icono
24; padding 28; indicador a 12; separación entre elementos 0).
Medición: `tools/ds-probe.ps1` + `tools/probes/navigation-drawer-kit.js`
(Chrome local, `deviceScaleFactor 1`, `document.fonts.ready`), 1280 × 900 y
320 × 800. Movimiento y geometría fina con
`tools/probes/navigation-drawer-styles.js`; auditorías con `css-audit.js` y
`motion-audit.js`.

## 1. Matriz del kit

| Elemento | Nodo | Medida en el kit |
|---|---|---|
| Contenedor | `51593:5827` | 360 × 754, padding 12, radio 16 (variable `Corner/Large`), `surface-container-low`, sin efectos |
| Contenido (slot) | `59255:2309` | 336 de ancho, sin separación entre filas |
| Cabecera | `53033:28556` | 336 × **56**, texto a 28 del panel, `label-large` 14 / 20 / 0,1 a 500, `on-surface-variant`, 18 de padding vertical (HUG) |
| Sección | `51593:5251` | 336 × **56**, `paddingTop/Bottom` 18 en el componente, mismo texto y sangría que la cabecera |
| Ítem | `51593:5254` | 336 × 56; píldora 336 × 56 radio 28 (100 en Figma, recortado a 28); relleno 16; gap 12 |
| Icono | `51593:5269` | 24, a 28 del borde del panel |
| Etiqueta | `51593:5271` | `label-large` 14 / 20 / 0,1; 500 inactiva, SemiBold (600) activa; a 64 |
| Badge | `51593:5272` | 32 de ancho al final (nuestro componente no lo expone) |
| Activo | `51593:5737` | relleno `secondary-container`, contenido `on-secondary-container`, icono relleno |
| Divisor | `51849:5575` | 336 × 1 con relleno 16 → línea de **304**, inset 28, sin margen vertical |
| Forma | M3 | `0,16,16,0` (borde final redondeado); el kit lo dibuja suelto con 16 en las cuatro esquinas |
| Elevación | M3 | 0 standard, level 1 modal (el componente del kit no declara `effects`) |

## 2. Diferencias encontradas

| Medida | Kit | Antes | Después |
|---|---|---|---|
| Alto de cabecera | 56 | 44 (8 del scroll + 16/8) | **56** |
| Tipo de cabecera | `label-large` 500 | `title-small` enfatizado 700 | **`label-large` 500** |
| Sangría de cabecera | 28 | 28 ✔ | 28 |
| Aire vertical de la fila | 18 / 18 | 0 (alto mínimo 56) | **18 / 18** |
| Alto de sección | 56 | 36 (12/4) | **56** |
| Tipo de sección | `label-large` 500 | `title-small` 500 (mismas métricas, fila corta) | **`label-large` 500** |
| Padding superior del contenido | 12 | 8 | **12** |
| Divisor (ancho) | 304 | 360 | **304** |
| Divisor (sangría) | 28 | 0 | **28** |
| Margen vertical del divisor | 0 | 8 + 8 | **0** |
| Píldora | 336 × 56, radio 28 | 336 × 56, radio 28 ✔ | 336 × 56, radio 28 |
| Icono | 24 a 28 | 24 a 28 ✔ | 24 a 28 |
| Etiqueta | a 64, 14 / 20 / 0,1 | a 64, 14 / 20 / 0,1 ✔ | a 64, 14 / 20 / 0,1 |
| Gap icono–etiqueta | 12 | 12 ✔ | 12 |
| Fondo / inactivo | `surface-container-low` / `on-surface-variant` | ✔ | ✔ |
| Activo | `secondary-container` / `on-secondary-container` | ✔ | ✔ |
| Forma | 0,16,16,0 | ✔ | ✔ |
| Elevación | 0 / 1 | ✔ | ✔ |

El resto ya coincidía: target de ítem de 56 de alto, `aria-current` único por
panel, icono relleno en el activo, capa de estado sobre la píldora, foco de 3
con `outline-offset` 2, RTL por propiedades lógicas y el reparto de movimiento
(entrada de la píldora 56 → 336 con `spatial-default`, panel modal 500/300 ms).

## 3. Cambios

### `src/components/navigation-drawer.css`

1. **Cabecera y sección comparten fila.** Una sola regla para
   `__headline` y `__section`: `display: flex`, `align-items: center`,
   `min-block-size: 56px`, texto `label-large` (14 / 20 / 0,1) en peso 500 y
   **18 de padding vertical** (`--m3-navigation-drawer-row-padding`), que es el
   `paddingTop/Bottom` del `Section header` del kit: 18 + 20 + 18 = 56. Antes la
   cabecera era `title-small` enfatizado (700) y cada bloque tenía su propio
   reparto vertical (16/8 y 12/4).
2. **Sangría única de 28.** Nuevo token `--m3-navigation-drawer-text-inset`
   (28) para cabecera, sección y divisor; elimina los `28px` literales
   duplicados y deja el divisor en 360 − 2 × 28 = 304.
3. **Divisor `middle-inset`.** `margin-block: 0` y `margin-inline: 28`. La línea
   de 1 px la sigue poniendo `.m3-divider`; la fila de 56 de la sección
   siguiente da el respiro, como en el kit (separación entre elementos 0).
4. **Padding superior del contenido a 12**, el mismo que el contenedor del kit
   (antes 8), para que la cabecera arranque a 12 del borde.
5. **Aire vertical de la fila (re-verificación adversaria).** Se añade
   `--m3-navigation-drawer-row-padding: 18px` y `padding-block` en
   `__headline` y `__section`. Con `min-block-size` y 0 de relleno, la fila de
   una línea medía 56 pero, al envolver la etiqueta, el texto quedaba sin aire
   (8 por lado a 1× y 0 al 200 %) y el divisor se pegaba a la última línea. El
   `Section header` del kit es HUG con 18 arriba y abajo: 2 líneas → 76 y
   200 % → 76 (una línea) / 116 (dos). El padding mantiene ese aire a cualquier
   tamaño de texto.
6. **Comentarios** de geometría y tokens actualizados (fila de 56, divisor 304,
   contenido a 28). No se renombró ninguna clase ni token público y no se añadió
   ningún color literal.

### `preview/navigation-drawer.html`

- Textos de las secciones 1 y 2 actualizados (cabecera de 56 con 18 de aire,
  `label-large`, divisor de 304 con sangría de 28 y sin aire vertical).
- Nota nueva **«Medidas del kit»** con la píldora, el icono, la etiqueta, la
  fila de 56, el divisor y la diferencia 0,16,16,0 / 16 × 4.
- **Nombres accesibles únicos** para los diez landmarks. La página repite el
  mismo contenido en varios especímenes y había cuatro «Correo» y dos
  «البريد»; cada cabecera conserva su texto visible y añade un
  `.visually-hidden` con el contexto: «(estándar)», «(modal)», «(tema claro)»,
  «(texto al 200 %)», «(RTL)» y «(modal RTL)». Así `aria-labelledby` da nombres
  distintos sin cambiar el dibujo.

### Informe

`ds-reports/m3-kit-parity/navigation-drawer.md` (este archivo).

## 4. Contrato del modal (verificado, no reescrito)

`src/behaviors/navigation-drawer.js` no se tocó. La sonda abre el espécimen
interactivo y comprueba el ciclo completo:

| Comprobación | Resultado |
|---|---|
| `role="dialog"` + `aria-modal="true"` en el panel | ✔ |
| Scrim `aria-hidden="true"` y opacidad 0,32 al abrir | ✔ |
| Foco inicial en el primer destino («Escuchar ahora») | ✔ |
| Tab desde el último → primero y Shift+Tab desde el primero → último | ✔ |
| Flechas, Inicio y Fin recorren los destinos | ✔ |
| `Esc` cierra y devuelve el foco al disparador | ✔ |
| Clic en el scrim cierra y devuelve el foco | ✔ |
| Contenedor cerrado con `inert` y `aria-hidden="true"` | ✔ |
| `inert` del fondo con el modal abierto | ✘ (ver desviaciones) |

## 5. Desviaciones y límites

- **Forma del panel.** El kit dibuja el componente suelto con 16 en las cuatro
  esquinas; M3 publica `0,16,16,0` y el paquete aplica eso: el borde de anclaje
  va recto y solo se redondea el que mira al contenido. En RTL se intercambian
  solos. Es la lectura correcta para un panel pegado al borde.
- **Target del destino.** El ítem mide 360 de ancho con 12 de relleno y la
  píldora queda en 336, como el kit; la zona pulsable llega a los 360 y no a los
  336 del bloque del kit. La diferencia son 12 px por lado, invisibles y a favor
  del target táctil.
- **Peso de la etiqueta activa.** El kit usa Roboto SemiBold (600) y la guía de
  implementación deja el peso en 500; el paquete aplica
  `emphasized-label-large-weight` (700), el mismo criterio que
  `navigation-rail.css` y `navigation-bar.css`. Se conserva por coherencia de la
  familia de navegación.
- **Badge.** El `Nav item` del kit reserva 32 al final para un contador; este
  componente no expone badge (solo rail y bar lo hacen). El contenido sigue a
  28 del borde final, como publica la tabla de medidas.
- **`inert` del fondo.** El behavior marca `inert` al contenedor cuando está
  cerrado, pero no al resto de la página cuando el modal está abierto. Decisión
  tras medirlo: **`aria-modal="true"` basta** para el árbol de accesibilidad
  (ARIA 1.2 saca el fondo del árbol cuando el diálogo es modal), y los otros
  tres canales están cubiertos: el contenedor `position: fixed; inset: 0` con
  `pointer-events: auto` intercepta el puntero, `trapTab` encierra el teclado
  (probado desde el último, el primero, el propio panel y un elemento de fuera)
  y `lockScroll` frena la rueda. El hueco residual es de montaje: si el
  consumidor mete el contenedor en un ancestro con `transform` —lo que hace el
  escenario del preview a propósito— el `fixed` se limita a ese ancestro y el
  fondo queda clicable; ahí `inert` sí sería necesario. Queda como **P2 de
  consistencia**: `navigation-rail.js` sí aísla los hermanos del contenedor
  (`isolateBackground`); el drawer no. No se toca el behavior en esta pista
  porque el espécimen que nace abierto dejaría inerte toda la galería y porque
  el cierre tendría que liberar el fondo antes de devolver el foco.
- **Scroll del documento.** Los tres especímenes modales llevan
  `data-navigation-drawer-lock-scroll="false"` para no mover la página de la
  galería al abrirse; el bloqueo sí está implementado y se prueba en el
  contrato (`lockScroll`).
- **Ancho en ventanas de 320.** El panel ocupa el ancho disponible (320) y el
  scrim no queda a la vista; no hay tope de «ventana − 56» en el kit ni en la
  tabla de medidas de M3, así que no se inventa aquí. En ese ancho el cierre
  sigue disponible con `Esc` y con los destinos.

## 6. Verificación

```powershell
.\tools\ds-probe.ps1 -Page preview/navigation-drawer.html -Repo design-system\.worktrees\navigation -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\navigation-drawer-kit.js
.\tools\ds-probe.ps1 -Page preview/navigation-drawer.html -Repo design-system\.worktrees\navigation -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\navigation-drawer-adv.js
.\tools\ds-probe.ps1 -Page preview/navigation-drawer.html -Repo design-system\.worktrees\navigation -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\navigation-drawer-320.js
& "C:\Program Files\nodejs\node.exe" tools\css-audit.js (Resolve-Path design-system\.worktrees\navigation).Path
& "C:\Program Files\nodejs\node.exe" tools\motion-audit.js (Resolve-Path design-system\.worktrees\navigation).Path
```

- `navigation-drawer-kit.js`: **37/37 comprobaciones**, `failed: []`. Diez
  paneles (siete standard y tres modales) con 360 de ancho, píldora 336 × 56
  radio 28, icono 24 a 28, etiqueta a 64, gap 12, cabecera y sección de 56 a 28,
  divisor 304 a 28 sin margen vertical, colores por rol en tema oscuro y claro,
  radios 0/16, elevación 0/1, un `aria-current` por panel, nombres de landmark
  únicos y foco de 3 px. El espécimen de texto al 200 % se excluye de
  `header56`, como ya se hacía en `headerType`: su fila crece a 76 (HUG del
  kit), igual que el destino crece a 80.
- `320 × 800`: sin desbordes ni errores de consola (`console: []`). El panel se
  adapta al ancho y la etiqueta no se recorta.
- `navigation-drawer-styles.js`: la píldora sigue entrando de 56 a 336 con
  radio 28/28 constante (sin `scaleX`), el modal abre en 500 ms y cierra en
  300 ms + visibilidad, y RTL/200 % no desbordan.
- `css-audit.js`: 42 archivos, 0 problemas. `motion-audit.js`: 37 archivos,
  P1 0; `navigation-drawer.css` no aparece en los avisos P2/P3 (son de
  `button-group`, `checkbox`, `divider`, `field`, `list`, `search` y `surface`).

## 7. Re-verificación adversaria (2026-12-03, pista B)

Segunda pasada sobre `d5f96ad`, con probes propios
(`tools/probes/navigation-drawer-adv.js` y `navigation-drawer-320.js`) que miden
lo que la sonda de paridad no separaba: aire real de la fila con una y dos
líneas, línea base, geometría del divisor contra la píldora anterior, espejo en
RTL, contraste calculado y el borde del ciclo de foco.

| Punto | Medición | Veredicto |
|---|---|---|
| Cabecera 1 línea | 56 de alto; caja de línea 18 / 18; glifo 20 / 20; línea base 33; 14 / 20 / 0,1 / 500; `on-surface-variant` | ✔ idéntico al `Section header` del kit |
| Sección 1 línea | 56; 18 / 18; 500 | ✔ |
| Etiqueta de dos líneas (1×) | antes 56 con 0 de padding y 8 de aire de línea; **ahora 76 con 18 / 18** | ✔ corrige la fila |
| Etiqueta de dos líneas (200 %) | antes 80 con 0 / 0 y el texto pegado al divisor; **ahora 116 con 18 / 18** | ✔ corrige el pegote |
| Divisor | 304 × 1 a 28 / 28; `margin-block: 0`; un solo borde; sin fondo ni sombra; `gap` al ítem anterior 0 y a la sección 0 | ✔ como el kit |
| Divisor vs píldora | la curva de la píldora deja 0,29 px a la altura del divisor en x = 28 del panel: la línea nace tangente, igual que en el dibujo del kit | ✔ no se añade margen |
| RTL | texto de cabecera y sección a 28 del borde derecho; divisor 28 / 28; icono a 16 dentro del indicador; etiqueta a 64; esquina 16 al borde de anclaje izquierdo | ✔ espeja |
| Píldora / target | ítem 360, píldora 336 × 56, radio pintado 28 (computed 999 → recorte a 28), relleno al 100 %, `scrollWidth` del panel 0 | ✔ |
| 320 | panel 270 (cáscara de 320 con el padding de la página), píldora 246 radio 28, divisor 214, 0 de desborde de página, de ítem y de etiqueta; al 200 % el destino mide 80 y el radio 40 | ✔ |
| Modal | `role="dialog"`, `aria-modal="true"`, nombre «Biblioteca»; foco inicial en el primer destino; Tab desde el último → primero, Shift+Tab del primero → último, y también desde el panel (`tabindex="-1"`) y desde fuera; flechas / Inicio / Fin; Esc y scrim cierran y devuelven el foco; destino cierra sin devolverlo (documentado) | ✔ |
| `inert` del fondo | 0 hermanos con `inert`, 0 con `aria-hidden`; `aria-modal` + capa fija + trampa + scroll lo cubren; el rail sí aísla | P2 (decisión en §5) |
| AX | 10 landmarks con nombres únicos (7 `nav` + 3 `dialog`), un `aria-current="page"` por panel, `aria-labelledby` de las listas resuelve, ids de sección únicos, activo tabulable, scrim `aria-hidden` | ✔ |
| Contraste | activo sobre píldora 6,04 (oscuro) / 6,11 (claro); inactivo 8,08 / 5,79; cabecera y sección 8,08 / 5,79; anillo de foco 10,27 y 5,65; todos ≥ 4,5 | ✔ |
| Regresión | `navigation-bar-kit.js` `failed: []`; rail 96 / 64 / 56 × 32 sin desborde; `preview.html` a 320 sigue con 208 de desborde preexistente (galería), sin tocar | ✔ |

Hallazgos: **P1 ninguno**. **P2 abierto**: el `inert` del fondo, decidido y
argumentado en §5, pendiente de alinear con `navigation-rail.js`. **Corregido en
este pase**, con medición antes/después: el aire vertical de la fila de 56. Se
descartó tocar el divisor: su separación 0 es la del kit y su tangencia con la
píldora (0,29 px) también.
