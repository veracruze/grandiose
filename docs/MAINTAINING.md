# Maintaining

## One home for each fact

| When you change | Update |
|---|---|
| Install steps or installer behaviour | `README.md` (short), `docs/INSTALL.md` (detail) |
| A feature or shortcut | `docs/FEATURES.md`; README table only for everyday actions |
| A preference | `docs/PREFERENCES.md` |
| A new or removed script | the header of `chrome/userChrome.css`; also `SCRIPT_FLAGS` in `chrome/JS/selfCheck.uc.js` if it sets a `window.__uc*` flag |
| A Firefox internal the theme uses | `docs/shadow-dom-dependencies.md` |
| Anything users notice | `CHANGELOG.md` |

Do not describe a file before it is committed. When code and docs disagree, correct the docs unless the code is broken.

## Every update

1. Work on a `dev` branch. The installer downloads `main`, so anything on `main` reaches users.
2. Run `node tools/check.mjs` and fix what it lists.
3. Test the install on a new Firefox profile.
4. Add a changelog entry, merge into `main`, and tag it (`git tag v1.0.8 && git push --tags`).

## Moving or deleting theme files

Avoid it. If you must, add the old path (relative to `chrome/`) to `removed-files.txt` in the repository root, so the installer deletes it from users' profiles.

Upload with `git push`, not the GitHub web page, so hidden folders such as `.github/` are included.
