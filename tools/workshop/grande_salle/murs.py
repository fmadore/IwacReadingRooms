"""L'histoire des murs de la grande salle.   SALLE=grande-salle python grande_salle/murs.py [aperçu.png]   → img/salissures.webp, img/fissures.webp

La salle est tenue : on y a repeint il y a quelques années. Ce qui se voit vient de l'usage : le chariot qui frôle les murs, les mains près des portes,
la pluie quand les deux fenêtres hautes restent ouvertes, et le fond, que l'on repeint en dernier.
"""
import os, sys
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.dirname(ICI), ICI]
from chemins import IMG
from pans import *
X0, X1, Z0, Z1, H = -480, 480, -760, 500, 320; semer(212)
z, x = lambda v: v - Z0, lambda v: v - X0
BAIES = [336.0 - 138.4 * k for k in range(6)]
G, D, F, E, P = Pan(H, Z1 - Z0), Pan(H, Z1 - Z0), Pan(H, X1 - X0), Pan(H, X1 - X0), Pan(X1 - X0, Z1 - Z0)
for m in (G, D, F, E, P): m.film *= .62
# à gauche : les rangées s'y adossent. Entre elles, le chariot a frotté à la hauteur de ses plateaux ; au fond, le meuble aux liasses touche un mur que l'eau a taché
G.pied(.42, 13)
for a, b in ((190, 400), (30, 118), (-176, -76), (-300, -226)): G.frotte(20, z(a), z(b), 9, .5); G.frotte(84, z(a), z(b), 7, .4)
G.coulure(z(-712), H, 96, 190, .42); G.coulure(z(-500), H, 60, 96, .28); G.ecailler(.16 * dans(G.y, 262, H, 20) * dans(G.x, z(-750), z(-684), 20), 18)
G.fissure([(z(-676), H), (z(-690), 268), (z(-664), 222)], .16, .7); G.souvenir(z(452), 168, 42, 60, (1, 1, 0, 0)); [G.clou(z(a), b) for a, b in ((452, 206), (70, 214), (-126, 209))]
# à droite : sous les deux fenêtres qui restent ouvertes, la pluie est entrée ; derrière la table, les chaises ; à côté, le bord du bureau
D.pied(.44, 13)
for k in (0, 4): D.coulure(z(BAIES[k] - 26), 218, 40, 120, .40); D.coulure(z(BAIES[k] + 30), 218, 22, 70, .28)
D.coulure(z(BAIES[2] - 40), 218, 24, 58, .22);
D.frotte(86, z(-150), z(30), 20, .42); D.frotte(74, z(-332), z(-268), 7, .42); D.frotte(24, z(-420), z(120), 16, .4); D.frotte(74, z(150), z(376), 10, .4)
for k, s in ((0, 1), (1, -1), (4, -1), (5, 1)): D.fissure([(z(BAIES[k] + 58 * s), 286), (z(BAIES[k] + 74 * s), 304), (z(BAIES[k] + 72 * s), H)], .14)
D.fissure([(z(BAIES[4] + 58), 219), (z(BAIES[4] + 76), 178), (z(BAIES[4] + 69), 132)], .16, .7); D.mains(z(462), 112, 14, .4)
# au fond : le dernier repeint. Une fuite entre les casiers et la porte, et la trace des mains autour de la porte
F.pied(.52, 16); F.coulure(x(176), H, 62, 170, .44); F.coulure(x(-404), H, 90, 130, .36); F.ecailler(.16 * dans(F.x, x(150), x(204), 14) * dans(F.y, 262, H, 18), 16)
F.fissure([(x(205), 214), (x(188), 256), (x(196), H)], .16, .8); F.fissure([(x(-352), 196), (x(-392), 236), (x(-410), H)], .14); F.mains(x(196), 112, 16, .55); F.mains(x(305), 108, 11, .4); F.frotte(88, x(290), x(460), 16, .45); F.souvenir(x(386), 196, 34, 48, (1, 0, 1, 1)); [F.clou(x(a), b) for a, b in ((386, 224), (160, 206))]
# à l'entrée : la main cherche l'interrupteur, et pousse la porte
E.pied(.40, 13); E.mains(x(-22), 113, 15, .6); E.mains(x(128), 108, 11, .4); E.frotte(84, x(170), x(300), 14, .4); E.souvenir(x(-170), 172, 60, 42, (1, 1, 1, 0)); E.fissure([(x(18), 214), (x(2), 258), (x(9), H)], .16, .6); [E.clou(x(a), b) for a, b in ((-170, 198), (232, 204))]
# au plafond : la fuite est au-dessus de celle du mur du fond ; les joints des dalles, et la poussière que chauffent les tubes
P.film *= .7
P.aureole(z(-716), x(178), 58, .44); P.aureole(z(-724), x(-420), 46, .34); P.aureole(z(BAIES[4]), x(452), 24, .24)
for v in (-340, 80): P.fissure([(z(v), 0), (z(v + 3), 330), (z(v - 2), 640), (z(v + 1), 960)], .02)
P.fissure([(z(-640), x(120)), (z(-560), x(40)), (z(-522), x(-60))], .14, .6)
for v in (262, 65, -125, -318): P.pose(.24, np.exp(-(((P.y - x(-310)) / 62) ** 6 + ((P.x - z(v)) / 9) ** 2)))
for u, v in ((-101, 262), (-101, 20), (-101, -230), (100, 60), (100, -200)): P.pose(.24, np.exp(-(((P.x - z(v)) / 62) ** 6 + ((P.y - x(u)) / 9) ** 2)))
S = ranger(dict(gauche=G, droite=D, fond=F, devant=E, plafond=P), IMG, sale=.5, fente=1.25)
if len(sys.argv) > 1: apercu(*S, sys.argv[1])
