// Motion: tab highlight follows the tab, undo after deleting a count or a product brings it back.
const L = require('./lib');
(async () => {
  const b = await L.launch();
  const p = await L.phone(b, { seed: true, name: 'motion' }); await L.open(p);
  const ind = () => p.evaluate(() => { const i = document.querySelector('#tabs .tind'), c = document.querySelector('#tabs button[aria-current="page"] .ti'); const a = i.getBoundingClientRect(), r = c.getBoundingClientRect(); return Math.abs(a.left - r.left) < 2 && Math.abs(a.top - r.top) < 2; });
  await p.click('[data-tab="history"]'); await p.waitForTimeout(450);
  const ok = L.ok; ok('tab highlight sits on History', await ind());
  await p.click('[data-tab="articles"]'); await p.waitForTimeout(450);
  ok('tab highlight slid to Products', await ind());
  // Undo a deleted count
  await p.click('[data-tab="history"]'); const rows = () => p.locator('#main [data-open]').count(); const n0 = await rows();
  const id = await p.locator('#main [data-open]').first().getAttribute('data-open');
  await p.click(`[data-open="${id}"]`); await p.waitForTimeout(400); await p.click('[data-act="delcount"]'); await p.click('[data-act="confirmyes"]'); await p.waitForTimeout(200);
  ok('count deleted (one row less)', await rows() === n0 - 1);
  ok('toast offers Undo', await p.locator('.toast.act button', { hasText: 'Undo' }).isVisible());
  await p.click('.toast.act button'); await p.waitForTimeout(300);
  ok('undo brings the count back', await rows() === n0 && await p.locator(`[data-open="${id}"]`).count() === 1);
  ok('the count is saved again on the phone', await p.evaluate(id => !!JSON.parse(localStorage.getItem('wochen-inventur-v1')).counts[id], id));
  // Undo a deleted product
  await p.click('[data-tab="articles"]'); const aid = await p.locator('#main [data-edit]').nth(2).getAttribute('data-edit');
  await p.click(`[data-edit="${aid}"]`); await p.waitForTimeout(400); await p.click('[data-act="delart"]'); await p.click('[data-act="confirmyes"]'); await p.waitForTimeout(200);
  ok('product deleted', await p.locator(`[data-edit="${aid}"]`).count() === 0);
  await p.click('.toast.act button'); await p.waitForTimeout(300);
  ok('undo puts the product back in the same place', await p.locator('#main [data-edit]').nth(2).getAttribute('data-edit') === aid);
  await p.waitForTimeout(5200); ok('undo toast goes away after 5 s', !(await p.locator('.toast').isVisible()));
  await L.done(b);
})();
