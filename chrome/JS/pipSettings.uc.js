// ==UserScript==
// @name           pipSettings.uc.js
// @description    Applies two Customize-panel settings to Picture-in-Picture windows:
//                 uc.pip.mouse (1 = normal, 0 = click-through) -> [uc-pip-nomouse] + WS_EX_TRANSPARENT
//                 uc.pip.opacity (10-100, unset = CSS default) -> --uc-pip-opacity on <html>
// @include        main
// ==/UserScript==
(() => {
  "use strict";
  if (window.__ucPipSettings) return;
  window.__ucPipSettings = true;

  const TYPE = "Toolkit:PictureInPicture";
  const P_MOUSE = "uc.pip.mouse";
  const P_OPACITY = "uc.pip.opacity";

  // --- Windows OS-level click-through via built-in ctypes ---
  let user32 = null;
  let GetWindowLongPtrW = null;
  let SetWindowLongPtrW = null;
  const GWL_EXSTYLE = -20;
  const WS_EX_TRANSPARENT = 0x00000020;
  const WS_EX_LAYERED = 0x00080000;

  if (Services.appinfo.OS === "WINNT") {
    const { ctypes } = ChromeUtils.importESModule("resource://gre/modules/ctypes.sys.mjs");
    user32 = ctypes.open("user32.dll");
    GetWindowLongPtrW = user32.declare(
      "GetWindowLongPtrW",
      ctypes.winapi_abi,
      ctypes.intptr_t,
      ctypes.voidptr_t,
      ctypes.int32_t
    );
    SetWindowLongPtrW = user32.declare(
      "SetWindowLongPtrW",
      ctypes.winapi_abi,
      ctypes.intptr_t,
      ctypes.voidptr_t,
      ctypes.int32_t,
      ctypes.intptr_t
    );
  }

  function setOsClickThrough(win, enable) {
    if (!user32) return;
    const { ctypes } = ChromeUtils.importESModule("resource://gre/modules/ctypes.sys.mjs");
    const baseWin = win.docShell.treeOwner
      .QueryInterface(Ci.nsIInterfaceRequestor)
      .getInterface(Ci.nsIBaseWindow);
    if (!baseWin.nativeHandle) return;

    const hwnd = ctypes.voidptr_t(ctypes.UInt64(baseWin.nativeHandle));
    const cur = Number(GetWindowLongPtrW(hwnd, GWL_EXSTYLE));

    if (enable) {
      if (win.__ucPipOrigExStyle === undefined) {
        win.__ucPipOrigExStyle = cur;
      }
      SetWindowLongPtrW(hwnd, GWL_EXSTYLE, cur | WS_EX_LAYERED | WS_EX_TRANSPARENT);
    } else if (win.__ucPipOrigExStyle !== undefined) {
      SetWindowLongPtrW(hwnd, GWL_EXSTYLE, win.__ucPipOrigExStyle);
      delete win.__ucPipOrigExStyle;
    }
  }

  function apply(win) {
    try {
      const el = win.document.documentElement;
      const nomouse = Services.prefs.getIntPref(P_MOUSE, 1) === 0;
      el.toggleAttribute("uc-pip-nomouse", nomouse);
      setOsClickThrough(win, nomouse);

      if (Services.prefs.prefHasUserValue(P_OPACITY)) {
        const pct = Math.min(100, Math.max(10, Services.prefs.getIntPref(P_OPACITY, 100)));
        el.style.setProperty("--uc-pip-opacity", String(pct / 100));
      } else {
        el.style.removeProperty("--uc-pip-opacity");
      }
    } catch (e) { /* window closing */ }
  }
  const applyAll = () => { for (const w of Services.wm.getEnumerator(TYPE)) apply(w); };

  const listener = {
    onOpenWindow(xulWin) {
      const win = xulWin.docShell.domWindow;
      win.addEventListener("load", () => {
        if (win.document.documentElement.getAttribute("windowtype") === TYPE) apply(win);
      }, { once: true });
    },
    onCloseWindow() {},
  };
  Services.wm.addListener(listener);

  const obs = { observe: applyAll };
  for (const p of [P_MOUSE, P_OPACITY]) Services.prefs.addObserver(p, obs);

  applyAll();

  window.addEventListener("unload", () => {
    Services.wm.removeListener(listener);
    for (const p of [P_MOUSE, P_OPACITY]) {
      try { Services.prefs.removeObserver(p, obs); } catch (e) {}
    }
    if (user32) {
      try { user32.close(); } catch (e) {}
    }
  }, { once: true });
})();
