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
| Deshabilitado encendido | track `on-surface` al **10 %**; pomo `surface` (`#FEF7FF`); icono `on-surface` al **38 %** | `54446:25314` |
| Deshabilitado apagado | track `surface-variant` (`#E7E0EC`) al **10 %**; borde `on-surface` al **10 %**; pomo `on-surface` al **38 %** | `54446:25379` |
| Focus indicator | instancia **56 × 36**, trazo **3** `OUTSIDE`, radio full, `secondary` (`#625B71`) | `58730:36921` |
| Transición | el set no declara reacciones de prototipo | — |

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
  inset 22 como el componente real. Se añadió `aria-describedby` con `id` en
  los seis apoyos que lo prometían, y las notas de estados y deshabilitados
  describen los colores nuevos.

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
  con borde `#8573A0` sobre `#ECDCFF`; deshabilitado con track y pomo al 38 %.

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
| Nombre | el texto de la fila (label envolvente) |
| Descripción | `aria-describedby` en las filas con texto de apoyo |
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
6. **Movimiento.** El set del kit no declara reacciones de prototipo. El
   paquete conserva `spatial fast` (350 ms) para posición y tamaño y
   `effects fast` (150 ms) para color y opacidad, como el resto de inputs.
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
| `preview/switch.html` | simulación de estados corregida (color del pomo y pulsado real de 28); `aria-describedby` en las filas con apoyo; notas al día |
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
