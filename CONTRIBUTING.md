# Contribuir

Gracias por el interés. Todo el proyecto —código, previews y textos del
repositorio— se distribuye bajo **MIT**.

Al enviar un pull request aceptas que tu contribución se licencie bajo esos
mismos términos (**inbound = outbound**). No hace falta firmar un CLA.

## Developer Certificate of Origin

Cada commit debe ir firmado con el DCO 1.1
(<https://developercertificate.org/>):

```bash
git commit -s -m "feat(button): ..."
```

Eso añade al mensaje:

```
Signed-off-by: Tu Nombre <tu@email>
```

La firma certifica que tienes derecho a enviar ese código con la licencia del
proyecto. Los PR sin firma no se aceptan.

Los PR automáticos de **Dependabot** están exentos: no añaden `Signed-off-by`;
su verificación es el CI, que corre igual que en cualquier cambio.

## Proceso

1. Una rama por componente o corrección: `feat/<componente>`, `fix/<tema>`.
2. Toca solo los archivos de tu componente: `src/components/<x>.css`,
   `preview/<x>.html` y, si hace falta, `src/behaviors/<x>.js`. La integración
   en `src/index.css` y `preview.html` la hace quien mantiene.
3. Añade o actualiza la preview autónoma: es el contrato visual del componente.
4. Un commit por entrega, con el DCO.

## Verificación antes del PR

```bash
npm test
npm run lint:js
npm run lint:css
npm run validate:html
npm run size
npx playwright install chromium firefox webkit
npm run test:ci
```

`npm run test:visual` es una puerta local opcional (capturas); no se exige en el
PR si el render no cambia.

## Suite y puertas de calidad

```bash
npm test
npm run lint:js
npm run lint:css
npm run validate:html
npm run size
npm run test:visual        # capturas + comportamiento en Chromium (puerta local)
npm run test:visual:update # regenera las capturas de Chromium
npm run test:matrix        # todo: capturas + comportamiento + axe
npm run test:ci            # comportamiento + axe en Chromium, Firefox y WebKit
```

- **Unitarios** (`npm test`, 495 pruebas): roles `fixed`, pares `on-*`, bloque
  oscuro frente a `prefers-color-scheme`, contenedores retonados, 16 duraciones,
  curvas spring y fallback, espaciado en `px`, tipografía por rol e idioma,
  variantes de icono, button group, wavy, formas, ejes variables, time scroll
  y las guardas de previews/galería. Incluye pruebas DOM que lanzan Chromium de
  Playwright: se omiten si no hay ejecutable local (`npx playwright install
  chromium`) y el job unitario de CI instala Chromium para ejecutarlas.
- **`validate:html`**: `html-validate` sobre las 48 páginas. Quedan activas las
  reglas de estructura, referencias y accesibilidad; se desactivan las de estilo
  (`void-style`, `doctype-style`, `no-inline-style`, `no-trailing-whitespace`),
  `prefer-native-element` y `no-redundant-role`. Los 9 avisos de ARIA obsoleta
  son el tope: uno más rompe la puerta. Las previews comparten
  `preview/preview.css` y `preview/preview-shell.js`; `preview/visual.html`
  queda fuera del shell para conservar el fixture de capturas y axe claro se
  cubre con `tests/visual/a11y-light.spec.mjs`.
- **Reflow**: recorre las 48 páginas a 320 px con el texto al 200 % y falla si
  aparece scroll horizontal.
- **Playwright**: 15 capturas en `chromium-visual` (320/600/1440, claro/oscuro,
  RTL, 200 %, reduced motion, formas y time picker), comportamiento en
  Chromium/Firefox/WebKit y axe WCAG 2.1 y 2.2 A/AA en Chromium y WebKit.
  Matriz completa: **650** pruebas (15 capturas + 284 Chromium + 124 Firefox +
  227 WebKit); `test:visual` 299; `test:ci` 635 (4 omitidos). Las capturas viven en
  `tests/visual/__screenshots__/<motor>/`; si cambia un `.woff2` o el motor,
  se regeneran con `test:visual:update`. Las violaciones e `incomplete` de axe
  quedan en `ds-reports/axe-annex/<motor>/<página>.json` (ver `CONFORMANCE.md`).
- **CI** (`.github/workflows/ci.yml`) ejecuta `npm test` y `test:ci` en cada
  push a `main` y en cada PR. `test:ci` corre con `fullyParallel` y 4 workers
  en CI; la caché de navegadores de Playwright se indexa por versión de
  `@playwright/test` (no por el lock completo) para no invalidarla en cada
  bump. No compara píxeles: las capturas son una puerta local de Chromium
  (umbral 0.03). Los `color-contrast` incompletos de axe se revisaron píxel a
  píxel; ver `CONFORMANCE.md`.
- La suite visual, `validate:html` y `lint:css` requieren Node 22.22+; el
  paquete CSS sigue funcionando en Node 18.

## Empaquetado

- `@gustavogalveza/design-system/components/<archivo>` y
  `@gustavogalveza/design-system/behaviors/<archivo>` exponen CSS y behaviors
  sin pasar por el índice completo.
- `npm run size` mide el CSS (siguiendo los `@import`), los behaviors y el
  tarball real de `npm pack`: CSS ≤ 240 KiB gzip, behaviors ≤ 116 KiB, tarball
  ≤ 450 KiB y desempaquetado ≤ 1,75 MiB. Límites revisados en Unreleased tras
  el refinamiento M3 Expressive de los 37 componentes.
- Sin `dist` ni minificado: el paquete publica fuentes CSS/JS legibles y los
  `.d.ts` de los behaviors (26 públicos más `_shared.d.ts`); el consumidor
  minifica. `publint --strict` valida el empaquetado y no hay build de tipos
  compilados (`attw` no aplica a declaraciones fuente sin `dist`).

## Publicación

`npm publish` ejecuta `prepublishOnly` → `release:check`: unitarios, lints,
`size`, matriz, `publint --strict` y `npm pack --dry-run`. El workflow
`.github/workflows/release.yml` corre lo mismo en cada tag `v*` y publica con
**Trusted Publishing** (OIDC): pide `id-token: write`, usa Node 24 (npm ≥
11.5.1) y no guarda tokens de larga duración. El paso explícito de
`release:check` actúa de puerta y el publish usa `npm publish --ignore-scripts`
para no repetirlo otra vez vía `prepublishOnly` (ese hook sigue protegiendo el
publish manual); `setup-node` cachea npm y la caché de navegadores se indexa
por versión de Playwright. En npmjs.com el paquete debe
tener configurado el publicador de GitHub Actions (`Gustavogalvez/design-system`,
workflow `release.yml`). Marca **`npm publish`** además de *stage*: desde
2026-09-03 las configuraciones nuevas nacen solo con `npm stage publish`. La
configuración caduca si no publica en 2 días y no se puede editar: si algo
falla se borra y se crea otra. El paquete ya existe, así que no hace falta un
primer publish manual.

El tag se empuja aparte (el workflow se dispara con él); si el tag ya existía
antes del workflow, hay que moverlo a `main` porque un re-run reutiliza el YAML
del commit viejo:

```bash
git switch main && git pull --ff-only
git push --delete origin vX.Y.Z
git tag -d vX.Y.Z
git tag -a vX.Y.Z -m "X.Y.Z — …"
git push origin vX.Y.Z
```

Después se crea la GitHub Release con la sección del CHANGELOG. Si npm rechaza
la publicación, la release se crea con una nota y el run termina en rojo; si la
versión ya está publicada no se reintenta y la release no lleva nota.

## Conducta

Sé directo con el código y respetuoso con las personas. Las revisiones señalan
defectos medibles, no gustos. El detalle está en
[`CODE_OF_CONDUCT.md`](./CODE_OF_CONDUCT.md).

Para bugs y propuestas usa las plantillas de issue del repositorio.
