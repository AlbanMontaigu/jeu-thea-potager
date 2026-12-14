#!/usr/bin/env python3
"""Prépare les images peintes du potager (Gemini) : fonds et autocollants → art/*.webp, et la table des tailles de peint.js.

Usage : python3 tools/peint.py      (depuis le dépôt ; lit art-src/, gitignoré)
  art-src/bg-l.png, bg-p.png        → art/fond-l.webp (2560 px), art/fond-p.webp (1600 px), q80
  art-src/planche-a.png, planche-b.png → détourées par tools/cutout.py dans art-src/cut/, puis art/<nom>.webp
Recette et consignes : art-src/*.txt ; génération : python3 tools/gemini-img.py (voir CLAUDE.md).
"""
import os, re, subprocess, sys, json
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, CUT, ART = (os.path.join(ROOT, d) for d in ('art-src', 'art-src/cut', 'art'))
os.makedirs(ART, exist_ok=True)
PLANCHES = {
    'planche-a': (['radis', 'carotte', 'tomate', 'fraise', 'salade', 'pelle', 'sachet', 'arrosoir', 'panier', 'nuage', 'limace', 'herbe'],
                  '420', 'radis,carotte,arrosoir,panier,herbe,salade'),
    'planche-b': (['germe', 'fanes-radis', 'fanes-carotte', 'salade-jeune', 'tomate-jeune', 'tomate-fleurs', 'tomate-pied', 'fraise-pied', 'fraise-fleurs', 'tas', 'motte', '_tonneau-haut'],
                  '520', 'fanes-radis,fanes-carotte,tomate-jeune,tomate-fleurs,tomate-pied,fraise-pied,salade-jeune'),
    # le hérisson en morceaux (13/12/2026) : corps sans tête, tête (yeux ouverts / fermés / bouche ouverte), même échelle
    'planche-c': (['herisson-corps', 'herisson-tete', 'herisson-dort', 'herisson-croque'], '480', ''),
    # plus de jeu (14/12/2026) : nouveaux légumes, imprévus, amis ; « _ » = gardé dans art-src/cut, pas publié (potiron : prévu)
    'planche-d': (['courgette', 'courgette-pied', 'courgette-fleur', 'patate', 'patate-fanes', 'cosse', 'cosse-ouverte', 'pois-plante',
                   'abeille', 'oiseau', 'epouvantail', 'chenille'], '420', 'courgette-pied,patate-fanes,pois-plante,epouvantail,cosse-ouverte'),
    # tonneau trapu (14/12/2026, Alban : « plus large et plus bas », l'arrosoir y plonge de façon crédible)
    'planche-f': (['tonneau'], '520', ''),
    'planche-e': (['coccinelle', 'papillon', 'nuage-pluie', '_potiron', '_potiron-pied', 'feuille-chou', 'oiseau-vol', 'pois'], '360', 'papillon,oiseau-vol'),
}
GRILLE = {'planche-c': ('2', '2'), 'planche-e': ('4', '2'), 'planche-f': ('1', '1')}
for p, (names, mx, holes) in PLANCHES.items():
    subprocess.run([sys.executable, os.path.join(ROOT, 'tools/cutout.py'), os.path.join(SRC, p + '.png'), *GRILLE.get(p, ('4', '3')), CUT, *names, '--max', mx, '--holes', holes], check=True, stdout=subprocess.DEVNULL)

def big_white_holes(path, min_area=900):
    """fraisier en fleurs : vide les grandes plages blanches enfermées entre les feuilles, garde les pétales (petites)."""
    im = Image.open(path).convert('RGBA'); a = np.asarray(im).copy()
    pure = (a[..., :3].min(2) >= 244) & (a[..., :3].max(2) - a[..., :3].min(2) <= 10) & (a[..., 3] > 0)
    m = Image.fromarray(pure.astype(np.uint8) * 255); seen = np.zeros(pure.shape, bool)
    H, W = pure.shape
    for y in range(H):
        for x in range(W):
            if pure[y, x] and not seen[y, x]:
                st = [(y, x)]; seen[y, x] = True; pts = []
                while st:
                    yy, xx = st.pop(); pts.append((yy, xx))
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        ny, nx = yy + dy, xx + dx
                        if 0 <= ny < H and 0 <= nx < W and pure[ny, nx] and not seen[ny, nx]: seen[ny, nx] = True; st.append((ny, nx))
                if len(pts) >= min_area:
                    for yy, xx in pts: a[yy, xx, 3] = 0
    Image.fromarray(a).save(path, quality=88, method=6)
big_white_holes(os.path.join(CUT, 'fraise-fleurs.webp'))

sizes = {}
for names, _, _ in PLANCHES.values():
    for n in names:
        if n.startswith('_'): continue
        im = Image.open(os.path.join(CUT, n + '.webp')).convert('RGBA')
        im.save(os.path.join(ART, n + '.webp'), quality=82, method=6)
        sizes[n] = im.size
for k, w in (('l', 2560), ('p', 1600)):
    im = Image.open(os.path.join(SRC, f'bg-{k}.png')).convert('RGB')
    a = np.asarray(im).astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    brown = ((r > g + 15) & (r > b + 30)).mean(1); H = a.shape[0]
    sol = next(y for y in range(int(H * .35), int(H * .7)) if brown[y] > .6) / H   # ligne de sol : premier rang brun
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(os.path.join(ART, f'fond-{k}.webp'), quality=80, method=6)
    sizes['fond-' + k] = (*im.size, round(sol, 4))
for n, s in sizes.items(): print(n, s, os.path.getsize(os.path.join(ART, n + '.webp')) // 1024, 'Ko')
# table des tailles dans peint.js (entre les marqueurs)
pj = os.path.join(ROOT, 'peint.js'); src = open(pj).read()
table = 'const PEINT_TAILLES = ' + json.dumps({n: list(s) for n, s in sizes.items()}, separators=(',', ':')).replace('],"', '], "') + ';'
src = re.sub(r'// TAILLES:DEBUT\n(?:.*?\n)?// TAILLES:FIN', '// TAILLES:DEBUT\n' + table + '\n// TAILLES:FIN', src, flags=re.S)
open(pj, 'w').write(src)
