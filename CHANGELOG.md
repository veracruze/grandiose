# Changelog

All notable changes to this project are documented here.
Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versioning: [SemVer](https://semver.org/).
The history from before the first release is in [`docs/CHANGELOG-pre-release.md`](docs/CHANGELOG-pre-release.md).

## [Unreleased]
### Added
- Installer: it now lists the Firefox profiles it finds and asks which one to use (Enter takes the default). New options `-ListProfiles` (print the profiles and stop) and `-ProfileName "<name>"` (pick one without asking). `-ProfilePath` still works.
- `program/defaults/pref/config-prefs.js` switches on the new tab page's clocks and weather widgets by default (the toggles stay in the new tab page's Customize panel).

### Changed
- README: the install command no longer needs a profile path, and there is a second command with `-Blur` for transparency.
- Hamburger spacing in a restored (floating) window has its own values per density (`css/07` section 17); the Compact Extensions-to-hamburger gap is 1px.
- Docs: installer options, the system-wide Poppins install and the loader's new tab prefs are described in `README.md`, `docs/INSTALL.md`, `docs/TROUBLESHOOTING.md` and `docs/PREFERENCES.md`.

## [Unreleased]
### Added
- Installer: it now lists the Firefox profiles it finds and asks which one to use (Enter takes the default). New options `-ListProfiles` (print the profiles and stop) and `-ProfileName "<name>"` (pick one without asking). `-ProfilePath` still works.
- `program/defaults/pref/config-prefs.js` switches on the new tab page's clocks and weather widgets by default (the toggles stay in the new tab page's Customize panel).

### Changed
- README: the install command no longer needs a profile path, and there is a second command with `-Blur` for transparency.
- Hamburger spacing in a restored (floating) window has its own values per density (`css/07` section 17); the Compact Extensions-to-hamburger gap is 1px.
- Docs: installer options, the system-wide Poppins install and the loader's new tab prefs are described in `README.md`, `docs/INSTALL.md`, `docs/TROUBLESHOOTING.md` and `docs/PREFERENCES.md`.

## [Unreleased]
### Added
- Installer: it now lists the Firefox profiles it finds and asks which one to use (Enter takes the default). New options `-ListProfiles` (print the profiles and stop) and `-ProfileName "<name>"` (pick one without asking). `-ProfilePath` still works.
- `program/defaults/pref/config-prefs.js` switches on the new tab page's clocks and weather widgets by default (the toggles stay in the new tab page's Customize panel).

### Changed
- README: the install command no longer needs a profile path, and there is a second command with `-Blur` for transparency.
- Hamburger spacing in a restored (floating) window has its own values per density (`css/07` section 17); the Compact Extensions-to-hamburger gap is 1px.
- Docs: installer options, the system-wide Poppins install and the loader's new tab prefs are described in `README.md`, `docs/INSTALL.md`, `docs/TROUBLESHOOTING.md` and `docs/PREFERENCES.md`.

## [Unreleased]
### Added
- Installer: it now lists the Firefox profiles it finds and asks which one to use (Enter takes the default). New options `-ListProfiles` (print the profiles and stop) and `-ProfileName "<name>"` (pick one without asking). `-ProfilePath` still works.
- `program/defaults/pref/config-prefs.js` switches on the new tab page's clocks and weather widgets by default (the toggles stay in the new tab page's Customize panel).

### Changed
- README: the install command no longer needs a profile path, and there is a second command with `-Blur` for transparency.
- Hamburger spacing in a restored (floating) window has its own values per density (`css/07` section 17); the Compact Extensions-to-hamburger gap is 1px.
- Docs: installer options, the system-wide Poppins install and the loader's new tab prefs are described in `README.md`, `docs/INSTALL.md`, `docs/TROUBLESHOOTING.md` and `docs/PREFERENCES.md`.

## [1.0.9]
### Fixed
- Poppins is now installed system-wide (C:\Windows\Fonts + HKLM), so it appears on
  about:newtab / about:home — Firefox's sandboxed content process could not reliably
  read per-user fonts. The installer now asks for admin permission once for the fonts.
- Old per-user Poppins registrations from earlier versions are cleaned up automatically.
- Font installation no longer requires Windows 10 1809+.
- Toolbar button alignments for drag-able non-maximized windows for consistency.

## [1.0.8]
### Added
- `tools/check.mjs` and a GitHub Actions workflow: checks that paths, script names, preference names and links in the code and docs exist.
- `tools/backup-settings.ps1`: back up and restore theme settings.

### Changed
- The README is now install, daily use, backup and uninstall. Details moved to `docs/`.

### Fixed
- Missing tab throbber: `css/04` now loads `chrome/images/thinking-dots.svg`, where the file is.
- Documentation no longer describes files that are not shipped, or says that no `user.js` is shipped.

## [1.0.7]
### Added
- Fullscreen controls and transparency gets controlled with PiP opacity and mouse. You can layer persistent fullscreen videos on the background While you work on the foreground without losing a monitor.
- Fullscreen twoliner Tabs/Navbar activation for portrait mode. 

### Changed
- More button alignment for sidebar and navbar.
- Popup window layouts, when any version of vertical tabs are active. Ctrl + L to reveal the urlbar to see the link to avoid/check attempts of phishing.

## [1.0.6]
### Added
- Alignment of the hamburger button on monitor portrait mode in all 3 densities.

## [1.0.5]
### Added
- `selfCheck.uc.js`: a few seconds after startup it checks that the Firefox internals the theme depends on still exist and logs one `[uc] selfcheck:` line to the Browser Console (Firefox version, checks passed, which failed). It says so when Firefox was updated since the last run. Switch off with `uc.selfcheck.enabled` = false.
- Narrow-window layout for vertical tabs (`css/03`, `horizontalTabOverflow.uc.js`): at or below `CONFIG.narrowPx` (1700 CSS px) the floating address bar and the status feed are centred on the page, with the feed stacked directly above the bar, instead of sharing the bottom edge. The script sets `uc-narrow` on the window; the CSS has no copy of the breakpoint.
- `SidebarToggles.uc.js`: Headers/grouping and more styling via sliders under "Customize sidebar" panel.

### Changed
- `07-split-glows-density.css`: removed the unused `--favicon-radius` / `--favicon-fade-end` density variables (nothing reads them since the favicon rounding revert).
- `horizontalTabOverflow.uc.js` / `css/20-tabstrip-overflow.css`: the horizontal tab strip now has a two-line layout (tabs on their own row above the navbar) and **no compact sizing**. Tabs keep their normal width and title in both layouts. A restored window is always two-line (pure CSS, `sizemode="normal"`). A maximized window is two-line on a portrait monitor (`CONFIG.portraitTwoline`) or when the one-line layout overflows, which is measured with the layout forced to one-line first, so the answer cannot flip-flop. The old `uc-tabstrip-compact` attribute, the compact selected tab and the idle hover-resize are gone; the script removes the attribute if an older version left it.
- `chrome/CSS/` is now `chrome/css/`, the name `userChrome.css`, `chrome.manifest` and the README already used. This matters on case-sensitive checkouts.
- The pre-release changelog moved to `docs/CHANGELOG-pre-release.md` (its license note now says GPLv3).
- README: Colour source is "User Defined" (was "Accent"), the `css/` listing covers all modules, Troubleshooting points at the selfcheck line.
- `docs/shadow-dom-dependencies.md`: C1 (`@run-at` is ignored by the loader), C14 / section I (PiP hover-return works through its own cursor poll while click-through is on), C34 (the open Check is resolved).

### Fixed
- `SidebarToggles.uc.js`: removed the `@run-at document-start` header line (fx-autoconfig does not parse it); the dark-mode luminosity example comment matches the real 0 / 25 range.
- `01-tokens.css`: `--uc-grad-panel` was defined twice (the later one always won); two declarations sat on one line.
- `03-urlbar.css`: removed a dead `#identity-box.extensionPage { max-width: 35px }` rule and a light-mode dropdown glyph block that the rules at the end of the file overrode.
- `18-firefox-160-fixes.css`, `extensionIcons.uc.js`, `userChrome.css`: comments and header list brought in line with the code (`pipSettings.uc.js` was missing from the list).

## [1.0.4]
### Added
- Favicons have a simple rounded-corner rule (`css/04`). The configurable rounding and fade settings that were tried first were reverted.

### Changed
- New sidebar animations are made to use wall-clock progress instead of summed frame deltas.
- AltGr button triggering Ctrl on press; triggering a send to tab signal when hovering on a PiP video on keyboard layouts different than US ones.

### Fixed
- Chevron/Bottom Buttons on sidebar hiding/revealing properly
- Audio mute/unmute/blocked buttons nudged to fit inside their tabs under vertical tabs.

## [1.0.3]
### Added
- "Accent Colour" colors the second color of the gradient now, if the "Two-colour gradient" setting is on.
  - In dark mode (Colour source = User Defined) the "Gradient colour" is dimmed; the Accent colour is not. Try to pick light theme colors, if you like to switch around light/dark themes.

- Better handling of luminosity values when switching from light theme mode to dark theme, vice versa. Before it was a -100 Lum. flat; now it looks how high your luminosity is in a scale of
  240 to 0 and decides how high should your dark theme Lum. should be in a scale of 0- 25.
- A way to disable OS level window sizing and click events on PiP videos via "PiP mouse" setting inside "Customize Sidebar" panel for true unobstructed video viewing experience.
- Urlbar debug for scripts, one esc press to close the urlbar, better focus detection, more triggers to redraw selection.

### Changed
- How PiP (Picture in picture) is modified. It's now being handled on native OS handle level, which means you can have PiP videos open and interact with what stands under it after you set transparency. You have to set PiP mouse to "Off" and tap your right alt to enable/disable your PiP controls. All other functionality remains as is.
- Ctrl + Hover over a PiP window still returns the video to its tab and also opens them; even when click-through mode is active.

### Fixed
- Url dropdown bookmark star color follows dark/light themes. (White/Black with a tiny tint of accent color)
- pip.Control.uc.js not grabbing extension based videos with "Ctrl + Hover on Tab".
- forceSchemePerSite.uc.js - Fixed the timing of script applying and added occasions for removing (added better tracking).

## [1.0.2]
### Added
- Firefox 161 introduced colored Urlbar drop down menu icons. Colored them properly in dark/light modes.
- Floating window mode organization for tabs. Scripted behavior for maximized and floating states.
- Control toggles and transparency controls for PIP (Picture in picture) video in Customiz Sidebar Panel.
- Split tab bar functions for maximized and floating versions of browser window.

### Fixed
- Multiselect and newtab visuals.
- Splitview tab group styling. Tabs now fill the frame and have centered favicons.

## [1.0.1]
### Added
- Default settings for someone installing on a fresh install.
  - Setting the transparent background png as default.
  - A better Toolbar Button placement on install. Cleaned clutter.

### Fixed
- Favicon clipping outside of the tab, while tab close animation plays. (Horizontal Tabs).
- Hamburger button alignment.
- Extensions toggles button placing itself on the navbar on a fresh install. Now it lands on sidebar as intended.
- Some errors/false errors thrown by the installer.
- Light mode having white text on white button on white background on popup messages/notifications.
- Sidepanel opening caused snapshot duplication via document.startViewTransition.

## [1.0.0] - 2026-11-24
### Added
- Initial release: vertical tab rail, audio badge, tab glows, userscripts.
- Tested on Firefox 160.x.
