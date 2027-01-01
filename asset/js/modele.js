// Le modèle de la salle : ce qu'elle contient, ce que la collection y a pris, et où cela se trouve.
// Rien n'est dessiné ici. La liste (app.js) et le dessin (scene.js) lisent le même modèle ; ce qui est propre à une salle vient de sa définition.
//
// Trois façons d'être rangé :
//   relie : en volumes, un par trimestre, ou un par année (unite: 'A') ;
//   vrac  : quelques numéros mêlés à d'autres titres, dans des piles, ou isolés ;
//   absent : des titres que la salle contient mais dont la collection n'a rien retenu.
// À part : les périodiques dont la collection garde des numéros entiers.
//
// Les données d'une salle s'écrivent en toutes lettres ou, quand il y en a des milliers, serrées (docs/ROOMS.md) : le modèle est le même.

import { LIEU } from './lieu.js';

export const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
/** Les mêmes, comme une main les abrège sur un signet. */
export const MOIS_BREFS = ['janv.', 'févr.', 'mars', 'avril', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
export const LANGUES = { Français: 'fr', Anglais: 'en', Ewé: 'ee', Kabyè: 'kbp', Dendi: 'ddn', Arabe: 'ar' };
const JOUR = 86400000;
/** Espaces insécables du français : devant : ; ! ? », après «, entre un nombre et ce qu'il compte. */
export const espacer = (t) => t.replace(/ (?=[:;!?»])/g, '\u00a0').replace(/(?<=[\p{L}\p{N})»])(?=[!?]+(?:[\s»)\]]|$))/gu, '\u00a0').replace(/« /g, '«\u00a0').replace(/(\d|\d\sn°|n°|N°) (?=[\p{L}\d])/gu, '$1\u00a0');

// ---------------------------------------------------------------- dates, telles que la salle les écrit : en français

/** « 2015-09-28 », « 1996-07 » quand le jour n'est pas connu, « 2010 » quand le mois non plus, « 2015-06/2015-08 » pour un trimestriel. Tout est calculé en UTC. */
export function lireDate(texte) {
  const [debut, fin] = texte.split('/'), [a, m, j] = debut.split('-').map(Number);
  return { a, m: m || null, j: j || null, t: Date.UTC(a, (m || 1) - 1, j || 1), complete: Boolean(m && j && !fin), fin: fin ? lireDate(fin) : null };
}
const premier = (j) => (j === 1 ? '1er' : String(j));
/** « juin à août », « 15 au 18 février », « 30 décembre 2013 au 7 janvier » : l'année de la fin reste à dire. */
function duree(d, f) {
  const an = f.a === d.a ? '' : ` ${d.a}`;
  return d.j && f.j ? `${premier(d.j)}${d.m === f.m && !an ? '' : ` ${MOIS[d.m - 1]}${an}`} au ${premier(f.j)} ${MOIS[f.m - 1]}` : `${MOIS[d.m - 1]}${an} à ${MOIS[f.m - 1]}`;
}
export const dateCourte = (d) => (d.fin ? duree(d, d.fin) : d.complete ? `${premier(d.j)} ${MOIS[d.m - 1]}` : d.m ? MOIS[d.m - 1] : 'sans mois');
export const dateLongue = (d) => (d.m ? `${dateCourte(d)} ${(d.fin || d).a}` : String(d.a));
export const jourSemaine = (d) => (d.complete ? JOURS[new Date(d.t).getUTCDay()] : '');
export const ecart = (a, b) => (a.complete && b.complete ? Math.round((b.t - a.t) / JOUR) : null);

/** « 1963/70/71…/2000/01 » → [1963, 1970, 1971, …, 2000, 2001] */
export function deplierAnnees(texte) {
  let siecle = 1900;
  return texte.split('/').map((x) => {
    if (x.length === 4) { siecle = Number(x.slice(0, 2)) * 100; return Number(x); }
    return siecle + Number(x);
  });
}
/** [1970, 2000, 2001] → « 1970/2000/01 », la façon d'écrire des étiquettes. */
export function plierAnnees(annees) {
  let siecle = null;
  return annees.map((a) => {
    const s = Math.floor(a / 100), court = s === siecle ? String(a % 100).padStart(2, '0') : String(a);
    siecle = s;
    return court;
  }).join('/');
}

// ---------------------------------------------------------------- les images qui viennent de la collection telles quelles

/** Le logo d'un titre, { f, l, h, page } ; rien s'il n'en a pas. Les notices, et donc les clés de la salle, ont l'apostrophe droite ; la page, la courbe. */
export const emblemeDe = (nom) => LIEU.logos?.[nom?.replaceAll('’', '\'')];
/** Son fichier, comme en-tête d'une page de cette année-là ; vide s'il n'en a pas, ou pas encore. */
export const logoDe = (nom, an) => { const l = emblemeDe(nom); return l?.page && an >= l.page ? l.f : ''; };
/** Celui d'un titre que la salle écrit en capitales, sur une affiche. */
export const logoEn = (nom) => Object.entries(LIEU.logos || {}).find(([n, l]) => l.page && n.toUpperCase() === nom)?.[1].f;
/** Le morceau k d'une coupure numérisée : c.m en donne la liste, un par page, avec sa largeur et sa hauteur. images.js sait où le prendre.
 *  Une liste vide : l'image n'est pas publique, et il ne reste que la notice. */
export const morceau = (c, k) => `coupures/${c.f}-${k}`;
/** La une d'un numéro entier. */
export const uneDe = (n) => `unes/${n.f}`;
/** La page du journal où est ce morceau ; 0 si la notice ne la dit pas. */
export const pageDe = (c, k) => c.p?.[k - 1] || c.p?.[0] || 0;
/** Le côté où se trouve une page : les paires à gauche, les impaires à droite. Sans numéro, on la suppose à droite. */
export const coteDe = (n) => (n && n % 2 === 0 ? 'g' : 'd');
/** Le premier morceau de chaque coupure en vrac, en petit, sur une seule image : la salle y découpe les siens. */
export const COUPURES = 'img/coupures.webp';
/** Où il s'y trouve : [x, y, largeur, hauteur], en pixels ; rien s'il n'y est pas. */
export const vignette = ({ m: [[, l, h, x, y] = []] }) => (x === undefined ? null : [x, y, Math.round(l * 14), Math.round(h * 14)]);
/** Les vraies images qui s'impriment dans la salle : il faut les avoir reçues pour la montrer, et elles comptent dans son poids. Les logos des étiquettes et des journaux en vrac, la planche de leurs coupures.
 *  Les autres viennent quand on ouvre une page. J : data/salle.json. */
export function attendues(J, modele) {
  const logos = [...J.textes.map((t) => (t.logo ? emblemeDe(t.logo)?.f : t.genre === 'a4-titre' ? logoEn(t.lignes[0]) : '')), ...J.objets.map((o) => (o.tete ? emblemeDe(o.titre)?.f : '')), ...(J.decor || []).map((o) => logoDe(o.titre, Number(o.date.slice(0, 4))))];
  return [...new Set(logos.filter(Boolean)), ...(modele.coupures.some(vignette) ? [COUPURES] : [])];
}
/** L'image de ce document n'est pas publique : d'une coupure il reste la notice, sur une fiche ; d'un numéro, une feuille à son nom. */
export const sansImage = (x) => (x.m ? !x.m.length : x.couverture === false);
const TOLERE = 0.03; // en deçà, une forme est la bonne : personne ne voit un journal étiré d'un trentième
/** La forme d'une image et celle du papier qu'on lui a prévu se ressemblent-elles ? En largeur et en hauteur, dans la même unité ou non. */
export const memeForme = (l, h, large, haut) => Math.abs((haut / large) * (l / h) - 1) <= TOLERE;
/** L'image d'un morceau vient d'arriver, et sa forme fait foi : la largeur mesurée reste, la hauteur suit. Une taille supposée garde sa surface.
 *  Rien ne dépasse la page. Vrai si la mesure a changé : la page est alors à refaire. */
export function mesurer(c, k, large, haut) {
  const q = c.m.find(([n]) => n === k);
  if (!c.serree || !q || memeForme(q[1], q[2], large, haut)) return false;
  const { page: P, format: F } = LIEU, [L, H] = c.volume ? [P.l - 2 * P.marge, P.bas - P.haut] : [F.l - 3, F.h - 6.1], forme = haut / large, l = Math.min(L, H / forme, c.supposee ? Math.sqrt((q[1] * q[2]) / forme) : q[1]);
  q[1] = l; q[2] = l * forme;
  if (c.volume) c.volume.pages = null;
  return true;
}
/** Ce qui se regarde de près une fois sur la table : la une d'un numéro complet, toute coupure ou la fiche qui la remplace, et ce que l'on a mis de côté. */
export const dePres = (e) => (e.type === 'numero' && !sansImage(e.objet)) || e.type === 'coupure' || (e.type === 'table' && e.objet.documents.length > 0);
/** Une coupure de plusieurs pages se regarde en plusieurs fois : [{ n : la page, m : ses morceaux }]. Un volume ouvert en montre deux à la fois ;
 *  un journal plié n'en montre qu'une, puis s'ouvre à la suite. Sans image, une seule fois : la page où elle a paru. */
export function ouvertures(c) {
  if (!c.vues) {
    c.vues = [];
    for (const q of c.m) { const n = pageDe(c, q[0]), d = c.vues.at(-1); if (d && c.volume && n && n >> 1 === d.n >> 1) d.m.push(q); else c.vues.push({ n, m: [q] }); }
    if (!c.vues.length) c.vues.push({ n: pageDe(c, 1), m: [] });
  }
  return c.vues;
}

// ---------------------------------------------------------------- construction

/** L'apostrophe courbe partout : les notices mêlent les deux. */
export const apostrophes = (x) => (typeof x === 'string' ? x.replace(/(\p{L})'(?=[\p{L}\d«“"])/gu, '$1’') : Array.isArray(x) ? x.map(apostrophes) : x);

/** Le numéro que porte un identifiant : « iwac-article-0007804 » → « 7804 ». Les fichiers d'une grande salle s'y retrouvent par lui (parties.js). */
export const numeroDans = (f) => String(Number(f.slice(f.lastIndexOf('-') + 1)));
const identifiant = (genre, n) => `iwac-${genre}-${String(n).padStart(7, '0')}`;
/** Une image dont on ne sait pas encore la taille : autant de papier qu'une coupure ordinaire. À son arrivée, elle garde cette surface et prend sa forme (mesurer). */
const SUPPOSEE = [20, 18];

/** Un enregistrement : sa notice, sa durée en minutes, la langue de son titre, et la case de la planche où est sa pochette (-1 : sa photographie n'est pas en ligne). */
const disque = ([id, f, titre, date, minutes = 0, l = '', u = -1]) => ({ quoi: 'disque', id, f, titre: apostrophes(titre), date: date ? lireDate(date) : null, minutes, l, u });

/** Les coupures serrées, une ligne chacune, les mots répétés dans des listes → les mêmes qu'en toutes lettres. */
function coupuresDe(D, parId) {
  const de = (liste) => { const L = apostrophes(D[liste] || []); return (R) => R.map((i) => L[i]); }, auteurs = de('auteurs'), sujets = de('sujets'), lieux = de('lieux'), S = apostrophes(D.sources || []);
  return Object.entries(D.titres).flatMap(([q, lignes]) => {
    const titre = parId.get(q);
    if (!titre) throw new Error(`Titre sans place dans la salle : ${q}`);
    return lignes.map(([id, n, d, l, t, a, s, g, p, image, source = -1]) => ({
      id: String(id), f: identifiant('article', n), j: titre.journal, d, l: D.langues[l], t: apostrophes(t), a: auteurs(a), s: sujets(s), g: lieux(g), p: p.length ? p : undefined,
      m: image === 1 ? [[1, ...SUPPOSEE]] : image || [], supposee: image === 1, serree: true, source: S[source] || '', titre,
    }));
  });
}
/** Les numéros serrés. « 23|24 », un numéro double, s'écrit « 23-24 ». h : sa hauteur, quand sa couverture n'a pas la forme des autres. */
function numerosDe(D) {
  const S = apostrophes(D.sources || []);
  return Object.entries(D.titres).flatMap(([periodique, lignes]) => lignes.map(([id, n, d, numero, p, source, l, couverture, u, accroche = '', h]) => ({
    id: String(id), f: identifiant('issue', n), periodique, n: String(numero).replace('|', '-'), d, p, u, une: accroche, l: D.langues[l], couverture: Boolean(couverture), source: S[source] || '', h,
  })));
}
/** Le sommaire d'un numéro : [{ p : ses pages, b : sa rubrique, t : son titre, a : qui signe, r : son résumé, s'il est donné }]. */
export function detailler(n, toc) { n.toc = toc.map((q) => Object.fromEntries(Object.entries(q).map(([k, v]) => [k, k === 'p' ? v : apostrophes(v)]))); }
/** r : un texte, ou { fr : un texte } quand il n'existe pas dans la langue de la page. c.r reste absent tant qu'on n'a pas demandé le résumé ; il est vide quand il n'y en a pas. */
export function resumer(c, r) { const [langue, texte] = typeof r === 'object' && r ? Object.entries(r)[0] : ['', r || '']; c.rl = langue; c.r = apostrophes(texte); }

/** lieu : la définition de la salle ; mots : les siens, dans la langue de la page ; coupures, numeros, piles : ses données (data/*.json) ;
 *  resumes : { identifiant : un texte, ou { fr : un texte } quand il n'existe pas dans la langue de la page } ; absent quand ils viennent titre par titre ;
 *  piles : { « vrac-carton » : [première coupure de chaque numéro, du fond vers le dessus], … }, tel que l'atelier l'a posé ;
 *  listes : ce que montrent certains coins (data/coins.json). */
export function construire(lieu, mots, { coupures, numeros, piles = {}, resumes, listes = {} }) {
  const cles = new Map(); // ce que peut dire l'adresse (#…) → { type, objet }
  const titres = lieu.titres.map((t) => ({ ...t, journal: t.journal || t.nom, volumes: [], exemplaires: [], coupures: [], annees: t.annees && deplierAnnees(t.annees) }));
  const parId = new Map(titres.map((t) => [t.id, t])), parJournal = new Map(titres.filter((t) => t.range !== 'absent').map((t) => [t.journal, t])), feuilles = new Map();
  for (const t of titres) cles.set(`titre-${t.id}`, { type: 'titre', objet: t });
  // un journal qui a changé de nom : chacun mène à l'autre
  for (const t of titres) if (t.suite) {
    const { id, an } = typeof t.suite === 'string' ? { id: t.suite } : t.suite, s = parId.get(id);
    if (!s) throw new Error(`Titre inconnu, donné pour la suite de ${t.nom} : ${id}`);
    t.devient = { titre: s, an }; s.etait = { titre: t, an };
  }
  if (!Array.isArray(coupures)) coupures = coupuresDe(coupures, parId);
  else for (const c of coupures) for (const k of ['t', 'a', 's', 'g']) c[k] = apostrophes(c[k]);
  if (!Array.isArray(numeros)) numeros = numerosDe(numeros);

  for (const c of coupures) {
    c.date = lireDate(c.d);
    if (resumes) resumer(c, resumes[c.f]);
    const t = c.titre || parJournal.get(c.j);
    if (!t) throw new Error(`Journal sans place dans la salle : ${c.j}`);
    c.titre = t;
    t.coupures.push(c);
    cles.set(c.f, { type: 'coupure', objet: c });
    if (t.range === 'relie') {
      const trim = t.unite === 'A' ? 0 : Math.ceil((c.date.m || 1) / 3), id = `volume-${t.id}-${c.date.a}${trim ? `-t${trim}` : ''}`; // trim : 0 pour une année entière
      let v = cles.get(id)?.objet;
      if (!v) {
        const debut = Date.UTC(c.date.a, trim ? (trim - 1) * 3 : 0, 1), fin = Date.UTC(c.date.a, trim ? trim * 3 : 12, 1);
        v = { id, titre: t, an: c.date.a, trim, debut, fin, jours: Math.round((fin - debut) / JOUR), coupures: [], T: 6.5, H: 42, D: 31 };
        cles.set(id, { type: 'volume', objet: v });
        t.volumes.push(v);
      }
      c.volume = v;
      v.coupures.push(c);
    } else {
      const cle = `${t.id}|${c.d}`;
      if (!feuilles.has(cle)) { const e = { titre: t, date: c.date, coupures: [] }; feuilles.set(cle, e); t.exemplaires.push(e); }
      c.exemplaire = feuilles.get(cle);
      c.exemplaire.coupures.push(c);
    }
  }
  const parDate = (a, b) => a.date.t - b.date.t || (a.p?.[0] || 99) - (b.p?.[0] || 99) || Number(a.id) - Number(b.id); // le même jour : dans l'ordre des pages

  for (const t of titres) {
    t.coupures.sort(parDate);
    t.exemplaires.sort((a, b) => a.date.t - b.date.t);
    t.volumes.sort((a, b) => a.an - b.an || a.trim - b.trim);
    t.volumes.forEach((v, i) => { v.rang = i; v.avant = t.volumes[i - 1] || null; v.apres = t.volumes[i + 1] || null; });
    for (const groupe of [...t.volumes, ...t.exemplaires]) {
      groupe.coupures.sort(parDate);
      groupe.coupures.forEach((c, i) => { c.rang = i; if (groupe.jours) c.u = ((c.date.t - groupe.debut) / JOUR + 0.5) / groupe.jours; }); // u : place dans l'épaisseur du volume, de 0 à 1
      // Les coupures d'un même jour viennent du même numéro : k est leur rang ce jour-là.
      for (let i = 0; i < groupe.coupures.length;) {
        const jour = groupe.coupures.filter((c) => c.d === groupe.coupures[i].d);
        jour.forEach((c, k) => { c.k = k; c.nk = jour.length; c.memeJour = jour; });
        i += jour.length;
      }
    }
  }

  // les piles, du dessus vers le dessous : c'est dans cet ordre qu'on les fouille
  const tas = (lieu.tas || []).map((q) => {
    const T = { ...q, ...mots.tas?.tous, ...mots.tas?.[q.id], exemplaires: [...(piles[q.id] || [])].reverse().map((f) => cles.get(f).objet.exemplaire) };
    T.exemplaires.forEach((e, i) => { e.tas = T; e.place = i; });
    T.coupures = T.exemplaires.flatMap((e) => e.coupures);
    T.coupures.forEach((c, i) => { c.dansTas = i; });
    cles.set(T.id, { type: 'tas', objet: T });
    return T;
  });
  for (const e of feuilles.values()) if (!e.tas) throw new Error(`Numéro sans place : ${e.titre.nom}, ${e.coupures[0].d}`);

  for (const n of numeros) { n.date = lireDate(n.d); n.une = apostrophes(n.une); if (n.toc) detailler(n, n.toc); }
  const parNumero = (a, b) => a.date.t - b.date.t || (Number.parseInt(a.n, 10) || 0) - (Number.parseInt(b.n, 10) || 0) || Number(numeroDans(a.f)) - Number(numeroDans(b.f)); // la même date pour plusieurs : leur numéro dit l'ordre
  const periodiques = (lieu.periodiques || []).map((q) => {
    const P = { ...q, ...mots.periodiques?.tous, ...mots.periodiques?.[q.id], numeros: numeros.filter((n) => (n.periodique ? n.periodique === q.id : n.j === q.nom)).sort(parNumero) };
    P.numeros.forEach((n, i) => {
      n.titre = P;
      n.h ||= P.h;
      n.rang = i;
      n.avant = P.numeros[i - 1] || null;
      n.apres = P.numeros[i + 1] || null;
      cles.set(n.f, { type: 'numero', objet: n });
    });
    cles.set(P.id, { type: 'periodique', objet: P });
    return P;
  });
  for (const n of numeros) if (!n.titre) throw new Error(`Périodique sans place dans la salle : ${n.periodique || n.j}`);

  const coins = (lieu.coins || []).map((q) => { const L = listes[q.liste] || [], K = { ...q, ...mots.coins?.[q.id], donnees: q.liste === 'dvd' ? L.map(disque) : L }; for (const d of K.donnees) if (d.quoi) d.coin = K; cles.set(K.id, { type: 'coin', objet: K }); return K; });
  // la table de lecture : ce que l'on y a mis de côté, dans l'ordre où on l'y voit (decote.js)
  const table = { id: 'table', trouves: [], documents: [], parDate: false };
  if (cles.has('table') || cles.has('salle')) throw new Error('« salle » et « table » sont des adresses de la page : aucun endroit de la salle ne peut les prendre.');
  cles.set(table.id, { type: 'table', objet: table });
  return { titres, tas, periodiques, coins, table, coupures, numeros, cles };
}

// ---------------------------------------------------------------- noms, tels que la salle les écrit

const TRIM = ['janvier à mars', 'avril à juin', 'juillet à septembre', 'octobre à décembre'];
export const periode = (v) => (v.trim ? `${TRIM[v.trim - 1]} ${v.an}` : String(v.an));
export const nomVolume = (v) => `${v.titre.nom}, ${periode(v)}`;
/** « n° 184 », ou la date quand le numéro n'est pas imprimé sur la couverture. */
export const numeroDit = (n) => (n.n ? `n° ${n.n}` : dateLongue(n.date));
export const nomNumero = (n) => `${n.titre.nom}, ${numeroDit(n)}`;

// ---------------------------------------------------------------- voisinages

/** La coupure d'avant (-1) ou d'après (1) : dans un volume, celle du signet voisin ; dans une pile, celle du numéro voisin. */
export function voisine(c, sens) {
  if (c.exemplaire) return c.exemplaire.tas.coupures[c.dansTas + sens] || null;
  const ici = c.volume.coupures[c.rang + sens];
  if (ici) return ici;
  const v = sens < 0 ? c.volume.avant : c.volume.apres;
  return v ? v.coupures.at(sens < 0 ? -1 : 0) : null;
}
/** Ce qu'un document montre une fois posé : un journal a une une, un magazine une couverture ; un numéro en vrac est plié à la page de sa coupure ; un volume ouvert montre deux pages, et la coupure. */
export const face = (x) => (x.m && sansImage(x) ? 'fiche' : x.volume ? 'coupure' : x.exemplaire ? 'page' : x.titre.journal ? 'une' : 'couverture');

const SEMAINE = 7;
/** Ce que la collection garde de la même semaine sous d'autres titres : [{ x, jours : l'écart, ailleurs : un autre pays }], cinq au plus.
 *  D'abord un autre pays, puis le plus proche en date. Un titre ne revient que si les autres laissent de la place. Seuls comptent les documents datés au jour. */
export function memeSemaine(modele, x, combien = 5) {
  if (!x.date.complete) return [];
  const D = (modele.auJour ||= [...modele.coupures, ...modele.numeros].filter((y) => y.date.complete).sort((a, b) => a.date.t - b.date.t || Number(a.id) - Number(b.id)));
  const debut = x.date.t - SEMAINE * JOUR, fin = x.date.t + SEMAINE * JOUR, P = [];
  let i = 0;
  for (let j = D.length; i < j;) { const k = (i + j) >> 1; if (D[k].date.t < debut) i = k + 1; else j = k; }
  for (; i < D.length && D[i].date.t <= fin; i++) { const y = D[i]; if (y.titre.nom !== x.titre.nom) P.push({ x: y, jours: ecart(x.date, y.date), ailleurs: y.titre.pays !== x.titre.pays }); }
  const ordre = (a, b) => b.ailleurs - a.ailleurs || Math.abs(a.jours) - Math.abs(b.jours), vus = new Set();
  P.sort(ordre);
  const premiers = P.filter((p) => !vus.has(p.x.titre.nom) && vus.add(p.x.titre.nom)), autres = P.filter((p) => !premiers.includes(p));
  return [...premiers, ...autres].slice(0, combien).sort(ordre);
}
