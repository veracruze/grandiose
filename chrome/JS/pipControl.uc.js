// ==UserScript==
// @name           pipControl.uc.js
// @description    Ctrl + Hover over a tab to open PiP. Ctrl + Hover over the PiP window to return the video to its tab. Explicitly ignores Alt/AltGr to prevent conflicts.
// @include        main
// ==/UserScript==
(() => {
if (window.__ucPipControl) return;
window.__ucPipControl = true;
const { PictureInPicture } = ChromeUtils.importESModule(
  "moz-src:///toolkit/components/pictureinpicture/PictureInPicture.sys.mjs"
);
const DEBUG = false;
const log = (...a) => { if (DEBUG) console.log("[uc-pip]", ...a); };
const FRAME_SETTLE_MS = 250;
const TAB_SHOW_MS = 200;
const ALLOW_TAB_SWITCH_FALLBACK = false;

let ctypesRef = null;
let user32 = null;
let GetAsyncKeyState = null;
let GetCursorPos = null;
let GetWindowRect = null;
let POINT = null;
let RECT = null;
let unloaded = false;

const VK_CONTROL = 0x11;
const VK_MENU = 0x12; // Alt / AltGr key code

if (Services.appinfo.OS === "WINNT") {
  ctypesRef = ChromeUtils.importESModule("resource://gre/modules/ctypes.sys.mjs").ctypes;
  user32 = ctypesRef.open("user32.dll");
  POINT = new ctypesRef.StructType("POINT", [
    { x: ctypesRef.int32_t },
    { y: ctypesRef.int32_t },
  ]);
  RECT = new ctypesRef.StructType("RECT", [
    { left: ctypesRef.int32_t },
    { top: ctypesRef.int32_t },
    { right: ctypesRef.int32_t },
    { bottom: ctypesRef.int32_t },
  ]);
  GetAsyncKeyState = user32.declare(
    "GetAsyncKeyState",
    ctypesRef.winapi_abi,
    ctypesRef.int16_t,
    ctypesRef.int32_t
  );
  GetCursorPos = user32.declare(
    "GetCursorPos",
    ctypesRef.winapi_abi,
    ctypesRef.int32_t,
    POINT.ptr
  );
  GetWindowRect = user32.declare(
    "GetWindowRect",
    ctypesRef.winapi_abi,
    ctypesRef.int32_t,
    ctypesRef.voidptr_t,
    RECT.ptr
  );
}

// Returns true ONLY if Ctrl is pressed WITHOUT Alt/AltGr
const isCtrlOnlyDown = () => {
  if (!GetAsyncKeyState) return false;
  const ctrlDown = (GetAsyncKeyState(VK_CONTROL) & 0x8000) !== 0;
  const altDown = (GetAsyncKeyState(VK_MENU) & 0x8000) !== 0;
  return ctrlDown && !altDown;
};

function isCursorOverWindow(win) {
  if (!GetCursorPos || !GetWindowRect || !ctypesRef) return false;
  try {
    const baseWin = win.docShell.treeOwner
      .QueryInterface(Ci.nsIInterfaceRequestor)
      .getInterface(Ci.nsIBaseWindow);
    if (!baseWin.nativeHandle) return false;
    const hwnd = ctypesRef.voidptr_t(ctypesRef.UInt64(baseWin.nativeHandle));
    const pt = new POINT();
    const rect = new RECT();
    if (!GetCursorPos(pt.address()) || !GetWindowRect(hwnd, rect.address())) {
      return false;
    }
    return (
      pt.x >= rect.left &&
      pt.x < rect.right &&
      pt.y >= rect.top &&
      pt.y < rect.bottom
    );
  } catch (err) {
    return false;
  }
}

/* ==========================================================================
PART 1 — Ctrl + Hover over a tab → open a floating PiP window
========================================================================== */
let hoveredTab = null;
let lastTriggeredTab = null;
let triggerCooldownUntil = 0;
let returnCooldownUntil = 0;
let triggering = false;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const pipExistsForBrowser = (browser) => {
  for (const w of Services.wm.getEnumerator("Toolkit:PictureInPicture")) {
    if (PictureInPicture.weakWinToBrowser.get(w) === browser) return true;
  }
  return false;
};

const framesOf = (browser) => {
  const top = browser.browsingContext;
  return top
    .getAllBrowsingContextsInSubtree()
    .filter((bc) => {
      if (bc === top) return true;
      const spec = bc.currentWindowGlobal?.documentURI?.spec || "";
      return /^(https?|moz-extension):/.test(spec);
    })
    .sort((a, b) => Number(b !== top) - Number(a !== top));
};

async function sendToFrames(browser, message) {
  for (const bc of framesOf(browser)) {
    try {
      bc.currentWindowGlobal
        .getActor("PictureInPictureLauncher")
        .sendAsyncMessage(message);
      log(message, "sent to", bc.id, bc.currentWindowGlobal.documentURI.spec);
    } catch (err) {
      log("frame skipped:", bc.id, err);
      continue;
    }
    await sleep(FRAME_SETTLE_MS);
    if (!browser.isConnected) return false;
    if (pipExistsForBrowser(browser)) return true;
  }
  return false;
}

async function withTabActive(tab, fn) {
  if (tab.selected) return fn();
  const browser = tab.linkedBrowser;
  const bc = browser.browsingContext;
  const wasActive = bc.isActive;
  const hadLayers = browser.renderLayers;
  try {
    bc.isActive = true;
    browser.renderLayers = true;
    log("tab activated in background (isActive was", wasActive + ")");
    await sleep(TAB_SHOW_MS);
    return await fn();
  } finally {
    if (browser.isConnected && !tab.selected) {
      try {
        browser.renderLayers = hadLayers;
        browser.browsingContext.isActive = wasActive;
        log("background activation restored");
      } catch (err) {
        log("restore failed:", err);
      }
    }
  }
}

async function openPiP(tab) {
  const browser = tab.linkedBrowser;
  if (await sendToFrames(browser, "PictureInPicture:AutoToggle")) return true;
  if (await withTabActive(tab, () => sendToFrames(browser, "PictureInPicture:KeyToggle"))) {
    return true;
  }
  if (!ALLOW_TAB_SWITCH_FALLBACK || tab.selected) return false;
  const previous = gBrowser.selectedTab;
  try {
    gBrowser.selectedTab = tab;
    log("fallback: temporarily selected tab");
    await sleep(TAB_SHOW_MS);
    return await sendToFrames(browser, "PictureInPicture:KeyToggle");
  } finally {
    if (previous.isConnected && gBrowser.selectedTab === tab) {
      gBrowser.selectedTab = previous;
      log("fallback: restored previous tab");
    }
  }
}

const triggerPiP = (e) => {
  // Block if Alt or AltGraph is active (prevents AltGr from triggering Ctrl macro)
  const isAltGr = e.getModifierState("AltGraph") || (e.ctrlKey && e.altKey);
  if (!e.ctrlKey || e.altKey || isAltGr || !hoveredTab || triggering) return;
  
  if (lastTriggeredTab === hoveredTab) return;
  const now = Date.now();
  if (now < triggerCooldownUntil || now < returnCooldownUntil) return;
  
  const tab = hoveredTab;
  const browser = tab.linkedBrowser;
  if (!browser || !browser.browsingContext) return;
  
  if (pipExistsForBrowser(browser)) {
    lastTriggeredTab = tab;
    return;
  }
  
  triggering = true;
  lastTriggeredTab = tab;
  triggerCooldownUntil = now + 1000;
  
  openPiP(tab)
    .then((ok) => {
      if (!ok) {
        log("no video could be toggled in any frame");
        lastTriggeredTab = null;
        triggerCooldownUntil = 0;
      }
    })
    .catch((err) => console.warn("[uc-pip] Could not trigger PiP:", err))
    .finally(() => { triggering = false; });
};

gBrowser.tabContainer.addEventListener("mouseover", (e) => {
  hoveredTab = e.target.closest(".tabbrowser-tab");
  triggerPiP(e);
});

gBrowser.tabContainer.addEventListener("mouseout", (e) => {
  const related = e.relatedTarget;
  const stillInTab =
    related &&
    related.nodeType === 1 &&
    typeof related.closest === "function" &&
    related.closest(".tabbrowser-tab");
  if (stillInTab) return;
  hoveredTab = null;
  const inStrip =
    !related ||
    (related.nodeType === 1 && related.closest && related.closest(".tabbrowser-tabs"));
  if (!inStrip) lastTriggeredTab = null;
});

window.addEventListener("keydown", triggerPiP);

/* ==========================================================================
PART 2 — Ctrl + Hover over a PiP window → return video to its tab
========================================================================== */
const windowListener = {
  onOpenWindow(xulWindow) {
    const domWindow = xulWindow.docShell.domWindow;
    domWindow.addEventListener(
      "load",
      () => {
        if (
          domWindow.document.documentElement.getAttribute("windowtype") ===
          "Toolkit:PictureInPicture"
        ) {
          attachReturnListener(domWindow);
        }
      },
      { once: true }
    );
  },
  onCloseWindow() {},
  onWindowTitleChange() {},
};

Services.wm.addListener(windowListener);
window.addEventListener("unload", () => {
  unloaded = true;
  try { Services.wm.removeListener(windowListener); } catch (e) {}
  if (user32) {
    try { user32.close(); } catch (e) {}
  }
}, { once: true });

function attachReturnListener(pipWin) {
  if (pipWin.__ucPipReturnListener) return;
  pipWin.__ucPipReturnListener = true;
  let returning = false;
  const attachedAt = Date.now();
  
  const returnToTab = () => {
    if (returning) return;
    returning = true;
    try {
      const browser = PictureInPicture.weakWinToBrowser.get(pipWin);
      if (!browser) {
        console.warn("[uc-pip] No originating browser found for this PiP window.");
        returning = false;
        return;
      }
      PictureInPicture.closePipWindow(pipWin)
        .then(() => {
          returnCooldownUntil = Date.now() + 500;
          lastTriggeredTab = null;
        })
        .catch((err) => {
          console.error("[uc-pip] closePipWindow failed:", err);
          returning = false;
        });
    } catch (err) {
      console.error("[uc-pip] Return-to-tab failed:", err);
      returning = false;
    }
  };

  // DOM Event Listener for PiP window hover
  pipWin.document.addEventListener("mouseover", (e) => {
    const isAltGr = e.getModifierState("AltGraph") || (e.ctrlKey && e.altKey);
    if (e.ctrlKey && !e.altKey && !isAltGr) {
      returnToTab();
    }
  });

  // Windows API Polling for click-through PiP windows
  if (GetAsyncKeyState && GetCursorPos && GetWindowRect) {
    const pollTimer = pipWin.setInterval(() => {
      if (unloaded) {
        pipWin.clearInterval(pollTimer);
        return;
      }
      if (returning || Date.now() - attachedAt < 400) return;
      
      // Use isCtrlOnlyDown() to ensure Alt/AltGr isn't also being held
      if (isCtrlOnlyDown() && isCursorOverWindow(pipWin)) {
        returnToTab();
      }
    }, 50);
    
    pipWin.addEventListener("unload", () => {
      pipWin.clearInterval(pollTimer);
    }, { once: true });
  }
}
})();
