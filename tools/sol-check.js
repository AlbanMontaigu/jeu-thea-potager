// Ancrage au sol (bug « légumes en l'air », 13/12/2026) : chaque plante, récolte, herbe et limace est posée sur sa terre,
// dans tous les formats, après des tapes rapides, un appui pendant un rebond, et après rotation en pleine partie.
// node tools/sol-check.js [--only carotte,tomate] [--size 1280x800]   (| tail -20) — dernière ligne : VERDICT: OK|FAIL
//   plante : chaque morceau peint (<image>) a son bas sur la ligne de sol (−1,5 … +2 unités), le pied dans la parcelle ;
//   récolte accrochée : racine à cheval sur la ligne de sol, fruit sur son pied ; récolte posée : bas sur la ligne de sol ;
//   fond peint : sa ligne de sol tombe sur celle du jeu (± 3 px).
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const CHROME = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p));
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const VEGS = arg('--only', 'radis,carotte,tomate,fraise,salade').split(',');
const SIZES = process.argv.includes('--size') ? [arg('--size').split('x').map(Number)]
  : [[1280, 800], [800, 1280], [1024, 768], [768, 1024], [412, 915], [915, 412], [1920, 1080]];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wav': 'audio/wav', '.png': 'image/png', '.webp': 'image/webp' };
let bad = 0, checks = 0;
const t = (ok, msg) => { checks++; if (!ok) { bad++; console.log('FAIL ' + msg); } else if (process.env.VERBOSE) console.log('ok   ' + msg); };
const other = ([w, h]) => [h, w];

const srv = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
}).listen(0, async () => {
  const url = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function open(hash, [w, h]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: false });
    const page = await ctx.newPage(); const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('thea-potager-facile', '0'));
    await page.goto(url + '#' + hash);
    await page.waitForFunction(() => window.__potager);
    await page.evaluate(() => { gsap.globalTimeline.timeScale(3); });
    return { ctx, page, errors };
  }
  // tout se mesure dans la page, en unités du jardin (0 = ligne de sol, + = sous la terre)
  const measure = page => page.evaluate(() => {
    const u = U(), sol = svgPt(0, SOL).y, P = SPOTS.parcelle;
    const ux = x => toUnits(x, 0).x, rel = y => (y - sol) / u;
    const R = n => { const r = n.getBoundingClientRect(); return { l: ux(r.left), r: ux(r.right), t: rel(r.top), b: rel(r.bottom), w: r.width }; };
    const vis = n => n.querySelector('image') || n.querySelector('svg') || n;   // ce qu'on voit (l'image peinte, ou le dessin)
    const g = __potager.game;
    const plante = [...document.querySelectorAll('#plante image')].filter(n => !n.closest('.sous')).map(R);
    // légume qui grossit sous la terre (autocollant coupé au sol) : visible seulement sous la ligne de sol
    const sous = [...document.querySelectorAll('#plante .sous')].map(n => { const c = n.querySelector('image').getBoundingClientRect(); return rel(Math.max(c.top, sol)); });
    const pied = document.querySelector('#plante').getBoundingClientRect();
    const items = g.items.filter(it => !it.done && it.node.isConnected).map(it => ({ out: it.out, racine: VEGS[it.v].kind === 'racine', ...R(vis(it.node)) }));
    const herbes = __potager.weeds().filter(w => !w.out).map(w => R(vis(w.node)));
    const s = __potager.slug(), limace = s && !s.gone ? [R(vis(s.node))] : [];
    // fond peint : où tombe sa ligne de sol
    const j = document.querySelector('#jardin'), fs = getComputedStyle(document.querySelector('#fond'));
    let fond = null;
    if (j.classList.contains('peint')) {
      const k = fs.backgroundImage.includes('fond-l') ? 'l' : 'p', [, , solf] = PEINT_TAILLES['fond-' + k];
      const bh = parseFloat(fs.backgroundSize.split(' ')[1]), by = parseFloat(fs.backgroundPosition.split(' ')[1]);
      fond = (j.getBoundingClientRect().top + by + solf * bh) - sol;
    }
    // le hérisson peint : le bas de son corps (les pattes) sur la ligne de sol ; l'arrosoir posé plein à côté du tonneau
    const hc = document.querySelector('#herisson .h-corps image'), her = hc ? R(hc) : null;
    const can = g.parked && !g.filling ? R(vis(document.querySelector('#arrosoir'))) : null;
    return { her, can, phase: g.phase, stage: g.stage, P: [P.x, P.x + P.w], plante, sous, piedB: rel(pied.bottom), piedT: rel(pied.top), items, herbes, limace, fond,
      peint: j.classList.contains('peint'), pieces: document.querySelectorAll('#plante *').length };
  });
  function verify(m, L) {
    const inPlot = a => a.l + (a.r - a.l) / 2 > m.P[0] - 14 && a.l + (a.r - a.l) / 2 < m.P[1] + 14;
    if (m.fond != null) t(Math.abs(m.fond) <= 3, `${L} fond peint : sa ligne de sol sur celle du jeu (${m.fond.toFixed(1)} px)`);
    m.plante.forEach((p, i) => {
      t(p.b > -1.5 && p.b < 2, `${L} plante ${i} posée sur la terre (bas à ${p.b.toFixed(1)} u)`);
      t(inPlot(p), `${L} plante ${i} dans la parcelle`);
    });
    if (m.peint) t(!!m.her, `${L} hérisson peint`);
    if (m.her) t(m.her.b > -.5 && m.her.b < 1.2, `${L} hérisson : les pattes sur le sol (bas à ${m.her.b.toFixed(2)} u)`);
    if (m.can) t(m.can.b > -1.5 && m.can.b < 2, `${L} arrosoir posé à côté du tonneau : sur le sol (bas à ${m.can.b.toFixed(2)} u)`);
    m.sous.forEach((y, i) => t(Math.abs(y) < .5, `${L} légume enterré ${i} : part de la ligne de sol (${y.toFixed(1)} u)`));
    if (m.pieces) t(m.piedB > 0, `${L} le pied plonge dans la terre (bas à ${m.piedB.toFixed(1)} u)`);
    m.items.forEach((it, i) => {
      if (it.out) t(it.b > -1.5 && it.b < 2.5, `${L} récolte ${i} posée : sur la terre (bas à ${it.b.toFixed(1)} u)`);
      else if (it.racine) t(it.t < 0 && it.b > 0, `${L} récolte ${i} accrochée : à cheval sur la ligne de sol (${it.t.toFixed(1)} … ${it.b.toFixed(1)} u)`);
      else t(it.b > m.piedT - 1 && it.t < 1, `${L} fruit ${i} accroché à son pied (${it.t.toFixed(1)} … ${it.b.toFixed(1)} u)`);
      t(inPlot(it), `${L} récolte ${i} au-dessus de sa parcelle`);
    });
    [...m.herbes, ...m.limace].forEach((h, i) => t(h.b > -1.5 && h.b < 6, `${L} herbe/limace ${i} sur la terre (bas à ${h.b.toFixed(1)} u)`));
  }
  const box = (page, i) => page.evaluate(i => { const r = __potager.game.items[i].node.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * .4 }; }, i);

  /* 1. la pousse, stade par stade, avec une rotation au milieu */
  for (const v of VEGS) {
    const size = SIZES[0];
    const { ctx, page, errors } = await open(`v=${v}&s=soleil`, size);
    await page.waitForSelector('.nuage'); await wait(500);
    const c = await page.evaluate(() => { const r = document.querySelector('.nuage').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await page.mouse.move(c.x, c.y); await page.mouse.down(); await page.mouse.move(c.x + 200, c.y, { steps: 8 }); await page.mouse.up();
    for (let st = 1; st <= 3; st++) {
      const ok = await page.waitForFunction(st => __potager.game.stage >= st, st, { timeout: 5000 }).then(() => true, () => false);
      t(ok, `[pousse ${v}] stade ${st} atteint`); if (!ok) break;
      await wait(250);   // fin du « scaleY » de pousse
      if (st === 2) { await page.setViewportSize({ width: size[1], height: size[0] }); await wait(400); }
      verify(await measure(page), `[pousse ${v} stade ${st}${st >= 2 ? ' après rotation' : ''}]`);
    }
    t(!errors.length, `[pousse ${v}] aucune erreur JS ${errors.join(' | ')}`);
    await ctx.close();
  }

  /* 2. la récolte : accrochée, posée, tapes rapides, appui pendant le rebond, rotation, dans chaque format */
  for (const size of SIZES) for (const v of VEGS) {
    const L = `[${size.join('x')} ${v}]`;
    const { ctx, page, errors } = await open(`v=${v}&s=recolte`, size);
    await wait(700);
    const m0 = await measure(page);
    t(m0.peint, `${L} décor peint chargé`);
    verify(m0, `${L} mûr`);
    // arracher / décrocher les deux premiers, les lâcher loin du panier (ils se posent sur la terre)
    for (const i of [0, 1]) {
      const p = await box(page, i), away = { x: p.x - 30, y: p.y - Math.min(140, size[1] * .15) };
      await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(away.x, away.y, { steps: 10 }); await page.mouse.up();
    }
    await wait(700);
    const m1 = await measure(page);
    t(m1.items.filter(i => i.out).length === 2, `${L} deux récoltes sorties`);
    verify(m1, `${L} posées`);
    // tapes rapides sur une récolte posée (avant : elle montait ou s'enfonçait d'un saut à chaque tape)
    for (let k = 0; k < 5; k++) { const p = await box(page, 0); await page.mouse.click(p.x, p.y); await wait(70); }
    // appui pendant son rebond : on la reprend, on la lâche, on rappuie aussitôt
    { const p = await box(page, 1); await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x - 40, p.y - 60, { steps: 5 }); await page.mouse.up();
      await wait(60); const q = await box(page, 1); await page.mouse.move(q.x, q.y); await page.mouse.down(); await wait(40); await page.mouse.up(); }
    await wait(900);
    verify(await measure(page), `${L} après tapes rapides et appui pendant le rebond`);
    // rotation en pleine récolte, puis retour
    await page.setViewportSize({ width: size[1], height: size[0] }); await wait(500);
    verify(await measure(page), `${L} après rotation`);
    await page.setViewportSize({ width: size[0], height: size[1] }); await wait(500);
    verify(await measure(page), `${L} après retour`);
    t(!errors.length, `${L} aucune erreur JS ${errors.join(' | ')}`);
    await ctx.close();
  }

  /* 3. les imprévus : herbes et limace posées sur la terre, avant et après rotation */
  for (const imp of ['desherbe', 'limace']) for (const size of [SIZES[0], other(SIZES[0])]) {
    const L = `[${size.join('x')} ${imp}]`;
    const { ctx, page, errors } = await open(`v=carotte&s=${imp}`, size);
    await wait(1400);
    verify(await measure(page), L);
    await page.setViewportSize({ width: size[1], height: size[0] }); await wait(500);
    verify(await measure(page), `${L} après rotation`);
    t(!errors.length, `${L} aucune erreur JS ${errors.join(' | ')}`);
    await ctx.close();
  }

  /* 4. l'arrosoir plongé dans le tonneau ressort plein et se pose sur le sol, avant et après rotation */
  for (const size of SIZES) {
    const L = `[${size.join('x')} arrosoir]`;
    const { ctx, page, errors } = await open('v=carotte&s=arrose', size);
    await wait(500);
    const a = await page.evaluate(() => { const r = arrosoirEl.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, t: svgPt(107, 27) }; });
    await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.t.x, a.t.y, { steps: 10 }); await page.mouse.up();
    const ok = await page.waitForFunction(() => __potager.game.parked && !__potager.game.filling, null, { timeout: 5000 }).then(() => true, () => false);
    t(ok, `${L} rempli dans le tonneau`);
    await wait(500);
    verify(await measure(page), L);
    await page.setViewportSize({ width: size[1], height: size[0] }); await wait(500);
    verify(await measure(page), `${L} après rotation`);
    t(!errors.length, `${L} aucune erreur JS ${errors.join(' | ')}`);
    await ctx.close();
  }

  await browser.close(); srv.close();
  console.log(`${checks} contrôles, ${bad} en défaut`);
  console.log(bad ? `VERDICT: FAIL (${bad})` : 'VERDICT: OK');
  process.exit(bad ? 1 : 0);
});
