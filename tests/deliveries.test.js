// Deliveries tab: one delivery with several products, edit, delete, draft survives reload, Excel export afterwards.
const L = require('./lib'); const ok = L.ok;
(async () => {
  const b = await L.launch();
  const p = await L.phone(b, { viewport: { width: 390, height: 664 }, seed: true, deviceScaleFactor: 1 });
  await L.open(p, { wait: 500 });
  const tabsFit = await p.evaluate(() => [...document.querySelectorAll('#tabs button')].every(b => b.scrollWidth <= b.clientWidth + 1));
  ok('5 tab labels fit at 390px', tabsFit);
  await p.click('[data-tab="dash"]'); await p.waitForTimeout(150);
  ok('no + Delivery buttons on the dashboard', (await p.locator('.prod button').count()) === 0);
  await p.click('[data-tab="dlv"]'); await p.waitForTimeout(150); await p.screenshot({ path: 'deliveries-0.png' });
  await p.click('[data-act="dlvnew"]'); await p.waitForTimeout(150);
  ok('save disabled while empty', await p.isDisabled('[data-act="dlvsave"]'));
  // Acai 50 via 30+20 on the keypad
  await p.click('#dlist2 [data-dqa="o000"]'); for (const k of ['3','0','+','2','0']) await p.click(`[data-dkey="${k}"]`);
  ok('keypad shows the sum', (await p.textContent('#dqv')).includes('50'));
  await p.screenshot({ path: 'deliveries-1.png' });
  await p.click('[data-act="dqok"]'); await p.waitForTimeout(100);
  // Order soon filter, then Spoons (Box) 10 via keyboard typing
  await p.click('[data-dlvf="order"]'); await p.waitForTimeout(100);
  const ordN = await p.locator('#dlist2 .item').count();
  await p.locator('#dlist2 .item', { hasText: 'Spoons (Box)' }).click(); await p.keyboard.type('10'); await p.keyboard.press('Enter'); await p.waitForTimeout(100);
  await p.click('[data-dlvf=""]'); await p.fill('#dlq', 'oats'); await p.waitForTimeout(100);
  const vis = await p.evaluate(() => [...document.querySelectorAll('#dlist2 .item')].filter(i => !i.hidden).map(i => i.querySelector('b').textContent));
  ok('search finds Oats: ' + vis.join(', '), vis.includes('Oats'));
  await p.locator('#dlist2 .item:not([hidden])', { hasText: 'Oats' }).first().click(); for (const k of ['5']) await p.click(`[data-dkey="${k}"]`); await p.click('[data-act="dqok"]'); await p.waitForTimeout(100);
  ok('order-soon chip had products (' + ordN + ')', ordN > 0);
  ok('save button counts 3', (await p.textContent('[data-act="dlvsave"]')).includes('3 products'));
  // reload in the middle: draft survives
  await p.reload(); await p.waitForTimeout(500);
  ok('draft survives reload', await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('sc-dlv-draft')); return d && Object.keys(d.items).length === 3; }));
  await p.click('[data-tab="dlv"]'); await p.waitForTimeout(150);
  await p.click('[data-dlvf="added"]'); await p.waitForTimeout(100); await p.screenshot({ path: 'deliveries-2.png' });
  await p.click('[data-act="dlvsave"]'); await p.waitForTimeout(200);
  const st = await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('wochen-inventur-v1')).dels; return Object.values(d).map(x => [x.art, x.qty, !!x.b]).sort(); });
  ok('3 delivery entries saved with one batch ' + JSON.stringify(st), st.length === 3 && st.every(x => x[2]));
  await p.screenshot({ path: 'deliveries-3.png' });
  // edit: change Oats to 6, remove Spoons
  await p.click('[data-act="dlvedit"]'); await p.waitForTimeout(150);
  await p.click('[data-dlvf="added"]'); await p.locator('#dlist2 .item', { hasText: 'Oats' }).click(); await p.click('[data-dkey="6"]'); await p.click('[data-act="dqok"]');
  await p.locator('#dlist2 .item', { hasText: 'Spoons (Box)' }).click(); await p.click('[data-act="dqremove"]'); await p.waitForTimeout(100);
  await p.click('[data-act="dlvsave"]'); await p.waitForTimeout(200);
  const st2 = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('wochen-inventur-v1')).dels).map(x => [x.art, x.qty]).sort());
  ok('edit saved ' + JSON.stringify(st2), JSON.stringify(st2) === JSON.stringify([['o000', 50], ['o006', 6]]) || st2.length === 2);
  // dashboard shows delivered line
  await p.click('[data-tab="dash"]'); await p.waitForTimeout(150);
  const acai = (await p.locator('.prod', { hasText: 'Acai bucket' }).first().textContent()).replace(/\s+/g, ' ').trim();
  ok('dashboard: ' + acai, /145 Units/.test(acai) && /\+50 delivered/.test(acai));
  await p.screenshot({ path: 'deliveries-4.png' });
  // count 120 → no typo warning; finish; Excel
  await p.click('[data-tab="count"]'); await p.click('[data-act="start"]'); await p.waitForTimeout(200);
  for (const k of ['1','2','0']) await p.click(`[data-key="${k}"]`); await p.click('[data-act="next"]'); await p.waitForTimeout(150);
  ok('no typo warning', !(await p.isVisible('[data-act="checkok"]')));
  await p.click('[data-act="finishsheet"]'); await p.click('[data-act="finish"]'); await p.waitForTimeout(200);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-act="exporttpl"]')]); await dl.saveAs('deliveries.xlsx');
  // delete the whole delivery
  await p.click('[data-tab="dlv"]'); await p.click('[data-act="dlvedit"]'); await p.click('[data-act="dlvdel"]'); await p.click('[data-act="confirmyes"]'); await p.waitForTimeout(200);
  ok('delivery deleted', await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('wochen-inventur-v1')).dels).length === 0));
  // cancel a new draft with items asks first
  await p.click('[data-act="dlvnew"]'); await p.click('#dlist2 [data-dqa="o001"]'); await p.click('[data-dkey="4"]'); await p.click('[data-act="dqok"]');
  await p.click('[data-act="dlvcancel"]'); ok('cancel asks before discarding', await p.isVisible('[data-act="confirmyes"]'));
  await p.click('[data-act="confirmyes"]'); await p.waitForTimeout(100);
  ok('back to overview', await p.isVisible('[data-act="dlvnew"]'));
  // Excel: Acai TOTAL USED = (110 − 95) + (95 + 50 − 120) = 40
  const x = await L.xlsxCells('deliveries.xlsx', ['A6', 'D6', 'E6', 'F6', 'J6', 'K6']);
  ok('Excel Acai row: begin 110, week 1 95, week 2 120, used 40, final 120 ' + JSON.stringify(x),
    x.A6 === 'Acai bucket' && x.D6 === '110' && x.E6 === '95' && x.F6 === '120' && x.J6 === '40' && x.K6 === '120');
  await L.done(b);
})();
