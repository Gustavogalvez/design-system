# Auditoría de accesibilidad — Navigation rail

- **Repo:** `design-system`, rama `feat/nav-rail-expressive` (sin modificaciones por esta auditoría).
- **Archivos auditados:** `src/components/navigation-rail.css`, `src/behaviors/navigation-rail.js`, `preview/navigation-rail.html`.
- **Referencia:** `navigation.md` § accesibilidad (8 puntos) — orden de foco, 3:1 del indicador, target completo, icono relleno/semibold, texto 2×, landmarks, modal, forced-colors, nombre accesible.
- **Estado:** tercera pasada, sobre `3e3816b` (cadena `3ef4105` → `dde065d` → `3e3816b`).
- **Medición:** Chrome 158.0.8127.89 headless, 1280×900, DPR 1, `file://` con módulos ES. Teclado y ratón **reales** por CDP (`Input.dispatchKeyEvent` con `keyDown`+`text`, `Input.dispatchMouseEvent` con `mousePressed`/`mouseReleased`/`mouseWheel`); `forced-colors: active` por `Emulation.setEmulatedMedia`; 2× por `html { font-size: 32px }` (los tipos son `rem`, equivale al ajuste de fuente del usuario). Contraste calculado con los colores **resueltos** por `getComputedStyle`, componiendo alfa contra la cadena real de fondos (incluido el `::before` de la píldora). Guiones en `%TEMP%\opencode\*.ps1`.

## Veredicto

**Apto. Sin P1 y sin P2.** El modal se anuncia y se comporta como diálogo (`role="dialog"` + `aria-modal`, foco dentro al abrir, **toda** la página fuera del diálogo en `inert` hasta `body`, devolución al disparador), el anillo de foco es legible en `forced-colors` (21:1 sobre `Canvas`, ya no se solapa con la píldora), `Escape` devuelve el foco al menú, expandir no lo roba, la etiqueta accesible del consumidor se respeta, el badge sale del nombre y las flechas desde el menú entran por el extremo correcto. Quedan **tres P3, todos de la página de demostración o de documentación**, ninguno del comportamiento del componente. El 1.02:1 píldora/rail no es defecto del componente: es consecuencia de la paleta M3.

## Verificación de los arreglos

| Arreglo esperado | Medido (CDP real) | Estado |
|---|---|---|
| Anillo HC fuera de la píldora y ≥3:1 | expandido activo: `outline-offset: 0`, `CanvasText` (`#fff`), caja 260×64 = la del ítem; píldora empieza en `y 374` y el anillo acaba en `373` → sin solape; **21:1** contra `Canvas` | ✅ |
| Sin regresión del anillo normal | fuera de `forced-colors` el expandido conserva `outline-offset: -4px` | ✅ |
| Fondo aislado hasta `body` | al abrir, `[inert]` = `HEADER` + las 8 secciones + `H2`/`P`/`.shell` de `#modal` + `SCRIPT` (13 nodos); AX del destino de `#completo`: `ignored=true` | ✅ |
| Fondo liberado al cerrar | `[inert]` = solo el `NAV` cerrado; secciones y `body` libres; AX vuelve a `ignored=false`; foco en el `BUTTON` disparador; `overflow=""` | ✅ |
| Panel nunca dentro de un `inert` | `#rail-modal.closest('[inert]') === null`; `main.inert=false` (es ancestro, no hermano) | ✅ |
| `role="dialog"` sin markup | panel sintético sin `role` → `initNavigationRail` deja `role="dialog"` + `aria-modal="true"` (import dinámico del módulo) | ✅ |
| Menú del rail centrado responde | `#estrecho` «Rail elevado y centrado»: `Enter` → 96→260 px, `aria-expanded=true`, etiqueta «Contraer navegación», foco en el menú; `Escape` → 96 px, `aria-expanded=false` | ✅ |
| Resto de la tanda anterior | foco al disparador (Escape y scrim), trampa de 4 Tabs, `data-navigation-rail-label` fijo, `name='Explorar'` sin el «3», ↓/Home → primero y ↑/End → último, targets 96×64 y 260×64, 2× sin truncado | ✅ |

## P1

Ninguno.

## P2

Ninguno. El último (anillo del expandido activo en `forced-colors`, 1.46:1) queda en 21:1 al mover el anillo a `offset: 0`, donde solo linda con `Canvas`.

## Consecuencia de paleta (no defecto del componente)

El relleno del indicador (`secondary-container`) contra el contenedor (`surface-container`) mide **1.02:1** en claro (`#def9cd` sobre `#f5eaff`) y **1.15:1** en oscuro (`#1d2917` sobre `#1e162b`); con `--m3-navigation-rail-background: transparent`, 1.02 / 1.22. La separación tonal del esquema no llega al 3:1 que pide la guía para el relleno cuando se apaga el del rail.

Es un rasgo del **sistema de tokens**, no del CSS del rail: cualquier componente que ponga `secondary-container` sobre `surface-container` hereda el mismo par. Si se quiere cumplir el 3:1, el arreglo va en la generación de la paleta (subir el tono de `secondary-container` o bajar el de `surface-container`), no en `navigation-rail.css`. La selección sigue siendo perceptible por las otras dos señales, ambas por encima de 4.5:1: icono relleno 6.11 / 6.04 y etiqueta 700 en 5.67 / 8.91.

## P3 (solo demo / documentación)

1. **`aria-expanded` sin control en el demo estático.** `preview/navigation-rail.html:485`: el botón del rail «Expandido» declara `aria-expanded="true"` pero no lleva `data-navigation-rail-toggle` ni `aria-controls`, y `Enter` no cambia nada (es una variante ya servida expandida). Conviene quitar el `aria-expanded` del ejemplo estático o marcarlo como no interactivo.
2. **Doce `aria-current="page"` en la demo.** Uno por rail de demostración; en una página real solo uno tiene sentido. El contrato del componente sí es correcto (uno por rail) y el estado no depende del color.
3. **Etiqueta oculta sin red de seguridad.** Si el consumidor oculta `.m3-navigation-rail__label`, el nombre del destino queda vacío salvo que ponga `aria-label` (verificado: `name=''` sin él, `name='Inicio'` con él). El componente respeta el nombre del consumidor, pero no lo exige; falta una línea en el README.

## Evidencia por requisito

**1. Landmarks.** Los 12 rails son `<nav>` con `aria-label` único, sin `role` redundante; destinos `<a href>` reales (rol `link`), iconos `aria-hidden`. El botón de menú expone `aria-expanded` y etiqueta que cambia con el estado; en el modal se sincronizan los dos disparadores (externo con `aria-controls="rail-modal"` e interno). FAB: `"Crear"` sin duplicar el texto visible. El panel modal suma `role="dialog"` (marcado o automático) y `aria-modal="true"`.

**2. Foco y teclado.** Orden de documento al cargar; en `#menu`: `button` → FAB `"Crear"` → destino 1 → 2 → 3, inverso con `Shift+Tab`. Flechas con tope en los extremos, `Home`/`End`, `Enter` activa el enlace (`Space` no: es un `<a>`). Desde el menú: ↓/Home → primer destino, ↑/End → último. Expandir deja el foco en el menú; `Escape` lo devuelve al menú tanto desde el menú como desde un destino (`activeIsMenu=true`, `focusVisible=true`).

**3. Modal.** `role=dialog name='Navegación modal' ignored=false`; al abrir, foco en el primer destino, `html{overflow:hidden}`, scrim 0.32 y **13 nodos** en `inert` (todo lo que no es el camino al diálogo). Ciclo de 4 Tabs cerrado; `Escape` y scrim cierran, liberan el fondo, devuelven el foco al disparador externo antes de inertizar el panel; a los ~500 ms el panel queda `inert` + `aria-hidden` + `visibility:hidden`.

**4. Contraste (normal).** Etiqueta inactiva 5.53 / 7.60 (claro/oscuro); activa vertical 5.67 / 8.91; activa horizontal 6.11 / 6.04; iconos 5.53–6.11; con capa de estado (hover/foco/pulsado) 4.84–5.08 en claro; anillo 5.52 vs rail y 5.65 vs píldora (claro), 11.78 / 10.27 (oscuro). Todo ≥ 4.5:1 en texto y ≥ 3:1 en elementos no textuales; el caso más ajustado es 4.84 (texto de 12 px bajo capa de foco).

**5. Targets.** 96×64 collapsed, 79×64 `--narrow`, 260×64 expandido incluida la sangría de 16, con hit-test en los cuatro bordes y `false` fuera; menú 40 visual con target real de 48 (`.m3-icon-button::after`), 8 px de separación al FAB; primer destino a 44 px del borde superior.

**6. Texto 2×.** Ítem 64→80 (una línea) y →112 (dos líneas); etiqueta 24 px completa (`scrollWidth == clientWidth`), sin solape ni desbordamiento horizontal; en expandido la píldora se estira con el ítem (`inset-block` 4/4), así que el contenido no se sale.

**7. `forced-colors`.** Selección perceptible sin color —píldora `Highlight`, icono `HighlightText` (21:1), etiqueta 700, icono `FILL 1`—, capa de estado anulada y borde de 1 px `CanvasText` separando el rail del contenido. Foco: 21:1 en expandido (anillo sobre `Canvas`) y 14.37:1 en collapsed (anillo 2 px por fuera de la píldora).

**8. Nombre accesible.** `"Inicio"`, `"Explorar"`, `"Guardados"`, `"Crear"`, `"Expandir/Contraer navegación"`; la ligadura del icono no contamina y el badge ya está `aria-hidden` (`name='Explorar'`).

## Reproducir

```powershell
powershell -NoProfile -File "$env:TEMP\opencode\x-final.ps1"   # rol automático, anillo HC, menú centrado
powershell -NoProfile -File "$env:TEMP\opencode\y-inert.ps1"   # inventario de inert al abrir/cerrar
powershell -NoProfile -File "$env:TEMP\opencode\v-modal.ps1"   # modal: foco, scroll, trampa
powershell -NoProfile -File "$env:TEMP\opencode\w-fixes.ps1"   # Escape, flechas, label, badge
powershell -NoProfile -File "$env:TEMP\opencode\d-contrast.ps1" # contraste en 4 estados y 2 temas
powershell -NoProfile -File "$env:TEMP\opencode\f-text2x.ps1"  # 200 % de texto
```
