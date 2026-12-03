# Surface — paridad con el Material 3 Design Kit

**Veredicto: la primitiva estaba incompleta, no desviada.** Los seis roles de
color ya coincidían con los que usan las superficies del kit, pero faltaban los
niveles de elevación (0–5), el borde y el rol inverso; sin ellos, `surface` no
podía expresar lo que Sheets, Dialogs, Menu, Snackbar, Navigation y Cards hacen
en el kit. El commit añade esa escala con los tokens existentes, sin un solo
color ni una sola sombra literales, y crea la página de vista previa que no
existía.

Fecha: 2026-12-03 · Rama `parity/navigation` · Base `1143c8b`.
Fuente: espejo `figma/material3` — página **Styles** (`49823:12141`), muestras
`50732:11504`–`11513`; **Sheets** (`55141:14170`), **Dialogs** (`55141:14176`),
**Menu** (`55141:14250`), **Snackbar** (`55141:14256`), **Navigation**
(`55141:14251`) y **Cards** (`55141:14171`).
Medición: `tools/ds-probe.ps1` + `tools/probes/surface-kit.js` (Chrome local,
fuentes cargadas), a 1280 × 900 y 320 × 800.

## 1. Matriz del kit

`surface` no es un `COMPONENT_SET`: es la primitiva que consumen las superficies
reales. Esto es lo que publica cada una, leído de `styles.fill`,
`styles.effect` y `cornerRadius`:

| Superficie | Nodo | Relleno | Sombra | Radio |
|---|---|---|---|---:|
| Bottom sheet standard | `51827:5860` / interno `51827:5861` | `surface-container-low` | `50732:11522` = `0 1 3 / 0 4 8 3` | 28 arriba |
| Side sheet Standard | `53198:27873` | `surface` | ninguna | 0 |
| Side sheet Modal | `53198:27852` | `surface-container-low` | ninguna | 16 |
| Dialog | `50723:10948` | `surface-container-high` | ninguna | 28 |
| Menu | `58966:4078` | `surface-container-low` | `50732:11522` = `0 1 3 / 0 4 8 3` | 16 |
| Snackbar | `53977:33611` | `inverse-surface` | `50732:11522` = `0 1 3 / 0 4 8 3` | 4 |
| Navigation drawer | `51593:5827` | `surface-container-low` | ninguna | 16 |
| Card outlined | `52346:27574` | `surface` + borde `outline-variant` | ninguna | 12 |
| Card elevated | `52350:27694` | `surface-container-low` | `50732:11524` = `0 1 2 / 0 1 3 1` | 12 |
| Card filled | `52350:27739` | `surface-container-highest` | ninguna | 12 |

Ninguna de estas superficies usa `surface-container-lowest`; el rol se conserva
porque es el extremo de la escala tonal, no porque aparezca en un componente.

## 2. Escala de elevación

La página *Styles* dibuja las cinco muestras con su relleno y su estilo de
efecto. El contraste con los tokens del paquete es exacto, incluidos los niveles
4 y 5, que ningún componente usa en reposo:

| Nivel | Tono en el kit | Sombra del kit (estilo) | Token del paquete | ¿Igual? |
|---:|---|---|---|---|
| 0 | — (no hay muestra) | — | `level-0: none` | — |
| 1 | `surface-container-low` `#F7F2FA` (`50732:11504`) | `50732:11524` = `0 1 2 / 0 1 3 1` | `0 1px 2px .30 / 0 1px 3px 1px .15` | **sí** |
| 2 | `surface-container` `#F3EDF7` (`50732:11505`) | `50732:11528` = `0 1 2 / 0 2 6 2` | `0 1px 2px .30 / 0 2px 6px 2px .15` | **sí** |
| 3 | `surface-container-high` `#ECE6F0` (`50732:11506`) | `50732:11522` = `0 1 3 / 0 4 8 3` | `0 1px 3px .30 / 0 4px 8px 3px .15` | **sí** |
| 4 | `surface-container-high` `#ECE6F0` (`50732:11507`) | `50732:11521` = `0 2 3 / 0 6 10 4` | `0 2px 3px .30 / 0 6px 10px 4px .15` | **sí** |
| 5 | `surface-container-highest` `#E6E0E9` (`50732:11508`) | `50732:11520` = `0 4 4 / 0 8 12 6` | `0 4px 4px .30 / 0 8px 12px 6px .15` | **sí** |

El kit usa hasta el **nivel 3** en componentes (bottom sheet, menú y snackbar) y
la escala llega a **5** en las muestras y en los estados arrastrados de tarjetas
y listas. Los seis niveles existen ahora en el paquete con la pareja tonal
oficial: 0 `surface`, 1 `surface-container-low`, 2 `surface-container`, 3 y 4
`surface-container-high`, 5 `surface-container-highest`.

## 3. Diferencias encontradas

| # | Diferencia | Antes en el paquete | Kit | Severidad |
|---|---|---|---|---|
| 1 | Niveles de elevación | No existían clases de nivel | Escala 0–5 con tono + sombra | **P2**, corregido |
| 2 | Niveles 4 y 5 | Inexistentes | Publicados en *Styles* | **P2**, corregido |
| 3 | Borde | Sin utilidad de borde | Card outlined a 1 `outline-variant` | **P2**, corregido |
| 4 | Rol inverso | Sin rol; el snackbar lo resolvía a mano | `inverse-surface` + `inverse-on-surface` | **P2**, corregido |
| 5 | Vista previa | No existía `preview/surface.html` | — | **P2**, corregido |
| 6 | Jerarquía solo por sombra | N/A | El kit separa por tono además de sombra | **P2**, corregido: cada nivel cambia tono y sombra, y `--outlined` añade borde |
| 7 | Sombra del menú en el consumidor | `menu.css` usa nivel 2 | El menú del kit usa la cadena `0 1 3 / 0 4 8 3` | P3, fuera de alcance (§6.1) |
| 8 | Sombra del diálogo en el consumidor | `dialog.css` usa nivel 3 | El diálogo del kit no declara sombra | P3, fuera de alcance (§6.2) |
| 9 | Bottom sheet en el consumidor | Nivel 1 del paquete | Cadena `0 1 3 / 0 4 8 3` | P3, ya documentado en `bottom-sheet.md` (§6.3) |

Lo que ya estaba bien y no se tocó: los seis roles (`surface`, `lowest`, `low`,
`container`, `high`, `highest`), el color `on-surface` de la base, las diez
formas y los cuatro paddings. La refactorización conserva el nombre de todas las
clases públicas.

## 4. Cambios

Solo `src/components/surface.css` y la página nueva `preview/surface.html`.

- **`--level-0` … `--level-5`** en `surface.css`: cada uno aplica el tono de la
  tabla §2 y la sombra `--md-sys-elevation-level-N`. El tono se declara **antes**
  de los roles de color a propósito: con la misma especificidad gana la última
  regla, así `--low --level-3` conserva `surface-container-low` y la sombra 3,
  que es exactamente el menú del kit. No se añadió ninguna variable nueva (la
  que se probó, `--m3-surface-level`, quedó sin uso y se retiró para no ensuciar
  `css-audit`).
- **`--inverse`** fija fondo y texto a la vez. Si solo se cambiara el fondo, el
  texto seguiría en `on-surface` y el snackbar perdería el contraste.
- **`--outlined`** añade `1px solid outline-variant`, el borde de la tarjeta
  outlined del kit. Es `border`, no `outline`: entra en el box model y no lo pisa
  el anillo de foco global.
- **`forced-colors`**: como el sistema elimina fondos y sombras, un nivel sin
  borde se quedaba sin señal. El bloque dibuja `1px solid CanvasText` en los
  niveles que no llevan ya `--outlined`; en modo normal no cambia nada.
- **`preview/surface.html`**: niveles 0–5 en tema oscuro y claro (con
  `--outlined` para que la jerarquía no dependa de la sombra), los siete roles,
  cuatro combinaciones (menú, diálogo, tarjeta elevada, snackbar) y las nueve
  superficies del kit con su nodo de origen. Todo el andamiaje usa tokens; no hay
  ni un color ni una sombra literales en la página.

Ninguna regla existente cambió de valor: los roles, las formas y los paddings
siguen produciendo el mismo `getComputedStyle` que antes.

## 5. Medición

### 5.1 `surface-kit.js` — 127 comprobaciones, 0 fallos

| Bloque | Comprobaciones | Resultado |
|---|---:|---|
| `surface.css` cargado, seis reglas de nivel (existencia, token de sombra y de tono), `inverse`, `outlined` y literales | 24 | **OK** |
| Doce cajas de nivel (recuento, tono y sombra) | 25 | **OK** |
| Siete roles (recuento, relleno y texto) | 15 | **OK** |
| Cuatro combinaciones (rol gana al tono, sombra y borde) | 12 | **OK** |
| Nueve superficies del kit (montaje, tono, sombra, radio y borde) + texto inverso | 46 | **OK** |
| Contraste de texto (niveles, roles, combinaciones y kit) | 4 | **OK** |
| Sin scroll horizontal | 1 | **OK** |

La comprobación de literales lee las reglas de `surface.css` desde el CSSOM y
falla si `background`, `color`, `box-shadow` o `border` contienen `#`, `rgb(`,
`rgba(` o `hsl(`. Devuelve `[]`.

### 5.2 Contraste del texto (medido sobre los colores resueltos)

| Superficie | Oscuro | Claro |
|---|---:|---:|
| Nivel 0 | 15,44:1 | 12,10:1 |
| Nivel 1 | 14,80:1 | 11,50:1 |
| Nivel 2 | 13,92:1 | 10,96:1 |
| Nivel 3 | 13,07:1 | 10,40:1 |
| Nivel 4 | 13,07:1 | 10,40:1 |
| Nivel 5 | 12,19:1 | 9,85:1 |
| `surface-container-lowest` | 16,78:1 | — |
| `inverse-surface` | 7,06:1 | 7,10:1 |
| Snackbar en el panel claro | — | 7,10:1 |

Todos los pares superan 4,5:1 con texto normal; el mínimo es el inverso, 7,06:1.
El contraste no depende del nivel: `on-surface` está por encima de 9,8:1 en los
seis tonos de los dos temas.

### 5.3 320 × 800

```
surface-kit.js → 127 comprobaciones · 0 fallos · scrollWidth == clientWidth · console []
```

Los grids de niveles, roles y superficies usan
`minmax(min(100%, 150–230px), 1fr)`, así que a 320 quedan en una columna y no
desbordan. Las sombras se pintan fuera de la caja pero no generan overflow.

### 5.4 Auditorías

```
& $n tools/css-audit.js (Resolve-Path design-system\.worktrees\navigation).Path
  → PROBLEMAS: 0 · 584 props · 2 usadas y no definidas (slider/time-picker, preexistentes)
& $n tools/motion-audit.js (Resolve-Path design-system\.worktrees\navigation).Path
  → 37 archivos · P1 0 · P2 5 · P3 4
```

`surface.css` solo aparece en el P3 genérico «sin bloque propio de movimiento
reducido», que ya tenía antes del commit: el archivo nunca ha declarado
`transition` ni `animation` (`git show HEAD:src/components/surface.css` → 0
coincidencias). No hay avisos nuevos de P1 ni P2 por este diff.

## 6. Desviaciones aceptadas

1. **`menu.css` usa el nivel 2 y el menú del kit la cadena de nivel 3.** No se
   toca aquí: `surface` no puede cambiar la elevación de otro componente sin
   invadir su contrato. Queda anotado para la pasada del menú; la clase
   `--level-3` ya existe para cuando se aborde.
2. **`dialog.css` usa nivel 3 y el diálogo del kit no declara sombra.** El kit
   separa el diálogo solo por tono (`surface-container-high`). M3 publica
   elevación 3 para el diálogo, así que el paquete sigue la guía; se deja igual y
   se anota para el informe de dialogs.
3. **`bottom-sheet.css` usa el nivel 1 del paquete** (`0 1 2 / 0 1 3 1`) mientras
   el kit usa `0 1 3 / 0 4 8 3`. `bottom-sheet.md` §6.5 ya lo documenta como
   diferencia de nomenclatura entre el juego de tokens viejo y el nuevo; es un
   token global (`tokens.css`), fuera del alcance de esta campaña.
4. **El nivel es sombra + tono, no solo sombra.** Es la lectura del kit: las
   muestras de *Styles* cambian de relleno con el nivel. Aun así, un consumidor
   que quiera solo la sombra puede combinar `--level-N` con su propio fondo
   posterior; el rol explícito gana al tono del nivel.
5. **`--outlined` no forma parte del nivel.** No se fuerza un borde en modo
   normal porque el kit no lo dibuja en menús, diálogos ni sheets; se ofrece como
   modificador y se garantiza en `forced-colors`. La vista previa lo combina con
   los seis niveles para demostrar que la jerarquía no depende de la sombra.
6. **El índice y la documentación no se actualizan.** `preview.html`,
   `gallery.html` y `README.md` están fuera del alcance de esta tarea; la página
   se abre directamente en `preview/surface.html` y el contrato nuevo se
   documenta en la cabecera de `surface.css` y en este informe.

## 7. Archivos

| Archivo | Cambio |
|---|---|
| `design-system/src/components/surface.css` | cabecera con procedencia y tabla de la escala; `--level-0…5` con tono + sombra; `--inverse`; `--outlined`; borde en `forced-colors` |
| `design-system/preview/surface.html` | página nueva: niveles en dos temas, roles, combinaciones y superficies del kit |
| `ds-reports/m3-kit-parity/surface.md` | este informe |
| `tools/probes/surface-kit.js` | probe de la escala, roles, combinaciones, superficies del kit, literales y contraste |

## 8. Cómo re-verificar

Desde la raíz del workspace (`Proyecto predeterminado`):

```powershell
$n = "C:\Program Files\nodejs\node.exe"
.\tools\ds-probe.ps1 -Page preview/surface.html -Repo design-system\.worktrees\navigation -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\surface-kit.js
.\tools\ds-probe.ps1 -Page preview/surface.html -Repo design-system\.worktrees\navigation -Width 320 -Height 800 -Mode json -Local
.\tools\ds-probe.ps1 -Page preview/surface.html -Repo design-system\.worktrees\navigation -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\surface-kit.js
& $n tools\css-audit.js (Resolve-Path design-system\.worktrees\navigation).Path
& $n tools\motion-audit.js (Resolve-Path design-system\.worktrees\navigation).Path
```

Esperado: `checks 127 · failures 0 · literals [] · console []` a 1280 y a 320;
`scrollWidth == clientWidth`; `PROBLEMAS: 0`; `37 archivos · P1 0 · P2 5 · P3 4`;
y contraste mínimo 7,06:1 (inverso) / 9,85:1 (nivel 5 en claro).

Para releer el kit:

```powershell
& $n "figma\figma-local.mjs" q "Elevation 5" 6
& $n "figma\figma-local.mjs" node 50723:10948
& $n "figma\figma-local.mjs" node 58966:4078
& $n "figma\figma-local.mjs" node 53977:33611
& $n "figma\figma-local.mjs" node 52350:27694
```

---

# Re-verificación adversaria

**Veredicto: aceptado.** No hay P1 ni P2. La escala reproduce la pareja
tono + sombra del kit, la precedencia funciona en los dos órdenes del atributo,
el contraste se mantiene, `forced-colors` dibuja la señal que falta, ningún
componente consumidor cambia de geometría y la página se abre sola y sin
desborde a 320. Se corrige **una** cosa, documental: el contrato no decía que
las utilidades ceden ante la hoja de cada componente.

Fecha: 2026-12-03 · Rama `parity/navigation` · Ataca `b1138f5` (base `1143c8b`).
Probes propios: `tools/probes/surface-adv.js` (192 comprobaciones),
`tools/probes/surface-adv-hc.js` + `tools/cdp-states-hcfocus.js` (contraste
forzado real) y `tools/probes/surface-geom.js` (huella de geometría).

## A. Independencia de la fuente

Las cinco muestras `50732:11504`–`11508` del espejo se leyeron directamente del
nodo, no del informe: rellenos `#F7F2FA`, `#F3EDF7`, `#ECE6F0`, `#ECE6F0`,
`#E6E0E9` (container-low, container, container-high ×2, container-highest) y
efectos `0 1 3/0 1 2` (nivel 1), `0 2 6 2/0 1 2` (2), `0 4 8 3/0 1 3` (3),
`0 6 10 4/0 2 3` (4), `0 8 12 6/0 4 4` (5) con alfas .15/.30. Coinciden uno a
uno con `--md-sys-elevation-level-*` y con la tabla §2. El nivel 4 comparte tono
con el 3 y solo cambia la sombra, como en el kit (medido, no supuesto).

## B. Niveles 0–5

`surface-adv.js`, 12 cajas (6 × 2 temas) y contraste sobre el texto heredado de
un hijo real, con alfa compuesto:

| Nivel | Oscuro | Claro | Sombra |
|---:|---:|---:|---|
| 0 | 15,44:1 | 12,10:1 | `none` |
| 1 | 14,80:1 | 11,50:1 | nivel 1 |
| 2 | 13,92:1 | 10,96:1 | nivel 2 |
| 3 | 13,07:1 | 10,40:1 | nivel 3 |
| 4 | 13,07:1 | 10,40:1 | nivel 4 |
| 5 | 12,19:1 | 9,85:1 | nivel 5 |

Cada relleno es exactamente el token del rol esperado y cada sombra la cadena
computada del token del nivel: 12/12 tono, 12/12 sombra. Ningún literal (`#`,
`rgb(`, `hsl(`) en las reglas `.m3-surface*` ni en el `<style>` ni en los
atributos `style` de la página.

## C. Precedencia

Siete combinaciones × 2 temas × **2 órdenes del atributo** (`--low --level-3` y
`--level-3 --low`): 28 comparaciones de tono y 28 de sombra, todas iguales entre
órdenes. Menú `--low --level-3` → `surface-container-low` + sombra 3; diálogo
`--high --level-0` → `container-high` + `none`; snackbar `--inverse --level-3`
→ `inverse-surface` + sombra 3 + texto inverso; `--surface/--lowest/--highest`
ganan al nivel 5/5/0.

Una clase de rol sin nivel da el valor base: 14/14 con su token tonal y
`box-shadow: none`.

## D. `--inverse` y `--outlined`

| Medida | Oscuro | Claro |
|---|---:|---:|
| Texto sobre `inverse-surface` | 7,06:1 | 7,10:1 |
| Hijo hereda `inverse-on-surface` | sí | sí |
| Borde de `--outlined` | 1px `solid` | 1px `solid` |
| Borde vs su propio relleno | 2,02:1 | 1,92:1 |
| Borde del consumidor (2px) + `--outlined` | 2px | 2px |
| Caja con altura fija | igual | igual |

`--outlined` no duplica: el shorthand `border` reemplaza el borde del consumidor
(2px se queda en 2px) y no toca relleno ni radio. Con altura declarada la caja
no cambia; sin ella suma 1px por lado, lo mismo que cualquier borde, porque
`box-sizing: border-box` solo fija las medidas declaradas.

En `forced-colors: active` emulado por CDP (`Emulation.setEmulatedMedia`), no
supuesto:

| Nodo | Borde | Fondo / texto |
|---|---|---|
| `--level-3` | `1px solid rgb(255,255,255)` | Canvas / CanvasText |
| `--level-3 --outlined` | `1px` (sin duplicar) | Canvas / CanvasText |
| `--low` (sin nivel) | `0px` | Canvas / CanvasText |
| `--inverse --level-3` | `1px` | Canvas / CanvasText |

El borde de sistema aparece donde el tono y la sombra desaparecen, y el
`:not(--outlined)` evita el doble borde. El texto queda en 21:1.

## E. Regresión de geometría

Huella de los 7 previews consumidores: posición, tamaño, cuatro bordes, cuatro
rellenos y cuatro radios de **todos** los elementos, resumida en FNV-1a.

| Preview | Base `1143c8b` | `b1138f5` | |
|---|---|---|---|
| card | `ba18c521` | `ba18c521` | igual |
| menu | `dea40127` | `dea40127` | igual |
| dialog | `992a2038` | `992a2038` | igual |
| bottom-sheet | `8a17c325` | `8a17c325` | igual |
| snackbar | `4d3bbee4` | `4d3bbee4` | igual |
| navigation-drawer | `9fc8746c` | `9fc8746c` | igual |
| side-sheet | `e02bacfe` | `e02bacfe` | igual |

Dos rondas por versión, idénticas. Antes de congelar transiciones el snackbar
oscilaba entre dos huellas en **las dos** versiones (entrada a medio animar):
no era un cambio, era método. El probe ahora fija `transition/animation: none` y
cierra las animaciones antes de medir.

## F. Página nueva

320 × 800: `scrollWidth == clientWidth` (320), `console []`, 192/192 y 127/127
comprobaciones. `preview.html` sigue enlazando 36 previews y ninguna es
`surface.html`: el índice no se tocó (§6.6 se mantiene). La página no tiene
enlaces salientes, declara `lang="es"` y un solo `h1`.

`css-audit` → `PROBLEMAS: 0`; `motion-audit` → `37 archivos · P1 0 · P2 5 ·
P3 4`, sin avisos nuevos (`surface.css` solo aparece en el P3 genérico de
movimiento reducido, que ya existía porque la hoja no anima nada).

## G. Hallazgos

| # | Hallazgo | Severidad | Acción |
|---|---|---|---|
| 1 | El contrato decía que `--level-N` aplica tono y sombra, pero no que cede ante la hoja de cada componente: menú + `--level-3` sigue en nivel 2 y diálogo + `--level-0` en nivel 3, porque `surface.css` se importa antes que todo en `index.css` | **P3** | **corregido**: párrafo «Límite de cascada» en la cabecera de `surface.css` |
| 2 | El borde de `--outlined` mide 1,92–2,02:1 contra su relleno, por debajo de 3:1. Es el token `outline-variant` del kit (la tarjeta outlined usa el mismo), así que es paridad exacta; en alto contraste pasa a CanvasText | P3 | sin cambio: cambiarlo rompería el kit |
| 3 | En `forced-colors` el borde del nivel crece 2px una caja de altura por contenido (40 → 42 en el probe) | P3 | sin cambio: es lo que cuesta cualquier borde |
| 4 | `--outlined` sobre `.m3-card` sin su variante resuelve al `border: 1px solid transparent` de la tarjeta: no repinta. Con `.m3-card--outlined` sí, y sin duplicar | P3 | sin cambio: la tarjeta ya tiene su variante; ahora queda dicho en la cabecera |

Sin P1 ni P2. No se revirtió nada: no había nada que revertir.

## H. Cómo repetir esta pasada

```powershell
$n = "C:\Program Files\nodejs\node.exe"
.\tools\ds-probe.ps1 -Page preview/surface.html -Repo design-system\.worktrees\navigation -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\surface-adv.js
.\tools\ds-probe.ps1 -Page preview/surface.html -Repo design-system\.worktrees\navigation -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\surface-adv.js
.\tools\ds-probe.ps1 -Page preview/card.html,preview/menu.html,preview/dialog.html,preview/bottom-sheet.html,preview/snackbar.html,preview/navigation-drawer.html,preview/side-sheet.html -Repo design-system\.worktrees\navigation -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\surface-geom.js
# contraste forzado: servir el repo y medir con CDP
& $n tools\cdp-states-hcfocus.js --url http://127.0.0.1:<puerto>/preview/surface.html --width 1280 --height 900 --setup tools\probes\surface-adv-hc.js
```

Esperado: `192 · 0` a 1280 y a 320, siete huellas de geometría estables entre
rondas, y en alto contraste `1px solid` en los nodos con nivel, `0px` en el rol
suelto.

