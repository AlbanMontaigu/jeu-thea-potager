# Le potager de Théa

https://potager.montaigu.org — un légume par partie, du sachet au panier : creuser à la pelle, verser les graines, reboucher en frottant la terre du doigt, plonger l'arrosoir dans le tonneau (glouglou, il ressort plein) puis arroser, chasser le nuage du soleil, la plante pousse (sol en coupe : on voit les racines), récolter (tirer la racine vers le haut, décrocher le fruit) et tout glisser dans le panier. Le hérisson jardinier montre dans sa bulle le légume puis l'étape suivante. Mauvais outil : il dit non de la tête, l'outil revient. Jamais de « faux ». Règles, contenu, état : `README.md`.

## Fichiers (où chercher)

- `game.js` : **moteur** — état (`game` : `phase`, `veg`, `depth`, `seeds`, `fill`, `water`/`wet`, `parked`, `stage`, `items`, `panier`), hérisson (`say`, `bubbleFor`, `non`, `happy`), aide sur le bouton 👆 du kit (`aide`, `armHelp`, `askHelp`, `helpTarget`, `showHelp`), étapes : creuser (`digBy`, `scoop`, `pelleDrag`), semer (`pourTick`, `sachetDrag`), reboucher (`fillBy`, proxy de frottement), eau (`dunk` : plongée dans le tonneau, `clipCan`, `bulles`, `park` = posé plein à côté, `waterTick`, `canDrag`), hérisson (`tete`, `cligne`, `croque`), imprévus (`weedsIn` / `pullWeed`, `slugIn`), frise (`drawChemin`, `cheminBox`), anneau de cible (`updateTarget`), soleil (`placeSun` → `sunAt`, sur `cadre()`), nuage (`cloudIn`), pousse (`grow`), récolte (`harvestReady`, `makePull`, `detach`, `toBasket`, `restOffset`), fête (`fete`), partie (`startRound`, `skipTo`).
- `gestes.js` : **briques** — raccourcis, `Scope` / `later`, `pop` / `bump` / `burst` / `sparkle` / `party`, `fly`, `sound`, mode facile (`Mode`, 🐣), repère du jardin (`svgPt`, `toUnits`, `U`, `overPlot`), `toolDrag` (outil de l'étagère), `hop`, `ghost` (main qui montre le geste).
- `content.js` : **contenu** — `SOL`, `SPOTS` (où sont les choses, unités du viewBox 120×100), `VEGS` (5 légumes : `kind`, graines, `items`), `STEPS` (avec `imprevu`, remplacé par un des `IMPREVUS` à chaque partie : `game.steps`), `SETTINGS` (distances, durées).
- `art.js` : **dessins** SVG — `SCENE` (décor + ids : `herisson`, `bulle`, `parcelle`, `trou`, `tas`, `graines`, `plante`, `mouille`, `tonneau`, `soleil`, `parcelle-hit`), `HOLE` / `HEAP`, `HERISSON_PEINT` (corps + 3 têtes : `t-ouvert`, `t-dort`, `t-croque`) / repli `HERISSON` / `FACE`, `PLANT.<légume>(stade, xs)`, `ITEM.<légume>` (récolte, `vb` en unités du jardin), `VEG_ICON`, `TOOL` (pelle, sachet, arrosoir avec niveau d'eau, panier), `CLOUD`, effets (dont `BUBBLE`), `STEP_ICON` (bulle et frise), `CHEMIN` (frise), `WEED` / `SLUG` (imprévus), `LETTUCE` (salade). Ids ajoutés : `chemin`, `cible`.
- `peint.js` : **images peintes** (Gemini, 13/12/2026) — `PEINT_TAILLES` (écrite par `tools/peint.py`), `PEINT.at(nom, cx, bas, h)` / `PEINT.box(...)` → `<image>` seulement si l'image est décodée (sinon `''` : art.js dessine le SVG de repli), `PEINT.ready` (la 1re partie l'attend, 2,5 s au plus). `art/` : `fond-l.webp` / `fond-p.webp` (paysage 21:9, portrait 2:3, ligne de sol mesurée) + 28 autocollants (récoltes, outils, nuage, limace, herbe, plantes à chaque stade, tas, motte, tonneau ; hérisson en 4 morceaux : `herisson-corps`, `herisson-tete`, `herisson-dort`, `herisson-croque`, planche-c 2×2). Fond = div `#fond` sous le SVG, calée par `fitFond()` (sa ligne de sol sur `SOL`) ; décor SVG en `.vec`, caché quand `.jardin.peint`.
- `art-src/` (gitignoré) : planches et consignes Gemini (`bg-l.txt`, `bg-p.txt`, `planche-a.txt`, `planche-b.txt`, `planche-c.txt`). `tools/gemini-img.py` (clé `~/.openclaw/secrets/google-ai-api.txt`), `tools/cutout.py` (détourage, copiés de cherche), `tools/peint.py` (détoure les planches, webp, mesure la ligne de sol des fonds, écrit la table de `peint.js`).
- `style.css` : bande du haut (kit, 🐣), le potager (paysage : jardin | étagère ; portrait : jardin, étagère en bas), couche `#items` (nuage, récoltes).
- `sounds/` : bruitages fabriqués par `tools/make-sounds.py` (synthèse, aucune voix). `icons/` : `tools/make-icons.js`.
- `sw.js` : hors ligne. `VERSION` écrite par `python3 ../jeux-thea/tools/build.py .` ; un nouveau fichier va dans `FILES`.
- `thea-kit.js` : copie du kit commun, ne pas modifier ici (FRAMEWORK § 9).

## Règles du moteur

- Le jardin est **un seul SVG** (viewBox 0 0 120 100, sol à `SOL` = 50, décor qui déborde : l'écran peut être plus large ou plus haut). Ce qu'on manipule est en HTML : outils de l'étagère, et dans `#items` le nuage et les récoltes, placés depuis les unités du jardin (`svgPt`, `U()`) et replacés au redimensionnement.
- Les étapes sont dans l'ordre de `STEPS` ; un outil hors de son étape → `non()` (compte `game.refus`).
- **Remplir l'arrosoir** (13/12/2026, plus de robinet) : on le glisse dans le tonneau ouvert (aimant large `overBarrel`) → `dunk()` : il plonge droit, le bord avant du tonneau cache le dessous (`clip-path` de la case, ligne `SPOTS.tonneau.bord`), glouglou + bulles, il ressort plein, s'égoutte et se pose à côté (`park`, `SPOTS.garage`). Possible à toute étape ; vide à l'arrosage → le tonneau gigote.
- **Hérisson peint** : corps + têtes superposées dans `.h-tete` (tourne pour « non ») ; `tete('o'|'d'|'c')` montre une tête (opacité) ; `cligne()` toutes les 3,2 s, `croque()` à la fête. Pattes sur `SOL` (sol-check).
- Gestes réels (FRAMEWORK § 3) : la pelle creuse en allant-venant dans la parcelle (distance), le sachet verse tant qu'il est au-dessus du trou, on rebouche en frottant (proxy Draggable déclenché par `#parcelle-hit`), l'arrosoir plonge dans le tonneau puis verse penché au-dessus de la parcelle, le nuage se glisse, la racine se tire vers le haut (elle résiste puis cède à `SETTINGS.arrache`), le fruit se décroche en tirant. **Une tape ne fait le geste qu'en mode facile** ; sinon l'objet saute vers sa cible.
- Tout ce qu'une partie lance vit dans `Scope` (s'arrête au changement de partie) ; attente : `later(s, fn)`. Les outils de l'étagère sont créés une fois et lisent `game`.
- **Pose de repos** (bug « légumes en l'air », 13/12/2026) : une récolte est accrochée (`x/y = 0`) ou posée sur la terre (`restOffset`), jamais entre les deux. Tout finit par `settle(it)` (glisser lâché, appui sans glisser, rotation). `hop(node, cible, base)` / `jig(node, base)` (gestes.js) partent toujours de la pose de repos en valeurs absolues, jamais en `+=` : des tapes rapides ou un appui qui coupe le saut ne laissent plus rien en l'air. Remise en place : `relayout()` sur `ResizeObserver` du jardin + `resize`. Test : `tools/sol-check.js`.
- **Gestes tolérants** (13/12/2026) : `overPlot` large, glisser dès 3–4 px, toute la case de l'étagère prend le doigt, zones de tape agrandies (`.item::before`). Geste approximatif = réussi : pelle posée sur la parcelle → une pelletée (`scoopAssist`) ; sachet lâché au-dessus → il finit de verser (`pourRest`) ; frotté à 60 % → la terre finit de retomber ; arrosoir lâché près du tonneau → il y plonge tout seul, lâché plein au-dessus de la parcelle → il finit d'arroser ; nuage poussé un peu → il part ; racine / fruit / herbe tirés à 60 % → ils cèdent ; récolte lâchée près du panier, sur l'étagère, ou rapprochée de lui (`towardBasket`) → dans le panier ; limace emportée de 10 unités → partie. **Assistance progressive** : `essai()` compte les essais manqués de l'étape, `aid()` (1 → 2) divise les seuils et agrandit les aimants ; dès 2 essais, le bouton 👆 bouge (`aide.nudge`), jamais d'aide toute seule. Une tape seule ne déplace toujours rien hors mode facile (règle d'Alban) ; une tape sur l'arrosoir posé à côté du tonneau ne le décroche pas.
- GSAP sur un groupe SVG dont le contenu change (bulle, tas, **plante**) : `smoothOrigin: false` (et `x/y` remis à 0), sinon un décalage reste et **s'additionne d'une partie à l'autre** (bug « plante en l'air » du 13/12/2026 : pied au-dessus du trou, fruits en l'air dès la 2e partie).
- **Soleil** (13/12/2026) : haut et au centre (Alban, 13/12 : « un poil moins haut et au centre ») : `placeSun()` le centre dans la largeur visible, son centre à 20 % de la hauteur visible (`SPOTS.soleil.haut`) ; si ses rayons touchaient la plante au stade 4 (`VEGS.<v>.cime`, seule la tomate tuteurée, en paysage) il se pose juste à droite de la parcelle, à 17 % ; recalculé à chaque partie (`startRound`) et sur `cadre()` ; le nuage et l'aide lisent `sunAt`, jamais `SPOTS.soleil` directement) et toujours avec ses rayons : ils tournent pendant la pousse avec `svgOrigin: '0 0'` (repère du groupe `#soleil` déjà translaté ; l'ancien `106 12` les envoyait hors de l'écran). Test : `tools/soleil-check.js` (centré ± 2 unités, 15–25 %, rien dessus : plante, récoltes, bulle, tonneau ; nuage au repos sur rien d'autre).
- **Cadrage portrait** (`cadre()`, sur `relayout`) : jardin plus haut que large (`jardinHaut`) → le viewBox descend : sous le sol on ne voit que `SPOTS.terreHaut` (44) unités, le trou, les racines et la frise juste dessous (`SPOTS.cheminHaut`, `cheminBox`) ; tout le reste va au ciel (13/12/2026 : plus de grande bande de terre vide). Paysage inchangé.
- **Outils : une seule pose de repos** (bug « outils en l'air », 13/12/2026) : dans leur case, en main, ou en action (`d.act(tl)` : pelletée aidée, sachet qui finit de verser, mode facile), action toujours terminée par le retour. Leurs animations **ne vivent jamais dans `Scope`** : `Scope.reset` fait `gsap.context.revert()`, qui rembobine et les renvoyait là où leur action avait commencé (au-dessus de la parcelle). `toolDrag({ allowed, onRefuse })` : hors de son étape l'outil n'est pas attrapable (Draggable désactivé, jamais pendant qu'on le tient), l'appui fait dire « non » ; `syncTools()` à chaque changement d'étape ; `restTools()` à chaque partie et à chaque `relayout` (barre d'adresse, rotation) remet en case tout outil ni tenu ni en action (l'arrosoir plein : posé à côté du tonneau). Ne jamais ajouter `pop()`/`bump()` (échelle) sur un outil posé.
- Ajouter un légume = `VEGS` + `PLANT` + `ITEM` + `VEG_ICON`. Items espacés d'au moins 13 unités (cibles ≥ 9,5 vmin, vérifié).
- Liens de test : `#v=tomate` (premier légume), `#s=recolte` (sauter à une étape, y compris `#s=desherbe` / `#s=limace`), `#i=limace` (imprévu de la première partie).
- Une chose qui part (herbe arrachée, limace déposée) passe en `pointer-events: none` tout de suite et quitte le DOM à la fin de son envol : sinon, invisible, elle prend les tapes.

## Tester (obligatoire avant mise en ligne)

- `node tools/play-check.js --only carotte 2>&1 | tail -20` : une partie en gestes réels (sachet avant la pelle refusé, arrosoir vide sans eau, creuser, semer, reboucher, arrosoir plongé dans le tonneau (bord qui cache, bulles, ressorti plein), arroser, nuage, tirer un peu = reste accroché, récolter, panier, fête, panier vidé sans cabane). `--easy` : partie en tapes (mode facile). `--aide` : bouton 👆 (dont la main qui montre l'arrosoir glissé dans le tonneau). `--layout` : mise en page seule (9 tailles dont téléphones 412x780, 384x780, 360x740 × 4 légumes : rien sur rien, cases et tonneau ≥ 12 vmin, récoltes ≥ 9,5 vmin). Sans option : tout (gros changement seulement).
- `node tools/outils-check.js 2>&1 | tail -20` : **outils à leur place** — au doigt (CDP tactile, plusieurs doigts), 5 formats (412x915, 412x780, 360x740, 800x1280, 1280x800) × 2 parties : sachet tiré hors étape (ne bouge pas, « non »), geste coupé (touchcancel), deuxième doigt, tapes rapides, barre d'adresse pendant le geste, pelle posée avec appui et resize pendant la pelletée, partie suivante pendant que le sachet verse, rotation, arrosoir plongé puis partie suivante ; au repos chaque outil dans sa case (ou arrosoir posé plein), jamais deux l'un sur l'autre. `--size 412x915 --rounds 1` pour cibler.
- `node tools/play-check.js --tolerant 2>&1 | tail -20` : une partie en gestes approximatifs (pelle posée, sachet lâché, deux coups de doigt, arrosoir lâché à côté du tonneau (il y plonge) puis au-dessus de la parcelle, limace un peu de côté, nuage poussé un peu, récoltes tirées aux 3/4 et glissées à mi-chemin du panier).
- `node tools/sol-check.js 2>&1 | tail -20` : **ancrage au sol** — 10 formats × 5 légumes : plantes à chaque stade (1 à 4) (rotation pendant la pousse), récoltes accrochées puis posées, tapes rapides, appui pendant le rebond, rotation et retour ; herbes et limace ; hérisson (pattes sur le sol) ; arrosoir ressorti du tonneau posé sur le sol (+ rotation) ; **3 parties de suite en vraie pousse** (412x915, 412x780, 360x740, 800x1280) : groupe `#plante` sans décalage, fruits dans le feuillage peint ; 10 formats dont téléphones avec barre d'adresse ; ligne de sol du fond peint sur celle du jeu (± 3 px). `--only carotte --size 1280x800` pour cibler.
- `node tools/soleil-check.js 2>&1 | tail -20` : **soleil** — 6 formats × 3 parties, chaque étape (dont vraie pousse) + rotation : rayons affichés, opaques, à leur taille, centrés, dans le jardin ; soleil au milieu (sauf tomate en paysage : à droite de la parcelle) à 15–25 % de la hauteur ; ni hérisson, bulle, plante, récoltes ni tonneau dessus ; nuage au repos sur rien d'autre. `--size 412x915 --rounds 1` pour cibler.
- `node tools/shot.js /tmp/potager-shots 1280x800 recolte:tomate` : captures.
- Images : `python3 tools/gemini-img.py art-src/X.png --ratio 21:9 [--ref …] < art-src/X.txt` (hors sandbox), regarder l'image, puis `python3 tools/peint.py` ; nouvel autocollant = case de planche + nom dans `tools/peint.py` + usage dans `art.js` (le SVG reste le repli) + `sw.js`.
- Fluidité (FRAMEWORK § 17) : `node ../jeux-thea/tools/perf-check.js . 2>&1 | tail -30` (scénario `tools/perf-scenario.js` : repos, creuser, semer + reboucher, plonger l'arrosoir + arroser, limace, pousse, récolte, aide). Boucles sans fin : anneau de cible à pas (`steps`, arrêté caché), limace qui grignote = animation du navigateur (`scale`), particules de `#fx` en calque.
- Dans un test Playwright, `page.evaluate(() => { gsap.globalTimeline.timeScale(4); })` **avec accolades**.

## Mise en ligne

`python3 ../jeux-thea/tools/build.py .`, commit, `git push`, puis `python3 ~/.openclaw/scripts/coolify-deploy.py potager` (Coolify construit depuis le dépôt ; pas de webhook). L'app Coolify `potager` (projet `thea`), l'ingress cloudflared et le CNAME sont l'affaire de Clawd, jamais d'ici.

<!-- COMMUN:DEBUT (bloc synchronisé depuis jeux-thea/docs/CLAUDE-commun.md, ne pas éditer ici) -->
## Consignes communes aux jeux de Théa

> Bloc synchronisé : source `jeux-thea/docs/CLAUDE-commun.md`. **Ne pas le modifier dans un jeu** : modifier la source, puis `python3 ../jeux-thea/tools/sync.py` (depuis un jeu) ou `python3 tools/sync.py` (depuis `jeux-thea`).
> Référence complète : `docs/FRAMEWORK.md` (copie synchronisée dans chaque dépôt). **La lire par section** (sommaire en tête), jamais en entière sans raison.

### Pour qui
Théa, **3 ans**, sur tablette. Elle ne lit pas.

### Règles de conception (Alban, non négociables) → FRAMEWORK § 3
- **Aucun texte à lire**, tout passe par l'image, l'animation et le geste.
- **Pas de voix de synthèse** (ni `speechSynthesis`, ni voix générée). Bruitages permis, mais le jeu reste compréhensible son coupé.
- **Jamais un bouton posé sur un élément de jeu**, ni un élément sur un autre (contrôlé par test).
- **Pas d'échec** : une erreur fait gigoter l'objet ou dire « non » au guide, rien de plus.
- **Gestes réalistes** : en versant, le récipient d'arrivée est en dessous ; le four s'allume avant d'enfourner ; etc.
- **Chaque geste a un résultat visible.** Déplacer un objet = le **glisser** à sa place ; une tape seule ne déplace qu'en **mode facile** (bouton pour les parents). Les gestes qui sont des tapes dans la vie (couper, casser l'œuf, appuyer sur un bouton) restent des tapes (Alban, 29/11/2026).
- Grandes cibles (≈ 12 vmin min.), retour immédiat à chaque tape.
- **Objets posés sur un tableau peint (cherche-et-trouve, trouve le chat…) : ils appartiennent à la peinture** (Alban, 06/12/2026). Taille selon la profondeur (petit au fond, à une fenêtre, sur un toit ; plus grand devant, à l'échelle des gens et objets voisins), pas de grossissement global ni de gros plancher ; teinte du tableau (filtre CSS déclaratif par tableau : soleil, crépuscule, neige, nuit…) et ombre douce au sol, jamais de halo ni de couleurs plus vives que le décor. Seule l'image rapetisse : la zone de tape reste ≥ 12 vmin. L'objet trouvé reprend ses vraies couleurs. Vérifier chaque tableau sur captures.
- **L'aide ne vient jamais seule** : elle s'affiche seulement quand on tape le bouton d'aide 👆 ; si rien ne se passe (≈ 10 s), seul le bouton d'aide bouge (Alban, 06/12/2026). Bouton commun : `TheaKit.help` ; l'aide elle-même = `TheaKit.show` (voile troué + main qui rejoue le geste, 07/12/2026), jamais une simple lueur (FRAMEWORK § 9). **Pas de plein écran automatique** (07/12/2026) : seul le bouton ⛶.

### Pile technique → FRAMEWORK § 2, 5, 6
- **HTML + CSS + SVG + JS pur**, `<script>` classiques, pas de modules, pas d'outil de construction, pas de React/Vue.
- **GSAP 3.15.1** (cœur + Draggable + InertiaPlugin + MotionPathPlugin + Flip) pour toute animation qui réagit à l'enfant, tout enchaînement et tout glisser-déposer. Optionnels : Physics2DPlugin, MorphSVGPlugin.
- **Howler.js 2.2.4** pour les bruitages, **canvas-confetti 1.9.4** pour la fête de fin.
- Bibliothèques **copiées dans `vendor/`**, jamais chargées depuis un CDN (hors ligne + Cloudflare Access). Ajouter les nouveaux fichiers à `sw.js`.
- Phaser / KAPLAY / PixiJS : non (KAPLAY seulement pour un futur jeu d'action). Rive / Lottie : non.
- Kit commun `thea-kit.js` : **source dans `jeux-thea`**, copie dans chaque jeu, **jamais modifiée dans un jeu** (FRAMEWORK § 9).

### Économie de tokens (obligatoire) → FRAMEWORK § 12
1. Lire ce fichier, puis seulement la section utile de `docs/FRAMEWORK.md`.
2. **Ne jamais lire en entier** un fichier de contenu (dessins, recettes, tableaux) : `grep -n` puis lire autour.
3. **Ne jamais ouvrir `vendor/`, `node_modules/`.**
4. **Ne jamais réécrire ce que la pile fait** : glisser → Draggable ; enchaînement → `gsap.timeline()` ; attente → `gsap.delayedCall()` ; déplacement dans le DOM → Flip ; son → Howler. Un `pointermove` fait main ou des `setTimeout` en cascade = signal d'alerte.
5. Éditions ciblées, jamais réécrire un fichier entier. Un sujet par modification.
6. **Tests ciblés, pas de bout en bout par réflexe** (règle d'or d'Alban, 28/11/2026) : une fonction ajoutée ou corrigée se teste *spécifiquement* (`--only <id>`, l'écran ou le geste touché). La suite complète (`play-check.js` sans filtre, `overlap-check.js` toutes tailles) **seulement pour un gros changement** (moteur, kit commun, mise en page, migration). Toujours ne lire que la fin (`… 2>&1 | tail -20`).
7. Le contenu est déclaratif : ajouter une recette ou un tableau ne touche pas au moteur.
8. Mettre à jour README + partie spécifique de ce `CLAUDE.md` quand la structure change.

### Tests et mise en ligne → FRAMEWORK § 10, 11
- **Aucune mise en ligne sans tests verts** (dernière ligne `VERDICT: OK`) : les tests *ciblés* sur ce qui a changé suffisent pour une petite modif (règle 6). `playwright-core` est installé dans `~/thea-jeux/node_modules` (Chrome : `/Applications/Google Chrome.app`).
- Les nouveaux dessins restent à valider par Alban sur la tablette.
- **Fluide sur la tablette** (Redmi Pad 2, GPU Mali faible) : seuls `transform`/`opacity` s'animent en continu, décoration sans fin = animation du navigateur (pas une boucle GSAP), jamais de `filter`/`box-shadow` flou animé ; on enlève le coût, pas la beauté. Mesure : `node ../jeux-thea/tools/perf-check.js . 2>&1 | tail -30` (scénario `tools/perf-scenario.js`, captures avant/après `--shots`/`--diff`) → FRAMEWORK § 17.
- **Numéro de build** : après toute modification, avant le commit, `python3 ../jeux-thea/tools/build.py` (jamais de numéro ni de `VERSION` à la main) → FRAMEWORK § 11.
- Commits en français, messages courts et parlants. Dépôts publics : jamais de secret, jamais `deploy.py` (local, gitignoré).

### Mise en ligne sur Coolify → FRAMEWORK § 11
Tous les sites tournent sur **Coolify (Dedibox), projet `thea`**, derrière Cloudflare Access `*.montaigu.org`. **Un `git push` ne met jamais en ligne** (pas de webhook). Se lance **depuis le Mac mini** (les scripts passent par l'accès SSH root à la Dedibox ; l'API HTTP de Coolify répond 403, ne pas l'essayer).

Deux modes, selon le site (la commande exacte est dans la partie propre au jeu, plus haut) :
- **Coolify construit depuis GitHub** (cuisine, habille, veto, dessine) : tests verts → `python3 ../jeux-thea/tools/build.py .` → commit → `git push` → `python3 ~/.openclaw/scripts/coolify-deploy.py <app>`. Le script attend la fin et affiche `✅ Déploiement terminé` ; il déploie **le dernier commit poussé**, donc un oubli de push = ancienne version en ligne.
- **Script local `deploy.py`** (accueil `jeux-thea`, `cherche`) : tests verts → `build.py` → commit → `git push` (sauvegarde) → `python3 deploy.py`. Il empaquette les fichiers de sa liste `FILES` (un nouveau fichier servi doit y entrer) et refuse si le numéro de build n'est pas à jour.

Vérifier (un `curl` public tombe sur la page Access, 302, ça ne prouve rien) :
- `python3 ~/.openclaw/scripts/coolify-deploy.py --list` : nom, uuid et statut de chaque app.
- `python3 ~/.openclaw/scripts/dedibox.py exec "docker ps --format '{{.Image}} {{.Status}}' | grep <uuid>"` : en mode GitHub, l'image porte le **SHA du commit** déployé (`<uuid>:<sha>`), à comparer à `git rev-parse HEAD`. En mode `deploy.py` (tag `latest`), regarder un fichier dans le conteneur (`docker exec <conteneur> grep … /usr/share/nginx/html/index.html`).
- Côté tablette, le kit affiche 🔄 si le numéro de build du serveur a changé.

Hors de portée d'une session de jeu (c'est le travail de Clawd) : créer l'app Coolify d'un nouveau jeu, l'ingress cloudflared, le CNAME, l'accès Cloudflare. Un nouveau jeu sans app Coolify → le demander, ne pas improviser.
<!-- COMMUN:FIN -->
