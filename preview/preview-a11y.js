// Las previews son documentación estática: los bloques de código y algunos
// contenedores de componentes desbordan con scroll. Este script los hace
// alcanzables por teclado (WCAG 2.1.1) y les da un foco visible, sin tocar el
// CSS de los componentes.
function isScrollable(element) {
  const style = getComputedStyle(element);
  const vertical =
    /(auto|scroll)/.test(style.overflowY) &&
    element.scrollHeight > element.clientHeight + 1;
  const horizontal =
    /(auto|scroll)/.test(style.overflowX) &&
    element.scrollWidth > element.clientWidth + 1;
  return vertical || horizontal;
}

const FOCUSABLE =
  "a[href], button, input, select, textarea, [tabindex]:not([tabindex='-1'])";

function isVisible(element) {
  if (typeof element.checkVisibility === "function") {
    return element.checkVisibility({
      checkOpacity: false,
      checkVisibilityCSS: true,
    });
  }
  return element.getClientRects().length > 0;
}

function hasFocusableContent(element) {
  return [...element.querySelectorAll(FOCUSABLE)].some(
    (candidate) =>
      !candidate.matches(":disabled") &&
      isVisible(candidate) &&
      !candidate.closest("[aria-hidden='true'], [inert]"),
  );
}

function markScrollable() {
  // Al ensanchar, una región puede dejar de desbordar: se retira el tab stop
  // que añadimos nosotros (nunca uno propio del marcado).
  for (const element of document.querySelectorAll("[data-preview-scroll]")) {
    if (isScrollable(element)) continue;
    if (element.dataset.previewScrollOriginal === "-1") {
      element.setAttribute("tabindex", "-1");
    } else {
      element.removeAttribute("tabindex");
    }
    delete element.dataset.previewScroll;
    delete element.dataset.previewScrollOriginal;
  }

  for (const element of document.querySelectorAll("body *")) {
    if (element.closest("[aria-hidden='true'], [inert]")) continue;
    if (hasFocusableContent(element)) continue;
    if (!isScrollable(element)) continue;
    const explicit = element.getAttribute("tabindex");
    // Un tabindex="-1" en una región con scroll no la hace alcanzable con Tab;
    // se promociona a 0. Cualquier otro valor explícito se respeta.
    if (explicit !== null && explicit !== "-1") continue;
    if (explicit === "-1") element.dataset.previewScrollOriginal = "-1";
    element.tabIndex = 0;
    element.dataset.previewScroll = "";
  }
}

function start() {
  const style = document.createElement("style");
  style.textContent =
    "[data-preview-scroll]:focus-visible{outline:2px solid var(--md-sys-color-primary);outline-offset:2px;}";
  document.head.append(style);
  markScrollable();
  document.fonts?.ready.then(markScrollable);
  new ResizeObserver(markScrollable).observe(document.documentElement);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start);
} else {
  start();
}
