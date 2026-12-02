# Auditoría: modificadores de contenedor del Navigation rail

**Rama:** `feat/nav-rail-expressive` · **Commit auditado:** `4bc277b` · **Blob CSS:** `de50ad3` (`src/components/navigation-rail.css`)
**Preview:** `preview/navigation-rail.html` · **Fecha:** 2026-12-02 · **Viewport:** 1280 × 900

> La rama se movió dos veces durante la auditoría (`d8c20f8` → `b2945d8`, reescritura del
> header/FAB/modal a las 13:45; luego `4bc277b`, tinta del activo expandido y preview a 320).
> Las cifras se midieron con `de50ad3` (LTR, `probe-ltr-4bc277b/` y `probe-ltr/`, idénticas
> entre sí) y con el blob anterior `9190ae9` en RTL (`probe-rtl/`); `4bc277b` no toca ninguna
> regla de `--narrow`, `--divided`, `--elevated`, `--center` ni del header. En `d8c20f8` el
> header era `position: absolute` y los números habrían sido otros.

## Veredicto

**NO APTO — 1 P1.**

`--narrow`, `--divided` y `--elevated` cumplen su contrato geométrico con exactitud de sub-píxel.
`--center` sí centra los destinos, pero **arrastra el header (menú y FAB) al centro del rail**,
en contra de M3 y del comentario del propio CSS («el header va en absoluto», líneas 112–113).
El P1 es de comportamiento, no de caja: el rail no se desborda ni recorta nada.

## Cómo se midió

```powershell
# LTR y RTL (fixtures aislados + rails reales de la preview)
.\tools\ds-probe.ps1 -Page preview/navigation-rail.html -Local -Mode json `
  -Eval ds-reports\navigation-rail\probes\core.js-ltr.js -Repo design-system
.\tools\ds-probe.ps1 -Page preview/navigation-rail.html -Local -Mode json `
  -Eval ds-reports\navigation-rail\probes\core.js-rtl.js -Repo design-system

# forced-colors no se puede activar desde la página: Emulation.setEmulatedMedia por CDP
node ds-reports\navigation-rail\probes\forced.js
```

`core.js-rtl.js` = `document.documentElement.setAttribute('dir','rtl')` + el mismo probe.
Fixtures: `position: fixed; visibility: hidden`, 340 de ancho, 544 de alto salvo donde se indique.
JSON crudos: `probe-ltr-4bc277b/`, `probe-ltr/` y `probe-rtl/`.

## 1. `--narrow` — CUMPLE

| Criterio | Medido LTR | Medido RTL |
|---|---|---|
| Ancho exacto | **80 px** (`box-sizing: border-box`) | 80 px |
| Píldora | **56 × 32**, 12 / 12 por lado, `centerOffset` **0** | 12 / 12, offset 0 |
| Etiqueta | `max-inline-size: 100%`, ancho real *fit-content* (34,8 «Inicio»; 49,48 «Explorar»), 1 línea | igual (centrada) |
| Etiqueta larga | «Internacionalización» → **80 × 32, 2 líneas**, `scrollWidth − clientWidth = 0` | igual |
| Solape icono/píldora | **0 px²** en todos los casos | 0 |
| Desborde | `scrollWidth − clientWidth = 0` en rail e ítem | 0 |
| Primer destino | 44 (sin header) / 60 (con header de 56) | igual |

La etiqueta **no** mide 80 de ancho: es *fit-content* con tope de 80. Es lo correcto; solo
llega a 80 cuando la palabra envuelve.

Header en `--narrow`: menú 40 con 20/20; menú + FAB → header 120, FAB 56 con **12/12**, sin
desbordar (120 = 8+40+8+8+56+8). El FAB y el menú no chocan porque el header es columna.

## 2. `--divided` — CUMPLE

| Criterio | LTR | RTL (`dir="rtl"`) |
|---|---|---|
| Borde de contenido | `border-right: 1px` | `border-left: 1px` |
| Color | `rgb(190, 169, 218)` = `--md-sys-color-outline-variant` | idéntico |
| Ancho del rail | **96 / 80 exactos** (el borde no suma) | 96 / 80 |
| Caja de contenido | 95 / 79 (el 1 px entra en el border-box) | 95 / 79 |

## 3. `--elevated` — CUMPLE

- `box-shadow: rgba(0,0,0,.3) 0 1px 2px, rgba(0,0,0,.15) 0 1px 3px 1px` = **`--md-sys-elevation-level-1`** exacto (no `none`).
- **No desplaza el layout**: rail 96, destinos en 44 / 112 / 180, píldora 56 × 32 con 20/20 — idéntico al colapsado sin modificador.
- **forced-colors** (medido con emulación real): `box-shadow` computa **`none`** y el rail recibe `border-inline-end: 1px solid CanvasText` (regla 571–574). El contrato se cumple: sin sombra y con borde.

## 4. `--center` — NO CUMPLE (P1)

Los destinos se centran bien; **el header se centra con ellos**.

| Caso | Rail | Header (menú) | Destinos |
|---|---|---|---|
| `--center` sin header, 544 | 544 | — | 194–394 (150 arriba / 150 abajo) |
| `--center` + header, 544 | 544 | **142–198** (top 142) | 202–402 |
| `--center` + header + 5 destinos | 544 | **74–130** | 134–470 |
| `--center` + header + FAB (header 120) | 544 | **110–230** | 234–434 |
| `--center` + header, caja 160 | 260 (crece) | 0–56 (sin aire, coincide por accidente) | 60–260, sin recorte |

Evidencia visual: `center-header.png` (rail de 360 → header a **49** en vez de 0).
Con `justify-content: center` y el header en flujo (`flex: none`, línea 129), el header es un
hijo más y se reparte el aire como los destinos. En la caja corta no se nota porque no hay aire.

## 5. Combinaciones

| Combinación | Resultado |
|---|---|
| `--narrow --divided` | Ancho 80 exacto ✓; píldora 11,5 / 12,5 (offset −0,5) · ver P3-1 |
| `--expanded --elevated` | 260, píldora 228 × 56 con 16/16, sombra L1, destinos 62–266: geometría intacta ✓ |
| `--center` + header | **falla** (P1) |
| `--narrow` + header + FAB | 80, FAB 56 con 12/12, sin desborde ✓ |
| `--center` + caja corta | rail crece a 260 en caja de 160, `clippedBelow: false`, `overflowY = 0` ✓ |

## Hallazgos

### P1 — `--center` mueve el menú y el FAB al centro
`navigation-rail.css:114-116` centra **todos** los hijos del flex. El header dejó de ser
absoluto en este mismo bloque de trabajo (`127-135`: `display: flex; flex: none`), así que se
centra junto a los destinos: menú a 142 de 544, a 49 de 360, a 110 con FAB. M3 pide menú y FAB
siempre arriba y el comentario `112-113` afirma lo contrario de lo que hace el código:
comentario obsoleto que oculta la regresión. Afecta también a `--expanded --center`.
*Dirección de arreglo (no aplicada):* sacar el header del reparto (`position: absolute` en la
franja superior, o `margin-block-end: auto` en el header dentro de `--center`).

### P2 — La preview no ejerce los modificadores y esconde el P1
En `navigation-rail.html` solo hay dos rails con modificadores (líneas 589 y 610):
`--narrow --divided` y `--elevated --center`. El de `--center` mide 176 = 44 + 2 × 64 + 4 →
**aire 0/0**, así que `justify-content: center` no tiene nada que repartir y el demo se ve igual
que alineado arriba. No hay demo de `--narrow`, `--divided` ni `--elevated` por separado, ni de
`--center` + header (el caso roto), ni de forced-colors.

### P3 — Desviaciones de sub-píxel con `--divided`
El borde consume 1 px dentro del border-box: ítem 95/79, píldora 19,5/20,5 (offset −0,5; en RTL
espeja a 20,5/19,5), menú 19,5/20,5 y FAB 19,5/20,5. Ancho total correcto y borde en el lado
correcto; es solo el centrado óptico. Si se quiere 12/12 exacto, el divisor tendría que ir fuera
del ancho (`outline`/`box-shadow` inset) o compensarse.

### P3 — `--center` sin header deja el grupo 22 px por debajo del centro
Con 544 y 3 destinos, el grupo va de 194 a 394: 150/150 de aire dentro de la caja de contenido,
pero **+22** respecto al centro geométrico del rail, porque el `padding-block-start: 44` se
descuenta antes de centrar. Es coherente con «centrar en el alto disponible», pero conviene
saberlo: no es el centro del contenedor.

### P3 — forced-colors depende del UA, no del autor
La sombra desaparece porque Chromium fuerza `box-shadow: none` en forced-colors; no hay regla
propia en el bloque 562–620. El borde sí es explícito. Además, en forced-colors **todos** los
rails reciben el borde de 1 px: `--divided` deja de distinguirse y el contenido baja a 95/79
(hereda el P3-1). Un `box-shadow: none` explícito en `--elevated` dentro del bloque haría el
contrato independiente del navegador.

### P3 — Con header, el TopSpace deja de ser 44
Con solo menú, el header mide 56 (8 + 40 + 8) y el primer destino arranca en **60**; con menú +
FAB, en **124**. Está documentado en 118–122 («esa franja es el propio header y crece»), pero el
`TopSpace 44` de M3 solo se cumple sin header.

### P3 — Etiqueta sin aire lateral en 80
La etiqueta ocupa exactamente el ancho disponible (79 con divisor): sin `padding-inline`, una
palabra envuelta a dos líneas llega al borde del divisor. No hay solape ni recorte; es holgura
óptica.

## Lo que sí está intacto

- Colapsado sin modificadores: **96 de ancho, primer destino a 44, separación 4**, píldora 56 × 32 con 20/20 y etiqueta centrada. Igual en LTR y RTL.
- Sin desborde horizontal en ningún caso (`scrollWidth − clientWidth = 0`) y sin recorte vertical en caja corta.
- Todo el divisor y el centrado usan propiedades lógicas: el espejo RTL es exacto (borde a la izquierda, offsets invertidos, FAB/menú a la derecha en expandido).

## Anexos

- `probe-ltr-4bc277b/navigation-rail.json` (estado final), `probe-ltr/`, `probe-rtl/` — medidas crudas.
- `modificadores-ltr.png`, `modificadores-rtl.png` — sección «Estrecho y modificadores».
- `center-header.png` — evidencia del P1 (`--center` con y sin header).
- `forced-colors.png` — rail con forced-colors emulado.
- `probes/` — scripts usados (`core.js`, variantes LTR/RTL, `forced.js`, `shot.js`, `center-evidence.js`).
