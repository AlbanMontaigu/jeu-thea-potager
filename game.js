/* ====== Le potager de Théa : moteur ======
   Une partie = un légume, du sachet au panier : creuser à la pelle → verser les graines → reboucher au doigt →
   remplir l'arrosoir au robinet du tonneau et arroser → chasser le nuage → la plante pousse (sol en coupe) → récolter
   (tirer la racine vers le haut, ou décrocher le fruit) et tout mettre dans le panier → fête, la récolte va dans la cabane.
   Le hérisson montre dans sa bulle le légume, puis ce qu'il faut faire. Mauvais outil : il dit non de la tête, l'outil revient.
   Jamais de « faux ». Contenu : content.js ; dessins : art.js ; briques : gestes.js. */

const pelleEl = $('#pelle'), sachetEl = $('#sachet'), arrosoirEl = $('#arrosoir'), panierEl = $('#panier'),
  cabaneBtn = $('#cabane-btn'), cabaneEl = $('#cabane'), compteEl = $('#cabane-compte'), jardinEl = $('#jardin');
scene.innerHTML = SCENE();
const herisson = sid('herisson'), bulle = sid('bulle'), bulleIn = sid('bulle-in'), trou = sid('trou'), tas = sid('tas'),
  rebouchePath = sid('rebouche'), grainesG = sid('graines'), planteG = sid('plante'), mouille = sid('mouille'),
  jet = sid('jet'), robinetHit = sid('robinet-hit'), parcelleHit = sid('parcelle-hit'), soleil = sid('soleil'), tonneau = sid('tonneau'),
  cheminG = sid('chemin'), cible = sid('cible'), anneau = $('.anneau', sid('cible'));

/* ====== État ====== */
const game = {
  phase: 'creuse',  // creuse | seme | rebouche | arrose | desherbe | limace | soleil | pousse | recolte | fete
  steps: [], imprevu: null, nImprevu: Math.floor(Math.random() * 2),  // étapes de cette partie (STEPS avec son imprévu)
  veg: null, lastVeg: null, round: 0, forced: null,
  depth: 0, coups: 0,      // creuser
  seeds: 0,                // graines versées
  fill: 0,                 // reboucher (0 → 1)
  water: 0, wet: 0,        // eau dans l'arrosoir (0 → capacite), terre arrosée (0 → 1)
  parked: false, filling: false,
  stage: 0,                // stade de pousse 0 → 4
  items: [],               // récoltes : { v, i, node, d, out, done }
  panier: [],              // ce qui est dans le panier (cette partie)
  cabane: {},              // { radis: n, … } gardé sur la tablette
  refus: 0,                // gestes refusés (pour les tests)
};
const V = () => VEGS[game.veg];
const xsOf = v => VEGS[v].items.map(it => it.x);

/* ====== Le hérisson et sa bulle ====== */
function say(key) {
  bulleIn.innerHTML = STEP_ICON[key](game.veg);
  gsap.set(bulle, { opacity: 1 });
  Scope.run(() => gsap.fromTo(bulle, { scale: .4 }, { scale: 1, duration: .35, ease: 'back.out(3)', transformOrigin: '45% 100%', smoothOrigin: false }));
}
function bubbleFor() {
  const p = game.phase;
  if (p === 'arrose' && game.water < .2) return 'remplir';
  return STEP_ICON[p] ? p : null;
}
const refreshBubble = () => { const k = bubbleFor(); if (k) say(k); updateTarget(); };

/* ====== La frise des étapes (en bas du jardin) : ce qui est fait, ce qu'on fait, ce qui vient ====== */
function stepIndex() {
  if (game.phase === 'fete') return game.steps.length;
  const p = game.phase === 'pousse' ? 'soleil' : game.phase;
  return Math.max(0, game.steps.indexOf(p));
}
let lastDrawn = -1;
/* en portrait le jardin montre beaucoup de terre sous le viewBox : la frise s'y installe, en grand, sur toute la largeur */
function cheminBox() {
  const bottom = toUnits(0, jardinEl.getBoundingClientRect().bottom).y;
  if (bottom < 112) return SPOTS.chemin;
  const h = 15; return { x: 5, w: 110, h, y: Math.min(SOL + 62, SOL + (bottom - SOL) * .42) - h / 2 };
}
function drawChemin() {
  const i = stepIndex();
  cheminG.innerHTML = CHEMIN(game.steps, i, game.veg, cheminBox());
  const cur = $('.etape.encours circle', cheminG);
  if (cur && i !== lastDrawn) { const o = `${cur.getAttribute('cx')} ${cur.getAttribute('cy')}`;
    Scope.run(() => gsap.fromTo($('.etape.encours', cheminG), { scale: .5 }, { scale: 1, duration: .45, ease: 'back.out(3)', svgOrigin: o, smoothOrigin: false })); }
  lastDrawn = i;
}
// une tape sur la pastille en cours : la main montre le geste
cheminG.addEventListener('click', e => { if (e.target.closest('.etape.encours')) showHelp(true); });

/* ====== L'anneau en pointillés : où agir (la parcelle, la place sous le robinet, le robinet) ====== */
// les pointillés avancent à pas (≈ 13 pas/s, comme des fourmis) : chaque pas repeint le jardin, 60 fois/s c'était trop pour la tablette (FRAMEWORK § 17) ;
// arrêtés quand l'anneau est caché
const fourmis = gsap.to(anneau, { attr: { 'stroke-dashoffset': -7.6 }, duration: 1.2, repeat: -1, ease: 'steps(16)', paused: true });
function updateTarget() {
  const P = SPOTS.parcelle, R = SPOTS.robinet, G = SPOTS.garage;
  let b = null;
  if (['creuse', 'seme', 'rebouche'].includes(game.phase)) b = [P.x - 2, SOL - 12, P.w + 4, 17];
  else if (game.phase === 'arrose') {
    if (game.filling) b = null;
    else if (game.water < .2) b = game.parked ? [R.x - 7.5, R.y - 8, 13, 12] : [G.x - 7.5, SOL - 16, 15, 16.4];
    else if (!game.parked) b = [P.x - 2, SOL - 12, P.w + 4, 17];
  }
  if (!b) return gsap.to(cible, { opacity: 0, duration: .2, overwrite: true, onComplete: () => fourmis.pause() });
  fourmis.play();
  gsap.set(anneau, { attr: { x: b[0], y: b[1], width: b[2], height: b[3] } });
  gsap.to(cible, { opacity: .95, duration: .25, overwrite: true });
}
function non(node) {
  game.refus++;
  sound('non');
  Scope.run(() => gsap.fromTo($('.h-tete', herisson), { rotation: 0 }, { keyframes: { rotation: [0, -14, 14, -10, 10, 0] }, duration: .6, transformOrigin: '20% 80%', smoothOrigin: false }));
  if (node) bump(node);
}
function happy() {
  Scope.run(() => gsap.fromTo($('.h-corps', herisson), { y: 0 }, { keyframes: { y: [0, -5, 0, -3, 0] }, duration: .7, ease: 'power1.inOut' }));
}
gsap.to({}, { duration: 3.2, repeat: -1, onRepeat: () => { const o = $('.h-oeil', herisson); if (o) gsap.fromTo(o, { scaleY: 1 }, { scaleY: .1, duration: .08, yoyo: true, repeat: 1, transformOrigin: '50% 50%' }); } });

/* ====== L'étagère ====== */
const drawTools = () => {
  pelleEl.innerHTML = TOOL.pelle();
  sachetEl.innerHTML = TOOL.sachet(game.veg);
  drawCan();
  panierEl.innerHTML = TOOL.panier(game.panier);
};
const drawCan = () => { arrosoirEl.innerHTML = TOOL.arrosoir(Math.min(1, game.water / SETTINGS.capacite)); };

/* ====== Aide : seulement sur demande (bouton 👆 du kit, ou la pastille en cours de la frise) ======
   L'aide ne vient jamais seule (Alban, 06/12/2026) : SETTINGS.aide s sans rien faire → seul le bouton bouge.
   Une tape dessus → l'outil (ou la chose) à prendre sautille et une main montre le geste, en boucle jusqu'au prochain geste. */
const aide = window.TheaKit && TheaKit.help ? TheaKit.help({ into: $('.bar'), idle: SETTINGS.aide, onAsk: () => askHelp() })
  : { arm() {}, stop() {}, nudge() {} };
if (aide.button) $('.bar .kit').after(aide.button);
let helpCall = null;
function armHelp() {
  if (helpCall) helpCall.kill();
  helpCall = null;
  if (helpTarget()) aide.arm(); else aide.stop();
}
function askHelp() {
  if (helpCall) helpCall.kill();
  showHelp(true);
  helpCall = later(4, askHelp);
}
function helpTarget() {
  const plot = svgPt(SPOTS.parcelle.cx, SOL - 4);
  switch (game.phase) {
    case 'creuse': return { node: pelleEl, to: plot };
    case 'seme': return { node: sachetEl, to: plot };
    case 'rebouche': return { node: parcelleHit, to: svgPt(SPOTS.trou.x + SPOTS.trou.w, SOL), from: svgPt(SPOTS.trou.x, SOL), rub: true };
    case 'arrose':
      if (game.water < .2 && game.parked) return { node: robinetHit, to: svgPt(SPOTS.robinet.x, SPOTS.robinet.y) };
      if (game.water < .2) return { node: arrosoirEl, to: svgPt(SPOTS.garage.x, SOL - 6) };
      return { node: arrosoirEl, to: svgPt(SPOTS.parcelle.cx + 6, SOL - 14) };
    case 'soleil': return cloud ? { node: cloud, to: svgPt(140, SPOTS.soleil.y) } : null;
    case 'desherbe': { const w = weeds.find(w => !w.out); return w ? { node: w.node, to: { x: centerOf(w.node).x, y: centerOf(w.node).y - vm(14) } } : null; }
    case 'limace': return slug && !slug.gone ? { node: slug.node, to: svgPt(SPOTS.limace.from - 16, SOL - 3) } : null;
    case 'recolte': {
      const it = game.items.find(i => !i.done); if (!it) return null;
      return it.out ? { node: it.node, to: centerOf(panierEl) } : { node: it.node, to: { x: centerOf(it.node).x, y: centerOf(it.node).y - vm(12) } };
    }
  }
  return null;
}
function showHelp(withHand) {
  const t = helpTarget(); if (!t) return;
  if (t.node instanceof HTMLElement) bump(t.node); else pop(bulle);
  refreshBubble();
  if (!withHand) return;
  // projecteur + grande main du kit qui rejoue le geste en boucle (Alban, 07/12/2026 : l'aide doit se voir)
  if (window.TheaKit && TheaKit.show) {
    if (TheaKit.showing()) return;   // déjà affichée (askHelp se relance toutes les 4 s)
    const node = t.node instanceof Element ? t.node : null, pt = p => p && { x: p.x, y: p.y, w: 0, h: 0 };
    if (node === robinetHit) return TheaKit.show({ on: [node], tap: node, pad: 1.5 });
    return TheaKit.show({ on: [node || pt(t.from), pt(t.to)].filter(Boolean), from: t.from ? pt(t.from) : node, to: pt(t.to), pad: 1.5, min: 10 });
  }
  ghost(t.from || centerOf(t.node), t.to, { rub: !!t.rub });
}

/* ====== Changer d'étape ====== */
function setPhase(p) {
  game.phase = p;
  refreshBubble();
  drawChemin();
  armHelp();
  if (p === 'soleil') cloudIn();
  if (p === 'desherbe') weedsIn();
  if (p === 'limace') slugIn();
}
const nextAfter = p => game.steps[game.steps.indexOf(p) + 1];

/* ====== 1. Creuser à la pelle ====== */
function digBy(amount) {
  if (game.phase !== 'creuse') return;
  const before = Math.floor(game.depth * SETTINGS.coups);
  game.depth = Math.min(1, game.depth + amount);
  trou.setAttribute('d', HOLE(game.depth));
  const now = Math.floor(game.depth * SETTINGS.coups);
  for (let k = before; k < now; k++) scoop(k + 1);
  armHelp();
  if (game.depth >= 1) { later(.25, () => setPhase('seme')); return true; }
}
function scoop(n) {
  sound('pelle');
  const from = svgPt(SPOTS.trou.x + SPOTS.trou.w / 2, SOL + 2), to = svgPt(SPOTS.tas.x + SPOTS.tas.w / 2, SOL - 3);
  fly(CLOD(), from, to, { size: 5, dur: .45 }).then(() => { tas.setAttribute('d', HEAP(n / SETTINGS.coups)); pop(tas); });
}
const pelleDrag = toolDrag(pelleEl, {
  onMove(d) {
    const over = overPlot(d.pointerX, d.pointerY);
    gsap.to(pelleEl, { rotation: over ? -25 : 0, duration: .15 });
    if (over && game.phase === 'creuse' && digBy(Math.hypot(d.deltaX, d.deltaY) / (SPOTS.trou.w * U() * SETTINGS.creuse))) d.endDrag();
  },
  onDrop(d) { if (overPlot(d.pointerX, d.pointerY) && game.phase !== 'creuse') non(); return false; },
  onTap() {
    if (game.phase !== 'creuse') return non(pelleEl);
    if (!Mode.easy) return hop(pelleEl, svgPt(SPOTS.parcelle.cx, SOL));
    digBy(1 / SETTINGS.coups + .001);
  },
});

/* ====== 2. Verser les graines ====== */
let pourCall = null;
function pourTick() {
  if (game.phase !== 'seme' || game.seeds >= V().grains) return stopPour();
  game.seeds++;
  const r = sachetEl.getBoundingClientRect(), from = { x: r.left + r.width / 2, y: r.bottom - r.height * .1 };
  const T = SPOTS.trou, gx = T.x + 3 + (T.w - 6) * (game.seeds - .5) / V().grains + rand(-1, 1);
  const gy = SOL + T.prof * game.depth * 2 * (1 - Math.pow((gx - T.x - T.w / 2) / (T.w / 2), 2)) - 1.2;
  const col = V().graine;
  sound('graine');
  fly(SEED(col), from, svgPt(gx, gy), { size: 2.2, dur: .35, fall: true }).then(() => {
    grainesG.insertAdjacentHTML('beforeend', `<ellipse cx="${gx}" cy="${gy}" rx="1.1" ry=".75" fill="${col}" transform="rotate(${rand(-30, 30)} ${gx} ${gy})"/>`);
  });
  armHelp();
  if (game.seeds >= V().grains) {
    stopPour(); sachetDrag.endDrag && sachetDrag.isDragging && sachetDrag.endDrag();
    later(.6, () => setPhase('rebouche'));
  }
}
function startPour() { if (!pourCall) pourCall = gsap.to({}, { duration: .2, repeat: -1, onRepeat: pourTick }); }
function stopPour() { if (pourCall) { pourCall.kill(); pourCall = null; } gsap.to(sachetEl, { rotation: 0, duration: .2 }); }
const sachetDrag = toolDrag(sachetEl, {
  onMove(d) {
    const over = overPlot(d.pointerX, d.pointerY, { top: 26 });
    if (over && game.phase === 'seme') { gsap.to(sachetEl, { rotation: 150, duration: .25 }); startPour(); }
    else stopPour();
  },
  onDrop(d) { stopPour(); if (overPlot(d.pointerX, d.pointerY, { top: 26 }) && game.phase !== 'seme' && game.seeds === 0) non(); return false; },
  onTap() {
    if (game.phase !== 'seme') return non(sachetEl);
    if (!Mode.easy) return hop(sachetEl, svgPt(SPOTS.parcelle.cx, SOL));
    // mode facile : le sachet va verser tout seul au-dessus du trou
    const c = centerOf(sachetEl), t = svgPt(SPOTS.parcelle.cx, SOL - 14);
    Scope.run(() => gsap.timeline()
      .to(sachetEl, { x: t.x - c.x, y: t.y - c.y, rotation: 150, duration: .5 })
      .call(Scope.bind(() => { for (let k = game.seeds; k < V().grains; k++) later(k * .15, pourTick); }))
      .to(sachetEl, { x: 0, y: 0, rotation: 0, duration: .5, delay: V().grains * .15 + .2 }));
  },
});

/* ====== 3. Reboucher en frottant la terre du doigt ====== */
function fillBy(amount, p) {
  if (game.phase !== 'rebouche') return;
  game.fill = Math.min(1, game.fill + amount);
  const f = game.fill;
  trou.setAttribute('d', HOLE(game.depth * (1 - f)));
  tas.setAttribute('d', HEAP(1 - f));
  const T = SPOTS.trou;
  rebouchePath.setAttribute('d', f > .02 ? `M${T.x} ${SOL} Q${T.x + T.w / 2} ${SOL + T.prof * 2 * game.depth * (1 - f)} ${T.x + T.w} ${SOL} Q${T.x + T.w / 2} ${SOL - 2.4 * f} ${T.x} ${SOL}Z` : '');
  sound('terre', 260);
  if (p && Math.random() < .3) fly(CLOD(), { x: p.x, y: p.y }, { x: p.x + rand(-vm(3), vm(3)), y: p.y + vm(3) }, { size: 2.4, dur: .3, fall: true });
  armHelp();
  if (f >= 1) { sparkle(svgPt(SPOTS.parcelle.cx, SOL).x, svgPt(SPOTS.parcelle.cx, SOL).y, 6); later(.4, () => setPhase('arrose')); }
}
const rubProxy = el('div'); rubProxy.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px'; itemsEl.appendChild(rubProxy);
let rubHand = null;
Draggable.create(rubProxy, {
  type: 'x,y', trigger: parcelleHit, zIndexBoost: false, minimumMovement: 2,
  onPress() {
    if (game.phase !== 'rebouche') return;
    rubHand = el('div', 'flyer', HAND()); fx.appendChild(rubHand); rubHand.style.width = rubHand.style.height = '10vmin';
    gsap.set(rubHand, { x: this.pointerX, y: this.pointerY, xPercent: -40, yPercent: -20 });
  },
  onDrag() {
    if (rubHand) gsap.set(rubHand, { x: this.pointerX, y: this.pointerY });
    if (game.phase === 'rebouche' && overPlot(this.pointerX, this.pointerY, { top: 10, bottom: 14 }))
      fillBy(Math.hypot(this.deltaX, this.deltaY) / (SPOTS.trou.w * U() * SETTINGS.rebouche), { x: this.pointerX, y: this.pointerY });
  },
  onRelease() { if (rubHand) { rubHand.remove(); rubHand = null; } gsap.set(rubProxy, { x: 0, y: 0 }); },
  onClick() {
    if (game.phase === 'rebouche') fillBy(Mode.easy ? .34 : .04, { x: this.pointerX, y: this.pointerY });
    else if (game.phase === 'creuse' || game.phase === 'seme') { pop(bulle); aide.nudge(); }   // taper la terre sans outil : le guide réagit, le bouton 👆 bouge
  },
});

/* ====== 4. Remplir l'arrosoir au robinet, puis arroser ====== */
function canSize() { return arrosoirEl.getBoundingClientRect().width / (gsap.getProperty(arrosoirEl, 'scale') || 1); }
function park(instant = false) {
  game.parked = true;
  const s = 13 * U() / canSize();
  const x0 = gsap.getProperty(arrosoirEl, 'x'), y0 = gsap.getProperty(arrosoirEl, 'y');
  const c = centerOf(arrosoirEl), nat = { x: c.x - x0, y: c.y - y0 };
  const g = svgPt(SPOTS.garage.x, SOL), h = canSize() * s;
  const to = { x: g.x - nat.x, y: g.y - h / 2 - nat.y, scale: s, rotation: 0 };
  if (instant) gsap.set(arrosoirEl, to); else gsap.to(arrosoirEl, { ...to, duration: .35, ease: 'power2.out' });
  bump(robinetHit.parentNode);
  armHelp(); updateTarget();
}
function unpark() { game.parked = false; updateTarget(); }
function fillCan() {
  if (game.filling) return;
  if (!game.parked) {   // pas d'arrosoir dessous : une goutte tombe, l'arrosoir de l'étagère sautille
    const p = svgPt(SPOTS.robinet.x - 3.6, SPOTS.robinet.y + 4);
    fly(DROP(), p, { x: p.x, y: svgPt(0, SOL).y }, { size: 2.4, dur: .4, fall: true });
    return bump(arrosoirEl);
  }
  if (game.water >= SETTINGS.capacite - .01) return bump(arrosoirEl);
  game.filling = true; canDrag.disable(); updateTarget();
  sound('robinet');
  Scope.run(() => gsap.timeline({ onComplete: Scope.bind(() => { game.filling = false; canDrag.enable(); pop(arrosoirEl); refreshBubble(); armHelp(); }) })
    .to($('.poignee', robinetHit.parentNode), { rotation: 90, svgOrigin: `${SPOTS.robinet.x - .6} ${SPOTS.robinet.y - 1}`, duration: .2 })
    .to(jet, { opacity: 1, duration: .1 })
    .to(game, { water: SETTINGS.capacite, duration: SETTINGS.remplir, ease: 'none', onUpdate: drawCan })
    .to(jet, { opacity: 0, duration: .1 })
    .to($('.poignee', robinetHit.parentNode), { rotation: 0, svgOrigin: `${SPOTS.robinet.x - .6} ${SPOTS.robinet.y - 1}`, duration: .2 }));
}
robinetHit.addEventListener('click', () => { fillCan(); armHelp(); });

let waterCall = null;
function waterTick() {
  if (game.phase !== 'arrose' || game.water <= 0) { stopWater(); refreshBubble(); return; }
  const dt = .12;
  game.water = Math.max(0, game.water - dt / SETTINGS.arrose);
  game.wet = Math.min(1, game.wet + dt / SETTINGS.arrose);
  drawCan();
  gsap.set(mouille, { opacity: game.wet });
  const r = arrosoirEl.getBoundingClientRect(), from = { x: r.left + r.width * .08, y: r.top + r.height * .45 };
  const gx = Math.max(SPOTS.trou.x, Math.min(SPOTS.trou.x + SPOTS.trou.w, toUnits(from.x, from.y).x + rand(-2, 2)));
  for (let k = 0; k < 2; k++) fly(DROP(), { x: from.x + rand(-vm(1), vm(1)), y: from.y }, svgPt(gx + rand(-2, 2), SOL), { size: 1.8, dur: .3, fall: true });
  sound('eau', 650);
  armHelp();
  if (game.wet >= 1) {
    stopWater(); if (canDrag.isDragging) canDrag.endDrag();
    later(.3, () => { canHome(); setPhase(nextAfter('arrose')); });
  }
}
function startWater() { if (!waterCall) { waterCall = gsap.to({}, { duration: .12, repeat: -1, onRepeat: waterTick }); gsap.to(arrosoirEl, { rotation: -35, duration: .2 }); } }
function stopWater() { if (waterCall) { waterCall.kill(); waterCall = null; } gsap.to(arrosoirEl, { rotation: 0, duration: .2 }); }
const canHome = () => { unpark(); gsap.to(arrosoirEl, { x: 0, y: 0, scale: 1, rotation: 0, duration: .45, ease: 'back.out(1.4)' }); };
const overBarrel = d => hitTest(d.pointerX, d.pointerY, tonneau, vm(4)) || toUnits(d.pointerX, d.pointerY).x > SPOTS.garage.x - 6 && toUnits(d.pointerX, d.pointerY).x < SPOTS.tonneau.x + SPOTS.tonneau.w && Math.abs(toUnits(d.pointerX, d.pointerY).y - SOL + 8) < 14;
let refusedThisDrag = false;
const canDrag = toolDrag(arrosoirEl, {
  onPress() { refusedThisDrag = false; if (game.parked) { unpark(); gsap.to(arrosoirEl, { scale: 1.05, duration: .15 }); } },
  onMove(d) {
    const u = toUnits(d.pointerX, d.pointerY), P = SPOTS.parcelle;
    const above = u.x > P.x - 4 && u.x < P.x + P.w + 14 && u.y < SOL - 2 && u.y > SOL - 45;
    if (!above) return stopWater();
    if (game.phase === 'arrose' && game.water > 0) return startWater();
    stopWater();
    if (!refusedThisDrag && game.water > 0 && ['creuse', 'seme', 'rebouche'].includes(game.phase)) { refusedThisDrag = true; non(); }
    if (!refusedThisDrag && game.phase === 'arrose' && game.water <= 0) { refusedThisDrag = true; bump(robinetHit.parentNode); refreshBubble(); }
  },
  onDrop(d) {
    stopWater();
    if (overBarrel(d) && game.water < SETTINGS.capacite - .01) { park(); return true; }
    unpark(); return false;
  },
  onTap() {
    if (!Mode.easy) return hop(arrosoirEl, game.water < .2 ? svgPt(SPOTS.garage.x, SOL - 6) : svgPt(SPOTS.parcelle.cx, SOL - 12));
    if (game.water < .2) { park(); later(.45, fillCan); return; }
    if (game.phase !== 'arrose') return non(arrosoirEl);
    const c = centerOf(arrosoirEl), t = svgPt(SPOTS.parcelle.cx + 8, SOL - 14);
    Scope.run(() => gsap.to(arrosoirEl, { x: `+=${t.x - c.x}`, y: `+=${t.y - c.y}`, scale: 1, duration: .5, onComplete: Scope.bind(startWater) }));
  },
});

/* ====== Imprévu A : les mauvaises herbes poussent sur la parcelle → les arracher (tirer vers le haut) ====== */
let weeds = [];
function placeAt(node, I, x, y = SOL) {
  const u = U(), p = svgPt(x + I.vb[0], y + I.vb[1]);
  Object.assign(node.style, { left: p.x + 'px', top: p.y + 'px', width: I.vb[2] * u + 'px', height: I.vb[3] * u + 'px' });
}
function weedsIn() {
  weeds = SPOTS.herbes.map((x, i) => {
    const w = { x, out: false, node: el('div', 'item herbe', icon(WEED.svg(), WEED.vb.join(' '))) };
    itemsEl.appendChild(w.node); placeAt(w.node, WEED, x);
    gsap.from(w.node, { scaleY: 0, transformOrigin: '50% 70%', duration: .5, delay: .2 + i * .25, ease: 'back.out(2)' });
    later(.2 + i * .25, () => sound('pousse'));
    w.d = Draggable.create(w.node, {
      type: 'x,y', zIndexBoost: true, minimumMovement: 4,
      onPress() { gsap.killTweensOf(w.node); },
      onDrag() {
        if (w.out) return;
        // elle résiste (bouge moins que le doigt), puis sort d'un coup
        if (-this.y > SETTINGS.arrache * U()) return pullWeed(w, this);
        gsap.set(w.node, { x: this.x * .12, y: Math.min(0, this.y) * .4, rotation: Math.sin(this.y / 6) * 6 });
      },
      onDragEnd() { if (!w.out) gsap.to(w.node, { x: 0, y: 0, rotation: 0, duration: .5, ease: 'elastic.out(1, .5)' }); },
      onClick() { if (Mode.easy) return pullWeed(w); gsap.fromTo(w.node, { y: 0 }, { keyframes: { y: [0, -vm(2), 0] }, duration: .35 }); },
    })[0];
    return w;
  });
  const mine = weeds;
  Scope.run(() => () => mine.forEach(w => { w.d.kill(); w.node.remove(); }));
}
function pullWeed(w, drag) {
  w.out = true;
  if (drag && drag.isDragging) drag.endDrag();
  w.d.disable();
  sound('arrache'); armHelp();
  const c = centerOf(w.node); sparkle(c.x, c.y, 5); burst(c.x, c.y + vm(4), () => CLOD(), 4, 2.4);
  // elle s'envole vers le compost (hors du jardin, à gauche) en tournant
  w.node.style.pointerEvents = 'none';   // partie : elle ne prend plus les tapes
  Scope.run(() => gsap.to(w.node, { x: `-=${vm(30)}`, y: `-=${vm(18)}`, rotation: -240, scale: .4, opacity: 0, duration: .8, ease: 'power1.in', onComplete: () => w.node.remove() }));
  if (weeds.every(x => x.out)) { happy(); later(.9, () => setPhase(nextAfter('desherbe'))); }
}

/* ====== Imprévu B : une limace rampe vers la parcelle → la prendre et la déposer loin ====== */
let slug = null;
function slugIn() {
  const L = SPOTS.limace, node = el('div', 'item limace', icon(SLUG.svg(), SLUG.vb.join(' ')));
  itemsEl.appendChild(node); placeAt(node, SLUG, L.to);
  slug = { node, gone: false };
  const me = slug;
  // elle grignote : boucle jouée par le navigateur (propriété scale, à part du transform de GSAP) → rastérisée une fois (FRAMEWORK § 17)
  node.style.transformOrigin = '50% 100%';
  const miam = () => { me.miam = node.animate({ scale: ['1 1', '1 .85'] }, { duration: 300, iterations: Infinity, direction: 'alternate', easing: 'cubic-bezier(.37,0,.63,1)' }); };
  const stopMiam = () => { if (me.miam) { me.miam.cancel(); me.miam = null; } };
  Scope.run(() => {
    gsap.timeline()
      .from(node, { x: (L.from - L.to) * U(), opacity: 0, duration: 2.4, ease: 'none' })
      .call(miam);
  });
  const P = SPOTS.parcelle;
  const away = u => u.x < P.x - 5 || u.x > P.x + P.w + 5;
  const leave = (ux) => {
    if (me.gone) return; me.gone = true; me.d.disable(); node.style.pointerEvents = 'none'; stopMiam();
    const dir = ux < P.cx ? -1 : 1;
    sound('pop'); happy(); armHelp();
    const c = centerOf(node); sparkle(c.x, c.y, 5);
    Scope.run(() => gsap.timeline()
      .set(node, { scaleY: 1 })
      .to(node, { x: (Math.max(-8, Math.min(128, ux)) - L.to) * U(), y: 0, rotation: 0, scaleX: dir, duration: .45, ease: 'bounce.out' })
      .to(node, { x: `+=${dir * vm(40)}`, opacity: 0, duration: 2, ease: 'none', onComplete: () => node.remove() }));
    later(1.2, () => setPhase(nextAfter('limace')));
  };
  me.d = Draggable.create(node, {
    type: 'x,y', zIndexBoost: true, minimumMovement: 4,
    onPress() { gsap.killTweensOf(node); stopMiam(); gsap.set(node, { scaleY: 1, scale: 1.1 }); },
    onDragEnd() {
      const u = toUnits(this.pointerX, this.pointerY);
      if (away(u) && Math.abs(u.x - L.to) > SETTINGS.limaceLoin) return leave(u.x);
      // reposée sur la parcelle : elle y retourne
      gsap.to(node, { x: 0, y: 0, scale: 1, duration: .5, ease: 'elastic.out(1, .6)' });
    },
    onClick() {
      gsap.set(node, { scale: 1 });
      if (Mode.easy) return leave(SPOTS.garage.x);
      hop(node, svgPt(L.from - 16, SOL - 3));
    },
  })[0];
  Scope.run(() => () => { me.d.kill(); node.remove(); });
}

/* ====== 5. Chasser le nuage : le soleil fait pousser ====== */
let cloud = null;
function placeCloud(node, ux) {
  const w = 26 * U(), h = w * .6, p = svgPt(ux, SPOTS.soleil.y);
  node.style.width = w + 'px'; node.style.height = h + 'px';
  node.style.left = (p.x - w / 2) + 'px'; node.style.top = (p.y - h / 2) + 'px';
}
function cloudIn() {
  cloud = el('div', 'item nuage', CLOUD()); itemsEl.appendChild(cloud);
  placeCloud(cloud, SPOTS.soleil.x);
  Scope.run(() => {
    gsap.from(cloud, { x: vm(40), opacity: 0, duration: .9, ease: 'power2.out' });
    gsap.to(soleil, { opacity: .55, duration: .6 });
  });
  const go = dir => {
    if (game.phase !== 'soleil') return;
    game.phase = 'pousse'; sound('vent'); d.disable(); armHelp();
    Scope.run(() => gsap.to(cloud, { x: `+=${dir * vm(80)}`, opacity: 0, duration: .8, ease: 'power2.in', onComplete: () => { cloud.remove(); cloud = null; } }));
    grow();
  };
  const d = Draggable.create(cloud, {
    type: 'x,y', zIndexBoost: false, minimumMovement: 6,
    onDrag() { if (Math.abs(this.x) > 12 * U() || Math.abs(this.y) > 14 * U()) go(this.x >= 0 ? 1 : -1); },
    onDragEnd() { if (game.phase === 'soleil') gsap.to(cloud, { x: 0, y: 0, duration: .6, ease: 'elastic.out(1, .6)' }); },
    onClick() { if (Mode.easy) go(1); else gsap.fromTo(cloud, { x: 0 }, { keyframes: { x: [0, vm(4), 0] }, duration: .5 }); },
  })[0];
  Scope.run(() => () => d.kill());
}
function grow() {
  armHelp();
  Scope.run(() => {
    const tl = gsap.timeline();
    tl.to(soleil, { opacity: 1, duration: .4 })
      .fromTo($('.rayons', soleil), { rotation: 0 }, { rotation: 90, svgOrigin: `${SPOTS.soleil.x} ${SPOTS.soleil.y}`, duration: SETTINGS.pousse * 4, ease: 'none' }, '<');
    for (let st = 1; st <= 4; st++) {
      tl.call(Scope.bind(() => {
        game.stage = st;
        if (st === 1) grainesG.innerHTML = '';
        planteG.innerHTML = PLANT[game.veg](st, xsOf(game.veg));
        sound(st === 4 ? 'ding' : 'pousse');
        gsap.fromTo(planteG, { scaleY: .7 }, { scaleY: 1, duration: .5, ease: 'back.out(2)', svgOrigin: `${SPOTS.parcelle.cx} ${SOL}` });
        const p = svgPt(SPOTS.parcelle.cx, SOL - 6 * st); sparkle(p.x, p.y, 4);
        if (st === 4) harvestReady();
      }), null, st === 1 ? .4 : `+=${SETTINGS.pousse}`);
    }
  });
}

/* ====== 6. Récolter : tirer la racine vers le haut / décrocher le fruit, puis le glisser dans le panier ====== */
function placeItem(it) {
  const I = ITEM[it.v], A = VEGS[it.v].items[it.i], u = U();
  const p = svgPt(A.x + I.vb[0], A.y + I.vb[1]);
  Object.assign(it.node.style, { left: p.x + 'px', top: p.y + 'px', width: I.vb[2] * u + 'px', height: I.vb[3] * u + 'px' });
}
/* posé sur la terre après avoir été arraché / décroché (décalage en pixels depuis sa place) */
function restOffset(it) {
  const I = ITEM[it.v], A = VEGS[it.v].items[it.i];
  return VEGS[it.v].kind === 'racine' ? { x: 0, y: -(I.vb[1] + I.vb[3]) * U() } : { x: 0, y: (SOL - 4.6 - A.y) * U() };
}
function harvestReady() {
  game.items = VEGS[game.veg].items.map((A, i) => {
    const it = { v: game.veg, i, node: el('div', 'item recolte', itemSVG(game.veg)), out: false, done: false };
    itemsEl.appendChild(it.node); placeItem(it);
    gsap.from(it.node, { scale: 0, duration: .45, delay: i * .12, ease: 'back.out(2)', transformOrigin: '50% 50%' });
    it.d = makePull(it);
    return it;
  });
  const mine = game.items;
  Scope.run(() => () => mine.forEach(it => { it.d.kill(); it.node.remove(); }));
  game.phase = 'recolte';
  refreshBubble(); drawChemin(); armHelp();
}
function detach(it) {
  it.out = true;
  sound('arrache');
  const c = centerOf(it.node); sparkle(c.x, c.y, 6);
  if (VEGS[it.v].kind === 'racine') burst(c.x, c.y + vm(3), () => CLOD(), 5, 2.4);
}
function toBasket(it) {
  it.done = true; it.d.disable();
  const r = it.node.getBoundingClientRect();
  it.node.style.visibility = 'hidden';
  sound('panier');
  fly(itemSVG(it.v), { x: r.left + r.width / 2, y: r.top + r.height / 2 }, centerOf(panierEl), { size: { w: r.width, h: r.height }, dur: .5, endScale: .35 })
    .then(() => {
      game.panier.push(it.v); panierEl.innerHTML = TOOL.panier(game.panier); pop(panierEl);
      if (game.items.every(i => i.done)) fete();
    });
  armHelp();
}
function makePull(it) {
  const racine = VEGS[it.v].kind === 'racine', thr = () => SETTINGS.arrache * U();
  return Draggable.create(it.node, {
    type: 'x,y', zIndexBoost: true, minimumMovement: 4,
    onPress() { gsap.killTweensOf(it.node); if (it.out) gsap.to(it.node, { scale: 1.1, duration: .12 }); },
    onDrag() {
      if (it.out) return;
      // encore accroché : il résiste (bouge moins que le doigt), puis cède d'un coup
      const pulled = racine ? -this.y : Math.hypot(this.x, this.y);
      if (pulled > thr()) { detach(it); return; }
      gsap.set(it.node, racine ? { x: this.x * .12, y: Math.min(0, this.y) * .4, rotation: Math.sin(this.y / 6) * 6 }
        : { x: this.x * .3, y: this.y * .3, rotation: this.x * .2 });
    },
    onDragEnd() {
      if (!it.out) return gsap.to(it.node, { x: 0, y: 0, rotation: 0, duration: .5, ease: 'elastic.out(1, .5)' });
      if (hitTest(this.pointerX, this.pointerY, panierEl.parentNode, vm(2))) return toBasket(it);
      const o = restOffset(it);      // lâché ailleurs : il se pose sur la terre, à sa place
      gsap.to(it.node, { x: o.x, y: o.y, rotation: 0, scale: 1, duration: .5, ease: 'bounce.out' });
    },
    onClick() {
      if (Mode.easy) { if (!it.out) detach(it); return toBasket(it); }
      if (!it.out) gsap.fromTo(it.node, { y: 0 }, { keyframes: { y: [0, -vm(2), 0] }, rotation: 0, duration: .35 });
      else hop(it.node, centerOf(panierEl));
    },
  })[0];
}

/* ====== Fête : le hérisson croque, la récolte part dans la cabane ====== */
function fete() {
  game.phase = 'fete';
  armHelp();
  drawChemin(); updateTarget();
  bulleIn.innerHTML = STEP_ICON.legume(game.veg);
  party(); sound('ding'); happy();
  later(.8, () => {
    const bouche = $('.h-bouche', herisson);
    bouche.innerHTML = FACE.mange(); sound('croque');
    later(.5, () => { bouche.innerHTML = FACE.content(); sound('couic'); happy(); });
  });
  later(1.6, () => {
    const from = centerOf(panierEl), to = centerOf(cabaneBtn);
    game.panier.forEach((v, k) => later(k * .15, () => fly(itemSVG(v), from, to, { size: 7, dur: .6, endScale: .4 })
      .then(() => { game.cabane[v] = Math.min(SETTINGS.cabaneMax, (game.cabane[v] || 0) + 1); saveCabane(); pop(cabaneBtn); })));
    game.panier = []; panierEl.innerHTML = TOOL.panier([]);
  });
  later(3.6, startRound);
}

/* ====== La cabane des récoltes (gardée sur la tablette) ====== */
function loadCabane() { try { game.cabane = JSON.parse(store.get('potager.cabane') || '{}') || {}; } catch (e) { game.cabane = {}; } drawCabaneBtn(); }
function saveCabane() { store.set('potager.cabane', JSON.stringify(game.cabane)); drawCabaneBtn(); }
function drawCabaneBtn() {
  $('.icone', cabaneBtn).innerHTML = SHED();
  compteEl.innerHTML = Object.keys(VEGS).filter(v => game.cabane[v]).slice(0, 4).map(v => icon(VEG_ICON[v]())).join('');
}
cabaneBtn.onclick = () => {
  $('.cagettes', cabaneEl).innerHTML = Object.keys(VEGS).map(v =>
    `<div class="${game.cabane[v] ? '' : 'vide'}">${CRATE(v, game.cabane[v] || 0)}</div>`).join('');
  cabaneEl.classList.remove('hidden');
  gsap.fromTo($('.murs', cabaneEl), { scale: .7, opacity: 0 }, { scale: 1, opacity: 1, duration: .35, ease: 'back.out(2)' });
};
cabaneEl.onclick = () => cabaneEl.classList.add('hidden');

/* ====== Une partie ====== */
function chooseVeg() {
  const f = game.forced; game.forced = null;
  if (f && VEGS[f]) return f;
  return pick(Object.keys(VEGS).filter(v => v !== game.lastVeg));
}
function startRound() {
  Scope.reset();
  stopPour(); stopWater();
  if (cloud) { cloud.remove(); cloud = null; }
  game.round++;
  game.veg = chooseVeg(); game.lastVeg = game.veg;
  const fi = game.forcedImprevu; game.forcedImprevu = null;
  game.imprevu = IMPREVUS.includes(fi) ? fi : IMPREVUS[game.nImprevu++ % IMPREVUS.length];
  game.steps = stepsFor(game.imprevu);
  weeds = []; slug = null; lastDrawn = -1;
  Object.assign(game, { depth: 0, coups: 0, seeds: 0, fill: 0, wet: 0, stage: 0, items: [], panier: [], refus: 0, filling: false });
  trou.setAttribute('d', ''); tas.setAttribute('d', ''); rebouchePath.setAttribute('d', '');
  grainesG.innerHTML = ''; planteG.innerHTML = ''; gsap.set(mouille, { opacity: 0 }); gsap.set(soleil, { opacity: 1 });
  $('.h-bouche', herisson).innerHTML = FACE.content();
  if (game.parked) park(true);
  drawTools();
  game.phase = 'creuse';
  drawChemin(); updateTarget();
  say('legume'); happy(); sound('pop');
  later(1.8, () => { if (game.phase === 'creuse') refreshBubble(); });
  armHelp();
}

const stepsFor = imp => STEPS.map(k => k === 'imprevu' ? imp : k);
/* aller directement à une étape (liens de test : #v=tomate&s=recolte, #s=limace) */
function skipTo(step) {
  if (IMPREVUS.includes(step)) { game.imprevu = step; game.steps = stepsFor(step); }
  const order = game.steps.indexOf(step); if (order < 0) return;
  if (order > 0) { game.depth = 1; trou.setAttribute('d', HOLE(1)); tas.setAttribute('d', HEAP(1)); game.phase = 'seme'; }
  if (order > 1) { for (let k = 0; k < V().grains; k++) { const T = SPOTS.trou, gx = T.x + 3 + (T.w - 6) * (k + .5) / V().grains; grainesG.insertAdjacentHTML('beforeend', `<ellipse cx="${gx}" cy="${SOL + 6}" rx="1.1" ry=".75" fill="${V().graine}"/>`); } game.seeds = V().grains; game.phase = 'rebouche'; }
  if (order > 2) { game.phase = 'rebouche'; fillBy(1); Scope.reset(); game.phase = 'arrose'; }
  if (order > 3) { game.wet = 1; gsap.set(mouille, { opacity: 1 }); }
  if (step === 'recolte') { game.stage = 4; grainesG.innerHTML = ''; planteG.innerHTML = PLANT[game.veg](4, xsOf(game.veg)); harvestReady(); return; }
  setPhase(step);
}

/* ====== Repositionner ce qui flotte au-dessus du jardin quand l'écran change ====== */
addEventListener('resize', () => gsap.delayedCall(.05, () => {
  if (cloud && game.phase === 'soleil') placeCloud(cloud, SPOTS.soleil.x);
  game.items.forEach(it => { if (it.done) return; placeItem(it); gsap.set(it.node, it.out ? restOffset(it) : { x: 0, y: 0 }); });
  if (game.parked) park(true);
  lastDrawn = stepIndex(); if (game.steps.length) drawChemin();
  weeds.forEach(w => { if (!w.out) { placeAt(w.node, WEED, w.x); gsap.set(w.node, { x: 0, y: 0 }); } });
  if (slug && !slug.gone) { placeAt(slug.node, SLUG, SPOTS.limace.to); gsap.set(slug.node, { x: 0, y: 0 }); }
}));

/* ====== Démarrage ====== */
const hash = new URLSearchParams(location.hash.slice(1));
game.forced = hash.get('v'); game.forcedImprevu = hash.get('i');
loadCabane(); Mode.set(Mode.easy);
if (window.TheaKit) { TheaKit.dock($('.bar .kit')); if (TheaKit.buildIn) TheaKit.buildIn($('.bar')); }
startRound();
if (hash.get('s')) skipTo(hash.get('s'));
window.__potager = { game, skipTo, startRound, weeds: () => weeds, slug: () => slug };
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
