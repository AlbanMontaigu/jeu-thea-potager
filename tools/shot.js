// Captures du potager pour regarder les dessins : node tools/shot.js [DOSSIER] [taille] [étapes…]
// ex. node tools/shot.js /tmp/potager-shots 1280x800 creuse:carotte recolte:tomate
// Dépendance : playwright-core + Chrome (partagés dans ~/thea-jeux/node_modules). Dernière ligne : VERDICT: OK|FAIL
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const CHROME = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p));
const OUT = process.argv[2] || '/tmp/potager-shots';
const [W, H] = (process.argv[3] || '1280x800').split('x').map(Number);
const WANT = process.argv.slice(4).length ? process.argv.slice(4) : ['creuse:carotte', 'soleil:radis', 'recolte:carotte', 'recolte:tomate', 'recolte:fraise', 'recolte:radis'];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wav': 'audio/wav', '.png': 'image/png' };
const srv = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
}).listen(0, async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const url = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch({ executablePath: CHROME, headless: true });
  let errors = 0;
  for (const w of WANT) {
    const [s, v] = w.split(':');
    const pg = await b.newPage({ viewport: { width: W, height: H } });
    pg.on('pageerror', e => { errors++; console.log('ERREUR ' + w + ' : ' + e.message); });
    await pg.goto(url + `#v=${v}&s=${s}`);
    await pg.waitForTimeout(2200);
    const f = path.join(OUT, `${W}x${H}-${s}-${v}.png`);
    await pg.screenshot({ path: f });
    console.log(f);
    await pg.close();
  }
  await b.close(); srv.close();
  console.log('VERDICT: ' + (errors ? 'FAIL' : 'OK'));
});
