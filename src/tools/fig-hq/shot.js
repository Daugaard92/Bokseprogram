const { chromium } = require('playwright'); const path = require('path'); const D = __dirname, T = path.join(D, '../three/package');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 900, height: 600 }, deviceScaleFactor: +(process.argv[2] || 1) });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.route('https://cdn.jsdelivr.net/npm/three@0.149.0/**', r => { const u = r.request().url().split('three@0.149.0/')[1]; r.fulfill({ path: path.join(T, u), contentType: 'application/javascript' }); });
  await p.goto('file://' + path.join(D, 'proto.html'));
  await p.waitForFunction(() => window.READY, null, { timeout: 60000 }).catch(() => {});
  console.log('ERR', errs);
  const cams = { a: null, s: { p: [-3.2, 0.5, -0.1], t: [0, 0.3, -0.2] }, f: { p: [0.4, 0.9, 3], t: [0, 0.3, 0] }, ft: { p: [-1.3, 0.25, -0.9], t: [0, 0.1, -1.0] } };
  const ts = (process.argv[3] || '0,1.5').split(','), cs = (process.argv[4] || 'a').split(',');
  for (const c of cs) { if (cams[c]) await p.evaluate(c => window.CAM(c), cams[c]);
    for (const t of ts) { await p.evaluate(t => window.SET_T(+t), t); await p.waitForTimeout(500); console.log(c, t, JSON.stringify(await p.evaluate(() => window.REPORT()))); await p.screenshot({ path: path.join(D, `pu-${c}-${t}.png`) }); } }
  await b.close();
})();
