/**
 * Truncation — copia a `title` el texto recortado por elipsis o `line-clamp`.
 * Los elementos que el CSS recorta por diseño se autoinicializan; el resto usa
 * `data-m3-truncation`. Sin eventos personalizados.
 */

export interface TruncationController {
  /** Elemento con `data-m3-truncation`. */
  readonly element: Element;
  /** Vuelve a medir y actualiza el `title`. */
  refresh(): void;
  /** Deja de observar y retira el `title` si lo puso el módulo. */
  destroy(): void;
}

/** Conecta un elemento truncable; idempotente. */
export function initTruncation(element: Element): TruncationController | null;

/** Inicializa los `[data-m3-truncation]` del ámbito. */
export function initAllTruncations(
  scope?: Document | ShadowRoot | Element,
): TruncationController[];
