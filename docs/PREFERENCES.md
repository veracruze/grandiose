# Preferences

The Express Install writes the settings in [`user.js`](../user.js) into your profile's `user.js`, inside a marked block at the end of the file. Firefox applies that block on **every start**, so:

- A setting listed in `user.js` that you change in `about:config` is reset at the next start.
- If your own `user.js` sets the same preference above the block, the theme's value wins.
- To keep your own value, add your line **below** the block.

If you install by hand, set the preferences below in `about:config`, or copy `user.js` into your profile folder.

## Required and recommended

| Preference | Type | Value | Why |
|---|---|---|---|
| `toolkit.legacyUserProfileCustomizations.stylesheets` | Boolean | `true` | **Required.** Lets Firefox load `userChrome.css` and `userContent.css`. |
| `browser.toolbars.bookmarks.visibility` | String | `never` | Optional. Hides the bookmarks toolbar for a minimal look. If you show it, the theme makes room for it. |
| `browser.tabs.inTitlebar` | Integer | `1` | Tabs live in the title bar. The window buttons are hidden by the theme, so close windows with Alt+F4 or the taskbar. |
| `browser.tabs.allow_transparent_browser` | Boolean | `true` | Needed for the transparent page frame (`css/17`). |
| `browser.compactmode.show` | Boolean | `true` | Optional. Shows **Compact** in Customize Toolbar > Density. The theme has a layout for it. |

If a pref does not exist yet, create it with the type shown above.

## Preferences the theme manages itself
You do not need to set these. They are written by the scripts or the Customize sidebar panel, and setting them by hand just changes the same values.

| Preference | Set by | Meaning |
|---|---|---|
| `browser.uidensity` | Customize panel | Standard / Compact / Touch |
| `layout.css.prefers-color-scheme.content-override` | Customize panel | Color scheme (Dark / Light / System / Browser) |
| `ui.highlight`, `ui.highlighttext`, `uc.selection-colour.mode` | Customize panel | Selection colour |
| `uc.accent.override`, `uc.accent.opacity` | Customize panel | Accent colour and opacity |
| `uc.gradient.amount`, `uc.gradient.angle`, `uc.gradient.accent`, `uc.gradient.color`, `uc.gradient.two` | Customize panel | Gradient look. `two` = Two-colour gradient (0 / 1): the gradient runs from the Accent colour to the Gradient colour |
| `uc.pip.mouse` | Customize panel | PiP mouse: 1 = normal, 0 = click-through (Right Alt toggles it while a PiP window is open; Windows) |
| `uc.pip.opacity` | Customize panel | PiP opacity, 10-100 (unset = the CSS default) |
| `uc.glow.strength` | Customize panel | Tab and split-view glow |
| `uc.background.image`, `uc.background.dim`, `uc.background.image.opacity` | Customize panel | Background image |
| `uc.surface.opacity`, `uc.tab.opacity`, `uc.popup.opacity` | Customize panel | Translucency |
| `uc.theme.colors` | Customize panel | Colour source: User Defined (0) or Firefox theme (1). With a non-default theme the accent and gradient colours follow the theme |
| `uc.theme.lastId` | `SidebarToggles.uc.js` | Remembers the last active theme, so a theme change made while Firefox was closed is noticed |
| `uc.newtab.sheet` | `SidebarToggles.uc.js` | Remembers the user sheet that gives `about:newtab` the accent colour |
| `ui.systemUsesDarkTheme` | Customize panel | Theme mode: Light (0), Dark (1) or Device (no value set, same as `about:addons`) |
| `uc.fullscreen.overlay-mode` | Customize panel | Fullscreen bars overlay the page (1) or push it (0) |
| `sidebar.animation.expand-on-hover.delay-duration-ms` | Customize panel | Expand-on-hover delay |
| `uc.sidebar.keepVisible` | Toolbar context menu | Keep the rail visible in *Hide tabs and sidebar* mode |
| `uc.sidebar.savedVisibility` | `vtRememberVisibility.uc.js` | Remembers the sidebar visibility across vertical-tabs toggles |
| `uc.forceScheme.sites` | `forceSchemePerSite.uc.js` | Per-site forced light/dark list |
| `extensions.uc.faviconUpgrader.placesScope` | `FaviconUpgrader.uc.js` panel (*Change favicon…* > *Bookmarks & address bar*) | Which sites get the upgraded icon in bookmarks, history and the address-bar dropdown: `sites` (default, only chosen ones), `all` (every site, the full effect) or `off` |
| `uc.railHold.*` | Optional | Fade timings of the rail's button row and » chevron |
| `uc.overlay.js-rail` | Optional | Set to `false` to use the CSS-only rail slide in overlay mode |
| `uc.urlbar.esc-closes` | Optional | `true` (default): one Esc press closes the address bar after Ctrl+L. `false` = Firefox's own two presses |
| `uc.selfcheck.enabled`, `uc.selfcheck.lastVersion` | Optional / `selfCheck.uc.js` | Set `enabled` to `false` to switch the startup self-check off; `lastVersion` remembers the Firefox version of the previous start |
| `browser.urlbar.formatting.enabled` | `urlHostHighlight.uc.js` | Set to `false` by the script (it draws its own domain highlight) |

Debug-only prefs (all default to `false`): `uc.urlbar.keep-visible`, `uc.urlbar.debug`, `uc.pushSettle.debug`, `uc.sidebarAutoHide.debug`.

## Set by the loader
`program/defaults/pref/config-prefs.js` is copied into Firefox's install folder (by the installer, or by hand, see [Installation details](INSTALL.md#manual-installation)). Besides the autoconfig switches it makes the new tab page's clocks and weather available. These are defaults, not locked values: the on/off toggles stay in the new tab page's *Customize* panel.

| Preference | Type | Value |
|---|---|---|
| `browser.newtabpage.activity-stream.widgets.system.enabled` | Boolean | `true` |
| `browser.newtabpage.activity-stream.widgets.system.clocks.enabled` | Boolean | `true` |
| `browser.newtabpage.activity-stream.widgets.system.weather.enabled` | Boolean | `true` |
| `browser.newtabpage.activity-stream.system.showWeather` | Boolean | `true` |
| `browser.newtabpage.activity-stream.feeds.weatherfeed` | Boolean | `true` |

## Set by the loader
`program/defaults/pref/config-prefs.js` is copied into Firefox's install folder (by the installer, or by hand, see [Installation details](INSTALL.md#manual-installation)). Besides the autoconfig switches it makes the new tab page's clocks and weather available. These are defaults, not locked values: the on/off toggles stay in the new tab page's *Customize* panel.

| Preference | Type | Value |
|---|---|---|
| `browser.newtabpage.activity-stream.widgets.system.enabled` | Boolean | `true` |
| `browser.newtabpage.activity-stream.widgets.system.clocks.enabled` | Boolean | `true` |
| `browser.newtabpage.activity-stream.widgets.system.weather.enabled` | Boolean | `true` |
| `browser.newtabpage.activity-stream.system.showWeather` | Boolean | `true` |
| `browser.newtabpage.activity-stream.feeds.weatherfeed` | Boolean | `true` |

## Set by the loader
`program/defaults/pref/config-prefs.js` is copied into Firefox's install folder (by the installer, or by hand, see [Installation details](INSTALL.md#manual-installation)). Besides the autoconfig switches it makes the new tab page's clocks and weather available. These are defaults, not locked values: the on/off toggles stay in the new tab page's *Customize* panel.

| Preference | Type | Value |
|---|---|---|
| `browser.newtabpage.activity-stream.widgets.system.enabled` | Boolean | `true` |
| `browser.newtabpage.activity-stream.widgets.system.clocks.enabled` | Boolean | `true` |
| `browser.newtabpage.activity-stream.widgets.system.weather.enabled` | Boolean | `true` |
| `browser.newtabpage.activity-stream.system.showWeather` | Boolean | `true` |
| `browser.newtabpage.activity-stream.feeds.weatherfeed` | Boolean | `true` |

## Set by the loader
`program/defaults/pref/config-prefs.js` is copied into Firefox's install folder (by the installer, or by hand, see [Installation details](INSTALL.md#manual-installation)). Besides the autoconfig switches it makes the new tab page's clocks and weather available. These are defaults, not locked values: the on/off toggles stay in the new tab page's *Customize* panel.

| Preference | Type | Value |
|---|---|---|
| `browser.newtabpage.activity-stream.widgets.system.enabled` | Boolean | `true` |
| `browser.newtabpage.activity-stream.widgets.system.clocks.enabled` | Boolean | `true` |
| `browser.newtabpage.activity-stream.widgets.system.weather.enabled` | Boolean | `true` |
| `browser.newtabpage.activity-stream.system.showWeather` | Boolean | `true` |
| `browser.newtabpage.activity-stream.feeds.weatherfeed` | Boolean | `true` |
