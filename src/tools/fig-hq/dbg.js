const { chromium } = require('playwright'); const path = require('path'); const D = __dirname, T = path.join(D, '../three/package');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader'] }); const p = await b.newPage({ viewport: { width: 300, height: 200 } });
  await p.route('https://cdn.jsdelivr.net/npm/three@0.149.0/**', r => { const u = r.request().url().split('three@0.149.0/')[1]; r.fulfill({ path: path.join(T, u), contentType: 'application/javascript' }); });
  await p.goto('file://' + path.join(D, 'proto.html')); await p.waitForFunction(() => window.READY, null, { timeout: 90000 });
  await p.evaluate(n => { window.SHOW(n); window.SET_T(0.3); }, process.argv[2]); await p.waitForTimeout(300);
  console.log(JSON.stringify(await p.evaluate(() => [window.DBG, window.DIMS.leg + window.DIMS.hipToLegY])));
  await b.close(); })();
