// Le modèle de la salle : ce qu'elle contient, ce que la collection y a pris, et où cela se trouve.
// Rien n'est dessiné ici. La liste (app.js) et le dessin (scene.js) lisent le même modèle ; ce qui est propre à une salle vient de sa définition.
//
// Trois façons d'être rangé :
//   relie : en volumes, un par trimestre ;
//   vrac  : quelques numéros mêlés à d'autres titres, dans des piles, ou isolés ;
//   absent : des titres que la salle contient mais dont la collection n'a rien retenu.
// À part : les périodiques dont la collection garde des numéros entiers.

import { LIEU } from './lieu.js';

export const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
export const LANGUES = { Français: 'fr', Anglais: 'en', Ewé: 'ee', Kabyè: 'kbp', Arabe: 'ar' };
const JOUR = 86400000;
/** Espaces insécables du français : devant : ; ! ? », après «, entre un nombre et ce qu'il compte. */
export const espacer = (t) => t.replace(/ (?=[:;!?»])/g, '\u00a0').replace(/« /g, '«\u00a0').replace(/(\d|\d\sn°|n°|N°) (?=[\p{L}\d])/gu, '$1\u00a0');

// ---------------------------------------------------------------- dates, telles que la salle les écrit : en français

/** « 2015-09-28 », « 1996-07 » quand le jour n'est pas connu, « 2015-06/2015-08 » pour un trimestriel. Tout est calculé en UTC. */
export function lireDate(texte) {
  const [debut, fin] = texte.split('/'), [a, m, j] = debut.split('-').map(Number);
  return { a, m: m || null, j: j || null, t: Date.UTC(a, (m || 1) - 1, j || 1), complete: Boolean(m && j && !fin), fin: fin ? lireDate(fin) : null };
}
const premier = (j) => (j === 1 ? '1er' : String(j));
export const dateCourte = (d) => (d.fin ? `${MOIS[d.m - 1]}${d.fin.a === d.a ? '' : ` ${d.a}`} à ${MOIS[d.fin.m - 1]}` : d.complete ? `${premier(d.j)} ${MOIS[d.m - 1]}` : d.m ? MOIS[d.m - 1] : 'sans mois');
export const dateLongue = (d) => `${dateCourte(d)} ${(d.fin || d).a}`;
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

/** Le logo d'un titre, comme en-tête d'une page de cette année-là ; vide s'il n'en a pas, ou pas encore. */
export const logoDe = (journal, an) => { const l = LIEU.logos[journal]; return l?.page && an >= l.page ? l.f : ''; };
/** Le morceau k d'une coupure numérisée : c.m en donne la liste, un par page, avec sa largeur et sa hauteur. images.js sait où le prendre. */
export const morceau = (c, k) => `coupures/${c.f}-${k}`;
/** La une d'un numéro entier. */
export const uneDe = (n) => `unes/${n.f}`;
/** La page du journal où est ce morceau ; 0 si la notice ne la dit pas. */
export const pageDe = (c, k) => c.p?.[k - 1] || c.p?.[0] || 0;
/** Le côté où se trouve une page : les paires à gauche, les impaires à droite. Sans numéro, on la suppose à droite. */
export const coteDe = (n) => (n && n % 2 === 0 ? 'g' : 'd');
/** Le premier morceau de chaque coupure en vrac, en petit, sur une seule image : la salle y découpe les siens. */
export const COUPURES = 'img/coupures.webp';
/** Où il s'y trouve : [x, y, largeur, hauteur], en pixels. */
export const vignette = ({ m: [[, l, h, x, y]] }) => [x, y, Math.round(l * 14), Math.round(h * 14)];
/** Ce qui se regarde de près une fois sur la table : la une d'un numéro complet, toute coupure, et ce que l'on a mis de côté. */
export const dePres = (e) => e.type === 'numero' || e.type === 'coupure' || (e.type === 'table' && e.objet.documents.length > 0);
/** Une coupure de plusieurs pages se regarde en plusieurs fois : [{ n : la page, m : ses morceaux }]. Un volume ouvert en montre deux à la fois ;
 *  un journal plié n'en montre qu'une, puis s'ouvre à la suite. */
export function ouvertures(c) {
  if (!c.vues) {
    c.vues = [];
    for (const q of c.m) { const n = pageDe(c, q[0]), d = c.vues.at(-1); if (d && c.volume && n && n >> 1 === d.n >> 1) d.m.push(q); else c.vues.push({ n, m: [q] }); }
  }
  return c.vues;
}

// ---------------------------------------------------------------- construction

/** L'apostrophe courbe partout : les notices mêlent les deux. */
const apostrophes = (x) => (typeof x === 'string' ? x.replace(/(\p{L})'(?=[\p{L}\d«“"])/gu, '$1’') : Array.isArray(x) ? x.map(apostrophes) : x);

/** lieu : la définition de la salle ; mots : les siens, dans la langue de la page ; coupures, numeros, piles : ses données (data/*.json) ;
 *  resumes : { identifiant : un texte, ou { fr : un texte } quand il n'existe pas dans la langue de la page } ;
 *  piles : { « vrac-carton » : [première coupure de chaque numéro, du fond vers le dessus], … }, tel que l'atelier l'a posé. */
export function construire(lieu, mots, { coupures, numeros, piles, resumes = {} }) {
  const cles = new Map(); // ce que peut dire l'adresse (#…) → { type, objet }
  const titres = lieu.titres.map((t) => ({ ...t, journal: t.journal || t.nom, volumes: [], exemplaires: [], coupures: [], annees: t.annees && deplierAnnees(t.annees) }));
  const parJournal = new Map(titres.filter((t) => t.range !== 'absent').map((t) => [t.journal, t])), feuilles = new Map();
  for (const t of titres) cles.set(`titre-${t.id}`, { type: 'titre', objet: t });

  for (const c of coupures) {
    c.date = lireDate(c.d);
    const r = resumes[c.f] || '';
    [c.rl, c.r] = typeof r === 'string' ? ['', r] : Object.entries(r)[0]; // rl : la langue du résumé, quand ce n'est pas celle de la page
    for (const k of ['t', 'r', 'a', 's', 'g']) c[k] = apostrophes(c[k]);
    const t = parJournal.get(c.j);
    if (!t) throw new Error(`Journal sans place dans la salle : ${c.j}`);
    c.titre = t;
    t.coupures.push(c);
    cles.set(c.f, { type: 'coupure', objet: c });
    if (t.range === 'relie') {
      const trim = Math.ceil(c.date.m / 3), id = `volume-${t.id}-${c.date.a}-t${trim}`;
      let v = cles.get(id)?.objet;
      if (!v) {
        const debut = Date.UTC(c.date.a, (trim - 1) * 3, 1), fin = Date.UTC(c.date.a, trim * 3, 1);
        v = { id, titre: t, an: c.date.a, trim, debut, fin, jours: Math.round((fin - debut) / JOUR), coupures: [], T: 6.5, H: 42, D: 31 };
        cles.set(id, { type: 'volume', objet: v });
        t.volumes.push(v);
      }
      c.volume = v;
      v.coupures.push(c);
    } else {
      const cle = `${c.j}|${c.d}`;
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
  const tas = lieu.tas.map((q) => {
    const T = { ...q, ...mots.tas[q.id], exemplaires: [...piles[q.id]].reverse().map((f) => cles.get(f).objet.exemplaire) };
    T.exemplaires.forEach((e, i) => { e.tas = T; e.place = i; });
    T.coupures = T.exemplaires.flatMap((e) => e.coupures);
    T.coupures.forEach((c, i) => { c.dansTas = i; });
    cles.set(T.id, { type: 'tas', objet: T });
    return T;
  });
  for (const e of feuilles.values()) if (!e.tas) throw new Error(`Numéro sans place : ${e.titre.nom}, ${e.coupures[0].d}`);

  const periodiques = lieu.periodiques.map((q) => {
    const P = { ...q, ...mots.periodiques[q.id], numeros: numeros.filter((n) => n.j === q.nom) };
    P.numeros.forEach((n, i) => {
      n.date = lireDate(n.d);
      n.une = apostrophes(n.une);
      for (const a of n.toc) for (const k of ['t', 'b', 'a', 'r']) a[k] = apostrophes(a[k]);
      n.titre = P;
      n.rang = i;
      n.avant = P.numeros[i - 1] || null;
      n.apres = P.numeros[i + 1] || null;
      cles.set(n.f, { type: 'numero', objet: n });
    });
    cles.set(P.id, { type: 'periodique', objet: P });
    return P;
  });
  for (const n of numeros) if (!n.titre) throw new Error(`Périodique sans place dans la salle : ${n.j}`);

  const coins = lieu.coins.map((q) => { const K = { ...q, ...mots.coins[q.id] }; cles.set(K.id, { type: 'coin', objet: K }); return K; });
  // la table de lecture : ce que l'on y a mis de côté, dans l'ordre où on l'y voit (decote.js)
  const table = { id: 'table', trouves: [], documents: [], parDate: false };
  if (cles.has('table') || cles.has('salle')) throw new Error('« salle » et « table » sont des adresses de la page : aucun endroit de la salle ne peut les prendre.');
  cles.set(table.id, { type: 'table', objet: table });
  return { titres, tas, periodiques, coins, table, coupures, numeros, cles };
}

// ---------------------------------------------------------------- noms, tels que la salle les écrit

const TRIM = ['janvier à mars', 'avril à juin', 'juillet à septembre', 'octobre à décembre'];
export const periode = (v) => `${TRIM[v.trim - 1]} ${v.an}`;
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
export const face = (x) => (x.volume ? 'coupure' : x.exemplaire ? 'page' : x.titre.journal ? 'une' : 'couverture');
