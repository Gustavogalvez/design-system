/**
 * Navigation drawer — drawer modal de Material 3 Expressive.
 *
 * Emite `navigation-drawer:open` y `navigation-drawer:close` en el root
 * (burbujean).
 *
 * Atributos leídos del DOM:
 *   `data-navigation-drawer-lock-scroll="false"`,
 *   `data-navigation-drawer-close-on-navigate="false"` y
 *   `data-navigation-drawer-initial-focus="<selector>"`.
 */

export interface NavigationDrawerOptions {
  /**
   * Selector del primer elemento enfocado; `"self"` enfoca el panel.
   * Por defecto, el primer destino.
   */
  initialFocus?: string | null;
  /** Devuelve el foco al disparador al cerrar. Por defecto `true`. */
  returnFocus?: boolean;
  /** Cierra al elegir un destino. Por defecto `true`. */
  closeOnNavigate?: boolean;
  /** Bloquea el scroll de la página. Por defecto `true`. */
  lockScroll?: boolean;
}

export interface NavigationDrawerCloseOptions {
  restoreFocus?: boolean;
}

/** `event.detail` de `navigation-drawer:open` y `navigation-drawer:close`. */
export interface NavigationDrawerEventDetail {
  drawer: NavigationDrawer;
}

export class NavigationDrawer {
  /**
   * @param root Contenedor con `data-navigation-drawer` y un `[role="dialog"]`.
   * Reinstanciar el mismo root devuelve la instancia existente.
   */
  constructor(root: HTMLElement, options?: NavigationDrawerOptions);

  readonly root: HTMLElement;
  readonly dialog: Element;
  readonly scrim: Element | null;
  readonly id: string;
  options: Required<NavigationDrawerOptions>;
  isOpen: boolean;

  open(opener?: HTMLElement | null): this;
  close(options?: NavigationDrawerCloseOptions): this;
  toggle(opener?: HTMLElement | null): this;
  destroy(): void;
}

/** Inicializa (o devuelve) un drawer; `null` si no hay root. */
export function initNavigationDrawer(
  root: HTMLElement | null | undefined,
  options?: NavigationDrawerOptions,
): NavigationDrawer | null;

/** Inicializa los `[data-navigation-drawer]` del ámbito. */
export function initNavigationDrawers(
  scope?: ParentNode,
): NavigationDrawer[];
