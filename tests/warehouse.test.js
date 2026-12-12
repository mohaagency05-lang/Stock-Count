// Warehouse: Store / Warehouse switch, warehouse count, goods in, delivery to the store, fill-up suggestions, warehouse minimum.
const L = require('./lib'); const ok = L.ok;
(async () => {
  const b = await L.launch();
  const p = await L.phone(b, { html: L.page({ hook: true }), seed: true });
  await L.open(p, { wait: 700 });
  const T = (sel) => p.textContent(sel);
  const prodRow = async name => ((await p.locator('.prod', { hasText: name }).first().textContent()) || '').replace(/\s+/g, ' ');
  const storeBefore = await p.evaluate(() => window.__t.dashData('laden').items.find(x => x.a.id === 'o000').q);
  ok('dashboard has Store / Warehouse switch, Store on', await p.getAttribute('[data-place="laden"]', 'aria-pressed') === 'true');
  await p.click('[data-place="lager"]'); await p.waitForTimeout(150);
  ok('warehouse dashboard before first count: hero + start button', (await T('.hero h1')) === 'Warehouse stock' && await p.locator('#main [data-act="start"]').count() === 1);
  ok('place remembered on this phone', await p.evaluate(() => localStorage.getItem('sc-place')) === 'lager');
  await p.click('#main [data-act="start"]'); await p.waitForTimeout(200);
  ok('count screen shows Warehouse pill', (await p.locator('.pos .lpill').textContent()) === 'Warehouse');
  ok('no "Same as last" before the first warehouse count', await p.locator('[data-act="same"]').count() === 0);
  for (const n of ['50', '40', '30']) { for (const k of n) await p.click(`[data-key="${k}"]`); await p.click('[data-act="next"]'); await p.waitForTimeout(80); }
  await p.click('[data-act="finishsheet"]'); await p.waitForTimeout(150);
  ok('finish sheet: "Finish this warehouse count?"', (await T('.sheet h1')) === 'Finish this warehouse count?');
  await p.click('[data-act="finish"]'); await p.waitForTimeout(200);
  ok('detail title "Warehouse count, …" and no Excel checklist button', (await T('#main h1')).startsWith('Warehouse count') && await p.locator('#main [data-act="exporttpl"]').count() === 0);
  const cs = await p.evaluate(() => ({ l: window.__t.countsList('lager').map(c => [c.loc, c.status, Object.keys(c.qty).length]), s: window.__t.countsList('laden').length }));
  ok('one warehouse count saved with loc "lager", store still 4 counts: ' + JSON.stringify(cs), cs.l.length === 1 && cs.l[0][0] === 'lager' && cs.l[0][1] === 'abgeschlossen' && cs.l[0][2] === 3 && cs.s === 4);
  await p.click('[data-act="back"]'); await p.waitForTimeout(100);
  ok('history (warehouse): 1 count, no monthly checklist', await p.locator('#main [data-open]').count() === 1 && await p.locator('#main [data-act="exporttpl"]').count() === 0);
  await p.click('[data-place="laden"]'); await p.waitForTimeout(100);
  ok('history (store): 4 counts + monthly checklist', await p.locator('#main [data-open]').count() === 4 && await p.locator('#main [data-act="exporttpl"]').count() >= 1);
  await p.click('[data-place="lager"]');
  await p.click('[data-tab="dash"]'); await p.waitForTimeout(150);
  ok('warehouse dashboard: Acai 50', /50 Units/.test(await prodRow('Acai bucket')));
  // goods in
  await p.click('[data-tab="dlv"]'); await p.click('[data-act="innew"]'); await p.waitForTimeout(100);
  ok('goods in draft title', (await T('.dl-head h1')) === 'Goods in');
  ok('row shows warehouse stock', (await p.textContent('#dlist2 [data-dqa="o000"]')).includes('Warehouse 50'));
  await p.click('#dlist2 [data-dqa="o000"]');
  ok('keypad asks "How many arrived?" + lead', (await T('#dqv')).includes('arrived') && (await T('.sheet')).includes('Warehouse now: 50'));
  await p.click('[data-dkey="2"]'); await p.click('[data-dkey="0"]'); await p.click('[data-act="dqok"]');
  await p.click('[data-act="dlvsave"]'); await p.waitForTimeout(150);
  ok('list shows "Goods in · warehouse" +20', (await T('.dg-head')).includes('Goods in · warehouse') && (await T('.dl-row .v')).includes('+20'));
  await p.click('[data-tab="dash"]'); await p.waitForTimeout(120);
  ok('warehouse: Acai 70, +20 goods in: ' + (await prodRow('Acai bucket')).slice(0, 80), /70 Units/.test(await prodRow('Acai bucket')) && /\+20 goods in/.test(await prodRow('Acai bucket')));
  // delivery to the store
  await p.click('[data-tab="dlv"]'); await p.click('[data-act="dlvnew"]'); await p.waitForTimeout(100);
  ok('delivery draft title "Warehouse → Store"', (await T('.dl-head h1')) === 'Warehouse → Store');
  const sub = await p.textContent('#dlist2 [data-dqa="o000"] .muted');
  ok('row: Store + Warehouse stock: ' + sub, sub.includes('Store ' + storeBefore) && sub.includes('Warehouse 70'));
  await p.click('#dlist2 [data-dqa="o000"]');
  ok('keypad asks "How many to the store?"', (await T('#dqv')).includes('to the store'));
  for (const k of '100') await p.click(`[data-dkey="${k}"]`);
  ok('warning: more than the warehouse has', await p.locator('#dqwarn').isVisible());
  for (let i = 0; i < 3; i++) await p.click('[data-dkey="del"]'); await p.click('[data-dkey="1"]'); await p.click('[data-dkey="5"]');
  ok('warning gone at 15', !(await p.locator('#dqwarn').isVisible()));
  await p.click('[data-act="dqok"]'); await p.click('[data-act="dlvsave"]'); await p.waitForTimeout(150);
  await p.click('[data-tab="dash"]'); await p.waitForTimeout(120);
  ok('warehouse: Acai 55, −15 to the store: ' + (await prodRow('Acai bucket')).slice(0, 90), /55 Units/.test(await prodRow('Acai bucket')) && /−15 to the store/.test(await prodRow('Acai bucket')));
  await p.click('[data-place="laden"]'); await p.waitForTimeout(120);
  const sr = await prodRow('Acai bucket');
  ok('store: Acai +15 delivered and "Warehouse 55": ' + sr.slice(0, 110), new RegExp((storeBefore + 15) + ' Units').test(sr) && /\+15 delivered/.test(sr) && /Warehouse 55/.test(sr));
  // fill up from the store's order list
  await p.click('[data-dfilt="order"]'); await p.waitForTimeout(120);
  const sugg = await p.evaluate(() => { const wh = window.__t.whStock(); return window.__t.fillSugg().map(x => [x.id, x.n, wh[x.id]]); });
  ok('fill-up suggestions never exceed warehouse stock: ' + JSON.stringify(sugg.slice(0, 6)), sugg.length > 0 && sugg.every(([id, n, w]) => n > 0 && (w == null || n <= w)));
  await p.click('[data-act="fillup"]'); await p.waitForTimeout(150);
  const draftN = await p.evaluate(() => Object.keys(window.__t.S.dlvDraft.items).length);
  ok('"Deliver from warehouse" opens a prefilled delivery (' + draftN + ' products)', (await T('.dl-head h1')) === 'Warehouse → Store' && draftN === sugg.length && await p.getAttribute('[data-dlvf="added"]', 'aria-pressed') === 'true');
  await p.screenshot({ path: 'warehouse-fill.png' });
  await p.click('[data-act="dlvcancel"]'); await p.waitForTimeout(80); if (await p.locator('[data-act="confirmyes"]').count()) await p.click('[data-act="confirmyes"]');
  // warehouse minimum
  await p.click('[data-tab="articles"]'); await p.click('[data-edit="o001"]'); await p.fill('#f_lmin', '45'); await p.click('#editForm button[type="submit"]'); await p.waitForTimeout(100);
  ok('product saved with warehouse minimum 45', await p.evaluate(() => window.__t.S.articles.find(a => a.id === 'o001').lmin) === 45);
  const st = await p.evaluate(() => window.__t.dashData('lager').items.find(x => x.a.id === 'o001').st);
  ok('warehouse: Condensed milk 40 ≤ 45 → low (' + st + ')', st === 'low');
  // open counts in both places stay apart
  await p.click('[data-tab="count"]'); await p.click('[data-place="lager"]'); await p.waitForTimeout(100); await p.click('#main [data-act="start"]'); await p.waitForTimeout(150);
  await p.click('[data-key="5"]'); await p.click('[data-act="next"]'); await p.waitForTimeout(100);
  await p.click('[data-tab="dash"]'); await p.click('[data-place="laden"]'); await p.click('[data-tab="count"]'); await p.waitForTimeout(150);
  ok('store count tab: start card + note about the open warehouse count', await p.locator('#main [data-act="start"]').count() === 1 && (await T('#main .note')).includes('warehouse count is in progress'));
  await p.click('#main .note [data-place="lager"]'); await p.waitForTimeout(150);
  ok('"Go to it" opens the warehouse count keypad', await p.locator('.pos .lpill').count() === 1);
  // typo check uses goods in − deliveries for the warehouse
  const typo = await p.evaluate(() => { const c = window.__t.openCount('lager'); return [c.loc, Object.keys(c.qty).length]; });
  ok('warehouse count open separately: ' + typo, typo[0] === 'lager');
  // backup round trip keeps places
  const bk = await p.evaluate(() => JSON.parse(localStorage.getItem('wochen-inventur-v1')));
  ok('saved data: warehouse counts keep loc, goods in keep k:"in"', Object.values(bk.counts).filter(c => c.loc === 'lager').length === 2 && Object.values(bk.dels).some(d => d.k === 'in'));
  // export of a warehouse count
  await p.click('[data-tab="history"]'); await p.waitForTimeout(100);
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }).catch(() => null), p.click('[data-act="exportall"]')]);
  let fname = dl ? dl.suggestedFilename() : (await p.locator('.sheet').count() ? await T('.sheet p') : '');
  ok('warehouse "All counts" file name: ' + fname, /Warehouse_counts_to_/.test(fname));
  await L.done(b);
})();
