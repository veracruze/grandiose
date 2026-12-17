# Changelog

## 2026-11-24

Docs catch-up for script changes. No diff was available, so this entry lists the places where `shadow-dom-dependencies.md` was behind the code, read from the 51 theme files. Nothing here was run in Firefox, and no theme file was changed.

- **SidebarToggles: Colour source is labelled "User Defined" (was "Accent") and choosing it also re-enables Firefox's built-in Default theme** (`enableDefaultTheme()`, `AddonManager.getAddonByID("default-theme@mozilla.org")`), so no other theme keeps painting over the Accent / Gradient fields. `syncThemeSource()` sets it to 0 for the default theme. Colours are parsed by a pure-JS `parseCssColor()` (hex, `rgb()`, `hsl()`), so a theme change with the Customize panel closed does not depend on the DOM probe. Every panel button click runs `refreshAll()`. The gradient colour's reset button is labelled "Accent". shadow-dom-dependencies.md C27 and checklist 15 follow. **README** still says "Accent (0)" in the preference table and Features: not updated here.
- **fullscreenRailHover**: the collapsed-width strip of the rail's screen edge is never counted as "the page", in every mode outside DOM fullscreen (the bars flipped shown / hidden every ~8 ms on a reveal from the edge). The side comes from `sidebar-positionend` on the rail or the root. C9 follows, including the `fullscreenLeftEdgeReveal` panel-open guard.
- **sidebarContextMenuHold**: the » chevron in `hide-sidebar` fills the overflow list first and opens or closes the menu a frame later only if Firefox's handler did not. C4 follows.
- **fullscreenOverlayMode**: C18 now describes the side logic as coded: `sidebar.position_start`, overridden by `[sidebar-positionend]` while the rail is expanded or while the attribute is absent. Worth a look: with the pref on "right", a collapsed rail whose attribute is momentarily absent reads as left.

## 2026-11-23

Release preparation for GitHub. No theme behaviour changed except the FaviconUpgrader default.

- **FaviconUpgrader: `placesScope` default is now `sites` (Chosen sites).** Tab icons are upgraded for every site as before; bookmarks, history and the address bar get the script's icons only for chosen sites. *All sites* (panel > *Bookmarks & address bar*, or the pref) is needed for the full effect. README, shadow-dom-dependencies.md (C30, C31, checklist 20, section K) and the `CONFIG` comment follow.
- **Removed** the `America/Indiana/Petersburg` "Eastern Time" clock-label rule from userContent.css (README and shadow-dom-dependencies.md J7 follow).
- **Correction:** `extensionIcons.uc.js` does not wrap `gBrowser.setIcon`, it calls it (with a `data:` PNG, for `moz-extension://` tabs only). Only FaviconUpgrader wraps it, so there is no load-order dependency (its `pageOf()` ignores non-http tabs). Docs fixed in shadow-dom-dependencies.md (C12, C30, section I) and README.
- **Docs:** section H rows renamed H1..H12 (they clashed with section I), README: unindented the Preferences section and steps 5 and 6, removed the placeholders, added the » menu entry (Addons, Features, Known limitations), corrected the "English labels only" claims (sidebarAutoHide and forceSchemePerSite are localized in 17 languages; FaviconUpgrader and ExtensionToggles are English only), added font links, a License section and the first-run note for *All sites*.
- **Fonts are not bundled.** The 00-fonts.css header and README link to the downloads instead of pointing at a fonts/README.md.
- **License:** `LICENSE` (this draft said source-available; the released license is GPLv3) and `THIRD-PARTY-NOTICES.md` (Feather, MIT) added.
- `sidebarCloseLeft.uc.js`: stale `DEBUG` comment fixed.
- **Open Problems 5 and 6 closed:** the author tested the » menu entry and FaviconUpgrader (context-menu fix, settle loop, density path, `sharpenOwn`, together with `extensionIcons.uc.js`) in Firefox 160 and saw no issues. The 2026-11-22 "Not run in Firefox" list below is the state on that day.

## 2026-11-22

`FaviconUpgrader.uc.js` was added (script 28, so 51 theme files and 28 scripts) and the docs were updated for it. It was written and debugged in a chat session from Browser Console output. The other 50 files were not re-checked today. The last two bullets of this entry say what has been seen in Firefox and what has not.

- **Added: `FaviconUpgrader.uc.js`** (script 28, replaces the Favicon Upgrader WebExtension 0.7.2)
  - Replaces a site's small tab icon with the best one it offers (declared icon, apple-touch icon, web manifest, `/favicon.ico`, default paths, or a bigger rendition of a `1x` address), drawn as a sharp PNG of at most 64 px (`CONFIG.outputSize`, never upscaled). Verdicts are cached per origin. Manual per-site choices ("Change favicon…" in the tab context menu: a found icon, your own image or address, "Site's own", "Automatic") are never pruned. Both live in the profile folder (`favicon-upgrader-cache.json`, `favicon-upgrader-overrides.json`) and are shared by all windows. It does nothing in private windows. English labels only.
  - It wraps `gBrowser.setIcon`, so every icon Firefox sets for a tab passes through it. `extensionIcons.uc.js` only calls `gBrowser.setIcon` (it does not wrap it), so there is no load-order issue (corrected 2026-11-23).
- **FaviconUpgrader: Places (bookmarks, history, address-bar dropdown)**, added the same day. Everything outside the tab strip reads icons from Firefox's favicon database (`page-icon:<page URL>`), which keeps only what Firefox downloaded itself: an icon sent with `Cache-Control: no-store` is refused (a globe in bookmarks), and a site's 16 px icon stays 16 px. The script writes its icons there with `PlacesUtils.favicons.setFaviconForPage`; this also replaces the *Cache Favicons for Bookmarks* extension.
  - Two plan modes. **force**: a replacement the script chose (automatic upgrade, picked or uploaded image), stored under a private address `<origin>/.uc-favicon-upgrader/<hash>.png` after the page's other icon associations are dropped (Places serves the association closest to the requested size, which for a 16 px slot would still be the site's own small icon). **ensure**: the site's own icon (verdict `keep`, or *Site's own*), stored under its real address only when Places holds no icon for the page at all, which is the no-store fix and nothing more.
  - Scope: pref `extensions.uc.faviconUpgrader.placesScope` (`all` default, `sites`, `off`) and the panel's *Bookmarks & address bar* buttons, plus *Include this site* (stored in the overrides file as `places:<origin>`) and *Refresh this site*. *Off* (or leaving a site out) takes the script's icons out again.
  - What was written is remembered per site in `placed` (an icon hash in the cache file), so a site is written once. Pages written: every bookmarked page of the site plus its 150 most frecent history pages (`placesHistoryPages`). A tab's page is written 1.2 s and 5 s after its icon event; a new bookmark gets the site's icon after 1.5 s; a background sweep (20 s after start, at most 400 lookups per start, 1.5 s pause per lookup) covers bookmarked sites never looked up. One window (the first non-private one) runs the sweep.
  - A proxy on `PlacesUtils.favicons` drops Firefox's own non-rich `setFaviconForPage` call for a site in force mode, so its small icon does not land next to ours (`blockFirefoxIcons`). If the proxy cannot be installed, the 1.2 s / 5 s re-check puts ours back.
- **FaviconUpgrader: changes made after the first test runs** (each one from Browser Console output)
  - Tab context menu: Firefox 160 threw `MenuSectionLayout: 1 child(ren) of #tabContextMenu not placed by any section` on every right-click. The item is now removed by a capture-phase `popupshowing` listener on `window` and put back on `popupshown`.
  - Animated icons: `sniff()` recognizes APNG, looping GIF and animated WebP. An animated declared icon gives a `keep` verdict and animated candidates are never chosen, because rasterizing drew only the first frame.
  - Pages that animate their own icon: after more than 3 distinct icon addresses in one page load (`CONFIG.dynamicAfterIcons`) the tab counts as dynamic and its icons are passed through; only SVG frames are sharpened. Dynamic frames stay out of the `baseline` set, and `data:` icons are only looked at when they are SVGs.
  - Icon discovery: the page's `<link>` icons and manifest are read from the live DOM through a one-shot frame script, and the page's HTML is only fetched if that finds nothing. The HTML fetch fails on WhatsApp Web (HTTP 400), and its icons are added by the page's own script.
  - Timing: the first lookup on WhatsApp Web saw only a 16 px `data:` placeholder and cached `/apple-touch-icon.png` for 14 days. A lookup now re-reads the live DOM up to 6 times, 700 ms apart (`settleReads`, `settleDelayMs`), until two reads agree and the document is complete. A verdict reached without the page's HTML, or from a page that declares neither an apple-touch icon nor a manifest yet, is trusted for only 10 minutes (`incompleteTtlMs`). `CACHE_VERSION` is 9.
  - Density variants (`CONFIG.densityUpgrade`): an icon address with a `1x` segment is also tried as `4x`, `3x`, `2x`, biggest first. A variant counts only if it is bigger than the original: WhatsApp answers `3x` / `4x` with its plain 1x logo (HTTP 200), which would have shown the plain icon instead of an unread badge. Declared icons also contribute their variants as panel candidates (`maxCandidates` is 16), and the panel drops candidates that render identically.
  - Choosing the replacement: "good enough" was judged on the best icon the page declares, but the tab shows the icon Firefox picked, which goes by the `sizes` attribute. On stocktwits.com Firefox showed `favicon-16x16.png` while a bigger `favicon.png` (no `sizes`) and a 180x180 apple-touch icon exist, so the verdict was `keep`. The verdict now compares against the shown icon (the `originalURL` Firefox passes to `setIcon`) and only keeps it if that one is at least `goodEnough`; if the shown icon is unknown it falls back to the old rule. The log prints `shown icon:` and `best candidate:`.
  - Script tags: the background sweep parses each bookmarked site's HTML with `DOMParser`, and Firefox logged `'src' attribute of <script> element is not a valid URI` for every relative `<script src>`. `<script>` elements are now cut out of the HTML before parsing.
  - ICO files: the frame size is taken from the frame itself (PNG header or BMP header) when the directory says 0, because some generators write 0 (meaning 256) for every frame, which made a 16 px icon look huge and the script keep it (TradingView). For a BMP-frame `.ico` the decoder is given an ICO that holds only the biggest frame.
  - Old verdicts: a cached `keep` without an icon address, or from an older version of the Places logic (marker `sharp: 2`), is redone, by a tab visit or by the sweep. Keep verdicts now always carry `own` and `ownPng` (`null` when there is nothing to store).
  - **Size rule (2026-11-22):** `goodEnough` is 32 px. A tab icon of 32 px or more (or an SVG) is left alone; only 16 / 24 px icons are replaced, and only if the site offers something bigger. Replacements are drawn at up to 64 px.
  - **Sharp copy for Places (`sharpenOwn`, `sharpenOwnMin` 32):** for a kept site whose own icon is 32 px or more, the verdict also stores one sharp PNG (`ownPng`) and Places gets it as a *soft* force plan: it is written only when Places would serve a width below `goodEnough` (or cannot say), and Firefox's own write is not dropped for it. Reason: Firefox keeps its own copy of an icon in several sizes and a 16 px slot is served the 16 px one, which is blurry on a scaled display. The tab still shows Firefox's own icon.
  - Docs: shadow-dom-dependencies.md C30, C31, H12, a `gBrowser.setIcon` row and a `PlacesUtils.favicons` row in section I, checklist item 20 and the K rows for the pref and the two JSON files; README Addons, Features, Known limitations, Troubleshooting, Uninstall and the pref table.
- **Seen in Firefox 160 (Browser Console, user-run):** claude.ai's animated SVG icon had its frames upgraded (first version of the script); on WhatsApp Web the live-DOM read lists the page's icons (a 16 px `icon`, an `apple` 192x192, `/favicon/1x/favicon/v4/`, and the manifest `/data/manifest.json`); WhatsApp changes its icon by adding a new `<link rel=icon>` node per state (`/favicon/1x/f01/v4/` is one unread message); `2x` returns a 32 px icon, and `3x` / `4x` return the plain 1x logo. Places: bookmark icons were upgraded and some address-bar dropdown icons too (stocktwits); TradingView worked after the ICO fix; on cumhuriyet.com.tr (a `.ico` with 16, 24, 32 and 64 px frames) `getFav` returned our `.uc-favicon-upgrader/….png` with width 64, 26 of 27 pages with an icon held it, and the dropdown looked right afterwards, but what fixed it was not established (the backfill may simply have finished, or an image cache was stale).
- **Not run in Firefox:** the context-menu fix, the settle loop, the density path and its size check, the dynamic-page pass-through, animated-file detection, `FaviconUpgrader.uc.js` together with `extensionIcons.uc.js`, the script-tag stripping, the 32 px rule, `sharpenOwn` with its soft plan (nexusmods.com was the case it was written for; not confirmed), and the single-frame ICO for BMP frames.

## 2026-11-21

`shadow-dom-dependencies.md` and this file were re-checked against today's 49 theme files (26 scripts, 20 CSS modules, userChrome.css, userContent.css, user.js: the same counts as on 2026-11-17). The 2026-11-17 entry was also checked against the code, and two of its claims no longer hold (Open Problems 1 and 2). Nothing here was run in Firefox: the "verified in use" line below covers the 2026-11-17 state only, not the 2026-11-20 script changes. `ExtensionToggles.uc.js` was added after that check (see below), so the totals become 50 theme files and 27 scripts.

- **Added: `ExtensionToggles.uc.js`** (script 27, replaces the standalone Extension Toggles WebExtension)
  - A button at the end of the rail's top `.tools-and-extensions` group opens a popup panel with a switch for every installed extension, search, All / On / Off filters and an "N of M on" count. The list updates live through an `AddonManager` listener.
  - It uses `AddonManager` (`enable()` / `disable()`), not `browser.management`: Firefox only lets `management.setEnabled` switch themes or policy-installed extensions, so the WebExtension could not toggle other extensions on an ordinary install.
  - System, built-in and hidden add-ons are skipped. Blocked or locked ones show a dimmed, disabled switch with a tooltip. A failed switch reverts and shows the error in the panel.
  - If the rail group is not found within about 10 s it falls back to a nav-bar button (only while the rail button is enabled, `PLACE.rail`).
  - Placement: it was first appended to `.buttons-wrapper` and landed after the overflow group; it now goes into `.tools-and-extensions:not(.overflow-button)`, and its click calls `stopPropagation()`.
  - Follow-up, same day: the script also adds an "Extensions" entry to the » overflow menu (`#sidebar-tools-overflow` > `#tools-overflow-list`). It is a `moz-button.expanded-button` seated directly above Firefox's "Customize sidebar" copy (`[view="viewCustomizeSidebar"]`), so Customize stays last; without that copy it goes last. A `popupshowing` listener and a `MutationObserver` on the list put it back when Firefox adds or removes its own copies. A click closes the » panel and, once that has finished closing, opens the extensions panel next to the » button. Firefox only observes and copies rail buttons that have a `view` attribute (read from its source, not checked on 160), so the rail button itself is never copied into the » menu; the entry is the script's own. The new constant `PLACE = { rail: true, overflow: true }` at the top of the script chooses where the launcher lives (`rail: false` keeps it only in the » menu). Not run in Firefox.
  - Docs: shadow-dom-dependencies.md C29, H11 and checklist item 19 (all three updated for the » entry); README Addons, Features and Known limitations (the README was not part of this check; it needs the » entry added in the same three places).
- **Theme files that differ from what the docs described** (read from the code; dated comments where the file has them)
  - `sidebarContextMenuHold.uc.js` (marker `2026-11-20a`): `forceCollapsedState()` runs on every panel open, Customize included, and strips the stale expanded state; the post-panel cooldown (`uc-hover-suppressed`, 300 ms) now starts before `uc-customize-open` is removed; `_reconcileHoverState()` is not called when a panel opens.
  - `sidebarRailHold.uc.js`: strips `sidebar-main[expanded]` for the duration of Customize so the » chevron stays populated, holds the button row for 220 ms during the swap, and nudges a stationary pointer with synthetic events afterwards (2026-11-20); the chevron fade now runs from JS (`Element.animate()` on the inner button) because `::part(button)` does not match on Firefox 160; `effectiveFadeOutMs` counts `chevronDelayOutMs`; pre-fade has a 250 ms Firefox-160 safety constant.
  - `sidebarPushSettle.uc.js`: the rail's side is latched from `sidebar.position_start` instead of the unreliable `[sidebar-positionend]` (2026-11-20); a change of `sidebar.verticalTabs` / `sidebar.visibility` is treated as a transition that Firefox's own slide plays through (400 ms window).
  - `userContent.css`: the weather heading is "Today's Weather :" with 14 `:root:lang()` variants (the docs said "Hello!" and 15 languages). An earlier upload on this date was newtab-only (no global scrollbar colours, `@namespace xul` or Screenshots / PiP rules); the current file has them again, so those parts of the docs are back to the 2026-11-17 description.
  - Follow-up, same day: `sidebarPushSettle.uc.js` has `sidebarMain()` back on `document.querySelector("sidebar-main")` (applied by hand; the 2026-11-20 side latch and the animation filter are kept; a backup from before 2026-11-20 had the `querySelector` line but neither of those, so the two files had diverged). `sidebarRailHold.uc.js` and `sidebarOverflowFit.uc.js`: header comments corrected, no code change. `userChrome.css` and `userContent.css`: comment-only fixes (see Open Problems 2).
- **shadow-dom-dependencies.md: corrected**
  - Header date.
  - B1: on Firefox 160 the `::part(button)` chevron rule does not match, the fade is the JS Web Animation.
  - C4: marker `2026-11-20a`, `forceCollapsedState()`, cooldown-before-removal, overlap with sidebarRailHold.
  - C7: side latch, vertical-tabs / visibility toggle transition, `applies()` conditions; the `sidebarMain()` line no longer claims the `querySelector` fix (Open Problems 1).
  - C18: side detection and the `uc-push-overlay` stand-down.
  - F: the global-userContent and PiP / screenshots bullets describe the restored userContent.css (they briefly said "none" while a newtab-only copy was uploaded); the "Mica comment in 02" reference points at the README instead (02 has no such comment).
  - J2, J3, J4, J6, J7: class lists and the heading text match the current userContent.css (removed `.clocks-add-form`, `.clocks-add-custom`, `.clocks-add-actions`, `.icon-pin-small`, `.sponsored-label`, `.icon-clear-input`, `#topsites-form-cancel-button`; added the clock edit-panel classes and `.clocks-form-submit`); the reduced-motion block is section 9, not 10.
  - E3: `uc-rail-hold` is also read by sidebarRailHold.
- **shadow-dom-dependencies.md: added**
  - C27: SidebarToggles Colour source (reads Firefox's inline `--lwt-*` / `--tab-line-color` variables from `:root`, `syncThemeSource()`, the refresh-burst triggers), Theme mode (`ui.systemUsesDarkTheme`), and the about:newtab accent sheet (`uc.newtab.sheet`). None of it was documented.
  - C28: sidebarRailHold's Customize handling.
  - E4: `--bj-theme-src` / `--bj-on-accent`.
  - F: `--uc-active-collapsed`.
  - G: checklist items 14 to 18 (Customize with an expanded rail, Colour source, chevron fade, side change and vertical-tabs toggle, grep for `getElementById("sidebar-main")`).
  - J8 (accent token, violet ramps) and J9 (locked-down widgets and Customize dialog, small-frame layout).
  - K: `uc.theme.colors`, `uc.theme.lastId`, `uc.newtab.sheet`, `ui.systemUsesDarkTheme`, the theme prefs Firefox owns, and `sidebarPushSettle` as a reader of `sidebar.verticalTabs` / `sidebar.visibility`.

## 2026-11-17

- **Verified in use (2026-11-17):** the fullscreen rail (all functions and options, including "Hide toolbars" on), the `sidebarPushSettle` change, the newtab greeting, light and dark scrollbars, the Picture-in-Picture controls, and the split-view divider drag and release.

`shadow-dom-dependencies.md` and this file were re-checked against the 49 theme files uploaded today (26 scripts, 20 CSS modules, userChrome.css, userContent.css, user.js), and the open problems found in that pass were fixed.

- **Theme files changed**
  - `sidebarPushSettle.uc.js`: `sidebarMain()` is now `document.querySelector("sidebar-main")`. `sidebar-main` has no id on Firefox 160 (confirmed in the Browser Console), so `getElementById` always returned null and the script skipped that element. Tested: expand and collapse unchanged.
  - `01-tokens.css`: new `--uc-bg-image-opacity: 0.5` next to `--uc-bg-scrim`. It was written by SidebarToggles and read by 17 with a fallback, but had no token.
  - `userChrome.css`: header lists Image opacity and `--uc-bg-image-opacity`.
  - `userContent.css`: `@namespace xul` moved to the top of the file. After style rules it was invalid and the `xul|scrollcorner, xul|resizer, xul|scrollbar` rule was dropped.
  - `betterSplitViewSeparator.uc.js`: the pane-release watcher starts at once when `document.readyState` is already `complete`, instead of waiting for a `load` event that never comes.
  - `user.js`: the bookmarks-toolbar comment no longer says the toolbar would be cut off (`bookmarksToolbarHeight.uc.js` makes room), the `sidebar.visibility` comment says vtRememberVisibility restores the saved mode about 1 s after startup, and the script path says `JS/`.
  - `17-glass-transparency.css`: the Picture-in-Picture control fade is switched off under `prefers-reduced-motion` (it has to live in 17: its transition is `!important` and 17 comes after 16).
  - `16-accessibility.css`: header no longer says "imported last", and points to 17 for the PiP fade.
  - `12-fullscreen-overlay.css`: the five CSS slide rules for the hidden / closing rail (section 2, expand-on-hover selectors) now carry `:not([uc-push-overlay])`. With the default JS engine (`uc.overlay.js-rail` true) sidebarPushSettle moves the rail with `translate`, but these rules out-rank section 7 (5 IDs against 4) and also applied a `transform` slide at the same time: twice as fast inside the 600 ms soft-transition window, and with no transition at all outside it. That was the instant fullscreen close seen with "Hide toolbars" on (the rail was then in the `fullscreenNavToolboxHidden` state). **Confirmed fixed**: the rail now closes with one smooth slide. The rules still apply as the CSS-only fallback when the script does not own the rail. The comment that claimed "same ID count" is corrected.
  - `userContent.css`:
    - the global scrollbar colours follow the page's colour scheme (dark values unchanged, light values added);
    - the newtab greeting follows the page language (15 languages, "Hello!" otherwise);
    - the hand-kept clock-label override is marked as an optional block that is safe to ship;
    - a reduced-motion block for the newtab transitions;
    - a header says which Firefox the newtab section was written against and what applies to every web page.
  - `14-rail-tiles.css`: the "FIREFOX 159+: SIDEBAR PASSWORD TOOL" rules are removed (they never matched: no `#sidebar-main` id, and the password panel is a separate document).

- **shadow-dom-dependencies.md: corrected (it no longer matched the code)**
  - B2 and the monkey-patch table: sidebarCloseLeft is v2026-11-16-j, the safety-net interval is 2 s, and the `attachShadow` patch is installed on the chrome window as well as the panel window.
  - C6: sidebarAutoHide finds the vertical-tabs menu item by l10n id, not by English label text. Its two added labels are localized.
  - C12 and section F "Locale": forceSchemePerSite labels are localized too (17 languages, English fallback).
  - E2: the 07 `:has(#tabbrowser-tabbox[sidebar-ongoing-animations])` rules are gone. The remaining consumers of that attribute (11, 13 and five scripts) are listed.
  - F `:has()`: no `:root:has()` remains. The element-scoped ones are listed.
  - F, "Transparent window frame": the image layer is painted at `--uc-bg-image-opacity` (fallback 0.5).
  - Header: file count and date.
- **shadow-dom-dependencies.md: added**
  - Section J, about:newtab and userContent.css (clocks, weather, shortcut grid, Customize dialog, edit-shortcut dialog, the hard-coded timezone key, Poppins alias).
  - Section K, every pref the theme reads or writes, and which file sets it.
  - E4, a table of theme-written variables (`--uc-bm-h`, `--uc-label-dist`, `--uc-push-*`, `--uc-panel-*`, `--uc-bg-*` ...) with their fallbacks.
  - H, rows H9 and H10: tab internals and the toolbox / sidebar layout skeleton.
  - C1 and C26: the `chrome-document-global-created` pre-paint observer, `DOMWindowCreated` forwarding into the panel document, `@run-at document-start`, and the Image opacity variable.
  - C7, C9, C13, B1: prefs `uc.overlay.js-rail` and `uc.pushSettle.debug`, the fullscreenRailHover cache, the urlHostHighlight selection overlay, and the nine `uc.railHold.*` prefs.
  - F: anchor positioning in 03 (not only 09), container queries, `abs()`, and the stylesheet-order note.
  - D: the Firefox-owned tokens that 01, 03 and 05 override.
  - G: checklist items for the new window, split-divider drag, about:newtab and a locale change.
- **Section letters corrected in the 2026-11-16 entry** (it said I and J for the light-DOM table and the monkey-patch table; in the file they are H and I).

## 2026-11-16

- **Section G `:has()` reduction**
  - Removed, as dead on Firefox 160 (verified: `#tabbrowser-tabbox[sidebar-ongoing-animations]` is never set): the 07 clip rule, the 07 slide fade-out rule, and the 11 margin pins (two rules).
  - Replaced by the plain attribute `#sidebar-container[sidebar-launcher-expanded]`, which is set together with `expanded` on `sidebar-main` and `#tabbrowser-tabs`: 07 rule 1 (both selectors).
  - Replaced by `:root#main-window` (same specificity, no `:has`): the 07 HOLD rules.
  - Anchored on `#browser` instead of `:root`: 12 (five selectors, `:not(:has(#tabbrowser-tabbox[sidebar-launcher-hovered]))`) and 06 (hidden rail with panel open).
  - Dead terms dropped: the 11 rule near line 155 and the 14 Compact expand-on-hover rule.
  - `--uc-fx-collapsed` (01) removed, because its only reader was the deleted 07 clip rule.
- **Removed three solved problems from section G**
  - The 06 padding hack. 06 now has the width-only `sidebar-main` rule for `#sidebar-container[hidden][sidebar-panel-open]`.
  - The three scripts that wrote the read-only `launcherVisible`. sidebarAutoHide, sidebarCollapseRail and sidebarContextMenuHold now prefer `userLauncherVisible` and only fall back to `launcherVisible`.
  - The dead `:root:has(...) .buttons-wrapper moz-button > :is([slot="icon"], ...)` fallback at the end of 07.
- **Corrected A9 (19-rail-icons):** the colours are now written into the SVGs per theme, not taken from `context-fill`.
- **Added**
  - 18-firefox-160-fixes.css and 17-glass-transparency.css (sections E2, E3 and F).
  - The Firefox-owned light-DOM ids and classes that 03, 05, 08 and 15 depend on (new section H).
  - The scripts that were missing from section C (C18 to C26).
  - A table of every monkey-patch and its load-order dependency (new section I).
  - New open problems (see Open Problems below).

## 2026-11-15

- The dead image blocks in 02 are removed. 17 now owns the image, including `--uc-bg-x` and `--uc-bg-y`, via `abs()` inset growth. This needs `abs()` support, Firefox 118 or later.
- The comments in 01 and 06 point at 17.
- The sidebarRailHold header and the 07 `var()` fallbacks now match the code defaults.
- The stale 36px figures in 14 are reworded.
- The duplicate `extensionIcons` line in userChrome.css is removed.
- The script file is named `railExpandTargets.uc.js` everywhere.

## Open Problems

1. Resolved 2026-11-21: `sidebarPushSettle.uc.js` `sidebarMain()` is `querySelector("sidebar-main")` again (it had been `getElementById`, always null, after the 2026-11-20 edits were made on an older base).
2. Resolved 2026-11-21: `userContent.css` is back with the global scrollbar colours, `@namespace xul` and the Screenshots / PiP rules. The leftovers are fixed too: the `userChrome.css` header no longer claims userContent.css styles the sidebar panels (and lists Theme mode and Colour source among the Customize switches), the `:lang()` comment in userContent.css says 14 languages, and the clock-label override is marked as optional.
3. Resolved 2026-11-21: the README preferences table lists `uc.theme.colors`, `uc.theme.lastId`, `uc.newtab.sheet` and `ui.systemUsesDarkTheme`; the Features list covers Colour source and Theme mode. Also in the README: the in-page links to Fonts and Transparency pointed at the wrong step numbers (now `#4-fonts`, `#6-transparency`), and a stray `'''` / `"` around the transparency note is gone.
4. Resolved 2026-11-21: the `sidebarRailHold.uc.js` header (it said syncCustomize does not strip `[expanded]`, and still described the `::part()` chevron fade as the live path) and the `sidebarOverflowFit.uc.js` header (it said `browser.chrome.toolbar_tips` is switched off once) now match the code.

5. Resolved 2026-11-23: the » menu entry of `ExtensionToggles.uc.js` was tested by the author on Firefox 160, no issues.

6. Resolved 2026-11-23: `FaviconUpgrader.uc.js` was tested by the author on Firefox 160, no issues (including with `extensionIcons.uc.js`, which only calls `gBrowser.setIcon`). Still true: WhatsApp Web answers the page-HTML fetch with HTTP 400, so the live-DOM read is the only discovery path there; and the cause of the cumhuriyet.com.tr dropdown fix is unknown (see the observed list of 2026-11-22).

Seen working on Firefox 160 (not re-tested after later Firefox updates): `ExtensionToggles.uc.js`, including the » menu entry.

Verified on 2026-11-17 and not re-tested since: the fullscreen overlay rewrites from 2026-11-16 (`:has()` removal, `#browser` anchoring) and the close with fullscreen "Hide toolbars" on.

## Known behaviour (not problems)

- **sidebarPushSettle writes its `--uc-push-*` variables on `#browser`, not `:root`.** A changed custom property on `:root` restyles every element, which costs CPU. The variables read by 12 sections 7 and 8 inherit from `#browser`. If `#browser` does not contain both `#sidebar-container` and `#tabbrowser-tabbox`, the script falls back to `:root`. The page next to the rail follows a fixed rule per side (`applyGeometry`): on a left rail it slides with the rail, on a right rail it stays still. The earlier `RIGHT_PAGE_MODE` switch no longer exists.
- **The Browser Toolbox lags rail animation while it is open**, because the inspector follows every inline-style change. Judge smoothness with it closed.
- **userContent.css has one rule that touches every web page**: the scrollbar colours. They follow the page's colour scheme (dark `#666` on `#222`, light `#9a9a9a` on `#ececec`). Everything else is scoped to about:newtab / about:home, about:blank (PiP) or the Screenshots overlay.
- **The about:newtab section depends on Firefox's own markup** (section J of the dependency doc), written against Firefox 160. A renamed class makes its rule stop matching and that part falls back to Firefox's look. One thing is hand-kept: the heading list (14 languages).
- **FaviconUpgrader waits for a page to settle.** The first lookup on a page takes up to about 4 s (the live DOM is re-read until it stops changing); Firefox shows the site's own icon meanwhile. A state frame such as an unread badge shows at its native size for a moment the first time its address is seen, then at the best rendition the server offers (WhatsApp Web: 32 px via `2x`, while the idle icon can be 64 px from the apple-touch icon). Results for individual frames are kept in memory only, so the first cycle after a restart is the unsharpened one.
- **Once a tab is "dynamic" (more than 3 icon addresses in one page load), even its idle icon goes through the density path** instead of the cached apple-touch icon. A state frame that is declared in the DOM at the moment of the first lookup is cached as the page's idle icon and replaced by ours, so that badge does not show until its cache entry expires (10 minutes for a thin page, longer otherwise).
- **The tab and Places can show different icons for the same site.** For a site whose own icon is kept, the tab shows Firefox's own icon, while bookmarks and the address bar may hold the script's sharp PNG of it (a soft plan, only when Firefox's copy would be served under 32 px).
- **Places icons arrive over time, and only for chosen sites by default.** With *Chosen sites* (the default) nothing is written for other sites; *All sites* is needed for the full effect. A bookmarked site gets its icon when its tab loads (1.2 s and 5 s after the icon event) or when the background sweep reaches it (20 s after start, at most 400 lookups per start). Until then bookmarks and the dropdown show Firefox's own icon, and the address-bar dropdown may keep showing an already-loaded image until it is rebuilt.
