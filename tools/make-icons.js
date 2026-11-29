// Fabrique icons/*.png à partir des dessins du jeu (une carotte et une tomate sur fond vert tendre).
// node tools/make-icons.js   — dépendance : playwright-core + Chrome. Dernière ligne : VERDICT: OK|FAIL
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const CHROME = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p));
(async () => {
  const b = await chromium.launch({ executablePath: CHROME, headless: true });
  const p = await b.newPage({ viewport: { width: 512, height: 512 } });
  const src = ['content.js', 'art.js'].map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');
  await p.setContent(`<body style="margin:0"><div id="i"></div><script>${src}
    document.getElementById('i').innerHTML = '<svg viewBox="0 0 100 100" width="512" height="512">' +
      '<rect width="100" height="100" fill="#bfe8a8"/><rect y="62" width="100" height="38" fill="#8b5a34"/><rect y="61" width="100" height="2.4" fill="#6cc04a"/>' +
      '<g transform="translate(40 62) scale(2.6)">' + ITEM.carotte.svg() + '</g>' +
      '<g transform="translate(70 40) scale(2.4)">' + ITEM.tomate.svg() + '</g></svg>';</script></body>`);
  for (const [n, s] of [['icon-512', 512], ['icon-192', 192], ['apple-touch-icon', 180]]) {
    await p.setViewportSize({ width: s, height: s });
    await p.evaluate(s => { const v = document.querySelector('svg'); v.setAttribute('width', s); v.setAttribute('height', s); }, s);
    await p.screenshot({ path: path.join(ROOT, 'icons', n + '.png'), clip: { x: 0, y: 0, width: s, height: s } });
  }
  await b.close();
  console.log('VERDICT: OK');
})().catch(e => { console.error(e); console.log('VERDICT: FAIL'); process.exit(1); });
