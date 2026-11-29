// ==UserScript==
// @name           pipSettings.uc.js
// @description    Applies two Customize-panel settings to Picture-in-Picture windows:
//                 uc.pip.mouse (1 = normal, 0 = click-through, tap Right Alt to toggle) -> [uc-pip-nomouse] + WS_EX_TRANSPARENT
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

  let ctypesRef = null;
  let user32 = null;
  let GetWindowLongPtrW = null;
  let SetWindowLongPtrW = null;
  let GetAsyncKeyState = null;

  const GWL_EXSTYLE = -20;
  const WS_EX_TRANSPARENT = 0x00000020;
  const WS_EX_LAYERED = 0x00080000;
  const VK_RMENU = 0xa5; // Right Alt

  if (Services.appinfo.OS === "WINNT") {
    ctypesRef = ChromeUtils.importESModule("resource://gre/modules/ctypes.sys.mjs").ctypes;
    user32 = ctypesRef.open("user32.dll");
    GetWindowLongPtrW = user32.declare(
      "GetWindowLongPtrW",
      ctypesRef.winapi_abi,
      ctypesRef.intptr_t,
      ctypesRef.voidptr_t,
      ctypesRef.int32_t
    );
    SetWindowLongPtrW = user32.declare(
      "SetWindowLongPtrW",
      ctypesRef.winapi_abi,
      ctypesRef.intptr_t,
      ctypesRef.voidptr_t,
      ctypesRef.int32_t,
      ctypesRef.intptr_t
    );
    GetAsyncKeyState = user32.declare(
      "GetAsyncKeyState",
      ctypesRef.winapi_abi,
      ctypesRef.int16_t,
      ctypesRef.int32_t
    );
  }

  function setOsClickThrough(win, enable) {
    if (!user32 || !ctypesRef) return;
    const baseWin = win.docShell.treeOwner
      .QueryInterface(Ci.nsIInterfaceRequestor)
      .getInterface(Ci.nsIBaseWindow);
    if (!baseWin.nativeHandle) return;

    const hwnd = ctypesRef.voidptr_t(ctypesRef.UInt64(baseWin.nativeHandle));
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

  const isRightAltDown = () =>
    GetAsyncKeyState ? (GetAsyncKeyState(VK_RMENU) & 0x8000) !== 0 : false;

  let raltTimer = null;
  let wasRaltDown = false;
  let raltPaused = false;

  function hasOpenPip() {
    for (const _ of Services.wm.getEnumerator(TYPE)) return true;
    return false;
  }

  function syncRightAltPoller() {
    const prefClickThrough = Services.prefs.getIntPref(P_MOUSE, 1) === 0;
    if (!prefClickThrough) raltPaused = false;

    const wantPoll = !!GetAsyncKeyState && prefClickThrough && hasOpenPip();
    if (wantPoll && !raltTimer) {
      wasRaltDown = isRightAltDown();
      raltTimer = setInterval(() => {
        if (!hasOpenPip()) {
          syncRightAltPoller();
          return;
        }
        const down = isRightAltDown();
        if (down && !wasRaltDown) {
          raltPaused = !raltPaused; // toggle on key-down edge
          applyAll();
        }
        wasRaltDown = down;
      }, 50);
    } else if (!wantPoll && raltTimer) {
      clearInterval(raltTimer);
      raltTimer = null;
      wasRaltDown = false;
    }
  }

  function apply(win) {
    try {
      const el = win.document.documentElement;
      const prefClickThrough = Services.prefs.getIntPref(P_MOUSE, 1) === 0;
      const nomouse = prefClickThrough && !raltPaused;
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

  const applyAll = () => {
    for (const w of Services.wm.getEnumerator(TYPE)) apply(w);
    syncRightAltPoller();
  };

  const listener = {
    onOpenWindow(xulWin) {
      const win = xulWin.docShell.domWindow;
      win.addEventListener("load", () => {
        if (win.document.documentElement.getAttribute("windowtype") === TYPE) {
          apply(win);
          syncRightAltPoller();
        }
      }, { once: true });
    },
    onCloseWindow() {
      setTimeout(syncRightAltPoller, 0);
    },
  };
  Services.wm.addListener(listener);

  const obs = {
    observe(subject, topic, data) {
      if (data === P_MOUSE) raltPaused = false;
      applyAll();
    },
  };
  for (const p of [P_MOUSE, P_OPACITY]) Services.prefs.addObserver(p, obs);

  applyAll();

  window.addEventListener("unload", () => {
    if (raltTimer) clearInterval(raltTimer);
    Services.wm.removeListener(listener);
    for (const p of [P_MOUSE, P_OPACITY]) {
      try { Services.prefs.removeObserver(p, obs); } catch (e) {}
    }
    if (user32) {
      try { user32.close(); } catch (e) {}
    }
  }, { once: true });
})();
