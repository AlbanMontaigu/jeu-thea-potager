/* ====== Le potager de Théa : CONTENU (données seulement, aucune logique) ======
   Repère du jardin : viewBox 0 0 120 100, la surface du sol est à y = 50 (au-dessus le ciel, en dessous la terre en coupe).
   Ajouter un légume = une entrée VEGS + ses dessins dans art.js (PLANT.<id>, ITEM.<id>, VEG_ICON.<id>). Le moteur ne bouge pas. */

const SOL = 50;   // y de la surface du sol

/* Où sont les choses dans le jardin (unités du viewBox) */
const SPOTS = {
  herisson: { x: 14, y: 50 },                       // le guide, assis sur le sol à gauche
  bulle:    { x: 4, y: 5, w: 24, h: 22 },            // sa bulle (dessin du légume, puis de l'étape)
  tas:      { x: 34, w: 11 },                        // tas de terre (à gauche de la parcelle)
  parcelle: { x: 42, w: 40, cx: 62 },                // la planche du potager
  trou:     { x: 50, w: 24, prof: 12 },              // le trou creusé à la pelle
  // cuve trapue (Alban, 14/12/2026 : « plus large et plus bas », avant 18 × 22) : eau de y = 36 (fond) à bord (avant), l'arrosoir y plonge
  tonneau:  { x: 97.3, y: 34, w: 21.8, h: 16, bord: 39, eau: 36 },
  soleil:   { x: 106, y: 12, r: 7, rayons: 11, haut: .2 }, // placé par placeSun : centré, à 20 % du haut visible (rayons : rayon des rayons + marge)
  terre:    22,                                      // terre visible sous le sol (trou, racines, marge) : cadre()
  herbes:   [43, 57, 80],                            // mauvaises herbes (x au pied), espacées d'au moins 13 unités
  limace:   { from: 24, to: 52 },                    // la limace arrive de la gauche vers la parcelle
  // plus de jeu (14/12/2026), mesuré : le hérisson finit à x = 26,3 (y ≥ 31), la bulle à x = 28 (y ≤ 31,5), le tonneau commence
  // à x = 97, un rang de 4 plants occupe 36 → 88. À gauche : le chou de la chenille (étroit), l'abeille sous la bulle ; l'ami du
  // jour vole dans le ciel à gauche (loin du soleil, de la bulle et des tomates). À droite, entre la planche et le tonneau : l'épouvantail.
  chou:     31.5,
  abeille:  { x: 34, y: 40 },
  ami:      { x: 36, y: 20 },
  droite:   89,
  oiseau:   { x: 66, from: -20 },                    // l'oiseau se pose au bord du trou (il arrive du ciel, à gauche)
  sachets:  [48, 62, 76],                            // choisir le bon sachet : posés debout sur la planche
  // une partie = 1 à 4 plants en rang (récolte multiple ; espacés de 13 unités au moins)
  rangs:    { 1: [62], 2: [55, 69], 3: [49, 62, 75], 4: [42.5, 55.5, 68.5, 81.5] },
};

/* Les légumes.
   kind : 'racine' = on tire la plante vers le haut pour l'arracher ; 'fruit' = on décroche le fruit du pied.
   graines : couleur et nombre de graines à verser ; items : ce qu'on récolte (x, y = point d'accroche dans le jardin :
   pied de la plante pour une racine, centre du fruit sinon). Les items sont espacés d'au moins 13 unités (grandes cibles).
   Récolte multiple (14/12/2026) : n = [min, max] plants par partie. rang = y de l'accroche, les x viennent de SPOTS.rangs[n] ;
   sans rang (tomate : un seul pied), on garde n des items.
   kind 'cosse' (petits pois) : on décroche la cosse, puis une tape l'ouvre et les pois roulent dans le panier.
   kind 'tubercule' (pomme de terre) : à la récolte on creuse avec la pelle, les patates apparaissent sous la terre.
   abeille : à la floraison (stade 3), on glisse l'abeille sur les fleurs pour qu'elles deviennent des fruits (courgette). */
const VEGS = {
  radis: {
    kind: 'racine', graine: '#a86b3c', grains: 5, couleur: '#e8436b',
    items: [{ x: 49, y: SOL }, { x: 62, y: SOL }, { x: 75, y: SOL }], rang: SOL, n: [1, 4],
  },
  carotte: {
    kind: 'racine', graine: '#c9a06a', grains: 6, couleur: '#ff8a1f',
    items: [{ x: 49, y: SOL }, { x: 62, y: SOL }, { x: 75, y: SOL }], rang: SOL, n: [1, 4],
  },
  tomate: {
    kind: 'fruit', graine: '#e9d38a', grains: 4, couleur: '#e8382f', cime: 9.5,   // haute (tuteur) : sommet au stade 4 (sinon 36)
    items: [{ x: 49, y: 33 }, { x: 62, y: 21 }, { x: 75, y: 31 }], n: [2, 3],
  },
  fraise: {
    kind: 'fruit', graine: '#f0c36a', grains: 4, couleur: '#ff3d5a',
    items: [{ x: 49, y: 44 }, { x: 62, y: 44 }, { x: 75, y: 44 }], rang: 44, n: [2, 4],
  },
  salade: {
    kind: 'racine', graine: '#d9cfa8', grains: 5, couleur: '#7cc95a',
    items: [{ x: 49, y: SOL }, { x: 62, y: SOL }, { x: 75, y: SOL }], rang: SOL, n: [1, 3],
  },
  courgette: {
    kind: 'fruit', abeille: true, graine: '#efe3b0', grains: 4, couleur: '#3f8f3a',
    items: [{ x: 49, y: 46 }, { x: 62, y: 46 }, { x: 75, y: 46 }], rang: 46, n: [1, 3],
  },
  patate: {
    kind: 'tubercule', graine: '#b98a5a', grains: 4, couleur: '#b98a5a',
    items: [{ x: 49, y: SOL + 8 }, { x: 62, y: SOL + 9 }, { x: 75, y: SOL + 8 }], rang: SOL + 8.5, n: [2, 3],
  },
  pois: {
    kind: 'cosse', graine: '#9cc86a', grains: 5, couleur: '#7cc95a',
    items: [{ x: 49, y: 37 }, { x: 62, y: 37 }, { x: 75, y: 37 }], rang: 37, n: [2, 3],
  },
};

/* Les étapes d'une partie, dans l'ordre (la bulle du hérisson montre celle en cours).
   Plus de jeu (14/12/2026) : chaque partie tire 0, 1 ou 2 IMPREVUS (jamais ceux de la partie d'avant, un par moment),
   glissés à leur moment : après le semis (l'oiseau picore les graines), à la place de l'arrosage (l'averse arrose toute seule,
   son nuage cache ensuite le soleil), après l'arrosage (herbes, limace), pendant la pousse (la chenille sur les feuilles).
   Une partie sur deux environ commence par choisir le bon sachet (dans les 3 posés sur la planche). */
const STEPS = ['choix', 'creuse', 'seme', 'rebouche', 'arrose', 'soleil', 'recolte'];
const IMPREVUS = {
  oiseau:   { apres: 'seme' },
  averse:   { remplace: 'arrose' },
  desherbe: { apres: 'arrose' },
  limace:   { apres: 'arrose' },
  chenille: { apres: 'soleil' },     // la pousse s'arrête au stade 2, le temps de la déposer sur le chou
};
const NB_IMPREVUS = [0, 1, 1, 2, 2];  // tirage du nombre d'imprévus d'une partie
const AMIS = ['coccinelle', 'papillon'];   // apparaissent parfois à la récolte : une tape, un petit effet (ne bloque rien)
const COMMANDE = { des: 3, tous: 3 };      // fil rouge : dès la 3e partie, une commande de 2-3 légumes, puis toutes les 3 parties

const SETTINGS = {
  // Gestes tolérants (13/12/2026) : distances et seuils abaissés ; chaque essai manqué les abaisse encore (aid(), jusqu'à ÷2).
  creuse: 1.3,        // distance à parcourir avec la pelle dans la parcelle (en largeurs de trou)
  coups: 3,           // nombre de pelletées (chacune fait voler une motte vers le tas)
  rebouche: 1.4,      // distance de frottement pour reboucher (en largeurs de trou)
  arrose: 1.6,        // secondes d'arrosage au-dessus de la parcelle
  capacite: 1.35,     // un arrosoir plein = 1,35 × l'arrosage nécessaire
  remplir: 1.3,       // secondes sous l'eau pour remplir l'arrosoir plongé dans le tonneau
  pousse: 1.1,        // secondes par stade de pousse (4 stades)
  arrache: 6,         // distance (unités du jardin) à tirer pour arracher / décrocher
  limaceLoin: 10,     // distance (unités du jardin) à emporter la limace pour qu'elle reste loin
  aide: 10,           // secondes sans rien avant que le bouton d'aide 👆 bouge (l'aide ne vient jamais seule)
};
