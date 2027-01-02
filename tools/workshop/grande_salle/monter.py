"""La grande salle, montée avec les composantes du kit (../kit) d'après les données.   SALLE=grande-salle python grande_salle/monter.py

Pour régler uniquement les points de vue à partir de la salle déjà cuite, ajouter --cadrages.
Lit volumes.json et vracs.json (donnees.py), data/issues.json ; écrit salle.npz et salle.json (chemins.MONTAGE), data/stops.json, et la place des couvertures dans data/issues.json.
Le hasard est tiré avec des graines fixes : deux exécutions donnent la même salle.
Ce qui est vrai : les titres, les années, les volumes où la collection a trouvé quelque chose, la date de chaque signet. Ce qui est inventé : la place de chaque chose.

Deux ordres, sur un même parcours : devant, trois rangées d'acier où rien ne dépasse, ou presque ; au fond, ce que personne n'a encore classé.
"""
import json, os, re, sys, time
os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')   # un journal qui se pose est un petit système à résoudre, des milliers de fois : une seule tâche va quarante fois plus vite que toutes ensemble
import numpy as np
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.dirname(ICI), ICI]
from objets import *
from salle import Salle, ecrit, alea, une
from kit.composantes import poser, forme, sur_dos
from kit import disques, gestes
from kit.journaux import Pose, Tas, boucles, liasse, mailler, ouvert, papier as du_papier, pile, pile_a_plat
from chemins import DATA, LOGOS, MONTAGE
from fichiers import ecrire as ecrire_lignes
from titres import RELIES, VRACS, PERIODIQUES, CI, BF, BJ, NE

H = np.pi / 2
X0, X1, Z0, Z1, HAUT = -480, 480, -760, 500, 320
lire = lambda n: json.load(open(os.path.join(ICI, n), encoding='utf-8'))
NOM = {i: n for i, n, *_ in RELIES} | {i: n for i, n, *_ in VRACS} | {i: n for i, n, *_ in PERIODIQUES}
NOM = {i: n.replace("'", '’') for i, n in NOM.items()}
UNITE = {i: u for i, _, _, u, _ in RELIES}
LOGO = {i: n for i, n, *_ in RELIES + VRACS if os.path.exists(os.path.join(LOGOS, i.removesuffix('-pages') + '.webp'))}   # le nom sous lequel la définition de la salle range le logo d'un titre
SOLEIL = unit(np.array([-.78, -.50, -.38]))
BAIES = [336.0 - 138.4 * k for k in range(6)]; CLAIRES = (0, 1, 2, 3)   # les fenêtres hautes, de la porte vers le fond : le soleil entre par celles dont les carreaux sont clairs ; les autres sont dépolies
FEN = dict(fond=None, droite=dict(z=(round(BAIES[CLAIRES[-1]] - 58, 1), round(BAIES[CLAIRES[0]] + 58, 1)), y=(219, 286), baies=[[round(z - 64.2, 1), round(z + 64.2, 1), 215, 290] for z in BAIES]))   # z, y : de la première à la dernière par où l'on voit dehors ; baies : tous les trous du mur
FOND = (.60, .86, .74)   # la peinture du mur du fond, un vert d'eau passé (comme « murs » dans definition.js) : jamais du bleu
hasard = lambda *k: alea(77, *k)
BOIS = dict(casiers=(.94, .84, .75), comptoir=(.56, .48, .44), porte=(.66, .60, .56), meuble=(.80, .71, .64), table=(.86, .79, .74), chaise=(.88, .78, .70), bureau=(.68, .60, .55), etabli=(.92, .86, .82))
bois = lambda n: {'acajou': BOIS[n]}
def toile(h, k=1.25): c = np.maximum(couleur(h), .012); return (c * .84 + float(np.dot(c, [.21, .72, .07])) * .16) * k
AR, ZONES = {}, []   # arrêts (stops.json), et meubles que l'on désigne d'un clic
arr = lambda v, n=1: [round(float(x), n) for x in v]
def arret(cle, oeil, vise, champ, debout=None): AR[cle] = dict(oeil=arr(oeil), vise=arr(vise), champ=round(champ, 1)) | ({'debout': dict(oeil=arr(debout[0]), vise=arr(debout[1]), champ=debout[2])} if debout else {})
def zone(cle, x, y, z, ou=None): ZONES.append(dict(cle=cle) | ({'arret': ou} if ou else {}) | dict(x=arr(sorted(x)), y=arr(sorted(y)), z=arr(sorted(z))))
class Repere:
    """Un meuble a son propre repère : x à droite et z vers le visiteur, comme les formes du kit."""
    def __init__(s, x, z, ry=0.0, y=0.0): s.o, s.ry, s.R = np.array([x, y, z], float), ry, rot(ry)
    def pt(s, x, y, z): return s.R @ np.array([x, y, z], float) + s.o
    def m(s, m): return m.tr(s.o, ry=s.ry)

# ---------------------------------------------------------------- la pièce

def pan(S, l, h, t, ry, trous=(), mat='mur', teinte=(1, 1, 1), pas=30, e=16):
    """Un mur, face vers +z avant d'être tourné, percé de rectangles (x0, x1, y0, y1) rangés de gauche à droite."""
    xs = sorted({-l / 2, l / 2, *[v for q in trous for v in q[:2]]}); ys = sorted({0, h, *[v for q in trous for v in q[2:]]})
    for a, b in zip(xs, xs[1:]):
        for c, d in zip(ys, ys[1:]):
            if any(q[0] - .1 < (a + b) / 2 < q[1] + .1 and q[2] - .1 < (c + d) / 2 < q[3] + .1 for q in trous): continue
            m = nappe(lambda u, v: np.stack([a + u * (b - a), c + v * (d - c), 0 * u], 1), max(1, int((b - a) / pas)), max(1, int((d - c) / pas)), mat, teinte, l=1, h=1); m.UV = np.stack([m.P[:, 0], m.P[:, 1]], 1); S.mettre(m.tr(t, ry=ry), -1)
    for a, b, c, d in trous:   # l'épaisseur du mur dans l'ouverture
        for m in (boite(b - a, .1, e, 0, 40, mat).tr(((a + b) / 2, c, -e / 2)), boite(b - a, .1, e, 0, 40, mat).tr(((a + b) / 2, d, -e / 2)), boite(.1, d - c, e, 0, 40, mat, 'y').tr((a, (c + d) / 2, -e / 2)), boite(.1, d - c, e, 0, 40, mat, 'y').tr((b, (c + d) / 2, -e / 2))): S.mettre(m.tr(t, ry=ry))

def piece(S):
    cx, cz = (X0 + X1) / 2, (Z0 + Z1) / 2; L, P = X1 - X0, Z1 - Z0
    pan(S, L, HAUT, (cx, 0, Z0), 0, teinte=FOND); pan(S, L, HAUT, (cx, 0, Z1), np.pi); pan(S, P, HAUT, (X0, 0, cz), H)
    pan(S, P, HAUT, (X1, 0, cz), -H, [(z - cz - 64.2, z - cz + 64.2, 215, 290) for z in sorted(BAIES)])   # tourné d'un quart de tour, x suit z
    m = nappe(lambda u, v: np.stack([X0 + u * L, 0 * u + HAUT, Z0 + v * P], 1), 24, 32, 'mur', l=L, h=P); m.N[:] = [0, -1, 0]; S.mettre(orienter(m), -1)
    m = nappe(lambda u, v: np.stack([X0 + u * L, 0 * u, Z0 + v * P], 1), 32, 42, 'sol', l=L, h=P); m.N[:] = [0, 1, 0]; S.mettre(orienter(m), -1)
    for l, t, ry in ((L, (cx, 0, Z0), 0), (L, (cx, 0, Z1), np.pi), (P, (X0, 0, cz), H), (P, (X1, 0, cz), -H)): S.mettre(boite(l, 11, 1.2, .3, 40, 'mur', 'x', couleur('#77756f')).tr((0, 5.5, .6)).tr(t, ry=ry))
    for i, z in enumerate(BAIES):   # elles sont hautes : par les carreaux clairs, on ne voit que le ciel
        q = poser('fenetre-haute-' + ('ouverte' if i in (0, 2) else 'fermee')); d = q.M == NUM['dehors']; clair = lambda x: nappe(lambda u, v: np.stack([(u - .5) * 190, (v - .5) * 130 + 8, 0 * u], 1), 1, 1, 'dehors' if i in CLAIRES else 'tube', l=1, h=1).tr((X1 + x, 252.5, z), ry=-H)
        if i in CLAIRES: q.F, q.M = q.F[~d], q.M[~d]; S.mettre(q.tr((X1 + 6, 252.5, z), ry=-H)); S.mettre(clair(46))
        else: q.M[d] = NUM['tube']; lampe_(S, fusion([q.tr((X1 + 6, 252.5, z), ry=-H), clair(20)]), 'vitre', (X1 + 6, 252.5, z))
    for i in CLAIRES[:-1]: S.mettre(boite(14, 80, 10.4, .3, 40, 'mur', 'y', couleur('#b9b4a8')).tr((X1 + 7.4, 252.5, (BAIES[i] + BAIES[i + 1]) / 2)))   # l'épaisseur du mur entre deux fenêtres : le mur lui-même n'a pas d'ombre dans la page
    # l'entrée, et la porte qui mène à la salle du Togo
    S.mettre(poser('porte-vitree-2', (70, 0, Z1), ry=np.pi, teinte=bois('porte'), usure=.6)); S.mettre(poser('porte-vitree-1', (250, 0, Z0), teinte=bois('porte'), usure=.6))
    S.mettre(nappe(lambda u, v: np.stack([(u - .5) * 74, 89 + v * 110, 0 * u], 1), 8, 12, 'papier', (.80, .86, .84)).tr((70, 0, Z1 - .5), ry=np.pi))   # derrière les carreaux, un verre dépoli ; celui de l'autre porte est dans porte_du_fond
    S.mettre(panneau(S, 29, 8, S.texte(genre='etiquette', lignes=['Autres salles'], l=29, h=8)).tr((268.8, 140, Z0 + .8)))
    zone('porte', (196, 304), (0, 218), (Z0, Z0 + 12)); arret('porte', (240, 146, Z0 + 204), (250, 106, Z0), 60)
    S.mettre(poser('extincteur', (168, 62, Z1), ry=np.pi)); g = couleur('#c3beb2')
    for x, z, ry in ((-22, Z1, np.pi), (330, Z0, 0)): S.mettre(prise().tr((x, 112, z), ry=ry)); S.mettre(tube([[x, 118, z + (1 if z < 0 else -1)], [x, HAUT, z + (1 if z < 0 else -1)]], .8, 5, 'metal', g))
    S.mettre(tube([[X1 - 1, 205, Z0 + 2], [X1 - 1, 204, -200], [X1 - 1, 205, Z1 - 2]], .8, 5, 'metal', g))   # la gaine des globes

LAMPES = []
def porte_du_fond(S):
    """Derrière la porte qui mène à l'autre salle, le soir, quelqu'un est encore là : le verre dépoli s'éclaire."""
    raies = lambda L, n: np.array([a + d for a in np.arange(n) * L / n for d in (0, 1.2, 3.5, 9, L / n / 2, L / n - 9, L / n - 3.5, L / n - 1.2)] + [L]); X_, Y_ = raies(74, 2) - 37, raies(110, 3)
    m = nappe(lambda u, v: np.stack([np.interp(u, np.linspace(0, 1, len(X_)), X_), np.interp(v, np.linspace(0, 1, len(Y_)), Y_), 0 * u], 1), len(X_) - 1, len(Y_) - 1, 'tube'); x, y = m.P[:, 0], m.P[:, 1]; doux = lambda a, b, t: (lambda q: q * q * (3 - 2 * q))(np.clip((t - a) / (b - a), 0, 1))
    bord = np.minimum(np.min([np.abs(x - a) for a in (-37, 0, 37)], 0), np.min([np.abs(y - b) for b in (0, 110 / 3, 220 / 3, 110)], 0))   # contre les petits bois, le verre dépoli est plus sombre
    e = (.46 + .92 * np.exp(-((x + 13) / 34) ** 2 - ((y - 92) / 44) ** 2)) * (1 - .42 * doux(6, 24, x) * (1 - .5 * doux(70, 104, y))) * (1 - .30 * doux(30, 12, y)) * (1 - .22 * np.exp(-bord / 1.8))   # une lampe à gauche ; à droite et en bas, l'ombre floue d'un meuble
    lampe_(S, m.tr((250, 89, Z0 + .5)), 'porte', (250, 144, Z0 + .5), e, taille=[74, 110])
def lampe_(S, m, g, p, eclat=1, **k):
    """Ce qui brille : son rang dans la texture, et l'éclat de chaque point (1 : celui de la lampe)."""
    LAMPES.append(dict(g=g, p=arr(p)) | k); r = len(LAMPES) - 1; v = np.unique(m.F[m.M == NUM['tube']]); m.UV[v, 0] = r; m.UV[v, 1] = np.broadcast_to(eclat, len(m.P))[v]; S.mettre(m); return r
def eclairage(S):
    """Les tubes et les globes. Leur rang est dans la texture de ce qui brille : la page les allume une à une."""
    for x, z, ry in ((-310, 262, 0), (-310, 65, 0), (-310, -125, 0), (-310, -318, 0), (-101, 262, H), (-101, 20, H), (-101, -230, H), (100, 60, H), (100, -200, H), (-200, -632, 0), (62, -632, 0), (340, -600, 0)):
        lampe_(S, poser('reglette', (x, HAUT, z), ry=ry), 'tube', (x, HAUT - 7.5, z), sens='z' if ry else 'x')
    for z in (405, 266.8, 128.4, -148.4, -286.8): lampe_(S, poser('globe', (X1, 178, z), ry=-H), 'globe', (X1 - 21, 178, z))   # entre deux fenêtres, au-dessous

# ---------------------------------------------------------------- écrire : des mots partagés, chacun de plusieurs mains

MOTS = {}
def mot(S, ligne, l, h, main):
    k = (ligne, l, h, main)
    if k not in MOTS: MOTS[k] = S.texte(genre='marqueur', lignes=[ligne], l=l, h=h, main=main)
    return MOTS[k]
TRIM = ['', 'JANV–MARS', 'AVRIL–JUIN', 'JUIL–SEPT', 'OCT–DÉC']
NOIR, CRAIE = (.016, .016, .020), (.86, .84, .78)

def panneau(S, l, h, i, papier=True, gondole=.0, r=None, e=.12):
    """Un carton écrit, face à +z, centré : son recto est la case i des textes."""
    f = lambda u, v: np.stack([(u - .5) * l, (v - .5) * h, gondole * np.sin(np.pi * u) * (1 - .4 * v)], 1)
    m = ecrit(nappe(f, 3 if gondole else 1, 2 if gondole else 1, 'texte', l=1, h=1), i)
    return fusion([m, nappe(lambda u, v: f(1 - u, v) - [0, 0, e], 1, 1, 'papier')]) if papier else m

# ---------------------------------------------------------------- les marques bleues

PALE = np.array([3.9, 2.55, 1.32])   # la fiche à onglet : une notice, sans image publique
def bande_bleue(r, base, az, long, large, chute, tors, rang, bas=-1e3, n=4, dans=.8, leve=.0):
    """Un signet long. Il sort de base dans la direction az (0 : vers +x, positif : vers +z), retombe, et se tourne un peu vers qui le regarde. bas : jusqu'où il peut descendre, un nombre ou une fonction de x et z."""
    s = np.linspace(0, 1, n + 1); d = s * (long + dans) - dans; q = np.clip(d / long, 0, 1); D, W = np.array([np.cos(az), 0, np.sin(az)]), np.array([-np.sin(az), 0, np.cos(az)]); y = leve * q * long - chute * q ** 2; a = tors * q
    C = np.array(base) + D * (d * (1 - .22 * np.abs(q * chute / long)))[:, None]; C[:, 1] = np.maximum(C[:, 1] + y, bas(C[:, 0], C[:, 2]) if callable(bas) else bas); T = unit(np.gradient(C, axis=0)); V = W * np.cos(a)[:, None] + np.cross(T, W) * np.sin(a)[:, None]; b = r.uniform(-.35, .35) * (q == q[-1])
    P = np.stack([C - V * large / 2 - T * b[:, None], C + V * large / 2 + T * b[:, None]], 1); N = unit(np.cross(T, V)); N = N * np.sign(N[:, 1:2] + 1e-6); UV = np.stack(np.broadcast_arrays(np.array([0, large])[None], 3. * rang + .04 + 2.8 * s[:, None]), -1)
    return orienter(Maille(P, np.repeat(N[:, None], 2, 1), UV, quads(n, 1), 'bleu', np.array([1.05, 1.02, .98]) * r.uniform(.78, 1.16)))
def onglet_bleu(r, base, az, rang, sort=1.25, large=2.5, pente=None):
    """Une fiche dont seul l'onglet dépasse : plus pâle, coupée droit."""
    p = r.normal(0, .30) if pente is None else pente; D, W = np.array([np.cos(az), 0, np.sin(az)]), np.array([-np.sin(az), 0, np.cos(az)]); W = W * np.cos(p) + np.array([0, np.sin(p), 0]); c = np.array(base); k = .34
    P = np.array([c - D * .4 - W * large / 2, c - D * .4 + W * large / 2, c + D * sort * .72 + W * large / 2, c + D * sort + W * (large / 2 - k), c + D * sort - W * (large / 2 - k), c + D * sort * .72 - W * large / 2]); N = unit(np.cross(D, W)); N = N * np.sign(N[1] + 1e-6)
    UV = np.stack([[0, large, large, large - k, k, 0], 3. * rang + np.array([.1, .1, 1.1, 1.4, 1.4, 1.1])], 1); return orienter(Maille(P, np.tile(N, (6, 1)), UV, [[0, 1, 2], [0, 2, 5], [5, 2, 3], [5, 3, 4]], 'bleu', PALE * r.uniform(.86, 1.08)))

# ---------------------------------------------------------------- l'ordre : trois rangées d'acier, un pays chacune

NIVEAUX = [12 + 36 * k for k in range(6)]; LIBRE = 31.4; TRAVEES = (-414, -314, -214); ETUI = 34.8   # ETUI : devant le chant des tablettes
#          clé   z     pays    vers la porte                                                      vers le fond
RANGEES = [('ci', 160, CI, ['fraternite-matin', 'fraternite-hebdo', 'ivoire-dimanche'], ['le-jour', 'le-jour-plus', 'le-patriote', 'la-voie', 'notre-voie']),
           ('bf', -30, BF, ['carrefour-africain', 'sidwaya'], ['l-observateur', 'l-observateur-paalga', 'le-pays']),
           ('bj', -220, BJ, ['daho-express', 'ehuzu', 'la-nation'], [])]
# Les toiles : par lots, comme elles sont revenues de la reliure. Pas de bleu, réservé à la collection. (couleur, combien de volumes environ)
TOILES = {
    'fraternite-matin': [('#c2452f', 18), ('#2a7f6c', 26), ('#d8b521', 14), ('#7c2230', 22), ('#c96a2b', 16), ('#e3dac6', 9), ('#2f7a4a', 24)], 'fraternite-hebdo': [('#2f7a4a', 10), ('#d9cfb8', 9)], 'ivoire-dimanche': [('#c96a2b', 14)],
    'le-jour': [('#b3243f', 15), ('#8fb49a', 9), ('#b3243f', 20)], 'le-jour-plus': [('#d8b521', 21), ('#6d3f7d', 12), ('#d8b521', 30)], 'le-patriote': [('#2f7a4a', 24), ('#d98a2b', 16), ('#e3dac6', 7), ('#2f7a4a', 30), ('#7c2230', 22), ('#d98a2b', 20)],
    'la-voie': [('#7f8f3a', 21)], 'notre-voie': [('#74304f', 18), ('#c9b48a', 11), ('#74304f', 24), ('#4d6b3a', 30)],
    'carrefour-africain': [('#9a7a3a', 16), ('#7a3a2a', 14)], 'sidwaya': [('#c2452f', 20), ('#2a7f6c', 17), ('#c2452f', 12), ('#e0a92e', 24), ('#6d3f7d', 14), ('#8fb49a', 11), ('#c2452f', 26), ('#3f6b52', 30)],
    'l-observateur': [('#54603a', 21)], 'l-observateur-paalga': [('#c96a2b', 24), ('#7c2230', 19), ('#d9cfb8', 8), ('#c96a2b', 26), ('#54603a', 40)], 'le-pays': [('#2f7a4a', 22), ('#d8b521', 18), ('#b3243f', 15), ('#2f7a4a', 28), ('#a0623a', 34)],
    'daho-express': [('#6d3f7d', 30)], 'ehuzu': [('#b3243f', 80)], 'la-nation': [('#2a7f6c', 34), ('#d8b521', 16), ('#2a7f6c', 30), ('#c96a2b', 40)]}
EPAIS = {'T': (3.15, 3.80), 'A': (4.5, 5.6)}   # la collection n'en dit rien : supposé
# Sortis pour quelqu'un qui suivait une date, la Tabaski du 27 mars 1999 : le lundi 29, cinq de ces journaux la racontent, dans trois pays ; le sixième l'annonçait le 26. Un étui de carton garde leur place.
CHARIOT = {t: [(1999, 1)] for t in ('fraternite-matin', 'notre-voie', 'sidwaya', 'l-observateur-paalga', 'le-pays', 'la-nation')}
clair = lambda c: float(np.dot(c, [.21, .72, .07])); encre_ = lambda c: CRAIE if clair(c) < .26 else NOIR   # sur une toile sombre, on écrit à la craie

def sans_gouttiere(m):
    """Rangé, un volume ne montre jamais la tranche qui regarde le fond de son rayonnage : trente faces de moins, plus de mille fois."""
    m = m.copie(); g = ~((m.P[m.F][..., 2].max(1) < -13) & (m.N[m.F].mean(1)[:, 2] < -.7)); m.F, m.M = m.F[g], m.M[g]; return m
def volume_(S, r, t, an, trim, docs, i, T, teinte, main, encre, sorti=False):
    """Un volume couché, son titre au marqueur, ses signets. sorti : hors de son rayonnage, on en fait le tour. → (maille, dans son repère ; ce que la page doit en savoir)"""
    nom = f'volume-couche-{i}'
    m0 = poser(nom, k=(1, T / 3.8, 1), teinte={'toile': teinte})
    m0.U = m0.U * r.uniform(.35, 1.0)
    dx, h0, pe = float(np.clip(r.normal(0, .3), -.6, .6)), r.uniform(.10, .17), r.normal(0, .003)
    if not sorti:
        # Deux dos façonnés sur la même forme ne sont pas découpés au même endroit du rouleau.
        # Réutiliser les écarts du lettrage pour ne déplacer ni les volumes suivants, ni les signets.
        m0.UV += (dx * 12, pe * 1200)
        # Au bord du dos la toile se replie sous les plats. Le creux reste sombre, les épaules
        # frottées par le volume voisin s'éclaircissent. Le texte a sa propre surface.
        _, y, z = m0.P.T
        pli = np.minimum(y, T - y) / T
        dos = (z > 13) & (np.abs(m0.N[:, 0]) < .65)
        ton = np.interp(pli[dos], [0, .045, .095, .18, .5], [.55, .66, .88, 1.12, 1])
        m0.T[dos] *= ton[:, None]
    q = [m0 if sorti else sans_gouttiere(m0)]
    def ecrire(l, x0, x1, *, a=0): m = ecrit(sur_dos(nom, x0 + dx, x1 + dx, h0 + a, 1 - h0 + a, penche=pe), l); m.P[:, 1] *= T / 3.8; return m.teinter(encre)
    if UNITE[t] == 'A': q += [ecrire(mot(S, NOM[t].upper(), 25, 2.5, main), -19.2, 5.8), ecrire(mot(S, str(an), 7, 2.5, main), 11.5, 18.5)]
    else: q += [ecrire(mot(S, NOM[t].upper(), 23, 2.5, main), -19.2, 3.4), ecrire(mot(S, TRIM[trim], 8.4, 2.5, main), 4.2, 12.4), ecrire(mot(S, str(an), 5.6, 2.5, main % 2), 13.0, 18.6)]
    n = len(docs); devant = np.sort(r.permutation(n)[:5]); zs = np.where(np.isin(np.arange(n), devant), r.uniform(6.5, 13.2, n), r.uniform(-12.6, 6, n))   # quelques-uns près du dos, tournés vers qui regarde le rayonnage ; les autres se voient quand on tire le volume
    for j, (_, u, image) in enumerate(docs):
        y = T - .40 - u * (T - .8); base = (20.7, y, float(zs[j])); d = zs[j] > 6
        q.append(bande_bleue(r, base, r.uniform(.62, 1.18) if d else r.uniform(.05, .6), 2.3 + 3.7 * r.beta(1.4, 1.9) if d else 1.3 + 2.3 * r.beta(1.4, 1.7), r.uniform(1.2, 1.7), r.uniform(.4, 1.3), r.uniform(.75, 1.35) if d else r.uniform(.1, .7), j, n=4 if d else 3) if image else onglet_bleu(r, base, r.uniform(.25, .95) if d else r.uniform(-.05, .3), j, r.uniform(1.7, 2.5) if d else 1.2, 2.5))
    return fusion(q)

def ranger(S, face, titres, vol, r, cle, nb=36, serre=1.0, debut=0):
    """Remplit une face, travée par travée, du haut vers le bas et de gauche à droite, à partir de la pile debut. → { titre : [(travée, tablette, x0, x1)] }"""
    pile, places, h, avant = debut - 1, {}, 0.0, None; sortis = []
    for t in titres:
        toiles = [c for c, n in TOILES[t] for _ in range(n)]; mains = [int(x) for x in r.integers(0, 3, len(TOILES[t]))]; lot = [k for k, (c, n) in enumerate(TOILES[t]) for _ in range(n)]; g = r.uniform(.9, 1.1); plein = 0
        for j, (an, trim, docs) in enumerate(vol[t]):
            T = round(float(r.uniform(*EPAIS[UNITE[t]])) * serre, 2)
            if avant != t or h + T > plein: pile += 1; h = 0.0; plein = LIBRE - r.uniform(0, 2.6 if serre == 1 else 1.0); avant = t; biais = r.normal(0, .012); recul = r.normal(0, .5)
            assert pile < nb, f'{cle} : plus de place pour {t} {an}'
            b, k, c = pile // 12, 5 - pile % 12 // 2, pile % 2; R = face[b]; k0 = min(j, len(toiles) - 1); teinte = np.array(toile(toiles[k0]))
            if r.random() < .035: teinte = np.array(toile(['#e3dac6', '#b3243f', '#8fb49a', '#6b5a48', '#d8b521'][r.integers(5)]))   # celui qu'on a refait relier
            teinte = teinte * r.uniform(.84, 1.12) * g
            x = (-26.0, 23.4)[c] + r.normal(0, .35); z = 17.3 + recul + r.normal(0, .35) + (r.uniform(2.0, 5.5) if r.random() < .03 else 0); ry = biais + r.normal(0, .010) + (r.choice([-1, 1]) * r.uniform(.04, .09) if r.random() < .04 else 0)
            y = NIVEAUX[k] + h - .35 * (1 - (x / 50) ** 2)
            if (an, trim) in CHARIOT.get(t, []):   # sorti : un étui de carton dit où il est
                sortis.append((t, an, trim, docs, T, toiles[k0])); S.mettre(R.m(fusion([gestes.sortir(T), ecrit(gestes.devant(T, 27), mot(S, f'{TRIM[trim]} {an} → CHARIOT', 27, 2.5, mains[lot[k0]])).teinter(NOIR)]).tr((x, y, 17.4), ry=biais)))
                A_, B_ = R.pt(x - 20, y - .2, 2), R.pt(x + 20, y + T + .2, 38); zone('chariot', (A_[0], B_[0]), (A_[1], B_[1]), (A_[2], B_[2])); h += T + .06; places.setdefault(t, []).append((b, k, c, an)); continue
            p = R.pt(x, y, z); tour = R.ry + ry; f = f'volume-{t}-{an}' + (f'-t{trim}' if UNITE[t] == 'T' else ''); ou = f'{cle}{b + 1}'
            n = S.objet(g='volume', k=f, T=T, genre='toile', teinte=arr(teinte, 4), p=arr(p, 2), ry=round(float(tour), 4), a=ou, signets=[f'iwac-article-{q[0]:07d}' for q in docs])
            S.mettre(volume_(S, r, t, an, trim, docs, int(r.integers(1, 9)), T, teinte, mains[lot[k0]], encre_(teinte)).tr(p, ry=tour), n)
            if not docs: S.notes.append(dict(quoi='vide', titre=t, an=an, p=arr(R.pt(x, y + T / 2, 33), 1), r=2.4) | ({'trim': trim} if trim else {}))
            h += T + .06; places.setdefault(t, []).append((b, k, c, an))
    return places, sortis, pile + 1

def carte(S, R, x, y, l, h, lignes, papier='#ece7da', z=34.75, rz=0.0, **k): S.mettre(R.m(panneau(S, l, h, S.texte(genre='bout', lignes=lignes, l=l, h=h, papier=papier, **k)).tr((x, y, z), rz=rz)))

def rangees(S, vol):
    sortis = []
    for (cle, zc, pays, devant, derriere), g in zip(RANGEES, range(3)):
        r = hasard(1, g)
        for b, x in enumerate(TRAVEES): S.mettre(poser(f'travee-{(b + g) % 3 + 1}', (x, 0, zc), k=(1, 1, -1 if g == 1 else 1)))
        S.mettre(poser('travee-montant', (-164, 0, zc))); S.mettre(poser('travee-joue', (-160.6, 0, zc), ry=H))
        for s, titres in ((1, devant), (-1, derriere)):
            face = [Repere(x, zc, 0 if s > 0 else np.pi) for x in (TRAVEES if s > 0 else TRAVEES[::-1])]; c = f'{cle}-{"d" if s > 0 else "r"}'
            if not titres: continue
            for b, R in enumerate(face):   # d'où l'on regarde une travée : adossé à la rangée d'en face
                loin = 150 if (cle, s) == ('ci', 1) else 88; dx = 40 if R.pt(0, 0, 0)[0] < -400 else -8 if R.pt(0, 0, 0)[0] > -230 else 0; dx *= 1 if s > 0 else -1; arret(f'{c}{b + 1}', R.pt(dx, 141, 35 + loin), R.pt(dx * (1.7 if abs(dx) > 30 else 1), 112, 20), 58 if loin > 130 else 78)
            ou, so, n = ranger(S, face, titres, vol, r, c, serre={'ci-r': .90, 'bj-d': .94, 'bf-d': .97}.get(c, 1.0), debut=12 if c in ('bf-d', 'bj-d') else 0); sortis += so; print(f'  {c} : {n} piles sur 36')   # au Burkina et au Bénin, ce qui attend est contre le mur : de l'allée, on voit d'abord l'ordre
            for t, l in ou.items():
                ans = {}
                for b, k, col, an in l: ans.setdefault(b, []).append((k, col, an))
                for b, q in ans.items():
                    ks = [k for k, _, _ in q]; a, z = min(q, key=lambda v: (-v[0], v[1])), max(q, key=lambda v: (-v[0], v[1])); R = face[b]
                    # le meuble que l'on désigne : trois rectangles au plus, puisque le titre peut commencer et finir au milieu d'une tablette
                    for k in range(min(ks), max(ks) + 1):
                        cs = [col for k_, col, _ in q if k_ == k]
                        if cs: A_, B_ = R.pt(-49 if 0 in cs else 0, NIVEAUX[k] - 3.4, 2), R.pt(49 if 1 in cs else 0, NIVEAUX[k] + 32.5, 38); zone(f'titre-{t}', (A_[0], B_[0]), (A_[1], B_[1]), (A_[2], B_[2]), f'{c}{b + 1}')
                    # une fiche glissée dans l'étui, sur le chant de la tablette où commence cette suite : elle ne cache aucun volume
                    d, f = min(v[2] for v in q), max(v[2] for v in q); ans_ = f'{d}–{f}' if d != f else str(d); carte(S, R, (-26 if a[1] == 0 else 23.4) + r.normal(0, 1.2), NIVEAUX[a[0]] - 1.7, 22, 3.6, *(([NOM[t].upper(), ans_],) if t in LOGO else ([f'{NOM[t].upper()}  {ans_}'],)), z=ETUI, rz=r.normal(0, .005), **({'logo': LOGO[t]} if t in LOGO else {}))
    # en tête de rangée, le carton imprimé : le pays, puis chaque face
    for (cle, zc, pays, devant, derriere) in RANGEES:
        ans = lambda t: f'{vol[t][0][0]}–{vol[t][-1][0]}'; l = [{CI: 'Côte d’Ivoire', BF: 'Burkina Faso', BJ: 'Bénin'}[pays], '']
        for t in devant + derriere: l += [NOM[t], ans(t)]
        S.mettre(panneau(S, 29, 46, S.texte(genre='pancarte', lignes=l, l=29, h=46, part=len(devant))).tr((0, 153, 2.3)).tr((-160.6, 0, zc), ry=H))
    for x in (-452, -190): S.mettre(boite(4, .7, 500, .15, 60, 'metal', 'z', couleur('#8a8d8c')).tr((x, .35, -30)))   # les rails
    return sortis

# ---------------------------------------------------------------- ce qui attend, dans l'ordre : à relier, à classer

LARGE = dict(a=42.5, u=42.5, k=43, f=30, l=30, x=30.5, r=46, c=44)
def garnir(S, r, R, k, mots, ages=(.3, .98)):
    """Une tablette de ce qui attend, de gauche à droite : chaque lettre est un geste (../kit), un point est un vide. Rend le milieu de chacun, et jusqu'où il avance."""
    D, T = Repere(R.o[0], R.o[2], R.ry, NIVEAUX[k] + .05), Tas(112, 60, planche=(-49.4, 49.4, 1.5, 34.4), z=18); g = mots.replace('.', '')
    vides = np.array([r.uniform(.5, 1.5) + 3 * len(v) for v in re.split('[^.]', mots)]); vides *= (97.6 - sum(LARGE[m] for m in g)) / vides.sum(); x, places = -48.8, []
    for m, vide in zip(g, vides):
        x += vide; c = x + LARGE[m] / 2; x += LARGE[m]; age = r.uniform(*ages); a = r.normal(0, .03); q = []
        if m == 'a': q.append(pile_a_plat(r, T, r.uniform(12, 29), c, 19 + r.normal(0, .5), H + a, age=age, finesse=1, tour=.03, e=(.7, 1.6)))
        if m == 'u':   # des volumes que l'on n'a pas encore reliés : un trimestre, puis un autre, et un kraft pris dessous
            for v in range(int(r.integers(3, 6))):
                if v == 1 and r.random() < .75: q.append(poser(f'kraft-langue-{int(r.integers(1, 4))}', (c + r.normal(0, 6), T.haut(c, 30) - .1, 34.0), ry=r.normal(0, .05)))
                q.append(pile_a_plat(r, T, r.uniform(3.6, 5.6), c + r.normal(0, .4), 19.2 + r.normal(0, .4), H + r.normal(0, .012), age=age, finesse=1, paquet=(9, 10), depasse=.05, e=(.9, 1.7)))
        if m == 'k': q.append(gestes.couvrir_de_kraft(r, pile_a_plat(r, T, r.uniform(13, 24), c, 18.6, H + a, age=age, finesse=1, rendre=True, e=(.7, 1.6)), T))
        if m == 'f': q.append(pile(r, T, r.uniform(9, 29), c, 22.8 + r.normal(0, .5), a + np.pi * (r.random() < .2), age=age, finesse=1, sort=.09))
        if m == 'x': q.append(gestes.croiser(r, T, r.uniform(13, 27), c, 18.8, a, age, finesse=1))
        if m == 'l':
            libre = r.uniform(17, 31)
            while (h := min(r.uniform(11, 16.5), libre - T.haut(c, 22.6))) > 8: q.append(liasse(r, T, h, c + r.normal(0, .8), 22.6 + r.normal(0, .5), a + r.normal(0, .03) + np.pi * (r.random() < .15), age=age, finesse=1, tete=.5))
        if m == 'r': q.append(gestes.rouler(r, 13, 44, age, (29,)).tr((c, 0, 18)))
        if m == 'c': n = int(r.choice([1, 3])); q.append(poser(f'carton-ferme-{n}', (c, .1, 17.6), ry=r.normal(0, .03)))
        q = fusion(q); S.mettre(D.m(q)); places.append((c, float(q.P[np.abs(q.P[:, 0] - c) < 8, 2].max()), float(q.P[:, 1].max())))
    return places

def au_dessus(S):
    """Sur les rangées, du côté du mur : ce qu'on y a mis faute de place. De l'allée, le haut reste net."""
    r = hasard(15); D, T = zip(*[(Repere(-314, z, 0, 232.2), Tas(312, 90, planche=(-150, 150, -34.4, 34.4))) for z in (160, -30, -220)]); carton = lambda i, f, x, z, a: S.mettre(D[i].m(poser(f'carton-ferme-{f}', (x, 0, z), ry=a))); paquets = lambda i, x, z, a, *h: S.mettre(D[i].m(fusion([liasse(r, T[i], h_, x + r.normal(0, 1), z + r.normal(0, .8), a + r.normal(0, .06), age=age, finesse=1) for h_ in h for age in [r.uniform(.4, .95)]])))
    carton(0, 1, -130, -6, .1); paquets(1, -132, -6, H, 14, 16); paquets(1, -97, 6, H + .1, 15); carton(1, 2, -50, -8, .05); carton(2, 3, -134, -6, .1); carton(2, 2, -91, 6, .02); S.mettre(D[2].m(pile_a_plat(r, T[2], 15, -38, -6, H + .1, age=.8, finesse=1))); paquets(2, 2, 10, .2, 13, 15)

def a_relier(S, r):
    """Contre le mur. Burkina Faso : la relieuse n'a pas suivi. Bénin : une travée de registres et, au dos, ce que personne n'a relié."""
    R = Repere(TRAVEES[0], -30); ou = {k: garnir(S, r, R, k, mots, (.08, .4) if k in (3, 4) else (.3, .9)) for k, mots in zip(range(5, -1, -1), ('l.a', 'lll', 'lfl', 'uu', 'k.a', 'c.l'))}
    for k, i, y, lignes in ((4, 0, 9, ['SIDWAYA', '2021–', 'À RELIER']), (3, 2, 5, ['LE PAYS', '2020']), (3, 0, 11, ['L’OBS. PAALGA', '2020–21'])): x, z, _ = ou[k][i]; carte(S, R, x, NIVEAUX[k] + y, 15, 9, lignes, '#c9a878', z + .3, r.normal(0, .05))
    # les registres : une tablette de la même toile, une d'où l'on en a pris un, et les autres
    R = Repere(TRAVEES[0], -220)
    for k, q in ((5, gestes.ranger(r, 92, .86)), (4, fusion([gestes.serie(r, 54, '#7c2230', .86).tr((-19, 0, 0)), gestes.pencher(r, 36, 12, .86).tr((28, 0, 0))])), (3, fusion([gestes.ranger(r, 58, .86, .04).tr((-17, 0, 0)), gestes.coucher(r, 4, 33).tr((29, 0, 0))])), (2, gestes.ranger(r, 92, .86, .16))): S.mettre(R.m(q.tr((0, NIVEAUX[k] + .1, 20))))
    for k, mots in ((1, 'cl'), (0, 'a.f')): garnir(S, r, R, k, mots)
    # au dos du Bénin : des piles ordinaires, quelques paquets, des volumes que l'on n'a jamais reliés
    for x, l in zip(TRAVEES[::-1], (('a.f', 'lfl', 'xa', 'k.', 'fff', 'c.a'), ('la', 'f.k', 'uu', 'fxf', 'r.a', 'l.c'), ('kf', 'au', 'l.l', 'xfl', 'af', 'c.f'))):
        for k, mots in zip(range(5, -1, -1), l): garnir(S, r, Repere(x, -220, np.pi), k, mots)

# ---------------------------------------------------------------- les périodiques islamiques : un meuble bas, une façade par titre, toutes de la même largeur

FACADE = 24.0; MEUBLE_X, MEUBLE_Z = -8.0, 200.0   # le meuble tourne le dos aux rangées et regarde la table : de la porte, on voit toutes ses couvertures, et on lit les titres de gauche à droite
ORDRE = ['islam-info', 'al-azan', 'plume-libre', 'al-minbar', 'alif', 'ajmci-infos', 'al-muwassat-info', 'allahou-akbar', 'bulletin-du-cni', 'les-echos-de-l-aeemci',
         'an-nasr-vendredi', 'an-nasr-trimestriel', 'l-appel', 'la-preuve', 'le-vrai-visage-de-l-islam', 'le-cerfiste', 'al-mawadda', 'l-autre-regard', 'islam-hebdo', 'assalam', 'al-maoulid-info', 'al-maoulid-magazine', 'al-maoulid-magazine-arabe']

def poser_une(r, rang, l, h, journal_, pied, a, publique=True, dos=.30):
    """Un numéro appuyé à un support incliné (a : depuis l'horizontale), sa couverture vers qui passe ; derrière lui, un onglet bleu dépasse : un numéro entier est là. pied : le milieu de son bord du bas. → (maille, milieu de la page)"""
    u, v = np.array([0, np.sin(a), -np.cos(a)]), np.array([0, np.cos(a), np.sin(a)]); large = l > 22.6; e = .35 if journal_ else .45; x0 = r.normal(0, .35 if not large else .15); rz = r.normal(0, .012); nu, nv = 5, 8
    U, W = np.meshgrid(np.linspace(-.5, .5, nu + 1), np.linspace(1, 0, nv + 1), indexing='ij'); w = onde(r, .10, 12); plan = lambda X, Y: (X * np.cos(rz) - Y * np.sin(rz) + x0, X * np.sin(rz) + Y * np.cos(rz) + abs(np.sin(rz)) * l / 2 + 1.2)
    lieu = lambda X, Y, ec: np.asarray(pied, float) + X[..., None] * np.array([1, 0, 0]) + Y[..., None] * u + ec[..., None] * v
    ec = dos + e / 2 + r.uniform(.4, 1.0) * np.clip((W - .55) / .45, 0, 1) ** 2 + .5 * np.clip((np.abs(U) - .3) / .2, 0, 1) ** 2 * (r.random() < .5) + (1.6 if r.random() < .35 else 0) * np.clip(1 - np.hypot((.5 - U) * l, (1 - W) * h) / 8, 0, 1) ** 1.5
    X, Y = plan(U * l, W * h); P = lieu(X, Y, ec + np.abs(w(np.stack([X, Y, 0 * X], -1)))); N = unit(np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0)))
    if (N @ v).mean() < 0: N = -N
    m = coque(P, N, l, h, e, 'couverture'); m.nu, m.nv, m.ep = nu + 1, nv + 1, e; m = une(m, rang); g, c = 3.4, .45; x_ = l / 2 - 3.4 + r.normal(0, .5)
    o = np.array([(-g / 2, -2.6), (g / 2, -2.6), (g / 2, 1.5), (g / 2 - c, 1.9), (c - g / 2, 1.9), (-g / 2, 1.5)]); X, Y = plan(x_ + o[:, 0], h + o[:, 1])
    onglet = orienter(Maille(lieu(X, Y, np.full(6, dos * .55)), np.tile(v, (6, 1)), np.stack([o[:, 0] + g / 2, [.1, .1, 1.1, 1.4, 1.4, 1.1]], 1), [[0, 1, 2], [0, 2, 5], [5, 2, 3], [5, 3, 4]], 'bleu', (1.1, 1.05, 1) if publique else PALE))
    return fusion([m, onglet]), P.mean((0, 1))

MONTREE = {'le-vrai-visage-de-l-islam': 184, 'l-autre-regard': 180}   # le numéro à montrer, quand le premier de la bonne forme n'est pas le mieux numérisé (ici, une page au milieu d'une feuille blanche)
HAUT_MEUBLE = 121.7
def intercalaire(r, i): return boite(6.5, .09, 3.0, 0, 30, 'bleu', 'x', (1.25, 1.12, 1.0)).tr(((i % 3 - 1) * 6.6 + r.normal(0, .5), .05, r.normal(0, .15)))
def periodiques(S, num):
    r = hasard(3); n = len(ORDRE); case = cases_des_disques()[1] + 1; montres = {v[1] for v in VITRINE}; T_ = {i: (l, h, j) for i, _, _, l, h, j in PERIODIQUES}; z = MEUBLE_Z
    for f, q in (('periodiques-4', 4), ('periodiques-4-1', 4), ('periodiques-4', 4), ('periodiques-3', 3), ('periodiques-4-1', 4), ('periodiques-4', 4)): S.mettre(poser(f, (MEUBLE_X, 0, z - q * 12), ry=H, teinte=bois('meuble'), usure=.75)); z -= q * FACADE
    a = np.radians(60)
    for k, t in enumerate(ORDRE):
        R = Repere(MEUBLE_X, MEUBLE_Z - (k + .5) * FACADE, H); l, h, journal_ = T_[t]; lot = num['titres'][t]; vus = [q for q in lot if q[7]] or lot; q0 = next((q for q in vus if q[1] == MONTREE.get(t)), None) or next((q for q in vus if len(q) < 11), vus[0]); h = q0[10] if len(q0) > 10 else h; [q.__setitem__(8, -1) for q in lot]; q0[8] = k
        # au-dessus de sa pile, le plus récent des autres, avec sa vraie couverture. Un titre dont aucune n'est publique garde un papier imprimé, en hachures
        q1 = next((q for q in sorted(lot, key=lambda q: q[2], reverse=True) if q[7] and q[1] not in montres | {q0[1]} and abs((q[10] if len(q) > 10 else T_[t][1]) / T_[t][1] - 1) < .06), None)
        if q1: q1[8] = case; case += 1; sa = (q1[8], (q1[10] if len(q1) > 10 else T_[t][1]) / l, l > 22.6)
        # la couverture du premier numéro qui a la forme de son titre, appuyée au pupitre. Un journal est plus large que sa façade : il repose sur les baguettes
        m, c = poser_une(r, k, l, h, journal_, (0, 78.4, 28.), a, q0[7], 1.15 if l > 22.6 else .30); S.mettre(R.m(m), S.objet(g='numero', k=f'iwac-issue-{q0[1]:07d}', n=str(q0[3]), p=arr(R.pt(*c), 2), ry=round(H, 3), rx=round(-(H - a), 4)))
        # sous la couverture, tous les autres numéros ; un titre qui n'en a qu'un laisse sa case vide. S'il y en a peu, on les a posés un par un, et on peut les compter ; sinon, une épaisseur par année. Un intercalaire bleu entre deux années
        ans, autres = {}, sorted((q for q in lot if q is not q0 and q[1] not in montres), key=lambda q: q[2]); [ans.setdefault(int(q[2][:4]), []).append(q) for q in autres]; lp, pp = (21, 29.7) if l < 22 else (20.5, 29.5); etages = [[10.0, 31.2], [43.35, 30.8]]; niv, y, i_ = 1, 0.0, 0; ep = lambda q: .022 * max(2, np.ceil(q[4] / 4)) * (1.5 if journal_ else 1.0)
        if not autres: pass
        elif len(autres) <= 40:
            e_, pas = [max(.17, 1.5 * ep(q)) for q in autres], min(.55, 7 / len(autres)); S.mettre(R.m(gestes.empiler(r, e_, lp, pp, pas, age=vieux(max(ans)), une=q1 and sa).tr((r.normal(0, .25), etages[1][0], 27.4)))); j = 0
            for an, liste in sorted(ans.items())[:-1]: j += len(liste); S.mettre(R.m(intercalaire(r, i_).tr((0, etages[1][0] + sum(e_[:j]) - .04, 27.0 - pas * j)))); i_ += 1
        else:
            piles = [(Tas(28, 40, z=12), []) for _ in etages]; reste = []
            for an, liste in sorted(ans.items()):
                e_ = max(.35, sum(ep(q) for q in liste))
                while e_ > .02:
                    T, o = piles[niv]; libre = etages[niv][1]; y = T.haut(0, 13)
                    if y > libre - .8 and niv == 1: niv = 0; continue
                    if y > libre - .8: reste.append((an, e_)); break
                    e = min(e_, r.uniform(.7, 1.7), libre - .1 - y); e_ -= e; w = Pose(r, 'plat', lp, pp, e, 1, 0, .05, .14, vieux(an), points=(np.array([-.5, -.2, .2, .5]) * lp, np.array([-.5, .1, .5]) * pp)); o.append(w.poser(T, r.normal(0, .28), 27.5 - pp / 2 + r.normal(0, .3), r.normal(0, .012), 2400))
                if T.haut(0, 13) < libre - .2 and not reste: S.mettre(R.m(intercalaire(r, i_).tr((0, etages[niv][0] + T.haut(0, 13), 27.2)))); i_ += 1
            if q1 and not reste and piles[niv][1]: piles[niv][1][-1].montrer(*sa)
            for (y0, _), (_, o) in zip(etages, piles):
                if o: S.mettre(R.m(mailler(o, marge=1.4).tr((0, y0, 0))))
            if reste:   # ce qui n'entrait plus : au-dessus, les années les plus récentes, pliées en deux, comme des journaux
                D, T, a_ = Repere(MEUBLE_X, R.o[2], H, HAUT_MEUBLE), Tas(46, 44, planche=(-23, 23, -31.6, 5.6), z=-13), r.normal(0, .03)
                for an, e_ in reste:
                    while e_ > .05:
                        e = min(e_ + .12, r.uniform(.75, 1.25)); e_ -= e; o_ = Pose(r, 'plie', 29, 20.5, e, 2, .42, .09, .4, vieux(an), 1.05).poser(T, 1.2 + r.normal(0, .5), -11.6 + r.normal(0, .5), a_ + r.normal(0, .02))
                        if q1 and an == reste[-1][0] and e_ <= .05: o_.montrer(*sa[:2])
                        S.mettre(D.m(o_.maille()))
                    S.mettre(D.m(intercalaire(r, i_).tr((4, T.haut(4, -4), -2.6)))); i_ += 1
                y = T.sommet(); zone(t_cle(t), (MEUBLE_X - 28, MEUBLE_X + 4), (HAUT_MEUBLE, HAUT_MEUBLE + y), (R.o[2] - 15, R.o[2] + 15)); print(f'  {t} : {len(reste)} années au-dessus du meuble, {y:.0f} cm')
        # ce que dit le meuble : le titre, les années
        d, f_ = min(q[2][:4] for q in lot), max(q[2][:4] for q in lot); S.mettre(R.m(panneau(S, 19, 3.6, S.texte(genre='etiquette', lignes=[NOM[t].replace(' (arabe)', ''), f'{d}–{f_}' if d != f_ else d], l=19, h=3.6)).tr((0, 77.6, 32.35))))
        c0 = R.pt(0, 0, 0)[2]; c1 = float(np.clip(c0, MEUBLE_Z - n * FACADE + 52, MEUBLE_Z - 52)); arret(f'pupitre-{t}', (MEUBLE_X + 128, 137, (c0 + c1) / 2), (MEUBLE_X + 8, 84, c1), 47); zone(t_cle(t), (MEUBLE_X - 18, MEUBLE_X + 34), (8, 121.4), (c0 - 11.9, c0 + 11.9))
    l = ['Périodiques islamiques', '']   # en bout de meuble, tourné vers la porte : comme en tête de rangée
    for p, n in ((CI, 'Côte d’Ivoire'), (BF, 'Burkina Faso'), (BJ, 'Bénin'), (NE, 'Niger')): q = [i for i, _, y, *_ in PERIODIQUES if y == p and not i.endswith('-arabe')]; l += [n, f'{len(q)} titres' if len(q) > 1 else f'{len(q)} titre']
    S.mettre(panneau(S, 28, 21, S.texte(genre='pancarte', lignes=l, l=28, h=21)).tr((MEUBLE_X - 15.6, 108, MEUBLE_Z + .5)))
    return z
# Au bout du meuble, face à la porte : un numéro par pays. Leur une ne porte pas d'abord sur la religion : des accidents de la route, une inondation, la vie des étudiants, un anniversaire. (titre, numéro, étage, x)
VITRINE = [('al-maoulid-magazine', 197, 1, -15.4), ('islam-info', 1094, 1, 11.6), ('la-preuve', 23, 0, -13.0), ('assalam', 508, 0, 12.6)]
def vitrine(S, num):
    r = hasard(13); T_ = {i: (l, h, j) for i, _, _, l, h, j in PERIODIQUES}; R = Repere(MEUBLE_X, MEUBLE_Z + .2, 0, 3.0); S.mettre(R.m(poser('presentoir', teinte=bois('meuble')))); a = np.radians(86)
    for k, (t, i, etage, x) in enumerate(VITRINE):
        q = next(q for q in num['titres'][t] if q[1] == i); assert q[7] and q[8] < 0, (t, i); q[8] = len(ORDRE) + k; l, h, j = T_[t]; h = q[10] if len(q) > 10 else h
        m, c = poser_une(r, q[8], l, h, False, (x, (3.2, 36.2)[etage] - 1.15, 3.1), a); S.mettre(R.m(m), S.objet(g='numero', k=f'iwac-issue-{i:07d}', n=str(q[3]), coin='vitrine', p=arr(R.pt(*c), 2), ry=0.0, rx=round(-(H - a), 4)))
    zone('vitrine', (MEUBLE_X - 30, MEUBLE_X + 30), (0, 79), (MEUBLE_Z, MEUBLE_Z + 9))
t_cle = lambda t: t   # la clé d'un périodique est son identifiant
def cases_des_disques():
    """La case de la pochette de chaque enregistrement dans la planche des couvertures, après celles des périodiques ; et celle de la pochette nue, pour ceux dont la photographie n'est pas en ligne."""
    P = json.load(open(os.path.join(MONTAGE, 'pochettes.json'), encoding='utf-8')); n = len(ORDRE) + len(VITRINE); ids = [int(i) for i in sorted(P, key=int)]; return {i: n + k for k, i in enumerate(ids)}, n + len(ids)

# ---------------------------------------------------------------- le désordre : les petits titres

def exemplaires(vr):
    """Tous les numéros en vrac : [(titre, date, [(n, image)…])]."""
    return [(t, d, docs) for t, l in vr.items() for d, docs in l]
def vieux(d): return float(np.clip((2026 - int(str(d)[:4])) / 50, .05, 1))   # l'âge du papier : celui de 1974 est brun, celui de 2023 encore blanc
def vers(ry, *ou):
    """Les bords d'un journal tourné de ry qui regardent de ce côté : (0, 1), devant. D'abord celui qui fait face à la première direction ; à égalité, les feuilles plutôt que le pli, où un signet passe dessous."""
    face = lambda a, x, z: np.cos(a - ry - np.arctan2(z, x)); l = [(b, a) for b, a in ((3, -H), (0, 0), (2, np.pi), (1, H)) if any(face(a, *q) > .6 for q in ou)]; return [b for b, a in sorted(l, key=lambda w: .3 * (w[0] == 1) - face(w[1], *ou[0]))]

UNES = []; TETES = {}   # une case par coupure numérisée, puis une par titre : le haut de sa première page, au vrai logo
def numero(S, r, ex, cle, rang, R, tas, x, z, ry, cotes, finesse=2, leve=0.0, raide=1500.0, net=False, tient=None, repos=None):
    """Un journal de la collection, plié en deux, posé pour de vrai sur ce qu'il y a dessous. x, z, ry : dans le repère R, où tas a été relevé. cotes : de quels bords peuvent sortir ses signets (Pose.au_bord). tient : ce qui le redresse, s'il n'est pas à plat.
    Celui dont la page est numérisée la montre ; les autres montrent le haut de leur première page : le logo, puis des hachures. Son papier a l'âge de sa date."""
    t, d, docs = ex; image = any(q[1] for q in docs); o = dict(g='journal', k=f'iwac-article-{docs[0][0]:07d}', tas=cle, rang=rang, titre=NOM[t], date=d)
    if image: o['une'] = len(UNES); UNES.append(o['k'])
    else: o['une'] = NUMERISEES + TETES.setdefault(NOM[t], len(TETES)); o['tete'] = True
    q = Pose(r, 'plie', 29 * r.uniform(.99, 1.008), 20.5 * r.uniform(.985, 1.012), r.uniform(.75, 1.15), finesse, .42, .09, r.uniform(.35, .95) if repos is None else repos, vieux(d), r.uniform(.9, 1.15), leve=leve, mat='une'); q.rang = o['une']; avant = tas.H.copy(); q.poser(tas, x, z, ry, raide, net=net); p = R.pt(q.x, 0, q.z); o['pose'] = [round(float(p[0]), 2), round(float(p[2]), 2), round(float(R.ry + q.ry), 3)]
    def sol(x, z): apres, tas.H = tas.H, avant; y = tas.lire(x, z) + .08; tas.H = apres; return y   # un signet ne passe pas au travers de ce qui est dessous
    m, n = [q.maille()], len(docs); places = r.permutation(n); part = (.5 + .618034 * (rang + 3 * len(cle))) % 1; loin = np.array([1.2, 2.6, 4.2])
    def grimpe(b, t): base, az = q.au_bord(b, t); return float(np.max(sol(base[0] + loin * np.cos(az), base[2] + loin * np.sin(az)))) - base[1]   # de combien ce qu'il y a dehors dépasse : contre une pile plus haute, un signet monterait le long d'elle
    for j, (_, im) in enumerate(docs):
        # chaque document a sa part du bord, et sa place y change d'un numéro à l'autre : une file de signets au milieu ne dirait rien
        ou_ = [(b, (((places[j] + (part + .382 * k) % 1) / n) * 2 - 1) * (11.2 if b in (1, 3) else 7.2)) for i in range(len(cotes)) for b in [cotes[(j + i) % len(cotes)]] for k in range(4)]; b, t = ou_[0] if tient else next((o_ for o_ in ou_ if grimpe(*o_) < -.12), None) or min(ou_, key=lambda o_: grimpe(*o_))
        base, az = q.au_bord(b, t); az += r.normal(0, .22); long = 2.5 + 5.0 * r.beta(1.7, 2.1)
        m.append(bande_bleue(r, base, az, long, r.uniform(1.7, 2.3), long * r.uniform(.15, .42), r.uniform(-.5, .5), j, -1e3 if tient else sol) if im else onglet_bleu(r, base, az, j, r.uniform(1.6, 2.3), 2.9, r.normal(0, .12)))
    m = fusion(m); S.mettre(R.m(tient(m) if tient else m), S.objet(**o)); return o['k']

# Ce que contient chaque case, de haut en bas : le geste de qui l'a remplie (voir remplir). N : les numéros de la collection. Beaucoup de journaux pliés en quatre et tassés, comme sur les photographies : c'est ce qui fait voir le reste.
CASES = ['RSSS.MpMM.CRMR',
         'pNqNC!DMNMRqNp',
         'NqMNGNMMqMMNpR',
         'CpNBMMNpNMNRqG',
         'MMRqLMqMMMpCRM',
         'pRMRpMM.MMqR.p']
def remplir(r, g, k=3):
    """Une case de 31 × 34,6 cm : son plancher est à y = 0, son bord à z = 16,4. Chaque lettre est un geste (../kit/gestes.py). k : son rang, depuis le bas."""
    T = gestes.tablette(31, 16.4, 16.4, True); age = float(np.clip(r.beta(2.0, 2.0), .06, .96)); dos = r.choice([0, np.pi], p=[.7, .3])
    if g in 'RSPCG': return {'R': lambda: gestes.ranger(r, 31, r.uniform(.86, .94), .07), 'S': lambda: gestes.serie(r, 31), 'P': lambda: gestes.pencher(r, 31), 'C': lambda: gestes.coucher(r, int(r.integers(3, 6))), 'G': lambda: fusion([gestes.ranger(r, 25.5, .92, 0).tr((-2.7, 0, 0)), gestes.glisser(r, 13.4, .03, age)])}[g]().tr((0, 0, 1.2))
    if g == 'D': return gestes.deborder(r, T, 32.5, 5.2, age)
    if g == 'B': return gestes.forcer(r, T, r.uniform(13, 18), 4.6, age)
    if g == 'L': return fusion([liasse(r, T, r.uniform(11, 14), r.normal(0, .3), 4.8, dos * k + r.normal(0, .02), age=age, finesse=1) for k in (0, 1)])
    if g == 'M': return boucles(r, 31, 34.4, age=age, finesse=1, arc=4, vide=r.choice([.04, .06, .12, .4]), e=(1.1, 2.15), sort=.14, nappe=.75 if k < 2 else .22).tr((0, 0, 15.3))
    if g == 'p': return pile(r, T, r.uniform(11, 31), r.normal(0, .3), 5.2, dos, age=age, finesse=1, sort=.08)
    if g == 'q': o = pile(r, T, r.uniform(3, 9), 0, 5.0, dos, age=age, finesse=1, rendre=True); return mailler(o + [Pose(r, 'plie', 28.6, 20.3, r.uniform(.8, 1.2), 2, .42, .09, .9, age, 1.1).poser(T, x * .4, 5.2 + z, t, 900) for x, z, t in gestes.eparpiller(r, int(r.integers(2, 5)), .05, 1.0)])
def casiers(S, lots):
    """Le mur de casiers. Les numéros de la collection sont dans une douzaine de cases, à portée de main ; dans les autres, ce que d'autres y ont laissé."""
    r = hasard(4); tas = {}; x = -330.0; c0 = 0
    for nom, q, g in (('gauche', 5, 'casiers-5'), ('milieu', 5, 'casiers-5'), ('droite', 4, 'casiers-4')):
        W = q * 32.6 + 1.6; cx = x + W / 2; S.mettre(poser(g, (cx, 0, Z0 + 18.6), teinte=bois('casiers'), usure=.62)); cle = f'vrac-casiers-{nom}'; lot = lots[cle]; tas[cle] = []; i = 0
        R = Repere(cx, Z0 + 18.6); case = lambda c, k: Repere(cx + (c - (q - 1) / 2) * 32.6, Z0 + 18.6, 0, 9.05 + 36.4 * k); choix = [(c, k) for c in range(q) for k in (4, 3, 2) if CASES[5 - k][c0 + c] == 'N']; m = len(choix)
        for j, (c, k) in enumerate(choix):
            C, T = case(c, k), gestes.tablette(31, 16.4, 16.4, True); n = (len(lot) - i + (m - j - 1)) // (m - j); sous = (0, 9, 4, 14, 0)[j % 5] * r.uniform(.8, 1.15); ordre = (.012, .05, .03, .02, .06)[j % 5]; dos = np.pi * (j % 3 == 1)
            if sous: S.mettre(C.m(pile(r, T, sous, 0, 4.6, dos, age=r.uniform(.2, .8), finesse=1)))   # ils ne sont pas seuls : dessous, d'autres titres, que la collection n'a pas
            for v in range(n): a = (dos if v < n - 1 else 0) + np.pi * (v < n - 1 and r.random() < .18) + r.normal(0, ordre); tas[cle].append(numero(S, r, lot[i], cle, i, C, T, r.normal(0, .25 + 6 * ordre) * .5, 5.3 + r.normal(0, .4 + 14 * ordre), a, vers(a, (0, 1)), 3 if v == n - 1 else 2, r.uniform(0, 1.6) * (v == n - 1))); i += 1   # celui du dessus est à l'endroit
        for c in range(q):
            for k in range(6):
                o = remplir(r, CASES[5 - k][c0 + c], k)
                if o is not None: S.mettre(case(c, k).m(o))
        # au-dessus : des cartons, des paquets
        T, D = gestes.tablette(W - 4, 17, 17), Repere(cx, Z0 + 18.6, 0, 227.2); u = -W / 2 + 26
        while u < W / 2 - 20:
            g_ = r.random(); a = r.normal(0, .12); vx = u + r.normal(0, 2)
            if g_ < .36: S.mettre(D.m(poser(gestes.au_sort(r, 'carton-ferme', 3), (vx, 0, 0), ry=a)))
            elif g_ < .62: S.mettre(D.m(fusion([liasse(r, T, r.uniform(10, 16), vx, 0, a, age=r.uniform(.3, .95), finesse=1) for _ in range(int(r.integers(1, 3)))])))
            elif g_ < .80: S.mettre(D.m(pile_a_plat(r, T, r.uniform(7, 16), vx, 0, H + a, age=r.uniform(.4, 1), finesse=1)))
            u += r.uniform(36, 47)
        noms = ['A – C', 'D – F', 'G – J', 'K – L', 'M – N', 'O – P', 'Q – R', 'S – T', 'U – Z', 'DIVERS', 'REVUES', '?', 'À VOIR', 'DOUBLES']   # un classement a commencé, puis s'est arrêté
        for c in range(q): S.mettre(R.m(panneau(S, 7.2, 3.1, S.texte(genre='tiroir', lignes=[noms[c0 + c]]), False).tr(((c - (q - 1) / 2) * 32.6 - 8, 225.6, 17.6), rz=r.normal(0, .03))))
        zone(cle, (x, x + W), (60, 190), (Z0, Z0 + 40)); arret(cle, (cx, 142, -588), (cx, 119, Z0 + 30), 62); x += W; c0 += q
    return tas

def comptoir(S, lot):
    """Le comptoir : là où l'on trie. Ce que l'on a descendu y attend en piles. Au milieu, quelqu'un s'est fait une place : il a étalé un titre pour en lire les dates, et laissé un journal ouvert."""
    r = hasard(5); cle = 'vrac-comptoir'; R = Repere(10.2, -530, 0, 100.0); T = Tas(266, 90, planche=(-130, 130, -31, 31)); ks = []
    for x in (-55, 75.3): S.mettre(poser('comptoir', (x, 0, -530), k=(1 if x < 0 else -1, 1, 1), teinte=bois('comptoir'), usure=.55))
    # à gauche, deux piles de tabloïds à leur taille, montées par poignées : elles se touchent. Sur la plus basse, un kraft contre la poussière
    S.mettre(R.m(gestes.couvrir_de_kraft(r, pile_a_plat(r, T, 21, -112, -6, .05, age=.62, rendre=True), T))); S.mettre(R.m(pile_a_plat(r, T, 33, -79.5, 1, -.06, age=.38, jeu=1.2, tour=.06, depasse=.4)))
    S.mettre(R.m(gestes.croiser(r, T, 15.5, -41, -8, .09, .5)))   # une pile comptée, dizaine par dizaine
    S.mettre(R.m(ouvert(r, T, 42, 4, -.05, age=.3))); S.mettre(R.m(crayon().tr((66, T.haut(66, 21) + .3, 21), ry=1.9)))   # la place que l'on s'est faite
    S.mettre(R.m(pile(r, T, 8, 88, -9, .10, age=.35, sort=.14))); S.mettre(R.m(pile(r, T, 27, 115.5, -5, H + .05, age=.55, sort=.10)))
    # tous les numéros d'un même titre, par date, chacun laissant voir le haut du précédent
    t0 = max({e[0] for e in lot}, key=lambda t: sum(e[0] == t for e in lot)); faits = sorted([e for e in lot if e[0] == t0], key=lambda e: e[1])[:7]; lot = [e for e in lot if e not in faits]; n = len(faits); pas = min(4.6, 24 / max(1, n - 1))
    for j, ex in enumerate(faits): a = r.normal(0, .025); ks.append(numero(S, r, ex, cle, j, R, T, -7 + 1.1 * (j - n / 2) + r.normal(0, .25), -17 + pas * j, a, [0, 2], 3, r.uniform(.3, 1.2) * (j == n - 1), 260, True))
    # les autres, sur les piles basses, là où la main arrive ; le dernier est resté au bord
    for j, ex in enumerate(lot):
        x, z, ry = ((88, -8, .1), (-41, -7, .09), (88, -7, -.12), (-79.5, 6, -.06))[j % 4]; a = ry + r.normal(0, .16) + r.choice([0, np.pi]) * (j < len(lot) - 2); ks.append(numero(S, r, ex, cle, n + j, R, T, x + r.normal(0, 1.4), z + r.normal(0, 1.2), a, vers(a, (0, 1), (-1, 0), (1, 0)), 3 if j >= len(lot) - 4 else 2, r.uniform(0, 1.6) * (j >= len(lot) - 4), 900))
    zone(cle, (-120, 140), (60, 160), (-562, -498)); arret(cle, (10, 146, -396), (8, 123, -532), 58); return {cle: ks}

# Des paquets ficelés jusqu'au plafond : où, et jusqu'à quelle hauteur
COLONNES = [(-457, -318, 262), (-458, -352, 290), (-457, -387, 304), (-459, -424, 272), (-458, -460, 303), (-457, -495, 226), (-459, -532, 131), (-457, -568, 72), (-458, -604, 178), (-457, -640, 252), (-421, -340, 84), (-420, -376, 146), (-422, -412, 38), (-421, -470, 98), (-420, -506, 41), (-421, -560, 45)]
def liasses_en_colonnes(S, lot):
    """Contre le mur de gauche : un mois par paquet, une ficelle, et le suivant par-dessus. Personne n'a compté. Sur les plus basses, les numéros que quelqu'un y a glissés."""
    r = hasard(6); cle = 'vrac-liasses'; ks = []; bas = []; fiches = [['LE MONDE', '1974'], ['AFRIQUE-ASIE', '1981'], ['JOURNAL OFFICIEL', '1966–72'], ['À TRIER', '19..'], ['BULLETIN', '1990'], ['REVUES', '1983'], ['PRESSE ÉTR.', '1977'], ['À RELIER', '2 VOL.']]
    for c, (x, z, haut) in enumerate(COLONNES):
        R = Repere(x, z, H); T = Tas(48, 44); age, pente, dx, dz, m = r.uniform(.12, .98), r.normal(0, .45), 0.0, 0.0, []; gros = r.random() < .75
        while T.haut(0, 0) < haut - 8:
            y = T.haut(0, 0); h = min(r.uniform(12.5, 20.5), max(9, haut - y)); dx, dz = np.clip(dx + pente + r.normal(0, .6), -3.4, 3.4), np.clip(dz + r.normal(0, .6), -1.6, 1.8); dernier = y + h > haut - 8 and haut < 150
            m.append(liasse(r, T, h, dx, dz, r.choice([0, np.pi], p=[.8, .2]) + np.clip(r.normal(0, .075), -.15, .15), age=np.clip(age + r.normal(0, .13), 0, 1), finesse=2 if dernier else 1, tete=.75 if dernier else .34, gros=y > 175 or (gros if r.random() < .85 else not gros), kraft=.04 if 8 < y < 175 else 0))   # près du plafond, on n'en compte plus les plis
        if haut == 38: m.append(gestes.denouer(r, T, 9, 0, 0, .06, age))   # celui dont on a défait la ficelle
        m = fusion(m); S.mettre(R.m(m)); y = T.haut(0, 0)
        if y < 100: bas.append((R, T))
        elif fiches and r.random() < .6:   # une fiche de couleur, prise sous une ficelle
            l, h, a = 5.4, 14, r.normal(0, 5); b = min(y - 30, 166) + r.normal(0, 9); v = (np.abs(m.P[:, 0] - a) < l / 2 + 1) & (np.abs(m.P[:, 1] - b) < h / 2); i = S.texte(genre='fichette', lignes=fiches.pop(int(r.integers(len(fiches)))), l=l, h=h, haut=2.4, papier=['#e3cd74', '#dba7ba', '#e1ddd2'][int(r.integers(3))], encre='#26262e'); S.mettre(R.m(panneau(S, l, h, i, gondole=.6).tr((0, 0, 0), rz=r.normal(0, .06)).tr((a, b, float(m.P[v, 2].max()) + .25))))
    bas.sort(key=lambda q: -q[1].haut(0, 0)); n = len(lot); hauts = []
    for ex in reversed(lot): hauts += [ex] * (len(hauts) < len(bas) and ex[0] not in [w[0] for w in hauts])
    hauts += [ex for ex in reversed(lot) if ex not in hauts][:len(bas) - len(hauts)]; lot = [ex for ex in lot if ex not in hauts] + hauts[::-1]   # en haut des piles basses, autant de titres que l'on peut
    for j, ex in enumerate(lot): (R, T), dessus = bas[j % len(bas)], j >= n - len(bas); a = r.normal(0, .22) + r.choice([0, np.pi]) * (not dessus); ks.append(numero(S, r, ex, cle, j, R, T, r.normal(0, 1.5), r.normal(.6, 1.2), a, vers(a, (0, 1), (-1, 0), (1, 0)), 3 if dessus else 2, r.uniform(0, 1.8) * dessus, 800, dessus))
    zone(cle, (-480, -400), (0, 300), (-660, -300)); arret(cle, (-268, 140, -454), (-430, 78, -465), 62); return {cle: ks}

def fond_a_droite(S, carton_, chaise_, seuls):
    """Entre le comptoir et la porte vitrée : le photocopieur, des cartons, deux chaises qui servent de tablettes."""
    r = hasard(7); ks = {}
    S.mettre(poser('photocopieur', (424, 0, -716))); S.mettre(poser('corbeille', (352, 0, -734)))
    # le carton de Fraternité : quelqu'un a commencé à en réunir les numéros. Ils tiennent debout, un peu tassés, et leur haut retombe
    cx, cz, ry = 236, -486, -.32; R = Repere(cx, cz, ry); m, T = gestes.carton(3); S.mettre(R.m(fusion([m, pile_a_plat(r, T, 7.4, 0, -.4, H, 27, 36, .6, 1, (7, 9), .2, .01, 0)]))); bas = T.sommet() + .2; ks['vrac-carton'] = []
    for j, (x, y, z, a, rz, pli, leve) in enumerate(gestes.dresser(r, len(carton_), -13.6, 24.2 - bas)): ks['vrac-carton'].append(numero(S, r, carton_[j], 'vrac-carton', j, R, pli, 0, 0, 0, [3], 3 if leve else 2, leve, 160, False, lambda m, x=x, y=y, z=z, a=a, rz=rz: m.tr((0, 0, 0), rx=H - a, rz=rz).tr((x, bas + y, z)), .8))   # le haut de la page en haut : son onglet dépasse
    assert z + 10.3 * np.sin(a) < 13.5, z
    zone('vrac-carton', (cx - 34, cx + 34), (0, 40), (cz - 32, cz + 32)); arret('vrac-carton', (cx - 12, 118, cz + 80), (cx, 19, cz + 2), 38)
    # d'autres cartons, empilés contre le mur
    for f, x, y, z, a in (('carton-ferme-2', 452, 0, -470, H), ('carton-ferme-1', 450, 32.6, -472, H + .1), ('carton-ferme-3', 454, 60, -468, H - .1), ('carton-ferme-1', 452, 0, -520, H), ('carton-ferme-2', 454, 27.6, -522, H - .06), ('carton-ferme-3', 446, 0, -566, H + .14)): S.mettre(poser(f, (x, y, z), ry=a))
    # deux cartons d'un même jour : l'un déborde ; dans l'autre, les journaux sont encore roulés sous leur bande, comme la poste les a apportés
    R = Repere(400, -508, .5); m, T = gestes.carton(1); S.mettre(R.m(fusion([m, pile(r, T, 27, -5.6, 0, .02, age=.10, sort=.05), pile(r, T, 21, 12.4, 1, H + .04, 28, 13, age=.12, sort=.03)]))); carte_libre(S, ['LE PATRIOTE', 'NOV. 2023'], 21, 13, R.pt(-4, T.haut(-4, 1) - .5, 1), .5 + .06)
    R = Repere(382, -550, -.3); m, T = gestes.carton(3); S.mettre(R.m(fusion([m, gestes.planter(r, 14, 38, 28, age=.12)]))); S.mettre(R.m(panneau(S, 15, 8, S.texte(genre='bout', lignes=['LE JOUR PLUS', 'DÉC. 2023'], l=15, h=8, papier='#ece7da')).tr((1, 13, 16.2), rz=-.03)))
    # la chaise de tissu rouge, et ce qui a glissé dessus
    cx, cz, ry = 312, -662, -.55; q = poser('chaise-tissu-1'); S.mettre(q.copie().tr((cx, 0, cz), ry=ry)); R = Repere(cx, cz, ry); T = Tas.sur(q, (40, 52), 64, 64); ks['vrac-chaise'] = []; n = len(chaise_)
    for j, ex in enumerate(chaise_): haut = j >= n - 2; a = r.normal(0, .13) + r.choice([0, np.pi]) * (not haut); ks['vrac-chaise'].append(numero(S, r, ex, 'vrac-chaise', j, R, T, r.normal(0, 1.5) + j * .18, 2.6 + r.normal(0, 1.3) + 1.2 * haut, a, vers(a, (0, 1), (-1, 0), (1, 0)), 3 if haut else 2, r.uniform(.4, 2.0) * haut, 700, haut))
    S.mettre(R.m(poser('journal-pendu-1', (1.5, 88.0, -26.6), ry=.05, teinte={'imprime': du_papier(r, .35)})))   # celui que l'on lisait, sur le dossier
    zone('vrac-chaise', (cx - 24, cx + 24), (0, 90), (cz - 28, cz + 28)); arret('vrac-chaise', (cx - 58, 128, cz + 84), (cx, 50, cz), 38)
    S.mettre(poser('chaise-pliante', (176, 0, -668), ry=.5)); S.mettre(gestes.coucher(r, 3).tr((176, 45.7, -668), ry=.62))
    # ceux qui se sont perdus : seuls, loin de tout
    copieur = Tas.sur(poser('photocopieur'), (90, 100), 80, 70); lieux = (('vrac-copieur', Repere(424, -716), copieur, 0, 10, .12, (372, 146, -632), (424, 94, -708), 34, 97), ('vrac-sol', Repere(170, -452), Tas(50, 50, .1), 0, 0, .9, (120, 128, -386), (170, 0, -452), 32, 0), ('vrac-porte', Repere(292, -732), Tas(50, 50, .1), 0, 0, -.4, (258, 132, -640), (292, 0, -732), 32, 0))
    for (nom, R, T, x, z, a, o, v, ch, y), ex in zip(lieux, seuls[:3]):
        p = R.pt(x, y, z); ks[nom] = [numero(S, r, ex, nom, 0, R, T, x, z, a, vers(a, (o[0] - p[0], o[2] - p[2])) or [1], 3, r.uniform(.8, 2.2), 900, True)]; zone(nom, (p[0] - 18, p[0] + 18), (y - 1, y + 7), (p[2] - 14, p[2] + 14)); arret(nom, o, v, ch)
    return ks

def ecran_(S, nom, p, ry):
    """Un écran allumé. L'éclairage a besoin de sa place : ce qui brille en est relevé sur la forme."""
    f = forme(nom); v = np.unique(f.F[f.M == NUM['tube']]); P, N = f.P[v], f.N[v].mean(0); c = P.mean(0); R_ = rot(ry); large = np.ptp(P[:, 0]); h = P[np.argmax(P[:, 1])] - P[np.argmin(P[:, 1])]; h[0] = 0
    return lampe_(S, poser(nom, p, ry=ry), 'ecran', R_ @ c + np.array(p), ecran=[arr(R_ @ np.array([large, 0, 0]), 2), arr(R_ @ h, 2), arr(unit(R_ @ N), 3)])
def en_ligne(S, p, ry, combien=10):
    """Ce que montre l'écran : le haut de la liste des titres en ligne, et combien d'articles la collection en a. L'encre seule : la dalle, dessous, est allumée."""
    T = json.load(open(os.path.join(DATA, 'coins.json'), encoding='utf-8'))['ecran']; l = []; [l.extend([t, f'{n:,}'.replace(',', '\u00a0')]) for t, _, n, *_ in T[:combien]]; P = forme('ecran'); v = np.unique(P.F[P.M == NUM['tube']]); a, b, c = P.P[v[np.argmin(P.P[v] @ [1, 1, 0])]], P.P[v[np.argmin(P.P[v] @ [-1, 1, 0])]], P.P[v[np.argmin(P.P[v] @ [1, -1, 0])]]; n = unit(np.cross(b - a, c - a))
    m = ecrit(nappe(lambda u, w: a + n * .12 + u[:, None] * (b - a) + w[:, None] * (c - a), 1, 1, 'craie', (.012, .012, .016), l=1, h=1), S.texte(genre='ecran', lignes=['Presse en ligne', f'{sum(t[2] for t in T):,} articles'.replace(',', '\u00a0'), *l], vu=round(combien / len(T), 3), l=round(float(np.linalg.norm(b - a)), 1), h=round(float(np.linalg.norm(c - a)), 1)))
    S.mettre(m.tr(p, ry=ry))
def carte_libre(S, lignes, l, h, p, ry, papier='#bd9a68'): S.mettre(panneau(S, l, h, S.texte(genre='bout', lignes=lignes, l=l, h=h, papier=papier), False).tr((0, 0, 0), rx=-H).tr((p[0], p[1] + .75, p[2]), ry=ry))

def sur_le_meuble(S, lot):
    """Au-dessus de leur façade : des numéros de Plume Libre, d'Alif et de L'Appel dont la collection a d'abord retenu des pages."""
    r = hasard(8); cle = 'vrac-meuble'; ks = []
    for t, piles in (('plume-libre-pages', (154.5, 125)), ('alif-pages', (95.5, 66)), ('l-appel-pages', (-85.5, -115))):
        l = [e for e in lot if e[0] == t]; m = int(np.clip(round(len(l) * r.choice([.36, .64])), 1, max(1, len(l) - 1)))   # l'une est plus haute que l'autre
        for z, q in zip(piles, (l[:m], l[m:])):
            R, T, biais = Repere(MEUBLE_X - 12, z, H, HAUT_MEUBLE), Tas(48, 44, planche=(-24, 24, -19.6, 17.6)), r.choice([-1, 1]) * r.uniform(.03, .13); recul = r.uniform(-3.6, 1.6)
            for v, ex in enumerate(q): haut = v == len(q) - 1; a = biais + r.normal(0, .07) + r.choice([0, np.pi]) * (not haut); ks.append(numero(S, r, ex, cle, len(ks), R, T, r.normal(0, .9), 1 + recul + r.normal(0, .8), a, vers(a, (0, 1), (1, 0), (-1, 0)), 3 if haut else 2, r.uniform(0, 1.6) * haut, 900, haut))
        zone(cle, (MEUBLE_X - 26, MEUBLE_X + 4), (121.5, 148), (piles[1] - 15, piles[0] + 15))
    arret(cle, (MEUBLE_X + 158, 180, 20), (MEUBLE_X - 12, 121, 20), 54, ((MEUBLE_X + 166, 186, 110), (MEUBLE_X - 12, 122, 110), 50)); return {cle: ks}

def enregistrements(S, R):
    """Les enregistrements du Nigeria, à gauche de l'écran, chacun dans sa pochette : la vraie, photographiée. Un carton coupé où l'on vient de les feuilleter, jusqu'aux prêches du vendredi ; six autres étalés devant l'écran ; un dernier à moitié sorti."""
    r = hasard(14); f = os.path.join(DATA, 'coins.json'); T = json.load(open(f, encoding='utf-8')); C, nue = cases_des_disques(); P = json.load(open(os.path.join(MONTAGE, 'pochettes.json'), encoding='utf-8')); y = 75.2
    T['dvd'] = [d[:6] + [C.get(d[0], -1)] for d in T['dvd']]; ecrire_lignes(f, T, True); D = {d[0]: d for d in T['dvd']}; cle = lambda i: dict(g='disque', k=D[i][1]); p = lambda i, **k: disques.pochette(C.get(i, nue), P.get(str(i), {}).get('rabat', 'd'), **k)
    etales, sorti, ouvert = (15866, 15880, 15877, 15863, 15864, 15850), 15894, 15854; reste = sorted((i for i in D if i not in (*etales, sorti, ouvert)), key=lambda i: D[i][2]); reste.insert(9, ouvert)   # par titre, sauf ceux que l'on a pris
    B = Repere(*R.pt(-49.5, 0, -11.5)[[0, 2]], R.ry + .05, y); S.mettre(B.m(disques.bac())); sin = lambda u: np.sin(np.pi * (.5 + (u - .5) * .735)); face = nappe(lambda u, v: np.stack([(u - .5) * 11.4, .8 + 3.2 * v, 13.5 + .35 * (.8 + 3.2 * v) / (5.5 - .7 * sin(u) ** 2) * sin(u) + .22], 1), 4, 1, 'texte', l=1, h=1); S.mettre(B.m(ecrit(face.tr((.3, 0, 0), rz=.015), S.texte(genre='bout', lignes=['NIGERIA · DVD'], l=11.4, h=3.2, papier='#e6d2a6')))); reste.insert(10, None)
    for k, (i, (z, a, x)) in enumerate(zip(reste, disques.feuilleter(r, len(reste), 9))):
        if i is None: S.mettre(B.m(disques.debout(boite(12.2, .09, 14.1, 0, 30, 'bleu', 'x', (1.25, 1.12, 1.0)).tr((0, .05, -.7)), .4, z, a, .3))); continue   # un intercalaire bleu : tout le bac est dans la collection
        m = p(i, fin=2 if k in (0, 8, 9, 10) else 1, galbe=(.35 if k < 9 else -.45) + r.normal(0, .03)); S.mettre(B.m(disques.debout(m, .4, z, a, x, r.normal(0, .012), P.get(str(i), {}).get('rabat', 'd'))), S.objet(**cle(i), p=arr(B.pt(x, 7, z), 2), dans=1))
    A = Repere(*R.pt(-30.2, 0, -21.5)[[0, 2]], R.ry - .03, y)
    for i, (z, h, a) in zip(etales, disques.tuiles(len(etales))): S.mettre(A.m(p(i).tr((r.normal(0, .45), h, z), rx=a, ry=r.normal(0, .035))), S.objet(**cle(i), p=arr(A.pt(0, 1, z), 2)))
    E = Repere(*R.pt(-50.5, 0, 19.5)[[0, 2]], R.ry + .28, y); S.mettre(E.m(fusion([p(sorti, plein=False), disques.disque(C[sorti]).tr((5.4, .07, 1.0), ry=-.5)])), S.objet(**cle(sorti), p=arr(E.pt(3, 1, 0), 2)))
    arret('dvd', R.pt(-44, 132, 62), R.pt(-41, 79, -4), 40); zone('dvd', R.pt(-60, 0, 0)[0] + [0, 41], (75, 98), R.pt(0, 0, -32)[2] + [0, 64])

# ---------------------------------------------------------------- lire

CHARIOT_XZ = 134, 238

def lecture(S, sortis, seul):
    r = hasard(9); cx, cz, y = 285, -60, 76.2; S.mettre(poser('table-longue', (cx, 0, cz), teinte=bois('table')))
    for x, z, a, k in ((214, 14, np.pi + .1, 1), (292, 24, np.pi - .16, 2), (366, 10, np.pi + .3, 1), (238, -130, .06, 2), (330, -128, -.2, 1)): S.mettre(poser(f'chaise-lattes-{k}', (x, 0, z), ry=a, teinte=bois('chaise')))
    # au bout de la table, le registre où l'on note ce qui sort, et la lampe que l'on a tirée dessus : de la porte, c'est ce qu'il y a de plus clair
    a, b, d = lampe(); ry, penche = 3.867, .42; pied = np.array([cx - 42, 76, cz - 35]); S.mettre(a.tr(pied, ry=ry)); p = pied + rot(ry) @ d; lampe_(S, b.tr((0, -10.5, 0)).tr((0, 0, 0), rz=penche).tr(p, ry=ry), 'ampoule', p, vise=arr(rot(ry) @ [np.sin(penche), -np.cos(penche), 0], 4))
    m = poser('registre-ouvert'); v = np.unique(m.F[m.M == NUM['texte']]); g = m.P[v, 0] < 0; n = [S.texte(genre='registre', lignes=l, l=27.4, h=38.8) for l in PAGES]; m.UV[v] = np.stack([np.where(g, n[0], n[1]) + .002 + .996 * np.clip((np.abs(m.P[v, 0]) - .4) / 27.4 * np.where(g, -1, 1) + g, 0, 1), np.clip((19.4 - m.P[v, 2]) / 38.8, 0, 1)], 1); S.mettre(m.tr((cx - 86, y, cz + 4), ry=.10)); S.mettre(crayon().tr((cx - 84, y, cz - 25), ry=.16))
    # le chariot des volumes sortis, sur le chemin de la table, les dos vers la porte. Ils s'appuient au rebord des plateaux : on les lit tous
    X, Z = CHARIOT_XZ; A_ = .22; S.mettre(poser('chariot', (X, 0, Z), ry=A_)); R = Repere(X, Z, A_); h = [0.0, 0.0, 0.0]; pente = -.088
    for j, (t, an, trim, docs, T, c) in enumerate(sortis):
        teinte = np.array(toile(c)); k = (0, 0, 1, 1, 2, 2)[j]; x, y = (-22.6, 22.2, -3)[k] - (0, 0, 2.2, 1.2, 0, -1.4)[j] + r.normal(0, .4), (87.55, 87.55, 52.55)[k]; a = (.03, .09, -.08)[k] + (.045, -.055)[j % 2] + r.normal(0, .02); f = f'volume-{t}-{an}-t{trim}'; m = volume_(S, r, t, an, trim, docs, j + 1, T, teinte, j % 3, encre_(teinte), sorti=True)
        S.mettre(R.m(m.tr((0, h[k], 15.4)).tr((x, y, -9.2), rx=pente, ry=a)), S.objet(g='volume', k=f, T=T, genre='toile', teinte=arr(teinte, 4), p=arr(R.pt(*(rot(a, pente) @ np.array([0, h[k], 15.4]) + [x, y, -9.2])), 2), ry=round(float(A_ + a), 4), a='chariot', signets=[f'iwac-article-{w[0]:07d}' for w in docs])); h[k] += T + .06
    zone('chariot', (X - 50, X + 50), (0, 104), (Z - 34, Z + 34))
    ks = [numero(S, r, seul, 'vrac-chariot', 0, R, Tas(96, 52, 17.6, (-43, 43, -21.5, 21.5)), 24, 1, .3, [1, 0], 3, 1.2, 900, True)]; arret('vrac-chariot', (X + 50, 118, Z + 98), (X + 18, 24, Z), 34); zone('vrac-chariot', (X - 4, X + 46), (16, 24), (Z - 30, Z + 26))
    # le poste où se lit la presse en ligne, tourné vers la porte, et les enregistrements du Nigeria
    R = Repere(402, -300); S.mettre(R.m(poser('bureau', teinte=bois('bureau'), usure=.6))); q, a = R.pt(10, 75.2, -12), -.25; ecran_(S, 'ecran', q, a); en_ligne(S, q, a); S.mettre(R.m(poser('clavier', (4, 75.2, 14), ry=-.05))); S.mettre(R.m(poser('souris', (32, 75.2, 14), ry=.2))); S.mettre(R.m(poser('chaise-tissu-2', (8, 0, 54), ry=np.pi - .5))); S.mettre(debout(2.8, 1.7, 0).tr((17, 46.4, -4.4), rx=-.09).tr(q, ry=a)); fils(S, R, q, a)
    enregistrements(S, R)
    arret('ecran', R.pt(-17, 136, 105), R.pt(9, 97, -10), 40); zone('ecran', (386, 442), (75, 124), (-330, -270))
    S.mettre(poser('escabeau', (-128, 0, 262), ry=-.5)); S.mettre(poser('corbeille', (424, 0, 52))); return arr(p, 2), ks
def fils(S, R, ecran, tourne):
    """Les câbles du poste. Ils se rejoignent derrière le bureau, vont à la multiprise, puis au mur."""
    def fil(pts, e=.2):   # une courbe qui passe par ces points
        P = np.array(pts, float); P = np.concatenate([[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]]); t = np.linspace(0, 1, 6)[:-1, None]; q = [.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(P, P[1:], P[2:], P[3:])]; S.mettre(tube(np.concatenate(q + [P[-2:-1]]), e, 5, 'vinyle', (1.7, 1.7, 1.65)))
    d = lambda x, y, z: R.pt(x, y, z); e = lambda x, y, z: rot(tourne) @ [x, y, z] + ecran; s, k = rot(.2) @ [0, 1.1, -5.3] + [32, 75.2, 14], rot(-.05) @ [6, 1.4, -7.6] + [4, 75.2, 14]
    fil([d(*s), d(s[0] - 1.2, 75.42, s[2] - 4), d(28.6, 75.42, -4), d(29.6, 75.42, -17), d(26.5, 75.42, -29), d(25.4, 74.4, -33.4), d(24.6, 52, -34.6), d(23, 18, -35), d(16, 1.2, -38), d(2, .4, -41)])
    fil([d(*k), d(k[0] + .4, 75.42, k[2] - 2.6), d(17, 75.42, 1.6), d(25.6, 75.42, -4), d(26.4, 75.42, -18), d(24.4, 75.42, -29), d(23.6, 74.4, -33.3), d(23.4, 48, -34.4), d(20, 14, -35), d(11, .9, -39), d(-4, .4, -42)])
    fil([e(-6, 21, -8.6), e(-6.4, 17, -11.5), e(-7, 6, -13.4), d(1.5, 75.5, -29.5), d(1, 74.2, -33.6), d(0, 46, -34.8), d(-6, 12, -35.6), d(-12, 1.2, -40)], .3)
    S.mettre(poser('multiprise', (R.o[0] - 16, 0, R.o[2] - 43), ry=np.pi)); b = np.array([R.o[0] - 16 + 92, .5, R.o[2] - 43 + 7]); S.mettre(prise().tr((X1, 26, b[2] + 6), ry=-H)); fil([b, (X1 - 3.4, 4, b[2] + 2), (X1 - 5.4, 16, b[2] + 5), (X1 - 4, 25.6, b[2] + 6)], .26)
def debout(large, haut, rang):
    """Un petit onglet bleu, debout, vu des deux côtés. Son pied est en y = 0."""
    f = lambda s: orienter(Maille([(-large / 2, -.6, .03 * s), (large / 2, -.6, .03 * s), (large / 2, haut, .03 * s), (-large / 2, haut, .03 * s)], [(0, 0, s)] * 4, [(0, 3 * rang + .1), (large, 3 * rang + .1), (large, 3 * rang + 1.4), (0, 3 * rang + 1.4)], [[0, 1, 2], [0, 2, 3]], 'bleu', (1.1, 1.05, 1))); return fusion([f(1), f(-1)])
def etabli(S):
    """Près de l'entrée, sous les fenêtres : là où l'on relie. Les rouleaux ont les couleurs des dos, ce qui explique les lots."""
    r = hasard(12); R = Repere(440, 262, -H); S.mettre(R.m(poser('etabli', teinte=bois('etabli')))); y = 86.1
    for k, (x, yy, z, f, c) in enumerate(((-54, 23.1, -17, 2, '#7c2230'), (-53, 23.1, -4.6, 1, '#d8b521'), (-55, 23.1, 5.6, 1, '#2a7f6c'), (-54, 23.1, 17, 2, '#c2452f'), (54, 23.1, -16, 1, '#6d3f7d'), (53, 23.1, -5, 2, '#e3dac6'), (55, 23.1, 8, 2, '#2f7a4a'), (54, 23.1, 19, 3, '#d98a2b'), (-54, 32.7, -9.6, 1, '#e3dac6'), (-52, 32.8, 11, 3, '#b3243f'), (54, 33.6, 1.6, 1, '#c96a2b'))): S.mettre(R.m(poser(f'rouleau-{f}', (x + r.normal(0, 1), yy, z), ry=r.normal(0, .015), teinte={'toile': toile(c)})))
    S.mettre(R.m(poser('presse', (-78, y, -4), ry=.12))); S.mettre(R.m(poser('volume-couche-4', (-78, y + 5.3, 0), ry=.1, k=(.9, 2.05, .84), teinte={'toile': toile('#2f7a4a')}))); S.mettre(R.m(poser('pot-de-colle', (-34, y, -10), ry=.5))); S.mettre(R.m(poser('plats', (0, y, -5), ry=-.06)))
    S.mettre(R.m(poser('corps-cousu', (52, y + .15, 1), ry=.15))); S.mettre(R.m(poser('corps-cousu', (53, y + 4.9, 1.6), ry=.1))); S.mettre(R.m(ciseaux().tr((14, y + 3.5, 10), ry=.9))); S.mettre(R.m(pelote(r, 3.6).tr((94, y + 3.5, -16))))
    arret('etabli', (308, 148, 256), (440, 72, 256), 60); zone('etabli', (400, 478), (0, 140), (146, 378))
PAGES = [['SORTIES', 'Fraternité Matin, janv.–mars 1999', 'Notre Voie, janv.–mars 1999', 'Sidwaya, janv.–mars 1999', ''], ['', 'L’Observ. Paalga, janv.–mars 1999', 'Le Pays, janv.–mars 1999', 'La Nation, janv.–mars 1999', '→ le 29 mars']]

def repartir(vr):
    """Où attend chaque numéro. Un titre reste à peu près ensemble, mais un sur trois s'est égaré : le désordre a une mémoire."""
    r = hasard(10); T = exemplaires(vr); isl = [e for e in T if e[0].endswith('-pages')]; reste = [e for e in T if not e[0].endswith('-pages')]
    reunis = [e for e in T if e[0] == 'fraternite']; k = np.sort(r.permutation(len(reunis))[:16]); reunis = [reunis[i] for i in k]; reste = [e for e in reste if e not in reunis]   # quelqu'un en a commencé un : les deux tiers de ses numéros sont dans un carton
    rang = {t: k for k, t in enumerate(['l-evenement', 'mutations', 'san-finna', 'fraternite', 'le-temps', 'nord-sud', 'l-inter', 'notre-temps', 'l-alternative', 'le-nouvel-horizon'])}; reste.sort(key=lambda e: (rang[e[0]], e[1]))
    seuls = [reste.pop(next(i for i, e in enumerate(reste) if e[0] == t)) for t in ('le-temps', 'san-finna', 'l-inter', 'mutations')]; n = len(reste); k = np.sort(r.permutation(n)[:n // 3]); v = r.permutation(k); reste_ = list(reste)
    for a, b in zip(k, v): reste_[a] = reste[b]
    tailles = [('vrac-casiers-gauche', 26), ('vrac-casiers-milieu', 24), ('vrac-casiers-droite', 18), ('vrac-liasses', 8), ('vrac-comptoir', 11)]; o = {}; i = 0
    for c, m in tailles: o[c] = reste_[i:i + m]; i += m
    o['vrac-chaise'] = reste_[i:]; o['vrac-carton'] = reunis; isl.sort(key=lambda e: (-sum(q[0] == e[0] for q in isl), e[0], e[1])); o['vrac-meuble'] = isl; o['seuls'] = seuls; assert sum(len(q) for q in o.values()) == len(T) and 4 <= len(o['vrac-chaise']) <= 14, {k: len(q) for k, q in o.items()}; return o

NUMERISEES = 0
def cadrages(objets):
    """Les arrêts du catalogue se règlent sur les volumes marqués. Un clic dans la pièce garde sa travée."""
    titres, casiers = {}, {}
    for o in objets:
        if o.get('g') == 'volume' and o.get('a') in AR and o['a'] != 'chariot' and o['signets']:
            titre = re.fullmatch(r'volume-(.+)-\d{4}(?:-t\d)?', o['k'])[1]
            titres.setdefault(titre, {}).setdefault(o['a'], []).append(o)
        elif o.get('tas', '').startswith('vrac-casiers-'):
            casiers.setdefault(o['tas'], []).append(o['pose'][0])

    if set(titres) != set(UNITE):
        raise ValueError(f'Titres à vérifier avant de cadrer les rayonnages : {set(UNITE) ^ set(titres)}')
    for t, travees in titres.items():
        # Chaque dos que l'on peut tirer compte une fois, quel que soit le nombre de signets.
        volumes = max(travees.values(), key=len)
        sens = 1 if np.cos(volumes[0]['ry']) > 0 else -1
        z = np.median([v['p'][2] for v in volumes]) + sens * 15
        milieu = np.mean([v['p'][0] for v in volumes])
        recul = 112 if abs(AR[volumes[0]['a']]['oeil'][2] - z) > 130 else 92
        # Un titre qui tient sur une ou deux tablettes se regarde de plus près.
        champ = 44 if np.ptp([v['p'][1] for v in volumes]) < 72 else 60
        # En portrait il ne reste de place que pour une pile et les signets qui sortent à sa droite.
        def vue(lot, portrait):
            x = np.mean([v['p'][0] for v in lot]) + sens * (4 if portrait else 0)
            y = np.median([v['p'][1] + v['T'] / 2 for v in lot])
            haut = np.clip(y + 17, 60, 158)
            return (x + 6 * sens, haut, z + sens * recul), (x, y - (15 if portrait else 6), z), champ
        piles = [[v for v in volumes if (v['p'][0] < milieu) == cote] for cote in (True, False)]
        pile = max(piles, key=len) if np.ptp([v['p'][0] for v in volumes]) > 30 else volumes
        arret('titre-' + t, *vue(volumes, False), vue(pile, True))

    for cle, xs in casiers.items():
        # Cadrer les cases marquées, même lorsqu'elles sont toutes d'un côté du meuble.
        # En portrait, reculer pour garder les deux piles extrêmes et dégager le cartel.
        x = (min(xs) + max(xs)) / 2
        # Un numéro fait 29 cm. À 76° en 320 × 740, il faut environ 1,5 fois la largeur.
        recul = max(149, 1.5 * (np.ptp(xs) + 30))
        arret(cle, (x, 142, -588), (x, 118, Z0 + 30), 53,
              ((x, 139, Z0 + 36 + recul), (x, 104, Z0 + 30), 54))

    # Les unes du bas et le titre des deux volumes jaunes restent au-dessus du cartel.
    arret('vitrine', (MEUBLE_X + 5, 68, MEUBLE_Z + 116), (MEUBLE_X - 10, 36, MEUBLE_Z + 4), 47,
          ((MEUBLE_X + 3, 70, MEUBLE_Z + 98), (MEUBLE_X, 36, MEUBLE_Z + 4), 50))
    x, z = CHARIOT_XZ
    arret('chariot', (x + 30, 118, z + 123), (x - 5, 58, z), 46,
          ((x + 34, 123, z + 141), (x, 54, z), 52))

def construire():
    global NUMERISEES
    S = Salle(); vol, vr = lire('volumes.json'), lire('vracs.json'); NUMERISEES = sum(any(q[1] for q in docs) for l in vr.values() for _, docs in l); num = json.load(open(os.path.join(DATA, 'issues.json'), encoding='utf-8'))
    eclairage(S); piece(S); etabli(S); sortis = rangees(S, vol); au_dessus(S); a_relier(S, hasard(11)); periodiques(S, num); vitrine(S, num); lots = repartir(vr)
    tas = casiers(S, lots) | comptoir(S, lots['vrac-comptoir']) | liasses_en_colonnes(S, lots['vrac-liasses']) | fond_a_droite(S, lots['vrac-carton'], lots['vrac-chaise'], lots['seuls']) | sur_le_meuble(S, lots['vrac-meuble']); lampe, ks = lecture(S, sortis, lots['seuls'][3]); tas['vrac-chariot'] = ks; porte_du_fond(S)
    arret('salle', (198, 158, 462), (14, 100, 0), 60, ((198, 158, 462), (70, 88, 120), 46)); arret('table', (285, 134, 27), (285, 77, -57), 42); m = fusion(S.m); assert len(UNES) == NUMERISEES
    cadrages(S.obj)
    return m, dict(objets=S.obj, decor=S.decor, notes=S.notes, textes=S.txt, tas=tas, lampe=lampe, lampes=LAMPES, zones=ZONES, soleil=arr(SOLEIL, 5), piece=[X0, X1, Z0, Z1, HAUT], fenetres=FEN), num

def enregistrer_arrets():
    with open(os.path.join(DATA, 'stops.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(dict(sorted(AR.items())), f, separators=(',', ':'))
        f.write('\n')

if __name__ == '__main__':
    if sys.argv[1:] == ['--cadrages']:
        def donnees(nom):
            with open(os.path.join(DATA, nom), encoding='utf-8') as f:
                return json.load(f)
        AR.update(donnees('stops.json'))
        cadrages(donnees('salle.json')['objets'])
        enregistrer_arrets()
        sys.exit()
    t = time.time(); os.makedirs(MONTAGE, exist_ok=True); m, j, num = construire(); np.savez(os.path.join(MONTAGE, 'salle.npz'), **{k: getattr(m, k) for k in ('P', 'N', 'UV', 'F', 'M', 'T', 'U', 'O')})
    ecrire = lambda q, *p, **k: open(os.path.join(*p), 'w', encoding='utf-8', newline='\n').write(json.dumps(q, ensure_ascii=False, **k) + ('\n' if k else '')); ecrire(j, MONTAGE, 'salle.json')
    enregistrer_arrets(); ecrire_lignes(os.path.join(DATA, 'issues.json'), num, True)
    print(len(m.P), 'sommets', len(m.F), 'faces', len(j['objets']), 'objets', len(j['textes']), 'textes', len(UNES), '+', len(TETES), 'unes', len(LAMPES), 'lampes', len(j['notes']), 'notes', round(time.time() - t, 1), 's  nan', int(np.isnan(m.P).any(1).sum() + np.isnan(m.N).any(1).sum())); print({MATIERES[i]: int((m.M == i).sum()) for i in np.unique(m.M)}); print({k: len(v) for k, v in j['tas'].items()})
    P = m.P; print('hors de la pièce', int(((P[:, 0] < X0 - 1) | (P[:, 0] > X1 + 60) | (P[:, 2] < Z0 - 20) | (P[:, 2] > Z1 + 20) | (P[:, 1] < -1) | (P[:, 1] > HAUT + .5)).sum()))
