# Paridad con el Material 3 Design Kit

Campaña de contraste componente a componente contra el espejo local del kit
(`figma/material3`). Un agente implementa y un segundo agente adversario, con
potestad de reescribir, corrige sobre medición.

## Reglas de la campaña

- Alcance: los **37 componentes** del paquete. Solo **CSS y markup**; los
  behaviors se tocan únicamente si cambia el contrato del marcado.
- El kit es **referencia**, no dependencia: no se reemplazan los tokens del
  paquete. Si un token global se desvía, se anota en el informe; no se cambia
  aquí.
- Rama `feat/m3-kit-parity`, un commit por componente. Al terminar, un PR a
  `main` (encima de `feat/nav-rail-expressive`, que está pendiente de aprobación).
- Cada componente deja informe en `ds-reports/m3-kit-parity/<componente>.md`
  con: variantes del kit, diferencias encontradas, cambios, mediciones antes y
  después, y lo que se descarta con argumento.
- Verificación mínima por componente: consola limpia, sin desborde a 320,
  geometría medida con `tools/ds-probe.ps1` contra el servidor de la galería.

## Orden (páginas del kit)

| # | Página del kit | ID | Componentes del paquete | Estado |
|---|---|---|---|---|
| 1 | Badges | `55141:14167` | `badge` | pendiente |
| 2 | Buttons | `55141:14168` | `button`, `icon-button`, `fab`, `extended-fab`, `fab-menu`, `button-group`, `segmented-button`, `split-button` | pendiente |
| 3 | App bars | `55141:14169` | `app-bar` | pendiente |
| 4 | Sheets | `55141:14170` | `bottom-sheet`, `side-sheet` | pendiente |
| 5 | Cards | `55141:14171` | `card` | pendiente |
| 6 | Carousel | `55141:14172` | `carousel` | pendiente |
| 7 | Checkboxes | `55141:14173` | `checkbox` | pendiente |
| 8 | Chips | `55141:14174` | `chip` | pendiente |
| 9 | Date & time pickers | `55141:14175` | `date-picker`, `time-picker` | pendiente |
| 10 | Dialogs | `55141:14176` | `dialog` | pendiente |
| 11 | Dividers | `55141:14177` | `divider` | pendiente |
| 12 | Lists | `55141:14249` | `list` | pendiente |
| 13 | Menu | `55141:14250` | `menu` | pendiente |
| 14 | Navigation | `55141:14251` | `navigation-bar`, `navigation-drawer`, `navigation-rail` | pendiente |
| 15 | Loading & progress | `55141:14252` | `loading-indicator`, `progress` | pendiente |
| 16 | Radio button | `55141:14253` | `radio` | pendiente |
| 17 | Search | `55141:14254` | `search` | pendiente |
| 18 | Sliders | `55141:14255` | `slider` | pendiente |
| 19 | Snackbar | `55141:14256` | `snackbar` | pendiente |
| 20 | Switch | `55141:14257` | `switch` | pendiente |
| 21 | Tabs | `55141:14258` | `tabs` | pendiente |
| 22 | Text fields | `55141:14259` | `field` | pendiente |
| 23 | Tooltips | `55141:14261` | `tooltip` | pendiente |
| 24 | Toolbars | `58295:22726` | `toolbar` | pendiente |

`surface` no tiene página propia en el kit: se contrasta contra las superficies
de Sheets/Dialogs y las variables de elevación.

## Herramienta del kit

```powershell
$n = "C:\Program Files\nodejs\node.exe"
$f = "figma\figma-local.mjs"

& $n $f tree <page-id> 2        # secciones y conjuntos de componentes
& $n $f node <node-id>          # JSON completo: variantes, tamaños, rellenos
& $n $f var "surface container"  # variable con sus 33 modos
& $n $f img <node-id>           # imagen asociada
```

Los `COMPONENT_SET` traen `componentPropertyDefinitions` con la matriz de
variantes (`State`, `Size`, `Shape`…), así que la paridad se puede medir, no
adivinar.
