/**
 * Disabled — quita del orden de tabulación los `[aria-disabled="true"]`.
 * Sin eventos personalizados.
 */

export interface DisabledController {
  /** Elemento deshabilitado observado. */
  readonly element: Element;
  /** Restaura el `tabindex` previo. */
  destroy(): void;
}

/** Conecta un elemento; `null` si no es enfocable o no está deshabilitado. */
export function initDisabled(element: Element): DisabledController | null;

/** Inicializa los deshabilitados del ámbito y observa cambios dinámicos. */
export function initAllDisabled(
  scope?: Document | ShadowRoot | Element,
): DisabledController[];
