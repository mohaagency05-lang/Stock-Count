// Bottom menu, page titles, swipe between tabs, menu hidden while typing, keypad and delivery save bar above the menu.
const L = require('./lib');
// A one-finger swipe. Plain events with touch lists, because WebKit has no Touch constructor.
const swipe = (p, x0, x1, y) => p.evaluate(([x0, x1, y]) => {
  const el = document.elementFromPoint(x0, y) || document.body;
  const fire = (type, touches, changed) => { const e = new Event(type, { bubbles: true, cancelable: true });
    Object.defineProperty(e, 'touches', { value: touches }); Object.defineProperty(e, 'changedTouches', { value: changed }); el.dispatchEvent(e); };
  const t = x => ({ identifier: 1, target: el, clientX: x, clientY: y, pageX: x, pageY: y + scrollY });
  fire('touchstart', [t(x0)], [t(x0)]); fire('touchend', [], [t(x1)]);
}, [x0, x1, y]);
const title = p => p.textContent('.ptitle');
(async () => {
  const b = await L.launch(); const ok = L.ok;
  for (const [name, vp] of [['se', { width: 375, height: 553 }], ['i13', { width: 390, height: 664 }], ['home', { width: 390, height: 763 }]]) {
    const p = await L.phone(b, { viewport: vp, seed: true, deviceScaleFactor: 1, name });
    await L.open(p);
    ok(name + ' opens on Dashboard', (await title(p)) === 'Dashboard');
    await p.click('[data-tab="count"]'); await p.waitForTimeout(200);
    const navTop = await p.evaluate(() => Math.round(document.querySelector('#tabs').getBoundingClientRect().top));
    ok(name + ' menu at the bottom (top ' + navTop + ' of ' + vp.height + ')', navTop > vp.height - 80);
    ok(name + ' title shows Count', (await title(p)) === 'Count');
    await swipe(p, 300, 120, 300); await p.waitForTimeout(300);
    ok(name + ' swipe left → Deliveries', await p.evaluate(() => document.querySelector('[data-tab="dlv"]').getAttribute('aria-current') === 'page'));
    await swipe(p, 300, 120, 300); await p.waitForTimeout(300);
    ok(name + ' swipe left → Dashboard', (await title(p)) === 'Dashboard');
    await p.evaluate(() => scrollTo(0, 400)); await p.waitForTimeout(200);
    const t2 = await p.evaluate(() => Math.round(document.querySelector('#tabs').getBoundingClientRect().top));
    ok(name + ' menu stays while scrolling', t2 === navTop);
    await swipe(p, 120, 300, 300); await p.waitForTimeout(300);
    ok(name + ' swipe right → Deliveries, page at top', (await title(p)) === 'Deliveries' && (await p.evaluate(() => scrollY)) === 0);
    await swipe(p, 10, 250, 300); await p.waitForTimeout(300);
    ok(name + ' edge swipe ignored', (await title(p)) === 'Deliveries');
    await swipe(p, 300, 260, 300); await p.waitForTimeout(300);
    ok(name + ' short swipe ignored', (await title(p)) === 'Deliveries');
    await p.click('[data-tab="articles"]'); await p.waitForTimeout(200);
    await swipe(p, 300, 100, 300); await p.waitForTimeout(300);
    ok(name + ' no tab after Products', (await title(p)) === 'Products');
    await p.focus('#pq'); await p.waitForTimeout(100);
    ok(name + ' menu hidden while typing', await p.evaluate(() => getComputedStyle(document.querySelector('#tabs')).display === 'none'));
    await p.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(120);
    ok(name + ' menu back after typing', await p.evaluate(() => getComputedStyle(document.querySelector('#tabs')).display !== 'none'));
    await p.click('[data-tab="count"]'); await p.click('[data-act="start"]'); await p.waitForTimeout(250);
    ok(name + ' keypad: no title', (await p.locator('.ptitle').count()) === 0);
    await p.evaluate(() => scrollTo(0, 9999)); await p.waitForTimeout(150);
    const nb = await p.evaluate(() => [Math.round(document.querySelector('[data-act="next"]').getBoundingClientRect().bottom), Math.round(document.querySelector('#tabs').getBoundingClientRect().top)]);
    ok(name + ' Next sits above the menu ' + JSON.stringify(nb), nb[0] <= nb[1]);
    await swipe(p, 300, 100, 200); await p.waitForTimeout(300);
    ok(name + ' no swipe on keypad', await p.evaluate(() => document.body.classList.contains('kp')));
    await p.click('[data-tab="dash"]'); await p.click('[data-tab="count"]'); await p.waitForTimeout(200);
    ok(name + ' Count tab returns to keypad', await p.evaluate(() => document.body.classList.contains('kp')));
    await p.click('[data-tab="dlv"]'); await p.click('[data-act="dlvnew"]'); await p.click('#dlist2 [data-dqa="o000"]'); await p.click('[data-dkey="5"]'); await p.click('[data-act="dqok"]'); await p.waitForTimeout(150);
    const sb = await p.evaluate(() => [Math.round(document.querySelector('[data-act="dlvsave"]').getBoundingClientRect().bottom), Math.round(document.querySelector('#tabs').getBoundingClientRect().top)]);
    ok(name + ' save bar sits above the menu ' + JSON.stringify(sb), sb[0] <= sb[1]);
    await p.screenshot({ path: `nav-${name}.png` });
    await p.context().close();
  }
  await L.done(b);
})();
