/* ====== Le potager de Théa : moteur ======
   Une partie = un légume, du sachet au panier : creuser à la pelle → verser les graines → reboucher au doigt →
   plonger l'arrosoir dans le tonneau et arroser → chasser le nuage → la plante pousse (sol en coupe) → récolter
   (tirer la racine vers le haut, ou décrocher le fruit) et tout mettre dans le panier → fête, puis partie suivante.
   Le hérisson montre dans sa bulle le légume, puis ce qu'il faut faire. Mauvais outil : il dit non de la tête, l'outil revient.
   Jamais de « faux ». Contenu : content.js ; dessins : art.js ; briques : gestes.js. */

const pelleEl = $('#pelle'), sachetEl = $('#sachet'), arrosoirEl = $('#arrosoir'), panierEl = $('#panier'),
  jardinEl = $('#jardin');
scene.innerHTML = SCENE();
const herisson = sid('herisson'), bulle = sid('bulle'), bulleIn = sid('bulle-in'), trou = sid('trou'), tas = sid('tas'),
  rebouchePath = sid('rebouche'), grainesG = sid('graines'), planteG = sid('plante'), mouille = sid('mouille'),
  parcelleHit = sid('parcelle-hit'), soleil = sid('soleil'), tonneau = sid('tonneau'),
  cible = sid('cible'), anneau = $('.anneau', sid('cible'));

/* ====== État ====== */
const game = {
  phase: 'creuse',  // choix | creuse | seme | oiseau | rebouche | arrose | averse | desherbe | limace | soleil | pousse | chenille | abeille | fouille | recolte | fete
  steps: [], imps: [], nImprevu: Math.floor(Math.random() * 2),  // étapes de cette partie (STEPS + ses imprévus), imprévus tirés
  choix: false,            // cette partie commence par choisir le bon sachet
  pos: [],                 // où poussent les plants de cette partie (1 à 4, récolte multiple) : { x, y } d'accroche
  fixe: false,             // #fixe (tests d'avant le 14/12/2026) : 3 plants, un imprévu herbes/limace à tour de rôle, ni choix, ni ami, ni commande
  commande: null, nextCmd: COMMANDE.des,   // fil rouge : { vegs, fait } (en mémoire seulement), partie où en proposer une
  pollen: new Set(), fouille: 0,           // courgette : fleurs butinées ; pomme de terre : creusé à la récolte (0 → 1)
  veg: null, lastVeg: null, round: 0, forced: null,
  depth: 0, coups: 0,      // creuser
  seeds: 0,                // graines versées
  fill: 0,                 // reboucher (0 → 1)
  water: 0, wet: 0,        // eau dans l'arrosoir (0 → capacite), terre arrosée (0 → 1)
  filling: false,
  stage: 0,                // stade de pousse 0 → 4
  items: [],               // récoltes : { v, i, node, d, out, done }
  panier: [],              // ce qui est dans le panier (cette partie)
  refus: 0,                // gestes refusés (pour les tests)
  essais: 0,               // essais manqués dans l'étape en cours (assistance progressive)
};
const V = () => VEGS[game.veg];
let heapDrawn = -1;
const setHeap = h => { h = Math.round(h * 40) / 40; if (h !== heapDrawn) { heapDrawn = h; tas.innerHTML = HEAP_SVG(h); } };   // ne redessine que si ça change
const xsOf = () => game.pos.map(p => p.x);
/* Assistance progressive (13/12/2026) : chaque essai manqué dans une étape rend la suite plus tolérante (seuils
   divisés, aimants agrandis, jusqu'à ×2) et fait bouger le bouton 👆 — sans jamais montrer l'aide toute seule. */
const aid = () => 1 + Math.min(game.essais, 3) / 3;
function essai() { game.essais++; if (game.essais >= 2) aide.nudge(); }

/* ====== Le hérisson et sa bulle ====== */
function say(key) {
  bulleIn.innerHTML = STEP_ICON[key](game.veg, game);
  gsap.set(bulle, { opacity: 1 });
  Scope.run(() => gsap.fromTo(bulle, { scale: .4 }, { scale: 1, duration: .35, ease: 'back.out(3)', transformOrigin: '45% 100%', smoothOrigin: false }));
}
function bubbleFor() {
  const p = game.phase;
  if (p === 'arrose' && game.water < .2) return 'remplir';
  return STEP_ICON[p] ? p : null;
}
const refreshBubble = () => { const k = bubbleFor(); if (k) say(k); updateTarget(); };

/* ====== Cadrage d'un jardin haut (portrait, téléphone surtout ; 13/12/2026) ======
   Sous le sol on ne voit que la terre utile : le trou et les racines (SPOTS.terre unités ; plus de frise depuis le 13/12/2026,
   le hérisson montre l'étape). Le viewBox fait 120 × (SOL + terre) : un jardin large (paysage) est calé sur cette hauteur
   (le décor déborde sur les côtés) ; un jardin haut (portrait, téléphone) est calé sur sa largeur, le bas visible reste
   SOL + terre et tout le reste va au ciel. Tout se place par getScreenCTM (svgPt, toUnits, U). */
function cadre() {
  const r = jardinEl.getBoundingClientRect(); if (!r.width || !r.height) return;
  const VH = SOL + SPOTS.terre, hu = 120 * r.height / r.width;   // hauteur visible en unités quand la largeur commande
  const y = hu > VH ? VH - VH / 2 - hu / 2 : 0;   // bas visible = SOL + terre
  scene.setAttribute('viewBox', `0 ${y.toFixed(2)} 120 ${VH}`);
  placeSun();
}
/* Le soleil : haut dans le ciel, au centre (Alban, 13/12/2026 : « un poil moins haut et au centre »). Centré dans la largeur
   visible, son centre à 20 % de la hauteur visible (au moins son halo sous le haut). Si ses rayons touchaient la plante au
   stade 4 (tomate tuteurée en paysage : le ciel n'a que 50 unités), il se décale juste à droite de la parcelle, un peu plus
   haut pour ne pas toucher le tonneau. Fixé par partie (game.veg) : il ne bouge pas pendant la pousse. Le nuage et l'aide
   lisent sunAt. */
const sunAt = { x: SPOTS.soleil.x, y: SPOTS.soleil.y };
function placeSun() {
  const r = jardinEl.getBoundingClientRect(); if (!r.width || !r.height) return;
  const tl = toUnits(r.left, r.top), br = toUnits(r.right, r.bottom), R = SPOTS.soleil.rayons;
  const cime = (VEGS[game.veg] || {}).cime ?? 36, P = SPOTS.parcelle;
  let x = (tl.x + br.x) / 2, y = tl.y + Math.max((br.y - tl.y) * SPOTS.soleil.haut, R + 1);
  if (y + R > cime - 1 && x + R > P.x && x - R < P.x + P.w) { x = Math.min(P.x + P.w + R, br.x - R - 1); y = Math.min(y, tl.y + R + 6); }
  sunAt.x = +x.toFixed(2); sunAt.y = +y.toFixed(2);
  soleil.setAttribute('transform', `translate(${sunAt.x} ${sunAt.y})`);
}
/* ====== L'anneau en pointillés : où agir (la parcelle, le haut du tonneau) ====== */
// les pointillés avancent à pas (≈ 8 pas/s, comme des fourmis ; 13 pas/s dépassaient le budget de repeinte du jardin agrandi) : chaque pas repeint le jardin, 60 fois/s c'était trop pour la tablette (FRAMEWORK § 17) ;
// arrêtés quand l'anneau est caché
const fourmis = gsap.to(anneau, { attr: { 'stroke-dashoffset': -7.6 }, duration: 1.2, repeat: -1, ease: 'steps(10)', paused: true });
function updateTarget() {
  const P = SPOTS.parcelle, T = SPOTS.tonneau;
  let b = null;
  if (['creuse', 'seme', 'rebouche', 'fouille'].includes(game.phase)) b = [P.x - 2, SOL - 12, P.w + 4, 17];
  else if (game.phase === 'arrose') {
    if (game.filling) b = null;
    else if (game.water < .2) b = [T.x - 1.5, T.y - 4.5, T.w + 3, 10];   // le haut du tonneau : y plonger l'arrosoir
    else b = [P.x - 2, SOL - 12, P.w + 4, 17];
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
/* hérisson peint : une tête par expression, on montre l'une ou l'autre (opacité, aucun repeint coûteux) */
const tetes = () => ({ o: $('.t-ouvert', herisson), d: $('.t-dort', herisson), c: $('.t-croque', herisson) });
function tete(k) { const t = tetes(); if (!t.o) return false; gsap.set(t.o, { opacity: k === 'o' ? 1 : 0 }); gsap.set(t.d, { opacity: k === 'd' ? 1 : 0 }); gsap.set(t.c, { opacity: k === 'c' ? 1 : 0 }); return true; }
function cligne() {
  if (game.phase === 'fete') return;
  if (tetes().o) { tete('d'); gsap.delayedCall(.14, () => game.phase !== 'fete' && tete('o')); return; }
  const o = $('.h-oeil', herisson); if (o) gsap.fromTo(o, { scaleY: 1 }, { scaleY: .1, duration: .08, yoyo: true, repeat: 1, transformOrigin: '50% 50%' });
}
gsap.to({}, { duration: 3.2, repeat: -1, onRepeat: cligne });
/* croquer : bouche ouverte / fermée trois fois (peint), ou la bouche dessinée */
function croque() {
  sound('croque');
  if (tetes().o) { Scope.run(() => gsap.timeline().call(tete, ['c']).call(tete, ['o'], .13).call(tete, ['c'], .26).call(tete, ['o'], .39).call(tete, ['c'], .52).call(tete, ['o'], .7)); return; }
  const bouche = $('.h-bouche', herisson);
  bouche.innerHTML = FACE.mange(); later(.5, () => { bouche.innerHTML = FACE.content(); });
}

/* ====== L'étagère ====== */
const drawTools = () => {
  pelleEl.innerHTML = TOOL.pelle();
  sachetEl.innerHTML = TOOL.sachet(game.veg);
  drawCan();
  panierEl.innerHTML = TOOL.panier(game.panier);
};
const drawCan = () => { arrosoirEl.innerHTML = TOOL.arrosoir(Math.min(1, game.water / SETTINGS.capacite)); };

/* Les outils : attrapables seulement à leur étape (l'arrosoir : toujours, sauf pendant la plongée), et une seule pose de
   repos. restTools : chaque outil qu'on ne tient pas et qui n'est pas en action reprend sa case dans l'étagère du bas
   (changement de partie, rotation, barre d'adresse). L'arrosoir rempli y revient aussi (13/12/2026 : tous les outils en bas). */
const syncTools = () => [pelleDrag, sachetDrag, canDrag].forEach(d => d.sync());
function restTools() {
  [pelleDrag, sachetDrag].forEach(d => { if (!d.isPressed && !d.busy()) d.rest(); });
  if (canDrag.isPressed || canDrag.busy() || game.filling || waterCall) return;
  canDrag.rest();
}

/* ====== Aide : seulement sur demande (bouton 👆 du kit) ======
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
    case 'creuse': case 'fouille': return { node: pelleEl, to: plot };
    case 'choix': { const c = sachets.find(c => c.v === game.veg && !c.gone); return c ? { node: c.node, to: centerOf(herisson) } : null; }
    case 'oiseau': return bird && !bird.gone ? { node: bird.ep, to: centerOf(bird.node) } : null;
    case 'chenille': return chen && !chen.gone ? { node: chen.node, to: svgPt(SPOTS.chou, SOL - 2) } : null;
    case 'abeille': { const i = game.pos.findIndex((p, k) => !game.pollen.has(k)); return bee && i >= 0 ? { node: bee.node, to: svgPt(game.pos[i].x, 44) } : null; }
    case 'seme': return { node: sachetEl, to: plot };
    case 'rebouche': return { node: parcelleHit, to: svgPt(SPOTS.trou.x + SPOTS.trou.w, SOL), from: svgPt(SPOTS.trou.x, SOL), rub: true };
    case 'arrose':
      if (game.water < .2) return { node: arrosoirEl, to: svgPt(SPOTS.tonneau.x + SPOTS.tonneau.w / 2, SPOTS.tonneau.bord - 2) };
      return { node: arrosoirEl, to: svgPt(SPOTS.parcelle.cx + 6, SOL - 14) };
    case 'soleil': return cloud ? { node: cloud, to: svgPt(sunAt.x + 34, sunAt.y) } : null;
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
    return TheaKit.show({ on: [node || pt(t.from), pt(t.to)].filter(Boolean), from: t.from ? pt(t.from) : node, to: pt(t.to), pad: 1.5, min: 10 });
  }
  ghost(t.from || centerOf(t.node), t.to, { rub: !!t.rub });
}

/* ====== Changer d'étape ====== */
function setPhase(p) {
  if (p === game.phase && ['desherbe', 'limace', 'soleil', 'oiseau', 'averse', 'chenille', 'abeille'].includes(p)) return;   // déjà lancée (deux fins de geste presque en même temps)
  game.phase = p; game.essais = 0; syncTools();
  refreshBubble();
  armHelp();
  if (p === 'soleil') { if (cloud) cloudFree(); else cloudIn(); }   // après l'averse : son nuage cache le soleil
  if (p === 'desherbe') weedsIn();
  if (p === 'limace') slugIn();
  if (p === 'choix') choixIn();
  if (p === 'oiseau') oiseauIn();
  if (p === 'averse') averseIn();
  if (p === 'chenille') chenilleIn();
  if (p === 'abeille') abeilleIn();
}
const nextAfter = p => game.steps[game.steps.indexOf(p) + 1];

/* ====== 1. Creuser à la pelle ====== */
function digBy(amount) {
  if (game.phase === 'fouille') return fouilleBy(amount);
  if (game.phase !== 'creuse' || game.depth >= 1) return;
  const before = Math.floor(game.depth * SETTINGS.coups);
  game.depth = Math.min(1, game.depth + amount);
  trou.setAttribute('d', HOLE(game.depth));
  const now = Math.floor(game.depth * SETTINGS.coups);
  for (let k = before; k < now; k++) scoop(k + 1);
  armHelp();
  if (game.depth >= 1) { later(.25, () => setPhase(nextAfter('creuse'))); return true; }
}
function scoop(n) {
  sound('pelle');
  const from = svgPt(SPOTS.trou.x + SPOTS.trou.w / 2, SOL + 2), to = svgPt(SPOTS.tas.x + SPOTS.tas.w / 2, SOL - 3);
  fly(CLOD(), from, to, { size: 5, dur: .45 }).then(() => { setHeap(n / SETTINGS.coups); pop(tas); });
}
/* aidé : la pelle lâchée sur la parcelle (geste approximatif) donne d'elle-même la pelletée commencée */
function scoopAssist() {
  const k = game.phase === 'fouille' ? 'fouille' : 'depth', next = (Math.floor(game[k] * SETTINGS.coups + 1e-6) + 1) / SETTINGS.coups;
  pelleDrag.act(gsap.timeline()
    .to(pelleEl, { rotation: -40, duration: .18, ease: 'power2.in' })
    .call(Scope.bind(() => digBy(next - game[k] + .001)))
    .to(pelleEl, { x: 0, y: 0, scale: 1, rotation: 0, duration: .4, ease: 'back.out(1.6)' }));
}
const pelleDrag = toolDrag(pelleEl, {
  onMove(d) {
    const over = overPlot(d.pointerX, d.pointerY);
    gsap.to(pelleEl, { rotation: over ? -25 : 0, duration: .15 });
    if (over && ['creuse', 'fouille'].includes(game.phase) && digBy(Math.hypot(d.deltaX, d.deltaY) * aid() / (SPOTS.trou.w * U() * SETTINGS.creuse))) d.endDrag();
  },
  onDrop(d) {
    const over = overPlot(d.pointerX, d.pointerY);
    if (over && (game.phase === 'creuse' && game.depth < 1 || game.phase === 'fouille' && game.fouille < 1)) { scoopAssist(); return true; }
    if (!over && ['creuse', 'fouille'].includes(game.phase)) essai();   // (le trou fini pendant le geste : elle rentre, sans « non »)
    return false;
  },
  allowed: () => game.phase === 'creuse' || game.phase === 'fouille',
  onRefuse: () => non(pelleEl),
  onTap() {
    if (game.phase === 'creuse' || game.phase === 'fouille') hop(pelleEl, svgPt(SPOTS.parcelle.cx, SOL));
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
    later(.6, () => setPhase(nextAfter('seme')));
  }
}
function pourRest() {
  const n = V().grains - game.seeds;
  sachetDrag.act(gsap.timeline()
    .to(sachetEl, { rotation: 150, duration: .2 })
    .call(Scope.bind(() => { for (let k = 0; k < n; k++) later(k * .18, pourTick); }))
    .to(sachetEl, { x: 0, y: 0, scale: 1, rotation: 0, duration: .45, ease: 'back.out(1.4)', delay: n * .18 + .25 }));
}
function startPour() { if (!pourCall) pourCall = gsap.to({}, { duration: .2, repeat: -1, onRepeat: pourTick }); }
function stopPour() { if (pourCall) { pourCall.kill(); pourCall = null; } if (!sachetDrag.busy()) gsap.to(sachetEl, { rotation: 0, duration: .2 }); }
const sachetDrag = toolDrag(sachetEl, {
  onMove(d) {
    const over = overPlot(d.pointerX, d.pointerY, { top: 36 });
    if (over && game.phase === 'seme') { gsap.to(sachetEl, { rotation: 150, duration: .25 }); startPour(); }
    else stopPour();
  },
  onDrop(d) {
    stopPour();
    const over = overPlot(d.pointerX, d.pointerY, { top: 36 });
    // aidé : lâché au-dessus de la parcelle, le sachet reste penché et finit de verser, puis rentre
    if (over && game.phase === 'seme' && game.seeds < V().grains) { pourRest(); return true; }
    if (!over && game.phase === 'seme') essai();
    return false;
  },
  allowed: () => game.phase === 'seme',
  onRefuse: () => non(sachetEl),
  onTap() {
    if (game.phase === 'seme') hop(sachetEl, svgPt(SPOTS.parcelle.cx, SOL));
  },
});

/* ====== 3. Reboucher en frottant la terre du doigt ====== */
function fillBy(amount, p) {
  if (game.phase !== 'rebouche' || game.fill >= 1) return;
  game.fill = Math.min(1, game.fill + amount);
  const f = game.fill;
  trou.setAttribute('d', HOLE(game.depth * (1 - f)));
  setHeap(1 - f);
  const T = SPOTS.trou;
  rebouchePath.setAttribute('d', f > .02 ? `M${T.x} ${SOL} Q${T.x + T.w / 2} ${SOL + T.prof * 2 * game.depth * (1 - f)} ${T.x + T.w} ${SOL} Q${T.x + T.w / 2} ${SOL - 2.4 * f} ${T.x} ${SOL}Z` : '');
  sound('terre', 260);
  if (p && Math.random() < .3) fly(CLOD(), { x: p.x, y: p.y }, { x: p.x + rand(-vm(3), vm(3)), y: p.y + vm(3) }, { size: 2.4, dur: .3, fall: true });
  armHelp();
  if (f >= 1) { sparkle(svgPt(SPOTS.parcelle.cx, SOL).x, svgPt(SPOTS.parcelle.cx, SOL).y, 6); later(.4, () => setPhase(nextAfter('rebouche'))); }
}
const rubProxy = el('div'); rubProxy.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px'; itemsEl.appendChild(rubProxy);
let rubHand = null;
Draggable.create(rubProxy, {
  type: 'x,y', trigger: parcelleHit, zIndexBoost: false, minimumMovement: 1,
  onPress() {
    if (game.phase !== 'rebouche') return;
    rubHand = el('div', 'flyer', HAND()); fx.appendChild(rubHand); rubHand.style.width = rubHand.style.height = '10vmin';
    gsap.set(rubHand, { x: this.pointerX, y: this.pointerY, xPercent: -40, yPercent: -20 });
  },
  onDrag() {
    if (rubHand) gsap.set(rubHand, { x: this.pointerX, y: this.pointerY });
    if (game.phase === 'rebouche' && overPlot(this.pointerX, this.pointerY, { top: 18, bottom: 22 }))
      fillBy(Math.hypot(this.deltaX, this.deltaY) * aid() / (SPOTS.trou.w * U() * SETTINGS.rebouche), { x: this.pointerX, y: this.pointerY });
  },
  onRelease() {
    if (rubHand) { rubHand.remove(); rubHand = null; } gsap.set(rubProxy, { x: 0, y: 0 });
    // aidé : déjà bien frotté (60 %) → la terre finit de retomber d'elle-même ; sinon l'essai rend la suite plus facile
    if (game.phase !== 'rebouche' || !this.isDragging) return;
    if (game.fill >= 1) return;
    if (game.fill >= .6) { const r = 1 - game.fill; for (let k = 0; k < 4; k++) later(.1 + k * .12, () => fillBy(r / 4 + .001)); }
    else essai();
  },
  onClick() {
    if (game.phase === 'rebouche') fillBy(.08, { x: this.pointerX, y: this.pointerY });
    else if (game.phase === 'creuse' || game.phase === 'seme') { pop(bulle); aide.nudge(); }   // taper la terre sans outil : le guide réagit, le bouton 👆 bouge
  },
});

/* ====== 4. Remplir l'arrosoir : le plonger dans le tonneau (glouglou, il ressort plein), puis arroser ======
   13/12/2026 : le robinet (moche, et « poser dessous puis taper » trop compliqué à 3 ans) est retiré. On glisse l'arrosoir
   dans le tonneau d'eau de pluie, il plonge (le bord avant du tonneau cache ce qui est sous l'eau), des bulles remontent,
   il ressort plein, s'égoutte et revient plein dans sa case de l'étagère du bas. Lâché près du tonneau : il y va tout seul. */
function canSize() { return arrosoirEl.getBoundingClientRect().width / (gsap.getProperty(arrosoirEl, 'scale') || 1); }
/* transform (pixels) qui pose l'arrosoir centré en x, le bas de sa case en bas, large de w (unités du jardin) */
function canPose(x, bas, w) {
  const s = w * U() / canSize();
  const x0 = gsap.getProperty(arrosoirEl, 'x'), y0 = gsap.getProperty(arrosoirEl, 'y');
  const c = centerOf(arrosoirEl), nat = { x: c.x - x0, y: c.y - y0 };
  const g = svgPt(x, bas), h = canSize() * s;
  return { x: g.x - nat.x, y: g.y - h / 2 - nat.y, scale: s, rotation: 0 };
}
/* ce qui passe sous le bord avant du tonneau est caché (clip-path de la case de l'arrosoir, droit pendant la plongée) */
function clipCan() {
  const r = arrosoirEl.getBoundingClientRect(), s = gsap.getProperty(arrosoirEl, 'scale') || 1;
  const hid = Math.max(0, r.bottom - svgPt(0, SPOTS.tonneau.bord).y) / s;
  arrosoirEl.style.clipPath = hid > .5 ? `inset(-50% -50% ${hid.toFixed(1)}px -50%)` : '';
}
/* des bulles remontent à la surface de l'eau (transform + opacité seulement) */
function bulles(n = 2) {
  const T = SPOTS.tonneau, cx = T.x + T.w / 2;
  for (let k = 0; k < n; k++) {
    const p = svgPt(cx + rand(-6, 6), rand(T.eau + .4, T.bord - .4)), u = U(), b = el('div', 'flyer', BUBBLE()); fx.appendChild(b);
    b.style.width = b.style.height = (rand(1.2, 2.2) * u) + 'px';
    Scope.run(() => gsap.timeline({ onComplete: () => b.remove() })
      .set(b, { x: p.x, y: p.y, xPercent: -50, yPercent: -50, scale: .4, opacity: .95 })
      .to(b, { y: p.y - rand(.6, 1.6) * u, x: p.x + rand(-1, 1) * u, scale: 1.1, duration: rand(.35, .5), ease: 'power1.out' })   // à la surface : l'eau ne dépasse jamais du bord
      .to(b, { scale: 1.5, opacity: 0, duration: .12 }));
  }
}
function dunk() {
  if (game.filling) return;
  if (game.water >= SETTINGS.capacite - .01) return bump(arrosoirEl);
  const T = SPOTS.tonneau, cx = T.x + T.w / 2;
  game.filling = true; stopHop(arrosoirEl); canDrag.disable(); updateTarget();
  const haut = canPose(cx, T.y - 1, 13), bas = canPose(cx, T.bord + 4, 13);   // il entre par la grande ouverture, en partie sous le bord avant
  Scope.run(() => {
    const tl = gsap.timeline({ onComplete: Scope.bind(() => {
      arrosoirEl.style.clipPath = '';
      const b = arrosoirEl.getBoundingClientRect();   // il s'égoutte au-dessus du tonneau
      for (let k = 0; k < 3; k++) fly(DROP(), { x: b.left + b.width * rand(.3, .7), y: b.bottom - b.height * .12 }, { x: b.left + b.width * rand(.3, .7), y: svgPt(0, T.bord).y }, { size: 1.8, dur: .3, fall: true });
      game.filling = false; canDrag.enable(); armHelp();
      canDrag.act(gsap.to(arrosoirEl, { x: 0, y: 0, scale: 1, rotation: 0, duration: .6, ease: 'back.out(1.4)' }));   // retour dans sa case (hors Scope)
      refreshBubble();
    }) });
    tl.to(arrosoirEl, { ...haut, duration: .3, ease: 'power2.out' })
      .to(arrosoirEl, { y: bas.y, duration: .32, ease: 'power2.in', onUpdate: clipCan })
      .call(() => { sound('glouglou'); const p = svgPt(cx, T.bord); burst(p.x, p.y, () => DROP(), 6, 2); })
      .to(game, { water: SETTINGS.capacite, duration: SETTINGS.remplir, ease: 'none', onUpdate: drawCan }, '>')
      .to(arrosoirEl, { y: bas.y - .8 * U(), duration: SETTINGS.remplir / 6, ease: 'sine.inOut', yoyo: true, repeat: 5, onUpdate: clipCan }, '<');
    for (let k = 0; k < 7; k++) tl.call(bulles, [2], `<+=${k ? SETTINGS.remplir / 7 : 0}`);
    tl.to(arrosoirEl, { y: haut.y - 1.5 * U(), duration: .35, ease: 'power2.out', onUpdate: clipCan }, '>');
  });
}

let waterCall = null;
function waterTick() {
  if (game.phase !== 'arrose' || game.water <= 0) { stopWater(); if (!canDrag.isDragging && game.phase === 'arrose') canHome(); refreshBubble(); return; }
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
function startWater() { if (!waterCall && game.wet < 1) { waterCall = gsap.to({}, { duration: .12, repeat: -1, onRepeat: waterTick }); gsap.to(arrosoirEl, { rotation: -35, duration: .2 }); } }
function stopWater() { if (waterCall) { waterCall.kill(); waterCall = null; } gsap.to(arrosoirEl, { rotation: 0, duration: .2 }); }
const canHome = () => { gsap.to(arrosoirEl, { x: 0, y: 0, scale: 1, rotation: 0, duration: .45, ease: 'back.out(1.4)' }); };
// aimant du tonneau (tolérant) : tout le coin à droite de la parcelle, de bien au-dessus du tonneau jusque dans la terre
// (l'arrosoir arrive de l'étagère du bas)
const overBarrel = d => { const u = toUnits(d.pointerX, d.pointerY), P = SPOTS.parcelle, T = SPOTS.tonneau;
  return hitTest(d.pointerX, d.pointerY, tonneau, vm(8)) || u.x > P.x + P.w + 1 && u.x < T.x + T.w + 8 && u.y > T.y - 18 && u.y < SOL + 24; };
// au-dessus de la parcelle pour arroser (tolérant)
const overWater = d => { const u = toUnits(d.pointerX, d.pointerY), P = SPOTS.parcelle; return u.x > P.x - 10 && u.x < P.x + P.w + 12 && u.y < SOL + 2 && u.y > SOL - 55; };
let refusedThisDrag = false;
const canDrag = toolDrag(arrosoirEl, {
  allowed: () => !game.filling,
  onPress() { refusedThisDrag = false; },
  onMove(d) {
    if (!overWater(d)) return stopWater();
    if (game.phase === 'arrose' && game.water > 0) return startWater();
    stopWater();
    if (!refusedThisDrag && game.water > 0 && ['creuse', 'seme', 'rebouche'].includes(game.phase)) { refusedThisDrag = true; non(); }
    if (!refusedThisDrag && game.phase === 'arrose' && game.water <= 0) { refusedThisDrag = true; bump(tonneau); refreshBubble(); }
  },
  onDrop(d) {
    stopWater();
    if (overBarrel(d) && game.water < SETTINGS.capacite - .01) { dunk(); return true; }
    // aidé : lâché plein au-dessus de la parcelle, il reste penché et finit d'arroser, puis rentre
    if (overWater(d) && game.phase === 'arrose' && game.water > 0 && game.wet < 1) { startWater(); return true; }
    if (game.phase === 'arrose') essai();
    return false;
  },
  onTap() {
    if (game.filling) return;
    const T = SPOTS.tonneau;
    hop(arrosoirEl, game.water < .2 ? svgPt(T.x + T.w / 2, T.bord - 4) : svgPt(SPOTS.parcelle.cx, SOL - 12));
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
        // elle résiste (bouge moins que le doigt), puis sort d'un coup ; tirer en biais vers le haut compte aussi
        if (upPull(this) > SETTINGS.arrache * U() / aid()) return pullWeed(w, this);
        gsap.set(w.node, { x: this.x * .12, y: Math.min(0, this.y) * .4, rotation: Math.sin(this.y / 6) * 6 });
      },
      onDragEnd() {
        if (w.out) return;
        // aidé : bien tirée vers le haut (60 %) puis lâchée → elle sort quand même
        if (upPull(this) > SETTINGS.arrache * U() * .6 / aid()) return pullWeed(w);
        essai(); gsap.to(w.node, { x: 0, y: 0, rotation: 0, scale: 1, duration: .5, ease: 'elastic.out(1, .5)' });
      },
      onClick() { jig(w.node); },
    })[0];
    return w;
  });
  const mine = weeds;
  Scope.run(() => () => mine.forEach(w => { w.d.kill(); w.node.remove(); }));
}
/* combien on a tiré vers le haut (le haut compte entier, le côté un peu) */
const upPull = d => -d.y + Math.abs(d.x) * .35;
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
  // loin de la parcelle : lâchée hors de la planche, ou emportée assez loin d'un côté (tolérant)
  const away = (u, dx) => u.x < P.x - 2 || u.x > P.x + P.w + 2 || Math.abs(dx) > SETTINGS.limaceLoin * U() / aid();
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
    type: 'x,y', zIndexBoost: true, minimumMovement: 3,
    onPress() { stopHop(node); gsap.killTweensOf(node); stopMiam(); gsap.set(node, { scaleY: 1, scale: 1.1 }); },
    onDragEnd() {
      const u = toUnits(this.pointerX, this.pointerY);
      if (away(u, this.x)) return leave(Math.abs(u.x - L.to) < 8 ? L.to + Math.sign(this.x || -1) * 30 : u.x);
      // reposée sur la parcelle : elle y retourne
      essai(); gsap.to(node, { x: 0, y: 0, scale: 1, duration: .5, ease: 'elastic.out(1, .6)' });
    },
    onClick() {
      gsap.set(node, { scale: 1 });
      hop(node, svgPt(L.from - 16, SOL - 3));
    },
  })[0];
  Scope.run(() => () => { me.d.kill(); node.remove(); });
}

/* ====== Plus de jeu (14/12/2026, Alban : « trop répétitif ») ======
   Des choses posées dans le jardin pour une étape (sachets à choisir, oiseau et épouvantail, chenille et chou, abeille, ami) :
   placées en unités du jardin (placeAt), pose de repos x = y = 0, replacées par relayout ; tout vit dans Scope. */
const extras = new Set();   // { node, I, x, y, d } : à replacer au redimensionnement
function extra(node, I, x, y = SOL) {
  const e = { node, I, x, y }; extras.add(e); itemsEl.appendChild(node); placeAt(node, I, x, y);
  Scope.run(() => () => { extras.delete(e); if (e.d) e.d.kill(); node.remove(); });
  return e;
}
const backHome = (node, then) => gsap.to(node, { x: 0, y: 0, scale: 1, rotation: 0, duration: .55, ease: 'elastic.out(1, .6)', onComplete: then });
/* transform qui amène le centre d'un objet posé (pose de repos x = y = 0) sur le point p de l'écran */
const toward = (node, p) => { const c = centerOf(node), x0 = gsap.getProperty(node, 'x'), y0 = gsap.getProperty(node, 'y'); return { x: p.x - (c.x - x0), y: p.y - (c.y - y0) }; };
/* animation sans fin jouée par le navigateur sur une propriété à part (scale, rotate, translate) : rastérisée une fois (FRAMEWORK § 17) */
const boucle = (node, kf, ms) => node.animate(kf, { duration: ms, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });

/* --- Choisir le bon sachet : trois sachets debout sur la planche, on donne au hérisson celui du légume de sa bulle --- */
let sachets = [];
const SACHET_I = { vb: [-6, -12.6, 12, 12.6] };
function choixIn() {
  if (game.phase !== 'choix' || sachets.length) return;   // (lancé au début de la partie, ou par #s=choix)
  const vs = shuffle([game.veg, ...shuffle(Object.keys(VEGS).filter(v => v !== game.veg)).slice(0, 2)]);
  sachetEl.style.visibility = 'hidden';   // la case du sachet attend le bon
  sachets = vs.map((v, i) => {
    const c = extra(el('div', 'item sachet-choix', TOOL.sachet(v)), SACHET_I, SPOTS.sachets[i]);
    c.v = v; c.gone = false;
    Scope.run(() => gsap.from(c.node, { y: -vm(12), opacity: 0, duration: .5, delay: .12 * i, ease: 'bounce.out' }));
    c.d = Draggable.create(c.node, {
      type: 'x,y', zIndexBoost: true, minimumMovement: 3,
      onPress() { stopHop(c.node); gsap.killTweensOf(c.node); gsap.set(c.node, { scale: 1.1 }); },
      onRelease() { if (!this.isDragging) gsap.to(c.node, { scale: 1, duration: .15 }); },
      onDragEnd() {
        const u = toUnits(this.pointerX, this.pointerY), P = SPOTS.parcelle;
        // donné : vers le hérisson, vers l'étagère, ou sorti de la planche (tolérant)
        const donne = u.x < P.x - 2 || u.x > P.x + P.w + 2 || u.y > SOL + 4 || hitTest(this.pointerX, this.pointerY, herisson, vm(3));
        if (!donne) { essai(); return backHome(c.node); }
        if (c.v !== game.veg) { non(); essai(); return backHome(c.node); }   // pas celui-là : le hérisson dit non, le sachet revient
        choisi(c);
      },
      onClick() { jig(c.node); },
    })[0];
    return c;
  });
}
function choisi(c) {
  c.gone = true; c.d.disable(); c.node.style.pointerEvents = 'none';
  sound('ding'); happy(); armHelp();
  const r = c.node.getBoundingClientRect(); sparkle(r.left + r.width / 2, r.top + r.height / 2, 6);
  c.node.style.visibility = 'hidden';
  // le bon sachet va dans sa case de l'étagère ; les autres s'effacent
  fly(TOOL.sachet(c.v), { x: r.left + r.width / 2, y: r.top + r.height / 2 }, centerOf(sachetEl), { size: { w: r.width, h: r.height }, dur: .55 })
    .then(() => { sachetEl.style.visibility = ''; });
  sachets.filter(o => o !== c).forEach(o => { o.gone = true; o.d.disable(); o.node.style.pointerEvents = 'none'; Scope.run(() => gsap.to(o.node, { opacity: 0, scale: .6, duration: .35 })); });
  later(.8, () => setPhase(nextAfter('choix')));
}

/* --- L'oiseau picore les graines du trou : agiter l'épouvantail (ou taper l'oiseau), il s'envole --- */
let bird = null;
function oiseauIn() {
  const O = SPOTS.oiseau;
  const ep = extra(el('div', 'item epouvantail', icon(EPOUVANTAIL.svg(), EPOUVANTAIL.vb.join(' '))), EPOUVANTAIL, SPOTS.droite);
  const b = extra(el('div', 'item oiseau', icon(OISEAU_VOL.svg(), OISEAU.vb.join(' '))), OISEAU, O.x);
  const me = bird = { node: b.node, ep: ep.node, gone: false, anim: null };
  b.node.style.transformOrigin = '60% 100%';
  sound('pop');
  Scope.run(() => gsap.timeline()
    .from(ep.node, { scaleY: 0, transformOrigin: '50% 100%', duration: .5, ease: 'back.out(2)' })
    .from(b.node, { x: (O.from - O.x) * U(), y: -30 * U(), duration: 1.3, ease: 'power1.out' }, 0)
    .call(() => { if (me.gone) return; b.node.innerHTML = icon(OISEAU.svg(), OISEAU.vb.join(' ')); me.anim = boucle(b.node, { rotate: ['0deg', '16deg'] }, 240); }));
  const shoo = () => {
    if (me.gone) return; me.gone = true;
    if (me.anim) me.anim.cancel();
    b.node.style.pointerEvents = 'none'; ep.d.disable(); ep.node.style.pointerEvents = 'none';
    b.node.innerHTML = icon(OISEAU_VOL.svg(), OISEAU.vb.join(' '));
    sound('vent'); happy(); armHelp();
    Scope.run(() => gsap.to(b.node, { x: `+=${vm(45)}`, y: `-=${vm(40)}`, opacity: 0, duration: 1.1, ease: 'power1.in' }));
    later(.5, () => backHome(ep.node));
    later(1.4, () => { Scope.run(() => gsap.to(ep.node, { opacity: 0, duration: .4 })); setPhase(nextAfter('oiseau')); });
  };
  me.shoo = shoo;
  b.node.addEventListener('pointerdown', shoo);   // taper l'oiseau : il s'envole aussi
  ep.d = Draggable.create(ep.node, {
    type: 'x,y', zIndexBoost: true, minimumMovement: 3,
    onPress() { stopHop(ep.node); gsap.killTweensOf(ep.node); },
    onDrag() {
      gsap.set(ep.node, { rotation: gsap.utils.clamp(-18, 18, this.x / U() * 3) });
      if (Math.hypot(this.x, this.y) > 4 * U() / aid()) shoo();   // agité ou approché : l'oiseau a peur
    },
    onDragEnd() { if (!me.gone) essai(); backHome(ep.node); },
    onClick() { hop(ep.node, centerOf(b.node)); },
  })[0];
}

/* --- L'averse : un nuage de pluie arrose à la place de l'arrosoir, puis il cache le soleil (on le pousse) --- */
function averseIn() {
  cloud = el('div', 'item nuage pluie', RAINCLOUD()); itemsEl.appendChild(cloud);
  placeCloud(cloud, sunAt.x); cloud.style.pointerEvents = 'none';
  const P = SPOTS.parcelle, c0 = cloud;
  Scope.run(() => {
    gsap.from(c0, { x: -vm(40), opacity: 0, duration: .9, ease: 'power2.out' });
    gsap.to(soleil, { opacity: .45, duration: .6 });
    gsap.to({}, { duration: .14, repeat: 18, delay: 1, onRepeat: () => {
      const r = c0.getBoundingClientRect();
      for (let k = 0; k < 2; k++) fly(DROP(), { x: r.left + r.width * rand(.2, .8), y: r.top + r.height * .75 }, svgPt(rand(P.x + 2, P.x + P.w - 2), SOL), { size: 1.8, dur: .45, fall: true });
      sound('eau', 650);
    } });
    gsap.to(mouille, { opacity: 1, duration: 2.4, delay: 1.1 });
  });
  later(3.9, () => { game.wet = 1; setPhase(nextAfter('averse')); });
}

/* --- La chenille sur les jeunes feuilles : la prendre et la poser sur la feuille de chou (gentil, elle y grignote) --- */
let chen = null;
function chenilleIn() {
  const mid = game.pos[Math.floor((game.pos.length - 1) / 2)].x, y = SOL - ({ radis: 4.6, carotte: 5.4, salade: 2.8, fraise: 4.4, tomate: 12, pois: 6, courgette: 4.6, patate: 4.6 }[game.veg] || 4);   // posée sur le haut des jeunes feuilles
  const ch = extra(el('div', 'item chou', icon(CHOU.svg(), CHOU.vb.join(' '))), CHOU, SPOTS.chou);
  ch.node.style.pointerEvents = 'none';
  const c = extra(el('div', 'item chenille', icon(CHENILLE.svg(), CHENILLE.vb.join(' '))), CHENILLE, mid, y);
  const node = c.node, me = chen = { node, gone: false, miam: null };
  node.style.transformOrigin = '50% 100%';
  const miam = () => { if (!me.miam && !(c.d && c.d.isPressed)) me.miam = boucle(node, { scale: ['1 1', '1.1 .88'] }, 340); };
  const stopMiam = () => { if (me.miam) { me.miam.cancel(); me.miam = null; } };
  Scope.run(() => gsap.timeline().from(ch.node, { scale: 0, duration: .4, ease: 'back.out(2)' })
    .from(node, { y: -vm(6), opacity: 0, duration: .5, ease: 'bounce.out' }, .2).call(miam));
  sound('pop');
  const P = SPOTS.parcelle;
  const away = (u, d) => u.x < P.x - 2 || u.x > P.x + P.w + 2 || u.y > SOL + 6 || Math.hypot(d.x, d.y) > SETTINGS.limaceLoin * 1.5 * U() / aid();
  const pose = () => {
    me.gone = true; c.d.disable(); node.style.pointerEvents = 'none'; stopMiam();
    sound('pop'); happy(); armHelp();
    const p = svgPt(SPOTS.chou, SOL - 1.5); sparkle(p.x, p.y, 5);
    Scope.run(() => gsap.timeline()
      .to(node, { x: (SPOTS.chou - mid) * U(), y: (SOL - .8 - y) * U(), scale: 1, rotation: 0, duration: .5, ease: 'power2.out' })
      .call(() => { me.miam = boucle(node, { scale: ['1 1', '1.1 .88'] }, 340); })
      .to([node, ch.node], { opacity: 0, duration: .6, delay: 1.6 }));
    later(1, () => grow(3));
  };
  c.d = Draggable.create(node, {
    type: 'x,y', zIndexBoost: true, minimumMovement: 3,
    onPress() { stopHop(node); gsap.killTweensOf(node); stopMiam(); gsap.set(node, { scale: 1.1 }); },
    onRelease() { if (!this.isDragging) { gsap.to(node, { scale: 1, duration: .15 }); miam(); } },
    onDragEnd() {
      if (away(toUnits(this.pointerX, this.pointerY), this)) return pose();
      essai(); backHome(node, miam);   // reposée sur la planche : elle retourne sur sa feuille
    },
    onClick() { hop(node, svgPt(SPOTS.chou, SOL - 2)); },
  })[0];
}

/* --- Courgette : à la floraison, glisser l'abeille sur les fleurs, chacune devient une courgette --- */
let bee = null;
function abeilleIn() {
  const b = extra(el('div', 'item abeille', icon(ABEILLE.svg(), ABEILLE.vb.join(' '))), ABEILLE, SPOTS.abeille.x, SPOTS.abeille.y);
  const node = b.node, me = bee = { node, gone: false, vol: null };
  const vole = () => { if (!me.vol && !me.gone) me.vol = boucle(node, { translate: ['0 0', '0 -6px'] }, 380); };
  const stopVol = () => { if (me.vol) { me.vol.cancel(); me.vol = null; } };
  sound('pop');
  Scope.run(() => gsap.timeline().from(node, { x: -vm(30), y: -vm(10), opacity: 0, duration: 1, ease: 'power1.out' }).call(vole));
  const near = (px, py) => { const u = toUnits(px, py); return game.pos.findIndex((p, i) => !game.pollen.has(i) && Math.hypot(u.x - p.x, u.y - 44) < 7 * aid()); };
  const fin = () => {
    if (me.gone) return; me.gone = true; stopVol();
    b.d.disable(); node.style.pointerEvents = 'none'; happy(); armHelp();
    Scope.run(() => gsap.to(node, { x: `+=${vm(40)}`, y: `-=${vm(35)}`, opacity: 0, duration: 1, ease: 'power1.in' }));
    later(.7, () => grow(4));
  };
  const butine = i => {
    if (game.pollen.has(i)) return;
    game.pollen.add(i); drawPlant(3);
    sound('pop'); const p = svgPt(game.pos[i].x, 44); sparkle(p.x, p.y, 5);
    if (game.pollen.size >= game.pos.length) later(.3, fin);
  };
  // aidée : lâchée au-dessus de la planche, elle va d'elle-même de fleur en fleur
  const tourne = () => {
    b.d.disable(); node.style.pointerEvents = 'none';
    Scope.run(() => {
      const tl = gsap.timeline();
      game.pos.forEach((p, i) => { if (game.pollen.has(i)) return; tl.to(node, { ...toward(node, svgPt(p.x, 43)), scale: 1, duration: .45, ease: 'power1.inOut' }).call(butine, [i]); });
    });
  };
  b.d = Draggable.create(node, {
    type: 'x,y', zIndexBoost: true, minimumMovement: 3,
    onPress() { stopHop(node); gsap.killTweensOf(node); stopVol(); gsap.set(node, { scale: 1.1 }); },
    onRelease() { if (!this.isDragging) { gsap.to(node, { scale: 1, duration: .15 }); vole(); } },
    onDrag() { const i = near(this.pointerX, this.pointerY); if (i >= 0) butine(i); },
    onDragEnd() {
      if (me.gone) return;
      if (overPlot(this.pointerX, this.pointerY, { top: 30 })) return tourne();
      essai(); backHome(node, vole);
    },
    onClick() { const i = game.pos.findIndex((p, k) => !game.pollen.has(k)); if (i >= 0) hop(node, svgPt(game.pos[i].x, 44)); },
  })[0];
}

/* --- Pomme de terre : à la récolte, on creuse avec la pelle et les patates apparaissent sous la terre --- */
function fouilleBy(amount) {
  if (game.phase !== 'fouille' || game.fouille >= 1) return;
  const before = Math.floor(game.fouille * SETTINGS.coups);
  game.fouille = Math.min(1, game.fouille + amount);
  trou.setAttribute('d', HOLE(game.fouille * .5));
  const now = Math.floor(game.fouille * SETTINGS.coups);
  for (let k = before; k < now; k++) scoop(k + 1);
  armHelp();
  if (game.fouille >= 1) {
    later(.3, () => {
      sound('arrache'); const p = svgPt(SPOTS.parcelle.cx, SOL); sparkle(p.x, p.y - vm(4), 7); burst(p.x, p.y, () => CLOD(), 6, 2.4);
      planteG.innerHTML = '';   // les fanes partent, les patates sont là
      harvestReady();
    });
    return true;
  }
}

/* --- Un ami (coccinelle, papillon) vient parfois voir la récolte : une tape, un petit effet ; il ne bloque rien --- */
function amiIn() {
  const k = pick(AMIS), A = AMI[k];
  const a = extra(el('div', 'item ami ' + k, icon(A.svg(), A.vb.join(' '))), A, SPOTS.ami.x, SPOTS.ami.y);
  // il vole sur place : ailes (papillon) et petit flottement, animations du navigateur
  const f = [boucle(a.node, { translate: ['0 0', '0 -5px'] }, 520)]; if (k === 'papillon') f.push(boucle(a.node, { scale: ['1 1', '.6 1'] }, 260));
  Scope.run(() => () => f.forEach(x => x.cancel()));
  Scope.run(() => gsap.from(a.node, { x: -vm(25), y: -vm(10), opacity: 0, duration: 1.4, ease: 'power1.out' }));
  a.node.addEventListener('pointerdown', () => {
    sound('ding'); const c = centerOf(a.node); sparkle(c.x, c.y, 7);
    stopHop(a.node);
    a.node._hop = Scope.run(() => gsap.timeline().set(a.node, { x: 0, y: 0, rotation: 0 })
      .to(a.node, { y: -vm(5), rotation: k === 'papillon' ? 0 : 360, duration: .35, ease: 'power2.out' })
      .to(a.node, { y: 0, rotation: k === 'papillon' ? 0 : 360, duration: .4, ease: 'bounce.out' }).set(a.node, { rotation: 0 }));
  });
}

/* --- Fil rouge : la commande du hérisson (panier avec 2-3 légumes), remplie au fil des parties ; en mémoire seulement --- */
const cmdEl = el('div', 'commande hidden'); cmdEl.setAttribute('aria-hidden', 'true'); $('.bar').appendChild(cmdEl);
function drawCmd() {
  const c = game.commande; cmdEl.classList.toggle('hidden', !c);
  if (c) cmdEl.innerHTML = COMMANDE_SVG(c.vegs, c.fait);
}
function newCommande() {
  game.commande = { vegs: shuffle(Object.keys(VEGS)).slice(0, pick([2, 3])), fait: [] };
  drawCmd(); gsap.fromTo(cmdEl, { scale: .3 }, { scale: 1, duration: .5, ease: 'back.out(2.4)' });
}
/* centre de la case du légume v dans la carte de commande (écran) */
function cmdSlot(v) {
  const c = game.commande, r = cmdEl.getBoundingClientRect(), W = 32 + c.vegs.length * 27, i = c.vegs.indexOf(v);
  return { x: r.left + (32 + i * 27 + 13) / W * r.width, y: r.top + r.height / 2 };
}

/* ====== 5. Chasser le nuage : le soleil fait pousser ====== */
let cloud = null;
function placeCloud(node, ux) {
  const w = 26 * U(), h = w * .6, p = svgPt(ux, sunAt.y);
  node.style.width = w + 'px'; node.style.height = h + 'px';
  node.style.left = (p.x - w / 2) + 'px'; node.style.top = (p.y - h / 2) + 'px';
}
function cloudIn() {
  cloud = el('div', 'item nuage', CLOUD()); itemsEl.appendChild(cloud);
  placeCloud(cloud, sunAt.x);
  Scope.run(() => {
    gsap.from(cloud, { x: vm(40), opacity: 0, duration: .9, ease: 'power2.out' });
    gsap.to(soleil, { opacity: .55, duration: .6 });
  });
  cloudFree();
}
/* le nuage (gris, ou celui de l'averse) se pousse loin du soleil */
function cloudFree() {
  const node = cloud; node.style.pointerEvents = '';
  const go = dir => {
    if (game.phase !== 'soleil') return;
    game.phase = 'pousse'; syncTools(); sound('vent'); d.disable(); armHelp();
    Scope.run(() => gsap.to(node, { x: `+=${dir * vm(80)}`, opacity: 0, duration: .8, ease: 'power2.in', onComplete: () => { node.remove(); if (cloud === node) cloud = null; } }));
    grow();
  };
  const d = Draggable.create(node, {
    type: 'x,y', zIndexBoost: false, minimumMovement: 3,
    onDrag() { if (Math.abs(this.x) > 6 * U() / aid() || Math.abs(this.y) > 8 * U() / aid()) go(this.x >= 0 ? 1 : -1); },
    onDragEnd() {
      if (game.phase !== 'soleil') return;
      if (Math.abs(this.x) > 2.5 * U()) return go(this.x >= 0 ? 1 : -1);   // aidé : poussé un peu d'un côté → il s'en va
      essai(); gsap.to(node, { x: 0, y: 0, duration: .6, ease: 'elastic.out(1, .6)' });
    },
    onClick() { gsap.fromTo(node, { x: 0 }, { keyframes: { x: [0, vm(4), 0] }, duration: .5 }); },
  })[0];
  Scope.run(() => () => d.kill());
}
const drawPlant = st => { planteG.innerHTML = PLANT[game.veg](st, xsOf(), game.pollen); };
/* la pousse, du stade from jusqu'au prochain arrêt : chenille (stade 2), abeille de la courgette (stade 3), sinon mûr (4) */
function grow(from = 1) {
  if (from > 1) { game.phase = 'pousse'; syncTools(); refreshBubble(); }
  armHelp();
  const stop = from <= 2 && game.steps.includes('chenille') ? 2 : from <= 3 && V().abeille ? 3 : 4;
  Scope.run(() => {
    const tl = gsap.timeline();
    tl.to(soleil, { opacity: 1, duration: .4 })
      // les rayons tournent sur eux-mêmes : svgOrigin est dans le repère du groupe #soleil (déjà translaté), donc 0 0.
      // L'ancien « 106 12 » les envoyait tourner autour d'un point à 100 unités : partis hors de l'écran jusqu'à la pousse suivante
      .fromTo($('.rayons', soleil), { rotation: (from - 1) * 18 }, { rotation: stop * 18, svgOrigin: '0 0', duration: SETTINGS.pousse * (stop - from + 1), ease: 'none' }, '<');
    for (let st = from; st <= stop; st++) {
      tl.call(Scope.bind(() => {
        game.stage = st;
        if (st === 1) grainesG.innerHTML = '';
        drawPlant(st);
        sound(st === 4 ? 'ding' : 'pousse');
        // contenu qui change à chaque stade : smoothOrigin: false et x/y remis à 0, sinon GSAP compense le changement de boîte par un
        // décalage qui s'additionne d'un stade et d'une partie à l'autre (bug « plante en l'air », 13/12/2026 : −38 unités à la 4e partie)
        gsap.fromTo(planteG, { scaleY: .7, x: 0, y: 0 }, { scaleY: 1, duration: .5, ease: 'back.out(2)', svgOrigin: `${SPOTS.parcelle.cx} ${SOL}`, smoothOrigin: false, overwrite: true });
        const p = svgPt(SPOTS.parcelle.cx, SOL - 6 * st); sparkle(p.x, p.y, 4);
        if (st === stop) {
          if (st === 2) setPhase('chenille');
          else if (st === 3) setPhase('abeille');
          else if (V().kind === 'tubercule') setPhase('fouille');
          else harvestReady();
        }
      }), null, st === from ? .4 : `+=${SETTINGS.pousse}`);
    }
  });
}

/* ====== 6. Récolter : tirer la racine vers le haut / décrocher le fruit, puis le glisser dans le panier ====== */
function placeItem(it) {
  const I = ITEM[it.v], A = it.A, u = U();
  const p = svgPt(A.x + I.vb[0], A.y + I.vb[1]);
  Object.assign(it.node.style, { left: p.x + 'px', top: p.y + 'px', width: I.vb[2] * u + 'px', height: I.vb[3] * u + 'px' });
}
/* posé sur la terre après avoir été arraché / décroché (décalage en pixels depuis sa place) */
function restOffset(it) {
  const I = ITEM[it.v], A = it.A, k = VEGS[it.v].kind;
  if (k === 'tubercule') return { x: 0, y: 0 };   // la patate déterrée attend dans la terre, à sa place
  return k === 'racine' ? { x: 0, y: -(I.vb[1] + I.vb[3]) * U() } : { x: 0, y: (SOL - 4.6 - A.y) * U() };
}
/* Pose de repos d'une récolte : accrochée (sur la plante, dans la terre) ou posée sur la terre ; jamais entre les deux.
   Tout ce qui la bouge (glisser, saut, rebond) finit ici, et un appui qui coupe une animation l'y ramène :
   c'était le bug « légumes en l'air » (13/12/2026 : sauts relatifs coupés et cumulés, échelle d'appui jamais remise). */
const homeOf = it => it.out ? { ...restOffset(it), rotation: 0, scale: 1 } : { x: 0, y: 0, rotation: 0, scale: 1 };
function settle(it, anim = true) {
  if (it.done) return;
  stopHop(it.node);
  if (!anim) { gsap.killTweensOf(it.node); return gsap.set(it.node, homeOf(it)); }
  gsap.to(it.node, { ...homeOf(it), duration: .5, ease: it.out ? 'bounce.out' : 'elastic.out(1, .5)', overwrite: true });
}
/* lâché vers le panier ? (tolérant) : près de lui, sur l'étagère, ou bien rapproché de lui depuis l'endroit où on l'a pris */
function towardBasket(px, py, from) {
  const b = centerOf(panierEl), d = Math.hypot(px - b.x, py - b.y), k = aid();
  if (d < vm(20) * k || hitTest(px, py, $('#etagere'), vm(2))) return true;
  return from && d < Math.hypot(from.x - b.x, from.y - b.y) * (1 - .45 / k);
}
function harvestReady() {
  game.items = game.pos.map((A, i) => {
    const it = { v: game.veg, i, A, node: el('div', 'item recolte', itemSVG(game.veg)), out: V().kind === 'tubercule', done: false };
    itemsEl.appendChild(it.node); placeItem(it);
    gsap.from(it.node, { scale: 0, duration: .45, delay: i * .12, ease: 'back.out(2)', transformOrigin: '50% 50%' });
    it.d = makePull(it);
    return it;
  });
  const mine = game.items;
  Scope.run(() => () => mine.forEach(it => { it.d.kill(); it.node.remove(); }));
  game.phase = 'recolte'; syncTools();
  refreshBubble(); armHelp();
  if (!game.fixe && (game.forcedAmi || Math.random() < .5)) later(1.5, amiIn);
}
function detach(it) {
  it.out = true;
  sound('arrache');
  const c = centerOf(it.node); sparkle(c.x, c.y, 6);
  if (VEGS[it.v].kind === 'racine') burst(c.x, c.y + vm(3), () => CLOD(), 5, 2.4);
}
function toBasket(it) {
  it.done = true; it.d.disable(); stopHop(it.node); gsap.killTweensOf(it.node);
  const r = it.node.getBoundingClientRect();
  it.node.style.visibility = 'hidden';
  sound('panier');
  fly(itemSVG(it.v), { x: r.left + r.width / 2, y: r.top + r.height / 2 }, centerOf(panierEl), { size: { w: r.width, h: r.height }, dur: .5, endScale: .35 })
    .then(() => {
      game.panier.push(it.v); panierEl.innerHTML = TOOL.panier(game.panier); pop(panierEl);
      if (game.items.every(i => i.done)) fete(); else refreshBubble();
    });
  armHelp();
}
/* petits pois : une tape sur la cosse décrochée l'ouvre, les pois roulent dans le panier */
function ouvre(it) {
  if (it.done) return;
  it.done = true; it.d.disable(); stopHop(it.node); gsap.killTweensOf(it.node); it.node.style.pointerEvents = 'none';
  it.node.innerHTML = `<svg viewBox="${ITEM[it.v].vb.join(' ')}" overflow="visible">${COSSE_OUVERTE()}</svg>`;
  sound('pop'); armHelp();
  const c = centerOf(it.node); sparkle(c.x, c.y, 4);
  for (let k = 0; k < 3; k++) later(.2 + k * .14, () => fly(PEA(), { x: c.x + rand(-vm(2), vm(2)), y: c.y }, centerOf(panierEl), { size: 3.4, dur: .55 }));
  later(.85, () => {
    Scope.run(() => gsap.to(it.node, { opacity: 0, duration: .3 }));
    sound('panier'); game.panier.push(it.v); panierEl.innerHTML = TOOL.panier(game.panier); pop(panierEl);
    if (game.items.every(i => i.done)) fete(); else refreshBubble();
  });
}
function makePull(it) {
  const racine = VEGS[it.v].kind === 'racine', thr = () => SETTINGS.arrache * U() / aid();
  const pulled = d => racine ? upPull(d) : Math.hypot(d.x, d.y);
  return Draggable.create(it.node, {
    type: 'x,y', zIndexBoost: true, minimumMovement: 3,
    onPress() { stopHop(it.node); gsap.killTweensOf(it.node); it.from = centerOf(it.node); if (it.out) gsap.to(it.node, { scale: 1.1, duration: .12 }); },
    onRelease() { if (!this.isDragging) settle(it); },   // appui sans glisser : reprend sa pose (la tape fait ensuite son effet)
    onDrag() {
      if (it.out) return;
      // encore accroché : il résiste (bouge moins que le doigt), puis cède d'un coup
      if (pulled(this) > thr()) { detach(it); return; }
      gsap.set(it.node, racine ? { x: this.x * .12, y: Math.min(0, this.y) * .4, rotation: Math.sin(this.y / 6) * 6 }
        : { x: this.x * .3, y: this.y * .3, rotation: this.x * .2 });
    },
    onDragEnd() {
      if (!it.out) {
        // aidé : bien tiré (60 %) puis lâché → il cède quand même et se pose sur la terre
        if (pulled(this) > thr() * .6) detach(it); else essai();
        return settle(it);
      }
      if (towardBasket(this.pointerX, this.pointerY, it.from)) return toBasket(it);
      essai(); settle(it);      // lâché ailleurs : il se pose sur la terre, à sa place
    },
    onClick() {
      if (!it.out) jig(it.node);
      else if (VEGS[it.v].kind === 'cosse') ouvre(it);   // ouvrir la cosse : un geste qui est une tape dans la vie
      else { const h = homeOf(it); hop(it.node, centerOf(panierEl), h); }
    },
  })[0];
}

/* ====== Fête : le hérisson croque, le panier se vide, partie suivante ====== */
function fete() {
  game.phase = 'fete'; syncTools();
  armHelp();
  updateTarget();
  bulleIn.innerHTML = STEP_ICON.legume(game.veg);
  party(); sound('ding'); happy();
  later(.8, () => {
    croque();
    later(.75, () => { sound('couic'); happy(); });
  });
  later(1.6, () => {
    game.panier = []; panierEl.innerHTML = TOOL.panier([]); pop(panierEl);
  });
  // la commande du hérisson : le légume rejoint sa case ; commande complète → grande fête, puis une autre plus tard
  const c = game.commande, v = game.veg, gagne = c && c.vegs.includes(v) && !c.fait.includes(v);
  if (gagne) {
    c.fait.push(v);
    later(1.2, () => fly(icon(VEG_ICON[v]()), centerOf(panierEl), cmdSlot(v), { size: 7, dur: .7, endScale: .5 }).then(() => {
      drawCmd(); gsap.fromTo(cmdEl, { scale: .8 }, { scale: 1, duration: .4, ease: 'back.out(3)' }); sound('ding');
    }));
  }
  const complete = gagne && c.fait.length === c.vegs.length;
  if (complete) {
    later(2.2, () => {
      party(); sound('ding'); happy(); croque();
      const r = cmdEl.getBoundingClientRect(); sparkle(r.left + r.width / 2, r.top + r.height / 2, 12);
      if (typeof confetti === 'function') confetti({ particleCount: 140, spread: 120, startVelocity: 45, origin: { x: .5, y: .35 }, disableForReducedMotion: true });
    });
    later(3.4, () => { party(); later(.4, () => happy()); });
    later(4.6, () => { game.commande = null; game.nextCmd = game.round + 1 + COMMANDE.tous; drawCmd(); });
  }
  later(complete ? 5.4 : 3.6, startRound);
}

/* ====== Une partie ====== */
function chooseVeg() {
  const f = game.forced; game.forced = null;
  if (f && VEGS[f]) return f;
  // une commande en cours : on fait pousser ce qui y manque
  const c = game.commande, manque = c ? c.vegs.filter(v => !c.fait.includes(v)) : [];
  const pool = manque.length ? manque : Object.keys(VEGS);
  return pick(pool.filter(v => v !== game.lastVeg).length ? pool.filter(v => v !== game.lastVeg) : pool);
}
/* combien de plants (1 à 4) et où : en rang (SPOTS.rangs) ou quelques-uns des fruits du pied (tomate) */
function choosePos(v) {
  const V = VEGS[v], [a, b] = V.n || [3, 3];
  let n = game.forcedN || (game.fixe ? 3 : a + Math.floor(Math.random() * (b - a + 1)));
  if (V.rang == null) { n = Math.min(n, V.items.length); return shuffle([...V.items.keys()]).slice(0, n).sort((x, y) => x - y).map(i => V.items[i]); }
  n = Math.max(1, Math.min(4, n));
  return SPOTS.rangs[n].map(x => ({ x, y: V.rang }));
}
/* les étapes d'une partie : STEPS (sans « choix » si on ne choisit pas), et ses imprévus à leur moment */
function buildSteps(imps, choix) {
  let st = STEPS.filter(k => k !== 'choix' || choix);
  imps.filter(i => IMPREVUS[i].apres).forEach(i => st.splice(st.indexOf(IMPREVUS[i].apres) + 1, 0, i));
  imps.filter(i => IMPREVUS[i].remplace).forEach(i => { st = st.map(k => k === IMPREVUS[i].remplace ? i : k); });
  return st;
}
/* 0, 1 ou 2 imprévus, jamais ceux de la partie d'avant, un seul par moment */
function pickImprevus() {
  const fi = game.forcedImprevu; game.forcedImprevu = null;
  if (IMPREVUS[fi]) return [fi];
  if (fi === '0') return [];   // #i=0 : aucun imprévu (tests)
  if (game.fixe) return [['desherbe', 'limace'][game.nImprevu++ % 2]];
  const n = pick(NB_IMPREVUS), out = [], slot = i => IMPREVUS[i].apres || IMPREVUS[i].remplace;
  for (const i of shuffle(Object.keys(IMPREVUS).filter(i => !game.imps.includes(i)))) {
    if (out.length >= n) break;
    if (!out.some(o => slot(o) === slot(i))) out.push(i);
  }
  return out;
}
function startRound() {
  Scope.reset();
  stopPour(); stopWater();
  if (cloud) { cloud.remove(); cloud = null; }
  game.round++;
  if (!game.fixe && !game.commande && game.round >= game.nextCmd) newCommande();
  game.veg = chooseVeg(); game.lastVeg = game.veg; placeSun();
  game.pos = choosePos(game.veg);
  game.imps = pickImprevus();
  const fc = game.forcedChoix; game.forcedChoix = null;
  game.choix = fc != null ? fc : !game.fixe && game.round > 1 && Math.random() < .5;
  game.steps = buildSteps(game.imps, game.choix);
  weeds = []; slug = null; bird = null; chen = null; bee = null; sachets = [];
  Object.assign(game, { depth: 0, coups: 0, seeds: 0, fill: 0, wet: 0, stage: 0, items: [], panier: [], refus: 0, filling: false, fouille: 0, pollen: new Set() });
  sachetEl.style.visibility = ''; drawCmd();
  if (game.commande) { const i = game.commande.vegs.indexOf(game.veg); if (i >= 0) gsap.fromTo(cmdEl, { scale: .85 }, { scale: 1, duration: .5, ease: 'back.out(3)' }); }
  trou.setAttribute('d', ''); setHeap(0); rebouchePath.setAttribute('d', '');
  grainesG.innerHTML = ''; planteG.innerHTML = ''; gsap.killTweensOf(planteG); gsap.set(planteG, { x: 0, y: 0, scaleY: 1 }); gsap.set(mouille, { opacity: 0 }); gsap.set(soleil, { opacity: 1 }); gsap.set($('.rayons', soleil), { rotation: 0, svgOrigin: '0 0' });
  if (!tete('o')) $('.h-bouche', herisson).innerHTML = FACE.content();
  arrosoirEl.style.clipPath = ''; canDrag.enable();   // une plongée coupée par le changement de partie
  drawTools();
  game.phase = game.steps[0]; syncTools();
  restTools();   // après Scope.reset : chaque outil dans sa case de l'étagère
  updateTarget();
  say('legume'); happy(); sound('pop');
  if (game.phase === 'choix') later(1.2, choixIn);   // les trois sachets arrivent pendant que le hérisson montre le légume
  later(1.8, () => { if (game.phase === game.steps[0]) refreshBubble(); });
  armHelp();
}

/* aller directement à une étape (liens de test : #v=tomate&s=recolte, #s=limace, #s=oiseau, #v=courgette&s=abeille…) :
   la partie ne garde que cet imprévu (ou aucun) et pas de choix de sachet. AVANT = ce qui est déjà fait (0 rien … 5 tout poussé). */
const AVANT = { choix: 0, creuse: 0, seme: 1, oiseau: 2, rebouche: 2, arrose: 3, averse: 3, desherbe: 4, limace: 4, soleil: 4, chenille: 5, abeille: 5, fouille: 5, recolte: 5 };
function skipTo(step) {
  if (!(step in AVANT)) return;
  sachets.forEach(c => { c.d.kill(); c.node.remove(); }); sachets = []; sachetEl.style.visibility = '';
  game.imps = IMPREVUS[step] ? [step] : []; game.choix = step === 'choix'; game.steps = buildSteps(game.imps, game.choix);
  const o = AVANT[step];
  if (o > 0) { game.depth = 1; trou.setAttribute('d', HOLE(1)); setHeap(1); game.phase = 'seme'; }
  if (o > 1) { for (let k = 0; k < V().grains; k++) { const T = SPOTS.trou, gx = T.x + 3 + (T.w - 6) * (k + .5) / V().grains; grainesG.insertAdjacentHTML('beforeend', `<ellipse cx="${gx}" cy="${SOL + 6}" rx="1.1" ry=".75" fill="${V().graine}"/>`); } game.seeds = V().grains; game.phase = 'rebouche'; }
  if (o > 2 && step !== 'oiseau') { game.phase = 'rebouche'; fillBy(1); Scope.reset(); game.phase = 'arrose'; }
  if (o > 3) { game.wet = 1; gsap.set(mouille, { opacity: 1 }); }
  if (o > 4) {
    const st = { chenille: 2, abeille: 3 }[step] || 4;
    game.stage = st; grainesG.innerHTML = ''; drawPlant(st);
    if (step === 'recolte') { if (V().kind === 'tubercule') planteG.innerHTML = ''; harvestReady(); return; }
    if (step === 'fouille' && V().kind !== 'tubercule') { harvestReady(); return; }
  }
  if (step === 'choix') { game.phase = 'choix'; syncTools(); refreshBubble(); armHelp(); choixIn(); return; }
  setPhase(step);
}

/* ====== Repositionner ce qui flotte au-dessus du jardin quand le jardin change de taille ======
   ResizeObserver sur le jardin (rotation, plein écran, barre d'adresse, mise en page) + resize de la fenêtre :
   chaque chose reprend sa pose de repos, recalculée avec la nouvelle échelle. */
function relayout() {
  cadre();
  if (cloud && ['soleil', 'averse'].includes(game.phase)) placeCloud(cloud, sunAt.x);
  extras.forEach(e => { placeAt(e.node, e.I, e.x, e.y); if (!(e.d && e.d.isDragging) && !e.node.style.pointerEvents) gsap.set(e.node, { x: 0, y: 0 }); });
  game.items.forEach(it => { if (it.done) return; placeItem(it); if (!it.d.isDragging) settle(it, false); });
  restTools();
  weeds.forEach(w => { if (!w.out) { placeAt(w.node, WEED, w.x); if (!w.d.isDragging) gsap.set(w.node, { x: 0, y: 0, rotation: 0 }); } });
  if (slug && !slug.gone) { placeAt(slug.node, SLUG, SPOTS.limace.to); if (!slug.d.isDragging) gsap.set(slug.node, { x: 0, y: 0 }); }
  if (window.fitFond) fitFond();
}
let relayoutCall = null;
const relayoutSoon = () => { if (relayoutCall) relayoutCall.kill(); relayoutCall = gsap.delayedCall(.05, relayout); };
addEventListener('resize', relayoutSoon);
if (window.ResizeObserver) new ResizeObserver(relayoutSoon).observe(jardinEl);

/* ====== Le fond peint (Gemini) : sous le SVG, calé pour que sa ligne de sol tombe sur SOL et qu'il couvre tout le jardin ======
   Image paysage si le jardin est plus large que haut, portrait sinon. Une div à part (background), jamais repeinte en jeu. */
const fondEl = $('#fond');
function fitFond() {
  if (!jardinEl.classList.contains('peint')) return;
  const r = jardinEl.getBoundingClientRect(), a = toUnits(r.left, r.top), b = toUnits(r.right, r.bottom);
  const k = r.width / r.height > 1.15 ? 'l' : 'p', [W, H, sol] = PEINT_TAILLES['fond-' + k], ar = W / H;
  // hauteur (unités) qui couvre le haut, le bas et les côtés, la ligne de sol sur SOL et le milieu sur x = 60
  const h = Math.max((SOL - a.y) / sol, (b.y - SOL) / (1 - sol), 2 * Math.max(60 - a.x, b.x - 60) / ar) * 1.002;
  const o = svgPt(60 - h * ar / 2, SOL - sol * h), u = U();
  Object.assign(fondEl.style, { backgroundImage: `url(art/fond-${k}.webp)`, backgroundSize: `${h * ar * u}px ${h * u}px`,
    backgroundPosition: `${o.x - r.left}px ${o.y - r.top}px` });
}
/* passe au décor peint quand les images sont là (sinon le décor SVG reste) */
function peindreScene() {
  const k = jardinEl.getBoundingClientRect().width > jardinEl.getBoundingClientRect().height * 1.15 ? 'l' : 'p';
  const im = new Image(); im.src = `art/fond-${k}.webp`;
  im.decode().then(() => { jardinEl.classList.add('peint'); fitFond(); }, () => {});
  new Image().src = `art/fond-${k === 'l' ? 'p' : 'l'}.webp`;   // l'autre orientation, prête pour la rotation
  if (herissonPeint()) herisson.innerHTML = HERISSON_PEINT();
  if (PEINT.ok.tonneau) $('#tonneau-corps', scene).innerHTML = `<ellipse cx="${SPOTS.tonneau.x + SPOTS.tonneau.w / 2}" cy="${SOL + .4}" rx="${SPOTS.tonneau.w / 2 - .5}" ry="1.2" fill="#3b2414" opacity=".22"/>` + TONNEAU_PEINT();
}

/* ====== Démarrage ====== */
const hash = new URLSearchParams(location.hash.slice(1));
game.forced = hash.get('v'); game.forcedImprevu = hash.get('i');
// tests : #fixe (comme avant le 14/12/2026), #n=3 (plants par partie), #c=1 / #c=0 (choisir le sachet à la 1re partie), #cmd=carotte,radis (commande)
game.fixe = hash.has('fixe'); game.forcedN = +hash.get('n') || 0; game.forcedAmi = hash.has('ami');
if (hash.has('c')) game.forcedChoix = hash.get('c') === '1';
if (hash.get('cmd')) { game.commande = { vegs: hash.get('cmd').split(',').filter(v => VEGS[v]), fait: [] }; }
try { localStorage.removeItem('potager.cabane') } catch (e) {}   // ancienne cabane des récoltes (retirée le 13/12/2026)
try { localStorage.removeItem('thea-potager-facile'); } catch (e) {}   // ancien mode facile 🐣 (retiré le 13/12/2026)
if (window.TheaKit) TheaKit.dock($('.bar .kit'));
// la première partie attend les images peintes (décodées, 2,5 s au plus) : rien ne change de dessin en cours de route
PEINT.ready.then(() => {
  cadre();
  peindreScene();
  startRound();
  if (hash.get('s')) skipTo(hash.get('s'));
  window.__potager = { game, skipTo, startRound, weeds: () => weeds, slug: () => slug, bird: () => bird, chen: () => chen, bee: () => bee, sachets: () => sachets };
});
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
