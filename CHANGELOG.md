# Changelog

All notable changes to this project are documented here.
Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versioning: [SemVer](https://semver.org/).

## [1.0.4]
### Added
- Favicon rounding settings and transparent shading for softer look.

### Changed
- New sidebar animations are made to use wall-clock progress instead of summed frame deltas.
- AltGr button triggering Ctrl on press; triggering a send to tab signal when hovering on a PiP video on keyboard layouts different than US ones. 

### Fixed
- Chevron/Bottom Buttons on sidebar hiding/revealing properly
- Audio mute/unmute/blocked buttons nudged to fit inside their tabs under vertical tabs.

## [1.0.3]
### Added
- "Accent Colour" colors the second color of the gradient now, if the "Two-colour gradient" setting is on. 
  - It also dims "Accent Colour" on dark mode and switches icon colors accordingly. Try to pick light theme colors, if you like to switch around light/dark themes.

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
