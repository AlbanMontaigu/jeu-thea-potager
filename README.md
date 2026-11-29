# Le potager de Théa

Jeu pour Théa (3 ans), sur tablette, sans texte ni voix : https://potager.montaigu.org (derrière Cloudflare Access).

## Le jeu

Le jardin est vu de côté, **le sol en coupe** : on voit les graines dans la terre, les racines qui descendent, la carotte qui grossit. À gauche, le **hérisson jardinier** montre dans sa bulle le légume à faire pousser, puis l'étape suivante. À droite, le **tonneau** d'eau de pluie et son robinet. L'étagère à outils (à droite en paysage, en bas en portrait) : pelle, sachet de graines, arrosoir, panier.

Une partie, un légume :

1. **Creuser** : glisser la pelle sur la parcelle et faire des allers-retours ; trois pelletées volent sur le tas de terre.
2. **Semer** : glisser le sachet au-dessus du trou, il se penche et les graines tombent une à une.
3. **Reboucher** : frotter la terre du doigt, le tas retourne dans le trou (une main suit le doigt).
4. **Arroser** : l'arrosoir est vide ; le poser sous le robinet du tonneau, **taper le robinet** (l'eau coule, le niveau monte dans l'arrosoir), puis le pencher au-dessus de la parcelle : la terre fonce là où l'eau tombe. Ce qui reste d'eau sert à la partie suivante.
5. **Soleil** : un nuage gris cache le soleil ; le glisser au loin. La plante pousse en 4 stades (germe, jeunes feuilles, fleurs, mûre), les racines grossissent sous la terre.
6. **Récolter** : radis et carottes se **tirent vers le haut** (ils résistent, puis sortent d'un coup) ; tomates et fraises se **décrochent** en tirant. Puis les glisser dans le panier. Lâché ailleurs : il se pose sur la terre et attend.
7. **Fête** : confettis, le hérisson croque, la récolte part dans **la cabane** (bouton en haut à droite : une cagette par légume, gardée sur la tablette). Partie suivante avec un autre légume.

Jamais de « faux » : un outil pas encore utile → le hérisson dit non de la tête, l'outil revient à sa place. Une tape sur un outil le fait sauter vers l'endroit où il sert. Aide : après 10 s sans rien, ce qu'il faut prendre sautille ; après 20 s, une main montre le geste.

**Mode facile** 🐣 (pour les parents, 2 tapes, gardé sur la tablette) : chaque tape fait le geste (la pelle creuse, le sachet verse, l'arrosoir va se remplir puis arroser, le nuage part, la récolte saute dans le panier).

Légumes de la version 1 (29/11/2026) : radis, carotte, tomate, fraise.

Raccourcis de l'accueil : 🥕 `#v=carotte`, 🍅 `#v=tomate`, 🍓 `#v=fraise`.

## Prévu ensuite

- Niveau ●● : courgette (une abeille butine la fleur), salade, pomme de terre (à la fourche), potiron (au sécateur), petits pois (on ouvre la cosse) ; deux ou trois rangs, un imprévu par partie (limace à déposer plus loin, oiseau et épouvantail, mauvaises herbes, tuteur, averse).
- Niveau ●●● : le hérisson montre un panier à remplir, on choisit ses sachets (avec un intrus), saisons.
- Pont vers la cuisine : panier plein → lien vers la recette qui l'utilise.

## Fichiers

Voir `CLAUDE.md` (où chercher quoi) et `docs/FRAMEWORK.md` (règles communes aux jeux de Théa).

## Tests

`node tools/play-check.js` (voir `CLAUDE.md`). Au 29/11/2026 : 4 parties en gestes réels + 1 en mode facile + mise en page 6 tailles × 4 légumes, 0 défaut.
