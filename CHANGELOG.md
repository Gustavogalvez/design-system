# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/)
y versionado [SemVer](https://semver.org/lang/es/).

## 0.1.1 — 2026-12-02

Mismo contenido que la 0.1.0. Se publica después de que el flujo de doble factor
retuviera la 0.1.0 en el registro; no hay cambios funcionales.

## 0.1.0 — 2026-12-02

Primera versión pública. Implementación **independiente y no oficial** de
Material 3 Expressive; el catálogo completo está auditado componente a
componente.

### Licencias

- Código: MIT. Ver `LICENSE`.

### Añadido

- **36 componentes** con clases `m3-*` estables: app bar, badge, bottom sheet,
  button, button group, card, carousel, checkbox, chip, date picker, dialog,
  divider, extended FAB, FAB, FAB menu, field, icon button, list, loading
  indicator, menu, navigation bar, navigation drawer, navigation rail, progress,
  radio, search, segmented button, side sheet, slider, snackbar, split button,
  switch, tabs, time picker, toolbar y tooltip.
- **Tokens** `--md-sys-*` (color, tipografía, forma, elevación, movimiento) y
  paleta por defecto con tema claro y oscuro.
- **12 behaviors** ESM sin dependencias en `src/behaviors/`: tabs, tooltip,
  carousel, navigation drawer, side sheet, bottom sheet, FAB menu, menu, toolbar,
  date picker, time picker y search. Nueve se autoinicializan al importarse;
  `globalThis.__M3_MANUAL_INIT__ = true` lo desactiva.

### Accesibilidad

- Target mínimo de 48 px, anillos de foco visibles, estados que no dependen solo
  del color, `forced-colors` y `prefers-reduced-motion` en todo el catálogo.
- Verificado a 200 % de texto, 320 px de ancho y en RTL.

### Limitaciones conocidas

Ver «Límites conocidos» en el README.
