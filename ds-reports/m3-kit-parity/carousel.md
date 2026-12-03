# Carousel — paridad con el Material 3 Design Kit

**Veredicto: paridad alta, con dos bloques nuevos.** El paquete ya acertaba en lo
barato: radio **28**, gap **8** y padding **8/16** del scroller, `surface-container`
en la tarjeta, `surface` en el contenedor, scroll-snap nativo y el velo de texto.
Lo que no cuadraba era la **retícula**: el kit fija tarjetas de **204 de alto** y
anchos de **188 / 120 / 56** en multi-browse, **316** en hero, **252** en hero
centrado, **154** en uncontained y **362 / 271 / 204 / 153 / 116** en
multi-relación de aspecto; el paquete usaba porcentajes con topes de 360/220/48 y
alturas distintas por layout (220 / 280 / 240 / 180). Faltaban, además, **tres
disposiciones** (hero centrado, multi-relación de aspecto y pantalla completa) y la
zona de texto iba a 12 con 2 de hueco donde el kit publica **16** y **4**, con
`label-small` (11/16) en vez de `label-medium` (12/16).

Se alinean los anchos y el alto, se añaden las tres disposiciones y los controles
anterior/siguiente, y se corrige el bloque de texto. El snap, los puntos, los
estados, el alto contraste y el movimiento reducido se conservan tal cual.

Fecha: 2026-12-02 · Rama `feat/m3-kit-parity` · Base `dcea62d`, árbol limpio.
Fuente: espejo `figma/material3` — página **Carousel** (`55141:14172`), sets
**Carousel** (`53912:27480`, 10 variantes = 5 `Layout` × 2 `Context`) y
**Carousel - Full screen** (`54577:26060`, 1 variante), más el frame **Building
blocks** (`58973:3157`) con las seis tarjetas canónicas. Consultas con
`figma-local.mjs` (`tree`, `node`) leyendo `layoutMode`, `padding`, `itemSpacing`,
`cornerRadius`, `clipsContent`, `fills`, `gradientStops` y `style` de los textos.
Medición: `tools/ds-probe.ps1` (Chrome local) con
`tools/probes/carousel-kit.js` y `carousel-412.js` (clona cada disposición en una
caja de 412 para reproducir la fila móvil del kit), `carousel-overflow.js` y
`tools/cdp-states.js` con `carousel-a11y.js` (pseudo-clases reales, alto
contraste, puntero grueso y árbol de accesibilidad). Los probes viven en
`C:\...\Proyecto predeterminado\tools`, fuera del repositorio del paquete, así que
no entran en el commit.

## 1. Matriz del kit

| Elemento | Nodo | Tamaño | Notas |
|---|---|---|---|
| `Carousel` | `53912:27480` | 1120 × 1405 | 5 `Layout` × 2 `Context`; el lienzo móvil mide **412 × 221** y el de tableta **600 × 220** |
| `Context=Mobile, Layout=Hero` | `54490:25276` | 412 × 221 | Fila **316 + 56** con gap 8 y padding 16: 380 de contenido |
| `Context=Mobile, Layout=Center-aligned hero` | `53912:27497` | 412 × 221 | **56 + 252 + 56**: el centro mide 380 − 2 × (56 + 8) |
| `Context=Mobile, Layout=Multi-browse` | `53912:27490` | 412 × 221 | **188 + 120 + 56** + 2 × 8 = 380 |
| `Context=Mobile, Layout=Uncontained` | `54577:26035` | 412 × 221 | **154 + 154 + 72**; solo padding inicial, el borde corta la tercera |
| `Context=Mobile, Layout=Multi-aspect ratio` | `58973:3142` | 412 × 220 | **362, 271, 204, 153, 116**, todos de 204 de alto |
| `Context=Tablet, Layout=Uncontained` | `54577:25998` | 600 × 220 | 163 + 163 + 163 + 72; 585 de fila con el padding inicial |
| Full screen | `54577:26118` | 412 × **892** | Una tarjeta a sangre, sin padding de scroller, radio 28 |
| Tarjeta (cualquiera) | p. ej. `58975:3573` | w × **204/205** | `cornerRadius` **28**, fondo `surface-container` (`#ECE6F0`), `clipsContent` |
| `Content` (texto) | `58973:3160` | w × 204 | **padding 16** los cuatro lados, `itemSpacing` **4**, alineado abajo (`primaryAxisAlignItems: MAX`) |
| `Label` | `58973:3161` | auto | Roboto **16/24**, peso **500**, tracking 0,15 → `title-medium` |
| `Supporting-text` | `58973:3162` | auto | Roboto **11/16**, peso **500**, tracking 0,5 → `label-small` |
| Velo | `58973:3160` | w × 204 | Gradiente lineal **transparente → negro al 50 %**, `blendMode: MULTIPLY`, de arriba abajo |
| Scroller | los cinco `COMPONENT` | — | `layoutMode: HORIZONTAL`, `overflow` implícito, `itemSpacing` **8**, padding **8 / 16**, `clipsContent: true` |

### Anchos canónicos (`Building blocks`, `58973:3157`)

Las seis tarjetas del frame miden **204 de alto** y comparten radio 28; solo cambia
el ancho. Eso fija la relación de aspecto de cada disposición:

| Tarjeta | Ancho | Proporción | Uso |
|---|---|---|---|
| General item | 316 | 1,55:1 | Hero y hero centrado |
| Multi-ratio 16:9 | 362 | 1,78:1 | Multi-relación |
| Multi-ratio 4:3 | 271 | 1,33:1 | Multi-relación |
| Multi-ratio 1:1 | 204 | 1:1 | Multi-relación |
| Multi-ratio 3:4 | 153 | 0,75:1 | Multi-relación |
| Multi-ratio 9:16 | 116 | 0,57:1 | Multi-relación |

**El set de tableta está roto en la fuente**: `Hero` (`54577:25956`),
`Center-aligned hero` (`54577:25914`) y `Multi-browse` (`53912:27481`) son la
misma fila de cuatro tarjetas **184 / 184 / 120 / 56**, con instancias distintas
pero idénticas en tamaño. Es una copia del autor del kit, no una regla: la paridad
se toma de las filas móviles, que sí están diferenciadas, y del ancho de tableta
solo la uncontained (163), que no tiene equivalente móvil exacto.

### Indicadores

El kit **no modela indicadores** para el carrusel: ni el set ni la página tienen
puntos, barras o flechas (las únicas elipses de 4 px del archivo son de
`navigation bar` y `tabs`). Los puntos y las flechas del paquete son una extensión
propia y se mantienen; los controles nuevo/siguiente son la otra mitad de esa
extensión. Ver §6.6.

## 2. Anatomía del kit, en dp

```
412 de lienzo
 16  padding inicial del scroller
     [tarjeta: 204 de alto, radio 28]
 8   hueco entre tarjetas
     [siguiente tarjeta, recortada por el scroller]
 8   padding vertical
     texto: 16 de padding los cuatro lados
            16/24 Label (500)
            4 de hueco
            11/16 Supporting (500)
```

En multi-browse móvil las tres tarjetas son **188 + 120 + 56**: la pequeña no es
una tarjeta baja, es la misma tarjeta de 204 con solo 56 de ancho visible. El kit
la dibuja con texto porque es contenido de muestra; el paquete la deja en imagen.

## 3. Diferencias encontradas

| Medida | Kit | Antes | Después |
|---|---|---|---|
| Alto de tarjeta | 204 en las seis | 220 base; 280 hero; 240 uncontained; **180 la pequeña** | **204** en todas ª |
| Multi-browse · grande | 188 (49,47 % de 380) | 52 % con tope 360 | `min(49,47 %, 188)` ✔ |
| Multi-browse · mediano | 120 (31,58 %) | 34 % con tope 220 | `max(96, min(31,58 %, 120))` ✔ |
| Multi-browse · pequeño | **56** | 48 | **56** ✔ |
| Multi-browse a 1280 | 188 (más tarjetas) | 360 | **188**, entran cinco ✔ |
| Hero | 316 (83,16 %) + asomo 56 | 80 % con tope 560 | `83,16 %` sin tope ✔ |
| Hero centrado | 252 (66,3 %) + 56 por lado | **no existe** | `--center-aligned-hero` ✔ |
| Uncontained | 154 móvil / 163 tableta | 62 % con tope 360 | `max(120, min(38,9 %, 163))` ✔ |
| Multi-relación | 362 / 271 / 204 / 153 / 116 | **no existe** | `--multi-aspect` + `--16-9`…`--9-16` ✔ |
| Pantalla completa | 412 × 892, sin padding | **no existe** | `--full-screen` ✔ |
| Gap del scroller | 8 | 8 | idem ✔ |
| Padding del scroller | 8 / 16 | 8 / 16 | idem ✔ |
| Uncontained · padding final | 0 | 0 | idem ✔ |
| Radio | 28 | 28 | idem ✔ |
| Padding del texto | **16** los cuatro lados | 12 | 16 ✔ |
| Hueco título → etiqueta | **4** | 2 | 4 ✔ |
| Título | 16/24, peso 500 | 16/24, 500 | idem ✔ |
| Etiqueta | **11/16**, 500 (`label-small`) | 12/16, 500 (`label-medium`) | 11/16 ✔ |
| Color de la etiqueta | mismo que el título (blanco) | `on-surface-variant` | `on-surface` ✔ |
| Fondo de tarjeta | `surface-container` | idem | idem ✔ |
| Contenedor | `surface` | idem | idem ✔ |
| Velo | negro 50 % a toda la tarjeta | `surface` opaco abajo (banda) | se conserva (§6.1) |
| Texto sobre el velo | blanco | `on-surface` | idem (rol equivalente) |
| Indicadores | no modelados | puntos propios | idem (§6.6) |
| Controles ± | no modelados | no existían | enlaces ancla de 48 (§6.6) |
| Tarjeta mediana · texto | texto en todas | título oculto **siempre** | visible desde 360 de ancho (§6.4) |

ª El consumidor puede subirlo por elemento con `--m3-carousel-item-block-size`; el
preview usa 320 en hero y 260/180/220/320 en la sección de alturas para demostrar
que el token manda.

## 4. Cambios

### `src/components/carousel.css`

1. **Tokens de geometría**: `--m3-carousel-item-block-size: 204px` (nuevo, era 220
   con overrides por layout), `--m3-carousel-content-inset: 16px`,
   `--m3-carousel-content-gap: 4px`, `--m3-carousel-center-peek` y
   `--m3-carousel-item-ratio`. Los topes existentes cambian de valor y de sentido:
   `--large-max: 188px`, `--medium-max: 120px`, `--uncontained-max: 163px`,
   `--hero-max: none` (el kit no topa el hero), `--small-size: 56px`.
2. **Anchos**: cada variante usa `min(proporción, ancho del kit)`. La proporción
   reproduce la fila móvil en 380 de contenido y el tope evita tarjetas gigantes:
   al crecer el contenedor entran más tarjetas, que es lo que hace la fila de
   tableta del kit (`184 + 184 + 120 + 56` en 568).
3. **`--center-aligned-hero`**: `calc(100% − 2 × (asomo + gap))` con espaciadores
   `::before`/`::after` del ancho del asomo, `scroll-snap-align: center` y
   `scroll-snap-stop: always`. Los espaciadores son lo único que permite centrar la
   primera y la última tarjeta en un scroller.
4. **`--multi-aspect`**: seis clases de proporción (`__item--16-9`, `--4-3`,
   `--1-1`, `--3-4`, `--9-16`) sobre un token `--m3-carousel-item-ratio`. El alto
   se fija en el elemento (204) y el ancho sale de `calc(alto × proporción)`, así
   que las cinco tarjetas salen 362 / 272 / 204 / 153 / 115.
5. **`--full-screen`**: alto del componente por
   `--m3-carousel-full-screen-block-size` (100dvh por defecto), scroller a 100 %
   sin padding, una tarjeta al 100 % y `scroll-snap-stop: always`.
6. **Zona de texto**: padding 16 y gap 4; la etiqueta pasa a `label-small` y a
   `on-surface`, como el `Supporting-text` del kit (mismo color que el título).
7. **Controles** (`__controls`, `__control`): 48 × 48 de target, caja visible de 40
   con `::before` al 8/10 %, glifo de 24, anillo de foco de 3 a −3 y estado
   deshabilitado al 38 %. Se pueden usar como `<a>` (por defecto, sin JS) o como
   `<button>` (el reset de botón está puesto).
8. **Mediana**: conserva el título desde 104 de ancho de tarjeta (120 desde 360 de
   carrusel); por debajo se recorta con el mismo patrón accesible que la pequeña.
   Va con `container-type: inline-size` en `.m3-carousel__item--medium` y una
   `@container`: la decisión depende del ancho real de la caja, no de la ventana.
   El contenedor **no** puede vivir en `.m3-carousel` (ver §9.1).
9. Los bloques de movimiento reducido y alto contraste incorporan los controles.

### `preview/carousel.html`

- Los once carruseles pasan a `role="region"` + `aria-roledescription="carrusel"` +
  `aria-label`; el nombre se mueve del `<ul>` a la región y la lista se queda con
  `role="list"` sin nombre duplicado.
- Tres secciones nuevas: **Hero centrado** (marco de 412, cinco tarjetas y puntos),
  **Multi-relación de aspecto** (las cinco proporciones del kit) y **Pantalla
  completa** (420 de alto, controles en la barra del marco).
- El hero estrena los **controles anterior/siguiente** en la barra y sube el alto a
  320 porque la página mide 1280; el resto de secciones conservan su composición.
- La sección de alturas pasa el token al `<li>` (es donde lo lee la
  multi-relación) y las notas finales explican lo que el kit no modela.

## 5. Verificación

```powershell
.\tools\ds-probe.ps1 -Page preview/carousel.html -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\carousel-kit.js
.\tools\ds-probe.ps1 -Page preview/carousel.html -Width 1280 -Height 900 -Mode json -Local -Eval tools\probes\carousel-412.js
.\tools\ds-probe.ps1 -Page preview/carousel.html -Width 320 -Height 800 -Mode json -Local
.\tools\ds-probe.ps1 -Page preview/carousel.html -Width 320 -Height 800 -Mode json -Local -Eval tools\probes\carousel-overflow.js
& "C:\Program Files\nodejs\node.exe" tools\css-audit.js (Resolve-Path design-system).Path
& "C:\Program Files\nodejs\node.exe" tools\motion-audit.js (Resolve-Path design-system).Path
```

- **Consola**: `[]` en 1280 × 900, en 412 × 3000 y en 320 × 800.
- **Desborde**: `docOverflowX 0` en las tres anchuras. En 320 las once cajas miden
  270 (el ancho útil de la página), ninguna recorta en vertical
  (`scrollHeight == clientHeight`) y ningún contenido se sale de su tarjeta. Los
  elementos «fuera» son los del scroller horizontal, que es su diseño.
  `preview/card.html` a 320 sigue en `overflow 0` (probado con `overflow-320.js`).
- **css-audit**: 42 archivos, **580 → 584** definidas y **557 → 561** usadas, 0
  problemas. Las cuatro nuevas son `--m3-carousel-content-gap`,
  `--m3-carousel-center-peek`, `--m3-carousel-item-ratio` y
  `--m3-carousel-full-screen-block-size`; el resto de tokens ya existían y solo
  cambian de valor o de sitio (`--content-inset` sube al bloque del componente).
- **motion-audit**: 37 archivos, P1 0 · P2 6 · P3 4, idéntico a la base;
  `carousel.css` no aparece en ningún aviso.

### Fila del kit reproducida en 412 (`carousel-412.js`)

Clonando cada disposición dentro de una caja de 412 × auto:

| Disposición | Contenido | Anchos medidos | Alto |
|---|---|---|---|
| Multi-browse | 380 | **188 · 120 · 56** | 204 |
| Hero | 380 | **316** (+ asomo 56) | 204 ª |
| Hero centrado | 380 | **252** (+ 56 + 56) | 204 |
| Uncontained | 396 | **154** | 204 |
| Multi-relación | 380 | **362,7 · 272 · 204 · 153 · 114,8** | 204 |

ª El clon hereda el alto de 320 del preview; con el token por defecto son 204.

Las cinco filas coinciden con el kit (±1 px por el redondeo del propio kit: 362,6
frente a 362, 114,8 frente a 116). Gap 8 y padding 8/16 en las cinco, salvo el
padding final 0 de uncontained.

### 1280 × 900

| Escenario | Caja del scroller | Tarjetas | Notas |
|---|---|---|---|
| Multi-browse | 1078 · contenido 1046 | **188 / 120 / 56** × 204 | cinco y media a la vista; antes 360/220/48×180 |
| Hero | 1078 | **870** × 320 | 83,16 % con asomo de 168; alto 320 por la demo |
| Hero centrado | 410 (marco 412) | **250,6** × 204 | centrada en el scroller (306 = 101 + 205), asomo 56 por lado |
| Uncontained | 1078 · contenido 1062 | **163** × 204 | 163 es el ancho de tableta del kit |
| Multi-relación | 1078 | **362,7 / 272 / 204 / 153 / 114,8** | altos 204 |
| Pantalla completa | 1078 | **1078 × 420** | padding 0, radio 28 |
| Alturas mixtas | 1078 | 188 / 120 / 56 | altos 260 / 180 / 220 / 320, los del consumidor |

En todas: radio **28**, `padding` del enlace **16**, contenido **32 / 16 / 16** con
gap **4**, título **16/24 peso 500**, etiqueta **11/16 peso 500** y el mismo color
(`rgb(239, 224, 255)` en oscuro, `rgb(58, 43, 83)` en claro).

### 320 × 800

| Escenario | Tarjeta | Notas |
|---|---|---|
| Multi-browse | **117,7 / 96 / 56** × 204 | el mediano conserva 96 y pierde el título |
| Hero | **197,9** × 320 | 83,16 % de 238 |
| Hero centrado | **151,8** × 204 | asomo 35,08 en vez de 56 (14,74 % del contenido) |
| Uncontained | **120** × 204 | mínimo de legibilidad; el 38,9 % daría 98,8 |
| Multi-relación | 362,7 / 272 / 204 / 153 / 114,8 | la ancha se recorta contra el scroller, como en el kit |
| Pantalla completa | **270 × 420** | sin padding |

### Estados y accesibilidad (`cdp-states.js`, pseudo-clases reales)

| Elemento | Reposo | Hover | Pulsado | Foco visible |
|---|---|---|---|---|
| Control ± | capa 0 | capa **0,08** | capa **0,10** | anillo **3 px / −3** + capa 0,10 |
| Tarjeta | capa 0 | capa **0,08** | capa 0,10 + escala 0,978 | anillo 3 px / −3 + capa 0,10 |

- **Región**: `role=region`, `aria-roledescription=carrusel`, nombre «Estrenos de
  la semana». La lista expone `role=list` y el enlace
  `link` «La costa lejana Drama · 1 h 48 min», `focusable: true`.
- **Controles**: cuatro, 48 × 48, con nombre («Anterior: Cartas del sur»,
  «Siguiente: Bajo el agua clara»…) e icono de Material Symbols.
- **Teclado**: 10 enfocables y 10 tabulables en el hero (2 controles, 5 tarjetas, 5
  puntos); el `focusin` del behavior sigue centrando la tarjeta enfocada y el snap
  la alinea.
- **Puntero grueso**: objetivo de 48 en el control y la tarjeta entera en el
  elemento; `matches: true` en la emulación.
- **Alto contraste**: contorno `CanvasText` en la tarjeta, velo `Canvas`, capa
  `CanvasText` con `forced-color-adjust: none` y control en `CanvasText`/`Highlight`.

## 6. Desviaciones y descartes

1. **Velo y color del texto.** El kit pinta un gradiente negro al 50 % sobre toda
   la tarjeta y texto **blanco**. El paquete usa `surface` como velo (opaco al pie,
   transparente arriba) y `on-surface`. Es la misma estructura sobre roles del
   tema: garantiza contraste en claro y en oscuro sin literales y sin depender de
   la imagen. Cambiarlo a negro/blanco rompería el tema claro y la regla de «sin
   colores literales». Se conserva y se anota.
2. **Filas de tableta del kit.** Las variantes `Context=Tablet` de hero,
   hero centrado y multi-browse son la misma fila (184/184/120/56). No se
   replican: se usan las filas móviles, que sí están diferenciadas, y un
   `min(proporción, ancho del kit)` que en 600 da 188/120/56 (el kit da 184/120/56,
   4 px de diferencia en la grande).
3. **Alto del hero y de la pantalla completa.** 204 y 892 son el lienzo del kit,
   no tokens publicados. El componente deja el alto al consumidor
   (`--m3-carousel-item-block-size` y `--m3-carousel-full-screen-block-size`);
   204 y `100dvh` son los valores por defecto. El preview baja la pantalla completa
   a 420 para que la página siga siendo navegable.
4. **Compacto por debajo de 412.** El kit no modela 320, solo 412 y 600. Por debajo
   se añaden dos suelos —mediano 96, uncontained 120— y el asomo del hero centrado
   se encoge (14,74 % del contenido) para que la tarjeta centrada no se quede en
   110 px. Además, con la tarjeta mediana por debajo de 104 —96 a 320— pierde el
   título: quedan 64 de texto y la palabra se parte. Los tres se resuelven
   con proporción o `@container`, nunca con media queries de ventana.
5. **Multi-relación de aspecto en compacto.** El ancho sale del alto y la
   proporción, así que a 320 la tarjeta 16:9 (362) se recorta contra el scroller.
   Es lo que hace el kit con su lienzo de 412 y no se corrige: encogerla rompería
   la proporción, que es la razón de ser de la disposición.
6. **Indicadores y controles.** El kit no los modela, así que puntos y flechas son
   extensión del paquete. Las flechas son **enlaces ancla** de 48 (no `<button>`)
   porque sin JavaScript un botón no puede avanzar; el ancla lleva al elemento
   siguiente y el snap lo alinea. Con el behavior se pueden cambiar por
   `<button type="button">` manteniendo las clases: el reset de botón está en el
   CSS. Queda documentado que, como los puntos, avanzan a un destino fijo y no al
   «siguiente según la posición actual».
7. **Etiqueta a 11 px.** El kit usa `label-small` (11/16, 500). Es un paso por
   debajo de los 12 que usaba el paquete, pero es el token base `label-small` de
   la escala: no se inventa ningún valor.
8. **Imagen de la tarjeta.** El kit mezcla la imagen con `LUMINOSITY` sobre el
   fondo `surface-container`. No se replica: la imagen es del consumidor y el
   paquete no debe alterar su color.
9. **`Layout=Slot`, estados y arrastre.** El kit no publica estados de tarjeta para
   el carrusel, así que se conservan los del paquete (8/10/10 %, escala 0,98) tal
   como estaban; el pulsado y el foco ya cumplían.
10. **Nombre accesible de la lista.** Al mover `aria-label` a la región, la lista
    se queda sin nombre propio. Es lo que pide APG para carruseles (la región
    nombrada contiene la lista) y evita que el lector anuncie dos veces el mismo
    nombre.

## 7. Segunda pasada: lo que la medición corrigió

Cuatro cosas no resistieron la primera medición y se corrigieron antes de cerrar:

| # | Síntoma medido | Causa | Corrección |
|---|---|---|---|
| 1 | Hero a 1280 de **560 × 204** con la segunda tarjeta casi entera (478 de asomo): leía como multi-browse | tope de 560 sobre 83,16 % | tope fuera (`--hero-max: none`): **870** y asomo proporcional; el alto de la demo sube a 320 |
| 2 | Pantalla completa: el pie con los controles sumaba 48 al alto y el carrusel se salía de su caja de 420 | pie dentro del componente con alto fijo | controles a la barra del marco; el componente vuelve a medir exactamente lo que dice su token |
| 3 | En 320 la mediana mostraba «Merce de…» y el uncontained bajaba a 98,8 | proporción pura sin suelos | mediano `max(96, …)`, uncontained `max(120, …)` |
| 4 | En 320 el hero centrado quedaba en **110** de ancho, más estrecho que la grande del multi-browse | asomo fijo de 56 | asomo `min(56, 14,74 %)`: **151,8** a 320 y 56 exactos en 412 |

La quinta —los dos chevrons del hero apilados en vertical a 320— era el
`flex-wrap` del grupo de controles: se quita y el grupo pasa a `flex: none`.

## 8. Veredicto

**Paridad alta.** La retícula del kit (204 de alto, 188/120/56, 316, 252, 154 y las
cinco proporciones) se reproduce exacta en 412 y se mantiene estable al crecer; las
cinco disposiciones y la pantalla completa están cubiertas; el bloque de texto va
a 16 con 4 de hueco y la tipografía del kit. Lo que queda fuera es deliberado: el
velo con roles del tema en vez de negro al 50 %, los suelos del compacto que el
kit no modela, los indicadores y controles como extensión ancla y el alto como
decisión del consumidor. Sin desbordes a 320, consola limpia, `css-audit` y
`motion-audit` en los valores de la base.

La re-verificación adversaria (§9) dejó la retícula intacta y corrigió tres cosas
ajenas a la paridad: el contenedor de consulta que colapsaba el componente en una
fila flex, el respaldo de `dvh` y un título partido a mitad de palabra.

## 9. Re-verificación adversaria

Segunda pasada, con el rol de adversario y potestad para reescribir o revertir con
medición. Se atacaron los seis puntos del encargo —alto único, anchos, hero,
pantalla completa, accesibilidad y regresión— con probes nuevos sobre el mismo
`ds-probe` (`carousel-adv-text`, `-titles`, `-snap`, `-snap-smooth`, `-medium`,
`-contain`, `-hero`, `-fs`, `-fs2`, `-anchors`) más dos drivers propios:
`tools/cdp-keys.js` (teclado real con `Input.dispatchKeyEvent`) y
`tools/states-probe.ps1` (pseudo-estados y árbol de accesibilidad).

### 9.1 Corregido: `container-type` en la raíz colapsaba el componente (P1)

El kit y el comportamiento de caja eran correctos, pero `container-type: inline-size`
en `.m3-carousel` aplica contención de tamaño en línea: el componente deja de
contar su contenido y, cuando nadie más fija su ancho, vale cero.

| Contexto del consumidor | Antes | Después |
|---|---|---|
| Bloque en un marco (preview) | 1078 | 1078 |
| Fila `display: flex` sin `flex` | **0** (tarjetas de 48) | 783 |
| Envoltorio `display: inline-block` | **85** | 783 |
| Grid `auto` | 834 | 834 |

Medido clonando el primer carrusel dentro de cada contenedor: 783 es lo que mide
el mismo clon con la contención desactivada (`container-type: normal`), así que
«después» es el tamaño que el componente tendría sin la consulta. Es una regresión
introducida por este commit, no del paquete anterior.

Corrección: el contenedor de consulta pasa a `.m3-carousel__item--medium`, cuyo
ancho lo fija `flex-basis` —es definido, así que la contención no lo colapsa— y la
consulta pasa de 359 de carrusel a **103 de tarjeta**. El resultado es el mismo en
todo el rango, porque la tarjeta es la que decide:

| Ancho de carrusel | Mediano | Título |
|---|---|---|
| 320 (270) | 96 | oculto (antes también) |
| 360 | 103,6 | visible (antes también) |
| 412 | 120 | visible |
| 1280 · sección «En 320 px» (318) | 96 | oculto (antes también) |

### 9.2 Corregido: `100dvh` sin respaldo (P2)

El token por defecto era `100dvh` a secas. En un navegador que no lo parsea
(Safari < 15,4, Chrome < 108, Firefox < 101, WebView antiguos) la sustitución deja
la propiedad inválida y la pantalla completa se queda con el **alto del texto**.
Medido sustituyendo el token por un valor no soportado (`100zz`, el mismo efecto
que un `dvh` desconocido):

| Estado | Token | Alto del carrusel | Tarjeta |
|---|---|---|---|
| Antes, `dvh` entendido | `100dvh` | 800 | 270 × 800 |
| Antes, `dvh` no entendido | inválido | **108** | 270 × 108 |
| Después, `dvh` entendido | `100dvh` | 800 | 270 × 800 |
| Después, `dvh` no entendido | `100vh` | 800 | 270 × 800 |

El respaldo es `100vh` en el token y `@supports (block-size: 100dvh)` para subir al
viewport dinámico. Comprobado quitando el bloque `@supports` de la hoja en tiempo
de ejecución: el token vuelve a `100vh` y el alto sigue siendo la ventana. El
consumidor conserva el mando por elemento (`style="--m3-carousel-full-screen-block-size: 420px"`).

### 9.3 Corregido: título cortado a mitad de palabra (P2)

Con la mediana ya visible, «Ruta gastronómica» en la tarjeta de 120 (88 de texto)
dejaba una línea de **102 px recortada por `overflow: hidden`, sin puntos
suspensivos**: se leía «gastronómic» pegado al borde. `overflow-wrap: break-word`
deja que la palabra se parta y que el `line-clamp` cierre con «…». Medido: títulos
con `scrollWidth > clientWidth` pasan de 1 a 0 en 1280 y siguen en 0 en 320.

### 9.4 Descartado con medición

- **Alto 204 con texto de 1–3 líneas y al 200 %.** El título va a `title-medium`
  16/24 con clamp de 2 y la etiqueta a `label-small` 11/16; el enlace fija
  `min-block-size`, no `block-size`, así que la tarjeta **crece** (204 → 244 con
  la raíz a 32 px) en todas las disposiciones de alto mínimo. Ni una tarjeta
  recorta texto: el título queda 56 px por debajo del borde superior y la etiqueta
  16 por encima del inferior. Única excepción: `.m3-carousel--multi-aspect` fija
  204 y el contenido pide 212 al 200 %; los 8 px que se recortan son del padding
  superior del velo —transparente a propósito—, no del texto. No se toca.
- **Anchos 188/120/56 a 320.** Once cajas de 270 con 238 de contenido; grande
  117,7, mediano 96 y pequeño 56. Se calculó para cada tarjeta si existe una
  posición de reposo que la muestre entera: **todas la tienen**, y en el máximo
  real (`467 = scrollWidth − clientWidth`) la última queda de 136,5 a 254,2 de
  270. Ninguna tarjeta inalcanzable y ningún corte en el borde.
- **Multi-relación a 320: la tarjeta ancha no pierde contenido.** La 16:9 (362,7)
  y la 4:3 (272) son más anchas que el scroller (238). Con snap obligatorio el
  reposo inicial las corta, pero Chrome ofrece también el reposo con el borde
  derecho alineado (`scrollTo` suave: 125 para la 16:9, 405 para la 4:3), de modo
  que la banda que falta se ve en el paso siguiente. Se conserva el diseño del
  kit —alto fijo, ancho por proporción— sin cambios.
- **Hero 83,16 % y hero centrado.** 197,9 de 238 en 320 y 869,8 de 1046 en 1280
  (83,2 %); asomo pintado 48,1 y 184,2 —el «168» de §5 es el asomo de contenido,
  sin el padding final—. El centrado con espaciadores queda en **0 / 0,2 / 0,3 px**
  de desvío para la primera y la última tarjeta, a 320 y a 1280, y las cinco se
  dejan centradas (máximo 0,5). El primer y el último elemento se alcanzan.
- **Pantalla completa en contenedor con scroll.** A `100dvh` dentro de un host de
  300 con `overflow: auto`: el carrusel mide 800, el host scrollea 500 y el
  scroller interno sigue funcionando con las tarjetas al 100 % del ancho (320).
  No colapsa; el desborde del host es el significado de «pantalla completa».
- **Teclado y snap.** 12 Tab reales: 7 tarjetas, 2 controles y las tarjetas del
  hero; `:focus-visible` con anillo `3 px / −3` dentro del elemento. Flecha derecha
  con el foco en una tarjeta mueve el hero de 0 a 206 —un paso de snap— y deja la
  siguiente a 16 del borde. El scroller no entra en el orden de tabulación en
  Chrome (`tabIndex −1`): su `:focus-visible` es defensa para consumidores que
  pongan `tabindex="0"`, no código muerto que estorbe.
- **Accesibilidad de la región.** Sin cambios tras mover el contenedor de
  consulta: `role=region` + `aria-roledescription=carrusel` + nombre, lista
  `role=list` sin nombre duplicado, enlace `link` con nombre completo y
  `focusable: true`, cuatro controles de 48 × 48 con capa 0 / 0,08 / 0,10 y anillo
  `3 px / −3`; puntero grueso en 48 y alto contraste con `Highlight`.
- **Anclas de demostración sin destino.** 35 enlaces `#mb-*`, `#ma-*`, `#alt-*`…
  apuntan a ids que no existen. Comprobado que el clic **no** mueve la página
  (2761 → 2761), así que no rompen nada; solo las tres secciones nuevas llevan
  ids. Queda como deuda de la demo, no del componente.
- **Regresión.** Consola `[]` en 1280, 412 × 3000 y 320; `docOverflowX 0` en las
  tres; `preview/card.html` sin desborde en 1280 y 320 (`card.css` intacto);
  `preview.html` limpio; `css-audit` 584 / 561 con 0 problemas; `motion-audit`
  P1 0 · P2 6 · P3 4, idéntico a la base y con `carousel.css` fuera de los avisos.
  La fila del kit en 412 se re-midió después de los cambios: 188 · 120 · 56, 316,
  252, 154 y 362,7 / 272 / 204 / 153 / 114,8, todas de 204.

### 9.5 Texto del preview corregido

Dos notas afirmaban más de lo medido: «el texto puede crecer al 200 % sin
recortarse» (la etiqueta es de una línea y abrevia con puntos: 11 de 42 etiquetas
se truncan al 200 %) y «el texto se mantiene en una o dos líneas» en 320 (la
mediana pierde el título). Ahora dicen lo que pasa.

### 9.6 Veredicto de la re-verificación

**Se mantiene la paridad alta y el componente queda más robusto.** Ninguna de las
medidas del kit se movió; lo que apareció fue periferia: un colapso por contención
de tamaño que solo se ve al sacar el carrusel del marco del preview (P1), la falta
de respaldo de `dvh` (P2) y un título partido que el ojo detecta en la tarjeta
mediana (P2). Los tres se corrigieron y se volvieron a medir. Los seis ataques del
encargo que no encontraban nada —alto con 200 %, anchos y snap a 320, centrado del
hero, pantalla completa en un scroller, accesibilidad y regresión— quedaron
documentados con su número para que la próxima pasada no los repita.
