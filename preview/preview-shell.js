/* Shell de documentación — Material 3 Expressive (demo-only, no npm).
 * Script clásico en <head>: detecta embebido y aplica el tema antes del
 * primer pintado; el resto se inicializa cuando el DOM está listo. */
(function () {
  "use strict";

  var STORAGE_KEY = "gallery-mode";
  var root = document.documentElement;
  var params = new URLSearchParams(window.location.search);
  var embedded =
    params.get("embed") === "1" || window.self !== window.top;

  if (embedded) root.setAttribute("data-embedded", "true");

  function validMode(value) {
    return value === "light" || value === "dark" ? value : null;
  }

  function readStoredMode() {
    try {
      return validMode(localStorage.getItem(STORAGE_KEY));
    } catch {
      return null;
    }
  }

  function writeStoredMode(mode) {
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      /* almacenamiento bloqueado: el modo vive en memoria y en data-mode */
    }
  }

  var mode =
    readStoredMode() ||
    validMode(root.dataset.mode) ||
    "dark";
  root.dataset.mode = mode;

  function syncToggles() {
    var dark = mode === "dark";
    var toggles = document.querySelectorAll("[data-pv-theme]");
    for (var i = 0; i < toggles.length; i += 1) {
      var toggle = toggles[i];
      toggle.setAttribute("aria-pressed", String(dark));
      toggle.setAttribute("aria-label", "Modo oscuro");
      toggle.removeAttribute("title");
    }
  }

  function setMode(next) {
    var normalized = validMode(next);
    if (!normalized) return mode;
    mode = normalized;
    root.dataset.mode = mode;
    writeStoredMode(mode);
    syncToggles();
    document.dispatchEvent(
      new CustomEvent("m3-preview-mode", { detail: { mode: mode } }),
    );
    return mode;
  }

  function toggleMode() {
    return setMode(mode === "dark" ? "light" : "dark");
  }

  window.M3Preview = {
    getMode: function () {
      return mode;
    },
    setMode: setMode,
    toggleMode: toggleMode,
  };

  function buildToc() {
    if (embedded) return;
    var container = document.querySelector("[data-pv-toc]");
    var main = document.querySelector("main");
    if (!container || !main) return;
    var shell = main.closest(".pv-shell");

    var headings = [];
    var seen = Object.create(null);
    var candidates = main.querySelectorAll("h2");
    for (var i = 0; i < candidates.length; i += 1) {
      var candidate = candidates[i];
      var parent = candidate.parentElement;
      var section = parent && parent.parentElement;
      // Solo cabeceras del esqueleto documental: `main > section > h2`. Los
      // títulos internos de demos, tarjetas, hojas y diálogos no son índice.
      if (!parent || section !== main || parent.tagName !== "SECTION") continue;
      if (candidate.closest("dialog, [hidden], [aria-hidden='true']")) continue;
      var text = (candidate.textContent || "").trim();
      if (!text || seen[text]) continue;
      seen[text] = true;
      headings.push(candidate);
    }

    if (shell) shell.setAttribute("data-toc", headings.length ? "full" : "none");

    if (!headings.length) {
      container.textContent = "";
      return;
    }

    var heading = document.createElement("p");
    heading.className = "pv-toc__title m3-type-label-large";
    heading.textContent = "En esta página";
    var list = document.createElement("ul");

    for (var index = 0; index < headings.length; index += 1) {
      var source = headings[index];
      if (!source.id) {
        var n = index + 1;
        var id = "pv-seccion-" + n;
        while (document.getElementById(id)) {
          n += 1;
          id = "pv-seccion-" + n;
        }
        source.id = id;
      }
      var item = document.createElement("li");
      var link = document.createElement("a");
      link.href = "#" + source.id;
      link.textContent = (source.textContent || "").trim();
      item.appendChild(link);
      list.appendChild(item);
    }

    container.textContent = "";
    container.appendChild(heading);
    container.appendChild(list);
  }

  function bindToggles() {
    var toggles = document.querySelectorAll("[data-pv-theme]");
    for (var i = 0; i < toggles.length; i += 1) {
      var toggle = toggles[i];
      if (toggle.dataset.pvThemeBound === "true") continue;
      toggle.dataset.pvThemeBound = "true";
      toggle.addEventListener("click", toggleMode);
    }
    syncToggles();
  }

  function syncTopbarHeight() {
    var bar = document.querySelector(".pv-topbar");
    if (!bar) return;
    var apply = function () {
      var height = Math.ceil(bar.getBoundingClientRect().height);
      if (height > 0) {
        root.style.setProperty("--pv-topbar-height", height + "px");
      }
    };
    apply();
    if (typeof ResizeObserver === "function") {
      new ResizeObserver(apply).observe(bar);
    } else {
      window.addEventListener("resize", apply);
    }
  }

  function start() {
    bindToggles();
    buildToc();
    syncTopbarHeight();
    root.dataset.mode = mode;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
