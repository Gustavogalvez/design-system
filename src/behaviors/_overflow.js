/**
 * Medición de desbordamiento compartida por button group y toolbar.
 *
 * Calcula cuántos ítems caben dejando espacio para el indicador de overflow.
 * Es una función pura: recibe anchos medidos y devuelve el reparto. No toca el
 * DOM, así que se puede probar sin navegador.
 *
 * @param {number[]} widths Anchos medidos de los ítems.
 * @param {number} gap Separación entre ítems.
 * @param {number} available Ancho disponible.
 * @param {number} overflowWidth Ancho del indicador.
 * @returns {{visibleCount: number, overflow: boolean}}
 */
export function computeOverflow(widths, gap, available, overflowWidth) {
  if (widths.length === 0) return { visibleCount: 0, overflow: false };

  const total = widths.reduce(
    (sum, width, index) => sum + width + (index === 0 ? 0 : gap),
    0,
  );
  if (total <= available) {
    return { visibleCount: widths.length, overflow: false };
  }

  const budget = available - overflowWidth - gap;
  let used = 0;
  let visibleCount = 0;
  for (const width of widths) {
    const next = used + (visibleCount === 0 ? 0 : gap) + width;
    if (next > budget) break;
    used = next;
    visibleCount += 1;
  }
  return { visibleCount, overflow: true };
}
