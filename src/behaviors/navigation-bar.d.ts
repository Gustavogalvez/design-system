export interface NavigationBarController {
  element: Element;
  destroy(): void;
}

export interface NavigationBarOptions {
  scrollContainer?: Element | null;
  hideOnScroll?: boolean;
}

export function arrowStep(key: string, rtl?: boolean): -1 | 0 | 1;

export function nextHiddenOnScroll(
  previousY: number,
  currentY: number,
  hidden: boolean,
  threshold?: number,
): boolean;

export function initNavigationBar(
  root: Element,
  options?: NavigationBarOptions,
): NavigationBarController;

export function initAllNavigationBars(
  scope?: Document | Element,
): NavigationBarController[];
