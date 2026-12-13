// Le soleil garde ses rayons et reste haut dans le ciel (Alban, 13/12/2026 : « pas de raison que le soleil perde ses rayons »,
// « et il doit être haut dans le ciel »). Bug : pendant la pousse, les rayons tournaient autour d'un point à 100 unités
// (svgOrigin dans le repère du groupe déjà translaté) et restaient hors de l'écran jusqu'à la pousse suivante.
// node tools/soleil-check.js [--size 412x915] [--rounds 3]   (| tail -20) — dernière ligne : VERDICT: OK|FAIL
//   à chaque étape (creuse → fête), 3 parties de suite en vraie pousse (nuage glissé), plusieurs formats, et après rotation :
//   rayons affichés (display, visibility, opacité cumulée), à leur taille, centrés sur le disque, entièrement dans le jardin ;
//   « un poil moins haut et au centre » (Alban, 13/12/2026) : centre du soleil à 20 % (15–25 %) de la hauteur du jardin et au
//   milieu de sa largeur (± 2 unités) ; seule exception, la tomate tuteurée quand le ciel est trop bas (paysage) : juste à droite
//   de la parcelle, centre ≤ 25 %. Rien dessus : hérisson, bulle, plante, récoltes (dont tomate stade 4), tonneau ;
//   le nuage au repos (qui cache le soleil) ne touche ni plante, ni récolte, ni bulle, ni hérisson et reste dans le jardin.
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const CHROME = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p));
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const SIZES = process.argv.includes('--size') ? [arg('--size').split('x').map(Number)]
  : [[412, 915], [1280, 800], [800, 1280], [360, 740], [915, 412], [1920, 1080]];
const ROUNDS = +arg('--rounds', 3);
const VEGS = ['tomate', 'carotte', 'fraise', 'radis', 'salade'];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wav': 'audio/wav', '.png': 'image/png', '.webp': 'image/webp' };
let bad = 0, checks = 0; const pos = {};
const t = (ok, msg) => { checks++; if (!ok) { bad++; console.log('FAIL ' + msg); } else if (process.env.VERBOSE) console.log('ok   ' + msg); };

const srv = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
}).listen(0, async () => {
  const url = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const wait = ms => new Promise(r => setTimeout(r, ms));

  // mesure dans la page (unités du jardin)
  const measure = page => page.evaluate(() => {
    const S = document.querySelector('#soleil'), R = S.querySelector('.rayons'), disk = S.querySelector('circle:nth-of-type(2)');
    let op = 1, shown = true;
    for (let n = R; n && n !== document.documentElement; n = n.parentElement) {
      const cs = getComputedStyle(n); op *= +cs.opacity; if (cs.display === 'none' || cs.visibility === 'hidden') shown = false;
    }
    const u = U(), j = document.querySelector('#jardin').getBoundingClientRect();
    // extrémités réelles des traits à l'écran (la boîte englobante d'un groupe tourné est gonflée par le navigateur)
    const pts = [...R.querySelectorAll('line')].flatMap(l => { const m = l.getScreenCTM();
      return [['x1', 'y1'], ['x2', 'y2']].map(([a, b]) => new DOMPoint(+l.getAttribute(a), +l.getAttribute(b)).matrixTransform(m)); });
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
    const r = { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) }; r.width = r.right - r.left; r.height = r.bottom - r.top;
    const d = disk.getBoundingClientRect();
    const cx = d.left + d.width / 2, cy = d.top + d.height / 2;
    const inter = n => { if (!n) return 0; const b = n.getBoundingClientRect(); if (!b.width) return 0;
      return Math.max(0, Math.min(b.right, r.right) - Math.max(b.left, r.left)) * Math.max(0, Math.min(b.bottom, r.bottom) - Math.max(b.top, r.top)); };
    const sum = sel => [...document.querySelectorAll(sel)].reduce((a, n) => a + inter(n), 0);
    // récoltes de la partie en cours (une partie forcée par le test laisse celles de la précédente dans #items)
    const plante = sum('#plante image, #plante path') + __potager.game.items.reduce((a, it) => a + inter(it.node), 0);
    const autres = inter(document.querySelector('#bulle')) + inter(document.querySelector('#tonneau'));
    const nu = document.querySelector('.nuage'); let nuage = null;
    if (nu && __potager.game.phase === 'soleil') { const b = nu.getBoundingClientRect();
      const hit = sel => [...document.querySelectorAll(sel)].some(n => { const c = n.getBoundingClientRect(); return c.width && c.right > b.left + 2 && c.left < b.right - 2 && c.bottom > b.top + 2 && c.top < b.bottom - 2; });
      nuage = { touche: hit('#plante image, #plante path, #bulle, #herisson'), dans: b.left >= j.left && b.right <= j.right && b.top >= j.top }; }
    const P = SPOTS.parcelle;
    return {
      phase: __potager.game.phase, shown, op, lines: R.querySelectorAll('line').length,
      size: r.width / u, off: Math.hypot(r.left + r.width / 2 - cx, r.top + r.height / 2 - cy) / u,
      dans: r.left >= j.left - 1 && r.right <= j.right + 1 && r.top >= j.top - 1 && r.bottom <= j.bottom + 1,
      tiers: (cy - j.top) / j.height, centre: (cx - (j.left + j.width / 2)) / u, aDroite: toUnits(r.left, 0).x >= P.x + P.w - .5,
      haute: __potager.game.veg === 'tomate', nuage, autres: autres / (r.width * r.height),
      herisson: inter(document.querySelector('#herisson')) / (r.width * r.height), plante: plante / (r.width * r.height),
    };
  });
  const verify = (m, L) => {
    const dim = m.phase === 'soleil';   // derrière le nuage, le soleil pâlit (0,55) : ses rayons restent là
    t(m.shown && m.lines === 10, `${L} rayons affichés (${m.lines} traits)`);
    t(m.op >= (dim ? .5 : .95), `${L} rayons opaques (${m.op.toFixed(2)})`);
    t(m.size > 19 && m.size < 23, `${L} rayons à leur taille (${m.size.toFixed(1)} unités)`);
    t(m.off < .8, `${L} rayons centrés sur le soleil (écart ${m.off.toFixed(1)} unités)`);
    t(m.dans, `${L} rayons entièrement dans le jardin`);
    const centre = Math.abs(m.centre) < 2, pct = (m.tiers * 100).toFixed(0);
    t(centre || (m.haute && m.aDroite), `${L} soleil au centre (écart ${m.centre.toFixed(1)} unités)`);
    t(m.tiers <= .25 && (m.tiers >= .15 || !centre), `${L} soleil un poil sous le haut (${pct} %, cible 15–25 %)`);
    t(m.herisson < .02 && m.plante < .02 && m.autres < .02, `${L} rien sur le soleil (hérisson ${m.herisson.toFixed(2)}, plante et récoltes ${m.plante.toFixed(2)}, bulle et tonneau ${m.autres.toFixed(2)})`);
    if (m.nuage) t(!m.nuage.touche && m.nuage.dans, `${L} nuage au repos dans le jardin, sur rien d'autre que le soleil`);
    pos[L.split(' ')[0] + (centre ? '' : ' décalé')] = pct + ' %';
  };

  for (const size of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] } });
    const page = await ctx.newPage(); const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('thea-potager-facile', '0'));
    await page.goto(url + '#v=tomate');
    await page.waitForFunction(() => window.__potager);
    await page.evaluate(() => { gsap.globalTimeline.timeScale(4); });
    await wait(600);
    for (let round = 1; round <= ROUNDS; round++) {
      const v = VEGS[(round - 1) % VEGS.length], L0 = `[${size.join('x')} partie ${round} ${v}]`;
      if (round > 1) await page.evaluate(v => { __potager.game.forced = v; __potager.startRound(); }, v);
      await wait(300);
      const steps = await page.evaluate(() => __potager.game.steps.slice(0, -2));   // creuse … imprévu (soleil et récolte en vrai)
      for (const s of steps) {
        await page.evaluate(s => __potager.skipTo(s), s); await wait(350);
        verify(await measure(page), `${L0} ${s}`);
      }
      await page.evaluate(() => __potager.skipTo('soleil'));
      await page.waitForSelector('.nuage'); await wait(500);
      verify(await measure(page), `${L0} soleil (nuage)`);
      const c = await page.evaluate(() => { const r = document.querySelector('.nuage').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      await page.mouse.move(c.x, c.y); await page.mouse.down(); await page.mouse.move(c.x + 200, c.y, { steps: 8 }); await page.mouse.up();
      await wait(500);
      verify(await measure(page), `${L0} pousse`);
      const ok = await page.waitForFunction(() => __potager.game.phase === 'recolte', null, { timeout: 15000 }).then(() => true, () => false);
      t(ok, `${L0} la plante a poussé`); if (!ok) break;
      await wait(500);
      verify(await measure(page), `${L0} récolte`);
      // rotation en pleine récolte, puis retour
      await page.setViewportSize({ width: size[1], height: size[0] }); await wait(500);
      verify(await measure(page), `${L0} récolte après rotation`);
      await page.setViewportSize({ width: size[0], height: size[1] }); await wait(500);
      verify(await measure(page), `${L0} récolte retour`);
    }
    t(!errors.length, `[${size.join('x')}] aucune erreur JS ${errors.join(' | ')}`);
    await ctx.close();
  }
  await browser.close(); srv.close();
  console.log('position (centre, % de la hauteur du jardin) : ' + JSON.stringify(pos));
  console.log(`${checks} contrôles, ${bad} en échec`);
  console.log('VERDICT: ' + (bad ? 'FAIL' : 'OK'));
});
