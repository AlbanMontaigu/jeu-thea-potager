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
  tonneau:  { x: 98, y: 28, w: 18, h: 22, bord: 30.2 }, // récupérateur d'eau ouvert (bord : avant du bord, l'arrosoir y plonge)
  garage:   { x: 89, y: 50 },                        // où l'arrosoir plein se pose, à côté du tonneau (bas-milieu)
  soleil:   { x: 106, y: 12, r: 7, rayons: 11, haut: .2 }, // placé par placeSun : centré, à 20 % du haut visible (rayons : rayon des rayons + marge)
  chemin:   { x: 22, y: 87, w: 76, h: 11 },          // la frise des étapes, plantée dans la terre en bas du jardin
  cheminHaut: { x: 5, y: 77, w: 110, h: 14 },      // portrait : la frise juste sous le trou (fond à SOL + 24) et les racines
  terreHaut: 44,                                   // portrait : terre visible sous le sol (trou + frise + marge)
  herbes:   [43, 57, 80],                            // mauvaises herbes (x au pied), espacées d'au moins 13 unités
  limace:   { from: 24, to: 52 },                    // la limace arrive de la gauche vers la parcelle
};

/* Les légumes.
   kind : 'racine' = on tire la plante vers le haut pour l'arracher ; 'fruit' = on décroche le fruit du pied.
   graines : couleur et nombre de graines à verser ; items : ce qu'on récolte (x, y = point d'accroche dans le jardin :
   pied de la plante pour une racine, centre du fruit sinon). Les items sont espacés d'au moins 13 unités (grandes cibles). */
const VEGS = {
  radis: {
    kind: 'racine', graine: '#a86b3c', grains: 5, couleur: '#e8436b',
    items: [{ x: 49, y: SOL }, { x: 62, y: SOL }, { x: 75, y: SOL }],
  },
  carotte: {
    kind: 'racine', graine: '#c9a06a', grains: 6, couleur: '#ff8a1f',
    items: [{ x: 49, y: SOL }, { x: 62, y: SOL }, { x: 75, y: SOL }],
  },
  tomate: {
    kind: 'fruit', graine: '#e9d38a', grains: 4, couleur: '#e8382f', cime: 9.5,   // haute (tuteur) : sommet au stade 4 (sinon 36)
    items: [{ x: 49, y: 33 }, { x: 62, y: 21 }, { x: 75, y: 31 }],
  },
  fraise: {
    kind: 'fruit', graine: '#f0c36a', grains: 4, couleur: '#ff3d5a',
    items: [{ x: 49, y: 44 }, { x: 62, y: 44 }, { x: 75, y: 44 }],
  },
  salade: {
    kind: 'racine', graine: '#d9cfa8', grains: 5, couleur: '#7cc95a',
    items: [{ x: 49, y: SOL }, { x: 62, y: SOL }, { x: 75, y: SOL }],
  },
};

/* Les étapes d'une partie, dans l'ordre (la bulle du hérisson et la frise en bas du jardin les montrent).
   'imprevu' est remplacé à chaque partie par un des IMPREVUS (à tour de rôle) : arracher les mauvaises herbes,
   ou déposer la limace loin de la parcelle. */
const STEPS = ['creuse', 'seme', 'rebouche', 'arrose', 'imprevu', 'soleil', 'recolte'];
const IMPREVUS = ['desherbe', 'limace'];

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
