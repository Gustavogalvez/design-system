# Navigation rail — variante modal · auditoría adversarial (3.ª pasada)

| | |
|---|---|
| Repo | `design-system`, rama `feat/nav-rail-expressive`, commit **`8a4630d`** (clon aislado; HEAD al medir) |
| Historial | `f1787f6` 1 P1 + 3 P2 → `dde065d` 1 P2 → **`8a4630d` 0 P1 / 0 P2** |
| Archivos | `src/components/navigation-rail.css`, `src/behaviors/navigation-rail.js`, `preview/navigation-rail.html` |
| Motor | Chrome 158.0.8127.89 headless, 1280 × 900, DPR 1 |
| Entrada | **real** (CDP `Input.dispatchMouseEvent` / `Input.dispatchKeyEvent`) |
| Driver | `ds-reports/navigation-rail/modal/driver.js` — 18 escenarios, muestreo por frame |
| Datos | `ds-reports/navigation-rail/modal/8a4630d/measure.json` + capturas |

## Veredicto

**Apto.** Sin P1 ni P2. La liberación del modal ya sigue a la salida real del panel (≤ 1 fotograma de
retardo, en LTR y en RTL), el rol de diálogo vive en el contenedor dejando el `<nav>` como landmark, el
fondo se aísla por toda la cadena de ancestros y se libera al cerrar, y no hay regresiones en scrim,
geometría, trampa, reduced-motion ni reapertura. Queda un P3 nuevo (el contenedor se anuncia como
diálogo también cerrado) y dos P3 documentales que ya venían de antes.

## Lo que se pidió verificar

| Comprobación | Resultado |
|---|---|
| Liberación ≈ salida real | Panel fuera a **228 ms**, `--closing` y scroll liberados a **245 ms**: **1 fotograma** de retardo (17 ms), no 283 |
| Sin bloqueo residual | `pointer-events` pasa a `none` en ese mismo fotograma; ningún clic queda atrapado después. `inert` desde el frame 16, con el panel aún en pantalla |
| `role=dialog` en el contenedor, nav como landmark | Contenedor: `role="dialog"`, `aria-modal="true"`, `aria-label="Navegación modal"`. `<nav>`: sin `role` ni `aria-modal` → conserva el landmark `navigation` y su etiqueta |
| Fondo inerte completo | Abierto: **13** elementos `inert` (`main > header`, las 8 secciones, `h2`, `p.hint`, `div.shell` del disparador y el `<script>`); cerrado: vuelve a **1** (solo el panel). El disparador queda inerte mientras está abierto |
| Foco al disparador en los tres cierres | Escape, clic en scrim y menú interno → `BUTTON.m3-icon-button` «Expandir navegación», nunca `body` |
| Tab sin entrar en el panel cerrado | En plena salida (230 ms): `Tab` desde el disparador va a un destino **fuera** del panel (`inPanel=false`, `isBody=false`). 0 fugas en 14 tabulaciones |
| Scrim / RTL / geometría / reduced | Sin cambios: `0.32` exacto; RTL entra desde +100 % con radio en el borde izquierdo; `260 × 900`, radio 16 interior, elevación 2; reduced-motion libera en el mismo frame |

### Cierre, frame a frame

| | último frame con `--closing` | primer frame liberado | delta |
|---|---|---|---|
| LTR (Escape) | t = 228 ms, `right = -0.1` | t = 245 ms, `overflow = ""`, `pe: none` | **17 ms (1 frame)** |
| RTL (Escape) | t = 226 ms, `left = 1280.1` | t = 243 ms, `pe: none` | **17 ms (1 frame)** |

El watcher por `requestAnimationFrame` (`navigation-rail.js:236-256`) detecta la salida por el borde que
corresponda (`right <= 0.5` o `left >= innerWidth - 0.5`), así que funciona igual en las dos
direcciones; el temporizador `exit + 60` queda solo como red de seguridad. El scrim llega a 0 a los
183 ms y el panel sale a los 232: no queda ninguna ventana con overlay invisible.

## P3

### 1. El contenedor se anuncia como diálogo también cerrado (nuevo)

`role="dialog"` + `aria-modal="true"` + `aria-label="Navegación modal"` viven en el contenedor de forma
permanente; al cerrar solo se oculta el `<nav>` (inert + `aria-hidden` + `visibility: hidden`). Medido:
cerrado, el contenedor conserva los tres atributos y `aria-hidden` ausente, así que el árbol de
accesibilidad expone un diálogo **vacío** con `aria-modal="true"` las 24 horas.

*Arreglo*: alternar `aria-hidden` en el contenedor con el estado (quitarlo antes de enfocar al abrir,
ponerlo después de devolver el foco al cerrar), o añadir/retirar `role` y `aria-modal` junto con `--open`.
Es barato y elimina ruido en el rotor de diálogos y cualquier efecto de `aria-modal` sobre una página
que en realidad está operativa.

### 2. `TopSpace`: 44 sin header, 62 en el panel modal

Sin cambios respecto a la auditoría anterior: el rail sin header arranca a 44; el panel modal lleva
header de 56 (8 + 40 + 8) + `gap` 6 y el primer destino queda a 62. Es la decisión documentada en el CSS,
pero el contrato publicado debería decir cuál de las dos lecturas vale.

### 3. El estado es una clase, no `--open`

Sigue siendo `.m3-navigation-rail-container--open`; no existe la custom property `--open` que cita el
brief. Solo afecta a la documentación.

## Sin regresiones (medido en el mismo run)

| Comprobación | Medida |
|---|---|
| Apertura externa | `translate` `-100 %` → `0`, panel `0–260`, scrim `0` → `0.32`, `aria-expanded` en ambos disparadores, `aria-controls` también en el interno, scroll bloqueado (rueda real y `scrollBy` sin efecto) |
| Geometría | `260 × 900`, `top 0`, radio `tr/br 16` + `tl/bl 0`, `box-shadow` = `--md-sys-elevation-level-2`, contenedor `fixed inset 0 z 100` |
| RTL | cerrado `translate 100 %` (`left 1280`), a 60 ms `78.5 %` entrando desde la derecha, abierto `1020–1280`, radio `tl/bl 16` + `tr/br 0` |
| Trampa | 0 fugas: 5 Tab + 3 Shift+Tab, y 6 Tab desde `End` |
| Reduced motion | `transition-duration 0.001s`; a 120 ms del cierre ya `closing=false`, `pointer-events: none` |
| Reabrir a media salida | `open=true`, sin `--closing`, sin `inert`, scroll re-bloqueado, `translate` volviendo a 0; a 1260 ms sigue abierto y el fondo sigue inerte |
| `forced-colors` | borde 1 px `CanvasText` en los 4 lados, scrim con `forced-color-adjust: none`, píldora `Highlight` |
| `visibility` cerrado | `hidden` sin JS; `visible` desde el primer frame de apertura |
| Consola | vacía: sin excepciones ni avisos de `aria-hidden` sobre nodo con foco |

## Reproducir

```powershell
$env:DS_REPO = "<clon en 8a4630d>"; $env:DS_OUT = "<salida>"
node ds-reports\navigation-rail\modal\driver.js
```

Escenarios: apertura externa e interna, trampa de foco, tres cierres, salida frame a frame (LTR y RTL),
geometría, RTL, `prefers-reduced-motion`, `forced-colors`, reapertura a media salida, fondo inerte y
`role`/`aria-modal`. Todo con clics y pulsaciones reales por CDP, sin `dispatchEvent`.
