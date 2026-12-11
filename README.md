# Le potager de Théa

Jeu pour Théa (3 ans), sur tablette, sans texte ni voix : https://potager.montaigu.org (derrière Cloudflare Access).

## Le jeu

Le jardin est vu de côté, **le sol en coupe** : on voit les graines dans la terre, les racines qui descendent, la carotte qui grossit. À gauche, le **hérisson jardinier** montre dans sa bulle le légume à faire pousser, puis l'étape suivante. À droite, le **tonneau** d'eau de pluie et son robinet. L'étagère à outils (à droite en paysage, en bas en portrait) : pelle, sachet de graines, arrosoir, panier.

Une partie, un légume :

1. **Creuser** : glisser la pelle sur la parcelle et faire des allers-retours ; trois pelletées volent sur le tas de terre.
2. **Semer** : glisser le sachet au-dessus du trou, il se penche et les graines tombent une à une.
3. **Reboucher** : frotter la terre du doigt, le tas retourne dans le trou (une main suit le doigt).
4. **Arroser** : l'arrosoir est vide ; le poser sous le robinet du tonneau, **taper le robinet** (l'eau coule, le niveau monte dans l'arrosoir), puis le pencher au-dessus de la parcelle : la terre fonce là où l'eau tombe. Ce qui reste d'eau sert à la partie suivante.
5. **Imprévu** (un par partie, à tour de rôle) : des **mauvaises herbes** (pissenlits) poussent sur la parcelle, on les **tire vers le haut** (elles résistent puis sortent et s'envolent) ; ou une **limace** rampe vers les graines, on la **prend et on la dépose loin** de la parcelle (reposée dessus, elle y retourne).
6. **Soleil** : un nuage gris cache le soleil ; le glisser au loin. La plante pousse en 4 stades (germe, jeunes feuilles, fleurs, mûre), les racines grossissent sous la terre.
7. **Récolter** : radis et carottes se **tirent vers le haut** (ils résistent, puis sortent d'un coup) ; tomates et fraises se **décrochent** en tirant. Puis les glisser dans le panier. Lâché ailleurs : il se pose sur la terre et attend.
8. **Fête** : confettis, le hérisson croque, la récolte part dans **la cabane** (bouton en haut à droite : une cagette par légume, gardée sur la tablette). Partie suivante avec un autre légume.

**Objectifs visibles** (29/11/2026) : en bas du jardin, une **frise** en bois montre toutes les étapes de la partie (cochées en vert quand c'est fait, celle en cours en grand avec un anneau doré, les suivantes pâles) ; une tape sur la pastille en cours fait montrer le geste par la main. Un **anneau en pointillés** qui tourne entoure l'endroit où agir : la parcelle (creuser, semer, reboucher, arroser), la place sous le robinet (arrosoir vide), puis le robinet. En portrait, la frise s'installe en grand dans la terre libre.

Jamais de « faux » : un outil pas encore utile → le hérisson dit non de la tête, l'outil revient à sa place. Une tape sur un outil le fait sauter vers l'endroit où il sert. Aide seulement sur demande : bouton main 👆 dans la bande du haut (kit commun), ou une tape sur la pastille en cours de la frise. Après 10 s sans rien, seul le bouton 👆 bouge ; une tape dessus fait sautiller ce qu'il faut prendre et une main montre le geste, jusqu'au prochain geste. Taper la terre sans outil : le hérisson réagit et le bouton 👆 bouge.

**Mode facile** 🐣 (pour les parents, 2 tapes, gardé sur la tablette) : chaque tape fait le geste (la pelle creuse, le sachet verse, l'arrosoir va se remplir puis arroser, le nuage part, la récolte saute dans le panier).

Légumes : radis, carotte, tomate, fraise (version 1, 29/11/2026), **salade** (29/11 au soir : on la tire vers le haut comme le radis).

Décor (29/11 au soir) : ciel en dégradé, collines et arbres au loin avec une maisonnette, barrières écartées du hérisson, fleurs, bac en bois autour de la parcelle, terre en couches (grain, radicelles de l'herbe, cailloux ombrés), soleil avec un halo, tonneau en bois galbé abaissé pour que le soleil ne le touche plus.

Raccourcis de l'accueil : 🥕 `#v=carotte`, 🍅 `#v=tomate`, 🍓 `#v=fraise`.

## Prévu ensuite

- Niveau ●● : courgette (une abeille butine la fleur), pomme de terre (à la fourche), potiron (au sécateur), petits pois (on ouvre la cosse) ; deux ou trois rangs, d'autres imprévus (oiseau et épouvantail, tuteur, averse).
- Niveau ●●● : le hérisson montre un panier à remplir, on choisit ses sachets (avec un intrus), saisons.
- Pont vers la cuisine : panier plein → lien vers la recette qui l'utilise.

## Fichiers

Voir `CLAUDE.md` (où chercher quoi) et `docs/FRAMEWORK.md` (règles communes aux jeux de Théa).

## Tests

`node tools/play-check.js` (voir `CLAUDE.md`). Au 29/11/2026 (soir) : 5 parties en gestes réels (les deux imprévus) + 2 en mode facile + mise en page 6 tailles × 5 légumes, avec la frise, les herbes et la limace : 1 733 contrôles, 0 défaut.

Fluidité sur la tablette (Redmi Pad 2) : `node ../jeux-thea/tools/perf-check.js .` avec `tools/perf-scenario.js`. Au 11/12/2026 : VERDICT OK sur toutes les phases dans les deux orientations (repos 64 → 24 tuiles repeintes/s, semer 934 → 100).
