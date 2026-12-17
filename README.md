# Grandiose: a Firefox userChrome theme

A theme for Firefox 160+ built around native vertical tabs and the expand-on-hover sidebar: accent-driven colours, a transparent glass window, tab glows, split view and tab group styling, and live settings in the **Customize sidebar** panel.

Built and tested on **Firefox 160, Windows 11**. Linux and macOS are untested. A Firefox update can break parts of it.

## Install

1. Open **PowerShell** (not as administrator).
2. Paste this and press Enter. If you have several Firefox profiles, the installer lists them and asks which one to use (Enter picks the default):

```powershell
& ([scriptblock]::Create((irm https://raw.githubusercontent.com/veracruze/grandiose/main/install.ps1))) -NoBlur
```
If you want transparency on panels and browser background:

```powershell
& ([scriptblock]::Create((irm https://raw.githubusercontent.com/veracruze/grandiose/main/install.ps1))) -Blur
```

3. Close every Firefox window and start it again.

Windows asks for permission up to three times: to add the script loader ([fx-autoconfig](https://github.com/MrOtherGuy/fx-autoconfig)) to Firefox's install folder, to write the theme's toolbar and background defaults into that folder's `config.js`, and to install the Poppins font for all users (the new tab page needs it). If you used `-Blur`, follow [Transparency](docs/INSTALL.md#transparency) next. Other options (`-ListProfiles`, `-ProfileName`, `-ProfilePath` ...) and manual installation: [docs/INSTALL.md](docs/INSTALL.md).

**The installer changes your setup.** It copies the theme over your `chrome` folder (after backing it up), adds a block to `user.js`, and sets a default toolbar layout.

**To update,** run the same command again.

## Using the theme

| To | Do this |
|---|---|
| Change colours, density, background, transparency | Click the gear at the bottom of the sidebar |
| Open the address bar (vertical tabs) | `Ctrl+L`, or `Ctrl+T` for a new tab |
| Show the menu bar | `Alt` |
| Change a site's tab icon | Right-click the tab > **Change favicon…** |
| Force a site light or dark | `Ctrl+Alt+L` / `Ctrl+Alt+D` |
| Turn extensions on or off | The toggle button on the sidebar |
| Picture-in-Picture | `Ctrl` + hover a tab; `Ctrl` + hover the video to return it |
| Minimise, maximise, snap | `Windows` + arrow keys (the window buttons are hidden) |
| Close Firefox | `Alt+F4` |

Everything else is in [docs/FEATURES.md](docs/FEATURES.md).

## Changing the theme

Put your own CSS in `chrome/css/user-overrides.css`. It loads last, and it is the **only theme file an update keeps**. Edits to any other file are overwritten.

```css
:root {
  --uc-rail-radius: 8px !important;
}
```

The available `--uc-*` variables are listed in section 2 of `chrome/css/01-tokens.css`. Restart Firefox after editing.

## Back up and restore your settings

Your settings live in four places in the profile: preferences (`prefs.js`), `chrome/css/user-overrides.css`, the two `favicon-upgrader-*.json` files, and your background image, which stays wherever you picked it from (back it up yourself).

**Back up** (creates a `grandiose-backup` folder in Documents):

```powershell
& ([scriptblock]::Create((irm https://raw.githubusercontent.com/veracruze/grandiose/main/tools/backup-settings.ps1))) -ProfilePath "PASTE-PATH-HERE"
```

**Restore:** close Firefox, then run the same command with `-Restore` at the end.

Settings that `user.js` lists (such as the sidebar mode) are set by `user.js` again at each start. See [docs/PREFERENCES.md](docs/PREFERENCES.md).

## Uninstall

1. If you used upgraded icons in bookmarks: right-click a tab > **Change favicon…** > *Bookmarks & address bar* > **Off**, and wait a minute.
2. Close Firefox. In the profile, delete the `chrome` folder, or replace it with your `chrome.backup-<date>` folder.
3. In the profile's `user.js`, delete everything from `// >>> userchrome-theme` to `// <<< userchrome-theme <<<`.
4. In Firefox's install folder, delete `config.js` and `defaults\pref\config-prefs.js` (restore `config.js.bak-<date>` if there is one).
5. Delete the two `favicon-upgrader-*.json` files from the profile.
6. Optional: the installer put the four Poppins fonts in `C:\Windows\Fonts`. Remove them in Windows **Settings > Fonts** if you do not want them.
7. Start Firefox. Preferences already saved stay until you reset them in `about:config`.

## More

- [Features](docs/FEATURES.md)
- [Installation details, fonts and transparency](docs/INSTALL.md)
- [Preferences](docs/PREFERENCES.md)
- [Troubleshooting and known limitations](docs/TROUBLESHOOTING.md)
- [Changelog](CHANGELOG.md)
- For maintainers: [Maintaining](docs/MAINTAINING.md), [Firefox internals](docs/shadow-dom-dependencies.md)

## License

Copyright (C) 2026 veracruze

This project is free software under the GNU General Public License v3.0, see [`LICENSE`](LICENSE). You may use it, change it, fork it and share it, but copies and modified versions must stay under the same license, keep this notice, and include the source. There is no warranty of any kind: you use it at your own risk, including the installer, which changes files in your Firefox profile and in Firefox's install folder. Third-party components keep their own licenses, see [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md).

## Support

If you like the theme, you can send a tip on Solana: `AHmQLeeQebQo1et4nkCo4XLMN2ZzMNsSXbjNe8jHhhi4`

## Credits

- [fx-autoconfig](https://github.com/MrOtherGuy/fx-autoconfig) by MrOtherGuy (MPL 2.0) loads the scripts. Unmodified copies are included in `program/` and `chrome/utils/`.
- [Feather icons](https://github.com/feathericons/feather) v4.29.2, MIT, © Cole Bemis. Embedded in the CSS as inline SVG masks. See [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md).
- [Nunito](https://fonts.google.com/specimen/Nunito), [Noto Sans](https://fonts.google.com/noto) and [Poppins](https://fonts.google.com/specimen/Poppins) are SIL Open Font License fonts. They are not stored in this repository; the installer downloads them from this repository's `fonts-v1` release.
- [DWMBlurGlass](https://github.com/Maplespe/DWMBlurGlass) by Maplespe is optional and not included; the installer can download it from its official release.
