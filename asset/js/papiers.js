// Les pages ouvertes sur la table : un volume relié, ou la suite d'une coupure dans un numéro en vrac.
// Les coupures sont les vraies, numérisées ; la date et le numéro de page sont ceux des notices ; l'endroit dans la page est supposé (miseenpage.js).
// Ce que la collection n'a pas est en hachures (hachures.js).

import { toile, texture, ligne, tirage } from './etiquettes.js';
import { dateLongue, jourSemaine, MOIS, MOIS_BREFS, logoDe, morceau, pageDe, ouvertures, coteDe, mesurer } from './modele.js';
import { vraie, imprimer, manchette, annoncer } from './vrais.js';
import { encre, combler } from './hachures.js';
import { crochets, placeCoupure } from './figurees.js';
import { tracer } from './ecriture.js';
import { pageDuJour, graine } from './miseenpage.js';
import { LIEU } from './lieu.js';

const FOND = '#e4dcc8';

/** L'en-tête d'une page : numéro de page et date, nom du journal. */
function entete(x, L, k, gauche, milieu, droite) {
  const m = 1.5 * k, y = 1.75 * k;
  x.textBaseline = 'alphabetic'; x.fillStyle = encre(0.78);
  ligne(x, gauche, m, y, L * 0.36, k * 0.62, 'Fira Sans Condensed', { aligne: 'left' });
  ligne(x, milieu, L / 2, y, L * 0.4, k * 0.62, 'Fira Sans Condensed', { espace: k * 0.03 });
  if (droite) ligne(x, droite, L - m, y, L * 0.2, k * 0.62, 'Fira Sans Condensed', { aligne: 'right' });
  for (const h of [0.98, 2.05]) x.fillRect(m, h * k, L - 2 * m, Math.max(1, k * 0.05));
}
/** Le papier journal n'est jamais uni : il jaunit par les bords. */
function jaunir(x, L, H, k, ton) {
  x.fillStyle = ton; x.fillRect(0, 0, L, H);
  for (const [a, b, c, d] of [[0, 0, 0, 3.4 * k], [0, H, 0, H - 3.4 * k], [L, 0, L - 3 * k, 0], [0, 0, 3 * k, 0]]) {
    const g = x.createLinearGradient(a, b, c, d);
    g.addColorStop(0, 'rgba(150,104,48,.20)'); g.addColorStop(1, 'rgba(150,104,48,0)');
    x.fillStyle = g; x.fillRect(0, 0, L, H);
  }
}

/** Deux pages en regard. dessiner(x, 'g' ou 'd', redire) ; une image qui arrive après fait redessiner sa page, et `prevenir` le dit. refaire() : les deux, quand ce qu'elles montrent a changé. */
function enRegard(L, H, dessiner, prevenir) {
  const pages = [], faire = (ici) => {
    const [t, x] = toile(L, H), carte = texture(t);
    let jetee = false; carte.addEventListener('dispose', () => { jetee = true; });
    const redire = () => { if (jetee) return; dessiner(x, ici, redire); carte.needsUpdate = true; prevenir(); };
    dessiner(x, ici, redire); pages.push(redire);
    return carte;
  };
  return { gauche: faire('g'), droite: faire('d'), refaire: () => pages.forEach((redire) => redire()) };
}

/** Un volume relié ouvert à la page d'une coupure. o : laquelle de ses ouvertures. Toutes les coupures de ces deux pages y sont, à leur page
 *  et à leur taille ; seule celle que l'on regarde a ses crochets. Celle dont l'image n'est pas publique n'y est pas : table.js y pose une fiche.
 *  Rend aussi cote : la page où elle commence, 'g' ou 'd' ; morceaux() : ce que l'on voit, { cote, c, k, x, y, l, h }, en centimètres depuis le coin de la page.
 *  recaler : appelée si une image, à son arrivée, n'a pas la forme prévue ; ses voisines ont alors changé de place aussi. */
export function pagesDuVolume(c, o, large, haut, k, prevenir = () => {}, recaler = () => {}) {
  const PAGE = LIEU.page, { n } = ouvertures(c)[o], journal = c.titre.nom, L = Math.round(large * k), H = Math.round(haut * k), dx = (large - PAGE.l) / 2, l = PAGE.l * k, m = PAGE.marge * k, une = n === 1;
  const jour = c.date.complete ? `${jourSemaine(c.date)} ${dateLongue(c.date)}` : dateLongue(c.date), numero = { g: une ? 0 : n && n - (n % 2), d: n && n | 1 };
  const la = {}, ranger = () => Object.assign(la, { g: numero.g ? pageDuJour(c, numero.g) : [], d: pageDuJour(c, numero.d, o) }); ranger();
  function dessiner(x, ici, redire) {
    const arrivees = la[ici].map((q) => { const i = vraie(morceau(q.c, q.k), redire, { fine: q.c === c }); return i && mesurer(q.c, q.k, i.width, i.height); });
    if (arrivees.some(Boolean)) { ranger(); recaler(); }
    const droite = ici === 'd', rnd = tirage(graine(c, numero[ici], o) + (droite ? 8 : 7)); // à gauche d'une première page, la dernière du numéro d'avant
    jaunir(x, L, H, k, FOND);
    x.save(); x.translate(dx * k, 0);
    let y = PAGE.haut * k;
    if (une && droite) y = manchette(x, l, k, journal, vraie(logoDe(c.titre.journal, c.date.a), redire, { reste: true }), c.date) + 0.6 * k;
    else entete(x, l, k, droite || une ? '' : [numero.g || '', jour].filter(Boolean).join('   '), journal.toUpperCase(), droite && n ? String(numero.d) : '');
    const P = la[ici].map((q) => ({ ...q, x: q.x * k, y: q.y * k, l: q.l * k, h: q.h * k }));
    combler(x, { x: m, y, l: l - 2 * m, h: PAGE.bas * k - y }, k, rnd, journal, { vrais: P, jeu: 0.7 });
    for (const q of P) { const f = morceau(q.c, q.k), image = vraie(f, redire, { fine: q.c === c }); if (image) imprimer(x, image, q.x, q.y, q.l, q.h); else if (q.c === c) annoncer(x, f, q, k); }
    for (const q of P) crochets(x, q, k, tirage(Number(q.c.id) * 13 + q.k), q.c !== c);
    x.restore();
  }
  const morceaux = () => ['g', 'd'].flatMap((cote) => la[cote].map((q) => ({ ...q, cote, x: q.x + dx })));
  return { ...enRegard(L, H, dessiner, prevenir), cote: coteDe(n), morceaux };
}

/** La suite d'une coupure de la presse privée, que la page pliée ne montre pas : la vraie, numérisée, dans une double page. { gauche, droite, cote, place, montrer }
 *  Elle montre le deuxième morceau ; montrer(rang) y met un autre, quand il y en a plus de deux. */
export function doublePage(c, large, haut, k, journal = '', prevenir = () => {}) {
  const L = Math.round(large * k), H = Math.round(haut * k), cote = coteDe(pageDe(c, 2)), ou = {};
  let rang = 2, n, place;
  function placer() { const q = placeCoupure(c, rang, 2.7); n = pageDe(c, rang); place = { x: q.x * k, y: q.y * k, l: q.l * k, h: q.h * k }; Object.assign(ou, { x0: q.x, x1: q.x + q.l, y0: q.y, y1: q.y + q.h }); }
  placer();
  function dessiner(x, ici, redire) {
    const f = morceau(c, rang), image = ici === cote ? vraie(f, redire, { fine: true }) : null; if (image && mesurer(c, rang, image.width, image.height)) placer();
    const rnd = tirage(Number(c.id) * 13 + (ici === 'g' ? 7 : 8) + (rang - 2) * 31), droite = ici === 'd', numero = n ? String(droite ? n | 1 : (n | 1) - 1) : '', zone = { x: 1.5 * k, y: 2.7 * k, l: L - 3 * k, h: H - 4.2 * k };
    jaunir(x, L, H, k, FOND);
    // son en-tête n'est pas dans la collection : la page n'a que son numéro, ajouté au crayon
    if (numero) { x.strokeStyle = 'rgba(58,54,56,.8)'; tracer(x, `p. ${numero}`, droite ? L - 3.6 * k : 1.6 * k, 1.75 * k, 0.95 * k, rnd, { trait: 0.075, penche: 0.2 }); }
    if (ici !== cote) { combler(x, zone, k, rnd, journal); return; }
    combler(x, zone, k, rnd, journal, { vrai: place });
    if (image) imprimer(x, image, place.x, place.y, place.l, place.h); else annoncer(x, f, place, k);
    crochets(x, place, k, rnd);
  }
  const pages = enRegard(L, H, dessiner, prevenir);
  return { ...pages, cote, place: ou, montrer(r) { if (r === rang) return; rang = r; placer(); pages.refaire(); } };
}

/** Une page que l'on passe sans la lire. titre, an : quand c'est la première page d'un journal. */
export function pagePassee(large, haut, k, graine, titre = null, an = 0) {
  const L = Math.round(large * k), H = Math.round(haut * k), [t, x] = toile(L, H), journal = titre?.nom || '';
  jaunir(x, L, H, k, FOND);
  const y = titre ? manchette(x, L, k, journal, vraie(logoDe(titre.journal, an), null, { reste: true })) + 0.7 * k : 2.7 * k;
  combler(x, { x: 1.5 * k, y, l: L - 3 * k, h: H - 1.5 * k - y }, k, tirage(graine), journal, { une: !!journal });
  return texture(t);
}

/** Étiquette collée sur le plat d'un volume relié : le vrai logo du journal quand il sert d'en-tête, sinon son nom. redire : appelée quand le logo arrive après coup. */
export function plaqueVolume(v, periode, redire = () => {}) {
  const [c, x] = toile(720, 400), quand = periode.replace(String(v.an), '').trim(); // d'une année entière, il n'y a que l'année à dire
  x.fillStyle = '#efe9da'; x.fillRect(0, 0, 720, 400);
  x.strokeStyle = 'rgba(40,36,28,.6)'; x.lineWidth = 3; x.strokeRect(12, 12, 696, 376);
  x.lineWidth = 1.5; x.strokeRect(20, 20, 680, 360);
  x.fillStyle = '#17181c'; x.textBaseline = 'alphabetic';
  const logo = vraie(logoDe(v.titre.journal, v.an), () => { if (!logo) redire(); }, { reste: true });
  if (logo) { // le haut d'une première page, découpé puis collé
    x.save(); x.shadowColor = 'rgba(30,24,14,.45)'; x.shadowBlur = 7; x.shadowOffsetY = 2; x.fillStyle = '#ece4d0'; x.fillRect(54, 34, 612, 192); x.restore();
    imprimer(x, logo, 62, 38, 596, 184);
  } else { ligne(x, v.titre.nom.toUpperCase(), 360, 160, 620, 92, 'Source Serif 4', { espace: 3 }); x.fillRect(300, 204, 120, 3); }
  ligne(x, String(v.an), 360, (logo ? 306 : 292) + (quand ? 0 : 28), 600, quand ? 84 : 104, 'Source Serif 4');
  if (quand) ligne(x, quand, 360, logo ? 356 : 348, 600, 40, 'Fira Sans Condensed');
  return texture(c);
}
/** Une réglette des mois le long de la tête : elle dit où tombe chaque signet. */
export function regletteMois(v, large, haut) {
  const k = 44, L = Math.round(large * k), H = Math.round(haut * k), [c, x] = toile(L, H), n = v.trim ? 3 : 12, m0 = v.trim ? (v.trim - 1) * 3 : 0, noms = v.trim ? MOIS : MOIS_BREFS; // un trimestre, ou l'année : douze mois s'abrègent
  x.fillStyle = '#f4f1e8'; x.fillRect(0, 0, L, H);
  x.fillStyle = '#17181c'; x.textBaseline = 'alphabetic';
  const pos = (m) => ((Date.UTC(v.an, m0 + m, 1) - v.debut) / (v.fin - v.debut)) * L;
  for (let m = 0; m < n; m++) {
    const a = pos(m), b = pos(m + 1);
    if (m) x.fillRect(a - 1.5, 0, 3, H);
    ligne(x, noms[m0 + m], (a + b) / 2, H * (v.trim ? 0.7 : 0.66), b - a - 10, H * (v.trim ? 0.62 : 0.46), 'Fira Sans Condensed');
  }
  return texture(c);
}
