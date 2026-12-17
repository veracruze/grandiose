// ==UserScript==
// @name           horizontalTabOverflow.uc.js
// @description    Horizontal tab strip LAYOUT, chosen by MEASURING (never sticky):
//                 root[uc-twoline]  tab strip on its own row above the navbar (css/20 section 20.1 treats it like
//                 sizemode="normal"). A restored window is always two-line by CSS. A maximized window is two-line when
//                 (a) its monitor is in portrait (CONFIG.portraitTwoline), or (b) the one-line layout overflows
//                 (probed with the attribute forced off, so the answer is stateless and cannot flip-flop).
//                 There is no compact sizing any more: tabs keep their normal width and title in both layouts.
//                 Vertical tabs and DOM fullscreen (a video) => nothing; real fullscreen is treated like a maximized window. The flip happens in ONE task with transitions off
//                 (root[uc-tabstrip-probing]).
//
//                 NARROW WINDOW (CONFIG.narrowPx): root[uc-narrow], set whenever window.innerWidth <= narrowPx in EVERY
//                 layout. Used only by css/03 (floating urlbar / status feed placement). The CSS has no copy of the breakpoint.
// @include        main
// ==/UserScript==
(() => {
  "use strict";
  if (window.__ucHorizontalTabOverflow) return;
  window.__ucHorizontalTabOverflow = true;

  const ROOT = document.documentElement;
  const CONFIG = {
    tolerancePx: 1,
    // Window width (CSS px) at or below which the window counts as narrow (flag for css/03 only).
    narrowPx: 1700,
    // Maximized window on a portrait monitor: always two-line, no measuring.
    portraitTwoline: true,
    debug: false,
  };
  const ATTR = { probing: "uc-tabstrip-probing", narrow: "uc-narrow", twoline: "uc-twoline" };
  const TAG = "[uc] horizontalTabOverflow";
  const dbg = (...a) => CONFIG.debug && console.log(TAG, ...a);
  const byId = (id) => document.getElementById(id);
  const scrollbox = () => byId("tabbrowser-arrowscrollbox");
  const inner = () => {
    const sb = scrollbox();
    return sb && (sb.scrollbox || (sb.shadowRoot && sb.shadowRoot.querySelector("scrollbox")) || sb);
  };
  const isVertical = () => ROOT.hasAttribute("uc-vertical");
  const isNarrow = () => window.innerWidth <= CONFIG.narrowPx;
  // window.screen is the monitor the window is on; avail* ignore the taskbar and are in CSS px (scaling-independent).
  const isPortraitScreen = () => screen.availHeight > screen.availWidth;

  let rafId = 0, trailTimer = 0, lastPortrait = isPortraitScreen();
  const applyTwoline = (on) => ROOT.toggleAttribute(ATTR.twoline, on);
  const metrics = () => {
    const el = inner();
    return el ? { scrollWidth: el.scrollWidth, clientWidth: el.clientWidth } : null;
  };
  const overflows = () => {
    const m = metrics();
    return !!m && m.clientWidth > 0 && m.scrollWidth - m.clientWidth > CONFIG.tolerancePx;
  };

  // Plain attribute flip, no layout read. Returns true when it changed.
  function updateNarrow() {
    const on = isNarrow();
    if (ROOT.hasAttribute(ATTR.narrow) === on) return false;
    ROOT.toggleAttribute(ATTR.narrow, on);
    dbg("narrow", on, window.innerWidth + "px");
    return true;
  }

  // True when the monitor orientation changed since the last call.
  function updatePortrait() {
    const now = isPortraitScreen();
    if (now === lastPortrait) return false;
    lastPortrait = now;
    dbg("portrait screen", now, screen.availWidth + "x" + screen.availHeight);
    return true;
  }

  function evaluate() {
    rafId = 0;
    const size = ROOT.getAttribute("sizemode");
    // Real fullscreen (F11 / Win+Shift+Enter). DOM fullscreen (a video) hides the toolbox: nothing to lay out.
    const fs = ROOT.hasAttribute("inFullscreen") || size === "fullscreen";

    if (isVertical() || ROOT.hasAttribute("inDOMFullscreen") ||
        (!fs && size !== "normal" && size !== "maximized")) {
      if (ROOT.hasAttribute(ATTR.twoline)) applyTwoline(false);
      return;
    }

    // Restored window: two-line comes from css/20 (sizemode="normal"), nothing to decide.
    if (size === "normal" && !fs) {
      if (ROOT.hasAttribute(ATTR.twoline)) applyTwoline(false);
      return;
    }

    // Maximized or fullscreen: portrait monitor => two-line at once, otherwise measure the one-line layout.
    // ...the existing portrait + probe code below stays unchanged

    // Restored window: two-line comes from css/20 (sizemode="normal"), nothing to decide.
    if (size === "normal") {
      if (ROOT.hasAttribute(ATTR.twoline)) applyTwoline(false);
      return;
    }

    // Maximized: portrait monitor => two-line at once, otherwise measure the one-line layout.
    if (CONFIG.portraitTwoline && isPortraitScreen()) {
      if (!ROOT.hasAttribute(ATTR.twoline)) applyTwoline(true);
      dbg("layout two-line (portrait)");
      return;
    }

    const el = inner();
    if (!el || !el.clientWidth) return;
    ROOT.setAttribute(ATTR.probing, "");
    try {
      applyTwoline(false);               // force one-line so the answer never depends on the current state
      void el.offsetWidth;
      const two = overflows();
      applyTwoline(two);
      void el.offsetWidth;               // flush the final state while transitions are still off
      dbg("layout", two ? "two-line" : "one-line", metrics());
    } finally {
      ROOT.removeAttribute(ATTR.probing);
    }
  }

  function request(trail = 0) {
    if (!rafId) rafId = requestAnimationFrame(evaluate);
    if (trail > 0) { clearTimeout(trailTimer); trailTimer = setTimeout(request, trail); }
  }

  const cleanups = [];
  const listen = (t, type, fn, opts) => {
    if (!t) return;
    t.addEventListener(type, fn, opts);
    cleanups.push(() => t.removeEventListener(type, fn, opts));
  };

  // Narrow / portrait tracking work in every layout, so they come BEFORE the strip initialisation:
  // css/03 needs [uc-narrow] with vertical tabs, where #tabbrowser-arrowscrollbox does not exist.
  updateNarrow();
  listen(window, "resize", () => { const a = updateNarrow(), b = updatePortrait(); if (a || b) request(); });
  try { listen(screen.orientation, "change", () => { updatePortrait(); request(120); }); } catch (e) {}

  function initialize() {
    const sb = scrollbox();
    if (!sb) { console.warn(TAG + ": #tabbrowser-arrowscrollbox not found, layout switching disabled (uc-narrow still works)"); return; }
    ROOT.removeAttribute("uc-urlbar-wide");
    ROOT.removeAttribute("uc-tabstrip-overflow-fallback");
    ROOT.removeAttribute("uc-tabstrip-compact");   // leftover from older versions

    listen(window, "resize", () => request(120));
    const ro = new ResizeObserver(() => request());
    const toolbar = byId("TabsToolbar");
    if (toolbar) ro.observe(toolbar);
    cleanups.push(() => ro.disconnect());

    listen(sb, "overflow", () => request());
    listen(sb, "underflow", () => request());
    const sbMo = new MutationObserver(() => request());
    sbMo.observe(sb, { attributes: true, attributeFilter: ["overflowing"] });
    cleanups.push(() => sbMo.disconnect());

    const stripMo = new MutationObserver(() => request(120));
    stripMo.observe(sb, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["hasactivetab", "collapsed", "multiselected", "hidden"],
    });
    cleanups.push(() => stripMo.disconnect());

    const tc = window.gBrowser && gBrowser.tabContainer;
    if (tc) {
      for (const type of [
        "TabOpen", "TabClose", "TabSelect", "TabPinned", "TabUnpinned", "TabHide", "TabShow", "TabMove",
        "TabGroupCreate", "TabGroupRemoved", "TabGrouped", "TabUngrouped",
      ]) {
        listen(tc, type, () => request(type === "TabClose" ? 320 : 120));
      }
      listen(tc, "TabAttrModified", (e) => {
        const ch = e.detail && e.detail.changed;
        if (ch && ch.some((k) => k === "soundplaying" || k === "muted" || k === "activemedia-blocked" || k === "pinned")) request(120);
      });
    }

    // uc-twoline is deliberately NOT observed: the script must never trigger itself.
    const rootMo = new MutationObserver(() => request(150));
    rootMo.observe(ROOT, { attributes: true, attributeFilter: ["sizemode", "uidensity", "uc-vertical", "inFullscreen", "fullscreenNavToolboxHidden"] });
    cleanups.push(() => rootMo.disconnect());

    window.__ucHorizontalTabOverflowDebug = { CONFIG, evaluate, metrics, overflows, isNarrow, isPortraitScreen };
    request(400);
  }

  window.addEventListener("unload", () => {
    cleanups.forEach((fn) => { try { fn(); } catch (e) {} });
    clearTimeout(trailTimer);
    cancelAnimationFrame(rafId);
    ROOT.removeAttribute(ATTR.narrow);
    ROOT.removeAttribute(ATTR.twoline);
  }, { once: true });

  if (document.readyState === "complete") initialize();
  else window.addEventListener("load", initialize, { once: true });
})();
