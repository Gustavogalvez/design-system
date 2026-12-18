export interface BottomAppBarController {
  element: Element;
  destroy(): void;
}

export interface BottomAppBarOptions {
  scrollContainer?: Element | null;
  hideOnScroll?: boolean;
}

export function nextHiddenOnScroll(
  previousY: number,
  currentY: number,
  hidden: boolean,
  threshold?: number,
): boolean;

export function initBottomAppBar(
  root: Element,
  options?: BottomAppBarOptions,
): BottomAppBarController;

export function initAllBottomAppBars(
  scope?: Document | Element,
): BottomAppBarController[];
