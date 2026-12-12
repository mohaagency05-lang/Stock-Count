// Every tab and the main forms open without errors and without sideways scrolling, on small and large phones, light and dark,
// for the store and the warehouse. Screenshots land in test-results/ for a quick look.
const L = require('./lib'); const ok = L.ok;
const tabs = ['dash', 'count', 'dlv', 'history', 'articles'];
(async () => {
  const b = await L.launch();
  for (const [name, vp, dark] of [['se', { width: 375, height: 667 }], ['fold', { width: 344, height: 882 }], ['i15', { width: 390, height: 844 }, true], ['tablet', { width: 820, height: 1180 }]]) {
    const p = await L.phone(b, { viewport: vp, seed: true, dark, name });
    await L.open(p);
    const wide = () => p.evaluate(() => document.documentElement.scrollWidth);
    for (const place of ['laden', 'lager']) {
      await p.click('[data-tab="dash"]'); await p.click(`[data-place="${place}"]`); await p.waitForTimeout(120);
      const bad = [];
      for (const t of tabs) { await p.click(`[data-tab="${t}"]`); await p.waitForTimeout(120); if (await wide() > vp.width) bad.push(t); await p.screenshot({ path: `screens-${name}-${place}-${t}.png` }); }
      ok(`${name} ${place}: all tabs fit the width ${bad.join(',')}`, bad.length === 0);
    }
    await p.click('[data-tab="dash"]'); await p.click('[data-place="laden"]');
    for (const [act, label] of [['dlvnew', 'delivery'], ['wstnew', 'thrown away']]) {
      await p.click('[data-tab="dlv"]'); await p.click(`[data-act="${act}"]`); await p.waitForTimeout(120);
      await p.click('#dlist2 [data-dqa="o000"]'); await p.waitForTimeout(120);
      ok(`${name} ${label}: keypad sheet opens and fits`, await p.locator('.sheet').isVisible() && await wide() <= vp.width);
      const date = await p.evaluate(() => { const d = document.querySelector('.dl-head input[type="date"], .drow input[type="date"]'); if (!d) return null; const r = d.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; });
      ok(`${name} ${label}: date field inside the screen ${JSON.stringify(date)}`, !date || (date[0] >= 0 && date[1] <= vp.width));
      await p.screenshot({ path: `screens-${name}-${act}.png` });
      await p.click('[data-act="dqok"]'); await p.click('[data-act="dlvcancel"]'); await p.waitForTimeout(80);
      if (await p.locator('[data-act="confirmyes"]').count()) await p.click('[data-act="confirmyes"]');
    }
    await p.click('[data-tab="articles"]'); await p.click('[data-edit="o001"]'); await p.waitForTimeout(120);
    ok(`${name} product form opens and fits`, await p.locator('#editForm').isVisible() && await wide() <= vp.width);
    await p.screenshot({ path: `screens-${name}-product.png` });
    await p.context().close();
  }
  await L.done(b);
})();
