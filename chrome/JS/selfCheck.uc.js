// ==UserScript==
// @name           selfCheck.uc.js
// @description    Maintenance helper. A few seconds after startup it checks that the Firefox internals this theme depends on still exist
//                 (SidebarController members, sidebar-main's shadow classes, key element ids, media features, the theme's own scripts and CSS)
//                 and logs ONE summary line to the Browser Console, e.g.  "[uc] selfcheck: Firefox 160.0.1, 48/48 ok".
//                 Failed checks are listed in a second line, each with the file to look at. When the Firefox version differs from the one seen
//                 on the previous start, the line says so: that is the cue to walk through section G of docs/shadow-dom-dependencies.md.
//                 Read-only, changes nothing. Switch off: uc.selfcheck.enabled = false in about:config.
//                 Run again at any time: __ucSelfCheck.run() in the Browser Console (returns the list of failures).
// @include        main
// ==/UserScript==

(() => {
  "use strict";

  if (window.__ucSelfCheck) return;

  const PREF_ON = "uc.selfcheck.enabled";
  const PREF_VER = "uc.selfcheck.lastVersion";
  const DELAY_MS = 8000; // after the rail, the other scripts and the session have settled

  const root = document.documentElement;
  const $ = (id) => document.getElementById(id);
  const isFn = (obj, name) => !!obj && typeof obj[name] === "function";
  const railEl = () => document.querySelector("sidebar-main");
  const railRoot = () => (railEl() && railEl().shadowRoot) || null;
  const railHidden = () => {
    const c = $("sidebar-container");
    return !c || c.hidden || c.hasAttribute("hidden");
  };

  // [what, where to look when it fails, test]. test() returns true (ok), false (failed) or null (not applicable right now).
  const sc = () => window.SidebarController;
  const CHECKS = [
    // ---- SidebarController (sidebarContextMenuHold, sidebarAutoHide, sidebarCollapseRail, sidebarRailHold, railExpandTargets, sidebarPushSettle)
    ["SidebarController", "sidebar* scripts", () => !!sc()],
    ["SidebarController._state.userLauncherVisible", "sidebarAutoHide / sidebarCollapseRail (C17)", () => !!(sc() && sc()._state && "userLauncherVisible" in sc()._state)],
    ["SidebarController._state.launcherExpanded", "sidebarContextMenuHold / sidebarCollapseRail", () => !!(sc() && sc()._state && "launcherExpanded" in sc()._state)],
    ...["onMouseEnter", "onMouseLeave", "debouncedMouseEnter", "_collapseLauncher", "_isMenuPopupOpen", "_reconcileHoverState", "updateToolbarButton", "getMouseTargetRect"]
      .map((n) => [`SidebarController.${n}()`, "sidebarContextMenuHold / railExpandTargets / sidebarRailHold (C4)", () => isFn(sc(), n)]),
    ["SidebarController.sidebarRevampVisibility", "sidebarAutoHide / sidebarContextMenuHold", () => !!sc() && "sidebarRevampVisibility" in sc()],
    ["FullScreen.getMouseTargetRect()", "fullscreenRailHover (C9)", () => isFn(window.FullScreen, "getMouseTargetRect")],
    ["FullScreen.showNavToolbox()", "fullscreenLeftEdgeReveal (C9)", () => isFn(window.FullScreen, "showNavToolbox")],
    ["document.startViewTransition()", "sidebarRailHold (C16)", () => isFn(document, "startViewTransition")],

    // ---- the rail (shadow DOM, section A / H10)
    ["sidebar-main element", "07 section 18, ExtensionToggles", () => !!railEl()],
    ["sidebar-main shadow: .buttons-wrapper", "07 section 18 (A1)", () => (railHidden() ? null : !!(railRoot() && railRoot().querySelector(".buttons-wrapper")))],
    ["sidebar-main shadow: .tools-and-extensions", "07 section 18, ExtensionToggles (C29)", () => (railHidden() ? null : !!(railRoot() && railRoot().querySelector(".tools-and-extensions")))],
    ["sidebar-main shadow: moz-button[view]", "19-rail-icons (A9)", () => (railHidden() ? null : !!(railRoot() && railRoot().querySelector("moz-button[view]")))],
    ["sidebar-main shadow: .more-tools-button (vertical tabs)", "sidebarRailHold, sidebarOverflowFit (B1, C3)", () => (railHidden() || !root.hasAttribute("uc-vertical") ? null : !!(railRoot() && railRoot().querySelector(".more-tools-button")))],
    ["sidebar-main has no id (scripts use querySelector)", "sidebarPushSettle (section F)", () => !!railEl() && railEl().id === ""],

    // ---- elements and ids the CSS and scripts hang on (section H)
    ...["navigator-toolbox", "TabsToolbar", "nav-bar", "tabbrowser-tabs", "tabbrowser-arrowscrollbox", "tabbrowser-tabbox", "tabbrowser-tabpanels",
      "browser", "sidebar-container", "sidebar-box", "sidebar-splitter", "urlbar", "urlbar-container", "statuspanel", "statuspanel-label",
      "tab-preview-panel", "tabContextMenu", "contentAreaContextMenu", "sidebar-tools-overflow", "tools-overflow-list", "mainPopupSet",
      "PersonalToolbar", "toolbar-menubar"]
      .map((id) => [`#${id}`, "section H (light-DOM ids)", () => !!$(id)]),
    ["TabContextMenu.contextTab support", "forceSchemePerSite, FaviconUpgrader (C12, C30)", () => !!window.TabContextMenu],
    ["gBrowser.setIcon()", "FaviconUpgrader, extensionIcons (C30)", () => isFn(window.gBrowser, "setIcon")],
    ["gBrowser.addTabsProgressListener()", "several scripts", () => isFn(window.gBrowser, "addTabsProgressListener")],
    ["gURLBar.inputField", "urlHostHighlight (C13)", () => !!(window.gURLBar && window.gURLBar.inputField)],

    // ---- Places, extensions, privileged modules
    ["PlacesUtils.favicons: getFaviconForPage / setFaviconForPage / expireFaviconsForPage", "FaviconUpgrader (C31)", () => {
      const f = window.PlacesUtils && window.PlacesUtils.favicons;
      return !!f && isFn(f, "getFaviconForPage") && isFn(f, "setFaviconForPage") && isFn(f, "expireFaviconsForPage");
    }],
    ["AddonManager.getAddonsByTypes()", "ExtensionToggles, SidebarToggles (C27, C29)", () => {
      try { return isFn(ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs").AddonManager, "getAddonsByTypes"); } catch (e) { return false; }
    }],
    ["WebExtensionPolicy.getByHostname()", "extensionIcons (C12)", () => typeof WebExtensionPolicy !== "undefined" && isFn(WebExtensionPolicy, "getByHostname")],
    ["PictureInPicture module (moz-src:)", "pipControl (C14)", () => {
      try { return !!ChromeUtils.importESModule("moz-src:///toolkit/components/pictureinpicture/PictureInPicture.sys.mjs").PictureInPicture; } catch (e) { return false; }
    }],

    // ---- CSS features the theme cannot work without (01 section 4, 03, 09)
    ["media feature -moz-toolbar-prefers-color-scheme", "01 section 4 (every colour)", () => matchMedia("(-moz-toolbar-prefers-color-scheme: dark)").media !== "not all"],
    ["CSS anchor positioning (anchor-name)", "03, 09", () => CSS.supports("anchor-name: --a")],
    ["CSS abs()", "17 (background image offset)", () => CSS.supports("width: abs(-1px)")],

    // ---- the theme's own plumbing
    ["theme CSS loaded (--uc-rail-collapsed)", "userChrome.css imports / user.js pref", () => getComputedStyle(root).getPropertyValue("--uc-rail-collapsed").trim() !== ""],
    ["uc-lang flag", "uiLanguage.uc.js", () => root.hasAttribute("uc-lang")],
    ["uc-vertical matches the tab strip", "uiStateFlags.uc.js (C19)", () => !!document.querySelector('#tabbrowser-tabs[orient="vertical"]') === root.hasAttribute("uc-vertical")],
  ];

  // The theme's own scripts report "loaded" through a flag on the window. A missing flag means the script did not load or stopped early
  // (the reason is one line above in the Browser Console, filter for [uc]). A script may stop on purpose (statusJson without #statuspanel).
  const SCRIPT_FLAGS = {
    "sidebarOverflowFit": "__ucOverflowFit", "sidebarAutoHide": "__ucSidebarAutoHide", "statusJson": "__ucStatusJson",
    "railExpandTargets": "__ucRailExpandTargets", "horizontalTabOverflow": "__ucHorizontalTabOverflow", "pipSettings": "__ucPipSettings",
    "pipControl": "__ucPipControl", "sidebarRailGate": "__ucRailGate", "sidebarPushSettle": "__ucPushSettle",
    "tabPreviewGroup": "__ucTabPreviewGroup", "bookmarksToolbarHeight": "__ucBookmarksToolbarHeight", "verticalTabLabelSpeed": "__ucLabelSpeed",
    "extensionIcons": "__ucExtensionIcons", "ExtensionToggles": "__ucExtensionToggles", "FaviconUpgrader": "__ucFaviconUpgrader",
    "sidebarCloseLeft": "__ucSidebarCloseLeft",
  };
  for (const [name, flag] of Object.entries(SCRIPT_FLAGS)) {
    CHECKS.push([`script ${name} loaded`, `${name}.uc.js (see the [uc] lines above)`, () => !!window[flag]]);
  }
  CHECKS.push(["script sidebarContextMenuHold loaded", "sidebarContextMenuHold.uc.js", () => !!(sc() && sc().__ucMenuHold)]);

  function run() {
    let ok = 0;
    let skipped = 0;
    const failed = [];
    for (const [what, where, test] of CHECKS) {
      let r;
      try { r = test(); } catch (e) { r = false; }
      if (r === null) skipped++;
      else if (r) ok++;
      else failed.push(`${what} -> ${where}`);
    }

    let version = "?";
    let note = "";
    try {
      version = Services.appinfo.version;
      const last = Services.prefs.getStringPref(PREF_VER, "");
      if (last && last !== version) note = ` (updated from ${last}: go through section G of docs/shadow-dom-dependencies.md)`;
      Services.prefs.setStringPref(PREF_VER, version);
    } catch (e) { /* the version line is a convenience */ }

    const total = ok + failed.length;
    const line = `[uc] selfcheck: Firefox ${version}, ${ok}/${total} ok${skipped ? `, ${skipped} not applicable now` : ""}${note}`;
    if (failed.length) {
      console.warn(line);
      console.warn(`[uc] selfcheck: ${failed.length} failed:\n  ${failed.join("\n  ")}`);
    } else {
      console.log(line);
    }
    return failed;
  }

  window.__ucSelfCheck = { run, checks: CHECKS };

  let enabled = true;
  try { enabled = Services.prefs.getBoolPref(PREF_ON, true); } catch (e) { /* default on */ }
  if (!enabled) return;

  const start = () => setTimeout(run, DELAY_MS);
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
})();
