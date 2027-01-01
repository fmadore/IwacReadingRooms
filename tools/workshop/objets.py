"""Le mobilier et les papiers de la salle, façonnés un par un. Centimètres ; chaque objet repose sur y = 0."""
import numpy as np
from geo import *

A = np.array
BRUN = (1, 1, 1)

def faces_selon(m, seuil, haut, cote):
    """Matière d'après l'orientation : dessus et dessous d'un côté, chants de l'autre."""
    n = m.N[m.F].mean(1); m.M[:] = np.where(np.abs(n[:, 1]) > seuil, NUM[haut], NUM[cote]); return m

# ---------------------------------------------------------------- meubles

def meuble(rng, L=122, H=226, P=50, niveaux=(8, 51, 94, 137, 180), ep=2.6, pas=6, fleche=.75):
    """Bibliothèque d'acajou : deux flancs pleins, un fond, des tablettes qui fléchissent sous le poids."""
    t = 1 + rng.normal(0, 0.05, 3) * [1, .6, .4]; fls = []; o = [boite(ep, H, P, .22, pas, fil='y', uv0=rng.uniform(0, 200, 2), teinte=t).tr((s * (L - ep) / 2, H / 2, 0)) for s in (-1, 1)]
    li = L - 2 * ep
    def planche(y, p, z=0, fl=0.0, e=ep):
        m = boite(li, e, p, .18, pas, fil='x', uv0=rng.uniform(0, 200, 2), teinte=t * (0.96 + rng.uniform(0, .1))).tr((0, y + e / 2, z)); a = fl * rng.uniform(.6, 1.3); fls.append(a)
        return m.deformer(lambda q: q - np.stack([0 * q[:, 0], a * (1 - (2 * q[:, 0] / li) ** 2), 0 * q[:, 0]], 1)) if fl else m
    for i, y in enumerate(niveaux): o.append(planche(y - ep, P - 2.2, .7, 0 if i == 0 else fleche))
    o.append(planche(H - ep - .3, P - 1.2, 0, 0)); o.append(boite(L + 2.4, 2.2, P + 2.2, .3, pas, fil='x', uv0=rng.uniform(0, 200, 2), teinte=t * .95).tr((0, H + 1.0, 0)))
    o.append(boite(li, H - 6, .8, .1, pas + 2, fil='y', uv0=rng.uniform(0, 200, 2), teinte=t * .8).tr((0, H / 2 + 2, -P / 2 + .5))); o.append(boite(li, niveaux[0] - ep, 1.8, .15, 7, fil='x', uv0=rng.uniform(0, 200, 2), teinte=t * .85).tr((0, (niveaux[0] - ep) / 2, P / 2 - 3.4)))
    m = fusion(o)
    # l'usage : bas des flancs frotté par les cartons et le balai, chants avant polis par les mains
    bas = np.exp(-m.P[:, 1] / 9.0) * .75; avant = np.where((m.P[:, 2] > P / 2 - .6) & (np.abs(m.P[:, 0]) > L / 2 - ep - .2), .35 * np.exp(-((m.P[:, 1] - 115) / 45) ** 2), 0); m.U = np.clip(m.U * .55 + bas + avant, 0, 1); m.creux = [(lambda x, a=a: -a * (1 - (2 * x / li) ** 2)) for a in fls]; return m

def cornieres(rng, L=92, H=210, P=45, niveaux=(10, 58, 106, 154, 202)):
    """Rayonnage en cornières d'acier perforées, tablettes de contreplaqué."""
    g = couleur('#62665e'); o = []
    for sx in (-1, 1):
        for sz in (-1, 1):
            o.append(boite(4, H, .25, .05, 8, 'metal', 'y', g, uv0=(rng.uniform(0, 9), 0)).tr((sx * (L / 2 - 2), H / 2, sz * P / 2))); o.append(boite(.25, H, 4, .05, 8, 'metal', 'y', g, uv0=(rng.uniform(0, 9), 0)).tr((sx * L / 2, H / 2, sz * (P / 2 - 2))))
            for y in niveaux: o.append(tour([(0, 0), (.75, 0), (.7, .3), (.45, .45), (0, .5)], 6, teinte=g).tr((sx * (L / 2 - 2), y - 1.6, sz * (P / 2 + .15)), rx=np.pi / 2 * sz))
    n = A(couleur('#0f1112')); ys = np.arange(4, H - 3, 5.0); q = A([[-.38, -.95], [.38, -.95], [.38, .95], [-.38, .95]])
    for sx in (-1, 1):   # les trous des montants, sur leurs deux ailes
        for sz in (-1, 1):
            for face in (0, 1):
                c = np.repeat(np.stack([0 * ys, ys, 0 * ys], 1), 4, 0); w = np.tile(q, (len(ys), 1)); P_ = c.copy(); P_[:, 1] += w[:, 1]; N_ = np.zeros_like(P_); i = np.arange(len(ys))[:, None] * 4
                if face == 0: P_[:, 0] = sx * (L / 2 - 1.9) + w[:, 0]; P_[:, 2] = sz * (P / 2 + .14); N_[:, 2] = sz
                else: P_[:, 2] = sz * (P / 2 - 1.9) + w[:, 0]; P_[:, 0] = sx * (L / 2 + .14); N_[:, 0] = sx
                o.append(orienter(Maille(P_, N_, P_[:, :2], np.concatenate([np.hstack([i, i + 1, i + 2]), np.hstack([i, i + 2, i + 3])]), 'metal', n)))
    for y in niveaux:
        for sz in (-1, 1): o.append(boite(L - .6, 4, .25, .05, 8, 'metal', 'x', g, uv0=(0, rng.uniform(0, 9))).tr((0, y - 2.2, sz * (P / 2 - .4))))
        m = boite(L - 1.5, 1.8, P - 1.4, .08, 7, 'carton', 'x', (1.02, .96, .88), uv0=rng.uniform(0, 50, 2), usure=.5).tr((0, y - .4, 0)); a = rng.uniform(.3, .9); o.append(m.deformer(lambda q: q - np.stack([0 * q[:, 0], a * (1 - (2 * q[:, 0] / L) ** 2), 0 * q[:, 0]], 1)))
    return fusion(o)

def table(rng, L=176, P=84, H=76, fin=None):
    """fin : la planche dont le dessus est découpé finement, pour que l'ombre des petits objets s'y dessine."""
    t = A([1.16, 1.2, 1.2]); pl = [boite(L, 3, P / 3 - .1, .25, 1.15 if i == fin else 6, 'acajou', 'x', t * rng.uniform(.93, 1.07), uv0=rng.uniform(0, 200, 2), sans=('-y',) if i == fin else ()).tr((0, H - 1.5, (i - 1) * P / 3)) for i in range(3)]
    o = pl + [boite(6, H - 3, 6, .3, 8, 'acajou', 'y', t * .9, uv0=rng.uniform(0, 200, 2)).tr((sx * (L / 2 - 9), (H - 3) / 2, sz * (P / 2 - 8))) for sx in (-1, 1) for sz in (-1, 1)]
    o += [boite(L - 24, 10, 2.2, .2, 8, 'acajou', 'x', t * .88, uv0=rng.uniform(0, 200, 2)).tr((0, H - 8, sz * (P / 2 - 8))) for sz in (-1, 1)] + [boite(2.2, 10, P - 22, .2, 8, 'acajou', 'z', t * .88, uv0=rng.uniform(0, 200, 2)).tr((sx * (L / 2 - 9), H - 8, 0)) for sx in (-1, 1)]
    m = fusion(o); bord = np.clip((np.abs(m.P[:, 2]) - (P / 2 - 9)) / 9, 0, 1) * (m.P[:, 1] > H - .5); m.U = np.clip(m.U + .35 * bord + .6 * np.exp(-m.P[:, 1] / 6), 0, 1); return m

def chaise(rng, reprise=False):
    """Chaise de bureau en bois foncé, assise et dossier de vinyle noir ; reprise : un morceau de ruban sur l'assise fendue."""
    b = A([.62, .55, .5]); o = []; boite = lambda *a, **k: globals()['boite'](*a, **{'usure': .42, **k})
    for sx in (-1, 1):
        o.append(boite(3.4, 44, 3.4, .5, 8, 'acajou', 'y', b, uv0=rng.uniform(0, 99, 2)).tr((sx * 20, 22, 19), rx=-.04))
        pied = boite(3.2, 92, 4.2, .6, 6, 'acajou', 'y', b, uv0=rng.uniform(0, 99, 2)).tr((sx * 19.5, 46, -20)); o.append(pied.deformer(lambda q: q - np.stack([0 * q[:, 0], 0 * q[:, 0], 9.0 * (np.clip(q[:, 1] - 42, 0, 99) / 50) ** 1.6 + 5 * (np.clip(42 - q[:, 1], 0, 99) / 42) ** 2], 1)))
        o.append(boite(2.6, 5, 36, .4, 8, 'acajou', 'z', b, uv0=rng.uniform(0, 99, 2)).tr((sx * 19.8, 40, 0))); o.append(boite(2, 3, 36, .4, 8, 'acajou', 'z', b, uv0=rng.uniform(0, 99, 2)).tr((sx * 19.8, 17, 0)))
    o += [boite(37, 5, 2.6, .4, 8, 'acajou', 'x', b, uv0=rng.uniform(0, 99, 2)).tr((0, 40, z)) for z in (18.6, -18.6)]
    s = boite(42, 4.6, 41, 1.6, 5, 'vinyle', 'x', (1, 1, 1), usure=0).tr((0, 44.6, .5)); o.append(s.deformer(lambda q: q + np.stack([0 * q[:, 0], np.where(q[:, 1] > 44.6, 1.3 * (1 - (q[:, 0] / 21) ** 2) * (1 - (q[:, 2] / 21) ** 2) - 1.5 * np.exp(-((q[:, 0] / 11) ** 2 + ((q[:, 2] + 2) / 10) ** 2)), 0), 0 * q[:, 0]], 1)))
    if reprise: o.append(bande([[-14, 47.5, 7], [-4, 47.0, 8], [6, 47.1, 9.5], [15, 47.6, 11]], 4.6, 2, (.9, .9, .9)))
    d = boite(36.5, 21, 3.4, 1.3, 5, 'vinyle', 'x', (1, 1, 1), usure=0).tr((0, 76, -24.6)); o.append(d.deformer(lambda q: q + np.stack([0 * q[:, 0], 0 * q[:, 0], -3.2 * (1 - (q[:, 0] / 18) ** 2) - (q[:, 1] - 76) * .17 + np.where(q[:, 2] > -24.6, .8, 0) * (1 - (q[:, 0] / 18) ** 2)], 1)))
    return fusion(o)

def lampe():
    """Lampe d'architecte. La tête est rendue à part : elle éclaire."""
    g = couleur('#23262a'); base = tour([(0, 0), (9.2, 0), (9.6, .5), (9.4, 1.6), (8.4, 2.2), (1.6, 2.6), (1.4, 5.4), (0, 5.5)], 28, 'vinyle', (3.4, 3.5, 3.7)); a, c, d = A([0, 5, 0]), A([-13, 36, 1.5]), A([13, 58, 4]); o = [base]
    for s in (-1.1, 1.1): o += [tube([a + [0, 0, s], c + [0, 0, s]], .42, 8, 'metal', (1, 1, 1)), tube([c + [0, 0, s], d + [0, 0, s]], .42, 8, 'metal', (1, 1, 1))]
    for p in (a + [0, .4, 0], c, d): o.append(tube([p - [0, 0, 1.9], p + [0, 0, 1.9]], 1.0, 10, 'vinyle', (3, 3, 3)))
    for s in (-.55, .55): o.append(tube([a * .75 + c * .25 + [1.4, 0, s], a * .35 + c * .65 + [1.4, 0, s]], .3, 6, 'vinyle', (1.6, 1.6, 1.6)))
    tete = tour([(8.6, 0), (8.9, .1), (8.4, 3.4), (6.6, 7.2), (3.8, 9.8), (3.0, 12.6), (2.6, 13.4), (0, 13.6)], 28, 'vinyle', (3.4, 3.5, 3.7)); dedans = tour([(8.6, 0), (8.2, 3.3), (6.4, 7.0), (3.6, 9.5), (0, 9.7)], 28, 'papier', (1.05, 1.05, 1.05)); dedans.N *= -1; dedans.F = dedans.F[:, ::-1]
    amp = tour([(0, 1.6), (2.0, 2.2), (2.9, 4.2), (2.4, 6.2), (1.4, 7.6), (0, 7.8)], 14, 'tube'); return fusion(o), fusion([tete, dedans, amp]), d

# ---------------------------------------------------------------- fenêtre, murs, courant

def porte(rng, L=118, H=213):
    """Porte à deux battants, vernie comme les meubles, dans son cadre. Vue de la salle : fermée."""
    t = A([1.12, 1.08, 1.02]); u = lambda: rng.uniform(0, 200, 2); la = couleur('#b49a62'); w = L / 2 - .5
    o = [boite(8, H + .1, 6.5, .35, 9, 'acajou', 'y', t * .86, u()).tr((s * (L / 2 + 4.2), (H + .1) / 2, 1.2)) for s in (-1, 1)] + [boite(L + 16.4, 8, 6.5, .35, 9, 'acajou', 'x', t * .86, u()).tr((0, H + 4.2, 1.2))]
    for s in (-1, 1):
        x = s * L / 4; k = t * rng.uniform(.95, 1.05); o.append(boite(w, H - 1.2, 2.6, .15, 9, 'acajou', 'y', k * .92, u()).tr((x, H / 2 + .3, -.6)))
        o += [boite(9.5, H - 1.2, 1.5, .4, 9, 'acajou', 'y', k, u(), 1.1).tr((x + d * (w / 2 - 4.75), H / 2 + .3, 1.4)) for d in (-1, 1)] + [boite(w - 18.6, h, 1.5, .4, 9, 'acajou', 'x', k, u(), 1.1).tr((x, y, 1.38)) for y, h in ((10.5, 19), (86, 13), (142, 10), (H - 7.5, 12))]
        o += [tube([[s * (L / 2 - .1), y - 4.5, 2.2], [s * (L / 2 - .1), y + 4.5, 2.2]], .75, 8, 'metal', la) for y in (24, 108, 190)]   # gonds
    o += [boite(4.0, 21, .45, .15, 6, 'metal', 'y', la).tr((5.4, 101, 2.3)), tour([(0, 0), (1.3, 0), (1.1, 1.4), (1.0, 3.6), (0, 3.7)], 12, 'metal', la).tr((0, 0, 0), rx=np.pi / 2).tr((5.4, 106, 2.4)), tube([[5.4, 106, 5.4], [7.4, 105.9, 5.9], [15.6, 104.9, 5.6]], .85, 8, 'metal', la)]
    n = couleur('#0c0b0a'); o += [tour([(0, 0), (.42, 0), (.42, .12), (0, .13)], 10, 'metal', n).tr((0, 0, 0), rx=np.pi / 2).tr((5.4, 95.5, 2.5)), boite(.34, 1.5, .1, 0, 5, 'metal', 'y', n).tr((5.4, 94.6, 2.55))]
    o += [boite(9.5, 3.4, 1.0, .15, 6, 'metal', 'x', A(la) * .8).tr((5.2, 128, 2.6)), tube([[-1.5, 128, 3.6], [8.6, 128, 3.6]], .62, 8, 'metal', A(la) * .9), tube([[6.6, 128, 3.6], [6.6, 126.6, 5.2]], .42, 6, 'metal', A(la) * .9), boite(2.6, 4.2, 1.6, .2, 6, 'metal', 'y', A(la) * .8).tr((-3.2, 128, 2.8))]
    m = fusion(o); bois = np.isin(np.arange(len(m.P)), m.F[m.M == NUM['acajou']]); main = np.exp(-((m.P[:, 1] - 106) / 13) ** 2 - ((m.P[:, 0] - 5) / 13) ** 2) * bois; pied = np.exp(-m.P[:, 1] / 16) * bois
    m.T *= (1 - .42 * main - .22 * pied)[:, None].astype(F32); m.U = np.clip(m.U * .8 + .45 * np.exp(-m.P[:, 1] / 10), 0, 1); return m

def classeur(rng, L=46, P=62, H=133, t='#8d9184', noms=()):
    """Classeur d'acier à quatre tiroirs, peint, éraflé. noms : par tiroir, de haut en bas, None (porte-étiquette vide) ou (numéro du texte, angle)."""
    c = A(couleur(t)); h = (H - 8) / 4; o = [boite(L, H - 4, P - 2, .5, 8, 'metal', 'y', c, usure=.8).tr((0, H / 2 + 2, -1)), boite(L - 3, 4, P - 5, .1, 9, 'vinyle', 'x', (2, 2, 2)).tr((0, 2, -1))]
    for i in range(4):
        y = 5.6 + h * (i + .5); k = rng.normal(0, .1); d = abs(rng.normal(0, .55)); z = P / 2 + d; o.append(boite(L - 2.2, h - .9, 2.2, .5, 7, 'metal', 'x', c * rng.uniform(.95, 1.05), usure=1).tr((k, y, z - 1.2)))
        nom = noms[3 - i] if len(noms) > 3 - i else None; o += [boite(8.6, 4.6, .5, .12, 5, 'metal', 'x', (1, 1, .95)).tr((k, y + h * .2, z)), boite(7.4, 3.3, .1, 0, 5, 'metal', 'x', (.16, .15, .13)).tr((k, y + h * .2, z + .24))]
        if nom: e = nappe(lambda u, v: np.stack([(u - .5) * 7.2, (v - .5) * 3.1, .03 * np.sin(u * 5)], 1), 2, 1, 'texte', l=1, h=1); e.UV = np.stack([nom[0] + .002 + .996 * e.UV[:, 0], e.UV[:, 1]], 1); o.append(e.tr((0, 0, 0), rz=nom[1]).tr((k, y + h * .2, z + .36)))
        o += [tube([[k - 5.6, y - h * .1, z - .2], [k - 5.4, y - h * .1, z + 2.3], [k + 5.4, y - h * .1, z + 2.3], [k + 5.6, y - h * .1, z - .2]], .5, 8, 'metal', (1, 1, 1))]
    m = fusion(o); acier = np.isin(np.arange(len(m.P)), m.F[m.M == NUM['metal']]); m.U = np.where(acier, np.clip(m.U * 1.1 + .55 * np.exp(-m.P[:, 1] / 14) + .16, 0, 1), m.U).astype(F32); return m

def fenetre(rng, L=110, H=145, pas=9.2, ouverture=.72):
    """Fenêtre à lames de verre : cadre d'aluminium, lames inclinées, leviers. Plan z = 0, l'intérieur vers +z."""
    al = couleur('#a9adae'); v = []; o = []; n = max(1, round(L / 58)); lc = L / n
    o += [boite(L + 6, 4, 9, .25, 8, 'metal', 'x', al).tr((0, y, 0)) for y in (-2, H + 2)] + [boite(3.2, H, 9, .25, 8, 'metal', 'y', al).tr((x, H / 2, 0)) for x in np.linspace(-L / 2, L / 2, n + 1)]
    for c in range(n):
        x = -L / 2 + (c + .5) * lc; ang = ouverture + rng.normal(0, .05)
        for i in range(int(H // pas)):
            y = (i + .5) * pas + (H - pas * (H // pas)) / 2; a = ang + rng.normal(0, .02)
            v.append(boite(lc - 5.5, .55, 10.4, .08, 9, 'verre', 'x', (1, 1, 1), uv0=(rng.uniform(0, 50), 0)).tr((x, y, 0), rx=a))
            o += [boite(1.4, 1.0, 5.4, .15, 9, 'metal', 'z', A(al) * .8).tr((x + s * (lc / 2 - 3.4), y - .1, 0), rx=a) for s in (-1, 1)]
        o.append(boite(1.1, H * .82, .5, .1, 12, 'metal', 'y', A(al) * .9).tr((x + lc / 2 - 2.6, H / 2, 3.0))); o.append(tube([[x + lc / 2 - 3, H * .42, 3.2], [x + lc / 2 - 3, H * .42, 6.5], [x + lc / 2 - 3, H * .42 - 9, 8.2]], .45, 6, 'metal', al))
    return fusion(o), fusion(v)

def grille(L=110, H=145, m=18.4):
    """Grille de fer derrière la vitre : barreaux et cercles, comme sur la photographie."""
    f = couleur('#1d1f22'); o = [boite(1.1, H, 1.1, .1, 20, 'metal', 'y', f).tr((x, H / 2, 0)) for x in np.arange(-L / 2, L / 2 + 1, m)] + [boite(L, 1.2, 1.2, .1, 20, 'metal', 'x', f).tr((0, y, 0)) for y in (6, H / 2, H - 6)]
    for x in np.arange(-L / 2 + m / 2, L / 2, m):
        for y in (H * .28, H * .72): w = np.linspace(0, 2 * np.pi, 19)[:-1]; o.append(tube(np.stack([x + 7.4 * np.cos(w), y + 7.4 * np.sin(w), 0 * w], 1), .5, 5, 'metal', f, ferme=True))
    return fusion(o)

def climatiseur(rng, L=62, H=39):
    """Climatiseur encastré bas, grille noire, cadre de bois peint en jaune."""
    g = couleur('#c9c6bb'); n = couleur('#14161a'); j = couleur('#c79a35'); o = [boite(L, H, 16, .9, 8, 'metal', 'x', g).tr((0, H / 2, 6)), boite(L * .66, H * .70, .6, .1, 10, 'metal', 'x', n).tr((-L * .13, H * .44, 14.1))]
    o += [boite(L * .66, .5, 1.5, .1, 12, 'metal', 'x', A(n) * 1.5).tr((-L * .13, H * .44 + y, 14.7), rx=.5) for y in np.linspace(-H * .33, H * .33, 15)] + [boite(1.2, H * .70, 1.4, .1, 10, 'metal', 'y', A(n) * 1.4).tr((x, H * .44, 14.8)) for x in (-L * .46, -L * .13, L * .20)]
    o += [boite(L * .72, .4, 1.2, .08, 12, 'metal', 'x', A(g) * .7).tr((-L * .1, H * .88 + y, 14.3), rx=-.4) for y in (-1.6, 0, 1.6)] + [boite(L * .2, H * .5, .5, .1, 10, 'metal', 'x', A(g) * .82).tr((L * .35, H * .42, 14.2))]
    o += [tour([(0, 0), (2.2, 0), (2.1, 1.4), (1.8, 1.7), (0, 1.8)], 14, 'metal', n).tr((L * .35, H * y, 14.3), rx=np.pi / 2) for y in (.55, .33)]
    o += [boite(L + 9, 4.6, 6, .3, 9, 'metal', 'x', j).tr((0, y, 1.8)) for y in (-2.3, H + 2.3)] + [boite(4.6, H, 6, .3, 9, 'metal', 'y', j).tr((s * (L / 2 + 2.3), H / 2, 1.8)) for s in (-1, 1)]
    return fusion(o)

def prise(): g = couleur('#d8d4c6'); return fusion([boite(8, 8, 3.6, .5, 9, 'metal', 'x', g).tr((0, 0, 1.8)), tour([(0, 0), (1.9, 0), (1.7, .5), (0, .5)], 14, 'vinyle', (2, 2, 2)).tr((0, 0, 3.6), rx=np.pi / 2)])
def tube_neon(L=122): b = couleur('#cfcdc4'); return fusion([boite(L + 5, 4.4, 6.4, .5, 9, 'metal', 'x', b).tr((0, -2.2, 0))] + [boite(2.2, 4.4, 3.2, .3, 9, 'metal', 'x', b).tr((s * (L / 2 + 1), -6, 0)) for s in (-1, 1)]), tube([[-L / 2, -7.2, 0], [L / 2, -7.2, 0]], 1.5, 12, 'tube')

# ---------------------------------------------------------------- papiers

JAUNES = [couleur(c) for c in ('#f2e6c8', '#e9d6ac', '#dfc490', '#d3b27a', '#efe4d0', '#c9a56c', '#e8e6df', '#dcdad3', '#cfcdc5', '#efece4', '#d9d3c6', '#e3e1da')]   # papiers jaunis, gris de presse, blancs cassés
def jauni(rng, k=.35): c = A(JAUNES[rng.integers(len(JAUNES))]); c = c / c.max(); return (c * k + (1 - k)) * rng.uniform(.84, 1.06)

def couche(rng, l, p, e, n=4, dessus=False, rebord=.22, irreg=.17):
    """Un paquet de journaux pliés : tour arrondi, bords irréguliers. Fermé sur les côtés ; `dessus` ajoute la page visible."""
    x = np.linspace(-1, 1, n + 1)[:-1]; pt = np.concatenate([np.stack([x, 0 * x - 1], 1), np.stack([0 * x + 1, x], 1), np.stack([-x, 0 * x + 1], 1), np.stack([0 * x - 1, -x], 1)]); N0 = np.concatenate([np.tile(q, (n, 1)) for q in ([0, -1], [1, 0], [0, 1], [-1, 0])]).astype(float)
    coin = np.arange(4) * n; N0[coin] = N0[coin] + N0[coin - 1]; pt = pt * A([l / 2, p / 2]); pt[coin] *= 1 - .9 / max(l, p); m = len(pt); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.vstack([pt, pt[:1]]), axis=0), axis=1))])
    r = min(rebord * e, 1.0); rang = [(0, r * 1.1, -.9), (.28 * e, 0, -.25), (.72 * e, 0, .25), (e, r * 1.1, .9)]; P, N, UV = [], [], []; jeu = rng.normal(0, irreg, (4, m)); jeu[1:3] = (jeu[1:3] + jeu[1:2]) / 2; u0, v0 = rng.uniform(0, 40), rng.uniform(0, 20)
    for i, (y, d, ny) in enumerate(rang):
        q = pt - unit(N0) * (d + jeu[i])[:, None]; q = np.vstack([q, q[:1]]); nn = np.vstack([N0, N0[:1]]); P.append(np.stack([q[:, 0], np.full(m + 1, y), q[:, 1]], 1)); N.append(unit(np.stack([nn[:, 0], np.full(m + 1, ny), nn[:, 1]], 1))); UV.append(np.stack([s + u0, np.full(m + 1, v0 + y)], 1))
    o = [Maille(np.concatenate(P), np.concatenate(N), np.concatenate(UV), quads(3, m), 'tranche')]
    h = P[3][:-1]; c = A([[0, e + .05, 0]]); i = np.arange(m); q = np.concatenate([c, h]); o.append(Maille(q, np.tile([0, 1, 0], (m + 1, 1)), q[:, [0, 2]] + rng.uniform(0, 60, 2), np.stack([0 * i, i + 1, (i + 1) % m + 1], 1), 'imprime' if dessus else 'papier'))
    if not dessus: b = P[0][:-1]; q = np.concatenate([A([[0, .0, 0]]), b]); o.append(Maille(q, np.tile([0, -1, 0], (m + 1, 1)), q[:, [0, 2]], np.stack([0 * i, i + 1, (i + 1) % m + 1], 1), 'papier'))
    return orienter(fusion(o))

def saillie(z, k=1.7, bute=2.1): return z + np.sign(z) * k * np.clip(abs(z) - .8, 0, bute)   # un tirage ordinaire reste sage ; les plus écartés dépassent franchement
def tasser(ep, h, k=1.6):
    """Des épaisseurs plus inégales que le tirage, et plus minces en bas, sous le poids du reste."""
    e = ep ** k * np.linspace(.74, 1.16, len(ep)); return np.maximum(e / e.sum(), .055) / np.maximum(e / e.sum(), .055).sum() * h

def liasse(rng, l=34, p=27, h=13, n=6, fin=4, corde=4, ficelle=True, desordre=1.0):
    """Paquet de journaux ficelé en croix : la ficelle serre, les coins remontent."""
    ep = tasser(rng.dirichlet(np.ones(n) * 7), h); y = 0; o = []; t0 = jauni(rng); d = min(desordre, 1.7)
    for i, e in enumerate(ep):
        m = couche(rng, l + rng.normal(0, .7 * desordre), p + rng.normal(0, .7 * desordre), e, fin, i == n - 1).teinter(t0 * jauni(rng, .22)); o.append(m.tr((rng.normal(0, .55 * desordre), y, .55 * d * saillie(rng.normal())), ry=.022 * desordre * saillie(rng.normal(), .7))); y += e * .985
    if fin >= 4:   # la page du dessus suit la forme
        m = o[-1]; o[-1] = m
    m = fusion(o); x0, z0 = rng.normal(0, 1.6), rng.normal(0, 1.4); fl = onde(rng, .20, 20); c1, c2, rem = rng.uniform(.04, .09), rng.uniform(.03, .08), rng.uniform(.1, .7)
    def f(q):
        k = q[:, 1] / h; s = c1 * np.exp(-((q[:, 0] - x0) / 2.4) ** 2) + c2 * np.exp(-((q[:, 2] - z0) / 2.2) ** 2) if ficelle else 0; r = (q[:, 0] / l * 2) ** 2 * (q[:, 2] / p * 2) ** 2
        return np.stack([q[:, 0] + .12 * np.sin(q[:, 1] * .9), q[:, 1] * (1 - s) + k * (rem * r + fl(q) - .5 * creux * (1 - r)), q[:, 2] + pente * k], 1)
    creux, pente = min(1, abs(x0) * .55), z0 * .5
    m = m.deformer(f)
    if ficelle:
        t = A(couleur('#cdb98f')) * rng.uniform(.75, 1.1); r = .17
        def boucle(axe, c, a):
            k = 5; w = np.linspace(-1, 1, k); L = a / 2 + .25; haut = np.stack([w * L, np.full(k, h + .12)], 1); q = np.concatenate([haut, [[L, h * .62], [L, h * .3]], np.stack([-w[::2] * L, np.full(3, -.02)], 1), [[-L, h * .3], [-L, h * .62]]]); P = np.zeros((len(q), 3)); P[:, axe] = q[:, 0]; P[:, 1] = q[:, 1]; P[:, 2 - axe] = c; return f(P)
        o = [tube(boucle(2, x0, p), r, corde, teinte=t, ferme=True), tube(boucle(0, z0, l), r, corde, teinte=t, ferme=True)]
        g = f(A([[x0, h + .3, z0]]))[0]
        if fin >= 4: o += [tour([(0, -.3), (.42, 0), (.3, .35), (0, .45)], 6, 'ficelle', t).tr(g)] + [tube([g, g + A([np.cos(a) * 2.2, .5, np.sin(a) * 2.2]), g + A([np.cos(a + .3) * 5, .1, np.sin(a + .3) * 5])], r * .9, 3, teinte=t) for a in rng.uniform(0, 6.28, 2)]
        m = fusion([m] + o)
    return m

def journal(rng, l=29, h=41, e=.7, nu=6, nv=8, courbe=1.0, mat='imprime'):
    """Un journal souple, à plat, première page vers le haut. Origine au centre ; tête vers -z. Rend une fonction de pose et la maille."""
    a = onde(rng, .35 * courbe, 16); m = nappe(lambda u, v: np.stack([(u - .5) * l, 0 * u, (.5 - v) * h], 1), nu, nv, mat, l=l, h=h, epais=e, dos='papier'); m.U[:] = 0
    n = np.abs(m.N[:, 1]) < .5; k = n[m.F].mean(1) > .5; m.M[k] = NUM['tranche']; m.UV[n] = np.stack([m.P[n, 0] + m.P[n, 2], m.P[n, 1]], 1)
    return m.deformer(lambda q: q + np.stack([0 * q[:, 0], a(q) + .25 * courbe * (q[:, 0] / l * 2) ** 2, 0 * q[:, 0]], 1))

class Relief:
    """Hauteur de ce qui est déjà posé, vue de dessus : un journal qu'on lâche épouse ce qu'il y a dessous."""
    def __init__(s, x0, z0, l, p, pas=.8, sol=0.0): s.x0, s.z0, s.d = x0, z0, pas; s.h = np.full((int(p / pas) + 1, int(l / pas) + 1), sol, F32)
    def copie(s): c = Relief.__new__(Relief); c.x0, c.z0, c.d, c.h = s.x0, s.z0, s.d, s.h.copy(); return c
    def lire(s, x, z):
        i = np.clip(((z - s.z0) / s.d), 0, s.h.shape[0] - 1.001); j = np.clip(((x - s.x0) / s.d), 0, s.h.shape[1] - 1.001); a, b = i.astype(int), j.astype(int); u, v = i - a, j - b; H = s.h
        return (H[a, b] * (1 - v) + H[a, b + 1] * v) * (1 - u) + (H[a + 1, b] * (1 - v) + H[a + 1, b + 1] * v) * u
    def poser(s, m, faces=None):
        """Ajoute une maille : chaque triangle relève la carte."""
        for t in m.P[m.F if faces is None else m.F[faces]]:
            lo, hi = t.min(0), t.max(0); i0, i1 = int(max(0, (lo[2] - s.z0) // s.d)), int(min(s.h.shape[0] - 1, (hi[2] - s.z0) // s.d + 1)); j0, j1 = int(max(0, (lo[0] - s.x0) // s.d)), int(min(s.h.shape[1] - 1, (hi[0] - s.x0) // s.d + 1))
            if i1 < i0 or j1 < j0: continue
            Z, X = np.meshgrid(s.z0 + np.arange(i0, i1 + 1) * s.d, s.x0 + np.arange(j0, j1 + 1) * s.d, indexing='ij'); a, b, c = t[:, [0, 2]]; d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
            if abs(d) < 1e-6: continue
            u = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Z - a[1])) / d; v = ((b[0] - a[0]) * (Z - a[1]) - (X - a[0]) * (b[1] - a[1])) / d; k = (u >= -.02) & (v >= -.02) & (u + v <= 1.02); y = t[0, 1] + u * (t[1, 1] - t[0, 1]) + v * (t[2, 1] - t[0, 1]); H = s.h[i0:i1 + 1, j0:j1 + 1]; H[k] = np.maximum(H[k], y[k])

def draper(rng, rel, x, z, ry, l=29, h=41, e=.7, nu=7, nv=9, raide=.55, mat='imprime', tours=260, cornes=0.0, froisse=.12, feuillets=None):
    """Laisse tomber un journal sur ce qui est déjà là : il plie sous son poids, retenu par sa raideur."""
    U, V = np.meshgrid(np.linspace(-.5, .5, nu + 1) * l, np.linspace(-.5, .5, nv + 1) * h, indexing='ij'); c, s = np.cos(ry), np.sin(ry); X, Z = x + U * c + V * s, z - U * s + V * c
    S = np.maximum.reduce([rel.lire(X + (i * l / nu) * c + (j * h / nv) * s, Z - (i * l / nu) * s + (j * h / nv) * c) for i in (-.6, -.3, 0, .3, .6) for j in (-.6, -.3, 0, .3, .6)]) + e / 2 + .06; y = np.full_like(S, S.max() + .4); poids = .055 * (1 - raide) + .012
    for k in range(tours):
        q = np.pad(y, 2, mode='reflect', reflect_type='odd'); vois = (q[1:-3, 2:-2] + q[3:-1, 2:-2] + q[2:-2, 1:-3] + q[2:-2, 3:-1]) / 4; y = np.maximum(S, y * .35 + vois * .65 - poids)
    y = y + rng.normal(0, froisse, y.shape) * np.minimum(1, (y - S) * 2 + .25)
    if cornes: i, j = rng.choice([0, -1]), rng.choice([0, -1]); y[i, j] += cornes; y[i, (1 if j == 0 else -2)] += cornes * .3; y[(1 if i == 0 else -2), j] += cornes * .3
    P = np.stack([X, y, Z], -1); du = np.gradient(P, axis=0); dv = np.gradient(P, axis=1); N = unit(np.cross(dv, du))
    m = coque(P, N, l, h, e, mat, feuillets); m.pose = (x, z, ry); rel.poser(m); return m

def tranche_pliee(q, n, u, s, e, rng):
    """Un dos rond à gauche, trois cahiers décalés sur les bords libres. Les deux lèvres rejoignent les faces."""
    # La tangente au coin tient compte des deux côtés. Le premier point revient à la fin pour raccorder les UV.
    tangente = np.roll(q[:-1], -1, axis=0) - np.roll(q[:-1], 1, axis=0)
    m = unit(np.cross(tangente, n[:-1]))
    if np.sum(m * (q[:-1] - q[:-1].mean(0))) < 0: m = -m
    m = np.vstack([m, m[0]])
    libre = np.minimum(1, u * 4)
    # L'écart entre les cahiers s'accentue vers les coins. Aucun tirage dans la suite qui place les signets.
    phase = rng.uniform(0, 2 * np.pi, 3)
    onde = np.sin(2 * np.pi * s[:, None] / s[-1] * [2, 3, 5] + phase)
    saillie = (.32 + .16 * onde + .24 * u[:, None]) * libre[:, None]
    P, N, UV, T = [], [], [], []
    for y, cahier, pente, ton in ((.5, None, .8, 1), (.41, 0, .35, 1.15), (.22, 0, -.45, .94),
                                  (.19, None, 0, .48), (.13, 1, .5, 1.1), (-.12, 1, -.45, .9),
                                  (-.16, None, 0, .51), (-.22, 2, .5, 1.06), (-.42, 2, -.4, .9), (-.5, None, -.8, 1)):
        pli = .34 * (1 - 4 * y * y)
        bord = saillie[:, cahier] if cahier is not None else 0
        P.append(q + e * (y * n + ((1 - libre) * pli + bord)[:, None] * m))
        N.append(unit(m + ((1 - libre) * 2 * y + libre * pente)[:, None] * n))
        UV.append(np.stack([s, np.full_like(s, (y + .5) * e)], 1))
        T.append(1 + (ton - 1) * libre)
    return Maille(np.vstack(P), np.vstack(N), np.vstack(UV), quads(len(P) - 1, len(q) - 1),
                  'tranche', np.concatenate(T)[:, None])

def coque(P, N, l, h, e, mat='imprime', feuillets=None):
    """Grille de points → feuille épaisse : dessus imprimé, dessous et chants de papier."""
    nu, nv = P.shape[0] - 1, P.shape[1] - 1; u, v = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1), indexing='ij'); uv = np.stack([u.ravel() * l, v.ravel() * h], 1); p, n = P.reshape(-1, 3), N.reshape(-1, 3); F = quads(nu, nv)
    a = Maille(p + n * e / 2, n, uv, F, mat); b = Maille(p - n * e / 2, -n, uv, F, 'papier'); idx = np.arange((nu + 1) * (nv + 1)).reshape(nu + 1, nv + 1); t = np.concatenate([idx[:, 0], idx[-1, 1:], idx[-2::-1, -1], idx[0, -2::-1]]); q = p[t]; s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))])
    if feuillets is not None:
        bord = tranche_pliee(q, n[t], u.ravel()[t], s, e, feuillets)
    else:
        m = unit(np.cross(np.gradient(q, axis=0), n[t])); m *= np.sign(((q - p.mean(0)) * m).sum(1, keepdims=True) + 1e-9); k = len(t); Q = np.concatenate([q + n[t] * e / 2, q + m * e * .22, q - n[t] * e / 2]); NN = np.concatenate([unit(m + n[t] * .7), m, unit(m - n[t] * .7)]); UV = np.concatenate([np.stack([s, 0 * s + e], 1), np.stack([s, 0 * s + e / 2], 1), np.stack([s, 0 * s], 1)])
        bord = Maille(Q, NN, UV, quads(2, k - 1), 'tranche')
    r = orienter(fusion([a, b, bord])); r.n_dessus = (nu + 1) * (nv + 1); return r

# ---------------------------------------------------------------- cartons

def bande(pts, l, axe, teinte=(1, 1, 1), e=.06, mat='ruban'):
    """Ruban adhésif qui suit une ligne brisée, large de l le long d'un axe."""
    p = A(pts, float); w = np.zeros(3); w[axe] = l / 2; d = np.gradient(p, axis=0); n = unit(np.cross(d, w)); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); c = p.mean(0) * 0; n *= np.sign((n * (p - c)).sum(1, keepdims=True) + 1e-9)
    P = np.stack([p - w, p, p + w], 1) + n[:, None] * e; return orienter(Maille(P, np.repeat(n[:, None], 3, 1), np.stack(np.broadcast_arrays(s[:, None], A([0, l / 2, l])[None]), -1), quads(len(p) - 1, 2), mat, teinte))

def carton(rng, L=42, P=32, H=30, rabats=None, ep=.45, vecu=.6, teinte=None, scotch=True, pas=6):
    """Carton ondulé. rabats : None (fermé) ou quatre angles d'ouverture (avant, arrière, gauche, droite), en radians."""
    t = A(teinte if teinte is not None else (1, 1, 1)) * rng.uniform(.88, 1.06); uv = lambda: rng.uniform(0, 60, 2); o = []
    o += [boite(L, H, ep, .12, pas, 'carton', 'y', t, uv(), .5).tr((0, H / 2, s * (P - ep) / 2)) for s in (-1, 1)] + [boite(ep, H, P - 2 * ep, .12, pas, 'carton', 'y', t, uv(), .5).tr((s * (L - ep) / 2, H / 2, 0)) for s in (-1, 1)] + [boite(L - 1, ep, P - 1, .1, 12, 'carton', 'x', t, uv(), .3).tr((0, ep / 2 + .1, 0))]
    b = rng.uniform(.4, 1.3) * vecu; b2 = rng.uniform(.3, 1.0) * vecu; tas = rng.uniform(.0, .8) * vecu; w = onde(rng, .35 * vecu, 12); ecr = rng.uniform(0, 1.6, 4) * vecu
    def f(q):
        x, y, z = q[:, 0] / (L / 2), q[:, 1] / H, q[:, 2] / (P / 2); g = 4 * y * (1 - y) * .8 + .25 * y; k = w(q)
        r = np.stack([q[:, 0] + np.sign(x) * np.abs(x) ** 3 * (b2 * g * (1 - z ** 2)) + k * .4, q[:, 1] - tas * y * (1 - x ** 2) * .5, q[:, 2] + np.sign(z) * np.abs(z) ** 3 * (b * g * (1 - x ** 2)) + k * .4], 1)
        for i, (sx, sz) in enumerate(((-1, -1), (1, -1), (-1, 1), (1, 1))): c = np.clip(1 - np.hypot(x - sx, z - sz) / .35, 0, 1) * np.clip((y - .75) / .25, 0, 1); r[:, 1] -= ecr[i] * c; r[:, 0] -= sx * ecr[i] * .5 * c
        return r
    m = fusion(o).deformer(f); o = [m]
    for i, (axe, s) in enumerate(((2, 1), (2, -1), (0, -1), (0, 1))):   # avant, arrière, gauche, droite
        long = (L if axe == 2 else P) - .7; p = P / 2 - .15; a = (rabats[i] if rabats is not None else (0.0 if axe == 2 else 0.0)); bas = 0 if axe == 2 else -.5
        r = boite(long, ep, p, .12, pas, 'carton', 'z', t * 1.02, uv(), .8).tr((0, 0, -p / 2)); k = rng.normal(0, .004) * vecu * 2 + (.006 if rabats is not None else 0); v = rng.normal(0, .06) * vecu; cote = 1 if v > 0 else -1; use = (0 if rabats is None else 1) * vecu
        def plier(q):   # le bord libre gondole ; un coin, toujours pris par la même main, a gardé le pli
            b = np.clip(-q[:, 2] / p, 0, 1); a_ = q[:, 0] / long * 2; coin = np.clip((a_ * cote + b * 1.1 - 1.32) / .78, 0, 1); g_ = .55 * np.sin(a_ * 2.6 + v * 40) + .28 * np.sin(a_ * 6.1 + k * 900)
            if a > 4.2: g_ = -np.abs(g_) - 2.9   # un rabat qui pend s'écarte du carton : il ne peut pas entrer dedans
            return q + np.stack([0 * q[:, 0], k * q[:, 2] ** 2 + v * q[:, 0] / long * -q[:, 2] * .3 + use * (b ** 1.15 * g_ - 2.5 * coin ** 1.35), use * 1.1 * coin ** 1.5], 1)
        r = r.deformer(plier); ca, sa = np.cos(a), np.sin(a); r = r.deformer(lambda q: np.stack([q[:, 0], q[:, 1] * ca - q[:, 2] * sa, q[:, 1] * sa + q[:, 2] * ca], 1)); y = H - ecr.mean() * .3 + (.1 if rabats is None else 0) + bas
        o.append(r.tr((0, y, s * (P / 2 - .2)), ry=0 if s > 0 else np.pi) if axe == 2 else r.tr((s * (L / 2 - .2), y, 0), ry=np.pi / 2 if s > 0 else -np.pi / 2))
    if scotch and rabats is None:
        y = H + .3; o.append(bande([[-L / 2 - .5 - b2 * .4, H - 6.5, 0], [-L / 2 - .4, H - .6, 0], [-L / 2 + .5, y, 0], [0, y - tas * .3, 0], [L / 2 - .5, y, 0], [L / 2 + .4, H - .6, 0], [L / 2 + .5 + b2 * .4, H - 6.5, 0]], 4.8, 2, (1, 1, 1)))
        if rng.random() < .6: z = rng.uniform(-P * .3, P * .3); o.append(bande([[x, y + .06, z + (x / L) * rng.uniform(-3, 3)] for x in np.linspace(-L * .3, L * .35, 3)], 4.8, 2))
    return fusion(o)

def etiquette_collee(m, l, h, x, y, nu=8, nv=3, dz=.10):
    """Étiquette collée sur la face avant (+z) d'un carton bombé : elle en suit la courbe."""
    t = m.P[m.F]; n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); t = t[n[:, 2] > .3 * np.linalg.norm(n, axis=1)]; a, b, c = t[:, 0], t[:, 1], t[:, 2]; d = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (b[:, 1] - a[:, 1])
    def face(px, py): u = ((px - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (py - a[:, 1])) / d; v = ((b[:, 0] - a[:, 0]) * (py - a[:, 1]) - (px - a[:, 0]) * (b[:, 1] - a[:, 1])) / d; k = (u >= -1e-4) & (v >= -1e-4) & (u + v <= 1.0001); return (a[k, 2] + u[k] * (b[k, 2] - a[k, 2]) + v[k] * (c[k, 2] - a[k, 2])).max()
    return nappe(lambda u, v: np.stack([x + (u - .5) * l, y + (v - .5) * h, np.array([face(p, q) for p, q in zip(np.ravel(x + (u - .5) * l), np.ravel(y + (v - .5) * h))]).reshape(np.shape(u)) + dz], 1), nu, nv, 'texte', l=1, h=1)

def ramette(rng, L=31.5, P=22.5, H=26, bande_c=None):
    """Boîte de papier à couvercle. Le bandeau reste brun, vert ou ocre : le bleu est réservé."""
    b = A(couleur('#dcd8cd')) / A(couleur('#b38a5f')) * 1.0; c = A(couleur(bande_c or ['#7d3b2c', '#4f6a4a', '#b98a3a', '#6b625a'][rng.integers(4)])) / A(couleur('#b38a5f')); o = [boite(L, H * .8, P, .3, 7, 'carton', 'y', b, rng.uniform(0, 50, 2), .6).tr((0, H * .4, 0)), boite(L + 1, H * .32, P + 1, .35, 7, 'carton', 'x', c, rng.uniform(0, 50, 2), .8).tr((0, H * .86, 0))]
    w = onde(rng, .25, 12); return fusion(o).deformer(lambda q: q + unit(q * [1, 0, 1]) * w(q)[:, None])

# ---------------------------------------------------------------- présentoir à revues
PRES = dict(l=48.6, joue=1.9, pente=.27, y=9.5, z=12.5, long=110, rangs=(2.0, 38.5, 75.0), haut=118)   # largeur, épaisseur des joues, inclinaison, pied et longueur du pupitre, places des tablettes le long de la pente

def presentoir(rng):
    """Un présentoir de menuisier : deux joues, quatre planches inclinées, trois tablettes et leur rebord. Face vers +z, posé sur le sol."""
    q = PRES; L, e, a = q['l'], q['joue'], q['pente']; li = L - 2 * e; ta = np.tan(a); zb = -18.5; o = []; uv = lambda: rng.uniform(0, 100, 2); t = lambda: np.array([1.0, .97, .94]) * rng.uniform(.80, 1.04)
    zf = lambda y: q['z'] + 6.4 / np.cos(a) - (y - q['y']) * ta   # le bord avant d'une joue suit la pente
    for sg in (-1, 1):
        x = sg * (li + e) / 2; k = t(); d = uv(); b = .34
        for c in (-1, 1): o.append(nappe(lambda u, v, c=c: np.stack([0 * u + x + c * e / 2, v * 116, zb + (u if c < 0 else 1 - u) * (zf(v * 116) - b - zb)], 1), 5, 14, 'acajou', k, l=36, h=116, uv0=d)); o.append(nappe(lambda u, v, c=c: np.stack([x + c * (e / 2 - b * (u if c < 0 else 1 - u)), v * 116, zf(v * 116) - b * (1 - (u if c < 0 else 1 - u))], 1), 1, 14, 'acajou', k * 1.25, l=.6, h=116, uv0=d, usure=1.0))
        o.append(nappe(lambda u, v: np.stack([x + (u - .5) * (e - 2 * b), v * 116, zf(v * 116)], 1), 1, 14, 'acajou', k, l=e, h=120, uv0=uv(), usure=.8)); o.append(nappe(lambda u, v: np.stack([x + (.5 - u) * e, v * 116, 0 * u + zb], 1), 1, 14, 'acajou', k, l=e, h=116, uv0=uv(), usure=.6))
    p = [boite(li / 4 - .14, q['long'], 1.2, .14, 9, 'acajou', 'y', t(), uv(), .7).tr(((i - 1.5) * li / 4, q['long'] / 2, -.6 - rng.uniform(0, .22))) for i in range(4)]
    for y in q['rangs']: k = t(); p += [boite(li, 1.5, 6.0, .26, 8, 'acajou', 'x', k, uv(), .8).tr((0, y - .75, 3.0)), boite(L, 4.6, 1.1, .36, 8, 'acajou', 'x', k, uv(), 1.0).tr((rng.normal(0, .15), y + 1.1, 6.6), rz=rng.normal(0, .004))]
    o.append(fusion(p).tr((0, q['y'], q['z']), rx=-a)); k = t()
    for l, h, p_, y, z in ((L + 1.6, 1.9, 12.4, 117.05, -14.6), (li, 8.0, 1.4, 4.4, zf(4) - 3.2), (li, 7.0, 1.6, 101, zb + .8), (li, 7.0, 1.6, 13, zb + .8)): o.append(boite(l, h, p_, .40, 8, 'acajou', 'x', k, uv(), .9).tr((0, y, z)))
    return fusion(o)

def au_pupitre(P): a = PRES['pente']; return P @ rot(0, -a).T + np.array([0, PRES['y'], PRES['z']])   # (x, le long de la pente, écart au bois) → repère du présentoir

def revue(rng, e, pied, tete, penche, corne=0.0, l=21.0, h=29.7, nu=6, nv=10):
    """Un magazine debout sur sa tablette, appuyé aux planches : le pied avance, le haut retombe s'il est mince. Grille [gauche → droite, tête → pied], dans le repère de la pente."""
    u, v = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(1, 0, nv + 1), indexing='ij'); w = onde(rng, .10, 11); x, y = (u - .5) * l, v * h
    z = e / 2 + .15 + pied * (1 - v) ** 1.5 + tete * np.clip((v - .5) / .5, 0, 1) ** 2.2 + .55 * np.clip((u - .55) / .45, 0, 1) ** 2 + corne * np.clip(1 - np.hypot((1 - u) * l, (1 - v) * h) / 9.5, 0, 1) ** 1.6 + np.abs(w(np.stack([x, y, 0 * x], -1)))
    c, s = np.cos(penche), np.sin(penche); return np.stack([x * c - y * s, x * s + y * c + abs(s) * l / 2, z], -1)

def deplie(rng, a0, a1, tors, pli=.12, l=29.7, h=42.0, nu=8, nv=14):
    """Un journal grand ouvert en hauteur, debout dans un carton : il part en arrière (a0), se courbe (a1), un bord plus que l'autre (tors), et garde le pli du milieu. Grille [gauche → droite, tête → pied], pied à l'origine."""
    u, k = np.meshgrid(np.linspace(-1, 1, nu + 1), np.arange(nv + 1), indexing='ij'); s = np.linspace(0, h, nv + 1); d = h / nv; f = a0 + a1 * (1 + tors * u) * (k / nv) ** 2.2 + pli * np.clip((k / nv - .5) * 9, -1, 1)
    y = np.concatenate([np.zeros((nu + 1, 1)), np.cumsum(np.cos((f[:, 1:] + f[:, :-1]) / 2) * d, 1)], 1); z = -np.concatenate([np.zeros((nu + 1, 1)), np.cumsum(np.sin((f[:, 1:] + f[:, :-1]) / 2) * d, 1)], 1); x = u * l / 2; w = onde(rng, .22, 10)
    P = np.stack([x, y, z + .5 * u ** 2 * (k / nv) + w(np.stack([x, y, 0 * x], -1)) * np.minimum(1, k / 4)], -1); return P[:, ::-1]

# ---------------------------------------------------------------- volumes reliés

def volume(rng, H=42.0, D=31.0, T=6.4, genre='toile', teinte=(1, 1, 1), fin=True, cahiers=False):
    """Volume couché : dos vers +z, pied vers +x (les signets en sortent), plat supérieur en haut. y de 0 à T."""
    e, c = .34, .42; o = []; t = A(teinte); dosm = 'cuir' if genre != 'toile' else 'toile'; plat = 'marbre' if genre == 'marbre' else 'toile' if genre == 'toile' else 'cuir'; tp = (1, 1, 1) if genre == 'marbre' else t; pas = 11 if fin else 16; bd = 6.2 if genre == 'marbre' else 0; ch = 1.0
    for s in (0, 1):   # les deux plats, et la bande de cuir près du dos
        y = T - e / 2 if s else e / 2; zf, zd = -D / 2, D / 2 - ch
        if bd: o.append(boite(H, e, D - ch - bd, .12, pas, plat, 'x', tp, rng.uniform(0, 30, 2)).tr((0, y, (zf + zd - bd) / 2))); o.append(boite(H + .02, e + .05, bd, .12, pas, 'cuir', 'x', t, rng.uniform(0, 30, 2)).tr((0, y, zd - bd / 2)))
        else: o.append(boite(H, e, D - ch, .12, pas, plat, 'x', tp, rng.uniform(0, 30, 2)).tr((0, y, (zf + zd) / 2)))
        if genre == 'marbre':
            for sx in (-1, 1): q = 5.2; yy = y + (e / 2 + .03) * (1 if s else -1); o.append(orienter(Maille([[sx * H / 2, yy, zf], [sx * (H / 2 - q), yy, zf], [sx * H / 2, yy, zf + q]], [[0, 1 if s else -1, 0]] * 3, [[0, 0], [q, 0], [0, q]], [[0, 1, 2]], 'cuir', t, 0)))
    # dos arrondi, nerfs, mors : un seul profil étiré le long du volume
    nerfs = [] if genre == 'toile' else list(np.linspace(-H * .36, H * .36, 5)); xs = np.unique(np.concatenate([np.linspace(-H / 2, H / 2, 5 if fin else 3), [-H / 2 + .5, H / 2 - .5]] + ([[n - .5, n, n + .5] for n in nerfs] if fin else []))); k = 7 if fin else 5; w = np.linspace(0, np.pi, k)
    prof = [(D / 2 - ch - .05, T - .02), (D / 2 - ch * .62, T - .32), (D / 2 - ch * .25, T - .16)] + [(D / 2 - .1 + (.55 + T * .10) * np.sin(a) ** .8, T / 2 + (T / 2 - .06) * np.cos(a)) for a in w] + [(D / 2 - ch * .25, .16), (D / 2 - ch * .62, .32), (D / 2 - ch - .05, .02)]; prof = A(prof); X, I = np.meshgrid(xs, np.arange(len(prof)), indexing='ij'); q = prof[I]
    bosse = np.zeros_like(X); rond = np.clip((q[..., 0] - (D / 2 - .2)) / .6, 0, 1)
    for n in nerfs: bosse += .24 * np.exp(-((X - n) / .3) ** 2) * rond
    bosse += -.22 * np.clip((np.abs(X) - (H / 2 - .55)) / .5, 0, 1) * rond; ctr = A([D / 2 - 1.2, T / 2]); dr = q - ctr; dr = dr / np.maximum(np.linalg.norm(dr, axis=-1, keepdims=True), .01); q = q + dr * bosse[..., None]; P = np.stack([X, q[..., 1], q[..., 0]], -1); N = unit(np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0))); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(prof, axis=0), axis=1))])
    N *= np.sign((N * np.stack([0 * X, dr[..., 1], dr[..., 0]], -1)).sum(-1).mean()); us = np.clip(bosse / .24, 0, 1) * .55 + np.clip((np.abs(X) - (H / 2 - 1.2)) / 1.2, 0, 1) * rond * .9; o.append(orienter(Maille(P, N, np.stack([s[I], X], -1), quads(len(xs) - 1, len(prof) - 1), dosm, t, us.ravel())))
    # le bloc des pages, en retrait ; la gouttière est creuse
    # Une seule maille en hauteur effacerait le creux. Resserrer le pas sur la tranche des volumes à prendre.
    maille = (pas, (T - 2 * e) / 5, pas) if cahiers else (pas if fin else 14)
    b = boite(H - 2 * c, T - 2 * e, D - c - .8, .08, maille, 'tranche', 'y', (1.08, 1.1, 1.14), rng.uniform(0, 20, 2), 0).tr((0, T / 2, c / 2 - .3))
    g = rng.uniform(.3, .8); w2 = onde(rng, .10, 9)
    def creux(q):
        v = q.copy()
        y = (q[:, 1] - T / 2) / (T / 2 - e)
        m = np.clip(-q[:, 2] / (D / 2), 0, 1) ** 6
        v[:, 2] += g * m * (1 - y ** 2)
        v[:, 0] += w2(q) * (np.abs(q[:, 0]) > H / 2 - 1)
        if cahiers:
            # Les cahiers, tenus au dos, se décalent au pied. Les plats restent d'aplomb.
            libre = np.clip(.5 - q[:, 2] / D, 0, 1)
            v[:, 0] += libre * (.26 * y + .12 * np.sin(2 * np.pi * (y + g)))
        return v
    o.append(b.deformer(creux))
    m = fusion(o)
    m.dos = P[:, 3:-3][:, ::-1]  # la partie arrondie, nerfs compris, du bas vers le haut
    return m

def etiquette_dos(v, x0=-1.5, l=25.5, h=3.9, e=.06):
    """Épouser le vrai dos de ce volume, en reprenant chaque relief sans déformer le texte."""
    dos = v.dos
    xs = dos[:, 0, 0]
    debut, fin = x0 - l / 2, x0 + l / 2
    x = np.r_[debut, xs[(xs > debut) & (xs < fin)], fin]
    # Conserver les lignes où change la pente du dos, y compris au sommet des nerfs.
    centre = dos[0, len(dos[0]) // 2, 1]
    bas, haut = centre - h / 2, centre + h / 2
    ys = dos[0, :, 1]
    y = np.r_[bas, ys[(ys > bas) & (ys < haut)], haut]
    z = np.array([np.interp(y, profil[:, 1], profil[:, 2]) for profil in dos])
    Z = np.array([np.interp(x, xs, ligne) for ligne in z.T]).T
    X, Y = np.meshgrid(x, y, indexing='ij')
    P = np.stack([X, Y, Z + e], -1)
    N = unit(np.cross(np.gradient(P, x, axis=0), np.gradient(P, y, axis=1)))
    UV = np.stack([(X - debut) / l, (Y - bas) / h], -1)
    return orienter(Maille(P, N, UV, quads(len(x) - 1, len(y) - 1), 'texte'))

# ---------------------------------------------------------------- petites choses

def feuille(rng, l=21, h=29.7, gondole=1.0, mat='texte'):
    """Feuille A4 collée sur un flanc : plan xy, face vers +z, coins qui se décollent."""
    a = rng.uniform(.3, 1.4, 4) * gondole; w = onde(rng, .10 * gondole, 9)
    def f(u, v):
        z = .12 + .10 * gondole * np.sin(np.pi * u) + sum(a[i] * np.clip(1 - np.hypot(u - cu, (v - cv) * h / l) / .34, 0, 1) ** 2 for i, (cu, cv) in enumerate(((0, 0), (1, 0), (0, 1), (1, 1)))); q = np.stack([(u - .5) * l, (v - .5) * h, z], 1); q[:, 2] += np.abs(w(q)); return q
    return nappe(f, 6, 8, mat, l=1, h=1)

def chemise(rng, L=33, H=24.5, e=.9, onglet=0.0, ouvert=.0, vraie=False):
    """Chemise de papier fort : un pli en bas, un onglet en haut, un journal dedans. Debout, face vers +z. vraie : le journal porte la moitié haute de sa une ; ses coordonnées d'image vont de 0 à 1."""
    w1, w2 = onde(rng, .22, 14), onde(rng, .22, 14); k = rng.normal(0, .5); f1 = lambda u, v: np.stack([(u - .5) * L, v * H, e / 2 * np.clip(v * 9, 1e-6, 1) ** .5 + w1(np.stack([u * L, v * H, 0 * u], 1)) * v + k * v ** 2 + ouvert * v ** 2], 1); f2 = lambda u, v: np.stack([(u - .5) * L, v * (H + 1.1), -e / 2 * np.clip(v * 9, 1e-6, 1) ** .5 + w2(np.stack([u * L, v * H, 0 * u], 1)) * v + k * v ** 2], 1)
    kr = np.array(couleur('#d0ae7c')) * rng.uniform(.82, 1.1); du = rng.uniform(0, 30, 2); o = [nappe(f1, 6, 6, 'papier', kr, l=L, h=H, epais=.07, uv0=du), nappe(f2, 6, 6, 'papier', kr, l=L, h=H, epais=.07, uv0=du)]
    for q in o: q.U[:] = 0
    j = nappe(lambda u, v: np.stack([(u - .5) * (L - 3) + rng.uniform(-.4, .4) * 0, .6 + v * (H - 1.2), (v - .5) * .2 + k * v ** 2 * .9 + ouvert * .4 * v ** 2], 1), 4, 4, 'imprime', l=L - 3, h=H, epais=e * .5, dos='papier')
    if vraie: n = 25; j.P = np.stack([j.P[:, 0], .6 + (j.P[:, 1] - .6) * (H + .45) / (H - 1.2), j.P[:, 2]], 1).astype(j.P.dtype); k_ = (j.F < n).all(1); j.M[k_] = NUM['couverture']; j.UV[:n] = j.UV[:n] / [L - 3, H] * [1, .5] + [0, .5]
    o.append(j)
    x = onglet; g = lambda u, v: np.stack([x + (u - .5) * (9.6 - 1.6 * v), H + .6 + v * 3.4, -e / 2 + k * (1 + .12 * v) ** 2 + .05 + v * .01], 1); o.append(nappe(g, 3, 2, 'bleu', l=9.6, h=3.4, epais=.07)); return fusion(o), g

def languette(rng, l=2.0, sort=4.2, chute=1.0, dans=1.2, bas=None, rang=0):
    """Signet de papier coupé aux ciseaux : un bout pris entre les pages, l'autre retombe. Sort vers +x.
    bas : hauteur de ce qui l'arrête en dessous (il s'y couche). rang : sa place parmi les signets de l'objet, écrite dans v, pour savoir lequel on touche."""
    a = rng.uniform(.55, .95) * chute; b = rng.normal(0, .07); t = rng.normal(0, .16); n = 6; coupe = rng.uniform(-.4, .4); tuile = rng.uniform(.03, .09)
    d = np.linspace(0, 1, 49); long = sort + dans; pas = long / 48; X = np.zeros(49); Y = np.zeros(49)
    for i in range(1, 49):
        q = np.clip((d[i] * long - dans) / sort, 0, 1); p = .05 - a * (1 - (1 - q) ** 2.2); y = Y[i - 1] + np.sin(p) * pas
        if bas is not None and y < bas + .05: p = np.arcsin(np.clip((max(bas + .05, Y[i - 1] - .3 * pas) - Y[i - 1]) / pas, -.95, .95)); y = Y[i - 1] + np.sin(p) * pas
        X[i] = X[i - 1] + np.cos(p) * pas; Y[i] = y
    X -= np.interp(dans / long, d, X)
    def f(u, v):
        q = np.clip(u, 0, 1); w = v - .5; bout = np.clip((u - 1 + 1 / n) * n, 0, 1); x = np.interp(q, d, X) + coupe * w * bout + (u - q) * long; y = np.interp(q, d, Y); r = t * np.clip((q * long - dans) / sort, 0, 1)
        return np.stack([x, y + w * l * r + tuile * (1 - 4 * w * w), w * l + b * np.clip(x, 0, 99)], 1)
    return nappe(f, n, 2, 'bleu', l=sort, h=l, uv0=(0, 3.0 * rang))

def pelote(rng, r=4.3):
    """Pelote de ficelle : des tours enroulés dans tous les sens, un bout qui pend."""
    t = A(couleur('#cdb98f')); o = [tour([(0, 0), (r * .62, r * .12), (r * .96, r * .66), (r * .98, r * 1.1), (r * .7, r * 1.62), (r * .3, r * 1.86), (0, r * 1.9)], 14, 'ficelle', t * .6)]; w = np.linspace(0, 2 * np.pi, 17)[:-1]
    for i in range(22):
        a = unit(rng.normal(0, 1, 3)[None])[0]; b = unit(np.cross(a, rng.normal(0, 1, 3))[None])[0]; c = np.cross(a, b); k = r * rng.uniform(.96, 1.05); d = rng.uniform(-.35, .35) * r; h = np.sqrt(max(k * k - d * d, 1)); q = a * d + h * (np.cos(w)[:, None] * b + np.sin(w)[:, None] * c); q[:, 1] = np.maximum(q[:, 1] * .94 + r * .95, .16); o.append(tube(q, .15, 4, teinte=t * rng.uniform(.8, 1.15), ferme=True))
    return fusion(o + [tube([[r * .62, r * 1.42, r * .60], [r * .80, r * 1.12, r * .74], [r * .90, r * .66, r * .82], [r * .98, r * .22, r * .90], [r * 1.16, .16, r * 1.02], [r * 1.62, .16, r * 1.04], [r * 2.15, .16, r * .52], [r * 2.75, .16, r * .30], [r * 3.2, .16, r * .82], [r * 3.35, .16, r * 1.35]], .15, 4, teinte=t)])

def ciseaux():
    """Ciseaux de bureau, entrouverts : deux lames d'acier, deux anneaux noirs."""
    n = (2.2, 2.2, 2.3); a = couleur('#b9bcbd'); o = []
    for s in (-1, 1):
        w = np.linspace(0, 2 * np.pi, 13)[:-1]; o.append(boite(11, .22, 1.3, .08, 6, 'metal', 'x', a, usure=.2).deformer(lambda q: np.stack([q[:, 0], q[:, 1], q[:, 2] * np.clip((6.2 - q[:, 0]) / 7, .12, 1)], 1)).tr((5.2, .2 + .22 * (s > 0), 0), ry=s * .16)); c = A([-6.6, .45, -s * 2.4]); o.append(tube(np.stack([c[0] + 2.3 * np.cos(w), 0 * w + .45, c[2] + 1.55 * np.sin(w)], 1), .42, 7, 'vinyle', n, ferme=True)); o.append(tube([[-4.4, .45, -s * 1.7], [-1.4, .4, -s * .5], [.4, .35, 0]], .45, 7, 'vinyle', n))
    return fusion(o + [tour([(0, 0), (.5, 0), (.45, .7), (0, .75)], 10, 'metal', a)])

def crayon(l=17.5, c='#b3372b'):
    """Crayon rouge, taillé, posé à plat le long de x."""
    return fusion([tube([[-l / 2, .38, 0], [l / 2 - 2.4, .38, 0]], .38, 6, 'metal', couleur(c)), tube([[l / 2 - 2.4, .38, 0], [l / 2 - .5, .38, 0]], [.38, .12], 6, 'papier', (.92, .8, .62)), tube([[l / 2 - .5, .38, 0], [l / 2, .38, 0]], [.12, .03], 5, 'metal', couleur(c))])

def ruban_noue(rng, x, y, z, l=1.0, teinte='#c9bb98'):
    """Ruban de coton noué à plat devant un carton : deux boucles, deux bouts qui pendent, le brin qui passe par-dessus le bord."""
    t = A(couleur(teinte)) * rng.uniform(.85, 1.05); o = []
    def bande(pts, haut=.05):
        p = A(pts, float); k = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); s = np.linspace(0, k[-1], 9); c = np.stack([np.interp(s, k, p[:, 0]), np.interp(s, k, p[:, 1])], 1)
        for _ in range(2): c[1:-1] = c[1:-1] * .5 + (c[:-2] + c[2:]) * .25
        d = unit(np.gradient(c, axis=0)); g = lambda u, i: np.interp(np.clip(u, 0, 1), np.linspace(0, 1, 9), i)
        return nappe(lambda u, v: np.stack([g(u, c[:, 0]) - g(u, d[:, 1]) * (v - .5) * l, g(u, c[:, 1]) + g(u, d[:, 0]) * (v - .5) * l, z + haut + .30 * np.sin(np.pi * np.clip(u, 0, 1))], 1), 8, 1, 'ficelle', t, l=k[-1], h=l, epais=.05)
    for sg in (-1, 1):
        a, b = rng.uniform(4.2, 5.6), rng.uniform(.6, 2.0); o.append(bande([(x, y), (x + sg * a * .5, y + b), (x + sg * a, y + b * .4), (x + sg * a * .9, y - 1.5), (x + sg * a * .4, y - .9), (x, y)], .10)); c = rng.uniform(1.6, 3.6); h = rng.uniform(8, 13); o.append(bande([(x, y), (x + sg * c * .5, y - h * .4), (x + sg * c + rng.normal(0, .5), y - h)], .02))
    o.append(boite(1.5, 1.3, .55, .2, 3, 'ficelle', 'x', t * .9).tr((x, y, z + .3))); return o

def carton_a_dessin(rng, L=76, H=56):
    """Grand carton à dessin fermé par des rubans : deux plats marbrés, coins et dos de toile. Debout, face vers +z ; le plat de devant est en z = 1.15."""
    n = A(couleur('#33251f')); o = [boite(L, H, .5, .12, 14, 'marbre', 'x', (.27, .36, .27), rng.uniform(0, 18, 2), .8).tr((0, H / 2, z)) for z in (-.9, .9)] + [boite(L + .1, 5.5, 2.5, .3, 14, 'toile', 'x', n, rng.uniform(0, 12, 2), .8).tr((0, 2.7, 0))]
    for sx in (-1, 1): o.append(orienter(Maille([[sx * L / 2, H, 1.18], [sx * (L / 2 - 13), H, 1.18], [sx * L / 2, H - 13, 1.18]], [[0, 0, 1]] * 3, [[0, 0], [8, 0], [0, 8]], [[0, 1, 2]], 'toile', n * 1.5)))
    o.append(boite(L - 3, H - 2.5, .9, .1, 14, 'tranche', 'y', (1.1, 1.1, 1.1), rng.uniform(0, 18, 2), 0).tr((0, H / 2 + .3, 0)))
    for x in (-L * .29, L * .29): d = rng.uniform(-.6, .6, 3); q = np.random.default_rng([7, int(abs(d[0]) * 1e6)]); o += ruban_noue(q, x, H - 7.5, 1.2) + [nappe(lambda u, v, x=x: np.stack([x + (.5 - v) * 1.0, H - 7.5 + 7.7 * np.minimum(u * 1.25, 1), 1.24 - 1.3 * np.maximum(u * 1.25 - 1, 0) * 4], 1), 5, 1, 'ficelle', A(couleur('#c9bb98')) * .95, l=8, h=1.0, epais=.05)]
    return fusion(o)

# ---------------------------------------------------------------- d'après les photographies prises sur place

def grille_lobes(L=110, H=145, m=21.0):
    """Grille de fer forgé : un quadrilobe par carreau, dont les quatre arcs se rejoignent par de petits angles droits."""
    f = couleur('#1b1c1e'); nx, ny = max(1, round(L / m)), max(1, round(H / m)); a, b = L / nx, H / ny; r, d = .18, .32; o = []; w = np.radians(np.linspace(-40, 220, 9)); lobe = np.stack([r * np.cos(w), d + r * np.sin(w)], 1); c = d - r * np.sin(np.radians(40))
    q = []
    for k in range(4): t = -k * np.pi / 2; R = A([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]]); q += [lobe[::-1] @ R.T, A([[c, c]]) @ R.T]   # chaque lobe, puis l'angle droit qui mène au suivant
    q = np.concatenate(q)
    for i in range(nx):
        for j in range(ny): o.append(tube(np.stack([(q[:, 0] + i + .5) * a - L / 2, (q[:, 1] + j + .5) * b, 0 * q[:, 0]], 1), .42, 4, 'metal', f, ferme=True))
    return fusion(o + [boite(L, 1.1, 1.1, .1, 30, 'metal', 'x', f).tr((0, y, 0)) for y in (.6, H - .6)])

def fenetre_bois(rng, L=110, H=145, pas=13.4, ouverture=.16):
    """Fenêtre à lames de verre dans un cadre de bois peint en brun. Plan z = 0, l'intérieur vers +z."""
    b = couleur('#4c3026'); al = couleur('#b3b2ab'); v = []; o = []; n = max(1, round(L / 62)); lc = L / n; bx = lambda *a, **k: boite(*a, **{'usure': .55, **k})
    o += [bx(L + 13, 6.5, 11, .4, 8, 'metal', 'x', b).tr((0, y, 0)) for y in (-3.2, H + 3.2)] + [bx(6.5, H, 11, .4, 8, 'metal', 'y', b).tr((x, H / 2, 0)) for x in np.linspace(-L / 2 - 3.2, L / 2 + 3.2, n + 1)]
    for c in range(n):
        x = -L / 2 + (c + .5) * lc; ang = ouverture * (1 if c else .55) + rng.normal(0, .03); l = lc - 7.5
        o += [boite(2.0, H, 3.2, .15, 12, 'metal', 'y', al).tr((x + s * (l / 2 + 1), H / 2, 0)) for s in (-1, 1)]
        for i in range(int(H // pas)):
            y = (i + .5) * pas + (H - pas * (H // pas)) / 2; a = np.pi / 2 - (np.pi / 2 - ang) * .82 + rng.normal(0, .02) if c == 0 else ang + rng.normal(0, .03)   # à gauche les lames sont presque fermées, à droite grandes ouvertes
            v.append(boite(l, .55, 14.6, .08, 14, 'verre', 'x', (1, 1, 1), uv0=(rng.uniform(0, 50), 0)).tr((x, y, 0), rx=a)); o += [boite(.8, 1.3, 9, .15, 12, 'metal', 'z', A(al) * .75).tr((x + s * (l / 2), y, 0), rx=a) for s in (-1, 1)]
        o.append(tube([[x + l / 2 - 1, H * .40, 2.6], [x + l / 2 - 1.4, H * .40, 6.8], [x + l / 2 - 1.4, H * .40 - 11, 9.0]], .5, 6, 'metal', al))
    return fusion(o), fusion(v)

def rideau(rng, l=27, h=196, plis=5, lez=3):
    """Rideau de coton imprimé, tiré sur le côté. Il pend depuis y = h, en lez raccordés qui portent chacun le motif entier."""
    w = onde(rng, 1.0, 26); dec = rng.uniform(0, 6.28)
    def f(u, v):
        ph = 2 * np.pi * plis * (u + .025 * np.sin(5 * v + dec)); am = 2.5 + 1.5 * (1 - v); large = l * (1.13 - .13 * v); y = v * h
        return np.stack([(u - .5) * large + .55 * np.sin(2 * ph) * (1 - .3 * v), y, am * np.sin(ph) + .5 * w(np.stack([u * l, y, 0 * u], 1))], 1)
    return [nappe(lambda u, v, i=i: f(u, (v + i) / lez), 58, 17, 'texte', (1, 1, 1), l=1, h=1) for i in range(lez)]

def relieuse(rng):
    """Machine à relier par peigne de plastique : on perfore, on écarte les anneaux, on glisse les feuilles. Le devant vers +z."""
    c, s, n, ac = couleur('#b4b5a6'), couleur('#585a55'), couleur('#1e1f20'), couleur('#93948e'); L = 42; o = [boite(L, 5, 34, .7, 7, 'metal', 'x', c, usure=.6).tr((0, 2.7, 0)), profil([(-15, 5), (14.5, 5), (14.5, 8.2), (4, 13), (-15, 13)], L - 2.4, 'x', 5, 'metal', c)]
    o += [boite(1.3, 14.4, 35, .5, 7, 'metal', 'y', A(c) * 1.08, usure=.7).tr((q * (L / 2 - .4), 7.4, 0)) for q in (-1, 1)] + [boite(L - 2.6, .35, 9.5, .1, 9, 'metal', 'x', s, usure=.9).tr((0, 13.1, -9.6))]
    pente = np.arctan2(4.8, 10.5); P = lambda t, e=.0: (9.25 + t * np.cos(pente) + e * np.sin(pente), 10.6 - t * np.sin(pente) + e * np.cos(pente))   # le long du plan incliné
    z, y = P(0, .16); o.append(boite(L - 3, .3, 10.8, .08, 9, 'metal', 'x', ac, usure=.35).tr((0, y, z), rx=pente)); xs = np.linspace(-L / 2 + 3.4, L / 2 - 3.4, 19)
    z, y = P(.7, .34); o += [boite(.42, .12, 7.2, .03, 9, 'metal', 'z', n, usure=0).tr((x, y, z), rx=pente) for x in xs]
    o += [boite(.75, 2.6, .3, .05, 9, 'metal', 'y', A(s) * .55, usure=.4).tr((x, 9.6, 15.2), rx=-.12) for x in xs] + [boite(.5, .3, 1.7, .05, 9, 'metal', 'z', A(s) * .55, usure=.4).tr((x + .55, 8.6, 15.9), rx=.25) for x in xs] + [boite(L - 3, .7, .7, .1, 12, 'metal', 'x', n, usure=.3).tr((0, 7.4, 15.4))]
    a, q = -.27, (L / 2 + 1.9, 9.5, -7); R = rot(0, a, 0); t = lambda *v: A(q) + R @ A(v); o += [tour([(0, 0), (2.6, 0), (2.6, 1.2), (2.2, 1.6), (0, 1.6)], 14, 'metal', A(c) * .8).tr((L / 2 + .3, 9.5, -7), rz=-np.pi / 2), boite(1.3, 33, 3.0, .35, 8, 'metal', 'y', c, usure=.8).tr(t(0, 15, 0), rx=a), boite(1.5, 27, 1.3, .1, 9, 'metal', 'y', A(c) * .72, usure=0).tr(t(.1, 15, 0), rx=a), tour([(0, 0), (1.35, 0), (1.55, 1), (1.75, 6), (1.7, 10), (1.2, 11.4), (0, 11.8)], 12, 'vinyle').tr(t(0, 30, 0), rx=a)]
    o += [boite(1.1, .16, 2.4, .04, 9, 'metal', 'z', couleur(h), usure=0).tr((L / 2 - 4.2, 5.35, 15.9 - 2.4 * i), rx=0) for i, h in enumerate(('#c9a23a', '#5c7a4a', '#a8482f'))]
    return fusion(o)

def peigne(rng, l=29.5, r=.75):
    """Un peigne de plastique noir, celui dont on fait les reliures."""
    o = [boite(l, .14, 1.0, .04, 10, 'vinyle', 'x', usure=0).tr((0, .1, -r * .5))]
    for x in np.linspace(-l / 2 + .7, l / 2 - .7, 19): w = np.linspace(-.6, 4.4, 9); o.append(tube(np.stack([0 * w + x, r + r * np.sin(w - np.pi / 2) + .05, r * np.cos(w - np.pi / 2)], 1), .16, 3, 'vinyle'))
    return fusion(o)

def panneaux(rng, n=3):
    """Panneaux d'exposition remisés contre un mur : cadre de bois, fond d'isorel. Le mur est en z = 0, les panneaux penchent vers lui."""
    o = []
    for i in range(n):
        L, H = rng.uniform(56, 66), rng.uniform(80, 96); t = A([.74, .70, .66]) * rng.uniform(.85, 1.15); b = 5.4; m = [boite(b, H, 2.8, .3, 7, 'acajou', 'y', t, uv0=rng.uniform(0, 200, 2), usure=.9).tr((q * (L - b) / 2, H / 2, 0)) for q in (-1, 1)] + [boite(L - 2 * b, b, 2.8, .3, 7, 'acajou', 'x', t, uv0=rng.uniform(0, 200, 2), usure=.9).tr((0, y, 0)) for y in (b / 2, H - b / 2)] + [boite(L - 2 * b + .2, H - 2 * b + .2, .5, .05, 9, 'carton', 'y', A([.62, .58, .56]) * rng.uniform(.9, 1.1), rng.uniform(0, 50, 2), 0).tr((0, H / 2, -.5))]
        a = .15 + .012 * i; o.append(fusion(m).tr((0, 0, 0), rz=rng.normal(0, .012)).tr((0, 0, 0), rx=-a).tr((rng.normal(0, 3.5) + 3 * i, .2, H * np.sin(a) + 2 + 4.2 * i)))
    return fusion(o)

def fiche_pendue(rng, l=5.0, h=9.6, avance=1.0, dans=1.2, biais=None, teinte=(1, 1, 1)):
    """Fiche de papier glissée entre deux journaux : elle sort vers +z, casse sur le bord et pend. Le texte se lit de face.
    avance : ce qu'elle parcourt à plat avant de tomber, pour passer par-dessus les fiches du dessous."""
    al = rng.normal(0, .17) if biais is None else biais; th = rng.uniform(1.12, 1.42); re = rng.uniform(-.15, .55); ro = rng.uniform(.9, 1.7); tors = rng.normal(0, .10); L = h + dans + 2; s = np.linspace(0, L, 60); g = np.clip((s - avance) / ro, 0, 9); an = th * (1 - np.exp(-g ** 1.4)) - re * np.clip(s / h, 0, 1.2) ** 3; ds = s[1] - s[0]; Z = np.concatenate([[0], np.cumsum(np.cos(an[:-1]) * ds)]); Y = np.concatenate([[0], -np.cumsum(np.sin(an[:-1]) * ds)])
    def f(u, v):
        w, q = (u - .5) * l, h - v * (h + dans); x, d = w * np.cos(al) + q * np.sin(al), q * np.cos(al) - w * np.sin(al); e = np.clip(d, 0, None); return np.stack([x, np.interp(e, s, Y), np.where(d < 0, d, np.interp(e, s, Z)) + tors * w * np.clip(e / h, 0, 1.2) + .035 * (1 - (2 * u - 1) ** 2) * l * .5], 1)
    a = nappe(f, 4, 11, 'texte', teinte, l=1, h=1); b = a.copie(); b.P = b.P - b.N * .035; b.N = -b.N; b.F = b.F[:, ::-1]; b.M[:] = NUM['papier']; b.UV = b.UV * A([l, h], ) ; b.portee = 0; a.portee = float(np.interp(h, s, Z)); return a, b

def pile_presse(rng, l=35, p=29, h=33, n=9):
    """Pile de journaux jamais reliés, jaunis, tassés de travers. Rend la maille, et sort(i, x) : le bord avant entre la couche i et la suivante."""
    ep = tasser(rng.dirichlet(np.ones(n) * 9), h, 1.8); y = 0; o = []; info = []; t0 = jauni(rng, .4); pch, creux, fl = rng.normal(0, .025), rng.uniform(.3, 1.3), onde(rng, .35, 22)
    for i, e in enumerate(ep):
        dx, dz, a = rng.normal(0, .9), rng.normal(0, .8), rng.normal(0, .03); pp = p + rng.normal(0, .8); o.append(couche(rng, l + rng.normal(0, .8), pp, e, 6, i == n - 1, irreg=.30).teinter(t0 * jauni(rng, .4)).tr((dx, y, dz), ry=a)); y += e * .985; info.append((y, dz + pp / 2, a, dx))
    def f(q): k = q[:, 1] / h; return np.stack([q[:, 0] + k * pch * 18, q[:, 1] + k * (pch * q[:, 0] - creux * (1 - (q[:, 0] / l * 2) ** 2) + fl(q)), q[:, 2]], 1)
    def sort(i, x): (y0, z0, a0, d0), (_, z1, a1, d1) = info[i], info[i + 1]; return f(A([[x, y0, max(z0 - (x - d0) * np.sin(a0), z1 - (x - d1) * np.sin(a1)) + .12]]))[0]
    m = fusion(o).deformer(f); return m, sort

def piece_titre(v, x0, l=5.2, teinte='#b0557a', mat='papier', part=.94):
    h = np.ptp(v.dos[0, :, 1]) * part
    return etiquette_dos(v, x0=x0, l=l, h=h).matiere(mat).teinter(couleur(teinte) if isinstance(teinte, str) else teinte)
