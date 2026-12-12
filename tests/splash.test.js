// Animated start screen: stays at least 2.7 s, tap skips it, short with reduced motion, then the password screen in the sheet version.
const L = require('./lib'); const ok = L.ok;
(async () => {
  const b = await L.launch();
  const site = L.page({ head: 'site', hook: true });
  let p = await L.phone(b, { html: site, seed: true }); await p.goto('http://app.test/');
  await p.waitForTimeout(1500); ok('start screen still showing at 1.5 s', await p.locator('#splash:not(.gone)').count() === 1);
  ok('app is ready behind it', await p.evaluate(() => window.__t.S.ready) === true);
  await p.waitForTimeout(800); ok('still showing at 2.3 s', await p.locator('#splash:not(.gone)').count() === 1);
  await p.waitForTimeout(1000); ok('gone by 3.3 s', await p.locator('#splash').count() === 0);
  await p.reload(); await p.waitForTimeout(1000); await p.tap('#splash'); await p.waitForTimeout(450);
  ok('tap skips the start screen', await p.locator('#splash').count() === 0);
  ok('lands on Dashboard', (await p.textContent('.ptitle')) === 'Dashboard');
  await p.context().close();
  p = await L.phone(b, { html: site, seed: true, reducedMotion: 'reduce' }); await p.goto('http://app.test/'); await p.waitForTimeout(1500);
  ok('reduced motion: short (gone by 1.5 s)', await p.locator('#splash').count() === 0); await p.context().close();
  p = await L.phone(b, { html: L.page({ head: 'site', sync: true }), store: L.sheet(), name: 'lock' }); await p.goto('http://app.test/'); await p.waitForTimeout(1200);
  ok('sheet version: start screen still on top at 1.2 s', await p.locator('#splash:not(.gone)').count() === 1);
  await p.waitForTimeout(2200); ok('then gone and password screen visible', await p.locator('#splash').count() === 0 && await p.locator('.lock').isVisible());
  await L.done(b);
})();
