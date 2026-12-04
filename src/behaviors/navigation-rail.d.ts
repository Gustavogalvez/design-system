/**
 * Navigation rail — comportamiento opcional para `.m3-navigation-rail`.
 *
 * Añade el menú que alterna collapsed/expanded, las flechas entre destinos,
 * Space/Enter, Escape para contraer y el modal (foco, scrim, scroll). Emite
 * `navigation-rail:toggle` en el rail (burbujea).
 */

export interface NavigationRailOptions {
  /** Escape contrae el rail o cierra el modal y devuelve el foco. Por defecto `true`. */
  readonly collapseOnEscape?: boolean;
  /** Al expandir un rail standard, lleva el foco al primer destino. Por
   *  defecto `false`. En modal el foco inicial va al primer interactivo:
   *  menú, FAB o destino, en orden DOM. */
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
  /** Desconecta los listeners, libera el registro y restaura el DOM que tocó. */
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

/** Inicializa todos los `.m3-navigation-rail` del ámbito. */
export function initNavigationRails(
  root?: ParentNode,
  options?: NavigationRailOptions
): Array<NavigationRailController | null>;
