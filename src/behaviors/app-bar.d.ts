export interface AppBarController {
  element: Element;
  destroy(): void;
}

export interface AppBarOptions {
  scrollContainer?: Element | null;
}

export function collapseFraction(
  scrollTop: number,
  expandedHeight: number,
  collapsedHeight?: number,
): number;

export function cubicBezier(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  progress: number,
): number;

export function titleAlphas(fraction: number): {
  expanded: number;
  collapsed: number;
};

export function nextCollapseState(
  scrollTop: number,
  expandedHeight: number,
  collapsedHeight?: number,
  latched?: boolean,
): { fraction: number; latched: boolean };

export function settleTarget(fraction: number): 0 | 1;

export function isCollapsed(fraction: number): boolean;

export function initAppBar(
  root: Element,
  options?: AppBarOptions,
): AppBarController;

export function initAllAppBars(scope?: Document | Element): AppBarController[];
