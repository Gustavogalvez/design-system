/**
 * Navigation rail — comportamiento opcional para `.m3-navigation-rail`.
 *
 * Añade el menú que alterna collapsed/expanded, las flechas entre destinos y
 * Escape para contraer. Emite `navigation-rail:toggle` en el rail (burbujea).
 */

export interface NavigationRailOptions {
  /** Escape contrae el rail o cierra el modal y devuelve el foco. Por defecto `true`. */
  readonly collapseOnEscape?: boolean;
  /** Al expandir u abrir, lleva el foco al primer destino. Por defecto `false`;
   *  el rail modal siempre enfoca el panel. */
  readonly focusFirstItemOnExpand?: boolean;
}

export interface NavigationRailController {
  /** Rail conectado. */
  readonly root: HTMLElement;
  /** Estado actual. */
  readonly expanded: boolean;
  /** Expande y actualiza `aria-expanded`. */
  expand(): this;
  /** Contrae y actualiza `aria-expanded`. */
  collapse(): this;
  /** Alterna el estado. */
  toggle(): this;
  /** Desconecta los listeners y libera el registro. */
  destroy(): void;
}

/** `event.detail` de `navigation-rail:toggle`. */
export interface NavigationRailToggleDetail {
  expanded: boolean;
}

declare global {
  interface HTMLElementEventMap {
    "navigation-rail:toggle": CustomEvent<NavigationRailToggleDetail>;
  }
}

/** Inicializa un rail. Idempotente. */
export function initNavigationRail(
  root: HTMLElement,
  options?: NavigationRailOptions
): NavigationRailController | null;

/** Inicializa todos los rails con menú dentro de `root`. */
export function initNavigationRails(
  root?: ParentNode,
  options?: NavigationRailOptions
): Array<NavigationRailController | null>;
