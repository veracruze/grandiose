# Installation details

Most people only need the command in the [README](../README.md#install).

## What the installer does

1. Finds your Firefox profiles (from `profiles.ini`). With one profile it is used at once; with several you get a numbered list and Enter takes the default (the one marked `(default)`). Skip the question with `-ProfileName "<name>"`, or point at a folder with `-ProfilePath`. The line `Profile: <path>` at the start of the output tells you which one was used; check that it matches **Profile Folder** in `about:support`, especially if Nightly or Developer Edition share the same `profiles.ini`.
2. Backs up your existing `chrome` folder (except `chrome\utils`) to `chrome.backup-<date>` in the profile.
3. Downloads this repository and copies its `chrome\` folder into your profile. Your own `css\user-overrides.css` is kept and never overwritten. It also writes `chrome\1px-transparent.png`, the default background image.
4. Downloads the fonts into `chrome\fonts` (Nunito, Noto Sans and the other alphabets, Poppins), plus the large CJK font for your Windows display language. Poppins is also installed for all Windows users (`C:\Windows\Fonts` plus the `HKLM` font registry), because the new tab page loads it by name and Firefox's sandboxed content process cannot reliably read per-user fonts. Windows asks for administrator permission once for this. A per-user copy left by an older installer is removed, and Windows is told about the new fonts, so no sign-out is needed.
5. Adds the theme's `user.js` settings to the `user.js` in your profile, inside a marked block. Re-running the installer replaces only that block; anything else you keep in `user.js` is left alone.
6. Deletes old theme files listed in `removed-files.txt`.
7. Installs the fx-autoconfig loader (`config.js` and `defaults\pref\config-prefs.js`) into Firefox's install folder. This step, the patch of `config.js` that follows it (the toolbar layout and background image lines, written to the same folder) and the system-wide Poppins install (step 4) are the only ones that need administrator permission (plus the `-Blur` copy into Program Files); Windows asks once for each. A different existing `config.js` is saved as `config.js.bak-<date>` first.
8. Optional: with `-Blur`, downloads DWMBlurGlass 2.3.2 Beta3 (64-bit only) from its official release, checks its SHA256 and unzips it to `C:\Program Files\DWMBlurGlass`. It is not run and no setting is changed: follow [Transparency](#transparency) for what to do next.

Running the installer again updates the theme in place, so use the same command to update.

## Options

| Option | Effect |
|---|---|
| `-ListProfiles` | Print the Firefox profiles found (name, default or not, folder) and stop. Nothing is installed. |
| `-ProfileName "<name>"` | Use the profile with this name (as shown by `-ListProfiles`) without asking. |
| `-ProfilePath "<folder>"` | Use this profile folder instead of the detected ones. |
| `-Blur` / `-NoBlur` | Download DWMBlurGlass without asking / never ask about it. With neither, an interactive console asks `Download it now? [y/N]`. |
| `-Cjk <auto\|none\|ja\|ko\|zh-cn\|zh-tw>` | Which large CJK font to download. Default `auto` picks it from your Windows display language. |
| `-NoFonts` | Skip all font downloads and the system-wide Poppins install. |
| `-NoAutoconfig` | Do not touch Firefox's install folder. The `.uc.js` scripts will not run. |
| `-FirefoxDir "<folder>"` | Firefox's install folder, if it is not found automatically (default `C:\Program Files\Mozilla Firefox`). |

Example with several options: `... -ProfilePath "C:\Users\you\AppData\Roaming\Mozilla\Firefox\Profiles\abcd1234.default-release" -NoBlur -Cjk ja`

## Manual installation

1. Back up your profile's `chrome` folder, if you have one (`about:support` > **Profile Folder** > **Open Folder**).
2. Copy the **contents** of this repository's `chrome/` folder into your profile's `chrome/` folder, keeping the structure. This includes the script loader files in `utils/`.
3. Create `chrome/1px-transparent.png` in your profile, a 1x1 fully transparent PNG (the installer writes it for you). In PowerShell, from your profile folder:

   ```powershell
   [IO.File]::WriteAllBytes((Join-Path (Get-Location) 'chrome\1px-transparent.png'), [Convert]::FromBase64String('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR42mNgAAIAAAUAAen63NgAAAAASUVORK5CYII='))
   ```
4. Copy the contents of `program/` into Firefox's install folder (usually `C:\Program Files\Mozilla Firefox`). This needs administrator permission. Keep a copy of any `config.js` already there. `config-prefs.js` also switches on the new tab page's clocks and weather widgets (see [Set by the loader](PREFERENCES.md#set-by-the-loader)). 
5. Set the [preferences](PREFERENCES.md).
6. Open `about:support`, click **Clear startup cache** and let Firefox restart.

The installer also adds a default toolbar layout and background image to `config.js`. A manual install does not; arrange the toolbar with **Customize Toolbar** instead.

## Fonts
Nothing is bundled. All fonts are optional. A missing font falls back to the next one in the stack and finally to `sans-serif`. Download the ones you want and put the `.ttf` files in `chrome/fonts/` (or install them system-wide where the table says so).

| Font | Used for | How it is loaded |
|---|---|---|
| **[Nunito](https://fonts.google.com/specimen/Nunito) Black** | Latin, Latin Extended, Cyrillic, Vietnamese (the main interface look) | `chrome/fonts/Nunito-Black.ttf` (or `chrome/Nunito-Black.ttf`) |
| **[Noto Sans](https://fonts.google.com/noto/specimen/Noto+Sans) Black** | Greek, and Latin letters when the interface is in a non-Latin-script language | Installed system-wide, or `chrome/fonts/NotoSans-Black.ttf` |
| Noto Sans [Hebrew](https://fonts.google.com/noto/specimen/Noto+Sans+Hebrew) / [Arabic](https://fonts.google.com/noto/specimen/Noto+Sans+Arabic) / [Thai](https://fonts.google.com/noto/specimen/Noto+Sans+Thai) / [Devanagari](https://fonts.google.com/noto/specimen/Noto+Sans+Devanagari) Black | Those scripts | Installed system-wide, or `chrome/fonts/NotoSans<Script>-Black.ttf` |
| Noto Sans [JP](https://fonts.google.com/noto/specimen/Noto+Sans+JP) / [SC](https://fonts.google.com/noto/specimen/Noto+Sans+SC) / [TC](https://fonts.google.com/noto/specimen/Noto+Sans+TC) / [KR](https://fonts.google.com/noto/specimen/Noto+Sans+KR) Black | Japanese / Chinese / Korean (large files, only the one for your interface language is used) | Installed system-wide, or `chrome/fonts/NotoSans<XX>-Black.ttf` |
| **[Poppins](https://fonts.google.com/specimen/Poppins)** (ExtraLight, Light, Regular, Thin) | The `about:newtab` page | Installed system-wide |

All of them are SIL Open Font License fonts from Google Fonts.

## Animations
- Right click the Start button and open "Settings".
- Search "Visual effects" and enable "Animation effects" (also enable "Transparency effects" here if it is not enabled).

## Transparency
1. Download version 2.3.2b3 of [DWMBlurGlass](https://github.com/Maplespe/DWMBlurGlass/releases) (used to set transparency with the release of this theme; a higher version might work as well). Only tested on Windows 11. The installer can download it for you with `-Blur`.
   - Unzip the contents of the .zip file somewhere you will keep them and run `DWMBlurGlassGUI.exe`.
   - Toggle on "Override DWMAPI effect (Windows 11)".
   - Set the alpha of "Titlebar blend color (active)" and "Titlebar blend color (inactive)" to the transparency you want, for both "Light Mode colors" and "Dark Mode colors".
     - I use 52 as the last value of RGBA (you have to set the fourth number, the first three are just the colour).
   - Switch to the advanced tab and make sure that:
     - Blur method is "CustomBlur (IComposition)".
     - Effect type is "Blur" and "Blur radius" is set to the amount you want (the blur on the transparent background).
     - I use "Speed Priority" here, since blur can be system intensive at times.
   - Switch to the "Symbol" tab and download the symbols for the last part. It has to say "Valid" afterwards.
2. Open "Personalize" by right clicking the desktop. Select "Colors". Enable "Transparency effects".
   - You can set your accent colour here as well. It applies to this theme if "System" is selected in the Customize sidebar panel inside Firefox.
3. Open Firefox and toggle the sidebar on (you can add the button by right clicking the navbar, outside of the urlbar, and choosing "Customize Toolbar").
   - At the bottom of the sidebar, click the cog icon to open the "Customize Sidebar" panel. A lot of this theme's settings live there.
   - Find "Background image" and click "Choose…". You can set any background you want here.
     - Try to pick something with your desktop resolution. Think of it like a wallpaper; you can set its properties in the panel.
     - Or use a transparent image like the included `1px-transparent.png` for a fully transparent experience, where you can see what is behind your browser's home page, toolbars and panels.

The theme itself makes `#main-window`, `#browser` and `#tabbrowser-tabpanels` transparent (`css/17-glass-transparency.css`) and relies on the pref `browser.tabs.allow_transparent_browser` (see [Preferences](PREFERENCES.md)).
