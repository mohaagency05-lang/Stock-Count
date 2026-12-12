// Builds the website from the source:  node tools/build.js
//   index.html = src/head.html (meta tags, start screen) + src/app.html (the whole app) + </body></html>
//   The app gets a build id; phones that run an older id show "New version available · Update".
//   If the app changed, the cache name in sw.js goes up by one, so phones fetch the new files.
// Claude version (claude.ai artifact):  node tools/build.js --artifact <file>
// Only check that index.html matches the source (used by the tests on GitHub):  node tools/build.js --check
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(root, f), 'utf8');
const head = rd('src/head.html'), app = rd('src/app.html');
const BUILD_LINE = /^const APP_BUILD = "([^"]*)";$/m;
if (!BUILD_LINE.test(app) || BUILD_LINE.exec(app)[1] !== 'dev') throw new Error('src/app.html must contain: const APP_BUILD = "dev";');
const page = id => head + app.replace(BUILD_LINE, `const APP_BUILD = "${id}";`) + '</body></html>\n';

const ai = process.argv.indexOf('--artifact');
if (ai > 0) {
  const out = process.argv[ai + 1]; if (!out) throw new Error('usage: node tools/build.js --artifact <file>');
  const body = app.split('\n').filter(l => !l.includes('<title>')).join('\n');
  fs.writeFileSync(out, rd('src/artifact-head.html') + body + '\n</body></html>\n');
  console.log('artifact written:', out); process.exit(0);
}

const idx = path.join(root, 'index.html'), old = fs.existsSync(idx) ? fs.readFileSync(idx, 'utf8') : '';
const oldId = (BUILD_LINE.exec(old) || [])[1];
if (oldId && page(oldId) === old) { console.log('index.html is up to date (build ' + oldId + ')'); process.exit(0); }
if (process.argv.includes('--check')) { console.log('index.html does not match src/ – run: node tools/build.js'); process.exit(1); }
const appChanged = !oldId || old.slice(old.indexOf('</title>')) !== page(oldId).slice(page(oldId).indexOf('</title>'));
const id = appChanged || !oldId ? new Date().toISOString().slice(0, 10) + '-' + crypto.createHash('md5').update(app).digest('hex').slice(0, 8) : oldId;
fs.writeFileSync(idx, page(id));
const swf = path.join(root, 'sw.js'), sw = fs.readFileSync(swf, 'utf8');
const sw2 = sw.replace(/stock-count-v(\d+)/, (m, n) => 'stock-count-v' + (+n + 1));
fs.writeFileSync(swf, sw2);
console.log('index.html built (build ' + id + '), ' + /stock-count-v\d+/.exec(sw2)[0]);
