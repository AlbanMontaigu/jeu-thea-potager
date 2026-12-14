/* ====== Le potager de Théa : DESSINS (SVG, aucune logique de jeu) ======
   Le jardin est un seul SVG (viewBox 0 0 120 100, sol à y = 50, terre en coupe dessous) : SCENE().
   Les objets qu'on manipule (outils, nuage, récoltes) sont des dessins HTML posés par le moteur : TOOL, CLOUD, ITEM.
   Sommaire : décor SCENE · hérisson HERISSON/FACE · trou HOLE/HEAP · plantes PLANT.<légume>(stade, xs) ·
   récoltes ITEM.<légume> · icônes VEG_ICON · outils TOOL · effets SEED/DROP/CLOD/STAR/HAND · bulle STEP_ICON. */

const C = {
  ciel1: '#8fd3ff', ciel2: '#d9f3ff', herbe: '#6cc04a', herbe2: '#4f9e36', terre: '#8b5a34', terre2: '#744826', terre3: '#5e3a1f',
  trou: '#3b2414', meuble: '#9a6a40', bois: '#a0683c', bois2: '#7a4a2a', metal: '#9aa3ad', feuille: '#4caf50', feuille2: '#2f8a3a',
};

/* ---------------- Le décor ---------------- */
// tirage fixe (le décor est le même à chaque partie)
const seeded = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
function SCENE() {
  const r = seeded;
  // le décor déborde largement du viewBox : l'écran peut être plus large ou plus haut que le jardin
  const pierres = [[8, 70, 3, 2], [30, 80, 4, 2.4], [92, 66, 3.4, 2], [110, 78, 4, 2.6], [-14, 80, 4, 2.4], [130, 72, 4, 2.4], [4, 104, 5, 3], [116, 104, 5, 3], [60, 112, 6, 3]]
    .map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y + ry * .5}" rx="${rx}" ry="${ry * .6}" fill="#3e2514" opacity=".35"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#b49a82"/><ellipse cx="${x - rx * .25}" cy="${y - ry * .35}" rx="${rx * .4}" ry="${ry * .3}" fill="#d8c6b2"/>`).join('');
  // grain de la terre : petits points clairs et foncés
  let grain = '';
  for (let i = 0; i < 260; i++) { const x = -80 + r() * 280, y = SOL + 3 + r() * 120; grain += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(.2 + r() * .45).toFixed(2)}" fill="${r() < .5 ? '#a8774c' : '#4e2f18'}" opacity=".55"/>`; }
  // radicelles de l'herbe sous la surface
  let radicelles = '';
  for (let x = -80; x < 200; x += 2.6 + r() * 3) { if (x > SPOTS.parcelle.x - 3 && x < SPOTS.parcelle.x + SPOTS.parcelle.w + 3) continue;
    radicelles += `<path d="M${x.toFixed(1)} ${SOL + 1} q${(r() - .5) * 2} 1.6 ${(r() - .5) * 1.6} ${(2 + r() * 2.4).toFixed(1)}" stroke="#d9c49a" stroke-width=".22" fill="none" opacity=".55"/>`; }
  const touffes = [-30, -18, -6, 3, 24, 31, 86, 95, 121, 133, 148].map(x =>
    `<path d="M${x} ${SOL} l1 -3.5 l1 3.5 l1 -2.6 l1 2.6 l1 -3.2 l1 3.2Z" fill="${C.herbe2}"/><path d="M${x + .6} ${SOL} l.8 -2.4 l.8 2.4Z" fill="#8fd16a"/>`).join('');
  const arbre = (x, y, s, c1, c2) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-.8" y="-6" width="1.6" height="6" fill="#8a6a4a"/>
    <circle cx="0" cy="-9" r="5" fill="${c1}"/><circle cx="-3" cy="-7" r="3.4" fill="${c1}"/><circle cx="3.2" cy="-7.2" r="3.6" fill="${c2}"/><circle cx="-1" cy="-11" r="2.6" fill="${c2}" opacity=".7"/></g>`;
  const fleurs = [[25.5, '#ff6b8a'], [28.8, '#ffd23f'], [31.6, '#b388ff'], [87, '#ff8fb1'], [90.4, '#fff']].map(([x, c]) =>
    `<path d="M${x} ${SOL} v-3.6" stroke="${C.herbe2}" stroke-width=".4"/>${fleur(x, SOL - 4, c, '#ffb703', .8)}`).join('');
  const P = SPOTS.parcelle, T = SPOTS.tonneau;
  return `
  <defs>
    <linearGradient id="g-ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fb8f0"/><stop offset=".55" stop-color="${C.ciel1}"/><stop offset="1" stop-color="#e8f8ff"/></linearGradient>
    <linearGradient id="g-terre" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a4022"/><stop offset=".06" stop-color="${C.terre}"/><stop offset=".45" stop-color="${C.terre2}"/><stop offset="1" stop-color="${C.terre3}"/></linearGradient>
    <linearGradient id="g-colline1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8e59c"/><stop offset="1" stop-color="#8fcf70"/></linearGradient>
    <linearGradient id="g-colline2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cdeeb6"/><stop offset="1" stop-color="#a8dc8c"/></linearGradient>
    <linearGradient id="g-bois" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b07a48"/><stop offset="1" stop-color="#7a4a2a"/></linearGradient>
    <linearGradient id="g-tonneau" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6a3f22"/><stop offset=".35" stop-color="#9a6438"/><stop offset="1" stop-color="#5e3a1f"/></linearGradient>
    <radialGradient id="g-mouille" cx=".5" cy=".2" r=".7"><stop offset="0" stop-color="#2a1608" stop-opacity=".75"/><stop offset="1" stop-color="#2a1608" stop-opacity="0"/></radialGradient>
    <radialGradient id="g-soleil" cx=".5" cy=".5" r=".5"><stop offset=".5" stop-color="#fff4b0" stop-opacity=".9"/><stop offset="1" stop-color="#fff4b0" stop-opacity="0"/></radialGradient>
    <clipPath id="sous-sol"><rect x="-200" y="${SOL}" width="520" height="300"/></clipPath>
    <linearGradient id="g-eau" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fd0ff"/><stop offset="1" stop-color="#3a9be0"/></linearGradient>
  </defs>
  <g class="vec">
  <rect x="-200" y="-300" width="520" height="${300 + SOL}" fill="url(#g-ciel)"/>
  <g class="loin">
    <ellipse cx="60" cy="${SOL + 2}" rx="120" ry="12" fill="url(#g-colline2)"/>
    ${arbre(36, SOL - 5, .55, '#8cc96e', '#a6d98a')}${arbre(72, SOL - 6, .6, '#8cc96e', '#a6d98a')}${arbre(-30, SOL - 4, .6, '#8cc96e', '#a6d98a')}${arbre(150, SOL - 4, .6, '#8cc96e', '#a6d98a')}
    <g transform="translate(78 ${SOL - 6.5}) scale(.5)"><rect x="-6" y="-6" width="12" height="7" fill="#f4e3c4"/><path d="M-8 -6 L0 -12 L8 -6z" fill="#d9534f"/><rect x="-1.4" y="-3" width="2.8" height="4" fill="#a0683c"/></g>
  </g>
  <g class="collines">
    <ellipse cx="18" cy="${SOL + 4}" rx="44" ry="14" fill="url(#g-colline1)"/><ellipse cx="96" cy="${SOL + 6}" rx="52" ry="16" fill="url(#g-colline1)"/>
    <ellipse cx="-60" cy="${SOL + 4}" rx="50" ry="14" fill="url(#g-colline1)"/><ellipse cx="180" cy="${SOL + 4}" rx="60" ry="15" fill="url(#g-colline2)"/>
  </g>
  <g class="barriere" fill="#f4e3c4" stroke="#d8c09a" stroke-width=".4">
    ${[-46, -36, -26, -16, -6, 124, 134, 144, 154].map(x => `<path d="M${x} ${SOL} v-9 l1.6 -1.8 l1.6 1.8 v9z"/>`).join('')}
    <rect x="-50" y="${SOL - 7}" width="50" height="1.4"/><rect x="-50" y="${SOL - 3.5}" width="50" height="1.4"/>
    <rect x="122" y="${SOL - 7}" width="40" height="1.4"/><rect x="122" y="${SOL - 3.5}" width="40" height="1.4"/>
  </g>
  </g>
  <g id="soleil" transform="translate(${SPOTS.soleil.x} ${SPOTS.soleil.y})">
    <circle r="13" fill="url(#g-soleil)"/>
    <g class="rayons" stroke="#ffc93c" stroke-width="1.6" stroke-linecap="round">
      ${Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5; return `<line x1="${Math.cos(a) * 8.5}" y1="${Math.sin(a) * 8.5}" x2="${Math.cos(a) * 10.6}" y2="${Math.sin(a) * 10.6}"/>`; }).join('')}
    </g>
    <circle r="${SPOTS.soleil.r}" fill="#ffd84a"/><circle r="${SPOTS.soleil.r - 1.6}" fill="#ffe680"/>
    <circle cx="-2.2" cy="-1" r=".8" fill="#7a4a12"/><circle cx="2.2" cy="-1" r=".8" fill="#7a4a12"/>
    <circle cx="-3.6" cy="1.2" r="1" fill="#ffb37a" opacity=".7"/><circle cx="3.6" cy="1.2" r="1" fill="#ffb37a" opacity=".7"/>
    <path d="M-2.4 1.8 q2.4 2.2 4.8 0" stroke="#7a4a12" stroke-width=".7" fill="none" stroke-linecap="round"/>
  </g>
  <g class="vec">
  <rect x="-200" y="${SOL}" width="520" height="300" fill="url(#g-terre)"/>
  <rect x="-200" y="${SOL + 7}" width="520" height="1.2" fill="#000" opacity=".06"/><rect x="-200" y="${SOL + 22}" width="520" height="1.2" fill="#000" opacity=".05"/>
  <g class="grain">${grain}</g>
  <g class="radicelles">${radicelles}</g>
  <rect x="-200" y="${SOL - .8}" width="520" height="2.2" fill="${C.herbe}"/><rect x="-200" y="${SOL - .8}" width="520" height=".7" fill="#8fd16a"/>
  ${touffes}${fleurs}
  <g class="pierres">${pierres}</g>
  <g id="ver" transform="translate(4 70)">
    <path d="M0 0 q3 -3 6 0 t6 0 t5 0" stroke="#e98b8b" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M3 -.6 v1.2 M7 -.6 v1.2" stroke="#d27373" stroke-width=".4"/>
    <circle cx="16.2" cy="-.6" r=".5" fill="#3b2414"/>
  </g>
  </g>
  <g id="parcelle">
    <rect x="${P.x - 1.6}" y="${SOL - 2.4}" width="2.2" height="4.4" rx=".6" fill="url(#g-bois)"/>
    <rect x="${P.x + P.w - .6}" y="${SOL - 2.4}" width="2.2" height="4.4" rx=".6" fill="url(#g-bois)"/>
    <rect x="${P.x}" y="${SOL - 1.1}" width="${P.w}" height="2.6" rx="1" fill="${C.meuble}"/>
    <rect x="${P.x}" y="${SOL - 1.1}" width="${P.w}" height=".7" rx=".35" fill="#b3824f"/>
    ${[46, 54, 70, 78].map(x => `<path d="M${x} ${SOL - .4} l1.5 -.8 l1.5 .8" stroke="${C.terre3}" stroke-width=".35" fill="none"/>`).join('')}
    <g id="mouille" opacity="0"><path d="M${P.cx - 21} ${SOL + .4} A21 13 0 0 0 ${P.cx + 21} ${SOL + .4}Z" fill="url(#g-mouille)"/></g>
    <path id="trou" d="${HOLE(0)}" fill="${C.trou}"/>
    <path id="rebouche" d="" fill="${C.meuble}"/>
    <g id="graines"></g>
    <g id="racines"></g>
    <g id="plante"></g>
  </g>
  <g id="tas"></g>
  <g id="cible" opacity="0"><rect class="anneau" x="0" y="0" width="1" height="1" rx="3" fill="none" stroke="#fff" stroke-width=".9" stroke-dasharray="2.2 1.6" stroke-linecap="round"/></g>
  <ellipse cx="${SPOTS.herisson.x - 1}" cy="${SOL + .5}" rx="10.5" ry="1.3" fill="#3b2414" opacity=".22"/>
  <g id="herisson" transform="translate(${SPOTS.herisson.x} ${SPOTS.herisson.y})">${HERISSON()}</g>
  <g id="bulle" opacity="0">
    <path d="M${SPOTS.bulle.x + 3} ${SPOTS.bulle.y} h${SPOTS.bulle.w - 6} q3 0 3 3 v${SPOTS.bulle.h - 6} q0 3 -3 3 h-${SPOTS.bulle.w / 2 - 5} l-3 4.5 l-1 -4.5 h-${SPOTS.bulle.w / 2 - 5} q-3 0 -3 -3 v-${SPOTS.bulle.h - 6} q0 -3 3 -3z"
      fill="#fff" stroke="#e6d7c3" stroke-width=".6"/>
    <g id="bulle-in" transform="translate(${SPOTS.bulle.x + SPOTS.bulle.w / 2 - 8} ${SPOTS.bulle.y + SPOTS.bulle.h / 2 - 8}) scale(.16)"></g>
  </g>
  <g id="tonneau"><g id="tonneau-corps">
    <ellipse cx="${T.x + T.w / 2}" cy="${SOL + .4}" rx="${T.w / 2 + 2}" ry="1.4" fill="#000" opacity=".18"/>
    <rect x="${T.x}" y="${T.y}" width="${T.w}" height="${T.h}" rx="3" fill="url(#g-tonneau)"/>
    ${[T.x + 5, T.x + 10, T.x + 15].map(x => `<line x1="${x}" y1="${T.y + 1}" x2="${x}" y2="${SOL - 1}" stroke="#4a2c16" stroke-width=".45"/>`).join('')}
    <rect x="${T.x - .6}" y="${T.y + 4}" width="${T.w + 1.2}" height="2" rx="1" fill="${C.metal}"/>
    <rect x="${T.x - .6}" y="${SOL - 7}" width="${T.w + 1.2}" height="2" rx="1" fill="${C.metal}"/>
    <rect x="${T.x - .6}" y="${T.y + 4}" width="${T.w + 1.2}" height=".6" rx=".3" fill="#cfd5db"/>
    <ellipse cx="${T.x + T.w / 2}" cy="${T.y + .5}" rx="${T.w / 2}" ry="2" fill="#5e3a1f"/>
    <ellipse cx="${T.x + T.w / 2}" cy="${T.y + .9}" rx="${T.w / 2 - 1.4}" ry="1.3" fill="url(#g-eau)"/>
    <circle cx="${T.x + 13}" cy="${SOL - 14}" r="2.2" fill="#3a9be0" opacity=".9"/><circle cx="${T.x + 12.4}" cy="${SOL - 14.6}" r=".6" fill="#fff"/>
  </g></g>
  <rect id="parcelle-hit" x="${P.x - 2}" y="${SOL - 14}" width="${P.w + 4}" height="30" fill="transparent"/>`;
}

/* trou creusé : d de 0 (rien) à 1 (profond) ; HEAP : tas de terre à côté, h de 0 à 1 */
function HOLE(d) {
  const T = SPOTS.trou; if (d <= 0.01) return '';
  const y = SOL + T.prof * d * 2;
  return `M${T.x} ${SOL} Q${T.x + T.w / 2} ${y} ${T.x + T.w} ${SOL}Z`;
}
/* le tas de terre dessiné (dans <g id="tas">) : peint s'il est chargé, sinon le chemin vectoriel */
function HEAP_SVG(h) {
  const T = SPOTS.tas; if (h <= 0.01) return '';
  return PEINT.at('tas', T.x + T.w / 2, SOL + .6, 6.2 * (.35 + .65 * h)) || `<path id="tas-path" d="${HEAP(h)}" fill="${C.meuble}"/>`;
}
/* le tonneau peint, ouvert, plein d'eau de pluie : on y plonge l'arrosoir */
const TONNEAU_PEINT = () => PEINT.at('tonneau', SPOTS.tonneau.x + SPOTS.tonneau.w / 2, SOL + .5, 23.5);
function HEAP(h) {
  const T = SPOTS.tas; if (h <= 0.01) return '';
  const y = SOL - 8 * h * 2;
  return `M${T.x} ${SOL + .4} Q${T.x + T.w / 2} ${y} ${T.x + T.w} ${SOL + .4}Z`;
}

/* ---------------- Le hérisson jardinier (repère : pieds au point (0,0), regarde à droite) ----------------
   Peint (Gemini, planche-c) en morceaux pour garder ses expressions : le corps sans tête, et par-dessus la tête
   (yeux ouverts / fermés pour le clignement / bouche ouverte pour croquer), qui tourne pour dire non.
   Mesures en pixels de la planche (k = unités par pixel), têtes calées sur le haut du chapeau et le bout du nez. */
const HERISSON_PEINT = () => {
  const k = .02, x0 = -12.5, top = -840 * k, im = (n, x, y, w, h, cls = '', extra = '') =>
    `<image href="art/${n}.webp" class="${cls}" x="${(x0 + x * k).toFixed(2)}" y="${(top + y * k).toFixed(2)}" width="${(w * k).toFixed(2)}" height="${(h * k).toFixed(2)}" ${extra}/>`;
  return `<g class="h-corps">${im('herisson-corps', 0, 0, 954, 840)}
    <g class="h-tete">${im('herisson-tete', 553, -103, 686, 679, 't-ouvert')}${im('herisson-dort', 576, -103, 663, 672, 't-dort', 'opacity="0"')}${im('herisson-croque', 575, -103, 664, 673, 't-croque', 'opacity="0"')}
      <g class="h-bouche"></g></g></g>`;
};
const herissonPeint = () => ['herisson-corps', 'herisson-tete', 'herisson-dort', 'herisson-croque'].every(n => PEINT.ok[n]);
function HERISSON() {
  const piquants = Array.from({ length: 9 }, (_, i) => {
    const a = Math.PI * (1.05 + i * 0.1), x = -1 + Math.cos(a) * 10.5, y = -6 + Math.sin(a) * 7.5;
    const a2 = a - .25, a3 = a + .25;
    return `<path d="M${-1 + Math.cos(a2) * 9} ${-6 + Math.sin(a2) * 6.4} L${x + Math.cos(a) * 2.6} ${y + Math.sin(a) * 2.6} L${-1 + Math.cos(a3) * 9} ${-6 + Math.sin(a3) * 6.4}Z" fill="#6b4329"/>`;
  }).join('');
  return `<g class="h-corps">
    <ellipse cx="-3" cy="-.3" rx="3" ry="1.2" fill="#5e3a1f"/><ellipse cx="5" cy="-.3" rx="3" ry="1.2" fill="#5e3a1f"/>
    ${piquants}
    <ellipse cx="-1" cy="-6" rx="10.5" ry="7" fill="#8a5a3c"/>
    <path d="M-8 -9 l2 -1.4 M-4 -11 l2 -1.2 M0 -11.8 l2 -1 M-6 -5 l2 -1.4" stroke="#6b4329" stroke-width=".7" stroke-linecap="round"/>
    <g class="h-tete">
      <ellipse cx="8" cy="-5" rx="6" ry="4.6" fill="#f3d3a6"/>
      <ellipse cx="13.4" cy="-5.6" rx="1.4" ry="1.2" fill="#2b1a10"/>
      <circle cx="8.6" cy="-7.4" r="1" fill="#2b1a10" class="h-oeil"/><circle cx="8.9" cy="-7.8" r=".35" fill="#fff"/>
      <ellipse cx="7.2" cy="-4.2" rx="1.4" ry=".8" fill="#ff9d9d" opacity=".7"/>
      <g class="h-bouche">${FACE.content()}</g>
      <g class="h-chapeau" transform="translate(4 -12)">
        <ellipse cx="0" cy="0" rx="7.5" ry="1.6" fill="#f2cf6b"/><path d="M-4 0 q0 -5 4 -5 q4 0 4 5z" fill="#f2cf6b"/>
        <rect x="-4" y="-1.8" width="8" height="1.3" fill="#e05a4f"/>
      </g>
    </g>
  </g>`;
}
const FACE = {
  content: () => '<path d="M9.4 -3.4 q1.6 1.2 3.2 0" stroke="#2b1a10" stroke-width=".55" fill="none" stroke-linecap="round"/>',
  mange:   () => '<ellipse cx="11" cy="-3" rx="1.3" ry="1.1" fill="#7a2a2a"/>',
  oh:      () => '<circle cx="11" cy="-3.2" r=".8" fill="#7a2a2a"/>',
};

/* ---------------- Les plantes, stade 1 (germe) à 4 (mûre). xs = pieds des plantes. ---------------- */
const leaf = (x, y, rx, ry, rot, col = C.feuille) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${col}" transform="rotate(${rot} ${x} ${y})"/>`;
const germe = x => `<path d="M${x} ${SOL} v-2.6" stroke="${C.feuille2}" stroke-width=".6"/>${leaf(x - 1.2, SOL - 3, 1.4, .7, -25)}${leaf(x + 1.2, SOL - 3, 1.4, .7, 25)}`;
const racine = (x, l) => `<path d="M${x} ${SOL + 1} q-.6 ${l * .5} .3 ${l}" stroke="#f1e6c8" stroke-width=".45" fill="none"/>
  <path d="M${x} ${SOL + l * .4} l-1.4 ${l * .3} M${x} ${SOL + l * .6} l1.3 ${l * .25}" stroke="#f1e6c8" stroke-width=".3" fill="none"/>`;
const fanes = (x, h, n = 5, y0 = SOL) => Array.from({ length: n }, (_, i) => {
  const a = -60 + i * (120 / (n - 1)), r = a * Math.PI / 180;
  return `<path d="M${x} ${y0} q${Math.sin(r) * h * .3} ${-h * .5} ${Math.sin(r) * h * .55} ${-h * Math.cos(r * .6)}" stroke="${C.feuille2}" stroke-width=".55" fill="none"/>` +
    leaf(x + Math.sin(r) * h * .55, y0 - h * Math.cos(r * .6), h * .14, h * .07, a - 90, i % 2 ? C.feuille : '#5cbf55');
}).join('');
const fanesPlumes = (x, h, y0 = SOL) => [-30, -12, 8, 26].map((a, i) => {
  const r = a * Math.PI / 180, ex = x + Math.sin(r) * h * .6, ey = y0 - h * Math.cos(r * .7);
  const brins = [.35, .55, .75, .9].map(t => { const px = x + (ex - x) * t, py = y0 + (ey - y0) * t;
    return `<path d="M${px} ${py} l-1.4 -1.1 M${px} ${py} l1.4 -1.1" stroke="#5cbf55" stroke-width=".5"/>`; }).join('');
  return `<path d="M${x} ${y0} L${ex} ${ey}" stroke="${C.feuille2}" stroke-width=".5"/>${brins}`;
}).join('');
const fleur = (x, y, col = '#fff', coeur = '#ffd23f', r = 1.3) =>
  [0, 72, 144, 216, 288].map(a => `<circle cx="${x + Math.cos(a * Math.PI / 180) * r}" cy="${y + Math.sin(a * Math.PI / 180) * r}" r="${r * .7}" fill="${col}"/>`).join('') +
  `<circle cx="${x}" cy="${y}" r="${r * .55}" fill="${coeur}"/>`;

/* sous la terre : l'autocollant de la récolte, réduit (k), collet au sol, coupé au-dessus du sol (on ne voit que ce qui est enterré) */
const sousSol = (v, x, k) => PEINT.ok[v] ? `<g class="sous" clip-path="url(#sous-sol)"><g transform="translate(${x} ${SOL}) scale(${k})">${ITEM[v].svg()}</g></g>` : '';
const germeP = x => PEINT.at('germe', x, SOL + .3, 4) || germe(x);
/* parties peintes de chaque stade (null = dessin vectoriel) */
const PLANT_PEINT = {
  radis: (st, x) => PEINT.ok['fanes-radis'] && (st === 2 ? racine(x, 6) + sousSol('radis', x, .4) + PEINT.at('fanes-radis', x, SOL + .4, 5.6)
    : racine(x, 8) + sousSol('radis', x, .7) + PEINT.at('fanes-radis', x, SOL + .4, 8.6)),
  carotte: (st, x) => PEINT.ok['fanes-carotte'] && (st === 2 ? sousSol('carotte', x, .45) + PEINT.at('fanes-carotte', x, SOL + .4, 6.4)
    : sousSol('carotte', x, .8) + PEINT.at('fanes-carotte', x, SOL + .4, 10.5)),
  salade: (st, x) => PEINT.ok['salade-jeune'] && racine(x, st === 2 ? 6 : 8) + PEINT.at('salade-jeune', x, SOL + .5, st === 2 ? 3.6 : 6.4),
  fraise: (st, x) => PEINT.ok['fraise-pied'] && racine(x, st === 2 ? 6 : 8) + (st === 3 ? PEINT.at('fraise-fleurs', x, SOL + .5, 8.8) : PEINT.at('fraise-pied', x, SOL + .5, st === 2 ? 5.2 : 8.8)),
};
const PLANT = {
  radis(st, xs) {
    return xs.map(x => {
      if (st === 1) return germeP(x) + racine(x, 4);
      if (st < 4 && PLANT_PEINT.radis(st, x)) return PLANT_PEINT.radis(st, x);
      if (st === 2) return fanes(x, 6, 4) + racine(x, 6) + `<ellipse cx="${x}" cy="${SOL + 1.6}" rx="1.2" ry="1.4" fill="#f7a8bb"/>`;
      if (st === 3) return fanes(x, 9, 5) + racine(x, 8) + `<ellipse cx="${x}" cy="${SOL + 2}" rx="2.4" ry="2.6" fill="#ef6a8d"/>`;
      return '';
    }).join('');
  },
  carotte(st, xs) {
    return xs.map(x => {
      if (st === 1) return germeP(x) + racine(x, 5);
      if (st < 4 && PLANT_PEINT.carotte(st, x)) return PLANT_PEINT.carotte(st, x);
      if (st === 2) return fanesPlumes(x, 6) + `<path d="M${x - .8} ${SOL} L${x} ${SOL + 6} L${x + .8} ${SOL}z" fill="#ffc08a"/>`;
      if (st === 3) return fanesPlumes(x, 10) + `<path d="M${x - 1.8} ${SOL} L${x} ${SOL + 11} L${x + 1.8} ${SOL}z" fill="#ffa14d"/>`;
      return '';
    }).join('');
  },
  tomate(st) {
    const x = SPOTS.parcelle.cx;
    if (st === 1) return germeP(x) + racine(x, 6);
    // peint : jeune plant, puis grand pied tuteuré (en fleurs au stade 3) ; les tomates mûres sont les récoltes posées dessus
    if (PEINT.ok['tomate-pied']) return racine(x - 1, st === 2 ? 8 : 12) + racine(x + 1, st === 2 ? 7 : 11)
      + (st === 2 ? PEINT.at('tomate-jeune', x, SOL + .5, 15)
        // grand pied un peu élargi (les tomates des côtés pendent à ses branches) ; au stade 4, une tige vers chaque tomate
        : `<image href="art/${st === 3 ? 'tomate-fleurs' : 'tomate-pied'}.webp" x="${x - 15}" y="${SOL + .6 - 41}" width="32" height="41" preserveAspectRatio="none"/>`
          + (st === 4 ? [[49, 33], [75, 31]].map(([fx, fy]) => `<path d="M${fx} ${fy - 4} Q${(fx + x) / 2} ${fy - 7} ${x + (fx < x ? -3 : 4)} ${fy - 6}" stroke="#4f7d32" stroke-width=".7" fill="none" stroke-linecap="round"/>`).join('') : ''));
    const h = st === 2 ? 14 : 34, top = SOL - h;
    let s = racine(x - 1, st === 2 ? 8 : 12) + racine(x + 1, st === 2 ? 7 : 11);
    if (st >= 3) s += `<rect x="${x + 2.2}" y="${SOL - 38}" width="1.1" height="40" rx=".5" fill="${C.bois}"/>` +
      `<path d="M${x + 2.6} ${SOL - 12} q-2 1 -2.8 0 M${x + 2.6} ${SOL - 26} q-2 1 -2.8 0" stroke="#e8d7a0" stroke-width=".5" fill="none"/>`;
    s += `<path d="M${x} ${SOL} Q${x - 1.5} ${SOL - h / 2} ${x} ${top}" stroke="${C.feuille2}" stroke-width="1.1" fill="none"/>`;
    const branches = st === 2 ? [[.4, -1], [.7, 1]] : [[.22, -1], [.35, 1], [.5, -1], [.62, 1], [.76, -1], [.88, 1]];
    branches.forEach(([t, side]) => {
      const by = SOL - h * t, bx = x + side * (st === 2 ? 5 : 11);
      s += `<path d="M${x} ${by} Q${(x + bx) / 2} ${by - 3} ${bx} ${by - 1}" stroke="${C.feuille2}" stroke-width=".6" fill="none"/>` +
        leaf(bx, by - 1, st === 2 ? 2.4 : 3.4, st === 2 ? 1.3 : 1.9, side * 20) + leaf((x + bx) / 2, by - 2.6, 2, 1.1, side * -30, '#5cbf55');
    });
    if (st === 3) [[49, 33], [62, 21], [75, 31]].forEach(([fx, fy]) => { s += fleur(fx, fy, '#ffe14d', '#f2a516', 1.1); });
    if (st === 4) [[49, 33], [62, 21], [75, 31]].forEach(([fx, fy]) => { s += `<path d="M${fx} ${fy - 3} Q${(fx + x) / 2} ${fy - 6} ${x} ${fy - 4}" stroke="${C.feuille2}" stroke-width=".5" fill="none"/>`; });
    return s;
  },
  fraise(st, xs) {
    return xs.map((x, i) => {
      if (st === 1) return germeP(x) + racine(x, 4);
      if (PLANT_PEINT.fraise(st, x)) return PLANT_PEINT.fraise(st, x);
      const k = st === 2 ? .6 : 1;
      let s = racine(x, 6 * k + 2);
      [-35, 0, 35].forEach(a => {
        const r = a * Math.PI / 180, lx = x + Math.sin(r) * 5 * k, ly = SOL - 6 * k * Math.cos(r * .5);
        s += `<path d="M${x} ${SOL} L${lx} ${ly}" stroke="${C.feuille2}" stroke-width=".45"/>` +
          [-.9, 0, .9].map(o => leaf(lx + o * 1.6 * k, ly - Math.abs(o) * .4 * k - 1, 1.5 * k, 1.1 * k, o * 30, '#3fa548')).join('');
      });
      if (st === 3) s += fleur(x + (i - 1) * 1.5, SOL - 4.5, '#fff', '#ffd23f', 1);
      if (st === 4) { const it = VEGS.fraise.items[i]; s += `<path d="M${x} ${SOL - 2} Q${(x + it.x) / 2} ${it.y - 4} ${it.x} ${it.y - 2.5}" stroke="${C.feuille2}" stroke-width=".4" fill="none"/>`; }
      return s;
    }).join('');
  },
  salade(st, xs) {
    return xs.map(x => {
      if (st === 1) return germeP(x) + racine(x, 4);
      if (st < 4 && PLANT_PEINT.salade(st, x)) return PLANT_PEINT.salade(st, x);
      if (st === 4) return '';   // mûre : c'est la récolte (ITEM) qui se montre
      const k = st === 2 ? .45 : .8;
      return racine(x, 4 + 5 * k) + LETTUCE(x, SOL, k);
    }).join('');
  },
};
/* plus de jeu (14/12/2026) */
PLANT.courgette = (st, xs, pollen) => xs.map((x, i) => {
  if (st === 1) return germeP(x) + racine(x, 4);
  let s = racine(x, st === 2 ? 6 : 9) + (PEINT.at('courgette-pied', x, SOL + .5, st === 2 ? 5.5 : 10) || fanes(x, st === 2 ? 5 : 9, 5));
  // stade 3 : une fleur par plant ; butinée par l'abeille, elle devient une petite courgette
  if (st === 3) s += pollen && pollen.has(i) ? (PEINT.at('courgette', x, 49.6, 4) || `<ellipse cx="${x}" cy="48" rx="2.4" ry="1.2" fill="#3f8f3a"/>`)
    : (PEINT.at('courgette-fleur', x + 1, 47.5, 7.5) || fleur(x, 44, '#ffc23a', '#f28a16', 2));
  return s;
}).join('');
PLANT.patate = (st, xs) => xs.map(x => {
  if (st === 1) return germeP(x) + racine(x, 4);
  const k = st === 2 ? .45 : st === 3 ? .75 : 1;
  return racine(x - 1, 6 + 4 * k) + racine(x + 1, 5 + 4 * k)
    + (PEINT.at('patate', x, SOL + 5.5 + 6 * k, 6 * k) || `<ellipse cx="${x}" cy="${SOL + 8.5}" rx="${3.8 * k}" ry="${3 * k}" fill="#b98a5a"/>`)
    + (PEINT.at('patate-fanes', x, SOL + .5, st === 2 ? 5.5 : 9.5) || fanes(x, st === 2 ? 5 : 9, 6));
}).join('');
PLANT.pois = (st, xs) => xs.map(x => {
  if (st === 1) return germeP(x) + racine(x, 4);
  return racine(x, st === 2 ? 6 : 8) + (PEINT.at('pois-plante', x, SOL + .5, st === 2 ? 7 : 15.5) || fanes(x, st === 2 ? 6 : 14, 5));
}).join('');
/* une salade (pomme de feuilles ondulées) posée au point (x, y), taille k */
const LETTUCE = (x, y, k = 1) => {
  const f = (dx, dy, rx, ry, c, rot) => `<ellipse cx="${x + dx * k}" cy="${y + dy * k}" rx="${rx * k}" ry="${ry * k}" fill="${c}" transform="rotate(${rot} ${x + dx * k} ${y + dy * k})"/>`;
  return f(-4.4, -2, 3.6, 2.2, '#4f9e36', -30) + f(4.4, -2, 3.6, 2.2, '#4f9e36', 30) + f(-2.6, -4.2, 3.4, 2.6, '#6cc04a', -20) + f(2.6, -4.2, 3.4, 2.6, '#6cc04a', 20)
    + f(0, -4.6, 3.6, 3.2, '#9be07a', 0) + f(0, -5.6, 2, 1.8, '#c8f0a8', 0)
    + `<path d="M${x - 3 * k} ${y - 3 * k} q${3 * k} ${-1.4 * k} ${6 * k} 0" stroke="#3d8a2a" stroke-width="${.3 * k}" fill="none"/>`;
};

/* ---------------- Ce qu'on récolte (repère : point d'accroche en (0,0), unités du jardin) ----------------
   vb = viewBox du dessin [x, y, largeur, hauteur]. Largeur 13 : la cible fait au moins 13 unités. */
const ITEM = {
  radis: { vb: [-6.5, -12, 13, 19], svg: () => fanes(0, 10, 5, 0) +
    `<ellipse cx="0" cy="2.6" rx="3.6" ry="3.8" fill="#e8436b"/><ellipse cx="-1.2" cy="1.4" rx="1" ry="1.4" fill="#fff" opacity=".35"/>
     <path d="M0 6.2 q.3 2 -.2 4" stroke="#f1e6c8" stroke-width=".45" fill="none"/>` },
  carotte: { vb: [-6.5, -13, 13, 27], svg: () => fanesPlumes(0, 12, 0) +
    `<path d="M-2.8 0 Q-2.6 6 0 13 Q2.6 6 2.8 0z" fill="#ff8a1f"/>
     <path d="M-2 3 h1.6 M.6 6 h1.4 M-1.2 9 h1.2" stroke="#d96a0c" stroke-width=".4" stroke-linecap="round"/>` },
  tomate: { vb: [-6.5, -6.5, 13, 13], svg: () =>
    `<circle cx="0" cy=".6" r="4.6" fill="#e8382f"/><ellipse cx="-1.6" cy="-1" rx="1.3" ry=".9" fill="#fff" opacity=".4"/>
     <path d="M0 -3.4 l-2.4 -1 l1.3 1.8 l-1.4 1.2 l2.5 -.8 l2.5 .8 l-1.4 -1.2 l1.3 -1.8z" fill="${C.feuille2}"/>
     <path d="M0 -3.8 v-2.2" stroke="${C.feuille2}" stroke-width=".7" stroke-linecap="round"/>` },
  fraise: { vb: [-6.5, -6.5, 13, 13], svg: () =>
    `<path d="M-4 -1.6 Q-4.4 3 0 6 Q4.4 3 4 -1.6 Q0 -3.6 -4 -1.6z" fill="#ff3d5a"/>
     ${[[-2, 0], [0, -.4], [2, 0], [-1.2, 2], [1.2, 2], [0, 4]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx=".3" ry=".45" fill="#ffd86b"/>`).join('')}
     <path d="M0 -2.4 l-3 -.6 l1.8 -.6 l-.6 -1.4 l1.8 1 l1.8 -1 l-.6 1.4 l1.8 .6z" fill="#3fa548"/>
     <path d="M0 -3 v-3" stroke="#3fa548" stroke-width=".6" stroke-linecap="round"/>` },
};
ITEM.salade = { vb: [-6.5, -9, 13, 14], svg: () => LETTUCE(0, 0, 1.15) + `<path d="M0 0 q.4 2 -.3 4" stroke="#f1e6c8" stroke-width=".5" fill="none"/>` };
/* mauvaise herbe (pissenlit) : feuilles dentelées, une fleur jaune, la racine (point d'accroche au pied, en (0,0)) */
const WEED = { vb: [-6.5, -12, 13, 17], svg: () =>
  [-50, -20, 15, 45].map(a => `<path d="M0 0 l${Math.sin(a * Math.PI / 180) * 6} ${-Math.cos(a * Math.PI / 180) * 6.4} l.9 1.2 l.6 -.2" stroke="#5a8f2a" stroke-width="1.6" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`).join('')
  + `<path d="M0 0 v-9" stroke="#6aa33a" stroke-width=".5"/>` + fleur(0, -9.6, '#ffd23f', '#f2a516', 1.2)
  + `<path d="M0 .4 q-.5 2.4 .2 4.4" stroke="#f1e6c8" stroke-width=".6" fill="none"/>` };
/* la limace (regarde à droite, point (0,0) sous son ventre) */
const SLUG = { vb: [-7.5, -8, 15, 9], svg: () =>
  `<path d="M-7 0 Q-6 -4 -1 -4 Q4 -4.6 5.4 -2.6 Q6.6 -1 6 0z" fill="#c9a45a" stroke="#8c6a2c" stroke-width=".4"/>
   <path d="M-5 -1.2 q4 -1.6 9 -.8" stroke="#e8cc8a" stroke-width=".6" fill="none" opacity=".8"/>
   <path d="M3.6 -3.6 l1 -3 M5 -3.2 l2 -2.6" stroke="#8c6a2c" stroke-width=".45" stroke-linecap="round"/>
   <circle cx="4.6" cy="-6.6" r=".7" fill="#2b1a10"/><circle cx="7" cy="-5.8" r=".7" fill="#2b1a10"/>
   <path d="M4.2 -1.6 q.8 .6 1.4 0" stroke="#2b1a10" stroke-width=".3" fill="none"/>` };
/* peints : [bas, hauteur] dans le repère de la récolte (collet / point d'accroche en (0,0)). Le bas = bas du vb pour une racine
   (posée, elle touche la terre) ; pour un fruit, le bas à 4,6 (posé, il touche la terre : restOffset). */
/* plus de jeu (14/12/2026) : courgette (couchée au pied), pomme de terre (sous la terre), cosse de petits pois (pend au rame) */
ITEM.courgette = { vb: [-6.5, -6.5, 13, 13], svg: () => `<ellipse cx="0" cy="1" rx="5.2" ry="2.4" fill="#3f8f3a" transform="rotate(-18)"/><ellipse cx="-1.6" cy="0" rx="2" ry=".6" fill="#9be07a" opacity=".5" transform="rotate(-18)"/>` };
ITEM.patate = { vb: [-6.5, -6.5, 13, 13], svg: () => `<ellipse cx="0" cy="0" rx="3.8" ry="3" fill="#b98a5a" stroke="#7a5532" stroke-width=".4"/><circle cx="-1.2" cy="-.6" r=".3" fill="#7a5532"/><circle cx="1.4" cy=".8" r=".3" fill="#7a5532"/>` };
ITEM.pois = { vb: [-6.5, -6.5, 13, 13], svg: () => `<path d="M-5 3 Q0 -6 5 -3 Q1 3 -5 3z" fill="#7cc24a" stroke="#3f7a2a" stroke-width=".4"/>`,
  panier: () => [[-2, 1], [2, 1], [0, -2]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.9" fill="#7cc24a" stroke="#3f7a2a" stroke-width=".3"/>`).join('') };
const ITEM_PEINT = { radis: [7, 19], carotte: [14, 22.6], tomate: [4.6, 12.3], fraise: [4.6, 13], salade: [5, 14], courgette: [4.2, 8.5], patate: [3, 6], pois: [4.6, 10] };
const IMG_OF = { pois: 'cosse' };   // nom de l'autocollant quand il diffère du légume
for (const [v, [b, h]] of Object.entries(ITEM_PEINT)) { const vec = ITEM[v].svg; ITEM[v].svg = () => PEINT.at(IMG_OF[v] || v, 0, b, h) || vec(); }
{ const vec = ITEM.pois.panier; ITEM.pois.panier = () => PEINT.at('pois', 0, 3.2, 6.4) || vec(); }
/* ce qu'on voit d'une récolte dans le panier (les petits pois : les pois, sans la cosse) */
const dansPanier = v => (ITEM[v].panier || ITEM[v].svg)();
/* la cosse ouverte (une tape : les pois roulent dans le panier) */
const COSSE_OUVERTE = () => PEINT.at('cosse-ouverte', 0, 4.6, 10.4) || ITEM.pois.panier();

/* ---------- Imprévus et amis (14/12/2026) : repère du jardin, (0,0) = posé au sol (bas au centre) sauf mention ---------- */
const SPRITE = (n, b, h, vb, vec) => ({ vb, svg: () => PEINT.at(n, 0, b, h) || vec() });
const OISEAU = SPRITE('oiseau', .4, 9, [-6.5, -10, 13, 10.5], () => `<ellipse cx="0" cy="-4" rx="4.5" ry="3.4" fill="#9a6a40"/><circle cx="3.6" cy="-7" r="2.2" fill="#9a6a40"/><path d="M5.6 -7.2 l1.6 .6 l-1.6 .6z" fill="#e0a030"/><circle cx="4.2" cy="-7.4" r=".4" fill="#222"/>`);
const OISEAU_VOL = SPRITE('oiseau-vol', 1, 11, [-6.5, -10, 13, 10.5], () => OISEAU.svg());
const EPOUVANTAIL = SPRITE('epouvantail', .5, 17, [-7.5, -17.5, 15, 18], () => `<path d="M0 0 V-15 M-7 -10 H7" stroke="#8a6a4a" stroke-width="1"/><rect x="-3" y="-12" width="6" height="7" fill="#8aa0b8"/><circle cx="0" cy="-14" r="2.2" fill="#f2d38a"/><path d="M-3.6 -15.6 h7.2 l-1.6 -2 h-4z" fill="#e8c35a"/>`);
const CHENILLE = SPRITE('chenille', .5, 5.4, [-6.5, -6, 13, 7], () => [-3, -1, 1, 3].map((x, i) => `<circle cx="${x}" cy="-1.6" r="${i === 3 ? 1.8 : 1.5}" fill="#8fd14f" stroke="#4f8a2a" stroke-width=".3"/>`).join(''));
const CHOU = { vb: [-5, -6, 10, 6.5], svg: () => PEINT.ok['feuille-chou'] ? `<g transform="scale(1 .55)">${PEINT.at('feuille-chou', 0, .8, 8.6)}</g>` : `<ellipse cx="0" cy="-2" rx="5.5" ry="2.4" fill="#7cc95a"/>` };
const ABEILLE = SPRITE('abeille', 3.6, 7.2, [-6.5, -6.5, 13, 13], () => `<ellipse cx="0" cy="0" rx="3.2" ry="2.4" fill="#ffd23f" stroke="#3a2a10" stroke-width=".4"/><path d="M-1 -2.3 v4.6 M1 -2.3 v4.6" stroke="#3a2a10" stroke-width=".7"/><ellipse cx="-1" cy="-3.2" rx="1.4" ry="1" fill="#e8f6ff" opacity=".8"/>`);
const AMI = {
  coccinelle: SPRITE('coccinelle', 2.6, 5.2, [-6.5, -6.5, 13, 13], () => `<circle cx="0" cy="0" r="2.4" fill="#e8382f"/><circle cx="0" cy="-2.2" r="1.1" fill="#222"/><circle cx="-1" cy=".4" r=".5" fill="#222"/><circle cx="1" cy=".6" r=".5" fill="#222"/>`),
  papillon: SPRITE('papillon', 3, 6, [-6.5, -6.5, 13, 13], () => `<ellipse cx="-2.2" cy="-1" rx="2.2" ry="2.6" fill="#ffb36b"/><ellipse cx="2.2" cy="-1" rx="2.2" ry="2.6" fill="#ffb36b"/><rect x="-.3" y="-3" width=".6" height="5" fill="#6a4a2a"/>`),
};
/* le nuage de pluie (viewBox 0 0 100 60) et une goutte, un petit pois qui roule */
const RAINCLOUD = () => PEINT.ok['nuage-pluie'] ? icon(PEINT.box('nuage-pluie', 0, 0, 100, 60), '0 0 100 60')
  : icon(`<g fill="#6f8296"><circle cx="30" cy="34" r="18"/><circle cx="52" cy="24" r="22"/><circle cx="74" cy="34" r="17"/><rect x="14" y="34" width="74" height="18" rx="9"/></g>`, '0 0 100 60');
const PEA = () => icon(`<circle cx="50" cy="50" r="40" fill="#7cc24a" stroke="#3f7a2a" stroke-width="6"/><circle cx="36" cy="36" r="10" fill="#fff" opacity=".4"/>`);
/* la commande du hérisson (fil rouge) : un panier, puis les légumes à rapporter (pâles tant qu'ils manquent) */
const COMMANDE_SVG = (vegs, fait) => icon(`${PEINT.box('panier', 0, 0, 28, 28) || `<path d="M3 12 h22 l-3 14 h-16z" fill="#d9a05b"/>`}`
  + vegs.map((v, i) => `<g opacity="${fait.includes(v) ? 1 : .32}"><svg x="${32 + i * 27}" y="1" width="26" height="26" viewBox="0 0 100 100" overflow="visible">${VEG_ICON[v]()}</svg></g>`).join(''),
  `0 0 ${32 + vegs.length * 27} 28`);
{ const vec = WEED.svg; WEED.svg = () => PEINT.at('herbe', 0, 5, 17) || vec(); }
{ const vec = SLUG.svg; SLUG.svg = () => PEINT.ok.limace ? `<g transform="scale(-1 1)">${PEINT.at('limace', 0, 1, 9.8)}</g>` : vec(); }   // peinte tournée à gauche : retournée
const itemSVG = v => { const I = ITEM[v]; return `<svg viewBox="${I.vb.join(' ')}" overflow="visible">${I.svg()}</svg>`; };

/* ---------------- Icônes des légumes (viewBox 0 0 100 100) ---------------- */
const VEG_ICON_PEINT = v => PEINT.box(v === 'pois' ? 'cosse' : v, 10, 6, 80, 88);
const VEG_ICON = {
  radis:   () => `<g transform="translate(50 60) scale(5.2)">${ITEM.radis.svg()}</g>`,
  carotte: () => `<g transform="translate(50 40) scale(3.6) rotate(-20)">${ITEM.carotte.svg()}</g>`,
  tomate:  () => `<g transform="translate(50 54) scale(8)">${ITEM.tomate.svg()}</g>`,
  fraise:  () => `<g transform="translate(50 52) scale(7.6)">${ITEM.fraise.svg()}</g>`,
  salade:  () => `<g transform="translate(50 74) scale(6)">${LETTUCE(0, 0, 1.15)}</g>`,
  courgette: () => `<g transform="translate(50 50) scale(7)">${ITEM.courgette.svg()}</g>`,
  patate:  () => `<g transform="translate(50 50) scale(9)">${ITEM.patate.svg()}</g>`,
  pois:    () => `<g transform="translate(50 50) scale(7)">${ITEM.pois.svg()}</g>`,
};
for (const v of Object.keys(VEG_ICON)) { const vec = VEG_ICON[v]; VEG_ICON[v] = () => VEG_ICON_PEINT(v) || vec(); }
const icon = (inner, vb = '0 0 100 100') => `<svg viewBox="${vb}" overflow="visible">${inner}</svg>`;

/* ---------------- Les outils (viewBox 0 0 100 100) ---------------- */
/* outils peints : l'image, plus ce qui change (légume du sachet, niveau d'eau, contenu du panier) dessiné par-dessus */
const TOOL_PEINT = {
  pelle: () => PEINT.box('pelle', 2, 2, 96, 96),
  sachet: v => PEINT.ok.sachet && PEINT.box('sachet', 2, 2, 96, 96) + `<g transform="translate(27 22) scale(.46)">${VEG_ICON[v]()}</g>`
    + [36, 46, 56, 66].map(x => `<ellipse cx="${x}" cy="82" rx="3.2" ry="2.2" fill="${VEGS[v].graine}" stroke="#8a6a3a" stroke-width=".6"/>`).join(''),
  // l'eau se voit dans le corps (x 39–81, y 36–88 de l'image calée en 0 9,4 100 81,2)
  arrosoir: niveau => PEINT.ok.arrosoir && PEINT.box('arrosoir', 0, 0, 100, 100)
    + `<defs><clipPath id="corps-arrosoir"><rect x="40" y="37" width="40.5" height="51" rx="5"/></clipPath></defs>
       <g clip-path="url(#corps-arrosoir)"><rect class="eau" x="40" y="${88 - 51 * niveau}" width="40.5" height="${51 * niveau}" fill="#4aa8ec" opacity=".6"/>
       <rect x="40" y="${88 - 51 * niveau}" width="40.5" height="${niveau > .02 ? 2 : 0}" fill="#bfe6ff" opacity=".8"/></g>`,
  // le panier : l'image, les récoltes dedans, puis l'avant de la corbeille redessiné par-dessus (elles sont dedans, pas devant)
  panier: (contenu = []) => PEINT.ok.panier && PEINT.box('panier', 2, 2, 96, 96)
    + contenu.slice(-6).map((v, i) => `<g transform="translate(${28 + (i % 3) * 22} ${52 - Math.floor(i / 3) * 7}) scale(2.1)">${dansPanier(v)}</g>`).join('')
    + `<defs><clipPath id="avant-panier"><path d="M0 49 Q50 66 100 49 V100 H0Z"/></clipPath></defs><g clip-path="url(#avant-panier)">${PEINT.box('panier', 2, 2, 96, 96)}</g>`,
};
const TOOL = {
  pelle: () => icon(`
    <path d="M78 6 L48 58" stroke="${C.bois}" stroke-width="9" stroke-linecap="round"/>
    <path d="M70 4 h16 a5 5 0 0 1 0 10 h-16z" fill="${C.bois2}" transform="rotate(-60 78 9)"/>
    <path d="M40 52 L58 62 L44 92 Q34 98 26 92 Q22 84 26 76z" fill="#b9c3cc" stroke="#7d8894" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M36 66 L46 72" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>`),
  sachet: v => icon(`
    <path d="M22 14 h56 v76 h-56z" fill="#fff4d6" stroke="#d9b779" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M22 14 l6 -6 h44 l6 6" fill="#f2dcaa" stroke="#d9b779" stroke-width="2.5" stroke-linejoin="round"/>
    <rect x="26" y="22" width="48" height="50" rx="6" fill="#d8f0c4"/>
    <g transform="translate(25 22) scale(.5)">${VEG_ICON[v]()}</g>
    ${[32, 44, 56, 68].map(x => `<ellipse cx="${x}" cy="81" rx="3" ry="2" fill="${VEGS[v].graine}"/>`).join('')}`),
  // niveau d'eau visible dans le corps (de 0 à 1)
  arrosoir: niveau => icon(`
    <defs><clipPath id="corps-arrosoir"><rect x="40" y="40" width="48" height="50" rx="8"/></clipPath></defs>
    <path d="M54 40 Q66 10 82 40" stroke="#2e8b3e" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M44 74 L12 34" stroke="#3a9c4a" stroke-width="8" stroke-linecap="round"/>
    <ellipse cx="9" cy="30" rx="8" ry="5" fill="#2e8b3e" transform="rotate(-50 9 30)"/>
    <rect x="40" y="40" width="48" height="50" rx="8" fill="#4caf50"/>
    <g clip-path="url(#corps-arrosoir)"><rect class="eau" x="40" y="${90 - 50 * niveau}" width="48" height="${50 * niveau}" fill="#5ab8f0" opacity=".85"/></g>
    <rect x="40" y="40" width="48" height="50" rx="8" fill="none" stroke="#2e8b3e" stroke-width="3"/>
    <path d="M48 50 v28" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".45"/>`),
  panier: (contenu = []) => icon(`
    <path d="M22 46 Q50 0 78 46" stroke="${C.bois}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <g class="dedans">${contenu.slice(-6).map((v, i) => `<g transform="translate(${26 + (i % 3) * 24} ${38 - Math.floor(i / 3) * 10}) scale(2.1)">${dansPanier(v)}</g>`).join('')}</g>
    <path d="M12 46 h76 l-8 42 h-60z" fill="#d9a05b" stroke="${C.bois2}" stroke-width="3" stroke-linejoin="round"/>
    ${[58, 70].map(y => `<path d="M${14 + (y - 46) * .19} ${y} h${72 - (y - 46) * .38}" stroke="${C.bois2}" stroke-width="2" opacity=".6"/>`).join('')}
    ${[30, 50, 70].map(x => `<path d="M${x} 48 v38" stroke="${C.bois2}" stroke-width="2" opacity=".5"/>`).join('')}`),
};

for (const k of Object.keys(TOOL_PEINT)) { const vec = TOOL[k]; TOOL[k] = (...a) => { const p = TOOL_PEINT[k](...a); return p ? icon(p) : vec(...a); }; }
/* le nuage gris qui cache le soleil (viewBox 0 0 100 60) */
const CLOUD = () => PEINT.ok.nuage ? icon(PEINT.box('nuage', 0, 0, 100, 60), '0 0 100 60') : icon(`
  <g fill="#cfd8e3"><circle cx="30" cy="34" r="18"/><circle cx="52" cy="24" r="22"/><circle cx="74" cy="34" r="17"/><rect x="14" y="34" width="74" height="18" rx="9"/></g>
  <g fill="#e6edf5"><circle cx="46" cy="20" r="12"/><circle cx="28" cy="32" r="9"/></g>
  <circle cx="42" cy="38" r="2" fill="#7d8894"/><circle cx="58" cy="38" r="2" fill="#7d8894"/>
  <path d="M44 46 q6 -4 12 0" stroke="#7d8894" stroke-width="2" fill="none" stroke-linecap="round"/>`, '0 0 100 60');

/* ---------------- Petits effets ---------------- */
const SEED = col => icon(`<ellipse cx="50" cy="50" rx="34" ry="24" fill="${col}"/><ellipse cx="40" cy="42" rx="10" ry="6" fill="#fff" opacity=".35"/>`);
const BUBBLE = () => icon(`<circle cx="50" cy="50" r="42" fill="#bfe6ff" fill-opacity=".6" stroke="#4aa6e0" stroke-width="8"/><circle cx="36" cy="34" r="11" fill="#fff"/>`);
const DROP = () => icon(`<path d="M50 6 Q80 52 74 70 A26 26 0 0 1 26 70 Q20 52 50 6z" fill="#5ab8f0"/><ellipse cx="40" cy="64" rx="6" ry="9" fill="#fff" opacity=".5"/>`);
const CLOD = () => PEINT.ok.motte ? icon(PEINT.box('motte', 4, 4, 92, 92)) : icon(`<path d="M20 60 Q14 34 40 28 Q56 14 74 32 Q92 44 80 66 Q62 84 40 78 Q22 76 20 60z" fill="${C.meuble}"/><circle cx="44" cy="44" r="5" fill="${C.terre2}"/><circle cx="64" cy="58" r="4" fill="${C.terre2}"/>`);
const STAR = (col = '#ffd23f') => icon(`<path d="M50 4 L62 38 L98 38 L69 59 L80 94 L50 73 L20 94 L31 59 L2 38 L38 38Z" fill="${col}"/>`);
const HAND = () => icon(`
  <path d="M38 92 Q22 78 24 60 L26 44 Q28 38 34 40 L36 52 L36 16 Q36 8 44 8 Q52 8 52 16 L52 44 L54 36 Q60 30 66 36 L66 46 Q72 40 78 46 L78 56 Q84 52 88 58 L86 76 Q82 92 68 94z"
    fill="#ffe0c2" stroke="#c98c5a" stroke-width="3" stroke-linejoin="round"/>`);

/* ---------------- La bulle du hérisson : le légume, puis ce qu'il faut faire ---------------- */
/* n pastilles du légume en bas de la bulle (fait : combien sont pleines) */
const COMPTE = (v, n, fait) => { const w = 25, x0 = 50 - n * w / 2;
  return Array.from({ length: n }, (_, i) => `<g opacity="${i < fait ? 1 : .4}"><circle cx="${x0 + i * w + w / 2}" cy="94" r="12" fill="#fff" stroke="#e6d7c3" stroke-width="1.5"/>`
    + `<svg x="${x0 + i * w + 2}" y="${83}" width="21" height="21" viewBox="0 0 100 100" overflow="visible">${VEG_ICON[v]()}</svg></g>`).join(''); };
const STEP_ICON = {
  // le légume ; s'il y a plusieurs plants, autant de petits légumes en dessous (comptage visuel, 14/12/2026)
  legume:   (v, g) => (g && g.pos && g.pos.length > 1 ? `<g transform="translate(14 -4) scale(.72)">${VEG_ICON[v]()}</g>${COMPTE(v, g.pos.length, g.pos.length)}` : VEG_ICON[v]()),
  choix:    v => TOOL.sachet(v).replace(/<\/?svg[^>]*>/g, ''),
  oiseau:   () => `<g transform="translate(30 92) scale(4.6)">${OISEAU.svg()}</g><g transform="translate(76 96) scale(4.2)">${EPOUVANTAIL.svg()}</g>`,
  averse:   () => `<g transform="translate(0 4)">${RAINCLOUD().replace(/<\/?svg[^>]*>/g, '')}</g>` + [22, 42, 62, 80].map((x, i) => `<path d="M${x} ${70 + (i % 2) * 8} l-3 10" stroke="#4aa6e0" stroke-width="5" stroke-linecap="round"/>`).join(''),
  chenille: () => `<g transform="translate(28 54) scale(5)">${CHENILLE.svg()}</g><g transform="translate(70 96) scale(4.4)">${CHOU.svg()}</g><path d="M40 70 Q54 62 60 78" stroke="#e05a4f" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  abeille:  () => `<g transform="translate(30 36) scale(4.4)">${ABEILLE.svg()}</g>${PEINT.box('courgette-fleur', 50, 40, 46, 56) || fleur(72, 70, '#ffc23a', '#f28a16', 14)}`,
  fouille:  v => `<g transform="translate(-2 -4) scale(.7)">${TOOL.pelle().replace(/<\/?svg[^>]*>/g, '')}</g><g transform="translate(70 76) scale(4.2)">${ITEM[v].svg()}</g>`,
  creuse:   () => `<g transform="translate(5 0) scale(.9)">${TOOL.pelle().replace(/<\/?svg[^>]*>/g, '')}</g>`,
  seme:     v => TOOL.sachet(v).replace(/<\/?svg[^>]*>/g, ''),
  rebouche: () => `<path d="M10 84 Q50 50 90 84z" fill="${C.meuble}"/><g transform="translate(26 10) scale(.5)">${HAND().replace(/<\/?svg[^>]*>/g, '')}</g>
                   <path d="M14 30 h14 M72 30 h14" stroke="#c98c5a" stroke-width="4" stroke-linecap="round"/>`,
  arrose:   () => TOOL.arrosoir(1).replace(/<\/?svg[^>]*>/g, '').replace('corps-arrosoir', 'corps-arrosoir-b').replace('url(#corps-arrosoir)', 'url(#corps-arrosoir-b)'),
  // remplir : l'arrosoir plongé dans le tonneau, des bulles remontent
  remplir:  () => `<g transform="translate(10 -6) scale(.8)">${TOOL.arrosoir(.4).replace(/<\/?svg[^>]*>/g, '').replace(/corps-arrosoir/g, 'corps-arrosoir-c')}</g>
                   ${PEINT.box('tonneau', 14, 42, 72, 58, true) || `<rect x="22" y="44" width="56" height="52" rx="8" fill="${C.bois2}"/><ellipse cx="50" cy="46" rx="28" ry="6" fill="#5ab8f0"/>`}
                   ${[[30, 26, 5], [74, 18, 4], [80, 32, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#dff3ff" stroke="#5ab8f0" stroke-width="1.6"/>`).join('')}`,
  soleil:   () => `<circle cx="50" cy="50" r="26" fill="#ffd84a"/>${Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4;
                     return `<line x1="${50 + Math.cos(a) * 32}" y1="${50 + Math.sin(a) * 32}" x2="${50 + Math.cos(a) * 44}" y2="${50 + Math.sin(a) * 44}" stroke="#ffc93c" stroke-width="7" stroke-linecap="round"/>`; }).join('')}`,
  // le panier ; plusieurs récoltes : une pastille par récolte, pâle tant qu'elle n'est pas dans le panier
  recolte:  (v, g) => (g && g.pos && g.pos.length > 1 ? `<g transform="translate(14 -4) scale(.72)">${TOOL.panier(g.panier).replace(/<\/?svg[^>]*>/g, '')}</g>${COMPTE(v, g.pos.length, g.panier.length)}`
    : TOOL.panier().replace(/<\/?svg[^>]*>/g, '')),
  // arracher les mauvaises herbes : un pissenlit et une flèche vers le haut
  desherbe: () => `<g transform="translate(50 70) scale(5)">${WEED.svg()}</g><path d="M82 70 V22 M72 32 L82 20 L92 32" stroke="#e05a4f" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  // la limace emportée loin : la limace et une flèche vers la gauche
  limace:   () => `<g transform="translate(60 74) scale(5)">${SLUG.svg()}</g><path d="M34 30 H8 M18 20 L6 30 L18 40" stroke="#e05a4f" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  pousse:   () => STEP_ICON.soleil(),
};
