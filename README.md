# Le potager de Théa

Jeu pour Théa (3 ans), sur tablette, sans texte ni voix : https://potager.montaigu.org (derrière Cloudflare Access).

## Le jeu

Le jardin est vu de côté, **le sol en coupe** : on voit les graines dans la terre, les racines qui descendent, la carotte qui grossit. À gauche, le **hérisson jardinier** montre dans sa bulle le légume à faire pousser, puis l'étape suivante. À droite, le **tonneau** d'eau de pluie, ouvert. L'étagère à outils (à droite en paysage, en bas en portrait) : pelle, sachet de graines, arrosoir, panier.

Une partie, un légume :

1. **Creuser** : glisser la pelle sur la parcelle et faire des allers-retours ; trois pelletées volent sur le tas de terre.
2. **Semer** : glisser le sachet au-dessus du trou, il se penche et les graines tombent une à une.
3. **Reboucher** : frotter la terre du doigt, le tas retourne dans le trou (une main suit le doigt).
4. **Arroser** : l'arrosoir est vide ; le **glisser dans le tonneau** : il plonge, des bulles remontent (glouglou) et il ressort plein, s'égoutte et se pose à côté ; puis le pencher au-dessus de la parcelle : la terre fonce là où l'eau tombe. Ce qui reste d'eau sert à la partie suivante.
5. **Imprévu** (un par partie, à tour de rôle) : des **mauvaises herbes** (pissenlits) poussent sur la parcelle, on les **tire vers le haut** (elles résistent puis sortent et s'envolent) ; ou une **limace** rampe vers les graines, on la **prend et on la dépose loin** de la parcelle (reposée dessus, elle y retourne).
6. **Soleil** : un nuage gris cache le soleil ; le glisser au loin. La plante pousse en 4 stades (germe, jeunes feuilles, fleurs, mûre), les racines grossissent sous la terre.
7. **Récolter** : radis et carottes se **tirent vers le haut** (ils résistent, puis sortent d'un coup) ; tomates et fraises se **décrochent** en tirant. Puis les glisser dans le panier. Lâché ailleurs : il se pose sur la terre et attend.
8. **Fête** : confettis, le hérisson croque, le panier se vide. Partie suivante avec un autre légume.

**Objectifs visibles** (29/11/2026) : en bas du jardin, une **frise** en bois montre toutes les étapes de la partie (cochées en vert quand c'est fait, celle en cours en grand avec un anneau doré, les suivantes pâles) ; une tape sur la pastille en cours fait montrer le geste par la main. Un **anneau en pointillés** qui tourne entoure l'endroit où agir : la parcelle (creuser, semer, reboucher, arroser), le haut du tonneau (arrosoir vide). En portrait, la frise se pose en grand juste sous le trou et les racines ; un jardin haut (téléphone) est recadré : sous le sol on ne voit que le trou, les racines et la frise, le reste va au ciel (`cadre()`, 13/12/2026).

Jamais de « faux » : un outil pas encore utile → le hérisson dit non de la tête, l'outil revient à sa place. Une tape sur un outil le fait sauter vers l'endroit où il sert. Aide seulement sur demande : bouton main 👆 dans la bande du haut (kit commun), ou une tape sur la pastille en cours de la frise. Après 10 s sans rien, seul le bouton 👆 bouge ; une tape dessus fait sautiller ce qu'il faut prendre et une main montre le geste, jusqu'au prochain geste. Taper la terre sans outil : le hérisson réagit et le bouton 👆 bouge.

**Mode facile** 🐣 (pour les parents, 2 tapes, gardé sur la tablette) : chaque tape fait le geste (la pelle creuse, le sachet verse, l'arrosoir plonge dans le tonneau puis arrose, le nuage part, la récolte saute dans le panier).

Légumes : radis, carotte, tomate, fraise (version 1, 29/11/2026), **salade** (29/11 au soir : on la tire vers le haut comme le radis).

Décor (29/11 au soir) : ciel en dégradé, collines et arbres au loin avec une maisonnette, barrières écartées du hérisson, fleurs, bac en bois autour de la parcelle, terre en couches (grain, radicelles de l'herbe, cailloux ombrés), soleil avec un halo, tonneau en bois galbé abaissé pour que le soleil ne le touche plus.

**Décor peint** (13/12/2026) : fond peint au pinceau (Gemini, même style que le cherche-et-trouve), un pour le paysage et un pour la tablette en hauteur, calé sur la ligne de sol ; récoltes, outils, nuage, limace, pissenlit, plantes à chaque stade (pousse, fanes, jeune plant, pied de tomate tuteuré, fraisier en fleurs), tas de terre et tonneau en autocollants peints. Sous la terre, le légume qui grossit est l'autocollant coupé au niveau du sol. Le dessin SVG d'avant reste le repli si une image manque.

**Remplir l'arrosoir sans robinet** (13/12/2026, demande d'Alban : « le robinet est très moche », poser dessous puis taper était trop compliqué) : un seul geste, glisser l'arrosoir dans le tonneau ; lâché près du tonneau, il y va tout seul. Le bord du tonneau cache la partie sous l'eau, des bulles remontent, bruitage glouglou.

**Hérisson peint** (13/12/2026) : même style que le décor (Gemini, planche-c), en morceaux pour garder ses expressions : corps, et tête qui tourne pour dire non, yeux fermés pour cligner, bouche ouverte pour croquer à la fête. Le dessin SVG reste le repli.

**Gestes tolérants** (13/12/2026) : un geste à peu près juste réussit (pelle posée sur la parcelle, sachet lâché au-dessus du trou, terre frottée aux trois quarts, arrosoir lâché près du tonneau ou au-dessus de la parcelle, récolte tirée aux trois quarts puis lâchée vers le panier…) et chaque essai manqué rend le suivant plus facile ; après deux essais manqués, le bouton 👆 bouge (l'aide reste sur demande).

**Bug « légumes en l'air »** (corrigé le 13/12/2026) : des tapes rapides sur une récolte posée, ou un appui pendant son rebond, la laissaient flotter (sauts relatifs coupés et cumulés). Désormais tout revient à une pose de repos (accrochée ou posée sur la terre), y compris après rotation ; contrôlé par `tools/sol-check.js`.

**Plante en l'air** (corrigé le 13/12/2026, vu par Alban sur téléphone portrait) : la pousse animait le groupe `#plante` (`scaleY` autour du pied, `svgOrigin`) sans `smoothOrigin: false` ; son contenu changeant à chaque stade, GSAP laissait un décalage vertical qui s'additionnait d'une partie à l'autre (−1,6 unité à la 1re, −21 à la 2e, −38 à la 4e) : le pied montait au-dessus du trou et les fruits, placés à part, restaient en l'air. Les tests sautaient à la récolte (`#s=recolte`, sans animation) ou ne jouaient qu'une pousse sans mesurer le stade 4 : ils ne pouvaient pas le voir. `sol-check.js` joue maintenant 3 parties de suite en vraie pousse (téléphones + tablette portrait), contrôle le décalage du groupe et que chaque fruit tombe dans le feuillage peint.

Raccourcis de l'accueil : 🥕 `#v=carotte`, 🍅 `#v=tomate`, 🍓 `#v=fraise`.

## Prévu ensuite

- Niveau ●● : courgette (une abeille butine la fleur), pomme de terre (à la fourche), potiron (au sécateur), petits pois (on ouvre la cosse) ; deux ou trois rangs, d'autres imprévus (oiseau et épouvantail, tuteur, averse).
- Niveau ●●● : le hérisson montre un panier à remplir, on choisit ses sachets (avec un intrus), saisons.
- Pont vers la cuisine : panier plein → lien vers la recette qui l'utilise.

## Fichiers

Voir `CLAUDE.md` (où chercher quoi) et `docs/FRAMEWORK.md` (règles communes aux jeux de Théa).

## Tests

`node tools/play-check.js` (voir `CLAUDE.md`). Au 29/11/2026 (soir) : 5 parties en gestes réels (les deux imprévus) + 2 en mode facile + mise en page 6 tailles × 5 légumes, avec la frise, les herbes et la limace : 1 733 contrôles, 0 défaut.

**Soleil sans rayons, et trop bas** (corrigé le 13/12/2026, vu par Alban sur téléphone portrait) : pendant la pousse, les rayons tournaient avec `svgOrigin: "106 12"`, compris dans le repère du groupe `#soleil` déjà translaté en (106, 12) : ils tournaient autour d'un point à 100 unités et partaient hors de l'écran, jusqu'à la pousse de la partie suivante (récolte, fête et toute la partie d'après sans rayons). Ils tournent maintenant sur eux-mêmes (`svgOrigin: '0 0'`) et sont remis à zéro à chaque partie. Et le soleil était fixé à y = 12 du viewBox : en portrait, avec beaucoup de ciel au-dessus, il tombait près de l'horizon ; `placeSun()` le cale sur le haut visible du jardin. Contrôlé par `tools/soleil-check.js` (échoue sur l'ancien code : rayons décentrés et hors du jardin, soleil à 47 % de la hauteur).

**Soleil un poil moins haut et au centre** (Alban, 13/12/2026) : centré dans la largeur visible du jardin, son centre à 20 % de la hauteur visible. Compromis : en paysage le ciel n'a que 50 unités et la tomate tuteurée monte presque en haut (sommet ≈ 9,5) ; un soleil centré la toucherait forcément. Pour cette seule partie (`VEGS.tomate.cime`), il se pose juste à droite de la parcelle (entre la tomate et le tonneau), à 17 %. Les autres légumes, et la tomate en portrait (beaucoup de ciel), ont le soleil au centre.

Au 13/12/2026 : `play-check.js` complet 1 756 contrôles, 0 défaut (dont `--tolerant` : 17 gestes approximatifs) ; `sol-check.js` (ancrage au sol, 7 formats × 5 légumes, rotations) 1 851 contrôles, 0 défaut. Le soir : `sol-check.js` 2 317 contrôles (+ hérisson et arrosoir ressorti du tonneau posés au sol), `--easy` + mise en page 1 583, `--only carotte` 34, `--tolerant` 17, `--aide` 9 : 0 défaut.

**Outils en l'air** (corrigé le 13/12/2026, vu par Alban sur téléphone portrait, étape creuser) : la pelle et le sachet flottaient l'un sur l'autre au-dessus de la parcelle, cases vides. Cause : les gestes tolérants (pelle posée sur la parcelle → une pelletée, sachet lâché au-dessus → il finit de verser) animaient l'outil dans `Scope` ; au changement de partie, `Scope.reset` (`gsap.context.revert()`) rembobine toutes les animations de la partie et renvoyait chaque outil là où sa dernière action avait commencé, sur la parcelle (le décalage doublait à la partie suivante). Les tests jouaient chaque partie dans une page neuve, ou en sautant d'étape : jamais un geste tolérant suivi d'une nouvelle partie. Désormais les outils ont une seule pose de repos (animations hors `Scope`, `restTools()` à chaque partie et redimensionnement), un outil hors de son étape n'est plus attrapable (le hérisson dit non) ; au passage, l'arrosoir ressorti du tonneau se posait à l'échelle 1 (un `pop` écrasait sa taille de pose). Contrôlé par `tools/outils-check.js` (échoue sur l'ancien code : pelle à x 109, y −336 puis x 218, y −672 ; sachet tiré hors étape qui bougeait de 169 px).

Fluidité sur la tablette (Redmi Pad 2) : `node ../jeux-thea/tools/perf-check.js .` avec `tools/perf-scenario.js`. Au 11/12/2026 : VERDICT OK sur toutes les phases dans les deux orientations (repos 64 → 24 tuiles repeintes/s, semer 934 → 100). Au 13/12/2026 (soir), hérisson peint et arrosoir plongé dans le tonneau : toujours OK partout ; arrosage 10,1 → 8,2 ms/s de peinture, 86,7 → 74,3 tuiles/s, GPU 19 → 17,6 ms/s (paysage). Au 13/12/2026, avec le décor peint (div de fond à part, jamais repeinte) : toujours OK, GPU en baisse (repos 10,9 → 6 ms/s, semer 32,6 → 19,1, aide 29,5 → 20,4), tuiles/s ≤ 156 en jeu, 0,7 Mo d'images.
