# Weekly Stock Count

A phone web app for the weekly stock count of a store: count product by product on a big keypad, record deliveries
from the warehouse, goods thrown away and goods arriving at the warehouse, and see on a dashboard what runs low.
It runs as a website on GitHub Pages and can be added to the home screen. Data is shared between phones through a
Google Sheet (see `apps-script/`).

## Files

| Path | What it is |
| --- | --- |
| `index.html` | The website. **Built** from `src/`, don't edit by hand. |
| `sw.js`, `manifest.webmanifest`, `icon-*.png`, `apple-touch-icon.png`, `splash-*.png` | Offline cache, home-screen app settings, icons and iPhone start images. They stay flat in the root. |
| `src/app.html` | The whole app (HTML, CSS, JavaScript). |
| `src/head.html` | Website head: meta tags and the animated start screen. |
| `src/artifact-head.html` | Head for the claude.ai version. |
| `apps-script/` | Google Apps Script for the shared sheet, the daily backup, and a setup guide (German). |
| `tools/build.js` | Builds `index.html` from `src/` and bumps the cache name in `sw.js`. |
| `tests/` | Browser tests (Playwright) with made-up data. |

## Making a change

```sh
npm ci
npx playwright install chromium
# edit src/app.html or src/head.html, then:
node tools/build.js      # new index.html with a new build id, sw.js cache name +1
npm test                 # all browser tests in Chromium
git push                 # GitHub Pages publishes it, the tests also run on GitHub (Chromium and WebKit)
```

Phones that have the app open show "New version available · Update" within about half an hour.

`node tests/run.js sync nav` runs only some tests, `npm run test:webkit` runs them in WebKit (Safari's engine)
where it is installed. Screenshots from the tests land in `test-results/`.
