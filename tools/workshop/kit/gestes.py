"""Les gestes : ce que quelqu'un a fait avec les composantes, et la trace qui en reste.

Un objet posé seul a l'air neuf. Une salle devient crédible quand chaque désordre a une raison : ce n'est pas de la saleté, c'est du travail en cours. Chaque geste en porte une,
dite à sa première ligne ; aucun n'est un décor. Rien n'y est écrit, et rien n'y est bleu : les mots et les repères viennent des notices, donc de la salle.

    from kit.gestes import pencher, deborder
    S.mettre(R.m(pencher(r, 31).tr((px, y, 0))))

Un geste rend une Maille, dans le repère de l'endroit où on le pose : x à droite, y en haut depuis la planche, z vers le visiteur, l'origine au milieu. Trois rendent des places,
pour des documents que l'on peut prendre : commencer et eparpiller, (x, z, ry), dont la hauteur vient de ce qui les porte ; dresser, (x, y, z, penchant, rz, la forme prise, ce que la page peut se soulever). r est un tirage à graine fixe (numpy.random.Generator) : la même graine refait le même geste.
"""
import os, sys
import numpy as np
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(ICI))
from geo import NUM, boite, couleur, fusion, nappe
from objets import jauni
from kit.composantes import forme, poser
from kit.journaux import Pose, Tas, couvrir, liasse, mailler, pile, pile_a_plat, roule
H = np.pi / 2
TONS = ['#23211f', '#a8322c', '#c79a2a', '#5b5147', '#d9cfb8', '#7c2230']; PARTS = [.38, .20, .13, .13, .06, .10]   # les toiles des registres, et leur fréquence ; jamais de bleu
haut = lambda n: float(forme(n).P[:, 1].max())
au_sort = lambda r, nom, n: f'{nom}-{int(r.integers(1, n + 1))}'

# ---------------------------------------------------------------- les registres

ETIQUETTES = [(3.5, 8.4, 16.8), (3.5, 5.0, 20.0), (3.9, 14.5, 12.0), (3.1, 2.6, 25.5), (4.3, 2.8, 9.0)]; COLLEES = [.30, .22, .20, .14, .14]   # large, haut, bas : chacun les a collées à sa façon
PAPIERS = [(.94, .93, .88), (.90, .85, .72), (.86, .80, .66), (.93, .91, .86), (.66, .50, .33), (.68, .76, .62), (.84, .66, .58)]; TIRES = [.24, .20, .14, .20, .09, .07, .06]
def oeillet(h=.93, z=12.96):
    """L'anneau de métal au bas du dos d'un classeur : on y passe le doigt pour le tirer."""
    y, w = 5.4 * h / .93, 2 * np.pi; f = lambda g: lambda u, v: np.stack([g(u)[0] * np.cos(w * v), y + g(u)[0] * np.sin(w * v), z + g(u)[1]], 1)
    return fusion([nappe(f(lambda u: (.05 + .99 * u, .03 + 0 * u)), 1, 12, 'vinyle', (.35, .35, .35)), nappe(f(lambda u: (1.22 - .2 * np.cos(np.pi * u), .16 * np.sin(np.pi * u))), 2, 14, 'metal', couleur('#b5b4ae'))])
def registre(r, ton=None, ep=1.0, h=.93, etiquette=None):
    """Un registre debout, le dos vers le visiteur. Son étiquette est blanche, jaunie, trop petite, de travers, ou tombée ; un sur trois est un classeur, avec son œillet. etiquette : (large, haut, bas), ou False."""
    c = np.array(couleur(TONS[int(r.choice(6, p=PARTS))] if ton is None else ton)) * 1.2 * r.uniform(.86, 1.12); m = poser(au_sort(r, 'registre-debout', 5), k=(ep, h, 1), teinte={'toile': c})
    dos = m.P[m.N[:, 2] > .6, 2].max()   # l'étiquette se pose sur le plus bombé du dos : plus bas, elle s'y enfonce
    if etiquette is None and r.random() < .36: m = fusion([m, oeillet(h, dos - .02)])
    if etiquette is False or (etiquette is None and r.random() < .22): return m
    l, e, y = etiquette or np.array(ETIQUETTES[int(r.choice(5, p=COLLEES))]) * [r.uniform(.84, 1), h / .93 * r.uniform(.9, 1.06), h / .93] + [0, 0, r.uniform(-1.4, 1.4)]; a = r.normal(0, .022) if etiquette is None else 0
    f = lambda u, v: np.stack([(u - .5) * l * min(ep, 1) - (v - .5) * e * np.sin(a), y + v * e + (u - .5) * l * np.sin(a), 0 * u + dos + .05], 1); t = np.array(PAPIERS[int(r.choice(7, p=TIRES))]) * r.uniform(.90, 1.02)
    return fusion([m, nappe(f, 1, 1, 'papier', t)])

def serie(r, large, ton='#7c2230', h=.93):
    """Reliés le même jour, dans la même toile : ils se suivent, et leurs étiquettes sont à la même hauteur."""
    q, x = [], -large / 2
    while x + 5.3 < large / 2: q.append(registre(r, ton, 1.0, h, (3.4, 6.2, 19.0)).tr((x + 2.65, 0, r.normal(0, .12)))); x += 5.36
    return fusion(q)

def pencher(r, large, trou=None, h=.93, ton=None):
    """On en a pris un au bout de la rangée : ceux qui restent se sont penchés dans le vide."""
    trou = r.uniform(9, 14) if trou is None else trou; q, x, fin = [], -large / 2, large / 2 - trou
    while x + 5.4 < fin: ep = r.uniform(.8, 1.15); q.append(registre(r, ton, ep, h).tr((x + 2.65 * ep, 0, r.normal(0, .7)))); x += 5.3 * ep + .08
    a = np.arcsin(np.clip((large / 2 - x - 5.4) / (36 * h), .05, .42)); q.append(registre(r, ton, 1.0, h).tr((0, 0, r.normal(0, .5)), rz=-a).tr((x + .1 + 2.65 * np.cos(a), 2.65 * np.sin(a), 0))); return fusion(q)

def ranger(r, large, h=.93, manque=.10):
    """Personne n'y a touché depuis longtemps : debout, à peu près droits, avec un vide de temps en temps."""
    q, x = [], -large / 2
    while x + 5.6 < large / 2:
        if r.random() < manque: x += r.uniform(3, 7); continue
        ep = r.uniform(.8, 1.16); q.append(registre(r, None, ep, h * r.uniform(.94, 1)).tr((x + 2.65 * ep, 0, r.normal(0, .8)), rz=r.normal(0, .006))); x += 5.3 * ep + .1
    return fusion(q) if q else None

def coucher(r, n, large=31, ton=None):
    """Il n'y avait plus de place debout : on les a couchés les uns sur les autres."""
    k = min(.93, (large - .8) / 36); q, y = [], 0.0
    for _ in range(n): ep = r.uniform(.8, 1.15); q.append(registre(r, ton, ep, k).tr((36 * k / 2, 0, 0), rz=H).tr((0, y + 2.65 * ep, r.normal(0, .9)), ry=r.normal(0, .03))); y += 5.3 * ep + .05
    return fusion(q)

# ---------------------------------------------------------------- les journaux

# Chacun est posé pour de vrai sur ce qui le porte : une tablette, un coussin, une autre pile (journaux.py). tas dit où l'on pose, et sait ensuite ce qu'il y a dessus.
def tablette(large=100.0, devant=17.0, fond=17.0, murs=False):
    """Une case, une tablette, un plateau : à y = 0, son bord est à z = devant. Au-delà, plus rien ne porte. murs : une case, que ses cloisons ferment à droite et à gauche."""
    return Tas(int(large) + 2, int(2 * max(devant, fond)) + 36, planche=(-large / 2, large / 2, -fond, devant), murs=(-large / 2, large / 2) if murs else None)

def empiler(r, epaisseurs, l, p, recul=.4, age=.3, dessus='imprime', une=None):
    """Des numéros posés un par un. Chacun est un peu en retrait de celui du dessous : on peut les compter. Le devant du premier est en z = 0. une : ce qu'il faut à Pose.montrer pour la vraie couverture du dernier."""
    n = len(epaisseurs); tas = Tas(int(l) + 6, int(p + recul * n) + 8, z=-round((p + recul * n) / 2)); o = []
    for k, e in enumerate(epaisseurs): q = Pose(r, 'plat', l * r.uniform(.99, 1.0), p, e, 1, 0, .05, .12, age, mat=dessus, points=(np.array([-.5, -.2, .2, .5]) * l, np.array([-.5, .1, .5]) * p)); o.append(q.poser(tas, r.normal(0, .16), -p / 2 - recul * k + r.normal(0, .07), r.normal(0, .012), 2400))
    if une: o[-1].montrer(*une)
    return mailler(o, marge=1.4)

def par_paquets(r, h, l, p, age=.3, e=(.8, 2.4), jeu=.3, dessus='imprime', depasse=0.0):
    """Des feuilles, des bulletins, une année après l'autre : chaque paquet a glissé un peu. Posé sur y = 0, le devant en z = 0."""
    tas = Tas(int(l) + 8, int(p) + 10, z=-round(p / 2)); o = pile_a_plat(r, tas, h, 0, -p / 2 - .3, 0, l, p, age, 1, paquet=(e[0], e[1]), jeu=jeu, tour=.012, depasse=depasse, rendre=True, e=e)
    for q in o: q.mat = dessus
    return mailler(o, marge=1.4)

def croiser(r, tas, h, x=0.0, z=0.0, ry=0.0, age=.4, dizaine=(3.6, 6.4), finesse=2):
    """On les a comptés. Chaque dizaine est tournée d'un quart de tour : on la retrouve sans recompter."""
    y, k, o = 0.0, 0, []
    while y < h - 1.2: e = min(r.uniform(*dizaine), h - y); o += pile(r, tas, e, x + r.normal(0, .7), z + r.normal(0, .7), ry + H * (k % 2) + r.normal(0, .06), age=age, finesse=finesse, sort=.05, retourne=.3, jeu=.3, rendre=True, dernier=1.0 if y + e > h - 1.2 else .3); y += e; k += 1
    return mailler(o)

def deborder(r, tas, h=33.0, z=5.5, age=.45, finesse=1):
    """La case d'à côté est vide, mais c'est toujours dans celle-ci que l'on pousse. Le dernier journal n'a pas voulu entrer : son bout pend."""
    o = pile(r, tas, h - 3.6, 0, z, 0, age=age, finesse=finesse, sort=.22, jeu=.6, rendre=True, dernier=.6); q = Pose(r, 'plie', 29, 20.5, .8, 3, .4, .08, .6, age, 1.1); q.poser(tas, r.normal(0, .5), z + 8.5, r.choice([-1, 1]) * r.uniform(.12, .22), 380); return mailler([*o, q])

def forcer(r, tas, h=15.0, z=6.0, age=.5, finesse=1):
    """Le paquet était plus large que la case : on l'a tourné, puis poussé."""
    return liasse(r, tas, h, 0, z, H - r.choice([-1, 1]) * r.uniform(.13, .19), age=age, finesse=finesse, devant=True, tete=0)

def courbe(l, p, fleche, sens=1, bosse=0.0, vrille=0.0):
    """Ce que devient un journal debout : il plie. Rend de quoi le poser à plat dans cette forme, avant de le redresser. bosse : ce qu'il a pris de rond en travers ; vrille : un coin retombe plus que l'autre."""
    t = Tas(l, p); X, Z = t.carreaux(); u = np.clip(.5 - sens * Z / p, 0, 1); t.H = fleche * u ** 2 + bosse * np.cos(np.clip(X / 29, -.5, .5) * np.pi) * (.25 + .75 * u) + vrille * np.clip(X / 14.5, -1, 1) * u ** 2; return t
def glisser(r, x=0.0, penche=.05, age=.4):
    """Un journal seul, glissé debout contre les autres pour ne pas le perdre. Il a un peu ployé."""
    t = Tas(40, 34); X, _ = t.carreaux(); t.H = r.uniform(.6, 1.6) * np.cos(np.clip(X / 29, -.5, .5) * np.pi); q = Pose(r, 'plie', 29, 20.5, r.uniform(.8, 1.1), 2, .4, .08, .3, age); q.poser(t, raide=600); return q.maille().tr((0, 0, 0), rz=H).tr((.9, 14.6, 3.5)).tr((x, 0, 0), rz=-penche)

def denouer(r, tas, h, x=0.0, z=0.0, ry=0.0, age=.5, finesse=2):
    """On a défait le paquet pour en sortir un, et la ficelle est restée dessus."""
    m = pile(r, tas, h, x, z, ry, age=age, finesse=finesse, sort=.12, jeu=.6); a, b = x + r.normal(0, 1.2), z + r.normal(1, 1.2); f = poser('ficelle-defaite', ry=r.uniform(0, 6.28), k=(.62, 1, .62)).tr((a, 0, b)); y = tas.lire(f.P[:, 0], f.P[:, 2]); f.P[:, 1] = np.where(y > -100, f.P[:, 1] + y, f.P[:, 1] + tas.haut(a, b) - .35 * np.maximum(0, np.hypot(f.P[:, 0] - x, f.P[:, 2] - z) - 11)); return fusion([m, f])

def couvrir_de_kraft(r, o, tas, i=None):
    """On a jeté une feuille de kraft dessus, contre la poussière. o : les journaux de la pile (pile(…, rendre=True)), posés sur tas. Rend le tout."""
    nom, n = ('kraft-drape', 4) if o[-1].genre == 'plie' else ('kraft-nappe', 3); h = tas.sommet() - float(o[0].Y.min()); bons = [k for k in range(1, n + 1) if forme(f'{nom}-{k}').P[:, 1].min() > -h - 7] or [1]   # une feuille qui ne traîne pas trop par terre
    return fusion([mailler(o), couvrir(forme(f'{nom}-{i or int(r.choice(bons))}'), o, tas)])

def rouler(r, n, large=60.0, age=.4, longs=(29, 29, 41)):
    """Arrivés par la poste, encore sous leur bande : personne ne les a ouverts. n rouleaux, couchés les uns contre les autres ; le second rang repose dans les creux du premier. longs : les longueurs possibles."""
    o, x, rang, R_ = [], -large / 2, 0, []
    for k in range(n):
        a = r.uniform(1.9, 2.8)
        if rang == 0 and x + 2 * a > large / 2: rang, base, k0 = 1, list(R_), 0
        if rang == 0: c, y = x + a, 0.0; x += 2 * a + r.uniform(.1, .5); R_.append((c, a))
        else:
            if k0 + 1 >= len(base): break
            (c1, a1), (c2, a2) = base[k0], base[k0 + 1]; c = (c1 + c2) / 2; y = max(a1, a2) + np.sqrt(max((max(a1, a2) + a) ** 2 - ((c2 - c1) / 2) ** 2, .2)) - a; k0 += 1
        o.append(roule(r, r.choice(longs), a, np.clip(age + r.normal(0, .15), 0, 1), r.random() < .8).tr((0, y, r.normal(0, 2.2)), ry=H + r.normal(0, .05)).tr((c, 0, 0)))
    return fusion(o)

def planter(r, n, large, prof, age=.3, long=29.0):
    """Les mêmes, debout dans un carton de large × prof : on en a rempli un pour s'en débarrasser. Ils penchent vers l'endroit où il en manque."""
    o, pris, essais = [], [], 0
    while len(pris) < n and essais < 900:
        essais += 1; a = r.uniform(1.9, 2.7); x, z = r.uniform(-large / 2 + a, large / 2 - a), r.uniform(-prof / 2 + a, prof / 2 - a)
        if all(np.hypot(x - u, z - v) > a + b + .15 for u, v, b in pris): pris.append((x, z, a))
    cx, cz = r.uniform(-large / 4, large / 4), r.uniform(-prof / 5, prof / 5)
    for x, z, a in pris: o.append(roule(r, long, a, np.clip(age + r.normal(0, .08), 0, 1), r.random() < .85).tr((long / 2, 0, 0)).tr((0, 0, 0), rz=H).tr((x, .3, z), rx=np.clip((cz - z) * .010 + r.normal(0, .02), -.09, .09), rz=np.clip((x - cx) * .010 + r.normal(0, .02), -.09, .09)))
    return fusion(o)

CARTONS = {1: (44, 26, 34), 2: (50, 30, 36), 3: (40, 24, 30)}   # carton-ouvert-1, 2, 3 : large, haut, profond (papiers.py)
def carton(i):
    """Un carton ouvert, son fond, et le Tas où l'on pose ce que l'on y met : ce qui en dépasse s'appuie sur ses bords."""
    l, h, p = CARTONS[i]; t = Tas(l + 24, p + 24, planche=(-l / 2 + .9, l / 2 - .9, -p / 2 + .9, p / 2 - .9), sol=.5); return fusion([poser(f'carton-ouvert-{i}'), nappe(lambda u, v: np.stack([(u - .5) * (l - .6), 0 * u + .45, (.5 - v) * (p - .6)], 1), 2, 2, 'carton', (.8, .8, .8), l=l, h=p)]), t

def commencer(n, jeu=.12):
    """Quelqu'un a commencé : une petite pile d'équerre, en ordre de date, à côté de toutes les autres. Rend n places (x, z, ry), du bas vers le haut."""
    return [(jeu * np.sin(k * 2.4), jeu * np.cos(k * 1.7), .004 * np.sin(k * 3.1)) for k in range(n)]

def eparpiller(r, n, tour=.28, jeu=1.5, retourne=.5):
    """On les a posés là en passant, l'un après l'autre. Rend n places (x, z, ry), du bas vers le haut."""
    return [(r.normal(0, jeu), r.normal(0, jeu), r.normal(0, tour) + np.pi * (r.random() < retourne)) for _ in range(n)]

# ---------------------------------------------------------------- ce qui est ailleurs

def dresser(r, n, fond, rebord, h=20.6, mur=.04):
    """Quelqu'un a commencé à réunir un titre : ses numéros sont debout dans un carton. Le premier s'appuie à la paroi du fond, chacun s'affaisse ensuite sur le précédent, un peu plus couché et un peu plus rond que lui ; là où l'on a cherché, il reste un jour.
    h : leur hauteur, une fois pliés ; fond : où est cette paroi, au bas ; rebord : sa hauteur ; mur : son penchant.
    Rend, l'un après l'autre : le milieu du numéro (x, y, z), son penchant depuis la verticale, ce qui le met de travers, la forme qu'il a prise (un Tas, où le poser à plat avant de le redresser), et de combien sa première page peut se soulever : rien là où le suivant s'appuie sur elle."""
    a, f = mur, .8; z = fond + rebord * np.tan(a); jours = {n // 4, n // 2 + 1, n - 3}; bosse, vrille = r.uniform(1.7, 2.4), r.choice([-1, 1]) * r.uniform(.7, 1.3)   # bosse > 0 : le milieu s'écarte de la paroi, les bords s'y appuient
    for j in range(n):
        if j: b = min(a + r.uniform(0, .012) + .07 * (j in jours), .36); g = .55 + 5.6 * b; z += r.uniform(.95, 1.25) / np.cos(a) - h * np.cos(b) * np.tan(a) + h * np.sin(b) + max(0, g - f); a, f = b, g
        bosse, vrille = (.95 * bosse + r.normal(0, .15), .95 * vrille + r.normal(0, .16)) if j < n - 1 else (bosse * 1.25, vrille * 1.5 + r.choice([-.6, .6])); haut = r.uniform(.8, 1.7) if r.random() < .2 else r.uniform(0, .6)   # celui que l'on a mal rangé dépasse
        yield float(np.clip(r.normal(0, 1.8), -4, 4)), h / 2 * np.cos(a) + haut, z - h / 2 * np.sin(a), a, r.normal(0, .028), courbe(40, 34, -f, bosse=bosse, vrille=vrille), r.uniform(.9, 1.7) if j == n - 1 else r.uniform(.3, .7) * (j + 1 in jours)
def sortir(T):
    """Le volume est sorti : un étui de carton garde sa place, à son épaisseur. La salle y écrit où il est, sur devant(T)."""
    return poser('fantome', k=(1, T / 3.8, 1))
def devant(T, l=33.0, marge=.42):
    """Où l'on écrit, sur le devant d'un fantôme."""
    return nappe(lambda u, v: np.stack([(u - .5) * l, marge + v * (T - 2 * marge), 0 * u + 15.47], 1), 1, 1, 'craie', (1, 1, 1), l=1, h=1)
