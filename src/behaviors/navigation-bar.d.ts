export interface NavigationBarController {
  element: Element;
  destroy(): void;
}

export interface NavigationBarOptions {
  scrollContainer?: Element | null;
  hideOnScroll?: boolean;
}

/**
 * Atributo declarativo del elemento `.m3-navigation-bar`:
 * `data-m3-navigation-bar-scroll="#selector"` apunta al contenedor de scroll
 * (por ejemplo un `<main>` hermano); un selector inválido se ignora.
 */
export type NavigationBarScrollAttribute = "data-m3-navigation-bar-scroll";

export function arrowStep(key: string, rtl?: boolean): -1 | 0 | 1;

export function nextHiddenOnScroll(
  previousY: number,
  currentY: number,
  hidden: boolean,
  threshold?: number,
): boolean;

/**
 * Inicializa una navigation bar. El contenedor de scroll se toma de
 * `options.scrollContainer`, del atributo `data-m3-navigation-bar-scroll`
 * (selector CSS, ignorado si es inválido), de un ancestro con overflow o de
 * `window`.
 */
export function initNavigationBar(
  root: Element,
  options?: NavigationBarOptions,
): NavigationBarController;

export function initAllNavigationBars(
  scope?: Document | Element,
): NavigationBarController[];
