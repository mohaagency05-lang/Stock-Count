# Notes for working on this repo

## Build and publish
- Edit `src/app.html` (the app) or `src/head.html` (website head + start screen). Never edit `index.html` by hand.
- `node tools/build.js` writes `index.html` = head + app + `</body></html>`, puts a build id (date + md5 of the app) into
  `const APP_BUILD`, and bumps `stock-count-vN` in `sw.js`. In `src/app.html` the line must stay `const APP_BUILD = "dev";`.
- Pushing to `main` publishes the site (GitHub Pages, `.nojekyll`, files served as they are).
- Website files (`index.html`, `sw.js`, manifest, icons, `splash-*.png`) stay flat in the repo root.
- claude.ai version: `node tools/build.js --artifact <file>` writes a full page with `src/artifact-head.html`.

## Tests
- `npm test` (Chromium) before every push; GitHub Actions runs the same in Chromium and WebKit (`.github/workflows/tests.yml`).
  Failures show up as annotations on the check run.
- Each `tests/*.test.js` is a plain node script printing PASS/FAIL lines; `tests/lib.js` builds the page from `src/` in memory,
  serves it at `http://app.test/`, blocks the network and fakes the Google Sheet (password `geheim` in tests only).
- The clock is fixed at 2026-12-11 10:00 Europe/Zurich; `tests/seed.js` makes 4 finished store counts (Acai bucket ends at 95).
- `tools/build.js --check` fails if `index.html` is not built from the current `src/`; the test runner calls it.

## Rules
- The repo is public: no real counts, notes, names or passwords. Test data is invented. In `apps-script/*.gs` the password
  stays `"CHANGE-ME"`; the real one lives only in the owner's Apps Script.
- Phones with an older app version read the same sheet. New kinds of data get a new key prefix (existing:
  `artikel`, `count:`, `lcount:`, `img:`, `del:`, `wst:`, `lin:`); never change what an existing key means.
- Keep the count screen as it is unless the owner asks for a change. No store/brand logo inside the app.
  No per-row "+ Delivery" button on the dashboard (deliveries have their own tab).
- UI text is English.
