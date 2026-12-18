import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, test as nodeTest } from "node:test";
import { chromium } from "@playwright/test";
import { createBrowserTest, hasChromium } from "./_chromium-test.mjs";

const test = createBrowserTest(nodeTest);

const rootDir = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
let server;
let browser;
let base;

const MIME = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".svg": "image/svg+xml",
};

before(async () => {
  server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://127.0.0.1");
      const file = path.resolve(rootDir, `.${decodeURIComponent(url.pathname)}`);
      if (!file.startsWith(rootDir)) {
        res.writeHead(403).end();
        return;
      }
      const body = await readFile(file);
      res.writeHead(200, {
        "content-type": MIME[path.extname(file)] ?? "application/octet-stream",
      });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  if (hasChromium()) browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
  await new Promise((resolve) => server?.close(resolve));
});

async function openPage(t, file, { width = 900, height = 900 } = {}) {
  const context = await browser.newContext({ viewport: { width, height } });
  t.after(() => context.close());
  const page = await context.newPage();
  await page.goto(`${base}/preview/${file}`, { waitUntil: "load" });
  return page;
}

test("loading: geometría 48/38, rango 24–240, panel, variantes y usos embebidos", async (t) => {
  const page = await openPage(t, "loading-indicator.html");
  const result = await page.evaluate(() => {
    const token = (name, property = "color") => {
      const probe = document.createElement("span");
      if (property === "backgroundColor") {
        probe.style.backgroundColor = `var(${name})`;
      } else {
        probe.style.color = `var(${name})`;
      }
      document.body.append(probe);
      const value = getComputedStyle(probe)[property];
      probe.remove();
      return value;
    };
    const root = document.querySelector(
      ".m3-loading-indicator:not(.m3-loading-indicator--contained):not(.m3-loading-indicator--panel)",
    );
    const shape = root.querySelector(".m3-loading-indicator__shape");
    const ring = root.querySelector(".m3-loading-indicator__ring");
    const measure = (element) => {
      const box = element.getBoundingClientRect();
      return [box.width, box.height];
    };
    const sizes = [10, 24, 48, 96, 240, 400].map((size) => {
      const probe = document.createElement("span");
      probe.className = "m3-loading-indicator";
      probe.style.setProperty("--m3-loading-indicator-size", `${size}px`);
      probe.innerHTML =
        '<span class="m3-loading-indicator__shape" aria-hidden="true">' +
        '<svg class="m3-loading-indicator__ring" viewBox="0 0 38 38" focusable="false">' +
        '<rect class="m3-loading-indicator__arc" width="38" height="38"></rect>' +
        "</svg></span>";
      document.body.append(probe);
      const values = {
        requested: size,
        box: measure(probe)[0],
        shape: measure(probe.querySelector(".m3-loading-indicator__shape"))[0],
        ring: measure(probe.querySelector(".m3-loading-indicator__ring"))[0],
      };
      probe.remove();
      return values;
    });
    const contained = document.querySelector(".m3-loading-indicator--contained");
    const panel = document.querySelector(".m3-loading-indicator--panel");
    const label = panel.querySelector(".m3-loading-indicator__label");
    const button = document.getElementById("pv-loading-button");
    const embedded = button.querySelector(".m3-loading-indicator");
    const embeddedArc = embedded.querySelector(".m3-loading-indicator__arc");
    return {
      base: {
        box: measure(root),
        shape: measure(shape),
        ring: measure(ring),
        fill: getComputedStyle(root.querySelector(".m3-loading-indicator__arc")).fill,
        primary: token("--md-sys-color-primary"),
      },
      sizes,
      contained: {
        box: measure(contained),
        background: getComputedStyle(contained).backgroundColor,
        expectedBackground: token("--md-sys-color-primary-container", "backgroundColor"),
        fill: getComputedStyle(contained.querySelector(".m3-loading-indicator__arc")).fill,
        expectedFill: token("--md-sys-color-on-primary-container"),
      },
      panel: {
        width: measure(panel)[0],
        radius: getComputedStyle(panel).borderRadius,
        background: getComputedStyle(panel).backgroundColor,
        expectedBackground: token(
          "--md-sys-color-surface-container-high",
          "backgroundColor",
        ),
        paddingTop: getComputedStyle(panel).paddingTop,
        paddingInline: getComputedStyle(panel).paddingInline,
        gap: getComputedStyle(panel).gap,
        labelColor: getComputedStyle(label).color,
        expectedLabelColor: token("--md-sys-color-on-surface-variant"),
      },
      hiddenDisplay: getComputedStyle(
        document.getElementById("pv-loading-hidden"),
      ).display,
      embedded: {
        box: measure(embedded),
        fill: getComputedStyle(embeddedArc).fill,
        buttonColor: getComputedStyle(button).color,
      },
    };
  });

  assert.deepEqual(result.base.box, [48, 48]);
  assert.deepEqual(result.base.shape, [48, 48]);
  assert.deepEqual(result.base.ring, [38, 38]);
  assert.equal(result.base.fill, result.base.primary);

  for (const size of result.sizes) {
    const expectedBox = Math.min(240, Math.max(24, size.requested));
    const expectedRing = (expectedBox * 38) / 48;
    assert.ok(
      Math.abs(size.box - expectedBox) < 0.01,
      `caja ${size.requested}px: ${size.box} vs ${expectedBox}`,
    );
    assert.equal(size.box, size.shape);
    assert.ok(
      Math.abs(size.ring - expectedRing) < 0.01,
      `forma ${size.requested}px: ${size.ring} vs ${expectedRing}`,
    );
  }

  assert.deepEqual(result.contained.box, [48, 48]);
  assert.equal(result.contained.background, result.contained.expectedBackground);
  assert.equal(result.contained.fill, result.contained.expectedFill);
  assert.ok(result.panel.width >= 240);
  assert.equal(result.panel.radius, "28px");
  assert.equal(result.panel.background, result.panel.expectedBackground);
  assert.equal(result.panel.paddingTop, "32px");
  assert.equal(result.panel.paddingInline, "24px");
  assert.equal(result.panel.gap, "12px");
  assert.equal(result.panel.labelColor, result.panel.expectedLabelColor);
  assert.equal(result.hiddenDisplay, "none");

  assert.deepEqual(result.embedded.box, [24, 24]);
  assert.equal(result.embedded.fill, result.embedded.buttonColor);
});

test("loading: movimiento, reduced motion, forced-colors y ocultamiento", async (t) => {
  const page = await openPage(t, "loading-indicator.html");
  const normal = await page.evaluate(() => {
    const style = getComputedStyle(
      document.querySelector(".m3-loading-indicator__arc"),
    );
    return {
      name: style.animationName,
      duration: style.animationDuration,
      timing: style.animationTimingFunction,
      iterations: style.animationIterationCount,
    };
  });
  assert.equal(normal.name, "m3-loading-indicator-morph");
  assert.equal(normal.duration, "2.8s");
  assert.equal(normal.timing, "linear");
  assert.equal(normal.iterations, "infinite");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForTimeout(50);
  const reduced = await page.evaluate(() => {
    const style = getComputedStyle(
      document.querySelector(".m3-loading-indicator__arc"),
    );
    return {
      name: style.animationName,
      duration: style.animationDuration,
      timing: style.animationTimingFunction,
      rotate: style.rotate,
      clip: style.clipPath,
    };
  });
  assert.equal(reduced.name, "m3-loading-indicator-pulse");
  assert.equal(reduced.duration, "4.2s");
  assert.equal(reduced.timing, "ease-in-out");
  assert.equal(reduced.rotate, "0deg");
  assert.notEqual(reduced.clip, "none");

  await page.emulateMedia({ reducedMotion: "no-preference", forcedColors: "active" });
  const forced = await page.evaluate(() => {
    const probe = (value, property) => {
      const element = document.createElement("span");
      if (property === "backgroundColor") {
        element.style.backgroundColor = value;
      } else {
        element.style.color = value;
      }
      document.body.append(element);
      const computed = getComputedStyle(element)[property];
      element.remove();
      return computed;
    };
    const canvas = probe("Canvas", "backgroundColor");
    const canvasText = probe("CanvasText", "color");
    const panel = document.querySelector(".m3-loading-indicator--panel");
    const contained = document.querySelector(".m3-loading-indicator--contained");
    const label = panel.querySelector(".m3-loading-indicator__label");
    const arc = document.querySelector(".m3-loading-indicator__arc");
    return {
      arcFill: getComputedStyle(arc).fill,
      panelBackground: getComputedStyle(panel).backgroundColor,
      panelBorder: getComputedStyle(panel).border,
      containedBackground: getComputedStyle(contained).backgroundColor,
      containedBorder: getComputedStyle(contained).border,
      labelColor: getComputedStyle(label).color,
      canvas,
      canvasText,
    };
  });
  assert.equal(forced.arcFill, forced.canvasText);
  assert.equal(forced.panelBackground, forced.canvas);
  assert.equal(forced.panelBorder, `1px solid ${forced.canvasText}`);
  assert.equal(forced.containedBackground, forced.canvas);
  assert.equal(forced.containedBorder, `1px solid ${forced.canvasText}`);
  assert.equal(forced.labelColor, forced.canvasText);
});

test("progress: geometría, stop, indeterminado, RTL y reduced motion", async (t) => {
  const page = await openPage(t, "progress.html");
  const geometry = await page.evaluate(() => {
    const box = (element) => {
      const rect = element.getBoundingClientRect();
      return { width: rect.width, height: rect.height };
    };
    const rootOf = (id) => document.getElementById(id).closest(".m3-progress");
    const linear = document.querySelector(".m3-progress--linear:not(.m3-progress--wavy)");
    const linearTrack = linear.querySelector(".m3-progress__track");
    const linearStop = linear.querySelector(".m3-progress__stop");
    const wavy = rootOf("pv-wavy-60");
    const thickWavy = rootOf("pv-wavy-thick-60");
    const circular = document.querySelector(".m3-progress--circular");
    const wavyCircular = rootOf("pv-wavy-circular-35");
    const thickCircular = document.getElementById("pv-wavy-thick-circular");
    const ringTrack = circular.querySelector(".m3-progress__ring-track");
    const thickRingActive = thickCircular.querySelector(
      ".m3-progress__ring-active",
    );
    const linearInd = rootOf("pv-linear-ind");
    const linearIndTrack = linearInd.querySelector(".m3-progress__track");
    const circularInd = document
      .getElementById("pv-circular-ind")
      .closest(".m3-progress");
    const circularIndActive = circularInd.querySelector(
      ".m3-progress__ring-active",
    );
    const rtlRoot = rootOf("pv-rtl-linear-25");
    const rtlTrack = rtlRoot.querySelector(".m3-progress__track");
    const rtlStop = rtlRoot.querySelector(".m3-progress__stop");
    const rtlLabel = rtlRoot.querySelector(".m3-progress__label");
    const rtlValue = rtlRoot.querySelector(".m3-progress__value");
    const rtlTrackRect = rtlTrack.getBoundingClientRect();
    const rtlStopRect = rtlStop.getBoundingClientRect();
    const ltrTrackRect = linearTrack.getBoundingClientRect();
    const ltrStopRect = linearStop.getBoundingClientRect();
    const rtlCircularActive = rootOf("pv-rtl-circular-60").querySelector(
      ".m3-progress__ring-active",
    );
    return {
      heights: {
        linear: box(linearTrack).height,
        wavy: box(wavy.querySelector(".m3-progress__track")).height,
        thickWavy: box(thickWavy.querySelector(".m3-progress__track")).height,
      },
      circular: {
        default: box(circular).width,
        wavy: box(wavyCircular).width,
        thickWavy: box(thickCircular).width,
        ringTrackWidth: getComputedStyle(ringTrack).strokeWidth,
        ringLinecap: getComputedStyle(ringTrack).strokeLinecap,
        thickWavyStroke: getComputedStyle(thickRingActive).strokeWidth,
        thickWavyPath: thickRingActive.tagName.toLowerCase(),
      },
      stop: {
        size: box(linearStop),
        ltrOffset: ltrTrackRect.right - ltrStopRect.right,
        rtlOffset: rtlStopRect.left - rtlTrackRect.left,
      },
      indeterminate: {
        linearTrackName: getComputedStyle(linearIndTrack).animationName,
        linearAfterName: getComputedStyle(linearIndTrack, "::after").animationName,
        linearStopDisplay: getComputedStyle(
          linearInd.querySelector(".m3-progress__stop"),
        ).display,
        linearBeforeMask: getComputedStyle(
          linearIndTrack,
          "::before",
        ).maskImage,
        circularActiveName: getComputedStyle(circularIndActive).animationName,
      },
      wavyCircularOrder: [
        ...document.querySelectorAll(".m3-progress--circular.m3-progress--wavy"),
      ].map((root) => root.querySelector("progress")?.id),
      rtl: {
        direction: getComputedStyle(rtlRoot).direction,
        gradient: getComputedStyle(rtlRoot)
          .getPropertyValue("--m3-progress-gradient-direction")
          .trim(),
        linearDirection: getComputedStyle(rtlRoot)
          .getPropertyValue("--m3-progress-linear-direction")
          .trim(),
        labelRightOfValue:
          rtlLabel.getBoundingClientRect().left >
          rtlValue.getBoundingClientRect().left,
        circularTransform:
          getComputedStyle(rtlCircularActive).transform,
      },
    };
  });

  assert.equal(geometry.heights.linear, 4);
  assert.equal(geometry.heights.wavy, 10);
  assert.equal(geometry.heights.thickWavy, 14);
  assert.equal(geometry.circular.default, 40);
  assert.equal(geometry.circular.wavy, 48);
  assert.equal(geometry.circular.thickWavy, 48);
  assert.equal(geometry.circular.ringTrackWidth, "4px");
  assert.equal(geometry.circular.ringLinecap, "round");
  assert.equal(geometry.circular.thickWavyStroke, "8px");
  assert.equal(geometry.circular.thickWavyPath, "path");
  assert.deepEqual(geometry.stop.size, { width: 4, height: 4 });
  assert.ok(Math.abs(geometry.stop.ltrOffset) < 0.01);
  assert.ok(Math.abs(geometry.stop.rtlOffset) < 0.01);
  assert.match(geometry.indeterminate.linearTrackName, /m3-progress-linear-indeterminate/);
  assert.equal(geometry.indeterminate.linearAfterName, "none");
  assert.equal(geometry.indeterminate.linearStopDisplay, "none");
  assert.notEqual(geometry.indeterminate.linearBeforeMask, "none");
  assert.match(geometry.indeterminate.circularActiveName, /m3-progress-circular-spin/);
  assert.match(geometry.indeterminate.circularActiveName, /m3-progress-circular-arc/);
  assert.deepEqual(geometry.wavyCircularOrder, [
    "pv-wavy-circular-35",
    "pv-wavy-circular-ind",
    "pv-wavy-thick-circular-progress",
  ]);
  assert.equal(geometry.rtl.direction, "rtl");
  assert.equal(geometry.rtl.gradient, "to left");
  assert.equal(geometry.rtl.linearDirection, "to left");
  assert.equal(geometry.rtl.labelRightOfValue, true);
  assert.equal(geometry.rtl.circularTransform, "matrix(0, -1, 1, 0, 0, 0)");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForTimeout(50);
  const reduced = await page.evaluate(() => {
    const rootOf = (id) => document.getElementById(id).closest(".m3-progress");
    const linearIndTrack = rootOf("pv-linear-ind").querySelector(
      ".m3-progress__track",
    );
    const circularInd = rootOf("pv-circular-ind");
    const active = circularInd.querySelector(".m3-progress__ring-active");
    const track = circularInd.querySelector(".m3-progress__ring-track");
    const linear = document.querySelector(
      ".m3-progress--linear:not(.m3-progress--wavy)",
    );
    return {
      linearAfterName: getComputedStyle(linearIndTrack, "::after").animationName,
      linearAfterDuration: getComputedStyle(linearIndTrack, "::after")
        .animationDuration,
      linearAfterTiming: getComputedStyle(linearIndTrack, "::after")
        .animationTimingFunction,
      trackAnimation: getComputedStyle(linearIndTrack).animationName,
      circularActiveName: getComputedStyle(active).animationName,
      circularActiveDuration: getComputedStyle(active).animationDuration,
      circularTrackAnimation: getComputedStyle(track).animationName,
      linearBarTransition: getComputedStyle(
        linear.querySelector(".m3-progress__bar"),
      ).transitionDuration,
    };
  });
  assert.equal(reduced.linearAfterName, "m3-progress-pulse");
  assert.equal(reduced.linearAfterDuration, "3s");
  assert.equal(reduced.linearAfterTiming, "ease-in-out");
  assert.equal(reduced.trackAnimation, "none");
  assert.equal(reduced.circularActiveName, "m3-progress-pulse");
  assert.equal(reduced.circularActiveDuration, "3s");
  assert.equal(reduced.circularTrackAnimation, "none");
  assert.equal(reduced.linearBarTransition, "0s");
});

test("progress: forced-colors mantiene distinguibles activo, pista y stop", async (t) => {
  const page = await openPage(t, "progress.html");
  await page.emulateMedia({ forcedColors: "active" });
  const forced = await page.evaluate(() => {
    const probe = (value, property) => {
      const element = document.createElement("span");
      if (property === "backgroundColor") {
        element.style.backgroundColor = value;
      } else {
        element.style.color = value;
      }
      document.body.append(element);
      const computed = getComputedStyle(element)[property];
      element.remove();
      return computed;
    };
    const highlightColor = probe("Highlight", "color");
    const highlightBackground = probe("Highlight", "backgroundColor");
    const grayTextColor = probe("GrayText", "color");
    const grayTextBackground = probe("GrayText", "backgroundColor");
    const canvas = probe("Canvas", "backgroundColor");
    const rootOf = (id) => document.getElementById(id).closest(".m3-progress");
    const linearIndTrack = rootOf("pv-linear-ind").querySelector(
      ".m3-progress__track",
    );
    const circular = document.querySelector(".m3-progress--circular");
    const embedded = document.getElementById("pv-embedded");
    return {
      expected: {
        highlightColor,
        highlightBackground,
        grayTextColor,
        grayTextBackground,
        canvas,
      },
      stopBackground: getComputedStyle(
        document.querySelector(".m3-progress__stop"),
      ).backgroundColor,
      linearBefore: getComputedStyle(linearIndTrack, "::before").backgroundColor,
      linearAfter: getComputedStyle(linearIndTrack, "::after").backgroundColor,
      ringActiveStroke: getComputedStyle(
        circular.querySelector(".m3-progress__ring-active"),
      ).stroke,
      ringTrackStroke: getComputedStyle(
        circular.querySelector(".m3-progress__ring-track"),
      ).stroke,
      embeddedTrackStroke: getComputedStyle(
        embedded.querySelector(".m3-progress__ring-track"),
      ).stroke,
      barBackground: getComputedStyle(
        document.querySelector(".m3-progress--linear .m3-progress__bar"),
      ).backgroundColor,
    };
  });
  assert.equal(forced.stopBackground, forced.expected.highlightBackground);
  assert.equal(forced.linearBefore, forced.expected.grayTextBackground);
  assert.equal(forced.linearAfter, forced.expected.highlightBackground);
  assert.equal(forced.ringActiveStroke, forced.expected.highlightColor);
  assert.equal(forced.ringTrackStroke, forced.expected.grayTextColor);
  assert.equal(forced.embeddedTrackStroke, "rgba(0, 0, 0, 0)");
  assert.equal(forced.barBackground, forced.expected.canvas);
});

test("las previews de loading y progress no desbordan a 320 px con texto al 200 %", async (t) => {
  const page = await openPage(t, "loading-indicator.html", {
    width: 320,
    height: 800,
  });
  for (const file of ["loading-indicator.html", "progress.html"]) {
    await page.goto(`${base}/preview/${file}`, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: "html{font-size:200% !important}" });
    await page.waitForTimeout(80);
    const overflow = await page.evaluate(() => ({
      document: document.documentElement.scrollWidth,
      viewport: innerWidth,
    }));
    assert.ok(
      overflow.document <= overflow.viewport + 1,
      `${file}: ${overflow.document} > ${overflow.viewport}`,
    );
  }
});
