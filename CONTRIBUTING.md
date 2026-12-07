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

## Conducta

Sé directo con el código y respetuoso con las personas. Las revisiones señalan
defectos medibles, no gustos. El detalle está en
[`CODE_OF_CONDUCT.md`](./CODE_OF_CONDUCT.md).

Para bugs y propuestas usa las plantillas de issue del repositorio.
