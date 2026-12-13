/* ====== Le potager de Théa : briques communes (raccourcis, portée, effets, sons, repère du jardin, gestes) ======
   Le moteur (game.js) s'appuie dessus. Pile : GSAP (Draggable, timelines, delayedCall), Howler, canvas-confetti. */
gsap.registerPlugin(Draggable, MotionPathPlugin);
gsap.defaults({ overwrite: 'auto' });

/* ====== Raccourcis ====== */
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const rand = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const centerOf = node => { const r = node.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
const VM = () => Math.min(innerWidth, innerHeight) / 100;
const vm = n => n * VM();
const hitTest = (x, y, target, pad = 0) => {
  const r = target.getBoundingClientRect();
  return x > r.left - pad && x < r.right + pad && y > r.top - pad && y < r.bottom + pad;
};
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* navigation privée : tant pis */ } },
};
const fx = $('#fx'), itemsEl = $('#items'), scene = $('#scene');

/* ====== Portée d'une manche (gsap.context, FRAMEWORK § 6.8) : tout s'arrête au changement de manche ====== */
const Scope = {
  ctx: gsap.context(() => {}),
  reset() { this.ctx.revert(); this.ctx = gsap.context(() => {}); fx.replaceChildren(); },
  run(fn) { let r; this.ctx.add(() => { r = fn(); }); return r; },
  bind(fn) {
    const c = this.ctx, scope = this;
    return function (...a) { if (c !== scope.ctx) return; let r; c.add(() => { r = fn.apply(this, a); }); return r; };
  },
};
const later = (s, fn) => Scope.run(() => gsap.delayedCall(s, Scope.bind(fn)));

const pop = node => Scope.run(() => gsap.fromTo(node, { scale: .6 }, { scale: 1, duration: .35, ease: 'back.out(3)', transformOrigin: '50% 50%', smoothOrigin: false }));
const bump = node => Scope.run(() =>
  gsap.fromTo(node, { rotation: 0 }, { keyframes: { rotation: [0, -8, 8, 0] }, duration: .4, transformOrigin: '50% 50%', smoothOrigin: false }));

const SPARK_COLORS = ['#ffd23f', '#ff8fb1', '#7ed4ff', '#9be38a', '#ffb703'];
function burst(x, y, html, n = 8, size = 4) {
  Scope.run(() => {
    for (let i = 0; i < n; i++) {
      const s = el('div', 'spark', typeof html === 'function' ? html(i) : html); fx.appendChild(s);
      s.style.width = s.style.height = size + 'vmin';
      const a = (i / n) * Math.PI * 2, d = rand(vm(6), vm(14));
      gsap.fromTo(s, { x, y, xPercent: -50, yPercent: -50 },
        { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, scale: .3, rotation: rand(-90, 90), opacity: 0, duration: .8, ease: 'power2.out', onComplete: () => s.remove() });
    }
  });
}
const sparkle = (x, y, n = 8) => burst(x, y, () => STAR(pick(SPARK_COLORS)), n, 3.6);
function party() {
  if (typeof confetti !== 'function') return;
  const opts = { particleCount: 60, spread: 75, startVelocity: 50, disableForReducedMotion: true,
    colors: ['#ff5c93', '#ffd23f', '#2ec4b6', '#8e6bff', '#ff9f1c', '#6ad35a', '#4fb8ee'] };
  confetti({ ...opts, angle: 60, origin: { x: 0, y: .8 } });
  confetti({ ...opts, angle: 120, origin: { x: 1, y: .8 } });
}

/* Fait voler un dessin (en arc, ou en chute si fall). .then(fn) : fn à l'arrivée, jamais si la manche a changé.
   size en vmin, ou {w, h} en pixels. */
function fly(html, from, to, { size = 10, dur = .55, endScale = 1, fall = false, rot = 0 } = {}) {
  const f = el('div', 'flyer', html); fx.appendChild(f);
  if (typeof size === 'number') f.style.width = f.style.height = size + 'vmin';
  else { f.style.width = size.w + 'px'; f.style.height = size.h + 'px'; }
  const arrive = [];
  const lift = fall ? 0 : -Math.min(vm(25), Math.abs(to.x - from.x) * 0.3 + vm(6));
  Scope.run(() => {
    gsap.set(f, { x: from.x, y: from.y, xPercent: -50, yPercent: -50, rotation: rot });
    const tl = gsap.timeline({ onComplete: () => { f.remove(); arrive.forEach(fn => fn(f)); } });
    if (fall) tl.to(f, { x: to.x, y: to.y, duration: dur, ease: 'power2.in' }, 0);
    else tl.to(f, { duration: dur, ease: 'power1.inOut', motionPath: { path: [{ x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) + lift }, to], curviness: 1 } }, 0);
    tl.to(f, { duration: dur, scale: endScale }, 0);
  });
  return { then(fn) { arrive.push(Scope.bind(fn)); } };
}

/* ====== Sons : bruitages fabriqués par tools/make-sounds.py ; le jeu se comprend sans ====== */
const SND = {}, lastPlay = {};
function sound(n, every = 0) {
  const t = performance.now(); if (every && t - (lastPlay[n] || 0) < every) return; lastPlay[n] = t;
  try { if (!SND[n]) SND[n] = new Howl({ src: [`sounds/${n}.wav`], volume: .55 }); SND[n].play(); } catch (e) { /* sans son, tant pis */ }
}

/* ====== Mode facile (bouton 🐣 pour les parents, 2 tapes, gardé sur la tablette) ======
   Une tape suffit alors pour faire avancer chaque geste ; sinon une tape montre seulement où aller. */
const easyBtn = $('#easy-btn');
const Mode = {
  easy: store.get('thea-potager-facile') === '1',
  set(v) { this.easy = !!v; store.set('thea-potager-facile', v ? '1' : '0'); easyBtn.classList.toggle('on', this.easy); },
};
let easyArmed = null;
easyBtn.onclick = () => {
  const disarm = () => { if (easyArmed) easyArmed.kill(); easyArmed = null; easyBtn.classList.remove('armed'); };
  if (easyArmed) { disarm(); Mode.set(!Mode.easy); gsap.fromTo(easyBtn, { scale: .7 }, { scale: 1, duration: .3, ease: 'back.out(3)' }); return; }
  easyBtn.classList.add('armed'); easyArmed = gsap.delayedCall(2, disarm);
};

/* ====== Repère du jardin (unités du viewBox) ↔ écran ====== */
function svgPt(x, y) {
  const m = scene.getScreenCTM(), p = scene.createSVGPoint(); p.x = x; p.y = y;
  const r = p.matrixTransform(m); return { x: r.x, y: r.y };
}
function toUnits(x, y) {
  const m = scene.getScreenCTM().inverse(), p = scene.createSVGPoint(); p.x = x; p.y = y;
  const r = p.matrixTransform(m); return { x: r.x, y: r.y };
}
const U = () => scene.getScreenCTM().a;           // pixels par unité du jardin
const sid = id => scene.getElementById ? scene.getElementById(id) : $('#' + id, scene);
/* le doigt est-il au-dessus de la parcelle (x dans la planche, y entre haut des plantes et un peu sous le sol).
   Tolérant (13/12/2026) : un geste approximatif qui vise la parcelle compte. */
function overPlot(px, py, { top = 22, bottom = 14, side = 8 } = {}) {
  const u = toUnits(px, py), P = SPOTS.parcelle;
  return u.x > P.x - side && u.x < P.x + P.w + side && u.y > SOL - top && u.y < SOL + bottom;
}

/* ====== Prendre un outil de l'étagère ======
   Il se glisse ; lâché ailleurs, il revient à sa place sans punition. Une tape : onTap (mode facile = fait le geste,
   sinon l'outil saute vers sa cible pour montrer où aller). onStart(d) au début du glisser, onMove(d) pendant, onDrop(d) au lâcher
   (renvoie true s'il ne doit pas revenir à sa place). L'outil prend le doigt sur toute sa case (.outil::before, qui le suit
   quand il est posé ailleurs, ex. l'arrosoir posé à côté du tonneau), et le glisser démarre au moindre mouvement (4 px).
   Une seule pose de repos (bug « outils en l'air », 13/12/2026) : sa case (x = y = 0), ou en main, ou en action (d.act :
   pelletée, sachet qui finit de verser…, toujours terminée par le retour). Ses animations ne vivent PAS dans Scope : Scope.reset
   rembobine (gsap.context.revert) et renvoyait l'outil là où sa dernière action avait commencé, au-dessus de la parcelle.
   allowed() faux (pas son étape) : l'outil n'est pas attrapable, ne bouge pas, onRefuse() à l'appui (d.sync() après chaque
   changement d'étape ; jamais désactivé pendant qu'on le tient, ce sera au lâcher). d.rest() : remis à sa case sur-le-champ. */
function toolDrag(node, { onMove = () => {}, onDrop = () => false, onTap = () => {}, onPress = () => {}, onStart = () => {},
  allowed = () => true, onRefuse = () => {} }) {
  const stopAct = () => { if (node._act) { node._act.kill(); node._act = null; } };
  const back = () => { stopAct(); stopHop(node); return gsap.to(node, { x: 0, y: 0, scale: 1, rotation: 0, duration: .4, ease: 'back.out(1.6)' }); };
  const d = Draggable.create(node, {
    type: 'x,y', zIndexBoost: true, minimumMovement: 4,
    onPress() { stopHop(node); stopAct(); onPress(this); gsap.to(node, { scale: 1.12, duration: .12 }); },
    onRelease() { if (!this.isDragging) gsap.to(node, { scale: 1, duration: .15 }); gsap.delayedCall(.02, d.sync); },
    onClick() { onTap(this); },
    onDragStart() { onStart(this); },
    onDrag() { onMove(this); },
    onDragEnd() { if (!onDrop(this)) back(); },
  })[0];
  d.back = back;
  d.act = tl => { stopAct(); stopHop(node); node._act = tl; return tl; };
  d.busy = () => !!(node._act && node._act.isActive());
  d.sync = () => { const ok = !!allowed(); if (ok && !d.enabled()) d.enable(); else if (!ok && d.enabled() && !d.isPressed) d.disable(); };
  d.rest = () => { stopAct(); stopHop(node); gsap.killTweensOf(node); gsap.set(node, { x: 0, y: 0, scale: 1, rotation: 0 }); };
  node.addEventListener('pointerdown', () => { if (!d.enabled()) onRefuse(); });
  return d;
}
/* faire sauter un objet vers une cible puis revenir : « c'est là-bas ».
   Toujours depuis sa pose de repos (base, en pixels de transform ; défaut : sa place) et jamais en relatif :
   des tapes rapides, ou un appui qui coupe le saut, ne le laissent plus en l'air (bug « légumes en l'air », 13/12/2026). */
function hop(node, to, base = { x: 0, y: 0 }) {
  stopHop(node);
  const cx = gsap.getProperty(node, 'x'), cy = gsap.getProperty(node, 'y'), c = centerOf(node);
  const home = { x: c.x - cx + base.x, y: c.y - cy + base.y };   // centre de l'objet à sa pose de repos
  const dx = (to.x - home.x) * .35, dy = (to.y - home.y) * .35;
  node._hop = Scope.run(() => gsap.timeline()
    .to(node, { x: base.x + dx, y: base.y + dy, rotation: 0, duration: .25, ease: 'power2.out' })
    .to(node, { x: base.x, y: base.y, duration: .35, ease: 'bounce.out' }));
}
function stopHop(node) { if (node._hop) { node._hop.kill(); node._hop = null; } }
/* petit sursaut sur place (« je suis accroché ») : repart de la pose de repos, quelle que soit l'animation coupée */
function jig(node, base = { x: 0, y: 0 }) {
  stopHop(node);
  node._hop = Scope.run(() => gsap.timeline()
    .set(node, { x: base.x, y: base.y, rotation: 0, scale: 1 })
    .to(node, { y: base.y - vm(2), duration: .14, ease: 'power2.out' })
    .to(node, { y: base.y, duration: .22, ease: 'bounce.out' }));
}
/* une main fantôme montre le geste : de from à to (aller-retour si rub) */
function ghost(from, to, { rub = false } = {}) {
  const h = el('div', 'flyer', HAND()); fx.appendChild(h);
  h.style.width = h.style.height = '11vmin';
  Scope.run(() => {
    gsap.set(h, { x: from.x, y: from.y, xPercent: -30, yPercent: -10, opacity: 0 });
    const tl = gsap.timeline({ onComplete: () => h.remove() }).to(h, { opacity: .9, duration: .2 });
    if (rub) tl.to(h, { x: to.x, duration: .35, repeat: 5, yoyo: true, ease: 'sine.inOut' });
    else tl.to(h, { x: to.x, y: to.y, duration: 1.1, ease: 'power1.inOut' });
    tl.to(h, { opacity: 0, duration: .3 });
  });
}
