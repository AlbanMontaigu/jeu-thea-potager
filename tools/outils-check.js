// Outils toujours à leur place (bug « outils en l'air », 13/12/2026 : pelle et sachet restés au-dessus de la parcelle).
// Au doigt (événements tactiles CDP, plusieurs doigts) : gestes tolérants puis partie suivante, gestes coupés (touchcancel),
// deuxième doigt, tapes rapides, lâcher pendant l'animation, barre d'adresse (hauteur qui change) pendant le geste, rotation.
// Au repos, chaque outil est dans sa case (l'arrosoir plein peut être posé à côté du tonneau), jamais deux outils l'un sur
// l'autre ; un outil hors de son étape ne bouge pas quand on le tire.
// node tools/outils-check.js [--size 412x915] [--rounds 3]   (| tail -20)   Dernière ligne : VERDICT: OK|FAIL
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const CHROME = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p));
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const SIZES = arg('--size', '412x915,412x780,360x740,800x1280,1280x800').split(',').map(s => s.split('x').map(Number));
const ROUNDS = +arg('--rounds', 2);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wav': 'audio/wav', '.png': 'image/png', '.webp': 'image/webp' };

let bad = 0, checks = 0;
const t = (ok, msg) => { checks++; if (!ok) { bad++; console.log('FAIL ' + msg); } else if (process.env.VERBOSE) console.log('ok   ' + msg); };
const wait = ms => new Promise(r => setTimeout(r, ms));

const srv = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
}).listen(0, async () => {
  const url = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });

  for (const [w, h] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => { localStorage.setItem('thea-potager-facile', '0'); });
    await page.goto(url + '#v=radis');
    await page.waitForFunction(() => window.__potager);
    await page.evaluate(() => { gsap.globalTimeline.timeScale(3); });
    await wait(700);
    const cdp = await ctx.newCDPSession(page);
    const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((q, i) => ({ x: q.x, y: q.y, id: q.id ?? i })) });
    const ctr = sel => page.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
    const pt = (x, y) => page.evaluate(([x, y]) => svgPt(x, y), [x, y]);
    const phase = () => page.evaluate(() => __potager.game.phase);
    async function slide(from, to, { steps = 10, id = 0, end = 'end', mid } = {}) {
      await touch('touchStart', [{ ...from, id }]);
      for (let k = 1; k <= steps; k++) {
        await touch('touchMove', [{ x: from.x + (to.x - from.x) * k / steps, y: from.y + (to.y - from.y) * k / steps, id }]);
        if (mid && k === Math.round(steps / 2)) await mid();
      }
      if (end === 'end') await touch('touchEnd', []);
      if (end === 'cancel') await touch('touchCancel', []);
    }
    const tap = async p => { await touch('touchStart', [p]); await touch('touchEnd', []); };
    const P = await pt(62, 47);   // au-dessus de la parcelle (lâcher tolérant)

    // l'état au repos : chaque outil dans sa case (ou l'arrosoir posé plein à côté du tonneau), rien l'un sur l'autre
    async function atRest(L) {
      await wait(1100);
      const s = await page.evaluate(() => {
        const tools = ['pelle', 'sachet', 'arrosoir'].map(id => {
          const n = document.getElementById(id), r = n.getBoundingClientRect(), c = n.parentElement.getBoundingClientRect();
          return { id, x: gsap.getProperty(n, 'x'), y: gsap.getProperty(n, 'y'), rot: gsap.getProperty(n, 'rotation'), sc: gsap.getProperty(n, 'scale'),
            r: { l: r.left, t: r.top, r: r.right, b: r.bottom }, inCase: r.left >= c.left - 2 && r.right <= c.right + 2 && r.top >= c.top - 2 && r.bottom <= c.bottom + 2 };
        });
        const g = __potager.game, pk = parkPose(), a = document.getElementById('arrosoir');
        const parkedOk = g.parked && Math.abs(gsap.getProperty(a, 'x') - pk.x) < 3 && Math.abs(gsap.getProperty(a, 'y') - pk.y) < 3 && Math.abs(gsap.getProperty(a, 'scale') - pk.scale) < .03;
        return { tools, parkedOk, filling: g.filling, phase: g.phase };
      });
      for (const o of s.tools) {
        const home = Math.abs(o.x) < 1.5 && Math.abs(o.y) < 1.5 && Math.abs(o.rot) < 2 && Math.abs(o.sc - 1) < .03 && o.inCase;
        const ok = home || (o.id === 'arrosoir' && (s.parkedOk || s.filling));
        t(ok, `${w}x${h} ${L} : ${o.id} à sa place (x ${o.x.toFixed(0)}, y ${o.y.toFixed(0)}, rot ${o.rot.toFixed(0)}, échelle ${o.sc.toFixed(2)}, phase ${s.phase})`);
      }
      for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
        const a = s.tools[i].r, b = s.tools[j].r, ix = Math.min(a.r, b.r) - Math.max(a.l, b.l), iy = Math.min(a.b, b.b) - Math.max(a.t, b.t);
        t(!(ix > 2 && iy > 2), `${w}x${h} ${L} : ${s.tools[i].id} et ${s.tools[j].id} pas l'un sur l'autre`);
      }
    }

    for (let round = 1; round <= ROUNDS; round++) {
      const R = `partie ${round}`;
      // 1. outil hors de son étape : on tire le sachet pendant « creuser » → il ne bouge pas, le hérisson dit non
      const refus0 = await page.evaluate(() => __potager.game.refus), s0 = await ctr('#sachet');
      let moved = 0;
      await slide(s0, P, { mid: async () => { moved = await page.evaluate(() => Math.hypot(gsap.getProperty('#sachet', 'x'), gsap.getProperty('#sachet', 'y'))); } });
      t(moved < 2, `${w}x${h} ${R} : sachet tiré pendant « creuser » : il ne bouge pas (${moved.toFixed(0)} px)`);
      t(await page.evaluate(r => __potager.game.refus > r, refus0), `${w}x${h} ${R} : sachet hors étape : « non »`);
      // 2. pelle : geste coupé (touchcancel) au milieu, puis deuxième doigt sur le sachet pendant qu'on tient la pelle
      await slide(await ctr('#pelle'), P, { end: 'cancel' });
      await atRest(`${R} pelle coupée (touchcancel)`);
      const pe = await ctr('#pelle'), sa = await ctr('#sachet');
      await touch('touchStart', [{ ...pe, id: 0 }]);
      for (let k = 1; k <= 6; k++) await touch('touchMove', [{ x: pe.x, y: pe.y - k * 25, id: 0 }]);
      const held = { x: pe.x, y: pe.y - 150, id: 0 };
      await touch('touchStart', [held, { ...sa, id: 1 }]);
      for (let k = 1; k <= 6; k++) await touch('touchMove', [held, { x: sa.x + k * 10, y: sa.y - k * 25, id: 1 }]);
      await touch('touchEnd', [held]); await touch('touchEnd', []);
      await atRest(`${R} deux doigts (pelle + sachet)`);
      // 3. tapes rapides sur tous les outils, puis barre d'adresse (hauteur) pendant le glisser de la pelle
      for (let k = 0; k < 4; k++) for (const sel of ['#pelle', '#sachet', '#arrosoir']) await tap(await ctr(sel));
      await atRest(`${R} tapes rapides`);
      await slide(await ctr('#pelle'), await pt(20, 30), { mid: () => page.setViewportSize({ width: w, height: h - 60 }) });
      await page.setViewportSize({ width: w, height: h });
      await atRest(`${R} barre d'adresse pendant le geste`);
      // 4. pelle posée sur la parcelle (tolérant) jusqu'au trou fini, avec un appui pendant la pelletée et un resize
      for (let k = 0; k < 8 && await phase() === 'creuse'; k++) {
        await slide(await ctr('#pelle'), await pt(62, 47), { steps: 6 });
        if (k === 1) await tap(await ctr('#pelle'));                       // appui pendant la pelletée
        if (k === 2) { await page.setViewportSize({ width: w, height: h - 50 }); await wait(80); await page.setViewportSize({ width: w, height: h }); }
        await wait(250);
      }
      t(await page.evaluate(() => __potager.game.phase === 'seme'), `${w}x${h} ${R} : trou creusé à la pelle posée`);
      await atRest(`${R} après creuser`);
      // 5. sachet lâché au-dessus (il finit de verser), et la partie change pendant qu'il verse (cas de la capture d'Alban)
      await slide(await ctr('#sachet'), await pt(62, 30), { steps: 6 });
      await wait(150);
      if (round % 2) await page.evaluate(() => __potager.startRound());
      else { await page.evaluate(() => __potager.skipTo('rebouche')); await page.evaluate(() => __potager.startRound()); }
      await atRest(`${R} partie suivante pendant que le sachet verse`);
      // 6. rotation (portrait ↔ paysage) puis retour, au repos
      await page.setViewportSize({ width: h, height: w }); await wait(200); await page.setViewportSize({ width: w, height: h });
      await atRest(`${R} rotation`);
    }
    // 7. arrosoir : plongé dans le tonneau puis partie suivante : il reste posé plein à côté, ou rentre
    await slide(await ctr('#arrosoir'), await page.evaluate(() => { const T = SPOTS.tonneau; return svgPt(T.x + T.w / 2, T.bord - 3); }), { steps: 8 });
    await page.waitForFunction(() => __potager.game.parked, null, { timeout: 8000 }).catch(() => {});
    await atRest('arrosoir rempli, posé');
    await page.evaluate(() => __potager.startRound());
    await atRest('arrosoir posé, partie suivante');
    t(!errors.length, `${w}x${h} pas d'erreur JS ${errors.join(' | ')}`);
    await ctx.close();
  }
  await browser.close(); srv.close();
  console.log(`${checks} contrôles, ${bad} en défaut`);
  console.log('VERDICT: ' + (bad ? 'FAIL' : 'OK'));
  process.exit(bad ? 1 : 0);
});
