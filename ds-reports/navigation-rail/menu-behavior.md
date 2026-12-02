# Navigation rail — glifo y etiqueta: verificación de `2bd3a77`

**Veredicto: PASA.** **0 × P1, 0 × P2, 1 × P3.**

Los cinco disparadores muestran **un solo glifo** en ambos estados y el resultado ya **no
depende del orden de las hojas**: la regla base subió a 0,3,0 y la de estado a 0,4,0, por
encima de `.m3-icon-button .m3-icon` (0,2,0). Verificado también con `icon-button.css`
cargado al final. La etiqueta inicial del menú interno del modal es «Expandir navegación»
con `aria-expanded="false"`, coherente sin JS. El único P3 que queda es el estado interno
del behavior cuando la clase se muta por fuera.

---

## 1. Snapshot verificado

| Dato | Valor |
|---|---|
| Commit | `2bd3a77` (`fix(navigation-rail): glifo del menu con especificidad independiente del orden`) |
| Copia inmutable | `ds-reports/navigation-rail/audit/snapshot-2bd3a77/` (`git archive 2bd3a77`) |
| Medidas | `rail-icon-scope-v3-2bd3a77.json` |
| Driver | `rail-icon-scope-v3.mjs` (incluye `__revorder` para invertir el orden) |

SHA-256 del snapshot (extraído con `git archive`):

| Archivo | SHA-256 |
|---|---|
| `src/behaviors/navigation-rail.js` | `D4141A7E507C84406EE4653E5C865F153CB3037B5768CDB410144621A3EC7966` |
| `src/behaviors/navigation-rail.d.ts` | `6410A8FC7F0D0ED09D450B734A90893C30364763C6F2C2CA18D12FA64FFE4947` |
| `src/components/navigation-rail.css` | `8E884D94F14D201314E9AA0D7C53B83C13CBEEC14BAFFD04C914A76D7A005894` |
| `preview/navigation-rail.html` | `C0B98DD46D49D23E6B738B69623512F9BBF57EDBEFC3E0032221DF49AC93D179` |

> Árbol limpio al medir. Reglas en `navigation-rail.css:154-167`. **No se modificó el
> repositorio.**

## 2. Especificidad y orden de hojas

| Regla | Selector | Especificidad |
|---|---|---|
| Base (oculta contraer) | `[data-navigation-rail-toggle] .m3-icon.m3-navigation-rail__menu-icon--collapse` | **0,3,0** |
| Expandido (oculta expandir) | `[data-navigation-rail-toggle][aria-expanded="true"] .m3-icon.m3-navigation-rail__menu-icon--expand` | **0,4,0** |
| Expandido (muestra contraer) | `[data-navigation-rail-toggle][aria-expanded="true"] .m3-icon.m3-navigation-rail__menu-icon--collapse` | **0,4,0** |
| Icon-button | `.m3-icon-button .m3-icon { display:block }` | 0,2,0 |

Las tres reglas del glifo ganan por especificidad, no por posición en la cascada. La prueba
de orden invertido carga `icon-button.css` **después** de `navigation-rail.css` y el
resultado es el mismo.

## 3. Glifo único en los cinco disparadores

Medido con `getComputedStyle(...).display` span a span, con clic y teclado reales.

| Disparador | Estado | Orden normal | Orden invertido |
|---|---|---|---|
| Rail `#menu` | colapsado | **1** · `menu` | **1** · `menu` |
| Rail `#menu` | expandido | **1** · `menu_open` | **1** · `menu_open` |
| Rail `#menu` | colapsado de nuevo | **1** · `menu` | **1** · `menu` |
| Rail `#expandido` | expandido | **1** · `menu_open` | — |
| Rail `#expandido` | colapsado (Escape) | **1** · `menu` | — |
| Rail `#expandido` | reabierto | **1** · `menu_open` | — |
| Rail elevado | colapsado / expandido / colapsado | **1** · `menu` / `menu_open` / `menu` | — |
| Modal, menú interno | cerrado / abierto / tras cerrar | **1** · `menu` / `menu_open` / `menu` | **1** · `menu_open` (abierto) |
| Modal, disparador externo | cerrado | **1** · `menu` | **1** · `menu` |
| Modal, disparador externo | abierto | **1** · `menu_open` | **1** · `menu_open` |
| Modal, disparador externo | tras cerrar | **1** · `menu` | — |

En todos los casos hay **2 spans en el DOM** y **1 visible**.

## 4. Etiqueta inicial sin JS

| Disparador | `aria-expanded` | `aria-label` | Glifo |
|---|---|---|---|
| `#expandido` | true | Contraer navegación | `menu_open` |
| `#menu` | false | Expandir navegación | `menu` |
| Rail elevado | false | Expandir navegación | `menu` |
| Modal, menú interno | false | **Expandir navegación** | `menu` |
| Modal, disparador externo | false | Expandir navegación | `menu` |

El menú interno del modal ya no dice «Contraer» estando cerrado. Coherente con
`[aria-expanded]` y con el glifo; el behavior lo mantiene al abrir/cerrar.

## 5. Sin regresión

- `initNavigationRails(fragment)` devuelve solo los dos rails del fragmento; el de fuera
  conserva `aria-expanded="false"` y el clic no lo expande.
- `initNavigationRails(containerA)` devuelve solo `["Elemento A"]`; B no se inicializa.
- `Escape` desde un destino contrae y deja el foco en el `BUTTON` del menú.
- `data-navigation-rail-label="Menú fijo"` se mantiene en inicial, expandido y contraído.
- Sin errores de consola.

## 6. P3

- **P3-1 · Estado interno obsoleto al mutar la clase por fuera.** Añadir
  `m3-navigation-rail--expanded` a mano no actualiza `expanded` ni `aria-expanded`; el
  behavior no observa mutaciones de clase. Es una consecuencia del diseño «la clase es el
  estado» conviviendo con un controlador con estado propio; no afecta al uso normal.

## 7. Reproducción

```powershell
git -C design-system archive --format=tar -o ds-2bd3a77.tar 2bd3a77
tar -xf ds-2bd3a77.tar -C ds-reports/navigation-rail/audit/snapshot-2bd3a77
& "C:\Program Files\nodejs\node.exe" `
  ds-reports/navigation-rail/audit/rail-icon-scope-v3.mjs `
  ds-reports/navigation-rail/audit/snapshot-2bd3a77 `
  ds-reports/navigation-rail/audit/rail-icon-scope-v3-2bd3a77.json
# __revorder/ sirve el preview con icon-button.css al final
```
