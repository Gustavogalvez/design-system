/**
 * Navigation drawer — drawer modal de Material 3 Expressive.
 *
 * Emite `navigation-drawer:open` y `navigation-drawer:close` en el root
 * (burbujean).
 *
 * Atributos leídos del DOM:
 *   `data-navigation-drawer-lock-scroll="false"`,
 *   `data-navigation-drawer-close-on-navigate="false"`,
 *   `data-navigation-drawer-swipe="false"`,
 *   `data-navigation-drawer-isolate-background="false"` y
 *   `data-navigation-drawer-initial-focus="<selector>"`.
 *
 * Dismissible: `<nav class="m3-navigation-drawer m3-navigation-drawer--standard
 * m3-navigation-drawer--dismissible" data-navigation-drawer-dismissible>` y un
 * disparador `[data-navigation-drawer-dismissible-toggle="<id>"]`. El estado
 * cerrado usa `.m3-navigation-drawer--closed` + `inert` + `aria-hidden`.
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
  /** Permite cerrar el modal deslizando hacia el borde de anclaje. Por defecto `true`. */
  swipeToClose?: boolean;
  /** Marca con `inert` los hermanos del modal mientras está abierto. Por defecto `true`. */
  isolateBackground?: boolean;
}

export interface NavigationDrawerSwipeGesture {
  deltaX?: number;
  deltaY?: number;
  rtl?: boolean;
  threshold?: number;
}

/** Decide si un gesto táctil horizontal descarta el drawer modal. */
export function shouldDismissSwipe(gesture?: NavigationDrawerSwipeGesture): boolean;

export interface NavigationDrawerCloseOptions {
  restoreFocus?: boolean;
}

/** `event.detail` de `navigation-drawer:open` y `navigation-drawer:close`. */
export interface NavigationDrawerEventDetail {
  drawer: NavigationDrawer;
}

export class NavigationDrawer {
  /**
   * @param root Contenedor modal con `data-navigation-drawer` y un
   * `[role="dialog"]`, o `<nav>` standard con `.m3-navigation-drawer--dismissible`
   * / `data-navigation-drawer-dismissible` (sin diálogo). Reinstanciar el mismo
   * root devuelve la instancia existente.
   */
  constructor(root: HTMLElement, options?: NavigationDrawerOptions);

  readonly root: HTMLElement;
  readonly dialog: Element;
  readonly scrim: Element | null;
  readonly id: string;
  readonly isDismissible: boolean;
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

/** Inicializa los `[data-navigation-drawer]` y los `.m3-navigation-drawer--dismissible` del ámbito. */
export function initNavigationDrawers(
  scope?: ParentNode,
): NavigationDrawer[];
