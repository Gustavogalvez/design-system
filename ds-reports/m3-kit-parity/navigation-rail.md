# Navigation rail — paridad con el Material 3 Design Kit

**Veredicto: paridad alta tras corregir la cabecera, el aire con los destinos, el
ritmo del expandido y el rol de fondo.** El bloque ya acertaba en lo estructural
—ancho 96/80, `TopSpace` 44, destino de 64, píldora 56 × 32 (y 56 de alto en
horizontal), icono 24, `label-medium` / `label-large`, separación 4 en
colapsado, radio *full*, colores por rol, badge, foco de 3 px, variantes
expanded y modal— y todo el contrato de accesibilidad. Se desviaba en la
**cabecera**, que medía 120 con un menú de 40 y 8 de padding, no arrancaba a 44
y dejaba solo 4–6 hasta el primer destino (el kit: menú 56, FAB 56, 4 entre
ambos y 40 hasta los destinos); en el **expandido**, con 6 de separación entre
ítems y el icono pegado al borde de la píldora (el kit: `between-item-space` 0 y
16 de aire dentro del indicador); y en el **fondo**, que usaba
`surface-container` en todas las variantes (M3: `surface` en acoplado,
`surface-container` solo en modal; el propio `ds-docs/navigation-rail.md` ya
decía `surface`). Quedan, con argumento, la píldora full-width, el ítem
expandido de 64, la transición instantánea, el centrado bajo el header y la
ausencia de espacio de cola.

Fecha: 2026-12-03 · Rama `parity/navigation` · Sin push.
Fuente: espejo `figma/material3` — página **Navigation** (`55141:14251`):
`COMPONENT_SET` **Navigation Rail** (`58016:36879`, 8 variantes),
**Navigation Rail: Expanded** (`58016:36670`, 16 variantes), bloques
**Vertical nav item** (`58016:36460`), **Horizontal nav item** (`58016:36614`)
y **Menu & Fab** (`58016:36949` / `58016:36672`). Consultas con
`figma-local.mjs` (`tree`, `node`, `var`) y contraste con los tokens publicados
de M3 (`md.comp.nav-rail.*`): 96/80 de ancho, 220–360 expandido, `top-space` 44,
`item.container.height` 64, `item.short.container.height` 56,
`item.container.vertical-space` 6 (relleno interno del ítem),
`expanded.between-item-space` 0, `item.header-space-minimum` 40,
`active-indicator` 56 × 32 / 56 en horizontal, `full-width.leading-space` 16.
Medición: `tools/ds-probe.ps1` + `tools/probes/navigation-rail-kit.js` (Chrome
local, `deviceScaleFactor 1`, `document.fonts.ready`), 1280 × 900 y 320 × 800.
Auditorías con `css-audit.js` y `motion-audit.js`; contrato de teclado
re-verificado con `tools/probes/rail-keyboard.js` y `rail-modal.js`.

## 1. Matriz del kit

| Elemento | Nodo | Medida en el kit |
|---|---|---|
| Rail colapsado | `58016:36879` | 96 × 800, `paddingTop` **44**, `paddingBottom` 56, `itemSpacing` **40** (cabecera → destinos) |
| Cabecera | `58016:36949` | 56 × **116**: icon button **56**, FAB **56**, separación **4**; sin padding |
| Ítem vertical | `58016:36460` | 96 × **64**, padding 6, gap **4**; etiqueta a todo el ancho |
| Píldora vertical | `58016:36461` | **56 × 32**, radio 16 (estadio) |
| Icono | `58016:36463` | **24**, a 16 dentro de la píldora |
| Etiqueta vertical | `58016:36464` | `label-medium` 12 / 16 / 0,5 · 500; activa `secondary` (#625B71) |
| Ítem horizontal | `58016:36614` | 99 × **56** (abraza), radio 100, padding 16, gap **8**; etiqueta `label-large` 14 / 20 / 0,1 |
| Rail expandido | `58016:36670` | 220 × 800, padding 44 / 20 / 20, `itemSpacing` 40, **0** entre ítems (3 × 56 = 168) |
| Píldora horizontal | `58016:36676` | 99 × 56, relleno `secondary-container`, contenido `on-secondary-container` |
| Modal (Floating) | `58016:36723` | radio **16** en las cuatro esquinas, fondo `surface-container` (#F3EDF7); M3: elevación level 2 |
| Badge | `58016:36984` | **16 × 16**, sobre la esquina superior derecha del icono (2 arriba, 4 a la derecha) |
| Divisor | — | el rail del kit no trae divisor: `--divided` es un modificador del paquete |
| Fondo acoplado | — | el kit deja el rail **sin relleno** (se ve la superficie de la página); M3: `surface` |

## 2. Diferencias encontradas

| Medida | Kit | Antes | Después |
|---|---|---|---|
| Fondo del rail acoplado | `surface` (sin relleno en el kit) | `surface-container` | **`surface`** |
| Fondo del rail modal | `surface-container` | `surface-container` ✔ | **`surface-container`** (explícito en `--modal`) |
| TopSpace con cabecera | 44 | 0 (la cabecera pegaba al borde) | **44** |
| Botón de menú | 56 × 56, radio 16 | 40 (target 48) | **56 × 56, radio 16** |
| Cabecera menú + FAB | 116 (56 + 4 + 56) | 120 (8 + 40 + 8 + 56 + 8) | **116** |
| Separación menú ↔ FAB | 4 | 8 | **4** |
| Padding de la cabecera | 0 | 8 / 8 | **0** |
| Cabecera → primer destino | 40 | 4 (colapsado) / 6 (expandido) | **40** |
| Separación entre ítems expandidos | 0 | 6 | **0** |
| Relleno del ítem expandido | 16 dentro del indicador | 16 (el icono tocaba el borde de la píldora) | **32** = 16 de sangría + 16 interno |
| Icono expandido desde el rail | 36 (píldora que abraza a 20) | 16 | **32** (píldora full width a 16) |
| Etiqueta expandida desde el rail | 68 | 48 | **64** |
| Altura de cabecera solo menú | 56 | 56 ✔ | **56** |
| Scrim del modal | `aria-hidden` | sin atributo en el preview | **`aria-hidden="true"`** |

Lo demás ya coincidía y se conserva: ancho 96 / 80 (`--narrow`), `clamp`
220–360, `TopSpace` 44 sin cabecera, destino 64 con 6 de padding y 4 de gap,
píldora 56 × 32 y 56 de alto, radio *full*, icono 24, `label-medium` /
`label-large` (12/16/0,5 y 14/20/0,1) con 500 en reposo y 700 en el activo,
roles `secondary-container` / `on-secondary-container` / `secondary` /
`on-surface-variant`, badge de 16, anillo de foco de 3 px, radio 0/16, elevación
0/2 y scrim 0,32.

## 3. Cambios

### `src/components/navigation-rail.css`

1. **Fondo por variante.** `--m3-navigation-rail-background` pasa a
   `--md-sys-color-surface` y `--modal` lo redefine a
   `--md-sys-color-surface-container`. El kit deja los rails acoplados sin
   relleno (sobre la superficie) y solo rellena el «Type=Floating»; M3 publica
   `surface` para colapsado y expandido estándar, y `surface-container` para el
   modal. De paso alinea el CSS con `ds-docs/navigation-rail.md`, que ya
   documentaba `surface`. Sigue siendo anulable con `transparent`.
2. **TopSpace con cabecera.** Se elimina la regla
   `:has(> .m3-navigation-rail__header) { padding-block-start: 0 }`: la
   cabecera arranca en los 44 del rail, como el `paddingTop` del kit.
3. **Cabecera del kit.** `gap` 4 (`--…-header-gap`) y sin padding; el bloque
   mide 56 + 4 + 56 = 116 con menú y FAB. `min-block-size` usa por fin
   `--m3-navigation-rail-header-min` (40), que estaba declarado sin cablear
   (P3-1 de `geometria-expanded.md`).
4. **40 hasta el primer destino.** `margin-block-end:
   calc(--…-header-space − --…-gap)` en la cabecera: el rail ya separa sus hijos
   con `gap`, así que el margen descuenta ese hueco y el total es 40 con
   cualquier variante (4 en colapsado, 0 en expandido). Es el
   `itemSpacing: 40` del kit y el `header-space-minimum` de M3.
5. **Menú a 56.** `.m3-navigation-rail__menu.m3-icon-button` fija
   `--m3-icon-button-size: 56`, icono 24, forma 16 y pulsado 12 (los valores de
   `Medium` + `Square` que usa el kit). No se toca `icon-button.css`: se usan
   sus custom properties. Efecto lateral buscado: el icono del menú cae a 36 del
   rail en colapsado (sobre el de la píldora, 20 + 16) y a 32 en expandido
   (16 de padding + 16), alineado con el icono de los destinos.
6. **Expandido sin separación.** `--m3-navigation-rail-gap-expanded` pasa de 6
   a **0** (`between-item-space` del kit). Los 6 venían de
   `item.container.vertical-space`, que es el padding interno del ítem
   (6 arriba y abajo), no la separación entre destinos.
7. **16 de aire dentro de la píldora expandida.** Nuevo
   `--m3-navigation-rail-item-inset-expanded: calc(2 × leading-space)` = 32
   para `padding-inline` del ítem horizontal: 16 de sangría de la píldora + 16
   internos, como el `Expanded Start Padding` del kit. Antes el icono quedaba a
   16, pegado al borde curvo.
8. **Comentarios** de cabecera, fondo y expandido actualizados con las medidas
   del kit. No se renombró ninguna clase ni token público y no se añadió ningún
   color literal.

### `preview/navigation-rail.html`

- Texto de la cáscara: la cabecera del kit (56 + 4 + 56 = 116, a 44 del borde,
  40 hasta el primer destino).
- Texto del expandido: ítems sin separación y píldoras a 8 por el inset de 4;
  roles de fondo `surface` / `surface-container`.
- Texto del modal: fondo `surface-container`.
- El scrim del modal declara `aria-hidden="true"` (el behavior no lo añade y
  era el único canal del velo sin marcar).

### Informe

`ds-reports/m3-kit-parity/navigation-rail.md` (este archivo).

`src/behaviors/navigation-rail.js` **no se tocó**: ningún cambio de markup
obligó a ello; el contrato se re-verifica entero en §4.

## 4. Contrato de accesibilidad (verificado, no reescrito)

| Comprobación | Resultado |
|---|---|
| `aria-current="page"` único por rail (13 rails, incluido el modal) | ✔ |
| 13 `nav` con nombre accesible único | ✔ |
| Flechas, `Home` y `End` recorren los destinos | ✔ |
| El menú alterna `aria-expanded` y la clase `--expanded` (96 → 260) | ✔ |
| Al expandir, el FAB morpha a extended (98,88 × 56, etiqueta visible) | ✔ |
| `Escape` contrae y devuelve el foco al menú | ✔ |
| Modal: `role="dialog"` + `aria-modal="true"` en el contenedor | ✔ |
| Modal: foco inicial en el primer destino | ✔ |
| Modal: Tab del último → primero y Shift+Tab del primero → último | ✔ |
| Modal: flechas dentro del panel | ✔ |
| Modal: `Escape` cierra, deja el panel `inert` y devuelve el foco | ✔ |
| Modal: clic en el scrim cierra y devuelve el foco | ✔ |
| Fondo inerte con el modal abierto (`inert` en los hermanos del contenedor) | ✔ |
| Anillo de foco 3 px `primary`: colapsado con offset 2, expandido −4 | ✔ |

## 5. Desviaciones y límites (con argumento)

- **Píldora full-width.** Decisión ya documentada: se usa la configuración que
  la guía permite para el rail expandido (la que imita al drawer) en vez de la
  píldora que abraza la etiqueta del kit. El kit mide 99 de ancho; aquí es
  `ancho − 32` (228 con 260). Para la píldora que abraza haría falta mover la
  etiqueta dentro del indicador (otro markup).
- **Ítem expandido de 64, no 56.** El kit usa el contenedor corto de 56 porque
  la píldora *es* el ítem. Aquí el ítem conserva los 64 del contenedor común
  para que el anillo de foco tenga 4 de aire dentro del target (P2-3 de
  `color.md`, aún abierto). Consecuencia: con `between-item-space` 0 las
  píldoras quedan a 8 (los 4 de inset de cada una) y el ritmo es 64 por
  destino; el kit apila a 0 / 56.
- **Transición collapsed ↔ expanded instantánea.** Documentada: M3 no publica
  tokens para esa transición y animar solo el ancho deja el ítem en un layout
  inválido (una fila con etiqueta dentro de 96). Se mantiene.
- **Centrado.** `--center` centra el grupo en el espacio **bajo la cabecera**
  (el kit «Alignment=Middle» lo centra en el contenedor, con la cabecera
  flotando a 44). Igualarlo exigiría sacar la cabecera del flujo y admitir
  solape en rails cortos; se prefiere el reparto actual, que nunca tapa el
  menú.
- **Espacio de cola.** El kit reserva 56 abajo en colapsado y 20 en expandido;
  aquí el rail no reserva nada (`padding-bottom` 0) para no dejar un hueco
  muerto y porque crece con el contenido en vez de recortar
  (`min-block-size: min-content`).
- **Botón de menú 56.** El kit lo dibuja como icon button Medium cuadrado
  (56 / radio 16); la tabla de tokens de M3 que cita `md3.io` habla de 48. Se
  sigue el kit, que es la referencia de esta pista, y así el icono queda
  alineado con el de la píldora.
- **Divisor.** El rail del kit no incluye divisor; `--divided` es un
  modificador del paquete (1 px en el borde del contenido). Su borde resta
  0,5 px al centrado en `--narrow` (P3-2 de `geometria-expanded.md`, abierto).
- **Badge.** El paquete ancla el borde derecho del badge al del icono; el kit lo
  desplaza 4 más a la derecha y 4 más abajo. Se mantiene la colocación actual:
  crece hacia dentro del rail (probado a 200 %, sin desborde) y la diferencia es
  de pulido.
- **Modal.** El kit «Floating» redondea las cuatro esquinas (16) porque lo
  dibuja suelto; aquí el panel va pegado al borde de la pantalla y solo redondea
  el borde que mira al contenido (0/16), igual que el drawer. Elevación 2 y
  scrim 0,32 coinciden.
- **FAB extended.** El kit solo dibuja el FAB de 56 en la cabecera. El paquete
  lo morpha a extended al expandir (documentado en el CSS); se conserva por ser
  el patrón del rail expandido de M3.

## 6. Verificación

```powershell
.\tools\ds-probe.ps1 -Page preview/navigation-rail.html -Repo design-system\.worktrees\navigation -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\navigation-rail-kit.js
.\tools\ds-probe.ps1 -Page preview/navigation-rail.html -Repo design-system\.worktrees\navigation -Width 320 -Height 800 -Mode json -Local
& "C:\Program Files\nodejs\node.exe" tools\css-audit.js (Resolve-Path design-system\.worktrees\navigation).Path
& "C:\Program Files\nodejs\node.exe" tools\motion-audit.js (Resolve-Path design-system\.worktrees\navigation).Path
```

- `navigation-rail-kit.js`: **50/50 comprobaciones**, `failed: []`, consola
  vacía. Trece rails (once colapsados —uno narrow—, dos expandidos —uno modal)
  con 96/80, `TopSpace` 44, cabecera 116/56 a 44 con 40 hasta el destino, menú
  56 y FAB 56, destino 64, gap 4 / 0, píldora 56 × 32 y 56 × 228, icono 24 a
  36/32, etiqueta `label-medium` / `label-large`, fondo `surface` /
  `surface-container`, divisor solo en `--divided`, badge 16, un
  `aria-current` por rail, foco de 3 px y el contrato del modal completo.
- `320 × 800`: **sin desbordes ni errores** (`console: []`); a 1× el documento
  mide 320. A 200 % (raíz 32) el preview desborda 125 px, el P3-4 ya documentado
  en `tipografia.md` (no viene de la etiqueta ni de estos cambios).
- `rail-keyboard.js` / `rail-modal.js`: flechas, `Home`/`End`, toggle, foco
  atrapado, `Escape`, scrim, `inert` y devolución del foco siguen en verde.
- `css-audit.js`: 42 archivos, 591 propiedades definidas / 570 usadas, **0
  problemas**; `--m3-navigation-rail-header-min` deja de estar sin cablear.
- `motion-audit.js`: 37 archivos, **P1 0**; `navigation-rail.css` no aparece en
  los avisos P2/P3.

## 7. Riesgos de la corrección

- El rail con menú empuja los destinos 76 px más abajo (de 124 a 200) y el
  expandido 78 (de 62 a 140): es lo que pide la cabecera del kit. En las
  cáscaras del preview (542 y 900) siguen cabiendo todos los destinos.
- El fondo `surface` es más claro que la cáscara (`surface-container-low`), de
  modo que el rail se lee como superficie de la página y no como panel. Es el
  rol que publica M3 y el mismo criterio del kit.
- El relleno interno de la píldora expandida deja **164 px** útiles para la
  etiqueta (antes 196); a 1× ninguna etiqueta del preview envuelve. Al 200 % el
  comportamiento es el ya documentado (el ítem crece con el texto).

## 8. Re-verificación adversaria

Segunda pasada, **sin confiar en este informe**: se re-midió el commit `06f15f0`
con probes propios (`tools/probes/nav-rail-adversary.js`, `…-adversary-2.js`,
`…-menu-states.js`, `…-320-200.js`, `…-color-refresh.js`) sobre Chrome local,
`deviceScaleFactor 1`, `document.fonts.ready`, 1280 × 900 y 320 × 800, y se
contrastó cada número con los nodos del espejo (`kit-sets.mjs`, `figma-local.mjs`).

**Veredicto: confirmado. 0 P1 y 0 P2 de implementación.** Las seis medidas del
encargo se sostienen y ninguna combinación nueva (que el preview no trae) las
rompe. Quedan 4 P3, todos de documentación o de nombre de token.

### 8.1 Lo que se midió

| Medida | Caso | Medido | Kit |
|---|---|---|---|
| `TopSpace` | 11 colapsados + 2 expandidos | `padding-block-start` **44**; cabecera a **44** | `paddingTop` 44 (`58016:36948`) |
| Cabecera | menú + FAB | **116** = 56 + 4 + 56, `gap` 4, sin padding | `58016:36949` 56 × 116, `itemSpacing` 4 |
| Cabecera | colapsado + menú + FAB | `toFirst` **40**, primer destino **200** | 44 + 116 + 40 = **200** |
| Cabecera | colapsado, solo FAB | cabecera **56**, `toFirst` **40**, destino **140** | ídem, con `Show Menu` off |
| Cabecera | cabecera vacía | cabecera **40** (`header-min`), `toFirst` **40**, destino **124** | — |
| Cabecera | expandido, solo menú | **56**, `toFirst` **40**, destino **140** | 44 + 56 + 40 |
| Cabecera | expandido, menú + FAB | **116**, `toFirst` **40**, destino **200** | `58016:36671`: 44 + 116 + 40 |
| Sin cabecera | 8 rails | primer destino **44** | `TopSpace` |
| Menú | 96 / expandido / 80 | 56 × 56, radio **16**, icono **24** a **36 / 32 / 28** | `I58016:36950;58665:37620`: 56, radio 16 |
| Menú | pulsado | forma **12** (`:active:not(:disabled)` 0,3,0 gana a la base 0,2,0) | Medium + Square |
| Menú | foco en 80 | anillo 3 px @2 `primary`, caja **7–73** dentro de 80 | — |
| Expandido | ítem / gap / píldoras | ítem **64**, gap **0**, píldoras a **8** | `between-item-space` 0 |
| Expandido | píldora | **228 × 56** (227 con divisor), `inset-inline` **16**, `inset-block` **4** | leading 16 |
| Expandido | icono / etiqueta | icono **32** (16 dentro de la píldora), etiqueta **64**, caja útil **164** | 32 = 16 + 16 |
| Expandido | etiqueta larga 1× | «Configuración avanzada del portafolio»: 2 líneas, ítem **64**, etiqueta a 32 del borde | — |
| Expandido | etiqueta larga 200 % | ítem **132**, píldora **124** (= ítem − 8), 3 líneas, sin recorte ni scroll | — |
| Foco | colapsado / expandido | 3 px @ **+2** / **−4**; el anillo queda **dentro** del ítem (1–259 de 260) y del rail en 80 (7–73): sin recorte | — |
| Fondo | 11 acoplados / modal | `surface` `#fef7ff` / `#110b1a`; modal `surface-container` `#f5eaff` | «Type=Floating» relleno |
| Contraste | activo / inactivo / anillo | **6,11 / 11,33**, **6,10 / 8,43**, **6,09 / 13,06** (claro/oscuro) | ≥ 4,5 / 3 |
| Contraste | píldora vs rail | **1,08 / 1,27** (era 1,02 / 1,15 sobre `surface-container`) | — P2-1 de `color.md`, no empeora |
| Badge | colapsado / 200 % | 16 × 16, borde derecho al del icono, 6 sobre él; a 2× 21,08 y dentro del rail | sin cambios |
| FAB | morph | 56 ↔ **98,86**, radio 16, icono a **16** en los 41 fotogramas (salto **0**) | — |
| Contrato | teclado y modal | flechas, `Home`/`End`, `Escape`, trampa de `Tab`, `inert`, retorno de foco y scrim: verdes | — |

### 8.2 Combinaciones que el preview no trae

- **`--narrow` + cabecera** (80): menú 56 a 12–68, icono a **28**, exactamente
  el del destino. Con `--divided` ambos bajan a **11,5 / 27,5**, así que el
  menú y los destinos siguen alineados entre sí (el 0,5 documentado en P3-2 de
  `geometria-expanded.md` es contra el centro nominal de 80, no entre ellos).
- **`--expanded` + FAB**: cabecera 116, 40 hasta el destino, primer destino 200,
  FAB extended 98,86 × 56 con el icono a 16. El morph no toca la cabecera.
- **`--expanded` + `--divided`**: ítem 259, píldora **227** (= 259 − 32) y
  simétrica: 16 a cada lado. No se rompe.
- **`--center` sin cabecera** (542): primer destino en **193** (= 44 + 149),
  centrado exacto: 149 de aire arriba y 149 abajo.
- **`--center` con cabecera**: 135 arriba / 135 abajo del área que empieza
  tras el `HeaderSpaceMinimum`. Es el reparto que describe §5; el hueco
  cabecera → destino sube a 175 (nunca baja de 40).
- **`--center` en caja corta** (320): el 40 se conserva, los márgenes
  automáticos se anulan y el rail crece a 400 como el resto.

### 8.3 Correcciones a este informe

1. **«40 hasta el primer destino con cualquier variante»** (§3.4) es cierto como
   aritmética del hueco —4 de `gap` + 36 de margen en colapsado, 0 + 40 en
   expandido—, pero con `--center` el margen automático del primer destino se
   suma encima y el hueco medido es **175**. La garantía real es **≥ 40**.
   `navigation-rail-kit.js` **excluye** los rails `--center` de `headerSpace40`
   (filtro en la línea 437), así que el «50/50» no cubría ese caso: §2 y §3.4
   deberían decir «con cualquier variante» = colapsado/expandido, no `--center`.
2. **`Alignment=Middle` del kit.** El nodo `58016:36907` trae `paddingTop 0` e
   `itemSpacing 0`, no «la cabecera flotando a 44» con los 40 debajo: ese
   variante pierde el `TopSpace` y el hueco. La decisión de §5 (no imitarlo) es
   correcta, pero el motivo es ese, no el solape.
3. **`color.md` había quedado desfasado** por el cambio de fondo (sus cifras
   «sobre rail» eran de `surface-container`). Se añadió una nota fechada al
   principio con los valores re-medidos; el resto de la auditoría sigue válida
   como caso `--modal`.
4. **Texto del preview.** El párrafo de `#completo` describía la cabecera de
   116 y los 40 en una cáscara que no la tiene; ahora es condicional y remite
   al ejemplo con menú y FAB.

### 8.4 P3 abiertos

- **P3-1 · El token `HeaderSpaceMinimum` hace dos trabajos.**
  `--m3-navigation-rail-header-min` (40) alimenta el `min-block-size` de la
  cabecera y `--m3-navigation-rail-header-space` (40) el hueco real, con el
  mismo valor. Quien cambie el primero para mover el hueco no verá nada: el
  contenido de la cabecera (56/116) ya supera el mínimo. Sin impacto visual
  (una cabecera real nunca mide 40); se deja como deuda de nombres, no se
  tocó para no reabrir el P3-1 de `geometria-expanded.md` que pedía
  exactamente este cableado.
- **P3-2 · El icono del menú cae a 32 en expandido y el del kit a 36.** Es
  consecuencia de la píldora full-width (16 de sangría en vez de 20), y queda
  coherente con el icono del destino (32). §2 lo lista como diferencia; §5 no
  lo justifica explícitamente.
- **P3-3 · `--narrow --divided` descentra 0,5 px** (P3-2 de
  `geometria-expanded.md`, sigue abierto y sin cambios): el borde de 1 px deja
  el content box en 79. No empeora con la cabecera.
- **P3-4 · `color.md`**: la nota nueva evita que sus tablas se lean como el
  estado actual, pero el cuerpo del informe sigue midiendo
  `surface-container`; solo el modal lo usa ya.

### 8.5 Reproducción

```powershell
.\tools\ds-probe.ps1 -Page preview/navigation-rail.html -Repo design-system\.worktrees\navigation -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\nav-rail-adversary.js
.\tools\ds-probe.ps1 -Page preview/navigation-rail.html -Repo design-system\.worktrees\navigation -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\nav-rail-adversary-2.js
.\tools\ds-probe.ps1 -Page preview/navigation-rail.html -Repo design-system\.worktrees\navigation -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\nav-rail-menu-states.js
.\tools\ds-probe.ps1 -Page preview/navigation-rail.html -Repo design-system\.worktrees\navigation -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\nav-rail-320-200.js
```

- `320 × 800`: **0 px** de desborde y ningún desborde nuevo (el panel modal
  cerrado aparcado en −260 es el `translate: -100%` de siempre). A 200 % (raíz
  32): **125 px**, idéntico al P3-4 de `tipografia.md`; el rail RTL sigue 81,38
  px fuera por la cáscara, ningún rail hace scroll y ninguna etiqueta sale del
  rail (`labelPastRail ≤ 0`).
- `css-audit.js`: 42 archivos, 591 / 570, **0 problemas**.
  `motion-audit.js`: 37 archivos, **P1 0**, `navigation-rail.css` fuera de los
  avisos P2/P3.
- Los probes de esta pasada viven en `tools/probes/` del workspace (fuera del
  repo, como los demás); no se añadió ninguno al paquete.
