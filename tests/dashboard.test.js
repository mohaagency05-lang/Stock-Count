// Dashboard search box and the movements of one product (tap a product on the Dashboard).
const L = require('./lib'); const ok = L.ok;
const at = s => Date.parse(s);
const data = L.seed();
data.dels = {
  d1: { id: 'd1', b: 'b1', art: 'o000', qty: 10, date: '2026-12-01', at: at('2026-12-01T10:00:00Z'), rec: at('2026-12-01T10:00:00Z') },
  d2: { id: 'd2', b: 'b2', art: 'o000', qty: 30, date: '2026-12-05', at: at('2026-12-05T10:00:00Z'), rec: at('2026-12-05T10:00:00Z') },
  w1: { id: 'w1', b: 'b3', art: 'o000', qty: 2, date: '2026-12-08', at: at('2026-12-08T10:00:00Z'), rec: at('2026-12-08T10:00:00Z'), k: 'w', why: 'expired' },
  i1: { id: 'i1', b: 'b4', art: 'o000', qty: 50, date: '2026-12-04', at: at('2026-12-04T10:00:00Z'), rec: at('2026-12-04T10:00:00Z'), k: 'in' }
};
(async () => {
  const b = await L.launch();
  for (const [name, vp] of [['fold', { width: 344, height: 882 }], ['i15', { width: 390, height: 844 }]]) {
    const p = await L.phone(b, { viewport: vp, seed: data, name });
    await L.open(p);
    const wide = () => p.evaluate(() => document.documentElement.scrollWidth);
    ok(`${name}: opens on the Dashboard with a search box`, await p.locator('#dsq').isVisible());
    // ---- search ----
    await p.click('[data-dfilt="ok"]'); await p.waitForTimeout(100);
    await p.click('#dsq'); await p.keyboard.type('acai', { delay: 20 }); await p.waitForTimeout(100);
    ok(`${name}: search keeps the focus while typing`, await p.evaluate(() => document.activeElement && document.activeElement.id === 'dsq'));
    const names = await p.locator('#dbody .prod .pn b').allTextContents();
    ok(`${name}: "acai" finds only Acai bucket ${JSON.stringify(names)}`, names.length === 1 && names[0] === 'Acai bucket');
    ok(`${name}: tiles and groups hidden while searching`, !(await p.locator('.dash .kpis').isVisible()) && !(await p.locator('.dash .groups').isVisible()));
    ok(`${name}: tile filter dropped by the search`, await p.getAttribute('[data-dfilt="ok"]', 'aria-pressed') === 'false');
    await p.screenshot({ path: `dashboard-${name}-search.png` });
    await p.fill('#dsq', 'zzzz'); await p.waitForTimeout(80);
    ok(`${name}: no match message`, (await p.textContent('#dbody')).includes('No product matches'));
    await p.fill('#dsq', ''); await p.waitForTimeout(80);
    ok(`${name}: empty search shows the tiles and the full list again`, await p.locator('.dash .kpis').isVisible() && (await p.locator('#dbody .prod').count()) > 50);
    await p.fill('#dsq', 'acai'); await p.waitForTimeout(80);
    // ---- movements ----
    await p.click('#dbody .prod[data-mv="o000"]'); await p.waitForTimeout(150);
    ok(`${name}: movements sheet opens`, await p.locator('.sheet #mvlist').isVisible());
    const sum = (await p.textContent('.sheet .mvsum')).replace(/\s+/g, ' ');
    ok(`${name}: summary now 123 (95 + 30 − 2): ${sum}`, sum.includes('Now 123 Units'));
    const rows = (await p.locator('#mvlist .mvr').evaluateAll(els => els.map(e => e.innerText))).map(t => t.replace(/\s+/g, ' ').trim());
    ok(`${name}: 7 movements, newest first: ${JSON.stringify(rows.slice(0, 3))}`, rows.length === 7
      && /^Thrown away Tue, 08\.12\.2026 · Expired −2/.test(rows[0])
      && /^Delivered Sat, 05\.12\.2026 \+30/.test(rows[1])
      && /^Counted Thu, 03\.12\.2026 · used 25 since the count before 95/.test(rows[2])
      && /^Delivered Tue, 01\.12\.2026 \+10/.test(rows[3])
      && /^Counted Sun, 15\.11\.2026 140/.test(rows[6]));
    ok(`${name}: goods in for the warehouse not in the store list`, !rows.some(r => r.includes('Goods in')));
    ok(`${name}: sheet fits the width`, await wide() <= vp.width);
    await p.screenshot({ path: `dashboard-${name}-moves.png` });
    await p.click('.sheet [data-act="close"]'); await p.waitForTimeout(80);
    ok(`${name}: closing keeps the search`, (await p.inputValue('#dsq')) === 'acai' && (await p.locator('.sheet').count()) === 0);
    await p.click('[data-act="dsqclear"]'); await p.waitForTimeout(80);
    ok(`${name}: Clear empties the search`, (await p.inputValue('#dsq')) === '' && await p.locator('.dash .kpis').isVisible());
    // ---- warehouse ----
    await p.click('[data-place="lager"]'); await p.waitForTimeout(120);
    ok(`${name}: warehouse not counted: no search box yet`, (await p.locator('#dsq').count()) === 0);
    await p.click('[data-place="laden"]'); await p.waitForTimeout(120);
    // the Order soon list rows open movements too
    await p.click('[data-dfilt="order"]'); await p.waitForTimeout(120);
    await p.locator('#dbody .prod').first().click(); await p.waitForTimeout(120);
    ok(`${name}: Order soon row opens movements`, await p.locator('.sheet h2', { hasText: 'Movements' }).isVisible());
    await p.context().close();
  }
  // warehouse with a count: goods in and deliveries to the store show up
  const wd = JSON.parse(JSON.stringify(data));
  wd.counts['2026-12-02-l1'] = { id: '2026-12-02-l1', loc: 'lager', date: '2026-12-02', status: 'abgeschlossen', qty: { o000: 40 }, started: '2026-12-02T09:00:00.000Z', closed: '2026-12-02T10:00:00.000Z' };
  const p = await L.phone(b, { seed: wd, name: 'wh' });
  await L.open(p);
  await p.click('[data-place="lager"]'); await p.waitForTimeout(120);
  await p.fill('#dsq', 'acai'); await p.waitForTimeout(80);
  await p.click('#dbody .prod[data-mv="o000"]'); await p.waitForTimeout(150);
  const rows = (await p.locator('#mvlist .mvr').evaluateAll(els => els.map(e => e.innerText))).map(t => t.replace(/\s+/g, ' ').trim());
  ok(`warehouse: to the store −30, goods in +50, count 40: ${JSON.stringify(rows)}`, rows.length === 4 && /^To the store .*−30/.test(rows[0]) && /^Goods in .*\+50/.test(rows[1]) && /^Warehouse count .*40/.test(rows[2]) && /^To the store .*−10/.test(rows[3]));
  ok('warehouse: now 60 (40 + 50 − 30)', (await p.textContent('.sheet .mvsum')).includes('Now 60 Units'));
  await L.done(b);
})();
