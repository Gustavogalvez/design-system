/**
 * Política de selección de un menú, separada del DOM.
 *
 * `_menu-selection.js` no es un behavior público: lo usa `menu.js` para
 * decidir qué ítems cambian de `aria-checked` y si el menú debe cerrarse.
 * Al no depender del DOM se puede probar sin un navegador.
 *
 * Un ítem se describe como `{ role, checked }`; el rol es el `role` ARIA del
 * elemento (`menuitemradio`, `menuitemcheckbox` o `menuitem`).
 */

const SELECTABLE_ROLES = new Set(["menuitemradio", "menuitemcheckbox"]);

/**
 * Cambios de `checked` que produce activar `items[index]`.
 *
 * - `single`: el ítem activado pasa a `true` y los del **mismo rol** a
 *   `false`; un radio ya marcado sigue marcado.
 * - `multiple`: solo un `menuitemcheckbox` alterna su estado.
 * - Cualquier otro caso no cambia nada.
 *
 * @param {Array<{ role: string | null, checked: boolean }>} items
 * @param {number} index
 * @param {string | undefined} mode
 * @returns {Array<[number, boolean]>} pares índice → nuevo estado.
 */
export function checkedChanges(items, index, mode) {
  const target = items[index];
  if (!target || !SELECTABLE_ROLES.has(target.role)) return [];

  if (mode === "single") {
    return items
      .map((item, position) =>
        item.role === target.role ? [position, position === index] : null,
      )
      .filter(Boolean);
  }

  if (mode === "multiple" && target.role === "menuitemcheckbox") {
    return [[index, !target.checked]];
  }

  return [];
}

/**
 * Un menú de selección múltiple permanece abierto; el resto se cierra tras
 * activar un ítem.
 *
 * @param {string | undefined} mode
 * @returns {boolean}
 */
export function closesOnSelect(mode) {
  return mode !== "multiple";
}

/**
 * Aplica los cambios calculados a una colección con `setAttribute`.
 * Separado de `menu.js` para poder probar la aplicación sin DOM real.
 *
 * @template {{ setAttribute: (name: string, value: string) => void }} T
 * @param {T[]} items
 * @param {Array<[number, boolean]>} changes
 * @returns {T[]}
 */
export function applyCheckedChanges(items, changes) {
  for (const [index, checked] of changes) {
    items[index]?.setAttribute("aria-checked", String(checked));
  }
  return items;
}
