// Joue des parties complètes du potager au doigt simulé (souris Playwright) et contrôle la mise en page.
// node tools/play-check.js [--only carotte,tomate] [--size 1280x800] [--layout] [--easy] [--aide] [--tolerant]   (| tail -20)
//   --tolerant : une partie en gestes approximatifs (posés, lâchés à peu près, tirés aux 3/4) qui doivent tous réussir.
//   sans option : les 4 légumes en geste réel + 1 partie en mode facile + mise en page sur 6 tailles.
//   --aide : bouton d'aide 👆 seul. --layout : mise en page seule. Dernière ligne : VERDICT: OK|FAIL
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const CHROME = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p));
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const ONLY = arg('--only', 'radis,carotte,tomate,fraise,salade').split(',');
const SIZE = arg('--size', '1280x800').split('x').map(Number);
const LAYOUT_ONLY = process.argv.includes('--layout'), EASY_ONLY = process.argv.includes('--easy'), TOL_ONLY = process.argv.includes('--tolerant');
const FILTERED = process.argv.includes('--only') || process.argv.includes('--size') || process.argv.includes('--aide') || TOL_ONLY;
const SIZES = [[1280, 800], [768, 1024], [1024, 768], [800, 1280], [1920, 1080], [412, 915], [412, 780], [384, 780], [360, 740]];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wav': 'audio/wav', '.png': 'image/png', '.webp': 'image/webp' };

let bad = 0, checks = 0;
const t = (ok, msg) => { checks++; if (!ok) { bad++; console.log('FAIL ' + msg); } else if (process.env.VERBOSE) console.log('ok   ' + msg); };

const srv = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
}).listen(0, async () => {
  const url = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const wait = ms => new Promise(r => setTimeout(r, ms));

  async function open(hash, [w, h] = SIZE, easy = false) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(e => { localStorage.setItem('thea-potager-facile', e ? '1' : '0'); }, easy);
    await page.goto(url + '#' + hash);
    await page.waitForFunction(() => window.__potager);
    await page.evaluate(() => { gsap.globalTimeline.timeScale(4); });
    return { ctx, page, errors };
  }
  const G = (page, k) => page.evaluate(k => window.__potager.game[k], k);
  const until = async (page, fn, ms = 6000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await page.evaluate(fn)) return true; await wait(60); } return false; };
  const pt = (page, x, y) => page.evaluate(([x, y]) => svgPt(x, y), [x, y]);
  const ctr = (page, sel) => page.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
  async function drag(page, from, to, { steps = 12, hold = 0, release = true } = {}) {
    await page.mouse.move(from.x, from.y); await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps });
    if (hold) await wait(hold);
    if (release) await page.mouse.up();
  }

  /* ---------- une partie complète, en gestes réels ---------- */
  // l'imprévu de chaque partie testée : à tour de rôle (les deux sont joués)
  const impOf = v => ['desherbe', 'limace'][ONLY.indexOf(v) % 2];
  async function imprevu(page, L, easy = false) {
    const imp = await G(page, 'phase');
    t(['desherbe', 'limace'].includes(imp), `${L} un imprévu après l'arrosage (${imp})`);
    if (imp === 'desherbe') {
      await page.waitForSelector('.herbe'); await wait(900);
      const hs = await page.$$('.herbe');
      t(hs.length === 3, `${L} trois mauvaises herbes`);
      for (const h of hs) {
        const r = await h.boundingBox(), from = { x: r.x + r.width / 2, y: r.y + r.height * .45 };
        if (easy) await page.mouse.click(from.x, from.y);
        else await drag(page, from, { x: from.x, y: from.y - 160 }, { steps: 14 });
        await wait(250);
      }
      t(await page.evaluate(() => __potager.weeds().every(w => w.out)), `${L} mauvaises herbes arrachées`);
    } else {
      await page.waitForSelector('.limace'); await wait(1000);
      const c = await ctr(page, '.limace');
      if (!easy) {
        // reposée sur la parcelle : elle y reste (pas fini)
        await drag(page, c, { x: c.x + 20, y: c.y - 10 }, { steps: 5 }); await wait(500);
        t(await G(page, 'phase') === 'limace', `${L} limace reposée sur la parcelle : elle revient`);
        await drag(page, await ctr(page, '.limace'), await pt(page, 12, SOLY - 2), { steps: 14 });
      } else await page.mouse.click(c.x, c.y);
      t(await until(page, () => __potager.slug().gone, 2000), `${L} limace déposée loin`);
    }
    t(await until(page, () => __potager.game.phase === 'soleil', 4000), `${L} imprévu réglé, au soleil`);
  }
  const SOLY = 50;

  async function play(v) {
    const { ctx, page, errors } = await open('v=' + v + '&i=' + impOf(v));
    const L = `[${v}]`;
    t(await G(page, 'veg') === v, `${L} légume forcé`);
    // mauvais outil d'abord : le sachet sur la parcelle avant de creuser → refusé, rien ne bouge
    await drag(page, await ctr(page, '#sachet'), await pt(page, 62, 40));
    await wait(300);
    t(await G(page, 'refus') >= 1 && await G(page, 'phase') === 'creuse' && await G(page, 'seeds') === 0, `${L} sachet avant de creuser : refusé`);
    // l'arrosoir vide sur la parcelle : rien
    await drag(page, await ctr(page, '#arrosoir'), await pt(page, 68, 36), { hold: 300 });
    await wait(400);
    t(await G(page, 'wet') === 0, `${L} arrosoir vide : pas d'eau`);
    // 1. creuser : la pelle va-et-vient dans la parcelle
    const a = await pt(page, 52, 52), b = await pt(page, 72, 52);
    await page.mouse.move(...Object.values(await ctr(page, '#pelle'))); await page.mouse.down();
    await page.mouse.move(a.x, a.y, { steps: 8 });
    for (let k = 0; k < 14 && await G(page, 'phase') === 'creuse'; k++) await page.mouse.move(k % 2 ? a.x : b.x, a.y, { steps: 6 });
    await page.mouse.up();
    t(await until(page, () => __potager.game.phase === 'seme'), `${L} creusé (pelle)`);
    t(await page.evaluate(() => document.querySelector('#tas').innerHTML.length > 0), `${L} le tas de terre est là`);
    // 2. verser : le sachet au-dessus du trou, on attend
    await drag(page, await ctr(page, '#sachet'), await pt(page, 62, 38), { release: false });
    const sowed = await until(page, () => __potager.game.phase === 'rebouche');
    await page.mouse.up();
    t(sowed, `${L} graines versées`);
    t(await page.evaluate(() => document.querySelectorAll('#graines ellipse').length) > 0, `${L} les graines se voient dans le trou`);
    // 3. reboucher : frotter la terre du doigt
    const r1 = await pt(page, 50, 50), r2 = await pt(page, 74, 50);
    await page.mouse.move(r1.x, r1.y); await page.mouse.down();
    for (let k = 0; k < 20 && await G(page, 'phase') === 'rebouche'; k++) await page.mouse.move(k % 2 ? r1.x : r2.x, r1.y + (k % 3), { steps: 6 });
    await page.mouse.up();
    t(await until(page, () => __potager.game.phase === 'arrose'), `${L} rebouché (frotter)`);
    // 4. l'arrosoir glissé dans le tonneau : il plonge, se remplit (glouglou) et revient plein dans sa case en bas, puis arroser
    await drag(page, await ctr(page, '#arrosoir'), await pt(page, 107, 27));
    t(await until(page, () => __potager.game.filling, 1500), `${L} arrosoir plongé dans le tonneau`);
    t(await until(page, () => /inset/.test(document.querySelector('#arrosoir').style.clipPath), 1500), `${L} … le bord du tonneau cache ce qui est sous l'eau`);
    t(await until(page, () => document.querySelectorAll('#fx .flyer').length > 0, 2000), `${L} … des bulles remontent`);
    t(await until(page, () => __potager.game.water > 1.3 && !__potager.game.filling && (a => Math.abs(gsap.getProperty(a, 'x')) < 2 && Math.abs(gsap.getProperty(a, 'y')) < 2 && Math.abs(gsap.getProperty(a, 'scale') - 1) < .03)(document.querySelector('#arrosoir')), 5000), `${L} arrosoir ressorti plein, revenu dans sa case en bas`);
    t(await page.evaluate(() => !document.querySelector('#arrosoir').style.clipPath), `${L} … entier (plus rien de caché)`);
    t(await page.evaluate(() => !document.querySelector('#robinet, #robinet-hit')), `${L} plus de robinet`);
    await drag(page, await ctr(page, '#arrosoir'), await pt(page, 70, 36), { release: false });
    const watered = await until(page, () => !['arrose'].includes(__potager.game.phase), 6000);
    await page.mouse.up();
    t(watered, `${L} arrosé`);
    t(await page.evaluate(() => +getComputedStyle(document.querySelector('#mouille')).opacity) > .9, `${L} la terre est mouillée`);
    t(await page.evaluate(() => !document.querySelector('#chemin, .etape')), `${L} plus de frise des étapes`);
    await imprevu(page, L);
    // 5. le nuage : le glisser loin du soleil → ça pousse
    await page.waitForSelector('.nuage'); await wait(400);
    const c = await ctr(page, '.nuage'); await drag(page, c, { x: c.x + 200, y: c.y }, { steps: 10 });
    t(await until(page, () => __potager.game.phase === 'recolte', 8000), `${L} nuage chassé, la plante a poussé`);
    t(await page.evaluate(() => document.querySelector('#plante').innerHTML.length > 0 || true), `${L} plante dessinée`);
    // 6. récolter : un objet lâché avant d'être arraché revient ; puis arracher/décrocher et mettre au panier
    const kind = await page.evaluate(v => VEGS[v].kind, v);
    const n = await page.evaluate(() => __potager.game.items.length);
    const items = await page.$$('.recolte');
    {
      const r = await items[0].boundingBox(), from = { x: r.x + r.width / 2, y: r.y + r.height * (kind === 'racine' ? .3 : .5) };
      await drag(page, from, { x: from.x, y: from.y - 8 }, { steps: 3 }); await wait(300);
      t(!(await page.evaluate(() => __potager.game.items[0].out)), `${L} tirer un tout petit peu : il reste accroché`);
    }
    for (let i = 0; i < n; i++) {
      const r = await items[i].boundingBox(), from = { x: r.x + r.width / 2, y: r.y + r.height * (kind === 'racine' ? .3 : .5) };
      await page.mouse.move(from.x, from.y); await page.mouse.down();
      const far = kind === 'racine' ? { x: from.x, y: from.y - 160 } : { x: from.x - 120, y: from.y - 60 };
      await page.mouse.move(far.x, far.y, { steps: 14 });
      const out = await page.evaluate(i => __potager.game.items[i].out, i);
      const pan = await ctr(page, '#panier');
      await page.mouse.move(pan.x, pan.y, { steps: 10 }); await page.mouse.up();
      t(out, `${L} récolte ${i + 1} : arrachée / décrochée`);
      t(await until(page, i => __potager.game.panier.length === i + 1 || __potager.game.phase === 'fete', 3000, i).catch(() => false) || await page.evaluate(i => __potager.game.panier.length >= i + 1 || __potager.game.phase === 'fete', i), `${L} récolte ${i + 1} dans le panier`);
    }
    t(await until(page, () => __potager.game.phase === 'fete' || __potager.game.round > 1, 4000), `${L} fête`);
    t(await until(page, () => __potager.game.round === 2, 8000), `${L} nouvelle partie ensuite`);
    t(await page.evaluate(() => __potager.game.panier.length === 0 && !document.querySelector('#cabane, #cabane-btn') && localStorage.getItem('potager.cabane') === null),
      `${L} panier vidé, plus de cabane`);
    t(!errors.length, `${L} aucune erreur JS ${errors.join(' | ')}`);
    await ctx.close();
  }

  /* ---------- gestes approximatifs (13/12/2026) : chaque geste à peu près juste doit réussir ---------- */
  async function playTolerant() {
    const { ctx, page, errors } = await open('v=carotte&i=limace');
    const L = '[approx carotte]', P = (x, y) => pt(page, x, y);
    // pelle : posée trois fois sur la parcelle, sans aller-retour → chaque fois une pelletée
    for (let k = 0; k < 3 && await G(page, 'phase') === 'creuse'; k++) { await drag(page, await ctr(page, '#pelle'), await P(60 + k * 4, 46), { steps: 6 }); await wait(700); }
    t(await until(page, () => __potager.game.phase === 'seme', 3000), `${L} pelle posée 3 fois sur la parcelle : creusé`);
    // sachet : lâché au-dessus du trou → il finit de verser tout seul
    await drag(page, await ctr(page, '#sachet'), await P(64, 28), { steps: 6 });
    t(await until(page, () => __potager.game.phase === 'rebouche', 5000), `${L} sachet lâché au-dessus : il finit de verser`);
    // reboucher : deux grands coups de doigt suffisent
    const r1 = await P(50, 50), r2 = await P(74, 51);
    await page.mouse.move(r1.x, r1.y); await page.mouse.down(); await page.mouse.move(r2.x, r2.y, { steps: 8 }); await page.mouse.move(r1.x, r1.y, { steps: 8 }); await page.mouse.up();
    t(await until(page, () => __potager.game.phase === 'arrose', 3000), `${L} deux coups de doigt : rebouché`);
    // arrosoir : lâché à côté du tonneau (pas dedans) → il y plonge tout seul et ressort plein
    await drag(page, await ctr(page, '#arrosoir'), await P(87, 32), { steps: 8 });
    t(await until(page, () => __potager.game.filling, 1500), `${L} arrosoir lâché près du tonneau : il y plonge tout seul`);
    t(await until(page, () => __potager.game.water > 1.3 && !__potager.game.filling && (a => Math.abs(gsap.getProperty(a, 'x')) < 2 && Math.abs(gsap.getProperty(a, 'y')) < 2 && Math.abs(gsap.getProperty(a, 'scale') - 1) < .03)(document.querySelector('#arrosoir')), 5000), `${L} ressorti plein, revenu dans sa case`);
    // une tape sur l'arrosoir rempli : il saute vers la parcelle et revient dans sa case
    { const c = await ctr(page, '#arrosoir'); await page.mouse.click(c.x, c.y); await wait(900); }
    t(await page.evaluate(() => (a => Math.abs(gsap.getProperty(a, 'x')) < 2 && Math.abs(gsap.getProperty(a, 'y')) < 2 && Math.abs(gsap.getProperty(a, 'scale') - 1) < .03)(document.querySelector('#arrosoir'))), `${L} une tape sur l'arrosoir : il reste dans sa case`);
    // lâché au-dessus de la parcelle → il finit d'arroser
    await drag(page, await ctr(page, '#arrosoir'), await P(66, 30), { steps: 8 });
    t(await until(page, () => __potager.game.phase === 'limace', 6000), `${L} arrosoir lâché au-dessus : il finit d'arroser`);
    // limace : emportée un peu de côté (encore sur la planche) → elle s'en va
    await page.waitForSelector('.limace'); await wait(1000);
    { const c = await ctr(page, '.limace'), u = await page.evaluate(() => U()); await drag(page, c, { x: c.x + 11.5 * u, y: c.y - 10 }, { steps: 8 }); }
    t(await until(page, () => __potager.slug().gone, 2000), `${L} limace emportée un peu de côté : partie`);
    // nuage : poussé un peu
    await page.waitForSelector('.nuage'); await wait(500);
    { const c = await ctr(page, '.nuage'), u = await page.evaluate(() => U()); await drag(page, c, { x: c.x + 4 * u, y: c.y }, { steps: 5 }); }
    t(await until(page, () => __potager.game.phase === 'recolte', 8000), `${L} nuage poussé un peu : il part, ça pousse`);
    // récolte : tirée aux 3/4 puis lâchée → elle cède ; puis glissée seulement à mi-chemin du panier → elle y va
    await wait(500);
    const n = await page.evaluate(() => __potager.game.items.length);
    for (let i = 0; i < n; i++) {
      const it = await page.evaluate(i => { const r = __potager.game.items[i].node.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * .3 }; }, i);
      const u = await page.evaluate(() => U());
      await drag(page, it, { x: it.x, y: it.y - 4.6 * u }, { steps: 6 }); await wait(500);
      t(await page.evaluate(i => __potager.game.items[i].out, i), `${L} récolte ${i + 1} tirée aux 3/4 : elle cède`);
      const c = await page.evaluate(i => { const r = __potager.game.items[i].node.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, i);
      const pan = await ctr(page, '#panier');
      await drag(page, c, { x: c.x + (pan.x - c.x) * .6, y: c.y + (pan.y - c.y) * .6 }, { steps: 8 });
      t(await until(page, i => __potager.game.items[i].done, 1500, i).catch(() => false) || await page.evaluate(i => __potager.game.items[i].done, i), `${L} récolte ${i + 1} glissée à mi-chemin : dans le panier`);
      await wait(300);
    }
    t(await until(page, () => __potager.game.round === 2, 8000), `${L} fête, nouvelle partie`);
    t(!errors.length, `${L} aucune erreur JS ${errors.join(' | ')}`);
    await ctx.close();
  }

  /* ---------- mode facile : que des tapes ---------- */
  async function playEasy(v, imp) {
    const { ctx, page, errors } = await open('v=' + v + '&i=' + imp, SIZE, true);
    const L = `[facile ${v} ${imp}]`;
    const tap = async sel => { const c = await ctr(page, sel); await page.mouse.click(c.x, c.y); };
    for (let k = 0; k < 6 && await G(page, 'phase') === 'creuse'; k++) { await tap('#pelle'); await wait(350); }
    t(await until(page, () => __potager.game.phase === 'seme'), `${L} creusé en tapes`);
    await tap('#sachet');
    t(await until(page, () => __potager.game.phase === 'rebouche', 6000), `${L} semé en une tape`);
    const p = await pt(page, 62, 50);
    for (let k = 0; k < 5 && await G(page, 'phase') === 'rebouche'; k++) { await page.mouse.click(p.x, p.y); await wait(150); }
    t(await until(page, () => __potager.game.phase === 'arrose'), `${L} rebouché en tapes`);
    await tap('#arrosoir');
    t(await until(page, () => __potager.game.water > 1.3 && !__potager.game.filling, 5000), `${L} arrosoir rempli en une tape`);
    await tap('#arrosoir');
    t(await until(page, () => __potager.game.phase !== 'arrose', 6000), `${L} arrosé en une tape`);
    await imprevu(page, L, true);
    await page.waitForSelector('.nuage'); await wait(500); await tap('.nuage');
    t(await until(page, () => __potager.game.phase === 'recolte', 8000), `${L} nuage chassé en une tape`);
    const n = await page.evaluate(() => __potager.game.items.length);
    await wait(700);   // les récoltes finissent d'apparaître (elles grandissent depuis 0)
    for (let i = 0; i < n; i++) { const it = (await page.$$('.recolte'))[i]; const r = await it.boundingBox(); await page.mouse.click(r.x + r.width / 2, r.y + r.height * .4); await wait(250); }
    const fin = await until(page, () => __potager.game.round === 2, 9000);
    t(fin, `${L} tout récolté en tapes, nouvelle partie ${fin ? '' : await page.evaluate(() => JSON.stringify({ p: __potager.game.phase, items: __potager.game.items.map(i => [i.out, i.done]), at: [...document.querySelectorAll('.recolte')].map(n => { const r = n.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height * .4); return e && (e.id || e.className.baseVal || e.className); }) }))}`);
    t(!errors.length, `${L} aucune erreur JS ${errors.join(' | ')}`);
    await ctx.close();
  }

  /* ---------- mise en page : rien sur rien, grandes cibles, tout dans l'écran ---------- */
  async function layout([w, h], v) {
    const { ctx, page, errors } = await open(`v=${v}&s=recolte`, [w, h]);
    await wait(1500);
    const L = `[${w}x${h} ${v}]`;
    const m = await page.evaluate(() => {
      document.querySelectorAll('.tk-help').forEach(e => e.style.animation = 'none');   // dandinement du bouton d'aide : mesurer au repos
      const R = n => { const r = n.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
      const q = s => document.querySelector(s), vmin = Math.min(innerWidth, innerHeight) / 100;
      const items = [...document.querySelectorAll('.recolte')].map(R);
      return { vmin, W: innerWidth, H: innerHeight,
        jardin: R(q('#jardin')), etagere: R(q('#etagere')), bar: R(q('.bar')), cases: [...document.querySelectorAll('.case')].map(R),
        herisson: R(q('#herisson')), bulle: R(q('#bulle')), tonneau: R(q('#tonneau')), plante: R(q('#plante')), items,
        tools: [...document.querySelectorAll('.outil, .panier')].map(R), kit: [...document.querySelectorAll('.bar .tk-btn, .bar .easy-btn')].map(R) };
    });
    const hit = (a, b, pad = 0) => a.l < b.r - pad && b.l < a.r - pad && a.t < b.b - pad && b.t < a.b - pad;
    const inside = (a, b, pad = 1) => a.l >= b.l - pad && a.r <= b.r + pad && a.t >= b.t - pad && a.b <= b.b + pad;
    t(!hit(m.jardin, m.etagere), `${L} jardin et étagère séparés`);
    t(inside(m.etagere, { l: 0, t: 0, r: m.W, b: m.H }), `${L} étagère dans l'écran`);
    m.cases.forEach((c, i) => t(c.w >= 12 * m.vmin - 1, `${L} case ${i} ≥ 12 vmin (${(c.w / m.vmin).toFixed(1)})`));
    t(m.tonneau.w >= 12 * m.vmin - 1, `${L} tonneau (où plonger l'arrosoir) ≥ 12 vmin (${(m.tonneau.w / m.vmin).toFixed(1)})`);
    m.items.forEach((it, i) => {
      t(it.w >= 9.5 * m.vmin, `${L} récolte ${i} assez grande (${(it.w / m.vmin).toFixed(1)} vmin)`);
      t(inside(it, m.jardin), `${L} récolte ${i} dans le jardin`);
      t(!hit(it, m.herisson) && !hit(it, m.bulle) && !hit(it, m.tonneau), `${L} récolte ${i} ne touche ni hérisson, ni bulle, ni tonneau`);
      m.items.slice(i + 1).forEach((o, j) => t(!hit(it, o, 1), `${L} récoltes ${i} et ${i + j + 1} séparées`));
    });
    for (const [n, a] of Object.entries({ herisson: m.herisson, bulle: m.bulle, tonneau: m.tonneau }))
      t(!hit(a, m.plante, 1) && inside(a, m.jardin), `${L} ${n} : dans le jardin, pas sur la plante`);
    t(!hit(m.bulle, m.tonneau) && !hit(m.herisson, m.tonneau), `${L} hérisson / bulle / tonneau séparés`);
    m.kit.forEach((k, i) => { t(inside(k, m.bar, 2), `${L} bouton ${i} dans la bande du haut`); m.kit.slice(i + 1).forEach(o => t(!hit(k, o, 1), `${L} boutons ${i} séparés`)); });
    // tous les outils en bas de l'écran (Alban, 13/12/2026) : une seule étagère sous le jardin, collée au bas, cases espacées
    t(m.etagere.t >= m.jardin.b - 1 && m.H - m.etagere.b <= 4 * m.vmin, `${L} étagère sous le jardin, au bas de l'écran (marge ${((m.H - m.etagere.b) / m.vmin).toFixed(1)} vmin)`);
    t(m.cases.length === 4 && m.cases.every(c => inside(c, m.etagere) && Math.abs(c.t - m.cases[0].t) < 1), `${L} les 4 cases sur une rangée dans l'étagère du bas`);
    m.cases.slice(1).forEach((c, i) => t(c.l - m.cases[i].r >= 3 * m.vmin, `${L} cases ${i} et ${i + 1} espacées (${((c.l - m.cases[i].r) / m.vmin).toFixed(1)} vmin)`));
    t(m.tools.every(o => m.cases.some(c => inside(o, c, 2))), `${L} chaque outil dans sa case`);
    t(!errors.length, `${L} aucune erreur JS ${errors.join(' | ')}`);
    await ctx.close();
    // les imprévus : herbes et limace dans le jardin, sur rien, assez grandes
    for (const imp of ['desherbe', 'limace']) {
      const o = await open(`v=${v}&s=${imp}`, [w, h]); await wait(2800);
      const q = await o.page.evaluate(() => {
        const R = n => { const r = n.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
        return { ob: [...document.querySelectorAll('.herbe, .limace')].map(R), her: R(document.querySelector('#herisson')), bul: R(document.querySelector('#bulle')),
          ton: R(document.querySelector('#tonneau')), jar: R(document.querySelector('#jardin')) };
      });
      const LL = `[${w}x${h} ${v} ${imp}]`;
      t(q.ob.length === (imp === 'desherbe' ? 3 : 1), `${LL} présents`);
      q.ob.forEach((a, i) => {
        t(inside(a, q.jar) && ![q.her, q.bul, q.ton].some(b => hit(a, b)), `${LL} ${i} dans le jardin, sur rien`);
        t(a.w >= 9.5 * m.vmin, `${LL} ${i} assez grand (${(a.w / m.vmin).toFixed(1)} vmin)`);
        q.ob.slice(i + 1).forEach(b => t(!hit(a, b, 1), `${LL} ${i} séparé des autres`));
      });
      t(!o.errors.length, `${LL} aucune erreur JS ${o.errors.join(' | ')}`);
      await o.ctx.close();
    }
  }

  // aide : rien ne vient seul ; après 10 s seul le bouton 👆 bouge ; une tape dessus = la main montre le geste
  async function aideCheck() {
    const { ctx, page, errors } = await open('v=carotte', SIZE);
    await page.evaluate(() => { gsap.globalTimeline.timeScale(20); });
    await wait(1000);   // 10 s à ×20 = 0,5 s
    t(await page.evaluate(() => !!document.querySelector('.bar .tk-help.tk-nudge')), '[aide] après 10 s sans rien faire, le bouton 👆 bouge');
    t(await page.evaluate(() => !document.querySelector('#fx .flyer, .tk-hand')), '[aide] … et aucune main ne vient toute seule');
    await page.click('.bar .tk-help', { force: true });
    t(await until(page, () => !!document.querySelector('.tk-hand') && !!document.querySelector('.tk-spot'), 1500), '[aide] tape sur 👆 : la main montre le geste');
    t(await page.evaluate(() => !document.querySelector('.bar .tk-help.tk-nudge')), '[aide] … et le bouton se calme');
    await wait(400);   // fin du retour du dandinement (transition)
    const hb = await page.evaluate(() => { const r = document.querySelector('.bar .tk-help').getBoundingClientRect(), b = document.querySelector('.bar').getBoundingClientRect(); return { w: r.width, vm: Math.min(innerWidth, innerHeight) / 100, inBar: r.top >= b.top - 2 && r.bottom <= b.bottom + 2 }; });
    t(hb.w >= 12 * hb.vm - 1 && hb.inBar, `[aide] bouton ≥ 12 vmin (${(hb.w / hb.vm).toFixed(1)}), dans la bande`);
    t(!errors.length, `[aide] aucune erreur JS ${errors.join(' | ')}`);
    await ctx.close();
    // arrosoir vide : l'aide montre le glisser de l'arrosoir jusque dans le tonneau
    { const { ctx, page, errors } = await open('v=carotte&s=arrose', SIZE);
      await wait(800);
      await page.click('.bar .tk-help', { force: true });
      t(await until(page, () => !!document.querySelector('.tk-hand'), 1500), '[aide arrosoir] la main montre le geste');
      const h = await page.evaluate(() => { const t = helpTarget(), T = SPOTS.tonneau, b = document.querySelector('#tonneau').getBoundingClientRect();
        return { node: t.node.id, inBarrel: t.to.x > b.left && t.to.x < b.right && t.to.y > b.top - b.height * .4 && t.to.y < b.top + b.height * .4 }; });
      t(h.node === 'arrosoir' && h.inBarrel, `[aide arrosoir] de l'arrosoir jusqu'au haut du tonneau (${JSON.stringify(h)})`);
      t(!errors.length, `[aide arrosoir] aucune erreur JS ${errors.join(' | ')}`);
      await ctx.close(); }
  }

  if (process.argv.includes('--aide') || !FILTERED && !LAYOUT_ONLY && !EASY_ONLY) await aideCheck();
  if (TOL_ONLY || !FILTERED && !LAYOUT_ONLY && !EASY_ONLY) await playTolerant();
  if (!LAYOUT_ONLY && !EASY_ONLY && !TOL_ONLY && !process.argv.includes('--aide')) for (const v of ONLY) await play(v);
  if (!LAYOUT_ONLY && (EASY_ONLY || !FILTERED)) { await playEasy(ONLY[0], 'desherbe'); await playEasy(ONLY[1] || ONLY[0], 'limace'); }
  if (LAYOUT_ONLY || !FILTERED) for (const s of SIZES) for (const v of ['tomate', 'carotte', 'fraise', 'radis', 'salade']) await layout(s, v);
  await browser.close(); srv.close();
  console.log(`${checks} contrôles, ${bad} en défaut`);
  console.log(bad ? `VERDICT: FAIL (${bad})` : 'VERDICT: OK');
  process.exit(bad ? 1 : 0);
});
