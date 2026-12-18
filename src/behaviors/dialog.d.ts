/**
 * Dialog — región con scroll accesible.
 *
 * Añade `tabindex`, `role="region"` y nombre al `.m3-dialog__body` cuando
 * desborda; restaura los atributos al destruir. Autoinicializa salvo
 * `globalThis.__M3_MANUAL_INIT__`.
 */

export interface DialogController {
  readonly root: Element;
  readonly body: Element;
  /** `true` mientras el cuerpo desborda y mantiene los atributos. */
  readonly isScrollable: boolean;
  /** `true` mientras el cuerpo tiene `scrollTop > 0`. */
  readonly isScrolled: boolean;
  /** Vuelve a medir el cuerpo (tras cambiar el contenido). */
  refresh(): void;
  destroy(): void;
}

export function initDialog(root: Element): DialogController | null;

export function initAllDialogs(scope?: Document | ShadowRoot | Element): DialogController[];
