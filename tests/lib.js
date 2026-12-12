// Shared helpers for the browser tests. Each test is a small node script that prints PASS / FAIL lines.
// The app is built in memory from src/ and served at http://app.test/ – nothing goes to the internet.
// BROWSER=webkit runs the same tests in Safari's engine (default: chromium).
const fs = require('fs'), path = require('path');
const pw = require('playwright');
const root = path.join(__dirname, '..');
const OUT = path.join(root, 'test-results'); fs.mkdirSync(OUT, { recursive: true }); process.chdir(OUT);
const BROWSER = process.env.BROWSER || 'chromium';
const NOW = new Date('2026-12-11T10:00:00+01:00'); // the tests expect this date (the seed data is from Nov/Dec 2026)
let fails = 0, passes = 0; const errors = [];
const ok = (name, cond) => { cond ? passes++ : fails++; console.log((cond ? 'PASS ' : 'FAIL ') + name); };

// page({ head: 'site' | 'plain', sync: false, hook: false }) → the HTML of the app
//   site  = real website head with the animated start screen (2.7 s); plain = same head without the start screen
//   sync  = keep the Google Sheet link (the tests answer it with a fake sheet), otherwise data stays on the phone
//   hook  = expose app internals as window.__t for tests that look inside
function page({ head = 'plain', sync = false, hook = false } = {}){
  let h = fs.readFileSync(path.join(root, 'src/head.html'), 'utf8'), a = fs.readFileSync(path.join(root, 'src/app.html'), 'utf8');
  if (head === 'plain') h = h.replace(/<div id="splash"[\s\S]*?<\/script>\n?/, '');
  if (!sync) a = a.replace(/^const SYNC_URL = ".*";$/m, 'const SYNC_URL = "";');
  if (hook) { const i = a.lastIndexOf('})();'); a = a.slice(0, i) + 'window.__t={S,dashData,whStock,fillSugg,countsList,openCount,riseList,countedAt,Upd};\n' + a.slice(i); }
  return h + a + '</body></html>\n';
}
const launch = () => pw[BROWSER].launch();
const sheet = () => ({});   // a fake Google Sheet: key → value
// phone(browser, { html, seed, store, pw, viewport, dark, big, deviceScaleFactor, clock })
async function phone(b, o = {}){
  const ctx = await b.newContext({ viewport: o.viewport || { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: o.deviceScaleFactor || 2,
    colorScheme: o.dark ? 'dark' : 'light', acceptDownloads: true, timezoneId: 'Europe/Zurich', reducedMotion: o.reducedMotion || 'no-preference' });
  const p = await ctx.newPage(); p.on('pageerror', e => errors.push((o.name ? o.name + ': ' : '') + e.message));
  if (o.clock !== false) await p.clock.install({ time: NOW });
  const html = o.html || page();
  await p.route('**/*', async r => { const u = r.request().url();
    if (u.startsWith('http://app.test/')) return r.fulfill({ body: typeof html === 'function' ? html() : html, contentType: 'text/html; charset=utf-8' });
    if (u.includes('jszip')) return r.fulfill({ path: require.resolve('jszip/dist/jszip.min.js'), contentType: 'text/javascript' });
    if (u.includes('xlsx')) return r.fulfill({ path: require.resolve('xlsx/dist/xlsx.full.min.js'), contentType: 'text/javascript' });
    if (u.includes('fonts.googleapis')) return r.fulfill({ body: '', contentType: 'text/css' });
    if (u.includes('script.google.com') && o.store) { const req = JSON.parse(r.request().postData());
      if (req.pw !== (o.pw || 'geheim')) return r.fulfill({ body: JSON.stringify({ ok: false, error: 'password' }) });
      if (req.op === 'load') return r.fulfill({ body: JSON.stringify({ ok: true, data: JSON.parse(JSON.stringify(o.store)) }) });
      req.items.forEach(it => { if (it.value == null) delete o.store[it.key]; else o.store[it.key] = it.value; }); return r.fulfill({ body: '{"ok":true}' }); }
    return r.abort(); });
  if (o.seed || o.big) await p.addInitScript(([s, big]) => { if (!localStorage.getItem('x')) { localStorage.setItem('x', '1'); if (s) localStorage.setItem('wochen-inventur-v1', s); if (big) localStorage.setItem('sc-big', '1'); } },
    [o.seed ? JSON.stringify(typeof o.seed === 'object' ? o.seed : require('./seed').seed()) : '', !!o.big]);
  return p;
}
// Open the app; with the Google Sheet version also type the password on the lock screen.
async function open(p, { login = false, wait = 600 } = {}){
  await p.goto('http://app.test/'); await p.waitForTimeout(login ? 400 : wait);
  if (login) { await p.fill('#lockPw', 'geheim'); await p.click('#lockForm button'); await p.waitForTimeout(1200); }
}
async function done(b){
  if (errors.length) { console.log('FAIL page errors: ' + JSON.stringify(errors)); fails++; }
  console.log(`${passes} passed, ${fails} failed (${BROWSER})`);
  if (b) await b.close();
  process.exitCode = fails ? 1 : 0;
}
// Read cells from a downloaded .xlsx: { L5: 'WASTE', L6: '2', … } for the refs asked (sheet = 1-based number).
async function xlsxCells(file, refs, sheet = 1){
  const z = await require('jszip').loadAsync(fs.readFileSync(file));
  const ss = z.file('xl/sharedStrings.xml') ? [...(await z.file('xl/sharedStrings.xml').async('string')).matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => m[1].replace(/<[^>]+>/g, '')) : [];
  const x = await z.file(`xl/worksheets/sheet${sheet}.xml`).async('string'), out = {};
  for (const r of refs) {
    const m = x.match(new RegExp(`<c r="${r}"([^>]*?)(?:/>|>([\\s\\S]*?)</c>)`));
    if (!m || !m[2]) { out[r] = null; continue; }
    const v = (m[2].match(/<v>([\s\S]*?)<\/v>/) || [])[1], t = (m[1].match(/t="(\w+)"/) || [])[1];
    out[r] = t === 's' ? ss[+v] : t === 'inlineStr' ? m[2].replace(/<[^>]+>/g, '') : v ?? null;
  }
  return out;
}
module.exports = { xlsxCells, ok, page, launch, phone, open, sheet, done, errors, BROWSER, NOW, seed: () => require('./seed').seed() };
