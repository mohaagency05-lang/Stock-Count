// Runs every tests/*.test.js one after the other and fails if any test fails.
//   node tests/run.js                 all tests in Chromium
//   BROWSER=webkit node tests/run.js  same in WebKit (Safari's engine)
//   node tests/run.js sync nav        only the tests whose file name contains one of the words
const { spawnSync } = require('child_process'), fs = require('fs'), path = require('path');
const only = process.argv.slice(2);
const files = fs.readdirSync(__dirname).filter(f => f.endsWith('.test.js') && (!only.length || only.some(w => f.includes(w)))).sort();
const build = spawnSync(process.execPath, [path.join(__dirname, '..', 'tools', 'build.js'), '--check'], { stdio: 'inherit' });
const failed = build.status ? ['index.html is not built from src/'] : [];
for (const f of files) {
  const t0 = Date.now(); console.log(`\n=== ${f} (${process.env.BROWSER || 'chromium'})`);
  const r = spawnSync(process.execPath, [path.join(__dirname, f)], { encoding: 'utf8', timeout: 10 * 60 * 1000 });
  const out = (r.stdout || '') + (r.stderr || ''); process.stdout.write(out);
  const bad = r.status !== 0 || /^FAIL /m.test(out) || !/ passed, 0 failed/.test(out);
  if (bad) failed.push(f);
  // on GitHub, failures also show up as annotations on the run (readable without opening the log)
  if (bad && process.env.GITHUB_ACTIONS) (out.match(/^FAIL .*$/gm) || ['exit code ' + r.status + ' ' + out.slice(-300)]).slice(0, 10)
    .forEach(l => console.log(`::error title=${f} (${process.env.BROWSER || 'chromium'})::${l.replace(/%/g, '%25').replace(/\r?\n/g, '%0A')}`));
  console.log(`--- ${bad ? 'FAILED' : 'ok'} in ${Math.round((Date.now() - t0) / 1000)} s`);
}
console.log(failed.length ? `\n${failed.length} failed: ${failed.join(', ')}` : `\nAll ${files.length} test files passed.`);
process.exitCode = failed.length ? 1 : 0;
