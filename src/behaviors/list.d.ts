export interface ListController {
  destroy(): void;
}

export function initialIndex(checked: boolean[]): number;

export function nextListIndex(
  current: number,
  key: string,
  length: number,
  rtl?: boolean,
): number | null;

export function initList(
  group: Element,
  options?: { rtl?: boolean | null },
): ListController;

export function initLists(scope?: Document | Element): ListController[];
