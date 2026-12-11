# @gustavogalveza/design-system

[![CI](https://github.com/Gustavogalvez/design-system/actions/workflows/ci.yml/badge.svg)](https://github.com/Gustavogalvez/design-system/actions/workflows/ci.yml)

**Versión actual: 0.19.1.** Implementación independiente y no oficial de Material 3 Expressive en CSS, HTML nativo y behaviors opcionales.

> Implementación independiente y **no oficial**. No está afiliada, respaldada ni
> patrocinada por Google LLC. «Material», «Material Design», «Material 3»,
> «M3 Expressive» y «Material Symbols» son marcas de Google LLC; el uso aquí es
> descriptivo y no implica respaldo.

Seguridad: consulta [`SECURITY.md`](./SECURITY.md). Conducta:
[`CODE_OF_CONDUCT.md`](./CODE_OF_CONDUCT.md). Contribuciones:
[`CONTRIBUTING.md`](./CONTRIBUTING.md).

Sistema de diseño M3 Expressive en CSS, sin runtime y sin framework. Los
componentes se usan con HTML nativo: si funciona en las previews del repositorio,
funciona en Svelte, Angular, Vue o React.

El código es original y se distribuye bajo **MIT**, salvo
`src/shapes-exact.css` y las siluetas del loading, que son **Apache-2.0** (ver
`NOTICE` y `LICENSE-APACHE`). Las fuentes de la demo (Roboto Flex, Roboto Mono
y Material Symbols) son Apache-2.0 y viven en `preview/fonts/`; no forman parte
del paquete npm.

**Demo:** [design-system.ggalvez.cl](https://design-system.ggalvez.cl) — la
landing y la galería con los 40 componentes, en vivo.

**Conformidad:** [CONFORMANCE.md](./CONFORMANCE.md) — auditoría de brechas
frente a M3 Expressive y plan priorizado.

## Uso

```ts
import "@gustavogalveza/design-system/index.css";
```

```html
<button class="m3-button m3-button--filled">
  <span class="m3-button__label">Guardar</span>
</button>
```

## Tema

El paquete trae una paleta por defecto (violeta) en `colors.css`. `:root`
publica el esquema claro y, si no hay `data-mode`, se sigue
`prefers-color-scheme`. Para forzar o crear un tema, usa
`data-mode="light|dark"` en `<html>` y un selector más específico:

```css
[data-theme="menta"][data-mode="dark"] {
  --md-sys-color-primary: #4dd0c4;
  /* … */
}
```

La paleta incluida se llama `violeta` (`[data-theme="violeta"]`). Un tema
propio debe declarar los 58 roles de `:root` (45 M3 —33 base + 12 `*-fixed`— y
13 extra: 4 legacy, `success`, `warning` y `source`); los que omita heredan el
violeta. `npm test` comprueba que los bloques claro, oscuro y la copia de
`prefers-color-scheme` mantienen el mismo contrato. Si pones `data-mode` en
`<body>` para un subárbol, el bloque del sistema se desactiva y el documento
hereda el esquema claro.

Incluye los 12 roles `*-fixed`, los 15 tokens de familia, los 45 alias
`emphasized` y el metadato `--md-ref-palette-source`. Los tokens
`--md-sys-typescale-<rol>-font` son el punto de override por rol;
`--md-ref-typeface-brand`/`plain` se resuelven en `:root`, así que un cambio de
familia en un subárbol debe usar el token del rol. El paquete **no incluye
fuentes**: el consumidor debe servir Roboto Flex, Roboto, Noto Sans y Material
Symbols desde su propio origen.
Sin Material Symbols los iconos aparecen como texto (`arrow_back` en vez de una
flecha).

```css
@font-face {
  font-family: "Material Symbols Outlined";
  src: url("/fonts/material-symbols-outlined.woff2") format("woff2");
  font-display: swap;
}
```

El paquete no carga fuentes de terceros. La demo self-hostea Roboto Flex,
Roboto Mono y los iconos usados en `preview/fonts/` (subconjunto latin), así que
no hay peticiones a `fonts.googleapis.com`/`gstatic` ni transferencia de IP a
Google. El paquete no incluye fuentes: el consumidor sirve las suyas (ver
«Tema»).

## Personalización por componente

Cada componente expone sus propias variables `--m3-<componente>-*` en su archivo
CSS (`--m3-button-height`, `--m3-tabs-indicator-thickness`, etc.). Estas vienen
de fuera:

| Variable | Quién la define |
|---|---|
| `--m3-slider-value` | El consumidor (0–100) si no usa el `<input type="range">` |
| `--m3-slider-start` / `--m3-slider-end` | El consumidor, solo en el rango (0–100); el CSS declara 0 y 100 |
| `--m3-divider-length` | El consumidor, para un divider vertical de longitud fija |
| `--m3-time-picker-angle` | El behavior del time picker, con el ángulo de la manecilla |

## Soporte de navegador

El CSS usa características recientes. En navegadores antiguos **no da error**:
se degrada en silencio, así que conviene saber qué se pierde.

| Característica | Uso | Sin soporte |
|---|---|---|
| `color-mix()` | 77 archivos | Colores de estado y deshabilitados quedan planos |
| `:has()` | 40 archivos | Estados que dependen del contenido no se aplican |
| `dvh` | 21 archivos | Alturas de hojas y pickers con la barra móvil |
| `@starting-style` | 11 archivos | Sin animación de entrada |
| `text-wrap: balance` | 13 archivos | Títulos sin balanceo |
| `position-area` | 3 archivos | Menús y desplegables centrados por el navegador |
| `mask-image` con SVG | Wavy progress | La onda desaparece y queda una barra plana de 10 px |
| `:modal`, `container-type`, `interpolate-size` | 3 / 1 / 1 | Sin bloqueo de fondo, sin escalado por columna, sin animación de ancho |

### Alto contraste

`src/contrast.css` se importa al final del paquete y responde a
`prefers-contrast: more`: sube a **≥7:1** los textos secundarios y
deshabilitados, los rellenos `primary`/`secondary`/`tertiary`/`error` y el
texto de sus contenedores (medido 7,18–7,87:1 en claro y oscuro con la
paleta por defecto; un `[data-theme]` propio conserva sus roles), refuerza el
foco a 4 px y añade borde a las superficies que solo se separaban por tono. Con `forced-colors: active` usa `Highlight`, `CanvasText`
y bordes del sistema (incluidas las formas y el loading). Si cargas CSS de
componentes por separado, enlaza `contrast.css` después de ellos.

Probado en navegador real (Chrome/Edge 158) y, de forma automatizada, en
Chromium, Firefox y WebKit (Playwright 1.65.2). Las demás líneas son la versión
mínima que soporta todas las características de la tabla: **Safari 18+,
Firefox 128+**.

## Behaviors

Los módulos de `src/behaviors/` son opcionales. **Dieciséis de ellos se
autoinicializan al importarse** (`tabs`, `menu`, `time-picker` y `time-scroll` no). Para
inicializar a mano:

```js
globalThis.__M3_MANUAL_INIT__ = true; // antes de importar el módulo
const { initAllMenus } = await import("@gustavogalveza/design-system/src/behaviors/menu.js");
initAllMenus(document.querySelector("#mi-zona"));
```

El diálogo con scroll necesita `behaviors/dialog.js` (se autoinicializa) para
que el cuerpo sea alcanzable con teclado en WebKit; el CSS solo no lo resuelve.

### Tipos

El paquete incluye las declaraciones de los veinte módulos públicos
(más `_shared.d.ts`), así que en TypeScript hay autocompletado y
comprobación de opciones y eventos sin escribir nada:

```ts
import { initTabs } from "@gustavogalveza/design-system/src/behaviors/tabs.js";
import type { TabsOptions } from "@gustavogalveza/design-system/src/behaviors/tabs.js";

const options: TabsOptions = { activation: "automatic" };
initTabs(document.body, options);
```

Una opción que no exista falla en compilación (`TS2322`); el runtime es el
mismo JavaScript de siempre.

## Aviso

Implementación independiente y **no oficial** de las guías públicas de Material
Design 3. No está afiliada, respaldada ni patrocinada por Google LLC. «Material»,
«Material Design», «Material 3», «M3», «M3 Expressive», «Material You» y
«Material Symbols» son marcas de Google LLC; el uso aquí es descriptivo y no
implica respaldo.

## Contrato por componente

### Índice

| Componente | Clase raíz | Comportamiento |
|---|---|---|
| App bar | `.m3-app-bar` | `behaviors/app-bar.js` (colapso) |
| Badge | `.m3-badge` | — |
| Bottom app bar | `.m3-bottom-app-bar` | — |
| Bottom sheet | `.m3-bottom-sheet` | `behaviors/bottom-sheet.js` (drag y snap) |
| Button | `.m3-button` | — |
| Button group | `.m3-button-group` | `behaviors/button-group.js` |
| Card | `.m3-card` | — |
| Carousel | `.m3-carousel` | `behaviors/carousel.js` |
| Checkbox | `.m3-checkbox` | nativo |
| Chip | `.m3-chip` | — |
| Date picker | `.m3-date-picker` | `behaviors/date-picker.js` |
| Dialog | `.m3-dialog` | `behaviors/dialog.js` (scroll) |
| Divider | `.m3-divider` | — |
| Drag handle | `.m3-drag-handle` | — |
| Extended FAB | `.m3-extended-fab` | — |
| FAB | `.m3-fab` | — |
| FAB menu | `.m3-fab-menu` | `behaviors/fab-menu.js` |
| Icon button | `.m3-icon-button` | — |
| List | `.m3-list` | `behaviors/list.js` (teclado segmentado) |
| Loading indicator | `.m3-loading-indicator` | — |
| Menu | `.m3-menu-anchor` | `behaviors/menu.js` (submenús) |
| Navigation bar | `.m3-navigation-bar` | — |
| Navigation drawer | `.m3-navigation-drawer` | `behaviors/navigation-drawer.js` |
| Navigation rail | `.m3-navigation-rail` | `behaviors/navigation-rail.js` (menú y modal) |
| Progress | `.m3-progress` | — |
| Radio | `.m3-radio-group` | nativo |
| Search | `.m3-search` | `behaviors/search.js` |
| Segmented button | `.m3-segmented-button` | — |
| Shapes | `.m3-shape` | — |
| Side sheet | `.m3-side-sheet` | `behaviors/side-sheet.js` |
| Slider | `.m3-slider` | nativo |
| Snackbar | `.m3-snackbar-region` | `behaviors/snackbar.js` (cola y timeout) |
| Split button | `.m3-split-button` | — |
| Surface | `.m3-surface` | — |
| Switch | `.m3-switch` | nativo |
| Tabs | `.m3-tabs` | `behaviors/tabs.js` |
| Text field | `.m3-field` | nativo |
| Time picker | `.m3-time-picker` | `behaviors/time-picker.js` + `time-scroll.js` |
| Toolbar | `.m3-toolbar` | `behaviors/toolbar.js` |
| Tooltip | `.m3-tooltip-anchor` | `behaviors/tooltip.js` |

Los comportamientos son **opcionales**: el CSS funciona sin JavaScript; los
módulos solo añaden teclado, foco y posición. Se importan como ESM desde
`src/behaviors/` y cada archivo documenta su contrato en el JSDoc.

### Deshabilitado y truncado

Dos módulos transversales cubren lo que el CSS no puede:

| Necesidad | Selector | Módulo |
|---|---|---|
| Un `aria-disabled` no debe recibir foco | `[aria-disabled="true"]` | `behaviors/disabled.js` |
| El texto recortado debe poder leerse | `[data-m3-truncation]` | `behaviors/truncation.js` |

`disabled.js` guarda el `tabindex` previo y lo restaura si el elemento se
habilita. `truncation.js` copia el texto a `title` **solo cuando hay desborde**
y lo retira al dejar de haberlo. Se autoinicializa en los elementos que el CSS
recorta por diseño (chip, toolbar, snackbar, carousel, listas `--truncate` y
menú); para cualquier otro, añade `data-m3-truncation`.

### Botón

```html
<button class="m3-button m3-button--filled">…</button>
<span class="m3-button__label">Texto</span>
```

Variantes: `--filled`, `--tonal`, `--outlined`, `--text`, `--elevated`.
Tallas: `--sm` (XSmall 32), base (Small 40), `--md` (56), `--lg` (96) y
`--xl` (136); `--square` cambia la píldora por la forma de 12–28. Icono:
`.m3-icon .m3-icon--20` con `aria-hidden="true"` si es decorativo.
Alternancia: `aria-pressed="true"` pinta el seleccionado.

### Button group

```html
<div class="m3-button-group m3-button-group--connected"
     data-m3-button-group data-select="single" data-animate-width>
  <button class="m3-button m3-button--tonal" aria-pressed="true">Día</button>
  <button class="m3-button m3-button--tonal" aria-pressed="false">Semana</button>
</div>
```

El CSS del grupo funciona sin JS. `behaviors/button-group.js` añade
`data-select="single|multiple"` (mantiene `aria-pressed`), `data-animate-width`
(el botón pulsado crece un 15 %) y `data-overflow="auto"` (mueve los ítems que
no caben a un menú). **`data-animate-width` y `data-overflow` son excluyentes**:
el primero reparte el ancho con `flex`, así que no queda espacio que desbordar.
Límites: el ancho animado es una aproximación con `flex-grow` y el menú de
overflow no refleja el `aria-pressed` de un ítem oculto.

### Chip

```html
<button class="m3-chip" aria-pressed="false">
  <span class="m3-icon m3-icon--18" aria-hidden="true">refresh</span>
  <span class="m3-chip__label">Filtro</span>
</button>
```

Seleccionado: `m3-chip--selected` + `aria-pressed="true"`. Tipos: filtro (base),
`--suggestion`, `--assistive` y `--input` (avatar, cierre y desplegable). El
avatar decorativo usa `data-initial` (la inicial se dibuja con CSS) para no
duplicar el texto visible en el nombre accesible;
`--elevated` para el contenedor tonal. Los grupos usan `.m3-chip-group`, con
`--scroll` si no deben envolver. Forma: el chip base conserva el radio 8 del
kit; `--morph` activa `ChipShapes` de Compose 1.5 (12 sin seleccionar, 8 al
pulsar y píldora de 16 al seleccionar). El chip de entrada queda fuera del
morph: el kit lo dibuja a 8 y su avatar ya es píldora.

### Menú

```html
<div class="m3-menu-anchor">
  <button class="m3-menu__trigger" type="button" aria-haspopup="menu"
          aria-expanded="false" aria-controls="menu-1">Acciones</button>
  <div class="m3-menu" id="menu-1" role="menu" popover="manual"
       data-m3-menu-select="single">
    <button class="m3-menu__item" type="button" role="menuitemradio"
            aria-checked="true">
      <span class="m3-menu__leading">
        <span class="m3-menu__check">
          <span class="m3-icon" aria-hidden="true">check</span>
        </span>
      </span>
      <span class="m3-menu__text">
        <span class="m3-menu__label">Compacta</span>
      </span>
    </button>
  </div>
</div>
```

`data-m3-menu-select="single"` con `menuitemradio`, o `"multiple"` con
`menuitemcheckbox`; `aria-checked` marca el estado. `behaviors/menu.js` lo
mantiene, cierra el menú en single (multiple permanece abierto) y emite
`m3-menu-select` con `{item, value, checked}`. Un radio dentro de un menú
multiple no alterna: usa checkbox para multiselección.

Un ítem con `aria-haspopup="menu"` y `aria-controls` a otro `role="menu"`
abre un **submenú**: la flecha hacia el final del eje (o el clic) lo abre y
enfoca su primer ítem; la flecha contraria o `Escape` lo cierran y devuelven
el foco. Solo hay un submenú abierto por menú, el padre cierra sus hijos y
seleccionar un ítem cierra toda la cadena. El submenú se coloca al lado del
ítem con anchor positioning; sin popover cae a posición absoluta y, con
popover pero sin anchor positioning, conserva la posición centrada del UA.
El ajuste fino de colocación de un menú o submenú se calcula al abrir; si la página se
desplaza con el menú abierto, ese ajuste puede quedar obsoleto (límite
documentado).

### Densidad

```html
<html data-m3-density="-1">
  …
</html>
```

`data-m3-density="0|-1|-2|-3"` resta 4 px por paso a listas, menús, text
fields y segmented buttons; también se puede poner en cualquier subárbol y
volver a `0` dentro. Es opt-in: sin atributo todo conserva su tamaño. La
densidad local de un componente (`.m3-segmented-button--density-1`) gana a la
global, no cambia la tipografía ni los iconos y ningún target baja de 24 px.
Con el texto al 200 %, segmented y las listas de una línea pueden quedarse en
su mínimo de contenido; menús y filas de tres líneas mantienen el paso de
4 px. M3 no publica una densidad global: es una adaptación web declarada.

### Bottom app bar

```html
<nav class="m3-bottom-app-bar" aria-label="Acciones">
  <div class="m3-bottom-app-bar__actions">
    <button class="m3-icon-button" type="button" aria-label="Compartir">…</button>
  </div>
  <button class="m3-fab m3-bottom-app-bar__fab" type="button" aria-label="Crear">…</button>
</nav>
```

80 de alto, contenedor `surface-container` y 16 de margen lateral. El FAB va
al final con `margin-inline-start: auto` (se refleja en RTL);
`--center` lo centra con una rejilla y admite un grupo
`.m3-bottom-app-bar__actions--end` a la derecha. M3 admite 4 acciones
contando el FAB; en `--center` el reparto es simétrico y a 320 caben 2 por
lado (con 3 en un lado el grupo desborda su columna). Respeta
`env(safe-area-inset-bottom)` y sube el borde en `forced-colors`.

### Search

```html
<form class="m3-search m3-search--morph" role="search">…</form>
```

`--morph` aplica la adaptación web de los márgenes 24 → 12 al enfocar: la
barra crece hasta 720 y el margen se cierra (Compose 1.5 no lo anima). La
vista admite `m3-search-view--contained` para centrar el contenido en 720, y
`m3-app-bar--with-search` coloca la barra entre navegación y acciones con 8 de
aire. `behaviors/search.js` sigue gestionando apertura, foco y `Escape`.

### App bar

```html
<header class="m3-app-bar m3-app-bar--medium-flexible m3-app-bar--collapse"
        data-m3-app-bar>
  …
  <div class="m3-app-bar__title-group m3-app-bar__title-group--expanded">…</div>
  <div class="m3-app-bar__title-group m3-app-bar__title-group--collapsed"
       aria-hidden="true">…</div>
</header>
```

`--collapse` baja medium/large flexible de 112/120 a 64 al desplazar. El
behavior mide el scroll, escribe `--m3-app-bar-collapse` y
`--m3-app-bar-title-alpha`, alterna `aria-hidden` entre las dos copias del
título y hace snap a 0/1 al soltar. Sin JS la barra queda expandida. El
contenedor de scroll se toma de `[data-m3-app-bar-scroll]` o del ancestro con
overflow.

### Toolbar

`m3-toolbar` docked, floating y `--vibrant`. Con
`data-m3-toolbar-overflow` el behavior mide las acciones directas y mueve las
que no caben a un `m3-menu` anclado al indicador `more_horiz`; el roving
tabindex ignora las ocultas y el menú conserva foco, flechas y cierre. En una
toolbar flotante el indicador reserva su caja de 40.

### Tarjeta

```html
<a class="m3-card m3-card--elevated m3-card--interactive" href="/x">…</a>
```

Variantes: `--elevated`, `--filled`, `--outlined`. `--interactive` añade hover,
pressed y foco.

### Switch

```html
<label class="m3-switch">
  <input class="m3-switch__input" type="checkbox" role="switch" checked />
  <span class="m3-switch__track" aria-hidden="true">
    <span class="m3-switch__state"></span>
    <span class="m3-switch__thumb"></span>
  </span>
  <span class="m3-switch__text">
    <span class="m3-type-body-large">Notificaciones</span>
    <span class="m3-type-body-small m3-switch__support">Texto de apoyo</span>
  </span>
</label>
```

El input nativo da teclado, formularios y estado. No requiere JavaScript.

### Campo de texto

```html
<div class="m3-field">
  <div class="m3-field__control">
    <input
      class="m3-field__input"
      id="nombre"
      placeholder=" "
      aria-describedby="nombre-support"
    />
    <label class="m3-field__label" for="nombre">Nombre</label>
  </div>
  <p class="m3-field__support" id="nombre-support">Texto de apoyo</p>
</div>
```

`placeholder=" "` (un espacio) es **obligatorio**: la etiqueta flotante se
detecta con `:placeholder-shown`, y sin el atributo el navegador considera que
siempre hay texto, así que la etiqueta queda arriba incluso en un campo vacío.

Error: `m3-field--error` + `aria-invalid="true"` en el input.
Deshabilitado: el atributo nativo `disabled` en el input (la clase
`m3-field--disabled` existe para contenedores no nativos, pero no deshabilita
un input por sí sola). Si el campo va sobre un contenedor tonal, define
`--text-field-label-background` con ese mismo color.

Variantes y piezas: `m3-field--filled` (contenedor relleno e indicador
inferior), `m3-field__leading` y `m3-field__trailing` (cajas de 48; el líder
deja pasar el clic y el final admite un `m3-icon-button`) y
`m3-field__counter` como segundo hijo de `m3-field__support` para el contador.
Expresivo 1.5: `m3-field--rounded` sube el radio a 12 en las cuatro esquinas,
`m3-field--tonal` usa `surface-container` en filled (también en hover y
autofill) y borde `outline-variant` en outlined, y `m3-field--label-above`
coloca la etiqueta estática encima; los iconos se superponen en la fila del
input (dentro de su borde) y el textarea los alinea con la primera línea, con
etiquetas de una o varias líneas.

```html
<div class="m3-field m3-field--filled">
  <div class="m3-field__control">
    <textarea class="m3-field__input" id="mensaje" placeholder=" " rows="3"></textarea>
    <label class="m3-field__label" for="mensaje">Mensaje</label>
  </div>
  <p class="m3-field__support">
    <span>Hasta 200 caracteres.</span>
    <span class="m3-field__counter">0/200</span>
  </p>
</div>
```

El alto es `3.5rem` (56 a 16 de raíz): crece con el tamaño de texto del usuario
y el `<textarea>` crece con sus filas.

### Navigation rail

Dos variantes con el mismo markup: colapsada (96; 80 con `--narrow`) y expandida
(220–360 con `--expanded`). El estado es una clase, así que funciona sin JS; el
behavior añade menú, flechas y modal.

```html
<nav class="m3-navigation-rail" data-navigation-rail aria-label="Principal">
  <div class="m3-navigation-rail__header">
    <button class="m3-navigation-rail__menu m3-icon-button" type="button"
            aria-expanded="false" aria-label="Expandir navegación"
            data-navigation-rail-toggle>
      <span class="m3-icon" aria-hidden="true">menu</span>
    </button>
    <a class="m3-navigation-rail__fab m3-fab" href="/crear" aria-label="Crear">
      <span class="m3-icon" aria-hidden="true">add</span>
      <span class="m3-navigation-rail__fab-label">Crear</span>
    </a>
  </div>

  <a class="m3-navigation-rail__item" href="/hoy" aria-current="page"
     aria-label="Hoy, 3 nuevas">
    <span class="m3-navigation-rail__indicator">
      <span class="m3-icon" aria-hidden="true">home</span>
    </span>
    <span class="m3-navigation-rail__label">Hoy</span>
    <span class="m3-navigation-rail__badge" aria-hidden="true">
      <span class="m3-badge">3</span>
    </span>
  </a>
</nav>
```

- **Expandido**: `m3-navigation-rail--expanded`. El ítem pasa a fila y la
  píldora envuelve icono y etiqueta (configuración *full width* de la guía).
- **Modal**: envuelve el rail expandido en
  `<div class="m3-navigation-rail-container" data-navigation-rail-modal>` con
  un `.m3-navigation-rail__scrim` y añade `m3-navigation-rail--modal`. El
  disparador puede estar fuera con `aria-controls="<id del nav>"`.
- **Modificadores**: `--narrow` (80), `--plain` (sin relleno en el rail
  acoplado; el modal conserva `surface-container`), `--hide-collapsed` (oculto
  hasta que un disparador externo lo expande), `--divided` (divisor en el borde
  del contenido), `--elevated` (nivel 1 si el contenido pasa por debajo) y
  `--center` (destinos centrados; el menú y el FAB siguen arriba).
- Para `--hide-collapsed`, el nav necesita `id` y el disparador externo
  `data-navigation-rail-toggle` + `aria-controls="<id>"`.
- Sin `--expanded`, el rail reserva `TopSpace` (44). Con header, esa franja es
  el header y crece con el menú y el FAB.

Límites y equivalencias:

- La variante colapsada es el **equivalente funcional al baseline** de M3, que
  la guía ya no recomienda; el paquete conserva ese comportamiento.
- El **expanded sustituye al navigation drawer**. Su píldora ocupa todo el
  ancho, que es la configuración que la guía permite («to resemble the baseline
  navigation drawer»); la que abraza solo la etiqueta necesitaría otro markup.
- **«Hide when collapsed»** tiene dos formas: `--hide-collapsed` oculta el rail
  standard hasta que un disparador externo lo expande; `--modal` cubre la
  variante flotante con scrim.
- El cambio **collapsed ↔ expanded es instantáneo**: M3 no publica tokens para
  esa transición y animar solo el ancho deja la etiqueta en un layout inválido.
- El **icono del menú** cambia de glifo al expandir con
  `m3-navigation-rail__menu-icon--expand` y `--collapse` (dos `<span>`).
- Si ocultas la etiqueta visual, el destino necesita **`aria-label`**: el
  nombre accesible no puede depender de un texto oculto.
- El **badge** no debe entrar en el nombre accesible: márcalo `aria-hidden` o
  describe el estado en el `aria-label` del destino.

### Progress

Lineal con `<progress>` nativo; circular con un `<progress>` oculto (rol,
nombre y valor) más un anillo SVG decorativo. La variante `--wavy` es
Expressive:

- Lineal: no cambia el marcado. La pista se enmascara con una onda de 40 px
  que se repite horizontalmente (20 px en indeterminado), 3 dp de amplitud y
  4 dp de grosor sobre una banda de 10 dp; el relleno nativo y el segmento
  indeterminado usan la misma máscara.
- Circular: exige un `<path>` con la silueta ondulada en el `d` y
  `pathLength="100"` (el `d` no se puede definir en CSS con soporte fiable).
  La caja pasa a 48 dp, con 1,6 dp de amplitud y nueve ondas. El trazado está
  en `preview/progress.html`.

En wavy el stop se oculta, la banda queda fija en 10 px y el hueco de la pista
se conserva. El contrato circular sigue siendo `--m3-progress-value`
sincronizado con `value`. Sin `mask-image` el wavy lineal pierde la onda y
queda una barra plana de 10 px.

### Formas

```html
<span class="m3-shape m3-shape--burst" aria-hidden="true"></span>
```

**Exactas (35)**: `m3-shape-exact` + `--<nombre>` (por ejemplo
`--cookie-9-sided`, `--soft-burst`, `--heart`). Se cargan aparte con
`src/shapes-exact.css` (61 kB) para no engordar el paquete base; son máscaras
SVG normalizadas que escalan sin perder las curvas y provienen de los 35
trazados de `androidx.graphics.shapes`. `--m3-shape-exact-size` y
`--m3-shape-exact-color`.

**Para morph (6)**: `m3-shape` + `--circle|square|diamond|triangle|hexagon|burst`,
seis siluetas de 48 vértices. Cambiar la clase en el mismo elemento interpola
el `clip-path` con `--md-sys-motion-spatial-default`; con
`prefers-reduced-motion` es instantáneo. Son decorativas: márcalas
`aria-hidden="true"` si no comunican estado.

### Drag handle

`m3-drag-handle` dibuja el asa de 32 × 4 con radio 2, color
`on-surface-variant` y 22 dp arriba/abajo (`SheetDefaults.DragHandle` de
Compose). Es decorativa: `aria-hidden="true"`; si la conviertes en botón para
arrastrar, dale nombre y foco visible y resuelve el target de 48 × 48 en el
contenedor. Variables: `--m3-drag-handle-width|height|color|margin`. En
`forced-colors` pasa a `CanvasText`. El bottom sheet comparte la geometría y el
color; su área táctil sigue siendo 36 dp para no pisar la cabecera. El arrastre
lee `--m3-bottom-sheet-drag-max-gap`, `--m3-bottom-sheet-drag-min-block-size` y
`--m3-bottom-sheet-drag-floor` (56 / 160 / 120 por defecto) al iniciar el gesto,
así que cada hoja puede fijar sus topes. Solo se aceptan valores en `px`; otras
unidades caen al valor por defecto.

### List

`m3-list` + `m3-list--segmented` para la lista Expressive 1.5: 2 dp entre
segmentos, 4 en los bordes interiores y 16 en los extremos; hover, foco y
seleccionado pasan a 16, el seleccionado usa `secondary-container` y los
iconos bajan a 20. La selección se expresa con `role="radio"`/`aria-checked`
(single) o `role="checkbox"` (multiple); `behaviors/list.js` aporta roving,
flechas/Home/End y actualiza `aria-checked`/`aria-selected` al activar,
emitiendo `m3-list-select` con `{item, value, checked}`.

### Time picker

`m3-time-picker` con dial, entrada de texto y **scroll**. `--vibrant` usa
`surface-container` (en vez de `surface-container-high`), padding de 12,
acciones arriba y esfera/campo seleccionado en `surface-container-lowest` con
texto `primary`. La variante `--scroll` monta columnas de 100 × 120 con ítems
de 52, snap al centro, teclado y `time-scroll.js`; las opciones van de 01–12 y
00–59, sin bucle infinito. Por debajo de 360 px las columnas se estrechan
(hasta ~73 px) para no desbordar; el slot sigue en 52. Behavior:

```js
import { initTimeScroll } from "@gustavogalveza/design-system/src/behaviors/time-scroll.js";

const scroll = initTimeScroll(root, {
  hours: 10,
  minutes: 10,
  onChange: ({ hour, minute }) => console.log(hour, minute),
});
root.addEventListener("time-scroll-change", (event) => {
  console.log(event.detail.hour, event.detail.minute);
});
scroll.setTime(18, 30, { smooth: true }); // vuelve a centrar
scroll.refresh(); // si la raíz arrancó oculta y se muestra después
scroll.destroy();
```

`initTimeScroll` genera las opciones desde `data-min`/`data-max`, mantiene
`role="listbox"`/`aria-activedescendant` y emite `time-scroll-change` (burbujea)
al asentar el scroll. Normalmente no lo llames a mano: `initTimePicker` lo
monta cuando el markup lleva `data-m3-time-scroll` o `data-view="scroll"`, y
llama a `refresh()` al mostrarse si el contenedor estaba oculto. El orden visual de acciones arriba en vibrant es
CSS; el orden de tabulación sigue el DOM (acciones al final); si necesitas que
coincida, colócalas primero en el markup.

### Tooltip

`m3-tooltip` simple o `--rich`; `--arrow` añade el caret de 16 × 8 (base ×
alto) con el color del contenedor. La variante rica conserva
`surface-container`; el simple, `inverse-surface`. Con el behavior, un toque
corto abre la burbuja en táctil y se cierra al tocarla otra vez, al tocar fuera
o con `Esc`; el ratón y el teclado mantienen `:hover` y `:focus-visible`.

### Superficie

`m3-surface` + `--surface|lowest|low|container|high|highest`,
`--level-0…5` (tono + sombra de la escala), `--inverse`, `--outlined`,
`--shape-{none…full}` y `--pad-{none|sm|md|lg}`. Un rol explícito gana al tono
del nivel: `--low --level-3` es la combinación del menú.

### Tipografía e iconos

`m3-type-{display|headline|title|body|label}-{large|medium|small}` y
`m3-type--emphasized`; la familia se publica por rol en
`--md-sys-typescale-<rol>-font` y la altura de línea se adapta por `:lang`.
Ejes variables: `--md-sys-typescale-axis-{grade,width,slant}` (GRAD
−200..150, wdth 25..151, slnt −10..0) y utilidades `m3-type-axis--grade-low|high`, `--width-narrow|wide` y
`--slanted`; el consumidor debe servir Roboto Flex con esos ejes.
Iconos: `m3-icon` + `--18|20|24|32|40|48`, `--filled`, `--rounded` y `--sharp`;
el `GRAD` baja a −25 en modo oscuro y la baseline se compensa un 11,5 %.

### Movimiento

`--md-sys-motion-spatial-{fast,default,slow}` y `effects-*` publican curvas
spring generadas desde damping/stiffness de Compose Material3 1.5. En
navegadores con `linear()` se usan las 12 curvas `--md-sys-motion-spring-*`; en
el resto se conserva el fallback `cubic-bezier`. Las duraciones de esos tokens
son tiempos de asentamiento con umbral 0,1 % (Compose usa 1 %), no pasos de la
escala de 16 duraciones. El generador reproducible está en
`scripts/generate-springs.mjs` (solo en el repositorio, no se publica en npm).

## Vista previa

En línea: [design-system.ggalvez.cl](https://design-system.ggalvez.cl)
(galería en [/gallery.html](https://design-system.ggalvez.cl/gallery.html)).

En el repositorio, con cualquier servidor estático:

- `preview.html`: índice con una entrada por componente.
- `gallery.html`: layout **list-detail** con los 40 componentes agrupados por
  categoría, buscador, un único iframe reutilizado y deep links `#c-<id>`.
- `preview/<componente>.html`: la demo completa de ese componente.

No carga el portafolio ni Solid: es el contrato visual de la librería.

Los previews self-hostean Material Symbols, Roboto Flex y Roboto Mono en
`preview/fonts/` (subconjunto latin y solo los iconos usados). El paquete no las
incluye; en producción sirve las tuyas desde tu origen (ver «Tema»).

## Qué no incluye

- **Sin runtime obligatorio**: todo el CSS funciona sin JavaScript. Los módulos
  de `src/behaviors/` son mejoras progresivas (teclado, foco, posición) y su
  JSDoc indica qué se pierde sin ellos.
- **Sin framework**: no hay componentes de React, Solid, Svelte ni Vue; el
  contrato es HTML nativo + clases `m3-*`.
- **Tema propio**: incluye la paleta `violeta` (`[data-theme="violeta"]`); el consumidor puede sustituirla declarando todos los roles con sus propios `--md-sys-color-*`.
- **Bottom app bar**: implementada con FAB al final o centrado y sin la
  ocultación por scroll de Compose (`BottomAppBarScrollBehavior`), que
  exigiría runtime y conocer la dirección del scroll. Tampoco replica el
  cradle/notch de Android; el FAB se coloca dentro de la barra.
- **Guías internas y evidencia bruta de auditoría**: no se publican en el
  repositorio; `CONFORMANCE.md` resume las conclusiones públicas y el contrato
  es este README y el `CHANGELOG.md`.
- **Sin guías por componente**: este README es el contrato. El paquete incluye
  el código y las variables de cada componente documentadas en su CSS; las
  demos viven en el repositorio.
- **Deshabilitados**: el 38 % de M3 deja 3,06:1 en oscuro y 2,13:1 en claro en
  el anillo/punto del radio sobre `surface`; el botón deshabilitado mide
  3,03:1/2,06:1 sobre su contenedor al 10 %. WCAG 1.4.3 excluye los
  componentes inactivos; `prefers-contrast: more` los sube a `on-surface`
  pleno (≥7:1).
- **Tracking**: tres roles difieren ±0,05 px de la tabla del kit por el paso de
  px a `em`; el redondeo es intencional y no se cambia a ciegas.
- **`corner-full` 999 px**: el concepto M3 es “full”; 999 evita el recorte de
  Safari en cápsulas y hojas.

## Límites conocidos

Cinco límites son **geométricos**, no defectos de implementación:

| Límite | Por qué |
|---|---|
| Target del día de 40–45 px en calendarios de menos de 332 px | 7 columnas × 48 = 336 > 320; el navegador resuelve el solape por orden de pintado |
| Etiqueta de navigation bar de 65 px en una celda de 64 | 5 destinos en 320 px; se acepta la segunda línea |
| Tooltip sin volteo en CSS puro | No hay forma de medir el viewport desde una hoja de estilos; el behavior lo resuelve |
| Menú alineado con el `direction` del documento | `position-area` no refleja el `direction` del propio menú |
| Dial del time picker con target menor por debajo de 256 px | 12 círculos de 48 no caben en 220 |

Hay además P2 de guía aceptados (rol de Segmented button, modal del Date picker
con `<div>` en vez de `<dialog>`). Su detalle está documentado en la guía interna
del componente y no afecta al uso.

## Decisiones y límites

- **Roles legacy**: `background`, `on-background`, `surface-variant` y
  `surface-tint` se conservan por compatibilidad con M2. La UI nueva usa
  `surface`, `on-surface` y los `surface-container-*`.
- **Contraste**: `prefers-contrast: more` y `forced-colors: active` se cubren
  en `src/contrast.css` (textos, rellenos de rol y contenedores ≥7:1, foco y
  bordes); el nivel estándar no se altera sin la preferencia. Los overrides
  de color se limitan a la paleta por defecto y `data-theme`/`data-mode` deben
  ir en el mismo elemento: el modo redeclara la paleta del paquete.
- **Controles pequeños**: switch y radio animan el color con `effects-fast`
  (150 ms) para no desincronizarse del pomo o del transform; el resto de
  controles de selección usa `effects-default` (230 ms con spring; 200 ms de
  fallback). Es una excepción documentada, no un token nuevo.

## Tests

```bash
npm test
npm run validate:html
npm run size
npm run lint:js
npm run lint:css
```

La suite tiene 116 pruebas: comprueba los 12 roles fixed con sus valores, los
pares `on-*`, la igualdad entre el bloque oscuro y la copia de
`prefers-color-scheme`, los contenedores retonados, las 16 duraciones exactas,
las curvas spring generadas y su fallback, el espaciado en `px`, la tipografía
por rol e idioma, las variantes de icono, la selección y el overflow del button
group, la geometría del wavy lineal y circular, las seis formas y su orden de
vértices, los ejes variables de tipografía, el scroll de hora/minuto y que
ningún componente vuelva a fijar `GRAD` o duraciones en crudo.

`npm run size` comprueba el presupuesto del paquete: CSS ≤ 200 KiB gzip,
behaviors ≤ 78 KiB, tarball ≤ 400 KiB y desempaquetado ≤ 1,5 MiB.
`lint:js` (ESLint) vigila variables sin usar y asignaciones inútiles; `lint:css`
(Stylelint) impide selectores duplicados.

`validate:html` pasa `html-validate` sobre las 47 páginas con
`.htmlvalidate.json`: quedan activas las reglas de estructura, referencias y
accesibilidad. Se desactivan las de estilo (`void-style`, `doctype-style`,
`no-inline-style`, `no-trailing-whitespace`), `prefer-native-element` (controles
personalizados) y `no-redundant-role` (`ul[role="list"]` intencional en Safari y
`<dialog role="dialog">` redundante);
`form-dup-name` permite el nombre compartido de los checkbox. Los 9 usos de
ARIA que la 1.2 marca como obsoletos (`aria-disabled` en contenedores,
`aria-invalid` en radios) quedan como **aviso** (tope 9: un aviso más rompe
`validate:html`), no como error.

El test de **reflow** recorre las 47 páginas a 320 px con el texto al 200 % y
falla si la página gana scroll horizontal (WCAG 1.4.10 y 1.4.4); `preview/reflow.css`
hace que los contenedores cedan, el código largo se parta y `pre`/tablas
conserven su scroll propio.

La regresión visual es una suite aparte con Playwright y un fixture determinista:

```bash
npx playwright install chromium firefox webkit   # una vez por máquina
npm run test:visual               # capturas + comportamiento en Chromium
npm run test:matrix               # todo: capturas + comportamiento + axe
npm run test:ci                   # comportamiento + axe, sin capturas (CI)
npm run test:visual:update        # regenera las capturas de Chromium
```

Cubre 320/600/1440, claro/oscuro, RTL, texto al 200 % y reduced motion con
`preview/visual.html`, la galería de formas exactas y el time picker
(15 capturas, solo Chromium como referencia pixel a pixel) y 6 pruebas del time picker scroll que se ejecutan en **los tres
motores**: comportamiento, 320 px, destroy, contenedor oculto, teclado
repetido y reduced motion. En Firefox/WebKit se comprueba geometría y estado
real (campos, slot de 52, `scrollTop` con tolerancia de snap), no píxeles.
El time picker suma 6 referencias propias (esfera vibrant, esfera clara,
entrada, scroll y ambos a 320). Axe comprueba WCAG 2.1 y 2.2 A/AA sobre las 47
páginas (45 previews, portada y galería) en **Chromium y WebKit**, con
`target-size` activo, y falla con **cualquier** violación (WCAG y
best-practice). Las violaciones y los `incomplete` quedan en
`ds-reports/axe-annex/<motor>/<página>.json` para revisarlos (ver
`CONFORMANCE.md`, «Accesibilidad automatizada y revisión de `incomplete`»).
Además hay 7 pruebas de overlays en Chromium (foco inicial, ciclo de Tab en
las hojas, Escape y retorno) y 2 del scroll por teclado de las previews. Los
`color-contrast` incompletos de las previews se midieron píxel a píxel: los
fondos con degradado, scrim o capa de estado quedan documentados y el único
fallo real (el subtítulo de la tarjeta arrastrada) está corregido. Las
capturas viven en `tests/visual/__screenshots__/<motor>/.
La suite visual, `validate:html` y `lint:css` requieren Node 22.22+ (Playwright 1.65, axe, html-validate y Stylelint); el paquete CSS
sigue funcionando en Node 18. GitHub Actions ejecuta `npm test` y `test:ci`
en cada push a `main` y en cada PR (`.github/workflows/ci.yml`).
CI **no compara píxeles**: el rasterizado del runner no reproduce la base de
Debian y un umbral laxo dejaría pasar cambios de color. `test:ci` (321 pruebas)
ejecuta el comportamiento, axe y los overlays en `chromium`, axe y móvil en
`webkit`, y comportamiento y scroll/drag en Firefox/WebKit;
las 15 capturas viven en `chromium-visual` y son una puerta local en Chromium
(`test:visual`, umbral 0.03). Las capturas usan las fuentes self-host de la
demo; ya no dependen de un CDN, así que la base solo cambia con una revisión
del propio `.woff2` o del motor: si cambia, se regenera la base. Una actualización de fuente o motor puede requerir
regenerar las capturas de Chromium. La matriz suma **336** pruebas (15 capturas,
155 Chromium, 56 Firefox y 110 WebKit); `test:visual` ejecuta 170 y `test:ci` 321.

## Empaquetado

- `@gustavogalveza/design-system/components/<archivo>` y
  `@gustavogalveza/design-system/behaviors/<archivo>` exponen los CSS y los
  behaviors sin pasar por el índice completo.
- `npm run size` mide el CSS (siguiendo los `@import`), los 23 behaviors y el
  tarball real de `npm pack`; CI lo ejecuta en cada push y PR.
- Sin `dist` ni minificado: el paquete es CSS/JS legible y el consumidor
  minifica. Sin tipos: es CSS-only; `publint --strict` valida el empaquetado
  (`attw` no aplica porque no hay tipos que comprobar).

## Publicación

`npm publish` ejecuta `prepublishOnly` → `release:check`: unitarios, matriz,
`publint --strict` y `npm pack --dry-run`. El workflow
`.github/workflows/release.yml` corre lo mismo en cada tag `v*` y publica con
**Trusted Publishing** (OIDC): pide `id-token: write`, usa Node 24 (npm ≥
11.5.1) y no guarda ningún token de larga duración. En npmjs.com, el paquete
debe tener configurado el publicador de GitHub Actions
(`Gustavogalvez/design-system`, workflow `release.yml`). Marca **`npm publish`**
además de *stage*: desde 2026-09-03 las configuraciones nuevas nacen solo con
`npm stage publish`. La configuración **caduca si no publica en 2 días** y no
se puede editar: si algo está mal, se borra y se crea otra. El paquete ya
existe, así que no hace falta un primer publish manual.

El tag se empuja aparte (el workflow se dispara con él); si el tag ya existía
antes de este workflow, hay que moverlo a `main`, porque un re-run reutiliza el
YAML del commit viejo:

```bash
git switch main && git pull --ff-only
git push --delete origin vX.Y.Z
git tag -d vX.Y.Z
git tag -a vX.Y.Z -m "X.Y.Z — …"
git push origin vX.Y.Z
```
 Después se crea la GitHub Release con la sección del CHANGELOG. Si npm
rechaza la publicación, la release se crea con una nota y el run termina en
rojo; si la versión ya está publicada no se reintenta y la release no lleva
nota.
