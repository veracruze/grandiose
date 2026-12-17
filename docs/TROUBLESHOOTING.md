# Troubleshooting

## Theme problems

1. Open the Browser Console (`Ctrl+Shift+J`) and filter for `[uc]`. `selfCheck.uc.js` prints one `[uc] selfcheck:` summary line a few seconds after startup (Firefox version, how many checks passed, which failed); each script also logs one line if a Firefox member it needs is missing.
2. Nothing styled at all: check `toolkit.legacyUserProfileCustomizations.stylesheets` and clear the startup cache.
3. CSS works but scripts do nothing: fx-autoconfig is not loading. Check its setup and the Browser Console.
4. Missing throbber or fonts: check that `chrome/images/thinking-dots.svg` and your font files (see [Fonts](INSTALL.md#fonts)) exist.
5. A site's tab icon is not upgraded: filter the Browser Console for `[uc] FaviconUpgrader:`. The lines are off by default; turn them on with `__ucFaviconUpgraderDebug.CONFIG.debug = true` in the Browser Console (or `debug: true` at the top of the script) and reload the tab. `declared icons via live DOM` lists what the page offers, `shown icon:` is the one Firefox picked, `keep` means it is already good enough (32 px or more) or nothing better was found, and `page swaps its icon itself, passing through` means the page animates its own icon.
6. Bookmarks or the address-bar dropdown show a small or blurry icon: in the Browser Console run `await __ucFaviconUpgraderDebug.getFav(Services.io.newURI("https://example.com/"))` for a page of that site. A `.uri.spec` containing `/.uc-favicon-upgrader/` is the script's icon, and `.width` is its size. Nothing is written if the panel's *Bookmarks & address bar* is *Off*, or *Chosen sites* (the default) without the site: set it to *All sites* or use *Include this site*. Opening the site in a tab and waiting a few seconds, or *Refresh this site* in the panel, redoes it.

## Installer problems

- **Preferences not applied:** the installer reads `user.js` from the repository root. If it is missing there, you get a `user.js not found in the download` warning. See [Preferences](PREFERENCES.md).
- **`.uc.js` scripts do nothing:** the loader step was declined or failed. Run the installer again and accept the permission prompt, or pass `-FirefoxDir`.
- **Missing fonts:** the installer prints which ones could not be downloaded. The theme falls back to Firefox's own font.
- **Wrong profile used:** run the installer with `-ListProfiles` to see every profile, then pass `-ProfileName "<name>"` or `-ProfilePath`.
- **Poppins missing on the new tab page:** the system-wide font install needs the administrator prompt. If you declined it, run the installer again and accept it, or install the four `Poppins-*.ttf` files from `chrome\fonts` for all users by hand (right-click > *Install for all users*).
- **Wrong profile used:** run the installer with `-ListProfiles` to see every profile, then pass `-ProfileName "<name>"` or `-ProfilePath`.
- **Poppins missing on the new tab page:** the system-wide font install needs the administrator prompt. If you declined it, run the installer again and accept it, or install the four `Poppins-*.ttf` files from `chrome\fonts` for all users by hand (right-click > *Install for all users*).
- **Wrong profile used:** run the installer with `-ListProfiles` to see every profile, then pass `-ProfileName "<name>"` or `-ProfilePath`.
- **Poppins missing on the new tab page:** the system-wide font install needs the administrator prompt. If you declined it, run the installer again and accept it, or install the four `Poppins-*.ttf` files from `chrome\fonts` for all users by hand (right-click > *Install for all users*).
- **Wrong profile used:** run the installer with `-ListProfiles` to see every profile, then pass `-ProfileName "<name>"` or `-ProfilePath`.
- **Poppins missing on the new tab page:** the system-wide font install needs the administrator prompt. If you declined it, run the installer again and accept it, or install the four `Poppins-*.ttf` files from `chrome\fonts` for all users by hand (right-click > *Install for all users*).
- **Firefox was running:** the files are still copied. Restart Firefox to apply them.
- **Undo:** the previous `chrome` folder is in `chrome.backup-<date>` in your profile. See also [Uninstall](../README.md#uninstall).

## Known limitations

- Firefox 160 only. See [`shadow-dom-dependencies.md`](shadow-dom-dependencies.md) for everything the theme depends on and a checklist to run after a Firefox update.
- `FaviconUpgrader.uc.js` and `ExtensionToggles.uc.js` have English labels only. The other scripts that add menu items (`sidebarAutoHide.uc.js`, `forceSchemePerSite.uc.js`) are localized in 17 languages with an English fallback; `sidebarAutoHide` finds the vertical-tabs menu item by its Fluent id.
- `pipControl.uc.js` imports `moz-src:///toolkit/components/pictureinpicture/PictureInPicture.sys.mjs`, a new scheme that may change.
- The eyedropper (the **Pick** button) uses Firefox DevTools internals and may break in a future release.
- `ExtensionToggles.uc.js` adds its button to the rail's top button group and an entry to the » overflow menu, and uses Firefox's `AddonManager`. If either changes, it logs a `[uc] ExtensionToggles:` warning and stops, or falls back to a button in the toolbar. Set `PLACE.rail` or `PLACE.overflow` to `false` at the top of the script to keep only one of the two.
- `FaviconUpgrader.uc.js` wraps `gBrowser.setIcon` (`extensionIcons.uc.js` only calls it, so the two do not conflict). Its tab context-menu item is kept out of `#tabContextMenu` while Firefox arranges the menu (Firefox 160 throws a `MenuSectionLayout` error for unknown children). It reads a page's icon links from the live DOM with a one-shot frame script and falls back to fetching the page's HTML, which some sites refuse (WhatsApp Web answers HTTP 400). The `2x` / `3x` / `4x` upgrade only works on servers that serve those sizes, and a variant is used only if it is bigger than the original.
- `FaviconUpgrader.uc.js` also replaces the `PlacesUtils.favicons` property with a thin proxy, to drop Firefox's own small icon write for a site it replaces, and reads Places with read-only SQL. It relies on `getFaviconForPage` reporting an icon `width`; without it the script falls back to writing. The icon addresses it stores in Places (`<site>/.uc-favicon-upgrader/<hash>.png`) are keys, not files: opening one is a 404 and adds a junk history entry. If a Firefox member it needs is missing it logs a `[uc] FaviconUpgrader:` warning and does nothing.
- **First run with *All sites*:** each bookmarked site with no verdict gets a network lookup and then a write to Places. That is capped at 400 lookups per start with a 1.5 s pause between them. A large collection can take several restarts, and the worst case is about 10 minutes of background fetching per start. You might need to be patient with it if you have a large archive. With the default *Chosen sites* only the sites you chose are looked up.
- `pipSettings.uc.js` is Windows-only: it uses `ctypes` and `user32.dll` to make the PiP window click-through. Elsewhere, or if `ctypes` is unavailable in the parent process, only the opacity part works.
- `horizontalTabOverflow.uc.js` decides the two-line / one-line layout of a maximized window by measuring the tab strip. Without it a restored window is still two-line (pure CSS), but a maximized window stays one-line even when the tabs overflow, and the narrow-window layout for vertical tabs does not apply.
- Several scripts patch `SidebarController` and `FullScreen`. If one of them logs a warning, it switches only its own part off.
