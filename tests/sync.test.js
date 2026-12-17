// Google Sheet sync between two phones (the sheet is faked in memory): deliveries, thrown away, warehouse.
const L = require('./lib'); const ok = L.ok;
const sync = L.page({ sync: true });
const pull = async (p, ms = 700) => { await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(ms); };
const moves = p => p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('wochen-inventur-v1')).dels || {}).map(d => d.art + '=' + d.qty + (d.k || '')).sort().join());
const acai = async p => { await p.click('[data-tab="dash"]'); await p.waitForTimeout(200); return (await p.locator('.prod', { hasText: 'Acai bucket' }).first().textContent()).replace(/\s+/g, ' '); };
async function twoPhones(b){
  const store = L.sheet();
  const A = await L.phone(b, { html: sync, store, seed: true, name: 'A' }); await L.open(A, { login: true });
  const B = await L.phone(b, { html: sync, store, name: 'B' }); await L.open(B, { login: true });
  return { store, A, B };
}
(async () => {
  const b = await L.launch();

  // 1. A whole delivery entered on A appears on B; B edits it; A sees the edit.
  { const { store, A, B } = await twoPhones(b);
    await A.click('[data-tab="dlv"]'); await A.click('[data-act="dlvnew"]');
    for (const [id, n] of [['o000', '24'], ['o001', '6']]) { await A.click(`#dlist2 [data-dqa="${id}"]`); for (const k of n) await A.click(`[data-dkey="${k}"]`); await A.click('[data-act="dqok"]'); }
    await A.click('[data-act="dlvsave"]'); await A.waitForTimeout(1500);
    ok('deliveries: sheet has 2 entries', Object.keys(store).filter(k => k.startsWith('del:')).length === 2);
    await pull(B, 600); ok('deliveries: B has them: ' + await moves(B), await moves(B) === 'o000=24,o001=6');
    await B.click('[data-tab="dlv"]'); await B.waitForTimeout(150);
    ok('deliveries: B shows one delivery with 2 products', (await B.locator('.dg-head').count()) === 1 && (await B.textContent('.dg-head')).includes('2 products'));
    await B.click('[data-act="dlvedit"]'); await B.click('[data-dlvf="added"]'); await B.locator('#dlist2 .item', { hasText: 'Condensed milk' }).click(); await B.click('[data-act="dqremove"]');
    await B.click('[data-act="dlvsave"]'); await B.waitForTimeout(1500);
    await pull(A, 600); ok('deliveries: A sees the edit: ' + await moves(A), await moves(A) === 'o000=24');
    await A.context().close(); await B.context().close(); }

  // 2. Thrown away on A: saved under its own key, B sees it, B deletes it, A sees it gone.
  { const { store, A, B } = await twoPhones(b);
    await A.click('[data-tab="dlv"]'); await A.click('[data-act="wstnew"]'); await A.click('[data-why="damaged"]');
    await A.click('#dlist2 [data-dqa="o000"]'); await A.click('[data-dkey="3"]'); await A.click('[data-act="dqok"]');
    await A.click('[data-act="dlvsave"]'); await A.waitForTimeout(1500);
    const keys = Object.keys(store).filter(k => /^(del|wst):/.test(k));
    ok('waste: sheet has one wst: key, no del: key ' + keys, keys.length === 1 && keys[0].startsWith('wst:') && store[keys[0]].why === 'damaged');
    await pull(B); ok('waste: B has it: ' + await moves(B), await moves(B) === 'o000=3w');
    const a = await acai(A); ok('waste: A dashboard 92 and −3 thrown away: ' + a.slice(0, 80), /92 Units/.test(a) && /−3 thrown away/.test(a));
    await B.click('[data-tab="dlv"]'); await B.waitForTimeout(150);
    ok('waste: B list shows the entry', (await B.textContent('.dg-head')).includes('Thrown away · Damaged'));
    await B.click('[data-act="dlvedit"]'); await B.click('[data-act="dlvdel"]'); await B.click('[data-act="confirmyes"]'); await B.waitForTimeout(1500);
    ok('waste: deleted from the sheet', !Object.keys(store).some(k => k.startsWith('wst:')));
    await pull(A); await A.waitForTimeout(1500); ok('waste: A sees it gone: "' + await moves(A) + '"', await moves(A) === '');
    await A.context().close(); await B.context().close(); }

  // 3. Warehouse: count, goods in and a delivery on A reach B; open store and warehouse counts stay apart; deleting a warehouse count.
  { const { store, A, B } = await twoPhones(b);
    const ls = p => p.evaluate(() => { const d = JSON.parse(localStorage.getItem('wochen-inventur-v1')); return { counts: Object.values(d.counts).map(c => (c.loc || 'store') + ':' + c.status), dels: Object.values(d.dels || {}).map(x => x.art + '=' + x.qty + (x.k || '')).sort().join() }; });
    await A.click('[data-tab="dash"]'); await A.click('[data-place="lager"]'); await A.click('#main [data-act="start"]'); await A.waitForTimeout(400);
    await A.click('[data-key="5"]'); await A.click('[data-key="0"]'); await A.click('[data-act="next"]'); await A.click('[data-act="finishsheet"]'); await A.click('[data-act="finish"]'); await A.waitForTimeout(300);
    await A.click('[data-tab="dlv"]'); await A.click('[data-act="innew"]'); await A.click('#dlist2 [data-dqa="o000"]'); await A.click('[data-dkey="2"]'); await A.click('[data-dkey="0"]'); await A.click('[data-act="dqok"]'); await A.click('[data-act="dlvsave"]');
    await A.click('[data-act="dlvnew"]'); await A.click('#dlist2 [data-dqa="o000"]'); await A.click('[data-dkey="1"]'); await A.click('[data-dkey="5"]'); await A.click('[data-act="dqok"]'); await A.click('[data-act="dlvsave"]');
    await A.waitForTimeout(1800);
    const keys = Object.keys(store), n = pre => keys.filter(k => k.startsWith(pre)).length;
    ok('warehouse: sheet has 1 lcount:, 1 lin:, 1 del:, still 4 count: keys', n('lcount:') === 1 && n('lin:') === 1 && n('del:') === 1 && n('count:') === 4);
    await pull(B, 800); const lb = await ls(B);
    ok('warehouse: B has the warehouse count and both moves: ' + JSON.stringify(lb), lb.counts.filter(c => c === 'lager:abgeschlossen').length === 1 && lb.dels === 'o000=15,o000=20in');
    await B.click('[data-tab="dash"]'); await B.click('[data-place="lager"]'); await B.waitForTimeout(200);
    ok('warehouse: B dashboard 50 + 20 − 15 = 55', /55 Units/.test(await acai(B)));
    await B.click('[data-tab="count"]'); await B.click('#main [data-act="start"]'); await B.waitForTimeout(500); await B.click('[data-key="7"]'); await B.click('[data-act="next"]'); await B.waitForTimeout(1500);
    await A.click('[data-tab="count"]'); await A.waitForTimeout(100); await pull(A, 800);
    ok('warehouse: A sees B’s open warehouse count (keypad, Warehouse pill)', await A.locator('.pos .lpill').count() === 1);
    await A.click('[data-tab="dash"]'); await A.click('[data-place="laden"]'); await A.click('[data-tab="count"]'); await A.click('#main [data-act="start"]'); await A.waitForTimeout(600);
    await A.click('[data-key="9"]'); await A.click('[data-act="next"]'); await A.waitForTimeout(1500); await pull(A, 800); await pull(B, 800); await pull(A, 800);
    const opens = Object.entries(store).filter(([k, v]) => v && v.status === 'offen').map(([k, v]) => k.split(':')[0] + '=' + JSON.stringify(v.qty));
    ok('warehouse: one open store count and one open warehouse count on the sheet: ' + opens.join(' | '), opens.length === 2 && opens.some(x => x.startsWith('count=')) && opens.some(x => x.startsWith('lcount=')));
    const lid = await B.evaluate(() => Object.values(JSON.parse(localStorage.getItem('wochen-inventur-v1')).counts).find(c => c.loc === 'lager' && c.status === 'abgeschlossen').id);
    await B.click('[data-tab="history"]'); await B.click('[data-place="lager"]'); await B.click(`[data-open="${lid}"]`); await B.click('[data-act="delcount"]'); await B.click('[data-act="confirmyes"]'); await B.waitForTimeout(1800);
    ok('warehouse: deleted count is gone from the sheet', !('lcount:' + lid in store) && !('count:' + lid in store));
    await A.context().close(); await B.context().close(); }

  { // Start count with a slow sheet: the button answers at once and the keypad opens after 1.5 s at most
    const store = {}; const d = L.seed(); store.artikel = { items: d.articles };
    const P = await L.phone(b, { store, html: L.page({ sync: true }), name: 'slow' });
    await P.route('**script.google.com**', async r => { await new Promise(x => setTimeout(x, 3000)); r.fallback(); });
    await L.open(P, { login: true }); await P.waitForTimeout(3500); await P.click('[data-tab="count"]');
    const t = Date.now(); await P.click('#main [data-act="start"]');
    ok('slow sheet: Start button shows "Starting …" right away', /Starting/.test(await P.locator('#main [data-act="start"]').textContent()));
    await P.waitForSelector('.keys', { timeout: 5000 }); const ms = Date.now() - t;
    ok('slow sheet: keypad opens within 2.5 s (' + ms + ' ms)', ms < 2500);
    await P.context().close(); }

  await L.done(b);
})();
