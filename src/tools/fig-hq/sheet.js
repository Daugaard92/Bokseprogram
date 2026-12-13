const { chromium } = require('playwright'); const path = require('path'); const D = __dirname, T = path.join(D, '../three/package');
const names = process.argv[2].split('|'), out = process.argv[3] || 'ark.png', fr = (process.argv[4] || '0.25,0.6').split(',').map(Number);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 420, height: 340 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route('https://cdn.jsdelivr.net/npm/three@0.149.0/**', r => { const u = r.request().url().split('three@0.149.0/')[1]; r.fulfill({ path: path.join(T, u), contentType: 'application/javascript' }); });
  await p.goto('file://' + path.join(D, 'proto.html')); await p.waitForFunction(() => window.READY, null, { timeout: 90000 });
  await p.addStyleTag({ content: '.ui{display:none!important}' });
  const shots = [];
  for (const n of names) for (const f of fr) {
    await p.evaluate(([n, f]) => { window.SHOW(n); const B = window.__B; }, [n, f]);
    const tot = await p.evaluate(() => window.TOT());
    await p.evaluate(t => window.SET_T(t), tot * f); await p.waitForTimeout(150); await p.evaluate(() => window.AUTOCAM()); await p.waitForTimeout(250);
    const fn = path.join(D, 'tmp-' + shots.length + '.png'); await p.screenshot({ path: fn }); shots.push([fn, n + ' ' + f]);
  }
  console.log('ERR', errs);
  await b.close();
  require('child_process').execFileSync('python3', ['-c', `
import sys
from PIL import Image, ImageDraw
fs=sys.argv[2:]; cols=4; ims=[Image.open(f) for f in fs[0::2]]; w,h=ims[0].size; rows=(len(ims)+cols-1)//cols
o=Image.new('RGB',(w*cols,h*rows))
for i,(im,l) in enumerate(zip(ims,fs[1::2])):
  o.paste(im,((i%cols)*w,(i//cols)*h)); ImageDraw.Draw(o).text(((i%cols)*w+6,(i//cols)*h+4),l,fill=(230,255,120))
o.save(sys.argv[1])`, path.join(D, out), ...shots.flat()]);
})();
