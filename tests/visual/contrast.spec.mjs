import { expect, test } from "@playwright/test";

function parseColor(value) {
  const match = value.match(/rgba?\(([^)]+)\)/);
  return match ? match[1].split(",").map(Number) : null;
}

function luminance([r, g, b]) {
  const channel = (value) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function rgbRatio(foreground, background) {
  const l1 = luminance(foreground);
  const l2 = luminance(background);
  const [light, dark] = l1 > l2 ? [l1, l2] : [l2, l1];
  return (light + 0.05) / (dark + 0.05);
}

function ratio(foreground, background) {
  return rgbRatio(parseColor(foreground), parseColor(background));
}

async function measure(page, selector) {
  return page.evaluate((selector) => {
    const element = document.querySelector(selector);
    if (!element) throw new Error(`No existe ${selector}`);
    let node = element;
    let background = "rgb(0, 0, 0)";
    while (node) {
      const style = getComputedStyle(node);
      if (
        style.backgroundColor !== "rgba(0, 0, 0, 0)" &&
        style.backgroundColor !== "transparent"
      ) {
        background = style.backgroundColor;
        break;
      }
      node = node.parentElement;
    }
    return {
      color: getComputedStyle(element).color,
      background,
      opacity: getComputedStyle(element).opacity,
    };
  }, selector);
}

test.describe("prefers-contrast: more", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ contrast: "more" });
  });

  test("el texto secundario llega a 7:1 en claro", async ({ page }) => {
    // En claro el rol base se queda en 6,1:1; el override lo sube a 12,1:1.
    await page.emulateMedia({ contrast: "more", colorScheme: "light" });
    await page.goto("/preview/list.html", { waitUntil: "networkidle" });
    await page.evaluate(() => {
      document.documentElement.dataset.mode = "light";
    });
    const value = await measure(page, ".m3-list__supporting");
    expect(ratio(value.color, value.background)).toBeGreaterThanOrEqual(7);
  });

  test("filled, tonal, secondary y error llegan a 7:1 en claro y oscuro", async ({
    page,
  }) => {
    // F-07: el modo normal deja primary/secondary/error en 6,0–6,1:1; la
    // preferencia debe subirlos a ≥7:1 en los dos modos, también en el
    // contenedor de error (4,55:1 de base).
    await page.goto("/preview/button.html", { waitUntil: "networkidle" });
    // El cambio de modo anima background/color; se mide el estado final.
    await page.addStyleTag({
      content: "*,*::before,*::after{transition:none !important}",
    });
    for (const mode of ["light", "dark"]) {
      await page.emulateMedia({ contrast: "more", colorScheme: mode });
      await page.evaluate((mode) => {
        document.documentElement.dataset.mode = mode;
      }, mode);

      const pairs = await page.evaluate(() => {
        const token = (name) => {
          const probe = document.createElement("span");
          probe.style.color = `var(${name})`;
          document.body.append(probe);
          const color = getComputedStyle(probe).color;
          probe.remove();
          return color;
        };
        const style = (selector) => {
          const computed = getComputedStyle(document.querySelector(selector));
          return {
            color: computed.color,
            background: computed.backgroundColor,
          };
        };
        const pair = (role) => ({
          color: token(`--md-sys-color-on-${role}`),
          background: token(`--md-sys-color-${role}`),
        });
        return {
          filled: style(".m3-button--filled"),
          tonal: style(".m3-button--tonal"),
          primary: pair("primary"),
          secondary: pair("secondary"),
          tertiary: pair("tertiary"),
          error: pair("error"),
          "primary-container": pair("primary-container"),
          "secondary-container": pair("secondary-container"),
          "tertiary-container": pair("tertiary-container"),
          "error-container": pair("error-container"),
        };
      });

      for (const [name, pair] of Object.entries(pairs)) {
        expect(
          ratio(pair.color, pair.background),
          `${name} en ${mode}`,
        ).toBeGreaterThanOrEqual(7);
      }
    }
  });

  test("el listado deshabilitado deja de atenuarse", async ({ page }) => {
    await page.goto("/preview/list.html", { waitUntil: "networkidle" });
    const rowOpacity = await page
      .locator(".m3-list__item--disabled .m3-list__row")
      .evaluate((element) => getComputedStyle(element).opacity);
    expect(rowOpacity).toBe("1");
    const value = await measure(page, ".m3-list__item--disabled .m3-list__label");
    expect(ratio(value.color, value.background)).toBeGreaterThanOrEqual(7);
  });

  test("el progress deshabilitado conserva contraste", async ({ page }) => {
    await page.goto("/preview/progress.html", { waitUntil: "networkidle" });
    const rootOpacity = await page
      .locator(".m3-progress--disabled")
      .first()
      .evaluate((element) => getComputedStyle(element).opacity);
    expect(rootOpacity).toBe("1");
    const value = await measure(
      page,
      ".m3-progress--disabled .m3-progress__value",
    );
    expect(ratio(value.color, value.background)).toBeGreaterThanOrEqual(7);
  });

  test("el slider deshabilitado conserva contraste", async ({ page }) => {
    await page.goto("/preview/slider.html", { waitUntil: "networkidle" });
    const value = await measure(
      page,
      ".m3-slider:has(.m3-slider__input:disabled) .m3-slider__label",
    );
    expect(ratio(value.color, value.background)).toBeGreaterThanOrEqual(7);
  });

  test("el foco usa un anillo de 4 px", async ({ page }) => {
    await page.goto("/preview/button.html", { waitUntil: "networkidle" });
    await page.locator(".m3-button").first().focus();
    const ring = await page.evaluate(() => {
      const style = getComputedStyle(document.activeElement);
      return {
        width: style.outlineWidth,
        style: style.outlineStyle,
        color: style.outlineColor,
      };
    });
    expect(ring.width).toBe("4px");
    expect(ring.style).toBe("solid");
    expect(ring.color).not.toBe("rgba(0, 0, 0, 0)");
  });

  test("las superficies tonales llevan borde visible", async ({ page }) => {
    await page.goto("/preview/card.html", { waitUntil: "networkidle" });
    const border = await page.locator(".m3-card").first().evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        width: style.borderTopWidth,
        style: style.borderTopStyle,
        color: style.borderTopColor,
      };
    });
    expect(border.width).toBe("1px");
    expect(border.style).toBe("solid");
    // En modo normal el card ya trae 1 px transparente: el color es la prueba.
    expect(border.color).not.toBe("rgba(0, 0, 0, 0)");
  });

  test("los controles deshabilitados usan on-surface", async ({ page }) => {
    await page.goto("/preview/button.html", { waitUntil: "networkidle" });
    const button = await page
      .locator(".m3-button:disabled")
      .first()
      .evaluate((element) => getComputedStyle(element).color);
    const onSurface = await page.evaluate(() => {
      const probe = document.createElement("span");
      probe.style.color = "var(--md-sys-color-on-surface)";
      document.body.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    });
    expect(button).toBe(onSurface);

    await page.goto("/preview/checkbox.html", { waitUntil: "networkidle" });
    const checkbox = await page
      .locator(
        ".m3-checkbox:has(.m3-checkbox__input:disabled) .m3-checkbox__label",
      )
      .first()
      .evaluate((element) => getComputedStyle(element).color);
    expect(checkbox).toBe(onSurface);

    await page.goto("/preview/radio.html", { waitUntil: "networkidle" });
    const radio = await page
      .locator(".m3-radio:has(.m3-radio__input:disabled) .m3-radio__label")
      .first()
      .evaluate((element) => getComputedStyle(element).color);
    expect(radio).toBe(onSurface);
  });

  test("modo automático y prioridad del modo explícito", async ({ page }) => {
    await page.goto("/preview/list.html", { waitUntil: "networkidle" });
    const read = (scopeSelector = null) =>
      page.evaluate((scopeSelector) => {
        const host = scopeSelector
          ? document.querySelector(scopeSelector)
          : document.body;
        const probe = (variable) => {
          const element = document.createElement("span");
          element.style.color = `var(${variable})`;
          host.append(element);
          const color = getComputedStyle(element).color;
          element.remove();
          return color;
        };
        return {
          outlineVariant: probe("--md-sys-color-outline-variant"),
          outline: probe("--md-sys-color-outline"),
          secondary: probe("--md-sys-color-on-surface-variant"),
          surface: probe("--md-sys-color-on-surface"),
          onPrimary: probe("--md-sys-color-on-primary"),
          primary: probe("--md-sys-color-primary"),
          onPrimaryContainer: probe("--md-sys-color-on-primary-container"),
          primaryContainer: probe("--md-sys-color-primary-container"),
        };
      }, scopeSelector);

    // Sin `data-mode` decide el SO, con y sin `data-theme` en la raíz.
    for (const scheme of ["light", "dark"]) {
      await page.emulateMedia({ contrast: "more", colorScheme: scheme });
      await page.evaluate(() => {
        document.documentElement.removeAttribute("data-mode");
        document.documentElement.removeAttribute("data-theme");
      });
      const auto = await read();
      expect(auto.outlineVariant).toBe(auto.outline);
      expect(auto.secondary).toBe(auto.surface);
      expect(ratio(auto.onPrimary, auto.primary)).toBeGreaterThanOrEqual(7);
      expect(
        ratio(auto.onPrimaryContainer, auto.primaryContainer),
      ).toBeGreaterThanOrEqual(7);

      await page.evaluate(() => {
        document.documentElement.dataset.theme = "violeta";
      });
      const themed = await read();
      expect(ratio(themed.onPrimary, themed.primary)).toBeGreaterThanOrEqual(7);
      expect(
        ratio(themed.onPrimaryContainer, themed.primaryContainer),
      ).toBeGreaterThanOrEqual(7);
    }

    // F-07: `data-mode` manda sobre el SO; el selector automático no lo pisa.
    await page.emulateMedia({ contrast: "more", colorScheme: "dark" });
    await page.evaluate(() => {
      delete document.documentElement.dataset.theme;
      document.documentElement.dataset.mode = "light";
    });
    const forcedLight = await read();
    expect(forcedLight.primary).toBe("rgb(95, 65, 137)");
    expect(ratio(forcedLight.onPrimary, forcedLight.primary)).toBeGreaterThanOrEqual(7);

    await page.emulateMedia({ contrast: "more", colorScheme: "light" });
    await page.evaluate(() => {
      document.documentElement.dataset.mode = "dark";
    });
    const forcedDark = await read();
    expect(forcedDark.primary).toBe("rgb(225, 203, 255)");
    expect(ratio(forcedDark.onPrimary, forcedDark.primary)).toBeGreaterThanOrEqual(7);

    // Un `[data-theme="violeta"]` descendiente es claro siempre (colors.css).
    await page.emulateMedia({ contrast: "more", colorScheme: "dark" });
    await page.evaluate(() => {
      document.documentElement.removeAttribute("data-mode");
      const scope = document.createElement("div");
      scope.id = "scope-violeta";
      scope.dataset.theme = "violeta";
      document.body.append(scope);
    });
    const scoped = await read("#scope-violeta");
    expect(scoped.primary).toBe("rgb(95, 65, 137)");
    expect(ratio(scoped.onPrimary, scoped.primary)).toBeGreaterThanOrEqual(7);
    expect(
      ratio(scoped.onPrimaryContainer, scoped.primaryContainer),
    ).toBeGreaterThanOrEqual(7);
  });

  test("la capa gana aunque un componente se cargue después", async ({ page }) => {
    const base = "http://127.0.0.1:8091";
    await page.setContent(
      `<link rel="stylesheet" href="${base}/src/index.css">
       <link rel="stylesheet" href="${base}/src/components/list.css">
       <link rel="stylesheet" href="${base}/src/components/card.css">
       <div class="m3-card" id="card">
         <ul class="m3-list"><li class="m3-list__item m3-list__item--disabled">
           <div class="m3-list__row"><span class="m3-list__text">
             <span class="m3-list__label">X</span></span></div>
         </li></ul>
       </div>`,
      { waitUntil: "networkidle" },
    );
    const state = await page.evaluate(() => ({
      opacity: getComputedStyle(
        document.querySelector(".m3-list__item--disabled .m3-list__row"),
      ).opacity,
      border: getComputedStyle(document.querySelector(".m3-card")).borderTopColor,
    }));
    expect(state.opacity).toBe("1");
    expect(state.border).not.toBe("rgba(0, 0, 0, 0)");
  });

  test("el slider deshabilitado usa el token en el track", async ({ page }) => {
    await page.goto("/preview/slider.html", { waitUntil: "networkidle" });
    const values = await page.evaluate(() => {
      const slider = document.querySelector(
        ".m3-slider:has(.m3-slider__input:disabled)",
      );
      const probe = document.createElement("span");
      probe.style.color = "var(--_disabled-38)";
      slider.append(probe);
      const track = getComputedStyle(probe).color;
      probe.remove();
      const surface = document.createElement("span");
      surface.style.color = "var(--md-sys-color-on-surface)";
      document.body.append(surface);
      const onSurface = getComputedStyle(surface).color;
      surface.remove();
      return { track, onSurface };
    });
    expect(values.track).toBe(values.onSurface);
  });
});

test.describe("contraste de estados", () => {
  test("la tarjeta arrastrada conserva el subtítulo sobre su capa", async ({
    page,
  }) => {
    // F-06: axe devuelve este nodo como `incomplete` por la capa `::before`;
    // la capa de arrastre (16 %) se compone aquí a mano. Con `on-surface-variant`
    // se quedaba en 4,25:1 y el override de `--dragging` lo sube a 7,78:1.
    await page.goto("/preview/card.html", { waitUntil: "networkidle" });
    const values = await page.evaluate(() => {
      const subtitle = document.querySelector(
        ".m3-card--filled.m3-card--dragging .m3-card__subtitle",
      );
      const card = subtitle.closest(".m3-card");
      const layer = getComputedStyle(card, "::before");
      return {
        color: getComputedStyle(subtitle).color,
        background: getComputedStyle(card).backgroundColor,
        layer: layer.backgroundColor,
        opacity: Number(layer.opacity),
      };
    });
    const layer = parseColor(values.layer);
    const card = parseColor(values.background);
    const background = layer
      .slice(0, 3)
      .map((channel, index) =>
        Math.round(channel * values.opacity + card[index] * (1 - values.opacity)),
      );
    expect(values.opacity).toBeGreaterThan(0);
    expect(rgbRatio(parseColor(values.color), background)).toBeGreaterThanOrEqual(
      4.5,
    );
  });
});
