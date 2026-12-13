#!/usr/bin/env python3
"""Fabrique les bruitages du potager (sounds/) (synthèse simple, aucun fichier externe, aucune voix).
Usage : python3 tools/make-sounds.py   (réécrit sounds/*.wav)"""
import math, random, struct, wave
from pathlib import Path

RATE = 22050
OUT = Path(__file__).resolve().parent.parent / "sounds"
random.seed(7)


def env(i, n, a=0.01, r=0.5):
    t = i / RATE; d = n / RATE
    return min(1, t / a) * max(0.0, 1 - max(0, t - (d - r * d)) / (r * d))


def write(name, samples):
    OUT.mkdir(exist_ok=True)
    with wave.open(str(OUT / f"{name}.wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, s)) * 30000)) for s in samples))


def sweep(f0, f1, dur, vol=.5, harm=(1,), shape=None, a=.01, r=.4, vib=0.0):
    """son dont la hauteur va de f0 à f1 (shape(t) en 0..1 pour une courbe), avec quelques harmoniques"""
    n = int(dur * RATE); out = []; ph = 0.0
    for i in range(n):
        t = i / n
        k = shape(t) if shape else t
        f = f0 + (f1 - f0) * k
        f *= 1 + vib * math.sin(2 * math.pi * 6 * i / RATE)
        ph += 2 * math.pi * f / RATE
        s = sum(math.sin(ph * h) / h for h in harm) / sum(1 / h for h in harm)
        out.append(s * vol * env(i, n, a, r))
    return out


def noise(dur, vol=.5, lp=.15):
    n = int(dur * RATE); out = []; y = 0
    for i in range(n):
        y += lp * (random.uniform(-1, 1) - y)
        out.append(y * vol * 3 * env(i, n, .005, .9))
    return out


def silence(d):
    return [0.0] * int(d * RATE)


def mix(*tracks):
    n = max(len(t) for t in tracks)
    return [sum(t[i] if i < len(t) else 0 for t in tracks) for i in range(n)]


tone = lambda f, d, v=.4: sweep(f, f, d, v, harm=(1, 2))
pop = sweep(660, 2000, .09, .5)
ding = tone(1046, .22) + tone(1318, .5)
non = sweep(330, 250, .14, .35, harm=(1, 2)) + silence(.05) + sweep(300, 220, .18, .35, harm=(1, 2))
# la pelle qui creuse : un « tchk » de terre
pelle = mix(noise(.16, .55, .25), sweep(180, 90, .12, .25))
# une graine qui tombe
graine = sweep(1800, 2600, .03, .18) + silence(.02)
# la terre qu'on rebouche : un frottement doux
terre = noise(.22, .35, .12)
# l'eau : l'arrosoir qui verse (bruit filtré qui ondule)
eau = mix(noise(.7, .25, .35), *[silence(random.uniform(0, .6)) + sweep(900, 1400, .05, .12) for _ in range(6)])
# glouglou : l'arrosoir plongé dans le tonneau se remplit (bulles qui remontent : petits « blop » montants)
glouglou = mix(noise(1.1, .12, .2), *[silence(.08 + i * .16 + random.uniform(0, .05)) + sweep(random.uniform(180, 260), random.uniform(480, 640), .09, .45, harm=(1, 2),
               shape=lambda t: math.sin(math.pi * t), a=.005, r=.5) for i in range(6)])
# le nuage qui s'en va, puis la plante qui pousse
vent = noise(.6, .3, .04)
pousse = sweep(260, 900, 1.2, .3, harm=(1, 2, 3), shape=lambda t: t ** .7, r=.25, vib=.02)
# arracher une carotte / décrocher une tomate
arrache = mix(noise(.08, .5, .5), sweep(500, 1600, .1, .45, a=.003))
# dans le panier
panier = mix(noise(.06, .4, .3), sweep(300, 200, .08, .3))
# le hérisson croque
croque = []
for k in range(3):
    croque += noise(.05, .7, .7) + silence(.09)
couic = sweep(1300, 1900, .12, .3, harm=(1, 2), shape=lambda t: math.sin(math.pi * t)) + silence(.04) + sweep(1500, 2200, .12, .3, harm=(1, 2), shape=lambda t: math.sin(math.pi * t))

for name, s in dict(pop=pop, ding=ding, non=non, pelle=pelle, graine=graine, terre=terre, eau=eau, glouglou=glouglou,
                    vent=vent, pousse=pousse, arrache=arrache, panier=panier, croque=croque, couic=couic).items():
    write(name, s)
print("sons écrits :", ", ".join(sorted(p.name for p in OUT.glob("*.wav"))))
