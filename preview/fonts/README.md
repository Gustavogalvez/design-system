# Fuentes de la demo

Los `.woff2` de este directorio son subconjuntos de Roboto Flex (variable),
Roboto Mono 400 y Material Symbols Outlined, servidos por Google Fonts bajo
Apache License 2.0 (ver `LICENSE.txt`). **No forman parte del paquete npm**:
`preview/` queda fuera de `files`.

## Regenerar los iconos

1. Inventario real: abrir las 47 páginas y recoger el texto de los elementos
   cuya familia calculada sea `Material Symbols Outlined` (incluye los iconos
   que inyectan los behaviors). Los literales de `src/behaviors/*.js` también
   cuentan.
2. Pedir el subconjunto a Google Fonts con `icon_names=` (lista separada por
   comas) y descargar el `woff2`.
3. Sustituir `icons.woff2`. `tests/visual/local-fonts.spec.mjs` recorre las 47
   páginas y mide todos los iconos con canvas: un nombre fuera del subconjunto
   se pinta como palabra y el test falla.
4. Presupuesto: las cuatro fuentes deben sumar ≤ 500 KiB
   (`tests/fonts.test.mjs`).
