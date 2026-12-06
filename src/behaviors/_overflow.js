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

/**
 * Ancho disponible real: el máximo declarado (si es un número) o el contenido
 * del padre, menos el padding de la barra. `max-inline-size` puede ser un
 * `min(...)` no parseable; en ese caso manda el padre.
 * @param {number} parentContent
 * @param {number} maxInline
 * @param {number} paddingStart
 * @param {number} paddingEnd
 * @returns {number}
 */
export function availableWidth(
  parentContent,
  maxInline,
  paddingStart,
  paddingEnd,
) {
  const limit = Number.isFinite(maxInline)
    ? Math.min(maxInline, parentContent)
    : parentContent;
  return limit - paddingStart - paddingEnd;
}

/**
 * Coste real de un ítem en la fila: caja + márgenes (el flex gap se suma
 * aparte). Sin los márgenes el reparto dejaba acciones fuera de la barra.
 * @param {number} width
 * @param {number} marginStart
 * @param {number} marginEnd
 * @returns {number}
 */
export function itemCost(width, marginStart, marginEnd) {
  return width + marginStart + marginEnd;
}
