/* ====== Le potager de Théa : IMAGES PEINTES (Gemini, 13/12/2026) ======
   Fonds (paysage 21:9 / portrait 2:3, ligne de sol mesurée) et autocollants dans le même style : art/<nom>.webp.
   Le dessin SVG d'art.js reste le repli : PEINT.at / PEINT.box ne renvoient une <image> que si le fichier est chargé et décodé.
   Recette : art-src/*.txt (gitignoré) → tools/gemini-img.py → tools/peint.py (détourage, webp, table des tailles ci-dessous). */
// TAILLES:DEBUT
const PEINT_TAILLES = {"radis":[283,420], "carotte":[169,420], "tomate":[352,344], "fraise":[256,348], "salade":[371,420], "pelle":[348,420], "sachet":[308,412], "arrosoir":[420,341], "panier":[368,420], "nuage":[420,253], "limace":[356,260], "herbe":[326,420], "germe":[188,180], "fanes-radis":[384,336], "fanes-carotte":[336,368], "salade-jeune":[356,272], "tomate-jeune":[376,440], "tomate-fleurs":[346,520], "tomate-pied":[346,520], "fraise-pied":[448,364], "fraise-fleurs":[436,372], "tas":[520,228], "motte":[268,160], "herisson-corps":[480,424], "herisson-tete":[480,476], "herisson-dort":[475,480], "herisson-croque":[473,480], "courgette":[420,373], "courgette-pied":[420,312], "courgette-fleur":[368,408], "patate":[380,308], "patate-fanes":[420,406], "cosse":[420,385], "cosse-ouverte":[384,408], "pois-plante":[388,420], "abeille":[356,372], "oiseau":[420,362], "epouvantail":[362,420], "chenille":[420,298], "tonneau":[520,393], "coccinelle":[353,360], "papillon":[360,266], "nuage-pluie":[360,215], "feuille-chou":[360,326], "oiseau-vol":[318,360], "pois":[320,304], "fond-l":[2560,1086,0.5253], "fond-p":[1600,2385,0.504]};
// TAILLES:FIN
const PEINT = {
  ok: {},
  ratio: n => PEINT_TAILLES[n][0] / PEINT_TAILLES[n][1],
  /* image de hauteur h, centrée en cx, le bas en by (unités du repère où on la pose) ; extra : attributs en plus */
  at(n, cx, by, h, extra = '') {
    if (!this.ok[n]) return '';
    const w = h * this.ratio(n);
    return `<image href="art/${n}.webp" x="${(cx - w / 2).toFixed(2)}" y="${(by - h).toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" ${extra}/>`;
  },
  /* image contenue dans la boîte (x, y, w, h), centrée, le bas calé en bas de la boîte si bas = true */
  box(n, x, y, w, h, bas = false) {
    if (!this.ok[n]) return '';
    const r = this.ratio(n), iw = Math.min(w, h * r), ih = iw / r;
    return `<image href="art/${n}.webp" x="${(x + (w - iw) / 2).toFixed(2)}" y="${(bas ? y + h - ih : y + (h - ih) / 2).toFixed(2)}" width="${iw.toFixed(2)}" height="${ih.toFixed(2)}"/>`;
  },
};
/* chargement : tout est décodé avant la première partie (2,5 s au plus ; ce qui arrive après sert aux dessins suivants) */
PEINT.ready = Promise.race([
  Promise.all(Object.keys(PEINT_TAILLES).filter(n => !n.startsWith('fond-')).map(n => {
    const im = new Image(); im.decoding = 'async'; im.src = `art/${n}.webp`;
    return im.decode().then(() => { PEINT.ok[n] = true; }, () => {});
  })),
  new Promise(r => setTimeout(r, 2500)),
]);
