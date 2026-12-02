# FAB menu — auditoría de estilos y movimiento

**Alcance:** `src/components/fab-menu.css`, `preview/fab-menu.html`, `src/behaviors/fab-menu.js`
(fusión `e3f7f30`, `main` en `10dcd13`). Pase auditado: cascada por índice,
`visibility` a 300 ms, `CornerFull`, elevación 3→4→3 del disparador, capa única
por variable, `pointer-events: none` en la lista cerrada, entrada de 8 px y
`_place()` antes de `--open`.

**Veredicto: no aprobado.** La cascada, la rotación, la forma, la elevación y los
estados están alineados con los tokens y se comportan como dice el código. La
rama `--below` (lista sin sitio encima), que el pase tocó precisamente ahí, está
rota: al cerrar, la lista salta 308 px y 228 de sus 252 px quedan fuera del
viewport mientras el último ítem sigue al 80 % de opacidad; al abrir, los ítems
entran desde el lado contrario al FAB porque el `translateY(-8px)` de `--below`
nunca llega a calcularse. Son dos defectos con arreglo corto y ya validado
(§6).

| | |
|---|---|
| P1 | 1 — salto de `--below` al cerrar |
| P2 | 2 — dirección de entrada de `--below`; `exit-hold` con margen cero a 6 ítems |
| P3 | 10 — comentarios falsos, `forced-colors`, sombra recortada, preview desalineado, reduced-motion de 1 fotograma, deshabilitado, scroll, copia del token |

---

## 1. Método

- `tools\ds-probe.ps1 -Page preview/fab-menu.html -Local -Eval tools\probes\fab-menu-motion.js`
  (línea base del pase anterior).
- Driver propio por CDP (Chrome 158 headless, 1280×900 y 320×800, DPR 1) para lo
  que `getComputedStyle` no ve: `Emulation.setEmulatedMedia` real para
  `prefers-reduced-motion` y `forced-colors`, `CSS.forcePseudoState` para
  `:hover`/`:focus-visible`/`:active`, y muestreo por `requestAnimationFrame`
  con marca de tiempo (opacidad, `transform`, `visibility`, `pointer-events` y
  `getBoundingClientRect` por fotograma).
- Escenarios creados en memoria (clones de `[data-demo-menu]`, `position: fixed`
  arriba/abajo) para `--below`, 6 ítems y doble toggle. Nada del repositorio se
  modificó para medir.
- `tools\motion-audit.js` como comprobación estática: **0 hallazgos para
  `fab-menu.css`** (sin `transition: all`, sin duraciones/curvas literales fuera
  de tokens, `:hover` dentro de `@media (hover: hover)`, bloques
  `forced-colors` y `prefers-reduced-motion` presentes).

Tokens medidos en ejecución: `spatial-fast` = `350ms cubic-bezier(0.42, 1.67,
0.21, 0.9)`, `effects-fast` = `150ms cubic-bezier(0.31, 0.94, 0.34, 1)`,
`effects-default` = `200ms`, `corner-full` = `999px`, `corner-large` = `16px`.

---

## 2. Contra la tabla de tokens

| Token (component-tokens.md, FabMenuBaseline) | Pide | Medido | |
|---|---|---|---|
| `CloseButtonContainerWidth/Height` | 56 / 56 | 56 × 56 | ✅ |
| `CloseButtonContainerShape` | CornerFull | 999px | ✅ |
| `CloseButtonContainerElevation` | Level3 | `0 1px 3px / 0 4px 8px 3px` | ✅ |
| `CloseButtonIconSize` | 20 | 20px (`opsz 20`) | ✅ |
| `CloseButtonBetweenSpace` | 8 | 8px | ✅ |
| `ListItemContainerHeight` | 56 | 56px (72 a 200 %) | ✅ |
| `ListItemContainerShape` | CornerFull | 999px | ✅ |
| `ListItemContainerElevation` | Level3 | Level3 en reposo, hover, foco y pulsado | ✅ |
| `ListItemIconSize` | 24 | 24px | ✅ |
| `ListItemIconLabelSpace` | 8 | 8px | ✅ |
| `ListItemLeading/TrailingSpace` | 24 / 24 | 24px | ✅ |
| `ListItemBetweenSpace` | 4 | 4px | ✅ |

Forma y elevación cierran con la tabla. La única diferencia con el FAB es
deliberada y viene del token: el FAB es `CornerLarge` (16) y el botón de cierre
`CornerFull` (999). Ver §7.

---

## 3. Cascada

**Orden y retardos** (`transitionDelay` computado, 4 ítems):

| Ítem (DOM) | Al abrir | Al cerrar |
|---|---|---|
| 1 (arriba) | 90 ms | **0 ms** |
| 2 | 60 ms | 30 ms |
| 3 | 30 ms | 60 ms |
| 4 (junto al disparador) | **0 ms** | 90 ms |

La apertura nace en el ítem pegado al disparador y sube (0/30/60/90 desde el
último); el cierre recorre el orden inverso desde arriba. Coincide con lo
pedido. `--below` invierte a orden de DOM, como corresponde (el disparador queda
arriba).

**Inicio medido por rAF** (primer fotograma visible, 4 ítems): 100.4 / 67 / 34.4
/ 15.8 ms. Descontando el desfase del primer fotograma (~16 ms) los pasos son
30 ± 4 ms: la cuantización a 60 Hz, no un retardo mal puesto. Opacidad y
`transform` arrancan en el mismo fotograma (`firstVisible == firstMove` en los
cuatro).

**Salida: ¿queda un ítem visible de más?** La lista se oculta con
`visibility 0s linear 300ms`. El último ítem en desaparecer es el de abajo
(retardo 90 ms + 150 ms de fundido):

| Ítems | Último ítem a opacidad 0 | Lista `hidden` | Margen |
|---|---|---|---|
| 2 | 180 ms | 300 ms | +120 ms |
| 3 | 210 ms | 300 ms | +90 ms |
| 4 | 248 ms (medido) | 315.7 ms | **+67 ms** |
| 5 | 270 ms | 300 ms | +30 ms |
| 6 | 300.5 ms (medido) | **300.5 ms** | **0 ms** |

Con 6 ítems el corte cae exactamente cuando termina el fundido: en el fotograma
anterior la última opacidad es **0.0008**, así que a 60 Hz no se ve el corte,
pero no hay holgura ninguna (P2-2). Los 214/298 ms que midió el constructor
corresponden a un menú de 3 ítems, no al caso máximo.

**Sin fotograma perdido al abrir:** en el primer rAF (t = 0.2 ms) la lista ya
está `visible` y con `pointer-events: auto`; el primer ítem empieza su fundido en
ese mismo fotograma. `_place()` antes de `--open` sí evita el salto de geometría:
con `--below` la lista está en `top: 80` desde el fotograma 0.

**Recorte del desplazamiento:** 8 px de recorrido contra 8 px de relleno de la
lista; no aparece scroll durante la salida (`overflow-block: hidden` cerrada) y
el hit test a 260 ms del cierre devuelve el escenario, no el ítem
(`pointer-events: none`).

**Doble toggle** (abrir 45 ms → cerrar → 700 ms): opacidades `[0,0,0,0]`,
`hidden`, `pointer-events: none`. Reabrir a mitad de salida y volver a cerrar
converge a `[1,1,1,1]` con `pointer-events: auto`. La cascada por
`transition-delay` se interrumpe bien en ambos sentidos.

---

## 4. Rotación + → −

45° exactos, sin salto: `0 → 8.49 → 16.99 → 25.35 → …` en el primer tramo (sin
fotograma en 90° ni 180°) y valor final 45.000. El cierre vuelve a 0 por el mismo
camino.

El único matiz es el rebote del spring `spatial-fast`
(`cubic-bezier(0.42, 1.67, 0.21, 0.9)`), que sobre-rota a **49.14°** y regresa, y
al cerrar subpasa a **−4.14°**. Es el comportamiento del token (el mismo eje
espacial que usa el FAB), no un defecto; si se quisiera un giro sin rebote habría
que sacar la rotación de `spatial-*` (P3-10).

---

## 5. Estados, foco y puntero

Capa única por variable `--m3-fab-menu-state-opacity` (medido con pseudo-clases
forzadas por CDP):

| Estado | Disparador | Ítem |
|---|---|---|
| Reposo | 0 | 0 |
| Hover | 0.08 · elevación **4** | 0.08 · elevación **3** |
| Hover + foco | **0.10** · elevación **3** | **0.10** · elevación 3 |
| Hover + foco + pulsado | 0.10 · elevación 3 | 0.10 · elevación 3 |

El hover no pisa el foco: la regla de foco va después con la misma
especificidad y gana (0.08 → 0.10 comprobado con ambas pseudo-clases activas a
la vez). La elevación del disparador hace 3 → 4 → 3 y la de los ítems no cambia
nunca, como pide la tabla.

`background: currentColor` en `::before` con `isolation: isolate` y `z-index: -1`
deja la capa sobre el contenedor y bajo el contenido (no se pisa el texto).

**Puntero:** cerrada y durante toda la salida, `pointer-events: none` (el hit
test en el centro de un ítem devuelve el escenario, aunque el ítem siga
maquetado: `getClientRects().length === 1`). Abierta, `auto`. La lista cerrada
conserva `visibility: hidden`, así que tampoco recibe foco ni aparece en el
recorrido de tabulación.

**Anillo de foco:**
- Disparador: `3px solid` `on-surface`, `offset: 2px`. Contraste **15.44:1**
  contra el fondo del escenario y 16.78:1 contra la página. Ningún ancestro
  recorta (`overflow` todos `visible`); el anillo sobresale 5 px y la lista está
  a 8 px, así que no se solapan.
- Ítem: `3px solid` `on-surface`, `offset: -3px` por dentro (la lista recorta el
  desbordamiento). Contraste **13.92:1** contra `surface-container`. No toca el
  contenido (padding 24 px).
- En oscuro el anillo contra el relleno `primary-container` es **1.36:1**; el
  `offset: 2px` lo salva porque el borde exterior cae sobre la página (15.4:1).
  En claro, contra el relleno, 7.05:1. El comentario del CSS que promete 3:1
  «sobre primary-container… en oscuro» es incorrecto (P3-3).

---

## 6. Los dos fallos de `--below` (P1 + P2)

Escenario: menú `position: fixed` a 24 px del borde superior (no cabe encima).
El behavior aplica `--below`, la lista baja: `top: 80` con el disparador en
`24…80`. Correcto.

### P1 — al cerrar, la lista salta por encima del disparador y se sale de pantalla

`close()` quita `OPEN` **y `BELOW`** en la misma tarea, antes de que corra la
salida de 300 ms. La lista cambia `inset-block-end` por `inset-block-start`
instantáneamente (no hay transición de posición) y aparece arriba del FAB:

```
antes de cerrar : listTop  80  (lista debajo, 252 px de alto)
100 ms después  : listTop −228, listBottom 24, visibility visible
                  opacidades [0.01, 0.07, 0.29, 0.80]
```

Salto de **−308 px** (56 del disparador + 252 de la lista). Con 228 de 252 px
fuera del viewport, la salida se reproduce casi entera fuera de pantalla: el
usuario ve desaparecer los ítems de debajo del FAB y un fragmento del último
ítem —todavía al 80 % de opacidad— asomando por el borde superior
(`e5-below-close-100ms.png`). El último ítem, que es el que más tarda en
fundirse, es justo el que queda recortado.

**Arreglo validado:** no quitar `BELOW` al cerrar (dejarlo a `_place()`, que ya
lo limpia en la siguiente apertura, o retirarlo al terminar la salida). Medido
con la clase conservada: la lista se queda en `top: 80` durante toda la salida y
el último ítem se va hacia **−8 px**, es decir, hacia el FAB de arriba. Sin salto.

### P2 — al abrir, los ítems entran desde el lado contrario al FAB

`.m3-fab-menu--below .m3-fab-menu__item { transform: translateY(-8px) }` pretende
que la entrada venga de arriba. Pero `_place()` añade `--below` y `--open` en la
misma tarea: el navegador nunca calcula el estado `-8px`, así que la transición
arranca desde el valor anterior (**+8 px**, el estado cerrado normal) y los
ítems suben en vez de bajar:

```
fotograma 1 (6.5 ms): y = +8.00   →   y = 0        (entra desde abajo)
```

La regla `--below … translateY(-8px)` es, en la práctica, código muerto: solo
tendría efecto si `--below` estuviera en el markup antes del clic, y `close()`
siempre la retira. El error de recorrido es de 16 px (de +8 a −8) en 350 ms, y
deja la animación de entrada apuntando en contra del ancla.

**Arreglo validado:** tras añadir `--below` en `_place()`, forzar la lectura de
estilo de un ítem (`getComputedStyle(item).transform`) antes de añadir `--open`.
Medido: la entrada pasa a `y = −8 → −6.49 → … → 0`, con la lista ya en `top: 80`.

---

## 7. Forma: decisión

**Se queda `CornerFull` (999 px). No se vuelve a 16 px.**

- `FabMenuBaseline` pide `ListItemContainerShape: shape CornerFull` y
  `CloseButtonContainerShape: shape CornerFull`. Los 16 px son de
  `FabBaseline.ContainerShape` (`CornerLarge`) y de los Extended FAB, que son
  otros componentes. Revertir a 16 px contradice la tabla y la guía («Don't
  change FAB menu shapes»).
- 999 px sobre 56 px da el pill redondeado que muestran las referencias (ítems) y
  el círculo del botón de cierre. Visualmente correcto en el preview y en RTL.
- Lo que sí hay que corregir es el **comentario** «CornerFull, igual que el
  disparador y los FAB» (P3-1): el FAB del sistema mide 16 px, así que el FAB
  transformado en botón de cierre **cambia de radio** (16 → 999). Es una
  discontinuidad del propio M3, no del paquete. Decisión: mantener el token y
  documentar el salto; no igualar el disparador al FAB.
- Sugerencia (P3): añadir al preview un FAB real junto al menú para que ese
  morph se revise a ojo una vez, en vez de descubrirse en una app.

---

## 8. Movimiento: tokens y la variable duplicada

| Propiedad | Token usado | Medido |
|---|---|---|
| `opacity` | `effects-fast` | 150 ms `cubic-bezier(.31,.94,.34,1)` |
| `transform` (ítems y glifo) | `spatial-fast` | 350 ms `cubic-bezier(.42,1.67,.21,.9)` |
| `box-shadow` | `effects-default` | 200 ms (disparador e ítems) |
| `background-color` / `color` | `effects-fast` | 150 ms |
| `visibility` | `0s` + retardo `exit-hold` | 300 ms |

Sin `transition: all` en ninguna regla (`transitionProperty` enumerado en los
tres elementos). `--m3-fab-menu-effects-duration: 150ms` **es cierto hoy**:
coincide con `--md-sys-motion-effects-fast` (150 ms), verificado en ejecución, y
`--m3-fab-menu-exit-hold` computa `calc(5 * 30ms + 150ms)` = 300 ms. Riesgo
residual (P3-9): es una copia manual; si el token cambia, el `visibility` se
desfasa en silencio. Merece un test que compare ambos valores computados.

---

## 9. Condiciones especiales

**`prefers-reduced-motion: reduce`** (emulado de verdad, no inyectando reglas):
los 4 ítems están a opacidad **1 en el fotograma 0** (t = 0.4 ms), el glifo ya
está en 45° en ese fotograma y el cierre deja los 4 a 0 y la lista `hidden` en
el primer fotograma. Sin cascada ni desplazamiento. Único matiz (P3-8): el
`transition: none` del componente no gana al `transition-duration: 1ms
!important` de `base.css`, así que la lista sigue `hidden` en el fotograma 0 de
la apertura (con los ítems ya opacos) y el menú se pinta en el siguiente
(13.5 ms). Inofensivo, pero el comentario «la lista no retiene visibility» no es
exacto.

**`forced-colors: active`** (emulado): el bloque existe y se aplica —`border: 1px
solid CanvasText`, `box-shadow: none`, capa `display: none`, foco `Highlight`—,
pero disparador e ítems quedan con **el mismo `ButtonFace`** (`sameBg: true`) y
sin ninguna capa de estado: se pierde el «contrasting close button» que pide M3 y
no hay feedback de hover/pulsado (P3-5). El foco sigue visible.

**RTL:** el conjunto se ancla al borde izquierdo (trailing en RTL), el ítem
arranca exactamente en el borde del disparador (`137 == 137`, desviación 0.00) y
crece hacia la derecha, con icono a la derecha y etiqueta alineada al inicio. La
cascada es vertical, así que el orden no se refleja (correcto). Lista dentro del
viewport.

**320 px + 200 % de texto:** `scrollWidth == 320` (sin desbordamiento
horizontal), lista de 224 px entre 31 y 255, ningún ítem fuera del viewport ni
recortado (`scrollWidth − clientWidth = 0` en los cuatro), etiquetas envueltas
(hasta 3 líneas), objetivo mínimo 72 px y lista con scroll propio. Sin hallazgos.

---

## 10. Regresión en FAB y Extended FAB

Ninguna. En la fusión solo cambian `fab-menu.css`, `fab-menu.js` y una línea del
preview; `tokens.css`, `fab.css` y `extended-fab.css` no se tocan. Medido:

| Componente | Radio | Sombra |
|---|---|---|
| `.m3-fab` (56) | 16px | Level3 |
| `.m3-fab--small` (40) | 12px | Level3 |
| `.m3-fab--large` (96) | 28px | Level3 |
| `.m3-extended-fab` (56) | 16px | Level3 |

Transiciones intactas (`box-shadow` con `effects-default`, color con
`effects-fast`) y la capa de estado sigue en 0. Ningún selector de `fab-menu.css`
alcanza `.m3-fab` ni `.m3-extended-fab`.

---

## 11. Hallazgos

### P1

**1. `--below`: la lista salta por encima del disparador al cerrar.**
`close()` retira `BELOW` antes de la salida de 300 ms; la lista pasa de
`top: 80` a `top: −228` en un fotograma y 228/252 px quedan fuera del viewport
con el último ítem al 80 % de opacidad. La salida no se ve donde debe y el
último ítem (el más lento) aparece recortado en el borde superior.
*Arreglo:* conservar `--below` durante la salida (validado: la lista no se mueve
y los ítems salen hacia −8, hacia el FAB).
`src/behaviors/fab-menu.js:158-163`.

### P2

**2. `--below`: la entrada viene del lado contrario al FAB.**
`_place()` añade `--below` y `--open` en la misma tarea; el estado `−8px` no se
calcula nunca y la entrada arranca en `+8` (los ítems suben). El
`translateY(-8px)` de `--below` es código muerto.
*Arreglo:* forzar la lectura de `transform` de un ítem después de añadir
`--below` y antes de `--open` (validado: `−8 → 0`).
`src/components/fab-menu.css:284-286`, `src/behaviors/fab-menu.js:147-151`.

**3. `exit-hold` sin margen con 6 ítems.**
El último ítem llega a 0 en 300.5 ms y la lista se oculta en 300.5 ms
(`hideDeltaMs = 0`; opacidad 0.0008 en el fotograma previo). Hoy pasa por 0.08 %,
pero un fotograma perdido de 33 ms corta un ítem todavía visible (~0.1). Además el
valor es fijo: con 2 ítems sobran 120 ms y con 6 no sobra nada.
*Arreglo:* una iteración de holgura (`calc(5 * var(--stagger) + var(--effects-duration) + var(--stagger))`)
o `:has()` para contar ítems.
`src/components/fab-menu.css:49-51, 162`.

### P3

1. **Comentario falso (forma):** «CornerFull, igual que el disparador y los FAB».
   El FAB es `CornerLarge` (16 px) y el Extended FAB también; solo el FAB menu es
   `CornerFull`. `fab-menu.css:201`.
2. **Comentario falso (duración):** «la apertura completa (6 ítems) en 150 ms».
   150 ms es el *arranque* del sexto ítem; la opacidad acaba a 300 ms y el
   `transform` a 500 ms (medido: asentado a 443 ms con 4 ítems). `fab-menu.css:37-40`.
3. **Comentario falso (contraste):** «on-surface mantiene 3:1 sobre
   primary-container… en oscuro». En oscuro es 1.36:1 (lo salva el `offset` de
   2 px). `fab-menu.css:376-379`.
4. **`forced-colors`:** disparador e ítems con el mismo `ButtonFace` y sin capa de
   estado (8 %/10 % perdidos). Sugerencia: borde o relleno distinto para el
   disparador (`Highlight`/`CanvasText`) y conservar un cambio de color en
   hover/pulsado. `fab-menu.css:454-485`.
5. **Sombra recortada:** el `overflow: hidden` de la lista corta 7 px de los 15
   que necesita la sombra nivel 3 (relleno 8). En oscuro no se percibe; en claro
   deja un corte recto bajo el último ítem. `fab-menu.css:150-153`.
6. **El preview miente en los estados de foco:** `.is-focus` pinta el anillo con
   `primary` (`rgb(225,203,255)`) y el componente usa `on-surface`
   (`rgb(239,224,255)`). `preview/fab-menu.html:137-144`.
7. **Ítem deshabilitado a elevación 1:** no hay token para eso y M3 pide no
   deshabilitar el FAB menu; además el cambio de nivel contradice la idea de
   «cada ítem es su propia superficie nivel 3». `fab-menu.css:392-398`.
8. **Reduced motion, un fotograma:** `transition: none` no gana al
   `transition-duration: 1ms !important` de `base.css`; la lista sigue `hidden`
   en el fotograma 0 de la apertura y se pinta en el siguiente (13.5 ms). El
   comentario «la lista no retiene visibility» es inexacto. `fab-menu.css:433-450`.
9. **Copia manual del token:** `--m3-fab-menu-effects-duration: 150ms` coincide
   hoy con `--md-sys-motion-effects-fast` (comprobado), pero nada impide que se
   desfase. `fab-menu.css:41-44`.
10. **Rotación con rebote:** el spring sobre-rota a 49.14° y subpasa a −4.14°. Es
    el token, no un fallo; solo si se busca un giro limpio habría que cambiar de
    familia de curva. `fab-menu.css:121`.
11. **Scroll:** con la lista desbordada los ítems hacen scroll *dentro* de la
    lista (corta 8 px antes del disparador) en lugar de pasar *por detrás* del
    botón de cierre, como pide `fabs.md`. Ventaja de a11y (nunca lo obstruye),
    desviación de la guía. `fab-menu.css:152`.

---

## 12. Lo que se comprobó y está bien

- Retardos 0/30/60/90 desde el ítem pegado al disparador al abrir, inversos al
  cerrar; pasos de 30 ± 4 ms, opacidad y desplazamiento en el mismo fotograma.
- La lista se oculta **después** del último ítem en 2–6 ítems (margen 0 en el
  caso máximo).
- 45° final exacto, sin salto ni giro largo.
- `CornerFull` en ítems y disparador, 56 px, iconos 20/24, espacios 8/24/4.
- Elevación 3 fija en ítems, 3→4→3 en el disparador.
- Capas 8/10/10 con el foco por encima del hover y una sola capa por elemento.
- Foco visible con la lista cerrada (15.4:1 contra la página), anillo de ítem
  13.9:1 e inset sin recorte.
- `pointer-events` correcto en cerrada, abierta y durante toda la salida; hit
  test y tabulación coherentes.
- `effects-fast` en opacidad/color, `spatial-fast` en `transform`,
  `effects-default` en sombra, sin `all`; la variable local es cierta (150 ms).
- `prefers-reduced-motion` con los 4 ítems en el fotograma 0 y el glifo ya a 45°.
- `forced-colors` presente y aplicado (con la salvedad P3-4).
- RTL con borde final compartido y crecimiento hacia el inicio; cascada vertical
  intacta.
- 320 px + 200 % sin desbordamiento, sin recorte y con objetivos de 72 px.
- Sin regresión en FAB ni Extended FAB.

---

*Mediciones en `%TEMP%\opencode\fab-audit\deep\` (`audit.json`, `audit2.json`,
`audit3.json`, `audit4.json` y capturas `e5-below-*.png`, `rtl.png`,
`light-stage.png`). Fecha: 2026-12-02.*
