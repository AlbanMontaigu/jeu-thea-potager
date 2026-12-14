// Scénario de mesure pour ../jeux-thea/tools/perf-check.js (FRAMEWORK § 17) :
//   node ../jeux-thea/tools/perf-check.js . 2>&1 | tail -30
// repos en jeu (anneau de cible, clignement) → creuser à la pelle → semer (sachet tenu au-dessus du trou)
// → reboucher (frotter) → arrosoir plongé dans le tonneau (glouglou) puis arroser → limace qui grignote (repos) → nuage chassé, ça pousse
// → récolte (tirer, panier) → aide 👆 (voile + main). Gestes réels, souris pas à pas (h.wait entre les pas : horloge figée en --shots).
const P = (page, x, y) => page.evaluate(([x, y]) => svgPt(x, y), [x, y]);
const C = (page, s) => page.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, s);
const phase = page => page.evaluate(() => __potager.game.phase);
async function move(h, to, steps = 8) { const m = h.page.mouse; for (let i = 1; i <= steps; i++) { await m.move(h._x + (to.x - h._x) * i / steps, h._y + (to.y - h._y) * i / steps); await h.wait(16); } h._x = to.x; h._y = to.y; }
async function down(h, at) { h._x = at.x; h._y = at.y; await h.page.mouse.move(at.x, at.y); await h.page.mouse.down(); }
const up = h => h.page.mouse.up();
// filet : si le geste n'a pas suffi (mesure bruitée), on saute à l'étape voulue
const ensure = async (page, h, want) => { if (await phase(page) !== want) await page.evaluate(s => __potager.skipTo(s), want); await h.wait(300); };

module.exports = {
  hash: '#fixe&v=carotte&i=limace',
  // la partie démarre quand les images peintes sont décodées
  setup: async (page, h) => { for (let k = 0; k < 60 && !(await page.evaluate(() => !!window.__potager)); k++) await h.wait(100); },
  phases: [
    { name: 'repos', ms: 5000, rest: true },
    { name: 'creuse', ms: 600, run: async (page, h) => {
      const a = await P(page, 52, 52), b = await P(page, 72, 52);
      await down(h, await C(page, '#pelle')); await move(h, a, 10);
      for (let k = 0; k < 12 && await phase(page) === 'creuse'; k++) await move(h, k % 2 ? a : b, 6);
      await up(h); await ensure(page, h, 'seme');
    } },
    { name: 'seme', ms: 400, run: async (page, h) => {
      await down(h, await C(page, '#sachet')); await move(h, await P(page, 62, 38), 12);
      for (let k = 0; k < 40 && await phase(page) === 'seme'; k++) await h.wait(100);
      await up(h); await ensure(page, h, 'rebouche');
      const r1 = await P(page, 50, 50), r2 = await P(page, 74, 50);
      await down(h, r1);
      for (let k = 0; k < 16 && await phase(page) === 'rebouche'; k++) await move(h, k % 2 ? r1 : r2, 6);
      await up(h); await ensure(page, h, 'arrose');
    } },
    { name: 'arrose', ms: 600, run: async (page, h) => {
      await down(h, await C(page, '#arrosoir')); await move(h, await P(page, 107, 27), 12); await up(h);
      for (let k = 0; k < 40 && !(await page.evaluate(() => __potager.game.water > 1.3 && !__potager.game.filling)); k++) await h.wait(100);
      await down(h, await C(page, '#arrosoir')); await move(h, await P(page, 70, 36), 12);
      for (let k = 0; k < 50 && await phase(page) === 'arrose'; k++) await h.wait(100);
      await up(h);
    } },
    { name: 'limace', ms: 4000, rest: true, run: async (page, h) => { await ensure(page, h, 'limace'); await h.wait(1500); } },
    { name: 'pousse', ms: 3000, run: async (page, h) => {
      await page.evaluate(() => __potager.skipTo('soleil')); await h.wait(900);
      const c = await C(page, '.nuage'); if (c) { await down(h, c); await move(h, { x: c.x + 220, y: c.y }, 10); await up(h); }
    } },
    { name: 'recolte', ms: 1500, run: async (page, h) => {
      for (let k = 0; k < 40 && await phase(page) !== 'recolte'; k++) await h.wait(100);
      await ensure(page, h, 'recolte'); await h.wait(500);
      for (let i = 0; i < 3; i++) {
        const it = await page.evaluate(() => { const i = __potager.game.items.findIndex(x => !x.out); if (i < 0) return null; const r = __potager.game.items[i].node.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
        if (!it) break;
        await down(h, it); await move(h, { x: it.x, y: it.y - 160 }, 14); await up(h); await h.wait(400);
        const it2 = await page.evaluate(() => { const i = __potager.game.items.findIndex(x => x.out && !x.done && x.node.isConnected); if (i < 0) return null; const r = __potager.game.items[i].node.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
        const pan = await C(page, '#panier');
        if (it2 && pan) { await down(h, it2); await move(h, pan, 14); await up(h); await h.wait(600); }
      }
    } },
    // plus de jeu (14/12/2026) : petites bêtes animées sans fin (navigateur) — oiseau qui picore, chenille qui grignote, abeille
    { name: 'bêtes', ms: 6000, run: async (page, h) => {
      await page.evaluate(() => { __potager.game.forced = 'courgette'; __potager.startRound(); __potager.skipTo('oiseau'); }); await h.wait(2500);
      await page.evaluate(() => __potager.skipTo('chenille')); await h.wait(1500);
      await page.evaluate(() => __potager.skipTo('abeille')); await h.wait(1500);
    } },
    { name: 'aide', ms: 4000, run: async (page, h) => { await page.evaluate(() => __potager.startRound()); await h.wait(1500); await h.tapEl('.tk-help'); } },
  ],
};
