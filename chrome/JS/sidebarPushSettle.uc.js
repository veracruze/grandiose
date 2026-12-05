// ==UserScript==
// @name           sidebarPushSettle.uc.js
// @description    JS-managed sidebar/page geometry via CSS variables.
//                 One extent value E (px of rail on screen) drives everything:
//                   0 = hidden (fullscreen), strip = collapsed, full = expanded.
//                 Synchronized layout timing with zero-lag translate animations.
//                 A vertical-tabs / visibility toggle is treated as a transition: Firefox's own 200ms
//                 slide plays untouched (no cancel, no pin), so the page does not snap on the toggle.
//                 Sidebar panels (Customize) and their 300ms hover-settle window disown push-settle,
//                 so their own layout rules (css/13) control the page and the rail.
//                 The rail is only treated as expanded when BOTH [sidebar-launcher-hovered] (on tabbox)
//                 AND [sidebar-launcher-expanded] (on the container) are set, so a stale hover flag
//                 left over from before CS cannot push the page without also expanding the rail.
//                 The side is latched from the pref sidebar.position_start (2026-11-20). Firefox 160
//                 leaves the container's [sidebar-positionend] unreliable after "Move sidebar to the
//                 right" in a running session, which made single frames use the LEFT formulas on a
//                 right rail (page jump until the next restart). A change of the pref drops our
//                 geometry and rebuilds it. The CSS follows JS via the root attribute [uc-push-end],
//                 so the two cannot disagree.
//                 PAGE GEOMETRY, per side (see applyGeometry):
//                   LEFT  slide: pageX = q - layout. The page travels with the rail; the single width
//                         change lands at settle with the origin continuous and the far edge outside
//                         the window, so the content process's stale texture is never visible.
//                   RIGHT still: pageX = 0. The page never moves; its one width change lands on the
//                         trailing edge, under the rail, so it is invisible too.
//                 Progress comes from the clock, not summed frame deltas, so the geometry stays in
//                 step with the CSS fades (label / button row), which run on the wall clock.
//                 Optionally logs state changes when uc.pushSettle.debug is true in about:config.
// @include        main
// ==/UserScript==
(() => {
  "use strict";
  if (window.__ucPushSettle) return;
  const TAG = "sidebarPushSettle";
  let DEBUG = false;
  const readDebug = () => {
    try { DEBUG = Services.prefs.getBoolPref("uc.pushSettle.debug", false); } catch (e) { DEBUG = false; }
  };
  readDebug();
  // FIXED: named observer so it can be removed on unload (was anonymous and leaked).
  const debugObserver = { observe: readDebug };
  try { Services.prefs.addObserver("uc.pushSettle.debug", debugObserver); } catch (e) {}
  const dbg = (...a) => { if (DEBUG) console.log(`[uc] ${TAG}`, ...a); };
  const root = document.documentElement;
  let tabbox = document.getElementById("tabbrowser-tabbox");
  if (!tabbox) {
    console.warn(`[uc] ${TAG}: #tabbrowser-tabbox is missing`);
    return;
  }
  window.__ucPushSettle = true;

  const TOGGLE_PREFS = ["sidebar.verticalTabs", "sidebar.visibility"];
  let vtToggleUntil = 0;
  let vtToggleTimer = 0;
  const inVtToggle = () => performance.now() < vtToggleUntil;
  const onToggle = () => {
    vtToggleUntil = performance.now() + 400;
    Promise.resolve().then(sync);
    clearTimeout(vtToggleTimer);
    vtToggleTimer = setTimeout(() => {
      vtToggleUntil = 0;
      sync();
    }, 400);
  };
  const toggleObserver = { observe: onToggle };
  for (const pref of TOGGLE_PREFS) {
    try {
      Services.prefs.addObserver(pref, toggleObserver);
    } catch (e) {
      console.warn(`[uc] ${TAG}: could not observe ${pref} (${e && e.message});` +
        `the page may jump when vertical tabs are toggled.`);
    }
  }

  const DURATION_PREF = "sidebar.animation.expand-on-hover.duration-ms";
  // open: fast start, long settle. close: gentler, and shorter (see CLOSE_SCALE in animateTo)
  const easeOpen = cubicBezier(0.2, 0, 0, 1);
  const easeClose = cubicBezier(0.4, 0, 0.2, 1);
  const CLOSE_SCALE = 0.75;
  let ease = easeOpen;
  const EPS = 0.5;
  const POS_PREF = "sidebar.position_start";

  // Overlay mode (uc-overlay-off absent) can run on this same engine: the rail gets the same JS-driven
  // width/slide as in push mode, but the page never moves. Turn it off with uc.overlay.js-rail = false
  // (then overlay mode goes back to the CSS-only slide in css/12 sections 2-3).
  const OVERLAY_PREF = "uc.overlay.js-rail";
  const overlayOn = () => !root.hasAttribute("uc-overlay-off");
  const overlayEngine = () => {
    try { return Services.prefs.getBoolPref(OVERLAY_PREF, true); } catch (e) { return true; }
  };
  // FIXED: named observer so it can be removed on unload (was anonymous and leaked).
  const overlayPrefObserver = { observe: () => Promise.resolve().then(() => sync()) };
  try { Services.prefs.addObserver(OVERLAY_PREF, overlayPrefObserver); } catch (e) {}

  let owned = false;
  let raf = 0;
  let fromQ = 0;
  let targetQ = 0;
  let q = 0;
  let moving = false;
  let t0 = 0;                 // first frame's timestamp; progress = (now - t0) / duration
  let duration = 0;
  let lastExpandedWidth = 0;
  let debugHold = false;
  // FIXED: dead `progress` / `lastTs` removed (leftovers from the summed-delta version).

  // Animation-scoped cache. Set once per animation (in animateTo), reused every frame
  // by applyGeometry. Without these, applyGeometry did forced reads per frame:
  //   collapsedWidth()     -> getComputedStyle on :root + getComputedStyle on #browser
  //   expandedWidth(strip) -> rail().getBoundingClientRect() (forces full layout)
  // At ~24-48 frames per animation, that is ~100 forced reads per expand/collapse.
  // The values do not change mid-animation, so caching them eliminates the reads.
  //
  // atEnd() returns a latched value (see readSide), so it is free to call per frame.
  let cachedCollapsedW = 0;
  let cachedExpandedW = 0;
  let cachedRailEl = null;
  function updateAnimationCache() {
    cachedCollapsedW = collapsedWidth();
    cachedRailEl = rail();
    cachedExpandedW = expandedWidth(cachedCollapsedW);
  }

  const rail = () =>
    document.getElementById("sidebar-container") ||
    document.getElementById("sidebar-box");
  const sidebarMain = () => document.querySelector("sidebar-main");
  const hovered = () => tabbox.hasAttribute("sidebar-launcher-hovered");
  const expanded = () => {
    const c = document.getElementById("sidebar-container");
    return !!(c && c.hasAttribute("sidebar-launcher-expanded"));
  };
  const reallyExpanded = () => hovered() && expanded();
  const slideMode = () =>
    root.hasAttribute("inFullscreen") &&
    root.hasAttribute("fullscreenNavToolboxHidden");
  const baseExtent = () => (slideMode() ? 0 : collapsedWidth());
  const railMs = () => {
    try {
      return Math.max(80, Services.prefs.getIntPref(DURATION_PREF, 400));
    } catch {
      return 400;
    }
  };

  // WHICH SIDE THE RAIL IS ON. This used to be read from the container's [sidebar-positionend] on every
  // call, including every animation frame. After "Move sidebar to the right" in a running session
  // Firefox 160 leaves that attribute unreliable (fullscreenOverlayMode.uc.js has the same note:
  // "Firefox's flickering attributes"), so a frame could be computed for the LEFT rail while the rail
  // is on the right: the left formulas (page translate +, padding-inline-start) were applied to a right
  // rail and the page jumped. After a restart the attribute is stable, which is why the jump was gone
  // then. The side is now latched from the pref sidebar.position_start (the source of truth Firefox
  // itself writes the attribute from) and only changes when that pref changes; the flip is treated as
  // a transition: our geometry is dropped and rebuilt from a clean state once Firefox has finished
  // moving the rail.
  const readSide = () => {
    try {
      return !Services.prefs.getBoolPref(POS_PREF, true);
    } catch (e) {}
    const c = document.getElementById("sidebar-container");
    return !!(c && c.hasAttribute("sidebar-positionend"));
  };
  let sideEnd = readSide();
  const atEnd = () => sideEnd;
  const sideObserver = {
    observe() {
      const next = readSide();
      if (next === sideEnd) return;
      sideEnd = next;
      dbg("side changed, end=", sideEnd);
      disownGeometry();
      for (const ms of [0, 60, 200, 500]) setTimeout(sync, ms);
    },
  };
  try {
    Services.prefs.addObserver(POS_PREF, sideObserver);
  } catch (e) {
    console.warn(`[uc] ${TAG}: could not observe ${POS_PREF} (${e && e.message}); the rail side is read once at startup.`);
  }

  const applies = () => {
    if (inVtToggle()) return false;
    if (root.hasAttribute("uc-customize-open")) return false;
    if (root.hasAttribute("uc-hover-suppressed")) return false;
    if (overlayOn() && !overlayEngine()) return false;
    if (!root.hasAttribute("sidebar-expand-on-hover")) return false;
    if (root.hasAttribute("inDOMFullscreen")) return false;
    if (tabbox.hasAttribute("sidebar-panel-open")) return false;
    const container = document.getElementById("sidebar-container");
    if (container && container.hasAttribute("sidebar-panel-open")) return false;
    return true;
  };

  // CPU: these --uc-push-* variables used to be written on :root, ~9 of them every frame. A changed
  // custom property on :root makes the browser re-resolve styles for EVERY element in the window
  // (custom properties inherit), which is where the 10-13% CPU per expand went. The CSS that reads
  // them (12 sections 7 and 8) only matters for #sidebar-container and #tabbrowser-tabbox, both
  // children of #browser, so they are written there instead (the restyle stays inside #browser, the
  // toolbox and everything above it are left alone). If #browser does not hold both elements on some
  // Firefox, :root is used as before. Values are also cached, so a variable that did not change (the
  // margins and paddings while the rail moves) is not written at all.
  let varHost = null;
  const hostForVars = () => {
    if (varHost && varHost.isConnected) return varHost;
    const b = document.getElementById("browser");
    const r = rail();
    varHost = b && b.contains(tabbox) && r && b.contains(r) ? b : root;
    return varHost;
  };
  const writtenVars = new Map();
  const setRootVar = (name, value) => {
    const host = hostForVars();
    const prev = writtenVars.get(name);
    if (prev && prev.host === host && prev.value === value) return;
    host.style.setProperty(name, value, "important");
    writtenVars.set(name, { host, value });
  };
  const removeRootVar = (name) => {
    const prev = writtenVars.get(name);
    if (prev) prev.host.style.removeProperty(name);
    writtenVars.delete(name);
    root.style.removeProperty(name);   // anything an older version left on :root
  };

  let lastState = "";
  const setState = (value) => {
    if (value === lastState) return;   // setAttribute with the same value still queues a mutation record (sidebarRailGate watches this attribute)
    lastState = value;
    if (value) root.setAttribute("uc-push", value);
    else root.removeAttribute("uc-push");
  };

  function cssPx(el, name, fallback = 0) {
    if (!el) return fallback;
    const raw = getComputedStyle(el).getPropertyValue(name).trim();
    const value = parseFloat(raw);
    return Number.isFinite(value) ? value : fallback;
  }
  function collapsedWidth() {
    const browser = document.getElementById("browser");
    return (
      cssPx(root, "--uc-rail-collapsed", 0) ||
      cssPx(browser, "--sidebar-launcher-collapsed-width", 0) ||
      60
    );
  }
  function expandedWidth(collapsed) {
    const r = rail();
    const rectWidth = r?.getBoundingClientRect().width || 0;
    if (rectWidth > collapsed + 4) {
      lastExpandedWidth = Math.max(lastExpandedWidth, rectWidth);
    }
    const fromVar =
      cssPx(root, "--uc-rail-expanded-w", 0) ||
      cssPx(root, "--sidebar-expanded-launcher-width", 0) ||
      cssPx(r, "--sidebar-expanded-launcher-width", 0);
    return Math.max(
      collapsed,
      fromVar || lastExpandedWidth || collapsed + 240
    );
  }
  // Reads a duration custom property (e.g. --uc-fs-rail-dur: 400ms) as milliseconds; 0 if unset.
  function cssMs(name) {
    const el = document.getElementById("browser") || root;
    const raw = getComputedStyle(el).getPropertyValue(name).trim();
    const v = parseFloat(raw);
    if (!Number.isFinite(v)) return 0;
    if (/ms$/.test(raw)) return v;
    if (/s$/.test(raw)) return v * 1000;
    return 0;
  }
  // NOTE: deliberately still called every frame in fullscreen. The rail's top follows the toolbox as
  // it reveals/hides, so it can change mid-animation; caching it per animation would freeze a stale
  // top during a toolbar slide. Left as-is on purpose.
  function measureRailBox() {
    const rect = tabbox.getBoundingClientRect();
    const fs = root.hasAttribute("inFullscreen");
    const fsTop = cssPx(root, "--uc-fs-rail-top", NaN);
    const top = fs && Number.isFinite(fsTop) ? fsTop : rect.top;
    const height = fs || rect.height <= 20
      ? Math.max(0, window.innerHeight - top)
      : rect.height;
    setRootVar("--uc-push-rail-top", `${Math.round(top)}px`);
    setRootVar("--uc-push-rail-h", `${Math.round(height)}px`);
  }
  const remeasureTimers = [];
  function remeasureSoon() {
    for (const id of remeasureTimers.splice(0)) clearTimeout(id);
    for (const ms of [0, 50, 150, 350, 700]) {
      remeasureTimers.push(
        setTimeout(() => {
          if (owned) measureRailBox();
        }, ms)
      );
    }
  }

  const HOLD_WINDOW = 300;
  const recentRemovals = [];
  const held = new Map();
  const isExpandedAttr = (name) =>
    /expanded/i.test(name) && !name.startsWith("aria-") && !name.startsWith("uc-");
  const closing = () => owned && !hovered() && (raf !== 0 || q > baseExtent() + EPS);
  function hold(el, name, value) {
    if (!el.isConnected || el.hasAttribute(name)) return;
    el.setAttribute(name, value);
    let attrs = held.get(el);
    if (!attrs) held.set(el, (attrs = new Map()));
    attrs.set(name, value);
  }
  function snapshotExpanded() {
    const roots = [rail(), sidebarMain(), tabbox, document.getElementById("tabbrowser-tabs")].filter(Boolean);
    for (const rootEl of roots) {
      const elements = [rootEl, ...rootEl.querySelectorAll("*")];
      for (const el of elements) {
        for (const attr of el.attributes) {
          if (isExpandedAttr(attr.name)) {
            hold(el, attr.name, attr.value);
          }
        }
      }
    }
  }
  function holdRecent() {
    const now = performance.now();
    for (const r of recentRemovals) {
      if (now - r.t <= HOLD_WINDOW) hold(r.el, r.name, r.value);
    }
  }
  function releaseHeld() {
    // FIXED: the guards used to run AFTER held.clear(), so a release that bailed out because the
    // pointer was back on the rail dropped the tracking map while leaving the re-added attributes on
    // the elements — nothing ever cleaned them up. Bail out first, keep tracking, and a later
    // release removes them.
    if (!held.size || hovered()) return;
    const items = [...held];
    held.clear();
    for (const [el, attrs] of items) {
      if (!el.isConnected) continue;
      for (const name of attrs.keys()) el.removeAttribute(name);
    }
    expandedObserver.takeRecords();
    recentRemovals.length = 0;
  }
  const expandedObserver = new MutationObserver((records) => {
    const now = performance.now();
    for (const rec of records) {
      const name = rec.attributeName;
      if (!isExpandedAttr(name)) continue;
      const el = rec.target;
      if (rec.oldValue !== null && !el.hasAttribute(name)) {
        recentRemovals.push({ el, name, value: rec.oldValue, t: now });
        if (closing()) hold(el, name, rec.oldValue);
      }
    }
    while (recentRemovals.length && now - recentRemovals[0].t > HOLD_WINDOW) {
      recentRemovals.shift();
    }
  });
  // FIXED: this used to be called once at startup only. refreshTabbox() re-pointed tabboxObserver at a
  // replaced tabbox but never re-attached this one, and Lit can replace sidebar-main too (railHold has
  // a watchParent for exactly that reason). Re-observing an already-observed node with the same options
  // is a no-op per spec, so calling this again is cheap and safe; it does not clear pending records.
  function observeExpanded() {
    const roots = new Set(
      [rail(), sidebarMain(), document.getElementById("tabbrowser-tabs")].filter(Boolean)
    );
    for (const el of roots) {
      expandedObserver.observe(el, {
        attributes: true,
        subtree: true,
        attributeOldValue: true,
      });
    }
    expandedObserver.observe(tabbox, { attributes: true, attributeOldValue: true });
  }
  function markTabChain() {
    const r = rail();
    const start = document.getElementById("tabbrowser-tabs");
    if (!r || !start || !r.contains(start)) return;
    for (let el = start; el && el !== r; el = el.parentElement) {
      if (el.id !== "sidebar-main") el.setAttribute("uc-push-chain", "");
    }
  }
  function unmarkTabChain() {
    for (const el of document.querySelectorAll("[uc-push-chain]")) {
      el.removeAttribute("uc-push-chain");
    }
  }

  window.__ucPushDebug = (qv = 0.5, delay = 3000) => {
    setTimeout(() => {
      debugHold = true;
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      ownGeometry();
      const strip = collapsedWidth();
      fromQ = baseExtent();
      targetQ = fromQ + (expandedWidth(strip) - fromQ) * clamp(qv);
      moving = true;
      applyGeometry(targetQ);
      setTimeout(() => {
        const r = rail();
        const rows = [{ node: "RAIL", width: r.getBoundingClientRect().width }];
        let el = document.querySelector("#sidebar-container .tabbrowser-tab");
        for (; el && el !== r; el = el.parentElement) {
          const cs = getComputedStyle(el);
          rows.push({
            node: `${el.localName}${el.id ? "#" + el.id : ""}${el.className ? "." + String(el.className).split(" ")[0] : ""}`,
            width: Math.round(el.getBoundingClientRect().width * 10) / 10,
            cssWidth: cs.width,
            minWidth: cs.minWidth,
            maxWidth: cs.maxWidth,
            transition: cs.transitionProperty,
            display: cs.display,
            boxSizing: cs.boxSizing,
          });
        }
        console.table(rows);
      }, 150);
      setTimeout(() => {
        debugHold = false;
        sync();
      }, 10000);
    }, delay);
  };

  // Firefox's own geometry animations on the host element only. The theme's chevron fades
  // (uc-chevron-in / uc-chevron-out, driven by sidebarRailHold via ::part() in sidebar-main's shadow
  // root) must be left alone: finish() would jump them to their end state.
  const isThemeFade = (anim) =>
    anim instanceof CSSAnimation && String(anim.animationName).startsWith("uc-chevron-");
  function nativeGeometryAnimations(el) {
    if (!el?.getAnimations) return [];
    return el.getAnimations().filter((anim) => {
      if (isThemeFade(anim)) return false;
      const fx = anim.effect;
      // host element itself only: no pseudo-elements (::part etc.), no descendants
      if (fx && (fx.target !== el || fx.pseudoElement)) return false;
      return true;
    });
  }
  function cancelNativeGeometryAnimations() {
    for (const el of [rail(), sidebarMain(), tabbox]) {
      for (const anim of nativeGeometryAnimations(el)) {
        if (anim.playState === "finished") continue;
        try {
          anim.finish();
        } catch {
          try {
            anim.cancel();
          } catch {}
        }
      }
    }
  }
  // FIXED: the staggered timers are tracked so unload can cancel them. They used to be fire-and-
  // forget and could run against a torn-down script.
  const nativeCancelTimers = new Set();
  function scheduleNativeCancel() {
    cancelNativeGeometryAnimations();
    for (const ms of [0, 16, 50]) {
      const id = setTimeout(() => {
        nativeCancelTimers.delete(id);
        cancelNativeGeometryAnimations();
      }, ms);
      nativeCancelTimers.add(id);
    }
  }

  function applyGeometry(value) {
    q = Math.max(0, value);
    const r = cachedRailEl || rail();
    if (!r) return;
    const end = atEnd();
    root.toggleAttribute("uc-push-end", end);
    // The cache only holds within one animation; a static apply (sync, resize, density change) re-reads.
    const strip = (raf && cachedCollapsedW) || collapsedWidth();
    const full = (raf && cachedExpandedW) || expandedWidth(strip);
    const dir = end ? -1 : 1;
    const railWidth = Math.max(strip, q);
    const railX = -dir * Math.max(0, strip - q);
    let layout;
    let margin;
    let pad;
    let pageX;
    if (!moving) {
      layout = q;
    } else {
      layout = Math.min(fromQ, targetQ);
    }
    margin = Math.min(layout, strip);
    pad = layout - margin;
    // LEFT: slide (pageX = q - layout) so the page moves smoothly with the rail and the one width
    //       change lands with the far edge outside the window.
    // RIGHT: still (pageX = 0) so the page stays stationary while the rail slides; its width change
    //       lands on the trailing edge, under the rail.
    pageX = end ? 0 : q - layout;
    // Overlay mode: same rail motion, but the page stays put. Windowed overlay keeps the strip's width
    // reserved (the rail is out of the layout flow), fullscreen overlay lets the rail cover the page.
    const overlay = overlayOn();
    root.toggleAttribute("uc-push-overlay", overlay);
    if (overlay) {
      margin = root.hasAttribute("inFullscreen") ? 0 : strip;
      pad = 0;
      pageX = 0;
    }
    setRootVar("--uc-push-rail-w", `${railWidth}px`);
    setRootVar("--uc-push-rail-x", `${railX}px`);
    setRootVar("--uc-push-margin-start", `${end ? 0 : margin}px`);
    setRootVar("--uc-push-margin-end", `${end ? margin : 0}px`);
    setRootVar("--uc-push-pad-start", `${end ? 0 : pad}px`);
    setRootVar("--uc-push-pad-end", `${end ? pad : 0}px`);
    setRootVar("--uc-push-page-x", `${pageX}px`);
    setState(!moving && q >= full - EPS ? "settled" : "");
  }

  function ownGeometry() {
    if (owned) return;
    owned = true;
    // The cache is otherwise only refreshed when an animation starts. If the density (and with it the
    // strip width) changed while we were disowned (Customize open), applying with the old strip put the
    // rail partly off-screen: q was fresh, the cached strip was not.
    updateAnimationCache();
    const start = reallyExpanded() ? expandedWidth(collapsedWidth()) : baseExtent();
    q = fromQ = targetQ = start;
    moving = false;
    t0 = 0;
    root.setAttribute("uc-push-managed", "");
    root.toggleAttribute("uc-push-end", atEnd());
    markTabChain();
    measureRailBox();
    applyGeometry(q);
    scheduleNativeCancel();
    dbg("own", "q=", q, "end=", atEnd(), "reallyExpanded=", reallyExpanded());
  }

  function disownGeometry() {
    if (!owned) return;
    dbg("disown", "inVtToggle=", inVtToggle(), "csOpen=", root.hasAttribute("uc-customize-open"),
      "hoverSuppressed=", root.hasAttribute("uc-hover-suppressed"));
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    owned = false;
    moving = false;
    q = 0;
    targetQ = 0;
    fromQ = 0;
    t0 = 0;
    const rebase = [];
    let hasAnim = false;
    for (const el of [rail(), sidebarMain(), document.getElementById("sidebar-box"), tabbox]) {
      for (const anim of nativeGeometryAnimations(el)) {
        if (anim.playState === "finished") continue;
        hasAnim = true;
        const ct = anim.currentTime;
        if (ct === null || (typeof ct === "number" && ct < 50)) {
          rebase.push(anim);
        }
      }
    }
    if (!inVtToggle() && !hasAnim) {
      cancelNativeGeometryAnimations();
    }
    releaseHeld();
    unmarkTabChain();
    root.removeAttribute("uc-push-managed");
    root.removeAttribute("uc-push-end");
    root.removeAttribute("uc-push-moving");
    root.removeAttribute("uc-push-overlay");
    setState("");
    for (const name of [
      "--uc-push-rail-w",
      "--uc-push-rail-x",
      "--uc-push-rail-top",
      "--uc-push-rail-h",
      "--uc-push-margin-start",
      "--uc-push-margin-end",
      "--uc-push-pad-start",
      "--uc-push-pad-end",
      "--uc-push-page-x",
    ]) {
      removeRootVar(name);
    }
    root.removeAttribute("uc-push-back");
    root.removeAttribute("uc-push-back2");
    tabbox.style.removeProperty("pointer-events");
    for (const anim of rebase) {
      try { anim.startTime = document.timeline.currentTime; } catch (e) {}
    }
  }

  function animateTo(next) {
    next = Math.max(0, next);
    if (Math.abs(next - targetQ) < EPS && (raf || Math.abs(q - next) < EPS)) {
      return;
    }
    ownGeometry();
    updateAnimationCache();
    measureRailBox();
    scheduleNativeCancel();
    fromQ = q;
    targetQ = next;
    const closing_ = targetQ < fromQ;
    ease = closing_ ? easeClose : easeOpen;
    if (closing_) {
      snapshotExpanded();
      holdRecent();
    } else {
      // Opening: Firefox is re-adding the expanded attributes itself, so the ones we hold match the
      // state it wants. Dropping the tracking map here is intentional.
      held.clear();
    }
    const strip = collapsedWidth();
    const span = Math.max(1, expandedWidth(strip) - strip);
    const distance = Math.min(1, Math.abs(targetQ - fromQ) / span);
    duration = Math.max(140, railMs() * distance * (closing_ ? CLOSE_SCALE : 1));
    // Fullscreen overlay: sliding the rail on or off screen keeps css/12's own pace (--uc-fs-rail-dur),
    // not the short expand-on-hover pace, otherwise the 50px strip whips in and out in ~140ms.
    if (overlayOn() && root.hasAttribute("inFullscreen") && Math.min(fromQ, targetQ) < EPS) {
      const fsMs = cssMs("--uc-fs-rail-dur");
      if (fsMs) {
        duration = Math.max(duration, fsMs * Math.min(1, Math.abs(targetQ - fromQ) / Math.max(1, strip)));
      }
    }
    moving = true;
    t0 = 0;                                   // set from the first frame's timestamp
    root.setAttribute("uc-push-moving", "");
    applyGeometry(q);
    if (!raf) raf = requestAnimationFrame(tick);
  }

  // Progress comes from the clock, not from summed frame deltas: a slow frame skips ahead instead of
  // stretching the animation, so the geometry stays in step with the CSS fades (label / button row),
  // which run on the wall clock.
  function tick(now) {
    if (tabbox.hasAttribute("sidebar-ongoing-animations")) {
      cancelNativeGeometryAnimations();
    }
    if (root.hasAttribute("inFullscreen")) measureRailBox();
    if (!t0) t0 = now;
    const t = duration > 0 ? clamp((now - t0) / duration) : 1;
    applyGeometry(fromQ + (targetQ - fromQ) * ease(t));
    if (t < 1) {
      raf = requestAnimationFrame(tick);
      return;
    }
    raf = 0;
    moving = false;
    q = targetQ;
    applyGeometry(q);
    root.removeAttribute("uc-push-moving");
    scheduleNativeCancel();
    if (targetQ <= baseExtent() + EPS) releaseHeld();
    if (!applies()) disownGeometry();
  }

  function refreshTabbox() {
    const cur = document.getElementById("tabbrowser-tabbox");
    if (!cur || cur === tabbox) return;
    dbg("tabbox refreshed", { wasConnected: tabbox.isConnected, nowConnected: cur.isConnected });
    tabboxObserver.disconnect();
    tabbox = cur;
    tabboxObserver.observe(tabbox, {
      attributes: true,
      attributeFilter: [
        "sidebar-launcher-hovered",
        "sidebar-launcher-expanded",
        "sidebar-panel-open",
        "sidebar-positionend",
        "sidebar-ongoing-animations",
      ],
    });
    observeExpanded();          // FIXED: re-attach the hold observer to the new tabbox
    tabboxResizeObserver.observe(tabbox);
  }
  let containerEl = document.getElementById("sidebar-container");
  const containerObserver = new MutationObserver(sync);
  // FIXED: Lit can replace sidebar-main without any of the watched attributes changing, which used to
  // leave observeExpanded() attached to a detached tree. Direct children of the container is where
  // sidebar-main lives, so a childList watch there catches the swap cheaply.
  const railChildObserver = new MutationObserver(() => {
    observeExpanded();
    if (owned) markTabChain();   // only while we own the geometry (disownGeometry removes the marks)
  });
  function watchRailChildren() {
    railChildObserver.disconnect();
    const r = rail();
    if (r) railChildObserver.observe(r, { childList: true });
  }
  if (containerEl) {
    containerObserver.observe(containerEl, {
      attributes: true,
      attributeFilter: ["sidebar-panel-open", "sidebar-launcher-expanded", "sidebar-positionend"],
    });
  }
  function refreshContainer() {
    const cur = document.getElementById("sidebar-container");
    if (!cur || cur === containerEl) return;
    if (containerEl) containerObserver.disconnect();
    containerEl = cur;
    containerObserver.observe(containerEl, {
      attributes: true,
      attributeFilter: ["sidebar-panel-open", "sidebar-launcher-expanded", "sidebar-positionend"],
    });
    observeExpanded();          // FIXED: re-attach on a replaced container / rail
    watchRailChildren();
  }

  function sync() {
    if (debugHold) return;
    refreshTabbox();
    refreshContainer();
    try {
      if (!applies()) {
        if (owned) dbg("sync → disown", {
          csOpen: root.hasAttribute("uc-customize-open"),
          hoverSuppressed: root.hasAttribute("uc-hover-suppressed"),
          panelOpen: tabbox.hasAttribute("sidebar-panel-open"),
          containerPanelOpen: !!(containerEl && containerEl.hasAttribute("sidebar-panel-open")),
          inVtToggle: inVtToggle(),
        });
        disownGeometry();
        return;
      }
      if (!owned) dbg("sync → own", {
        q: q, targetQ: targetQ, hovered: hovered(), expanded: expanded(), reallyExpanded: reallyExpanded(),
      });
      ownGeometry();
      const strip = collapsedWidth();
      const desired = reallyExpanded() ? expandedWidth(strip) : baseExtent();
      if (
        Math.abs(desired - targetQ) > EPS ||
        (!raf && Math.abs(desired - q) > EPS)
      ) {
        dbg("animate", { from: q, to: desired, hovered: hovered(), expanded: expanded() });
        animateTo(desired);
      } else {
        if (!raf) {
          measureRailBox();
          applyGeometry(q);
        }
        scheduleNativeCancel();
      }
    } catch (error) {
      console.error(`[uc] ${TAG}:`, error);
    }
  }

  const tabboxObserver = new MutationObserver(sync);
  tabboxObserver.observe(tabbox, {
    attributes: true,
    attributeFilter: [
      "sidebar-launcher-hovered",
      "sidebar-launcher-expanded",
      "sidebar-panel-open",
      "sidebar-positionend",
      "sidebar-ongoing-animations",
    ],
  });
  const rootObserver = new MutationObserver(() => {
    remeasureSoon();
    sync();
  });
  rootObserver.observe(root, {
    attributes: true,
    attributeFilter: [
      "uc-overlay-off",
      "sidebar-expand-on-hover",
      "sidebar-positionend",
      "inFullscreen",
      "inDOMFullscreen",
      "fullscreenNavToolboxHidden",
      "uc-customize-open",
      "uc-hover-suppressed",
      "uidensity",
    ],
  });
  observeExpanded();
  watchRailChildren();

  let wasCustomizeOpen = root.hasAttribute("uc-customize-open");
  const customizeObserver = new MutationObserver(() => {
    const now = root.hasAttribute("uc-customize-open");
    if (wasCustomizeOpen && !now) {
      dbg("customize closed, forcing sync");
      setTimeout(sync, 50);
      setTimeout(sync, 300);
      setTimeout(sync, 600);
    }
    wasCustomizeOpen = now;
  });
  customizeObserver.observe(root, { attributes: true, attributeFilter: ["uc-customize-open"] });

  const tabboxResizeObserver = new ResizeObserver(() => {
    if (owned) measureRailBox();
  });
  tabboxResizeObserver.observe(tabbox);

  window.addEventListener("resize", () => {
    if (!owned) return;
    measureRailBox();
    remeasureSoon();
    applyGeometry(q);
  });

  window.addEventListener("unload", () => {
    tabboxObserver.disconnect();
    containerObserver.disconnect();
    railChildObserver.disconnect();
    rootObserver.disconnect();
    expandedObserver.disconnect();
    customizeObserver.disconnect();
    tabboxResizeObserver.disconnect();
    for (const pref of TOGGLE_PREFS) {
      try { Services.prefs.removeObserver(pref, toggleObserver); } catch (e) {}
    }
    clearTimeout(vtToggleTimer);
    for (const id of remeasureTimers.splice(0)) clearTimeout(id);
    for (const id of nativeCancelTimers) clearTimeout(id);
    nativeCancelTimers.clear();
    try { Services.prefs.removeObserver(POS_PREF, sideObserver); } catch (e) {}
    // FIXED: these two were never removed.
    try { Services.prefs.removeObserver("uc.pushSettle.debug", debugObserver); } catch (e) {}
    try { Services.prefs.removeObserver(OVERLAY_PREF, overlayPrefObserver); } catch (e) {}
    disownGeometry();
    // FIXED: clear the re-entry guard so the script can be re-injected into this window (hot reload).
    try { delete window.__ucPushSettle; } catch (e) { window.__ucPushSettle = undefined; }
    try { delete window.__ucPushDebug; } catch (e) { window.__ucPushDebug = undefined; }
  }, { once: true });

  function clamp(value) {
    return Math.min(1, Math.max(0, value));
  }
  function cubicBezier(x1, y1, x2, y2) {
    const cx = 3 * x1;
    const bx = 3 * (x2 - x1) - cx;
    const ax = 1 - cx - bx;
    const cy = 3 * y1;
    const by = 3 * (y2 - y1) - cy;
    const ay = 1 - cy - by;
    const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
    const sampleY = (t) => ((ay * t + by) * t + cy) * t;
    const sampleDX = (t) => (3 * ax * t + 2 * bx) * t + cx;
    return (x) => {
      x = clamp(x);
      let t = x;
      for (let i = 0; i < 8; i++) {
        const dx = sampleX(t) - x;
        if (Math.abs(dx) < 1e-5) return sampleY(t);
        const d = sampleDX(t);
        if (Math.abs(d) < 1e-6) break;
        t -= dx / d;
      }
      let lo = 0;
      let hi = 1;
      t = x;
      while (lo < hi) {
        const xEst = sampleX(t);
        if (Math.abs(xEst - x) < 1e-5) break;
        if (x > xEst) lo = t;
        else hi = t;
        t = (lo + hi) / 2;
      }
      return sampleY(t);
    };
  }

  updateAnimationCache();
  sync();
})();
