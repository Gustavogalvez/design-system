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

## Proceso

1. Una rama por componente o corrección: `feat/<componente>`, `fix/<tema>`.
2. Toca solo los archivos de tu componente: `src/components/<x>.css`,
   `preview/<x>.html` y, si hace falta, `src/behaviors/<x>.js`. La integración
   en `src/index.css` y `preview.html` la hace quien mantiene.
3. Añade o actualiza la preview autónoma: es el contrato visual del componente.
4. Un commit por entrega, con el DCO.

## Conducta

Sé directo con el código y respetuoso con las personas. Las revisiones señalan
defectos medibles, no gustos.
