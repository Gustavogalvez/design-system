export interface ListController {
  destroy(): void;
}

export interface RovingListController {
  destroy(): void;
}

export function initialIndex(checked: boolean[]): number;

export function selectionChanges(
  items: Array<{ role: string | null; checked: boolean }>,
  index: number,
): Array<[number, boolean]>;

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

export function initRovingList(
  group: Element,
  options?: { rtl?: boolean | null },
): RovingListController;

export function initRovingLists(
  scope?: Document | Element,
): RovingListController[];
