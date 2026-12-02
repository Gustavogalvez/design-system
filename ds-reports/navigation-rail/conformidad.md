# Navigation rail — conformidad con la página de M3

Reauditoría de `956ff6e` (rama `feat/nav-rail-expressive`; incluye `8a4630d`).
Veredicto: **APTO** — sin P1 ni P2. Quedan P3 de accesibilidad fina, demo y
documentación, y las desviaciones conscientes ya argumentadas.

| | |
|---|---|
| Revisión | `956ff6e` — «anillo HC del expandido dentro del item»; el glifo por `aria-expanded` entra en `8a4630d` |
| Referencia | `m3.material.io/components/navigation-rail/{specs,guidelines,accessibility}` (2026-12-02) |
| Medición | Chrome 158, 1400×1100, `tools/ds-probe.ps1 -Local`; 13 rails, 37 destinos, 2 FAB, 5 disparadores con el par, consola sin errores |

## 1. Cierre de las reservas anteriores

| Reserva | Estado | Evidencia |
|---|---|---|
| **Doble glifo del menú** | **Cerrado en los cinco disparadores** | El glifo depende ahora de `[data-navigation-rail-toggle][aria-expanded]`, no del header. Medido en los 4 menús del rail y en el disparador externo: 40×40, una sola fila de 40, `scrollHeight` 44; con `aria-expanded="false"` solo `menu` (24×24) y con `"true"` solo `menu_open` (`display:flex`). Sin apilado. |
| **Menú del rail centrado** | **Cerrado** | 96 → 260 px, `aria-expanded` `false`→`true`→`false`, glifo `menu`→`menu_open` y vuelta. |
| **`#expandido` sin par de glifos** | **Cerrado** | Tiene el par y **3 destinos**; contrae a 96 y expande a 260; el glifo visible cambia en cada estado. |
| **Layouts comunes** | **Cerrado** | 3 destinos; 3 + menú (`#expandido` y modal); 3 + FAB (celda nueva); 3 + menú + FAB (`#menu`). Medido: 13 rails, 37 destinos, 2 FAB. |
| **Píldora full-width** | **Aceptada** | `README.md:292-294` y `navigation-rail.css:29-30,417-419`: la guía permite rellenar el contenedor; la que abraza la etiqueta exigiría otro markup. |
| **Transición instantánea** | **Aceptada** | `README.md:296-298` y `CHANGELOG.md`: M3 no publica tokens y animar solo el ancho rompe el layout; el cambio es por clic. |
| **Anillo 252 frente a 228** | **Aceptada** | `navigation-rail.css:516-518`: consecuencia del target de ancho completo y del offset uniforme; `956ff6e` ajusta además el anillo de `forced-colors` a offset −1. |

La celda «3 destinos + FAB» está bien construida: rail de 96, header de 72, FAB
de 56 centrado (x=20, y=8), primer destino a 76, 3 destinos y 1 activo.

## 2. Reservas abiertas

### P1 — ninguno

El componente navega, enfoca, atrapa el foco del modal y devuelve el foco; las
reglas duras (vertical, borde inicial, menú/FAB arriba, no ocultar el collapsed,
no truncar) se cumplen.

### P2 — ninguno

El P2 del disparador externo queda cerrado en `8a4630d`: con el modal cerrado
muestra solo `menu`; al abrirlo, solo `menu_open`; al cerrarlo vuelve a `menu`.
La medición no encuentra doble glifo ni desbordamiento en ninguno de los cinco
disparadores.

### P3

| # | Reserva | Motivo |
|---|---|---|
| 1 | Anillo de foco expandido de 252 frente a la píldora de 228 (12 px por lado). | Aceptado y documentado en `navigation-rail.css:516-518`. |
| 2 | El foco inicial del modal cae en el primer destino, no en el menú. | `navigation-rail.js:216-219` enfoca `items()[0]`; accesibilidad pide el primer elemento interactivo, que es el menú. El foco está dentro y el trap funciona. |
| 3 | El contenedor modal conserva `role="dialog"` y `aria-modal="true"` cuando está cerrado. | Solo el panel se oculta (`visibility:hidden` + `inert`); el contenedor sigue visible y con rol de diálogo, vacío. Convendría `inert`/`hidden` en el contenedor o poner el rol al abrir. |
| 4 | Ítem expandido de 64 de alto. | La implementación Expressive de referencia usa 56; no hay motivo documentado para el 64. |
| 5 | Markup canónico del README con un solo glifo. | `README.md:258` muestra un `<span class="m3-icon">menu</span>`; los límites (`README.md:299-300`) piden dos. Quien copie el bloque no obtiene el cambio de icono. |
| 6 | Badge del preview con `aria-hidden="true"` y sin alternativa. | El enlace queda «Explorar» y el «3» no se anuncia; el README permite ocultarlo, pero si el dato es informativo falta describirlo en el `aria-label` del destino. |
| 7 | Punto (small badge) sin demo; dos rails de 2 destinos. | `#estrecho` y el centrado siguen por debajo del mínimo de 3 destinos. |
| 8 | «Hide when collapsed» solo con la configuración modal. | Aproximación aceptada y documentada. |
| 9 | Elevación al hacer scroll manual (`--elevated`). | La guía admite divider o elevación; el modificador es válido, sin disparo automático. |
| 10 | `ds-docs/navigation-rail.md` sigue describiendo solo la variante colapsada y «sin JavaScript». | Documento externo al repo; contradice esta rama. |

## 3. Evidencia medida

- 13 rails, 37 destinos, 2 FAB, 1 badge grande, 0 puntos; 5 disparadores con el
  par; 1 activo por rail; sin errores de consola.
- Los cinco disparadores: 40×40, `grid-template-rows: 40px`, `scrollHeight` 44;
  `aria-expanded="false"` → solo `menu`; `"true"` → solo `menu_open`.
- `#expandido`: 3 destinos; 260 ↔ 96; glifo correcto en cada estado.
- Centrado: 96 ↔ 260; `aria-expanded` sincronizado.
- `#menu`: 3 destinos + menú + FAB + badge; expandido 260, FAB 98,86, foco
  permanece en el menú; `Escape` contrae y devuelve el foco.
- 3+FAB: 96 de ancho, header 72, FAB 56 centrado, primer destino a 76.
- Modal: `role="dialog"` y `aria-modal="true"` en el contenedor, `<nav>` como
  landmark; al abrir el foco entra en el panel, el shell queda `inert`, `Escape`
  cierra y devuelve el foco; cerrado, el panel es `visibility:hidden` + `inert`.
- Disparador externo: cerrado `menu`; abierto `menu_open`; cerrado otra vez
  `menu`; foco devuelto.
- Geometría expandida intacta: ítem 260×64; píldora 228×56 con 16 de sangría.

## 4. Veredicto

**APTO.** No quedan P1 ni P2. Las dos desviaciones conscientes (píldora
full-width y transición instantánea) y el anillo 252/228 están argumentados en
README/CSS y no impiden la conformidad. Los P3 son mejoras de accesibilidad
fina, demo o documentación; ninguna bloquea el uso ni contradice la guía.
