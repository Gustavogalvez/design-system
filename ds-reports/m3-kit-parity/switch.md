# Switch — paridad con el Material 3 Design Kit

**Veredicto: paridad alta. La geometría ya coincidía al dp (track 52 × 32,
borde 2, pomo 16/24/28, capa 40, icono 16, target 48) y lo que se separaba era
el color de los estados: el paquete no enfatizaba el pomo en hover, foco ni
pulsado, y el deshabilitado usaba `outline`/`primary` donde el kit usa
`on-surface` y `surface`. Corregido con cuatro bloques de estado y un token
privado para la capa. Lo que sigue apartándose del kit son decisiones de
sistema ya documentadas en Checkbox y Radio (§6).**

No se tocó ningún otro componente. La clase pública, el contrato de markup (el
`<input type="checkbox" role="switch">` nativo dentro del `<label>`) y el
comportamiento de teclado no cambian.

Fecha: 2026-12-03 · Rama `parity/inputs` · Base `d68c40a`
Fuente: espejo `figma/material3` — página **Switch** (`55141:14257`),
`COMPONENT_SET` **Switch** (`54446:25289`) y sus **20 componentes**. El
`Header` de la página (`52040:22029`) no modela etiqueta: solo título y
descripción. Los cortes de color y opacidad se leen del componente, del nodo
`state-layer`, de `handle shape` y del vector `icon`.

## 1. Matriz del kit

Tres ejes, **20 variantes**:

| Propiedad | Valores | Variantes |
|---|---|---:|
| `Selected` | `True` → `False` | 2 |
| `State` | `Enabled` → `Hovered` → `Focused` → `Pressed` → `Disabled` | 5 |
| `Icon` | `False` → `True` | 2 |
| Total | | **20** |

Hay además una propiedad booleana `Show focus indicator` (por defecto `false`)
que enciende la instancia del anillo en las dos variantes `Focused`. El kit no
modela error ni etiqueta; este componente tampoco los añade.

## 2. Anatomía del kit, en dp

| Medida | Valor del kit | Nodo |
|---|---|---|
| Track | **52 × 32**, radio full | `54446:25290` |
| Borde del track | **2**, `INSIDE`, solo en apagado | `54446:25355` |
| `Handle` (caja deslizante) | 44 × 28 encendido, 36 × 28 apagado, 48 × 28 pulsado | `54446:25291` |
| `Target` | **48 × 48** centrado en el pomo (no en el track) | `54446:25292` |
| `State-layer` | **40 × 40**, radio full, padding 8 / 12 / 6 | `54446:25293` |
| Pomo (`Handle shape`) | **16** apagado, **24** encendido, **28** pulsado | `54446:25294` |
| Posición del pomo | 8–24 / 24–48 / 2–30 / 22–50 (desde el borde del track) | — |
| Icono | instancia **16 × 16**, vector del check 11 × 8 | `54446:25326` |
| Apagado | track `surface-container-highest` (`#E6E0E9`), borde `outline` (`#79747E`), pomo `outline` | `54446:25355` |
| Hover → Foco → Pulsado (apagado) | pomo sube a `on-surface-variant` (`#49454F`); capa `on-surface` al **8 / 10 / 10 %** | `25361` → `25367` → `25373` |
| Encendido | track `primary` (`#6750A4`), pomo `on-primary` (`#FFFFFF`) | `54446:25290` |
| Hover → Foco → Pulsado (encendido) | pomo baja a `primary-container` (`#EADDFF`); capa `primary` al **8 / 10 / 10 %**; icono `on-primary-container` (`#4F378A`) | `25296` → `25302` → `25308` |
| Deshabilitado encendido | track `on-surface` al **10 %**; pomo `surface` (`#FEF7FF`); icono `on-surface` al **38 %** | `54446:25314` (pomo) / `54446:25348` (icono) |
| Deshabilitado apagado | track `surface-variant` (`#E7E0EC`) al **10 %**; borde `on-surface` al **10 %**; pomo `on-surface` al **38 %** | `54446:25379` |
| Focus indicator | instancia **56 × 36**, trazo **3** `OUTSIDE`, radio full, `secondary` (`#625B71`) | `58730:36921` |
| Transición | el `Target` de cada variante declara reacciones de prototipo: hover → reposo y press → pulsado, `SMART_ANIMATE` de **200 ms** `cubic-bezier(0.2, 0, 0, 1)` | `54446:25363` |

El icono del apagado (`Icon=True`) es una X en un pomo de **24** (`25385`), no
de 16: cambiar el diámetro con el estado es lo que el paquete evita (§6.2).

## 3. Diferencias encontradas

| # | Diferencia | Antes en el paquete | Kit | Severidad |
|---|---|---|---|---|
| 1 | Énfasis del pomo apagado | Se quedaba en `outline` en hover, foco y pulsado | Sube a `on-surface-variant` | **P2**, corregido |
| 2 | Énfasis del pomo encendido | Se quedaba en `on-primary` | Baja a `primary-container`; icono a `on-primary-container` | **P2**, corregido |
| 3 | Color de la capa encendida | `on-surface` al 8 / 10 / 10 % | `primary` al 8 / 10 / 10 % | **P2**, corregido |
| 4 | Borde del deshabilitado apagado | `outline` al 12 % | `on-surface` al 12 % | P3, corregido |
| 5 | Pomo del deshabilitado apagado | `outline` al 38 % | `on-surface` al 38 % | P3, corregido |
| 6 | Track del deshabilitado encendido | `primary` al 12 % | `on-surface` al 12 % (10 % en el kit) | **P2**, corregido |
| 7 | Pomo del deshabilitado encendido | `on-primary` | `surface` (un hueco) | **P2**, corregido |
| 8 | Icono del deshabilitado encendido | `primary` al 38 % | `on-surface` al 38 % | P3, corregido |
| 9 | Icono del encendido | `primary` | `on-primary-container` | Decisión (§6.4) |
| 10 | Icono del apagado (`Icon=True`) | No se dibuja; pomo de 16 | X de 16 en un pomo de 24 | Decisión (§6.2) |
| 11 | Anillo de foco | 3 px `primary` a 2 px | 56 × 36 con trazo 3 `secondary` | Decisión (§6.1) |
| 12 | Porcentaje del deshabilitado | 12 % | 10 % | Decisión (§6.3) |
| 13 | Etiqueta y apoyo | `body-large` 16/24 + `body-small` | El kit no modela etiqueta | Decisión (§6.5) |
| 14 | Error | No existe | El kit no tiene variantes de error | Sin cambios |

Lo que ya estaba bien y no se tocó: 52 × 32 con borde 2 solo en apagado,
pomo 16 → 24 → 28 con el centro fijo y sin salir del track, capa de 40 centrada
en el pomo, icono de 16 por ligadura, posiciones 8/24/2/22, target de 48
(`min-height` del label), track `primary`/`surface-container-highest`, borde
`outline` en reposo, pomo `outline` en apagado, `on-primary` en encendido,
hover limitado a puntero fino, `prefers-reduced-motion` y `forced-colors`.

## 4. Cambios

Solo `src/components/switch.css` y `preview/switch.html`.

- **La capa de estado deja de ser fija.** `.m3-switch` define
  `--_m3-switch-state: on-surface` y la regla de `:checked` la pasa a `primary`
  en el track; `__state` pinta con esa variable. Antes era siempre `on-surface`,
  así que el encendido no reproducía el halo `primary` del kit.
- **Énfasis del pomo en los tres estados.** Nuevas reglas en
  `@media (hover: hover)`, en `:focus-visible` y en `:active`: apagado sube a
  `on-surface-variant`; encendido baja a `primary-container` y su check pasa a
  `on-primary-container`. El tamaño solo crece en pulsado (28), como el kit.
- **Deshabilitado alineado con el kit y los tokens.** Borde y pomo apagados en
  `on-surface` al 12 % y 38 %; track encendido en `on-surface` al 12 % con el
  pomo en `surface` y el check en `on-surface` al 38 %. El `color-mix` contra
  `surface` se mantiene: es el modelo que ya usaba el componente.
- **La capa y el icono interpolan su color.** `background-color` entra en la
  transición de `__state` y `color` en la del `::after`, ambos con
  `effects fast`, para que el cruce apagado/encendido y el énfasis del pomo no
  salten. El bloque de movimiento reducido ya los apagaba.
- **Comentarios** de cabecera y de bloque con las cifras, los nodos y los
  nombres de token del kit.
- **Preview**: los estados simulados ahora cambian también el color del pomo
  (y el check encendido); la fila «Encendido pulsado» medía 24 px porque su
  regla perdía especificidad contra la de `:checked`, y ahora mide 28 con el
  inset 22 como el componente real. Se añadieron `aria-labelledby` (texto
  principal) y `aria-describedby` (apoyo) en los seis apoyos que lo prometían;
  así el nombre no repite la descripción. Y las notas de estados y
  deshabilitados describen los colores nuevos.

Ninguna regla existente se movió de orden salvo las de estado, agrupadas en el
mismo bloque. No se reformateó nada más y las clases públicas son las mismas.
No aparecen colores literales: todo son tokens.

## 5. Medición

`tools/ds-probe.ps1` (Chrome local, `deviceScaleFactor 1`, fuentes cargadas) y
`tools/probes/switch-kit.js`: **248 comprobaciones, 0 fallos** a 1280 × 900 y a
320 × 800.

### 5.1 Matriz del kit (`switch-kit.js`, tema oscuro)

| Seleccionado / estado | Track | Borde | Pomo | Inset | Capa | Icono |
|---|---|---|---|---|---|---|
| Encendido / reposo | `primary` `#E1CBFF` | `primary` | `on-primary` `#543E76` (24) | 24 | – | `primary` `#E1CBFF` |
| Encendido / hover | idem | idem | `primary-container` `#D5BBFC` | 24 | 8 % `primary` | `on-primary-container` `#4B356C` |
| Encendido / foco | idem | idem | `primary-container` | 24 | 10 % + anillo 3 `#E1CBFF` | `on-primary-container` |
| Encendido / pulsado | idem | idem | `primary-container` (28) | 22 | 10 % | `on-primary-container` |
| Encendido / deshab. | `on-surface` 12 % | transparente | `surface` `#110B1A` | 24 | – | `on-surface` 38 % |
| Apagado / reposo | `surface-container-highest` `#2B203D` | `outline` `#7D6F90` | `outline` (16) | 8 | – | – |
| Apagado / hover | idem | idem | `on-surface-variant` `#B4A5C8` | 8 | 8 % `on-surface` | – |
| Apagado / foco | idem | idem | `on-surface-variant` | 8 | 10 % + anillo | – |
| Apagado / pulsado | idem | idem | `on-surface-variant` (28) | 2 | 10 % | – |
| Apagado / deshab. | `surface-container-highest` 12 % | `on-surface` 12 % | `on-surface` 38 % | 8 | – | – |

Track 52 × 32 y radio 999 en los diez casos; pomo siempre dentro del track
(2–30 y 22–50 en pulsado, 8–24 y 24–48 en reposo); capa 40 × 40 centrada en el
pomo con desvío 0 en x e y; icono de 16 en todos.

### 5.2 Estados reales, RTL, tema claro y 320

- `.m3-switch` del preview: 20 filas, todas con `input[type=checkbox]`,
  `role="switch"`, sin `aria-checked` redundante, dentro del `label`, con
  nombre, track 52 × 32, pomo dentro del track, etiqueta a 16 px y sin recorte
  interno. Target mínimo **48** de alto (58 con apoyo).
- RTL: el encendido queda a la izquierda (4 px del borde) y el apagado a la
  derecha (8 px), espejo exacto de 24/8, sin reglas de dirección.
- 320 × 800: `docOverflowX` 0. El único elemento que supera el viewport es el
  `<code>` del bloque «Contrato», que vive en un `pre` con scroll propio.
- Tema claro: encendido con pomo `#FEF7FF` y check `#6F4EA1` (6,09); apagado
  con borde `#8573A0` sobre `#ECDCFF`. El deshabilitado *apagado* del preview
  queda con track al 12 % y pomo al 38 %; el deshabilitado *encendido*, medido
  en un clon dentro del contenedor claro, da track `#E4DCE9`, pomo `#FEF7FF`
  (1,27:1) y check efectivo 2,13:1, el mismo hueco que dibuja el kit (§8).

### 5.3 Auditorías

- `tools/css-audit.js`: **0 problemas** (el switch no aporta variables sin
  definir ni sin usar).
- `tools/motion-audit.js`: ninguna entrada para `switch.css`; las cuatro
  transiciones declaran familia propia y el bloque de movimiento reducido
  cubre track, capa, pomo y `::after`.

### 5.4 Accesibilidad

| Comprobación | Resultado |
|---|---|
| Rol nativo | `checkbox` + `role="switch"`; estado en `checked` |
| Nombre | el texto principal; `aria-labelledby` en las filas con apoyo para que el apoyo no se cuele en el nombre |
| Descripción | `aria-describedby` al apoyo, sin duplicar el nombre (árbol AX: «Notificaciones» / «Avisos de estado del laboratorio.») |
| Foco | anillo 3 px a 2 px, visible solo con `:focus-visible` |
| Target | alto ≥ 48 en todas las filas |
| Pulsado | el pomo crece a 28 sin salir del track (2–30 / 22–50) |
| Deshabilitado | sin foco, sin hover y con el texto al 38 % |

## 6. Desviaciones aceptadas

1. **Anillo de foco.** El kit dibuja una instancia de 56 × 36 con trazo 3
   `secondary`; el paquete mantiene el anillo global de 3 px `primary` a 2 px,
   el mismo de Checkbox y Radio. Cambiarlo solo aquí rompería la consistencia
   del sistema y el par `primary`/`on-surface` ya supera 6:1.
2. **Icono del apagado.** El kit ofrece `Icon=True` con una X de 16 en un pomo
   de 24; el paquete usa la configuración «icono solo en el seleccionado»
   documentada en `input.md`. La X obligaría a que el pomo naciera en 24 y
   desaparecería el morph 16 → 24, que es la señal de encendido.
3. **Deshabilitado al 12 % (kit 10 %).** Se siguen los tokens
   `md.comp.switch.disabled.*` y Compose, que usan 0,12; el kit redondea a 0,10.
   El track apagado usa `surface-container-highest` (token) en lugar de
   `surface-variant` (kit), la misma elección que Checkbox.
4. **Icono del encendido en `primary`.** El kit usa `on-primary-container`,
   pero en esta paleta el modo oscuro deja `#4b356c` sobre el pomo `#543e76` a
   **1,15:1** y el check desaparecía. `primary` sobre `on-primary` da 6,10 en
   oscuro y 6,09 en claro. En hover, foco y pulsado sí se usa
   `on-primary-container`, que sobre `primary-container` da 6,10 / 6,05.
5. **Etiqueta y apoyo.** `body-large` 16/24 y `body-small` de apoyo son
   decisión del paquete; el kit no modela texto.
6. **Movimiento.** El kit declara `SMART_ANIMATE` de 200 ms al salir del hover
   y al pulsar (`54446:25363`). El paquete conserva `spatial fast` (350 ms) para
   posición y tamaño y `effects fast` (150 ms) para color y opacidad, como el
   resto de inputs: una diferencia de sistema, no una ausencia de referencia.
7. **Error.** El kit no tiene variantes de error para Switch y M3 tampoco las
   define; no se añade ningún estado nuevo.

En oscuro, `primary-container` (`#D5BBFC`) y `primary` (`#E1CBFF`) quedan a
1,15:1: el pomo del encendido en hover se distingue por el check, que pasa de
claro a oscuro, no por el contorno del pomo. En claro el mismo par da 3,55:1 y
el cambio se ve completo. Es una consecuencia de la paleta, no del estado.

## 7. Archivos

| Archivo | Cambio |
|---|---|
| `src/components/switch.css` | capa de estado con token privado; énfasis del pomo en hover, foco y pulsado; colores del deshabilitado; transición de color de capa e icono; comentarios |
| `preview/switch.html` | simulación de estados corregida (color del pomo y pulsado real de 28); `aria-labelledby` + `aria-describedby` en las filas con apoyo; notas al día |
| `ds-reports/m3-kit-parity/switch.md` | este informe |
| `tools/probes/switch-kit.js` (fuera del paquete) | matriz de 10 estados + barrido del preview, RTL y target |

## 8. Cómo re-verificar

```powershell
.\tools\ds-probe.ps1 -Page preview/switch.html -Repo design-system\.worktrees\inputs -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\switch-kit.js
.\tools\ds-probe.ps1 -Page preview/switch.html -Repo design-system\.worktrees\inputs -Width 320 -Height 800 -Mode json -Local
& "C:\Program Files\nodejs\node.exe" tools\css-audit.js (Resolve-Path design-system\.worktrees\inputs).Path
& "C:\Program Files\nodejs\node.exe" tools\motion-audit.js (Resolve-Path design-system\.worktrees\inputs).Path
```

Debe salir `checks: 248, failures: 0`, `docOverflowX: 0` y `PROBLEMAS: 0`.

## 9. Re-verificación adversaria

Sobre `134f15a`, con el mismo worktree. El probe del informe (`switch-kit.js`)
sustituye `:hover`, `:active` y `:focus-visible` por clases; aquí se repitió
con pseudo-clases forzadas por CDP (`CSS.forcePseudoState`), con ratón real
(`mouseMoved` / `mousePressed`) y con Tab/Espacio/Enter reales. Los colores se
compusieron con canvas (el estado layer es translúcido y el deshabilitado usa
`color-mix`) y el contraste se calculó sobre el compuesto, no sobre el token.
El árbol AX se leyó con `Accessibility.getFullAXTree`.

### 9.1 Hallazgos

| # | Hallazgo | Severidad | Estado |
|---|---|---|---|
| 1 | Las seis filas con apoyo anunciaban el texto dos veces: el nombre del `label` ya incluía el apoyo y `aria-describedby` lo repetía como descripción («Notificaciones Avisos de estado del laboratorio.» + «Avisos de estado del laboratorio.»). El informe afirmaba lo contrario. | **P2** | Corregido: `aria-labelledby` al texto principal + `aria-describedby` al apoyo. El árbol AX queda en «Notificaciones» / «Avisos de estado del laboratorio.» |
| 2 | El informe decía que «el set no declara reacciones de prototipo». Falso: el `Target` de las variantes (`54446:25363`) declara hover → reposo y press → pulsado con `SMART_ANIMATE` de 200 ms. La desviación de 350/150 ms existe, pero no por ausencia de referencia. | P3 | Informe corregido |
| 3 | El tema claro se describía como «deshabilitado con track y pomo al 38 %». El preview solo trae el deshabilitado *apagado* (track 12 %, pomo 38 %) y el *encendido* no estaba medido. En un clon claro: track `#E4DCE9`, pomo `#FEF7FF` (1,27:1), check efectivo 2,13:1. | P3 | Informe corregido; el hueco es el del kit y 1.4.11 exime al deshabilitado |
| 4 | La fila «icono del deshabilitado encendido» citaba `54446:25314`, que es `Icon=False`; el icono está en `54446:25348` (vector `#1D1B20`, nodo al 38 %). | P3 | Informe corregido |
| 5 | En `forced-colors`, la capa de estado es `CanvasText` pero conserva `opacity: .08/.10`; sobre `Canvas` compone ≈ `#141414` (1,15:1) y el hover/pulsado no se ve. Es anterior a este commit y no lo toca. | P3 | Anotado, sin cambio (fuera del alcance) |
| 6 | A 200 % de texto (raíz 32 px a 320) y a 160 px de viewport (200 % de zoom de 320) la página desborda 91 / 79 px por las columnas de demostración (`.stack`, `.settings`, el `label` de RTL), no por el switch: el track sigue en 52 × 32, el pomo dentro y el target en 80. | P3 | Anotado; es layout del preview, no del componente |

El defecto P2 no era una regresión visual: era el patrón que el preview
documenta. Antes del commit el apoyo también formaba parte del nombre, pero no
se repetía; el commit añadió el `aria-describedby` y con él la duplicación.

### 9.2 Estados y contraste, medidos

| Caso (oscuro) | Track | Borde | Pomo | Capa | Icono | Contraste |
|---|---|---|---|---|---|---|
| Encendido reposo | `#E1CBFF` | `#E1CBFF` | `#543E76` (24) | 0 | `#E1CBFF` | icono/pomo **6,10**; track/página 13,06 |
| Encendido hover/foco/pulsado | idem | idem | `#D5BBFC` | 8 / 10 / 10 % `primary` | `#4B356C` | icono/pomo 6,10; icono/track 7,01; **pomo/track 1,15** |
| Apagado reposo | `#2B203D` | `#7D6F90` | `#7D6F90` (16) | 0 | – | pomo/track **3,30**; borde/página 4,19 |
| Apagado hover/foco/pulsado | idem | idem | `#B4A5C8` | 8 / 10 / 10 % `on-surface` | – | pomo/track **6,65**; capa compuesta sobre track `#3B2F4D` / `#3F3350` |
| Deshab. apagado | `#140D1E` | `#262031` | 38 % `#5B5268` | 0 | – | pomo/track 2,58; track/página 1,02; borde/página 1,23 |
| Deshab. encendido | `#262031` | transparente | `surface` `#110B1A` | 0 | `on-surface` 38 % → `#655C71` | pomo/track 1,23; icono/pomo **3,06** |

En claro: encendido `#6F4EA1` / `#FEF7FF`, check **6,09**; hover `#D2B3FF`
(3,55 contra el track) con check `#4B2A7C` (6,05); apagado `#ECDCFF` con borde
`#8573A0` (3,83 contra la página) y pomo 3,28.

Las opacidades 8/10/10 y los colores de capa (`on-surface` apagado, `primary`
encendido) se confirman con el pseudo-estado forzado. El pomo pasa de 16 a 24 y
a 28 con el centro fijo (16 px apagado, 36 px encendido), la capa mide 40 × 40
con desvío 0 y el check de 16 no se recorta en ningún estado.

### 9.3 La pareja 1,15 de noche

El pomo `primary-container` sobre el track `primary` queda a 1,15:1 en hover,
foco y pulsado en oscuro. **No es una violación de 1.4.11**: el estado
seleccionado se identifica por (a) el relleno del track, que pasa de
`surface-container-highest` a `primary` (**10,31:1** entre ambos) y está
delimitado por el borde a 4,19:1 contra la página; (b) la posición del pomo, y
(c) el check, que pasa de claro a oscuro con 6,10:1 sobre el pomo y 7,01:1 sobre
el track. El contorno del pomo no es la única información necesaria para
identificar el estado, así que el check basta. Si el generador de paleta
cambiara `primary-container` oscuro, conviene revisar el par; hoy es una
consecuencia de la paleta y el kit hace lo mismo con sus tokens.

### 9.4 AX y teclado

- `role="switch"` + `checkbox` nativo; `checked` expuesto; sin `aria-checked`.
- Nombre y descripción ya separados (9.1 #1), incluidos los dos deshabilitados.
- Tab enfoca el `input` (1 × 1, `opacity: 0`), `:focus-visible` es verdadero y
  el track pinta `outline: 3px solid` a 2 px (`#E1CBFF`).
- Espacio alterna (10 → 9 encendidos); Enter no (sigue en 10).
- Target de 48 de alto en todas las filas (58 con apoyo; 80 con texto al 200 %).
- Deshabilitados: no reciben foco ni hover ni pulsado; el pomo no crece.

### 9.5 RTL, 320 y 200 %

Con un clon apagado de la fila RTL: encendido a 4 px del borde izquierdo y
apagado a 8 px del derecho (espejo de 24/8); pulsado 2–30 / 22–50, siempre
dentro del track. A 320 × 800, `docOverflowX` 0 y ninguna etiqueta desborda. A
200 % de texto y a 160 px de viewport el track no cambia y el pomo sigue dentro;
el desborde observado es de las columnas del preview (9.1 #6).

### 9.6 Regresión

`git diff d68c40a 134f15a --stat -- src` solo lista `switch.css`; `radio.css` y
`checkbox.css` dan 0 líneas de diferencia. `css-audit` sigue en 0 problemas para
el paquete (los 2 indefinidos y 25 sin usar son de otros componentes),
`motion-audit` no tiene entrada para `switch.css`, `switch-kit.js` da 248/0 a
1280 y a 320, y el preview a 320 no desborda. El patrón de `radio` y `checkbox`
no cambia.

### 9.7 Veredicto

Paridad confirmada y medible: estados, morph, RTL, deshabilitado y contraste
coinciden con el kit salvo las desviaciones ya documentadas. **Queda un P2
corregido** (nombre y descripción duplicados) y **cinco P3** de informe o de
comportamiento heredado (reacciones del set, tema claro del deshabilitado, nodo
del icono, capa en alto contraste y reflujo del preview a 200 %). Sin P1.

