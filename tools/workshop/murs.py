"""L'histoire des murs de la salle du Togo : ce que l'eau, les mains et les dossiers de chaise y ont laissé. python murs.py [aperçu.png]   → salissures.webp et fissures.webp, dans le dossier img/ de la salle

salissures.webp : deux panneaux gris côte à côte, film sale | peinture partie ; un point vaut un centimètre.
fissures.webp : la distance à la fissure la plus proche, deux fois plus fine, pour que le trait ne se casse pas.
Chaque panneau suit le plan des murs de la page : gauche, droite, puis fond et entrée, puis plafond (voir MUR dans matieres.js).
La page y ajoute le grain fin : ici, les bords restent doux. Les gestes (coulure, fissure, frotte…) sont dans pans.py.
"""
import sys
from chemins import IMG
from pans import *
X0, L = -222, 362; semer(71)
z = lambda v: v + 600; x = lambda v: (v - X0) * 360 / L
G, D, F, E, P = Pan(300, 900), Pan(300, 900), Pan(300, 360), Pan(300, 360), Pan(360, 900)
# à gauche : l'eau est venue du plafond, une affiche est partie
G.pied(.55); G.coulure(z(118), 300, 74, 150, .50); G.coulure(z(-24), 300, 40, 78, .34); G.coulure(z(-275), 300, 90, 120, .45); G.coulure(z(-560), 300, 70, 140, .45); G.souvenir(z(62), 176, 44, 62, (1, 1, 0, 1)); G.souvenir(z(208), 168, 30, 42, (1, 0, 1, 1)); G.frotte(84, z(20), z(290), 34); G.frotte(52, z(-20), z(150), 16); G.ecailler(.30 * dans(G.y, 8, 62, 14) * (dans(G.x, z(-160), z(-95), 14) + dans(G.x, z(-300), z(-232), 14) + dans(G.x, z(-440), z(-366), 14)) + .12 * dans(G.y, 262, 300, 14) * dans(G.x, z(84), z(150), 16), 22)
G.fissure([(z(26), 300), (z(18), 236), (z(30), 206)], .2, .8); G.fissure([(z(150), 210), (z(196), 243), (z(262), 251), (z(300), 266)], .12, .7); G.fissure([(z(-10), 128), (z(24), 104), (z(66), 96)], .2); [G.clou(z(a), b) for a, b in ((92, 214), (96, 212), (30, 221), (190, 230), (244, 190), (141, 178))]
# à droite : sous la fenêtre, la peinture n'a pas tenu
D.pied(.60); D.ecailler(.44 * dans(D.x, z(28), z(214), 16) * dans(D.y, 6, 95, 9) * (.65 + .35 * D.y / 95), 30, 5, 1, 1.25); D.pose(.36, dans(D.x, z(18), z(226), 24) * dans(D.y, 0, 97, 16) * bruit(300, 900, 26, 5)); D.coulure(z(-84), 300, 46, 170, .42); D.coulure(z(-470), 300, 120, 120, .48); D.coulure(z(256), 300, 46, 110, .36); D.frotte(88, z(-300), z(-20), 30); D.frotte(60, z(-150), z(30), 18); D.ecailler(.16 * dans(D.x, z(-130), z(-40), 20) * dans(D.y, 0, 60, 18), 20)
D.fissure([(z(40), 98), (z(8), 66), (z(-6), 28)], .16, .9); D.fissure([(z(40), 243), (z(14), 276), (z(6), 300)], .15); D.fissure([(z(200), 98), (z(222), 60), (z(219), 12)], .16, .6); D.fissure([(z(-420), 300), (z(-396), 232), (z(-410), 190)], .16); D.mains(z(-334), 40, 14, .45); D.souvenir(z(-38), 186, 30, 42, (1, 1, 1, 0)); [D.clou(z(a), b) for a, b in ((-38, 212), (-150, 196), (-118, 203), (262, 205))]
# au fond : la fenêtre a pleuré, le climatiseur aussi
F.pied(.60); F.ecailler(.36 * dans(F.x, x(-96), x(56), 12) * dans(F.y, 10, 90, 10) + .28 * dans(F.x, x(62), x(140), 10) * dans(F.y, 8, 26, 8), 24, 5, 1, 1.3); F.pose(.32, dans(F.x, x(-104), x(64), 18) * dans(F.y, 0, 92, 14) * bruit(300, 360, 24, 5)); F.pose(.4, dans(F.x, x(66), x(138), 7) * dans(F.y, 14, 72, 7) * bruit(300, 360, 12, 4)); F.coulure(x(-190), 300, 60, 150, .42); F.coulure(x(96), 300, 46, 90, .3)
F.fissure([(x(45), 242), (x(70), 274), (x(78), 300)], .15, .8); F.fissure([(x(-85), 92), (x(-112), 60), (x(-108), 20)], .16); F.mains(x(-96), 128, 15, .35); [F.clou(x(a), b) for a, b in ((84, 206), (-130, 214))]
# à l'entrée : la main cherche l'interrupteur, le calendrier n'a pas été remplacé
E.pied(.55); E.mains(x(-6), 116, 17, .75); E.mains(x(8), 104, 10, .5); E.mains(x(133), 108, 12, .5); E.souvenir(x(-72), 218, 34, 46); E.coulure(x(-170), 300, 80, 130, .42); E.frotte(82, x(-220), x(-120), 18); E.fissure([(x(12), 214), (x(-4), 250), (x(6), 300)], .16, .7); E.fissure([(x(128), 215), (x(137), 262)], .14); [E.clou(x(a), b) for a, b in ((-72, 243), (-150, 200))]; E.ecailler(.10 * dans(E.y, 190, 260, 20) * dans(E.x, x(-215), x(-160), 14), 18)
# au plafond : trois fuites, et la fente entre deux dalles
P.film *= .7
for a, b, r in ((x(74), z(96), 40), (x(-128), z(-262), 52), (x(-40), z(-452), 34), (x(-176), z(120), 30), (x(104), z(-240), 26)): P.aureole(b, a, r, .42)
P.fissure([(z(-151), 0), (z(-148), 130), (z(-153), 250), (z(-150), 360)], .02); P.fissure([(z(96), x(74)), (z(150), x(20)), (z(171), x(-60))], .14, .6); P.fissure([(z(-262), x(-128)), (z(-330), x(-70))], .15)
for b in (180, -60, -300, -520): P.pose(.30, np.exp(-(((P.x - z(b)) / 66) ** 6 + ((P.y - x(-20)) / 9) ** 2)))   # la poussière que chauffent les tubes

S = ranger(dict(gauche=G, droite=D, fond=F, devant=E, plafond=P), IMG)
if len(sys.argv) > 1: apercu(*S, sys.argv[1])
