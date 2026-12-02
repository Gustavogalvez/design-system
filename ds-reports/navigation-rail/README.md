# Informes de auditoría — Navigation rail

Un informe por característica, cada uno con su agente adversario y su ronda de
re-verificación sobre la rama `feat/nav-rail-expressive`:

| Informe | Característica |
|---|---|
| `verificacion.md` | Resumen y estado final de todas |
| `geometria-expanded.md` | Medidas, tokens y variantes |
| `color.md` | Roles, capas y contraste |
| `tipografia.md` | Escala, líneas y zoom |
| `estados.md` | Hover, foco, activo, pulsado, reduced y alto contraste |
| `menu-behavior.md` | Menú, teclado, tipos y alcance |
| `modal.md` | Scrim, foco atrapado, fondo inerte y cierre |
| `fab-badges.md` | FAB anidado y badges |
| `conformidad.md` | Correspondencia con la guía de M3 |
| `accesibilidad.md` | Árbol de accesibilidad y WCAG |
| `modificadores.md` | `--narrow`, `--divided`, `--elevated`, `--center` |

Estado: **0 P1 y 0 P2 abiertos**. Los P3 que quedan son de maqueta o de
documentación y están listados en cada informe.

Los artefactos de medición (capturas por fotograma, volcados JSON y los scripts
de los subagentes) se quedan fuera del repositorio para no engordar el paquete;
las cifras que producen están citadas en el texto de cada informe. Los probes
reproducibles del proyecto viven en `preview/` y en el workspace.
