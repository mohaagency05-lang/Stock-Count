// Made-up test data: the store's product list (the names are in the app anyway) with invented quantities.
// Four finished store counts, one week apart. Acai bucket (o000) ends at 95 Units; some tests rely on that.
const products = require('./products.json');
const COUNTS = [['2026-11-15-t1', '2026-11-15'], ['2026-11-22-t2', '2026-11-22'], ['2026-11-29-t3', '2026-11-29'], ['2026-12-03-t4', '2026-12-03']];
function seed(){
  const counts = {};
  COUNTS.forEach(([id, date], k) => {
    const qty = {}, exp = {}, note = {};
    products.forEach((a, i) => {
      if (k < 3 && i >= 85) return; // the newest products were only added for the last count
      const kilo = /kilo/i.test(a.unit || '');
      let q = 4 + (i * 37 + 11) % 46 - k * ((i * 13) % 5);
      if (i % 9 === 4) q = Math.max(0, (i % 3) - k);          // some products run out
      q = Math.max(0, q); if (kilo) q = q / 4;                // kilos: small numbers with .25 steps
      qty[a.id] = q;
    });
    qty.o000 = [140, 125, 110, 95][k];
    if (k === 3) { exp.o000 = '2026-12-20'; exp.o005 = '2026-12-09'; note.o007 = 'Two boxes still closed'; }
    if (k === 0) { exp.o010 = '2027-01-15'; note.o011 = 'Opened but still full'; }
    counts[id] = { id, date, status: 'abgeschlossen', qty, exp, note, started: date + 'T09:00:00.000Z', closed: date + 'T10:00:00.000Z' };
  });
  return { articles: products.map(a => ({ ...a })), counts };
}
module.exports = { seed };
if (require.main === module) console.log(JSON.stringify(seed()).length + ' bytes');
