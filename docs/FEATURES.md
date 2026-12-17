# Features
- **Window sizing** It's controlled by dragging sides or edges of the screen. If you want to minimize/maximize or use layout features of Windows, use "Windows Button + Up, Down, Left or Right". Alt + F4 closes the browser, or close all the tabs with Alt + W.
- **3 Density Settings** All available for both horizontal and vertical setups + windowed and fullscreen animations.
- **Overlay Mode** A mode that doesn't move the page when the sidebar expands.
- **Full featured right side rail for vertical tabs** Bug free with every feature available to the left side rail.
- **Eyedropper Tool to select theme colors** Open a video or a picture and pick the colors, edit those colors, customize as you like.
- **Fully customizable real transparency** See behind your browser, blur it, make it opaque or semi-transparent.
- **Higher quality extension icons** JS script for extensions (`extensionIcons.uc.js`).
- **Higher quality website favicons** (`FaviconUpgrader.uc.js`): a tab icon of 32 px or more is left alone (32 to 96 px is sharp); a smaller one is replaced by the best icon the site offers (its declared icon, apple-touch icon, web manifest, `/favicon.ico`, or a bigger `2x` / `3x` / `4x` rendition of a `1x` address), drawn as a sharp PNG of at most 64 px. A bigger icon is always better than a 16 px one. Animated icons (GIF, APNG, animated WebP) are never flattened, and pages that change their own icon (unread badges, spinners) are left alone, except that SVG frames are sharpened. **Change favicon…** in the tab context menu lets you pick a found icon, paste your own image or address, or choose *Site's own* / *Automatic* per site.
  - **Bookmarks, history and the address-bar dropdown** read their icons from Firefox's favicon database, not from the tab, so the script writes its icon there too. This also does what the *Cache Favicons for Bookmarks* extension did: an icon sent with `Cache-Control: no-store` no longer leaves a globe. A site whose own icon is kept still gets one sharp PNG of it there when Firefox would otherwise serve a small copy (under 32 px). Scope: **Bookmarks & address bar** in the panel (*Chosen sites* / *All sites* / *Off*; pref `extensions.uc.faviconUpgrader.placesScope`). The default is **Chosen sites**: set it to **All sites** to be fully active for every bookmarked site. Bookmarked sites are looked up once in the background after startup, and a new bookmark gets its icon at once. *Off* removes what the script wrote.
  - It does nothing in private windows. English labels only.
- **Tabs** They nest the navigation buttons inside the active tab, active tab titles scroll on hover, you can close them with Ctrl + W or the middle mouse button.
- **Horizontal tab layout**: a restored window puts the tabs on their own row above the navbar; a maximized window keeps one line unless the tabs would overflow or the monitor is in portrait (`css/20`, `horizontalTabOverflow.uc.js`). The script only decides between the two layouts; tabs keep their normal width and title.
- **Narrow-window layout** (vertical tabs): at 1700 px wide or less the floating address bar and the status feed are centred on the page, with the feed above the bar (`css/03`, `horizontalTabOverflow.uc.js`).
- **Picture-in-Picture settings** (Windows): *PiP mouse* Off makes the PiP window click-through so you can use what is under it, and a tap of **Right Alt** toggles its controls; *PiP opacity* sets the video's resting opacity (`pipSettings.uc.js`).
- **Update self-check**: a few seconds after startup one `[uc] selfcheck:` line in the Browser Console says whether the Firefox internals the theme needs are still there (`selfCheck.uc.js`).
- **Vertical Tabs URL Bar** Activate by Ctrl + L or open a new tab with Ctrl + T.
- **Vertical tab rail** Full functionality + improved functionality.
  - Smoother animations with fullscreen and windowed modes.
  - Expand-on-hover + hide-sidebar + always-on, 3 density tiles, and a fade/slide of titles as the rail opens (`css/06`, `07`, `14`).
  - Auto-hide navigation buttons set to display on hover.
  - Sidebar behavior changes on hover on different objects.
  - Title scrolls, if the title is too long to read.
- **Customize sidebar panel** additions, grouped under headlines with sliders: Picture-in-Picture (PiP mouse, PiP opacity), Appearance (theme mode Light / Dark / Device, color scheme, selection colour, density), Sidebar behaviour (overlay mode, hover delay), Colours (colour source *User Defined* or *Firefox theme*, accent, gradient colour), Gradient & glow (two-colour gradient, gradient accent / amount / angle, glow), Background image (image, opacity, dimming) and Translucency (surface, tab, popup) (`SidebarToggles.uc.js`).
- **Colour source and Theme mode** Choose *User Defined* (the Accent colour field, or your Windows accent while it is empty) or *Firefox theme*. With a non-default theme the accent and gradient colours are copied from the active theme and follow it when you switch themes or light/dark variants (the two colour fields are dimmed while it is on). The same accent colours the buttons and toggles on `about:newtab`. Theme mode is the same Light / Dark / Device switch as `about:addons` > Themes (`SidebarToggles.uc.js`).
- **Fullscreen overlay mode**: toolbar and rail slide over the page instead of resizing it (`css/11`, `12`, `fullscreenOverlayMode.uc.js`).
- **Sidebar panels over the page** (History, Bookmarks, Customize) so nothing resizes when they open (`css/13`).
- **Hide-sidebar edge reveal** and the *Keep sidebar visible* / *Reveal sidebar* menu items (`sidebarAutoHide.uc.js`). The labels follow the interface language (17 languages, English fallback).
- **Domain highlight** in the address bar, and a **security badge** for `http://` and mixed-content pages (`urlHostHighlight.uc.js`, `css/03`).
- **Status feed** in vertical-tabs mode: link and loading status as a small chat-style list at the bottom right (`statusJson.uc.js`).
- **Back/forward inside the selected tab** (`moveNavToActiveTab.uc.js`).
- **Split view**: tethered tab pairs with a glow, and a divider drag guide that changes color at thirds and quarters (`css/08`, `betterSplitViewSeparator.uc.js`).
- **Tab groups and pinned tabs** styled as one piece, with the group name in the tab preview (`css/15`, `tabPreviewGroup.uc.js`).
- **Picture-in-Picture control**: Ctrl + hover over a tab opens PiP, Ctrl + hover over the PiP window returns the video (`pipControl.uc.js`).
- **Per-site forced color scheme**: tab context menu, Ctrl+Alt+L (light) and Ctrl+Alt+D (dark) (`forceSchemePerSite.uc.js`). The labels follow the interface language (17 languages, English fallback).
- **Extension toggles panel**: a button at the end of the rail's top button group, and an *Extensions* entry in the » overflow menu (directly above *Customize sidebar*), open a panel with a switch for every installed extension, with search and All / On / Off filters (`ExtensionToggles.uc.js`). It uses Firefox's add-on manager, so it needs no policy or extra setup. Extensions Firefox locks or blocks show a dimmed switch. English labels only.
- **Popup windows** (`window.open`, sign-in windows) with vertical tabs: no rail and no navbar, only the floating address bar at full width (Ctrl+L), through `uc-popup` (`uiStateFlags.uc.js`, `css/06`).
- **Menu bar** (Alt) drops down under the toolbar row, lined up with the address bar (`css/09`).
- **Feather icons** for the context menu, app menu, downloads button and the rail's tool buttons, URL dropdown icons (`css/05`, `19`).
- **Accessibility**: reduced motion and Windows high-contrast support (`css/16`).

## Throbber
The tab loading indicator is drawn from `chrome/images/thinking-dots.svg` as a mask and coloured with the accent. If the file is missing, the throbber disappears.

## New tab page (`about:newtab`)
`userContent.css` restyles `about:newtab` / `about:home` to a transparent, minimal layout: large thin clocks, a weather block, and a flat shortcuts grid. It needs the **Poppins** font (see [Fonts](INSTALL.md#fonts)) and was written against the Firefox 160 new tab DOM. Its accent colour follows the Colour source / Accent setting of the Customize panel (pushed by `SidebarToggles.uc.js`).

You will probably want to edit in `userContent.css`: `--bj-left`, `--bj-clock`, `--bj-tile` and `--bj-pitch` at the top of the file control position and sizes.

`userContent.css` also sets `scrollbar-color` for every page (dark, or light when the page is shown in the light scheme). Delete that rule if you do not want it.
