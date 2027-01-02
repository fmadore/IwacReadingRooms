// La page autour de la salle : la fiche (tout ce que montre le dessin, en liste), le cartel, les commandes.
// La fiche fonctionne seule ; le dessin s'ajoute quand il est prêt. L'adresse (#…) dit où l'on est :
// un lien de la fiche, un clic dans le dessin et la marche changent la même adresse.
//
// Ce que dit chaque endroit est dans fiches.js. Ce fichier n'importe jamais three.js, même par un autre : la liste doit arriver sans l'attendre.

import { reglages, adresse, notice, recevoirJson } from './adresses.js';
import { LIEU, ouvrirLieu } from './lieu.js';
import { transcription } from './transcriptions.js';
import { viderCache } from './cache.js';
import { LANGUES, resumer, construire, voisine, espacer as espacerFrancais, dePres, face, ouvertures, morceau, sansImage } from './modele.js';
import { declarerSources, lireImage, aPlusFin, telleQuelle, absente } from './images.js';
import { creerDecote, ordonner, tableVenue, adresseDe, PLACES } from './decote.js';
import { squelette, versDehors, fleche } from './squelette.js';
import { creerFiches, h } from './fiches.js';
import { completer, sourcesParTitre } from './parties.js';

const app = document.getElementById('app'), racine = document.documentElement, TITRE = document.title;
const FR = reglages.lang === 'fr';

// ---------------------------------------------------------------- les mots, puis la page

const [{ default: T }, { default: definition }, { default: M }] = await Promise.all([
  FR ? import('./textes/fr.js') : import('./textes/en.js'), import(adresse('definition.js')), import(adresse(`mots.${reglages.lang}.js`)),
]).catch((e) => { app.classList.add('liste'); throw e; }); // la page dit alors, sans la salle, que la visite n'a pas pu commencer
ouvrirLieu(definition);
app.innerHTML = squelette(T, M);
if (LIEU.planche && !LIEU.planche.vide) { app.style.setProperty('--planche', `url("${adresse('img/unes.webp')}")`); app.style.setProperty('--colonnes', LIEU.planche.colonnes); app.style.setProperty('--rangs', LIEU.planche.rangs); }

const $ = (id) => document.getElementById(id);
const fiche = $('fiche'), contenu = $('contenu'), fil = $('fil'), canevas = $('dessin'), bulle = $('bulle'), bas = $('bas');
const reduit = matchMedia('(prefers-reduced-motion: reduce)'), sombre = matchMedia('(prefers-color-scheme: dark)');
const doigt = matchMedia('(pointer: coarse)'), debout = matchMedia('(max-aspect-ratio: 1/1)'); // écran plus haut que large

/** Les espaces insécables, dans la langue de la page, et celles du français dans ce que les notices disent en français. Une notice écrit parfois « manipulateur? » : l'espace qui manque se met aussi, mais jamais dans une autre langue. */
function espacer(noeud) {
  const w = document.createTreeWalker(noeud, NodeFilter.SHOW_TEXT), page = document.documentElement.lang.slice(0, 2);
  for (let t; (t = w.nextNode());) { const l = (t.parentElement.closest('[lang]')?.lang || page).slice(0, 2), s = l === 'fr' ? espacerFrancais(t.data) : FR ? t.data : T.espacer(t.data); if (s !== t.data) t.data = s; }
}

let modele = null, fiches = null, scene = null, decote = null, etat = null;
const enMain = (e) => e.type === 'volume' || e.type === 'coupure' || e.type === 'numero';
/** Assis à la table : un document en main, ou tous ceux que l'on a mis de côté. */
const aTable = (e) => e.type === 'table', assis = (e) => enMain(e) || aTable(e);
let temoin = null; // la clé du document que l'on garde sous les yeux pendant que l'on regarde les autres
/** Il est sur cette table, et il y en a d'autres à regarder à côté de lui. */
const garde = (e) => aTable(e) && e.objet.documents.length > 1 && e.objet.documents.some((d) => d.cle === temoin);
/** L'image se partage alors : lui d'un côté, les autres de l'autre. La fiche ouverte la reprend tout entière. */
const partage = () => !!scene && !ouverte() && garde(etat);
/** Les documents de la table, sans celui que l'on garde. */
const autres = () => etat.objet.documents.filter((d) => d.cle !== temoin || !garde(etat));
/** Où l'on est, tel que le dessin doit le montrer. */
const pourScene = () => ({ ...etat, temoin: partage() ? temoin : null });

// ---------------------------------------------------------------- mémoire du parcours, dans ce navigateur seulement

const CLE = `iwac-reading-rooms-${reglages.room}-parcours`, CLE_TABLE = `iwac-reading-rooms-${reglages.room}-table`, CLE_LISTE = 'iwac-reading-rooms-liste';
const memoire = {
  lire(cle, sinon) { try { return JSON.parse(localStorage.getItem(cle)) ?? sinon; } catch { return sinon; } },
  ecrire(cle, x) { try { localStorage.setItem(cle, JSON.stringify(x)); } catch { /* sans mémoire, la visite marche aussi */ } },
};
let parcours = [];
const vu = (cle) => parcours.includes(cle);
function retenir(cle) {
  parcours = [...parcours.filter((x) => x !== cle), cle];
  memoire.ecrire(CLE, parcours);
}

// ---------------------------------------------------------------- où l'on est

/** Une adresse abîmée en chemin (un « % » de trop) mène à la salle, elle n'arrête pas la visite. */
const decoder = (x) => { try { return decodeURIComponent(x); } catch { return x; } };
function lire(ancre) {
  const cle = decoder(ancre.replace(/^#/, '')), t = modele.cles.get(cle);
  if (cle.startsWith('table=')) { const venue = tableVenue(modele, cle), deux = venue?.deux; return venue && !decote.meme(venue.documents) ? { type: 'table', objet: venue, cle, deux } : { ...lire('#table'), deux }; }
  return t ? { ...t, cle } : { type: 'salle', cle: 'salle' };
}
/** L'adresse de la page. Celle de ma table nomme ses documents, pour que la copier suffise à la partager ; une marque dans l'historique dit que c'est la mienne, même si j'y ai changé quelque chose depuis. */
const ici = () => lire(history.state?.table ? '#table' : location.hash);
const adresseIci = () => (etat?.cle === 'table' ? '#table' : location.hash || '#salle');
function signer() {
  if (etat.cle !== 'table' || reglages.embedded) return;
  try { history.replaceState({ table: 'mienne' }, '', `#${adresseDe(etat.objet)}`); montres = ''; } catch { /* l'adresse attendra */ }
}
const cleDe = (e) => (e.type === 'salle' ? 'salle' : e.type === 'titre' ? `titre-${e.objet.id}` : e.type === 'coupure' || e.type === 'numero' ? e.objet.f : e.objet.id);
function parent(e) {
  if (e.type === 'coupure') return e.objet.exemplaire ? e.objet.exemplaire.tas.id : e.objet.volume.id;
  if (e.type === 'volume') return `titre-${e.objet.titre.id}`;
  if (e.type === 'numero') return e.objet.titre.id;
  return e.type === 'salle' ? null : 'salle';
}
function chemin(e) {
  const l = [];
  for (let c = e; c; c = parent(c) && lire(parent(c))) l.unshift(c);
  return l;
}
/** Où se repose un document : le meuble, la pile ou le carton d'où il vient. */
const rangement = (e) => (e.type === 'coupure' && e.objet.volume ? `titre-${e.objet.titre.id}` : e.objet?.coin || parent(e)); // un numéro exposé (coin) retourne là où la salle le montre
/** Ce qui précède et ce qui suit un document : [avant, après], chacun { cle, mots : ce que dit le bouton, pile }. */
function cotes(e) {
  const o = e.objet, f = (l, quoi, pas) => l.map((x, i) => ({ cle: x ? x.cle || x.f || x.id : '', mots: quoi === 'journal' && !pas ? ['', '', ''] : T.cote(quoi, i, pas), pile: quoi === 'journal' }));
  if (e.type === 'coupure') return f([voisine(o, -1), voisine(o, 1)], o.exemplaire ? 'journal' : 'signet', o.exemplaire?.tas.pas);
  if (aTable(e)) { const L = autres(), i = L.findIndex((d) => d.cle === e.vise); return f([i < 0 ? L.at(-1) : L[i - 1], L[i + 1]], 'document'); }
  return e.type === 'volume' || e.type === 'numero' ? f([o.avant, o.apres], e.type) : null;
}

const defilement = new Map();
/** Va quelque part. Dans un bloc, sans rien ajouter à l'historique : le bouton « Précédent » doit quitter la page, pas défaire la visite. */
const changer = (cle) => { if (!cle) return; if (adresseIci() === `#${cle}`) montrer(); else if (reglages.embedded) location.replace(`#${cle}`); else location.hash = cle; };
let accueil = true, accueilli = false; // l'entrée se présente ; dès que l'on marche, que l'on regarde autour ou que l'on ouvre un document, elle s'efface pour de bon
const congedier = () => { if (accueil) { accueil = false; accueilli = true; presenter(); } };
let deTable = null; // le document que l'on vient de prendre sur la table : { cle, vers : l'adresse de cette table }. On l'y repose d'un geste
let deboutA = 'salle'; // où l'on était avant de s'asseoir à la table : on y revient en la quittant
let passage = ''; // le papier que l'on vient de prendre dans la salle : la fiche s'ouvre à l'endroit qui en parle
let voulu = null; // la fiche ouverte ou fermée par choix ; sans choix, elle s'ouvre avec un volume, et laisse d'abord voir ce qui se regarde : une une, une vraie coupure
const dOffice = () => enMain(etat) && !dePres(etat);
const listeSeule = () => app.classList.contains('liste');
const ouverte = () => listeSeule() || (!etat.pres && (voulu ?? dOffice()));

/** Écrit la fiche, le cartel et les commandes de l'endroit où l'on est. */
function ecrire() {
  const route = chemin(etat), taille = (t) => t.dataset.image + ('petite' in t.dataset ? ' petite' : '');
  const dessinees = new Map([...contenu.querySelectorAll('canvas[data-la]')].map((t) => [taille(t), t]));
  veille.disconnect(); // ne pas conserver les vignettes hors écran de la fiche précédente
  contenu.innerHTML = fiches.fiche(etat); espacer(contenu); designe = null; nommerHeure(); compter();
  for (const nom of deplies.get(etat.cle) || []) deplier(nom);
  for (const t of contenu.querySelectorAll('canvas[data-image]')) {
    const d = dessinees.get(taille(t));
    if (!d) { veille.observe(t); continue; }
    // une image déjà dessinée ne se redessine pas : elle prend la place, et les mots, de la nouvelle
    dessinees.delete(taille(t)); if (t.hasAttribute('aria-label')) d.setAttribute('aria-label', t.getAttribute('aria-label')); t.replaceWith(d);
  }
  app.dataset.arret = etat.type;
  app.classList.toggle('document', assis(etat)); app.classList.toggle('pres', !!etat.pres);
  document.title = etat.type === 'salle' ? TITRE : `${fiches.onglet(etat)} – ${T.nomPage}`;
  if ($('agrandir')) $('agrandir').hash = etat.cle;
  fil.hidden = route.length < 2;
  fil.innerHTML = `<ol>${route.slice(0, -1).map((e) => `<li><a href="#${h(e.cle)}">${h(fiches.nom(e))}</a></li>`).join('')}</ol>`;
  espacer(fil);
  commander();
  presenter();
  decrire();
  completerFiche();
}
/** Une grande salle ne charge pas d'avance ce que dit chaque document (parties.js) : la fiche est déjà là, ce qui manque vient s'y ranger, sans déplacer ce qu'on lit. */
async function completerFiche() {
  const place = contenu.querySelector('[data-partie][aria-busy]'), { objet } = etat;
  if (!place) return;
  const venu = await completer(objet);
  if (!place.isConnected) return; // on est déjà ailleurs
  const avant = place.getBoundingClientRect(), actif = place.contains(document.activeElement);
  place.innerHTML = fiches.partie(place.dataset.partie, objet, !venu); espacer(place); place.removeAttribute('aria-busy');
  if (actif) { place.tabIndex = -1; place.focus({ preventScroll: true }); }
  // la plupart des navigateurs gardent d'eux-mêmes en place ce que l'on a sous les yeux ; aux autres, on le rend
  if (!CSS.supports('overflow-anchor', 'auto') && avant.bottom < fiche.getBoundingClientRect().top) fiche.scrollTop += place.getBoundingClientRect().height - avant.height;
  presenter();
}

// Ce que la fiche garde replié ne s'écrit qu'une fois ouvert : une grande salle a sept mille documents.
const deplies = new Map(); // où → ce que l'on y a déplié, pour l'y retrouver
function deplier(nom, retenu = true) {
  const d = contenu.querySelector(`[data-pli="${CSS.escape(nom)}"]`), corps = d?.lastElementChild;
  if (!d) return;
  if (!corps.hasChildNodes()) {
    corps.innerHTML = fiches.pli(nom); espacer(corps);
    for (const t of corps.querySelectorAll('canvas[data-image]')) veille.observe(t);
  }
  d.open = true;
  if (retenu) deplies.set(etat.cle, (deplies.get(etat.cle) || new Set()).add(nom));
}
contenu.addEventListener('toggle', ({ target: d }) => { const nom = d.dataset.pli; if (!nom || !d.isConnected) return; if (d.open) deplier(nom); else deplies.get(etat.cle)?.delete(nom); }, true);
// sur papier, tout est déplié ; à l'écran, on retrouve ce que l'on avait
let imprimes = [];
addEventListener('beforeprint', () => { if (!modele) return; imprimes = [...contenu.querySelectorAll('[data-pli]:not([open])')]; for (const d of imprimes) deplier(d.dataset.pli, false); });
addEventListener('afterprint', () => { for (const d of imprimes) d.open = false; imprimes = []; });
/** Ce que l'on peut faire du document que l'on a sous les yeux : les boutons sous l'image, et leurs semblables dans le cartel et la fiche. */
function commander() {
  const table = aTable(etat), deux = partage(), c = cotes(etat), cle = table ? etat.vise : etat.cle, peut = table ? !!etat.pres && !deux : etat.type === 'coupure' || etat.type === 'numero', B = T.boutons;
  $('commandes').hidden = !assis(etat);
  $('reculer').textContent = etat.pres ? (table ? B.touteLaTable : T.entier(face(etat.objet))) : deux ? B.touteLaTable : table ? B.quitter : deTable ? B.versTable
    : peut && !etat.objet.volume && decote.a(cle) ? B.laisser : B.reposer; // un journal ou un numéro mis de côté reste vraiment sur la table ; un volume retourne à sa place
  $('garder').hidden = !(table && etat.pres && etat.objet.documents.length > 1);
  $('garder').textContent = table && etat.objet.documents.length === 2 ? T.lecture.comparer : B.garder;
  if (deux && etat.pres) for (const [id, [long, court]] of [['reculer', B.voirAutres(autres().length)], ['garder', B.garderCelui]]) $(id).innerHTML = `<span class="long">${h(long)}</span><span class="court">${h(court)}</span>`; // deux longueurs : la moitié d'une image est parfois étroite
  const vise = table && etat.pres && !deux ? modele.cles.get(cle)?.objet : null; // à côté d'un document que l'on garde, on ne fait que lire
  $('ouvrir').hidden = !vise; if (vise) $('ouvrir').textContent = vise.volume ? B.dansVolume : B.prendre;
  for (const b of app.querySelectorAll('[data-decote=""]')) { b.hidden = !peut; b.textContent = fiches.motDecote(cle); }
  $('paire').hidden = (table && !etat.pres) || !c?.some((x) => x.cle); // un document seul n'a pas de voisin
  if (c) for (const [i, id] of ['precedent', 'suivant'].entries()) {
    const b = $(id), { cle, mots: [avant, mot, apres], pile } = c[i], quoi = (t) => (t ? `<span class="quoi">${h(t)}</span>` : '');
    b.disabled = !cle; b.dataset.cle = cle; b.classList.toggle('pile', pile);
    b.innerHTML = `${fleche(id)}${quoi(avant)}<span class="sens">${h(mot)}</span>${quoi(apres)}`;
    b.setAttribute('aria-label', `${avant}${mot}${apres}`);
  }
  etiqueter(deux);
}
/** Au-dessus de chaque moitié de l'image, d'où vient ce que l'on y lit, et de quand. */
function etiqueter(deux) {
  app.classList.toggle('partage', deux); $('lui').hidden = $('autre').hidden = !deux;
  if (!deux) return;
  const L = etat.objet.documents, lui = L.find((d) => d.cle === temoin), autre = etat.pres && L.find((d) => d.cle === etat.vise);
  for (const [id, mots] of [['lui', fiches.dater(lui)], ['autre', autre ? fiches.dater(autre, lui) : [T.table.autres(L.length - 1), '']]]) {
    for (const [i, quoi] of ['nom', 'date'].entries()) $(`${id}-${quoi}`).textContent = mots[i];
    espacer($(id));
  }
  $('temoin').setAttribute('aria-label', fiches.temoin(lui));
}
/** Dans l'en-tête, ce qu'il y a sur ma table, d'où que l'on soit. */
function compter() {
  const a = $('tablee'), n = decote.nombre;
  a.hidden = !n; $('tablee-n').textContent = n; a.setAttribute('aria-label', T.table.compteurDit(n));
  if (etat.cle === 'table') a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
}
const expliquees = {}; // la première coupure ouverte : le cartel dit alors, une fois, ce qui est vrai sur la page et ce qui est supposé ; et la première dont l'image n'est pas publique
function presenter() {
  const c = fiches.cartel(etat), titre = $('cartel-titre'), sorte = etat.type !== 'coupure' || absente(morceau(etat.objet, 1)) ? '' : sansImage(etat.objet) ? 'premiereFiche' : 'premiereCoupure';
  $('cartel').hidden = !c;
  if (sorte) { expliquees[sorte] ??= etat.cle; $('cartel-note').textContent = T[sorte]; }
  $('cartel-note').hidden = !sorte || etat.cle !== expliquees[sorte];
  if (c) for (const [i, id] of ['cartel-titre', 'cartel-texte', 'cartel-geste'].entries()) $(id).textContent = c[i];
  const numero = etat.type === 'numero', table = aTable(etat), mene = etat.type === 'coin' && etat.objet.ouvrir, lien = $('cartel-lien'), suivra = etat.type === 'coupure' && ouvertures(etat.objet).length > 1;
  for (const id of ['suite', 'suite-pres']) { $(id).hidden = !suivra; if (suivra) $(id).textContent = fiches.motSuite(etat.objet); }
  const piste = c && fiches.piste(etat), aller = $('piste');
  aller.hidden = !piste;
  if (piste) { aller.href = `#${piste.cle}`; aller.textContent = piste.texte; }
  app.classList.toggle('mene', !!(mene || piste)); // un coin dont la fiche est une liste : le cartel y conduit
  $('lire').textContent = mene || (table ? T.boutons.voirListe : numero ? T.boutons.sommaire : T.boutons.lire); $('lire').hidden = etat.type === 'salle' || (table && !etat.objet.documents.length);
  $('ordre').hidden = !(table && etat.objet.documents.length > 1); if (table) $('ordre').textContent = fiches.motOrdre(etat.objet);
  lien.hidden = !numero && etat.type !== 'coupure'; if (!lien.hidden) { lien.href = notice(etat.objet); lien.innerHTML = versDehors(T, numero ? T.boutons.numero : T.boutons.notice); }
  const langue = c?.[3] ?? reglages.lang;
  if (langue === reglages.lang) titre.removeAttribute('lang'); else titre.lang = langue;
  proposerLecture();
  espacer($('cartel'));
}

// Le texte public se lit sans ouvrir une autre page. Fermer rend le document,
// sa position sur la table et le partage tels qu'on les avait laissés.
const article = $('article'), feuille = article.querySelector('article'), lignes = new WeakMap();
let courant = null, texte = '';
function proposerLecture() {
  const table = aTable(etat), o = table ? etat.pres && modele.cles.get(etat.vise)?.objet : etat.objet;
  const c = o?.m && sansImage(o) ? o : null;
  if (c !== courant) {
    if (article.open) fermerArticle();
    courant = c;
    texte = '';
    if (c) chercherTexte(c);
  }
  const b = $('lecture'), f = $('lecture-fiche'), L = T.lecture;
  b.hidden = table ? !etat.objet.documents.length : !dePres(etat);
  b.textContent = table ? L.premier : texte ? L.lire : c ? L.fiche : L.agrandir;
  $('lecture-pres').hidden = !etat.pres || !texte;
  const reprise = texte && lignes.get(c);
  if (reprise) b.textContent = L.retrouver;
  $('comparer').hidden = !table || etat.objet.documents.length !== 2;
  if (f) {
    f.hidden = texte === '';
    f.textContent = texte === null ? L.erreur : L.lire;
    f.classList.toggle('lien', !!texte);
  }
  if (texte && !table) {
    $('cartel-note').hidden = false;
    $('cartel-note').textContent = L.note;
    $('cartel-geste').textContent = '';
  }
}
async function chercherTexte(c) {
  const demande = transcription(c);
  if (!demande) return;
  const resultat = await demande;
  if (courant !== c) return;
  texte = resultat;
  proposerLecture();
  if (texte && scene && !listeSeule()) scene.recadrer(cadre(disposer()), pourScene());
}
function lireArticle() {
  if (!texte || !courant) return;
  const c = courant;
  feuille.lang = LANGUES[c.l] || '';
  $('source-article').textContent = `${c.titre.nom} · ${T.dateLongue(c.date)}`;
  $('titre-article').textContent = c.t;
  espacer($('titre-article'));
  $('signature-article').textContent = c.a.join(', ');
  $('texte-article').textContent = texte;
  article.showModal();
  feuille.focus({ preventScroll: true });
  feuille.scrollTop = lignes.get(c) || 0;
}
function fermerArticle() {
  // Échap peut précéder le dernier évènement de défilement. Une fois la feuille
  // masquée, WebKit ne donne plus sa position de lecture.
  lignes.set(courant, feuille.scrollTop);
  article.close();
}
article.addEventListener('cancel', (e) => { e.preventDefault(); fermerArticle(); });
$('retour-article').addEventListener('click', fermerArticle);
article.addEventListener('click', (e) => { if (e.target === article) fermerArticle(); });
$('lecture-pres').addEventListener('click', lireArticle);
$('lecture').addEventListener('click', () => { if (texte) lireArticle(); else regarder(true); });
$('comparer').addEventListener('click', () => {
  const [a, b] = etat.objet.documents;
  temoin = a.cle;
  montrerDeux(b.cle);
});
contenu.addEventListener('click', (e) => {
  if (e.target.id !== 'lecture-fiche') return;
  if (texte) lireArticle();
  else if (courant) { e.target.textContent = T.lecture.attente; chercherTexte(courant); }
});
$('stockage').hidden = !reglages.version || reglages.images !== 'omeka';
$('vider-cache').addEventListener('click', async () => {
  try { await viderCache(); $('cache-etat').textContent = T.lecture.vide; }
  catch { $('cache-etat').textContent = T.lecture.refus; }
});

/** La fiche glisse par-dessus l'image ; l'image se recadre dans ce qui reste visible. */
function disposer() {
  const o = ouverte();
  app.classList.toggle('ouverte', o);
  $('volet').textContent = enMain(etat) ? T.boutons.fiche : T.boutons.liste;
  $('volet').setAttribute('aria-expanded', String(o));
  $('volet').hidden = listeSeule() || app.dataset.dessin === 'absent';
  $('bascule').hidden = app.dataset.dessin === 'absent'; $('bascule').classList.toggle('rare', !!scene && !o); // sur un petit écran, il attend dans la liste
  const m = marges();
  app.style.setProperty('--cache', `${debout.matches ? m.b0 : m.d}px`);
  if (aTable(etat) && listeSeule()) for (const t of contenu.querySelectorAll('canvas[data-image]')) peindre(t); // sans le dessin, une table se regarde d'un coup, et s'imprime
  return m;
}
/** Ce qui recouvre l'image, en pixels ; tg, th : la largeur ou la hauteur laissée au document que l'on garde sous les yeux, à gauche ou en haut. */
function marges() {
  if (partage()) {
    const b = $('commandes').offsetHeight + 24, ht = $('lui').firstElementChild.offsetHeight;
    return { g: 0, d: 0, b0: 0, b, h: ht, ...(debout.matches ? { th: Math.round((canevas.clientHeight - b) / 2) } : { tg: Math.round(canevas.clientWidth / 2) }) };
  }
  const o = ouverte() && !listeSeule(), b0 = o && debout.matches ? fiche.offsetHeight : 0, c = $('cartel').offsetWidth;
  let g = 0, b = assis(etat) ? $('commandes').offsetHeight + 24 : 0;
  // la fiche repliée, le cartel reste sur l'image : le document se range à côté de lui, ou au-dessus
  if (assis(etat) && !o && c) { if (c > canevas.clientWidth * 0.42) b = bas.offsetHeight + 6; else g = c + 12; }
  return { g, d: o && !debout.matches ? fiche.offsetWidth : 0, b0, b: b0 + b };
}
const cadre = ({ g, d, b, h: ht = 0, tg = 0, th = 0 }) => ({ g, d, b, h: ht, tg, th });
function ouvrir(oui) {
  if (etat.pres) regarder(false);
  voulu = oui === dOffice() ? null : oui;
  commander();
  const m = disposer();
  scene?.recadrer(cadre(m), pourScene());
  if (oui) $('titre-arret').focus({ preventScroll: true }); else canevas.focus({ preventScroll: true });
}

function montrer({ premier = false } = {}) {
  const avant = etat;
  if (avant) defilement.set(avant.cle, fiche.scrollTop);
  etat = ici();
  const rendu = !!deTable && deTable.cle === avant?.cle; // on repose sur la table un document que l'on y avait pris
  const surElle = avant && aTable(avant) && avant.objet.documents.some((d) => d.cle === etat.cle);
  if (aTable(etat)) {
    if (etat.objet.documents.some((d) => d.cle === avant?.cle)) etat.vise = avant.cle;
    if (avant && !aTable(avant) && deTable?.cle !== avant.cle) deboutA = enMain(avant) ? rangement(avant) : avant.cle;
    if (etat.deux && montres !== location.hash) { montres = location.hash; [temoin, etat.vise] = etat.deux; arrivent = true; }
    if (!garde(etat)) temoin = null;
  }
  if (surElle) deTable = { cle: etat.cle, vers: avant.cle }; else if (deTable?.cle !== etat.cle) deTable = null; // passer au voisin, c'est reprendre la visite
  signer();
  accueilli ||= etat.type !== 'salle'; accueil = !accueilli; emporte = false;
  if (etat.type === 'coupure' || etat.type === 'numero') retenir(etat.cle);
  ecrire();
  const m = disposer();

  // En revenant sur ses pas, on retrouve le lien que l'on avait suivi, même dans un pli. Sinon, on commence par le titre.
  const pli = avant && fiches.pliDe(avant.cle); if (pli) deplier(pli);
  const retour = avant && [...contenu.querySelectorAll('a[href^="#"]')].find((a) => a.hash === `#${avant.cle}`);
  const remonte = retour && (aTable(etat) ? rendu : chemin(etat).length < chemin(avant).length);
  fiche.scrollTop = remonte ? defilement.get(etat.cle) || 0 : 0;
  if (!premier) {
    const cible = ouverte() ? (remonte ? retour : $('titre-arret')) : $('cartel').hidden || partage() ? canevas : $('cartel-titre');
    cible.focus({ preventScroll: true });
    if (remonte && ouverte()) { const r = retour.getBoundingClientRect(), f = fiche.getBoundingClientRect(); if (r.top < f.top + 60 || r.bottom > f.bottom - 8) retour.scrollIntoView({ block: 'center' }); }
  }
  const dit = passage && contenu.querySelector(`[data-papier="${CSS.escape(passage)}"]`); passage = '';
  if (dit) { if (dit.tabIndex < 0) dit.tabIndex = -1; dit.focus({ preventScroll: true }); dit.scrollIntoView({ block: 'center' }); if (dit.matches('a')) { designe = dit; dit.classList.add('designe'); } }
  bulle.hidden = $('astuce').hidden = true;
  scene?.aller(pourScene(), { saut: premier, marges: cadre(m) });
  if (aDire) { souffler(aDire); aDire = ''; }
  accueillirDeux();
}
let aDire = ''; // ce qu'il faudra dire une fois arrivé
let montres = '', arrivent = false; // un lien peut montrer deux documents côte à côte. montres : l'adresse qui vient de le faire, pour qu'y revenir ne les impose pas de nouveau ; arrivent : ils attendent que la salle soit dessinée
function accueillirDeux() {
  if (!arrivent || !scene || listeSeule()) return;
  arrivent = false;
  if (garde(etat) && autres().some((d) => d.cle === etat.vise)) montrerDeux(etat.vise);
}

/** On est arrivé quelque part à pied : la page suit, sans déplacer ni l'image ni le foyer. */
function surLieu(e) {
  const cle = cleDe(e);
  if (etat.cle === cle) return;
  defilement.set(etat.cle, fiche.scrollTop);
  etat = { ...e, cle }; accueil = false; accueilli = true;
  try { history.replaceState(null, '', `#${cle}`); } catch { /* l'adresse attendra */ }
  ecrire(); disposer();
  fiche.scrollTop = 0;
  const c = fiches.cartel(etat);
  $('annonce').textContent = c ? `${c[0]}. ${c[1]}` : T.allee;
}

/** Ce que montre le dessin, en mots, pour qui ne le voit pas, et ce que l'on peut y faire. */
const decrire = () => canevas.setAttribute('aria-label', fiches.dessin(pourScene()));

// ---------------------------------------------------------------- les images de la fiche

/** Une image se dessine quand on l'approche : d'abord la petite, puis la fine. */
const veille = new IntersectionObserver((l) => { for (const { isIntersecting, target } of l) if (isIntersecting) peindre(target); }, { root: fiche, rootMargin: '300px' });
let finesse = Promise.resolve(); // les fines viennent l'une après l'autre : le site les taille à la demande, et une table en demande huit
async function peindre(t) {
  veille.unobserve(t); if (!t.isConnected || 'prise' in t.dataset) return;
  t.dataset.prise = '';
  const f = t.dataset.image, petite = 'petite' in t.dataset, poser = (i) => { t.width = i.width; t.height = i.height; t.getContext('2d').drawImage(i, 0, 0); i.close(); t.dataset.la = ''; };
  try { poser(await lireImage(f, { petite })); } catch {
    // elle n'a pas pu être mise au net ici : on montre l'image telle quelle, quand elle peut l'être
    const src = telleQuelle(f);
    if (src && t.isConnected) {
      const secours = new Image();
      secours.alt = t.getAttribute('aria-label') ?? '';
      if (petite) secours.className = 'mini';
      // Garder la vignette en cas de coupure du réseau, même si ce second essai échoue.
      secours.onload = () => { if (t.isConnected) { secours.dataset.la = ''; t.replaceWith(secours); } };
      secours.src = src;
    }
    return;
  }
  if (!petite && aPlusFin(f)) finesse = finesse.then(async () => { if (t.isConnected) try { poser(await lireImage(f, { fine: true })); } catch { /* la petite reste */ } });
}

// ---------------------------------------------------------------- gestes

addEventListener('hashchange', () => { if (modele) montrer(); });
// un lien vers l'endroit où l'on est déjà y ramène quand même
app.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || !modele || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if (a.hash === adresseIci()) { e.preventDefault(); montrer(); } else if (reglages.embedded) { e.preventDefault(); changer(a.hash.slice(1)); }
});
/** Repose le document que l'on tient, ou se lève de la table. */
const reposer = () => changer(aTable(etat) ? deboutA : deTable?.vers || rangement(etat));
/** Passe au document voisin ; sur la table, sans la quitter. */
const passer = (cle) => { if (aTable(etat)) choisir(cle); else changer(cle); };
/** Revient d'un pas : de près, à l'ensemble ; du partage, à la table entière ; de la table, à la salle. */
const reculer = () => { if (etat.pres) regarder(false); else if (partage()) nePlusGarder(); else reposer(); };
$('reculer').addEventListener('click', reculer);
$('ouvrir').addEventListener('click', () => changer(etat.vise));
for (const id of ['precedent', 'suivant']) $(id).addEventListener('click', (e) => passer(e.currentTarget.dataset.cle));
$('volet').addEventListener('click', () => ouvrir(!ouverte()));
$('fermer').addEventListener('click', () => ouvrir(false));
$('lire').addEventListener('click', () => ouvrir(true));

for (const [geste, entree] of [['pointerdown', 'pointeur'], ['keydown', 'clavier']]) addEventListener(geste, () => { app.dataset.entree = entree; }, { capture: true, passive: true });
const TOUCHES = { ArrowUp: 'avant', ArrowDown: 'arriere', ArrowLeft: 'tourneG', ArrowRight: 'tourneD', KeyW: 'avant', KeyS: 'arriere', KeyA: 'gauche', KeyD: 'droite' };
const tenues = new Map(); // touche enfoncée → commande
const lacher = () => { for (const nom of tenues.values()) scene?.marcher(nom, false); tenues.clear(); };
/** Au clavier, on prend ce qui est au centre de l'image : un point le montre. */
function viserAuCentre(oui) {
  if (!scene || (oui && assis(etat))) oui = false;
  $('mire').hidden = !oui;
  scene?.viserAuCentre(oui);
  if (oui) { const [x, y] = scene.centre(), r = canevas.getBoundingClientRect(); $('mire').style.transform = `translate(${x - r.left}px, ${y - r.top}px)`; }
}
addEventListener('keydown', (e) => {
  if (article.open || !modele || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
  const el = e.target, dansFiche = el.closest?.('.fiche'), actif = el.closest?.('a, button, summary'), dansSalle = el.closest?.('.salle');
  if (e.key === 'Escape') {
    if (assis(etat)) reculer(); else if (ouverte() && !listeSeule()) ouvrir(false);
    return;
  }
  if (assis(etat)) {
    if (aTable(etat) && (!scene || listeSeule())) return; // la liste se parcourt comme une liste
    const lui = el.id === 'temoin', pas = { ArrowUp: [0, 90], ArrowDown: [0, -90], ArrowLeft: [90, 0], ArrowRight: [-90, 0] }[e.key];
    if (pas && (lui || etat.pres)) { e.preventDefault(); if (lui) scene.glisserTemoin(...pas); else scene.glisser(...pas); return; }
    if (lui) return;
    if (dePres(etat) && e.key === 'Enter' && !actif) { e.preventDefault(); if (texte) lireArticle(); else regarder(!etat.pres); return; }
    if (e.shiftKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || (dansFiche && actif)) return;
    const cle = cotes(etat)[e.key === 'ArrowLeft' ? 0 : 1].cle || (aTable(etat) && etat.vise); // au bout de la table, on montre où l'on en est
    if (cle) { e.preventDefault(); passer(cle); }
    return;
  }
  if (!scene || listeSeule() || dansFiche) return;
  if (e.key === 'Enter' && !actif) { e.preventDefault(); if ($('mire').hidden) viserAuCentre(true); else scene.prendre(); return; }
  let nom = TOUCHES[e.code];
  if (!nom || (e.code.startsWith('Key') && !dansSalle)) return; // une lettre n'agit que dans l'image
  if (e.shiftKey) nom = { avant: 'haut', arriere: 'bas' }[nom] || nom;
  e.preventDefault();
  if (e.repeat && tenues.has(e.code)) return;
  viserAuCentre(true);
  tenues.set(e.code, nom);
  scene.marcher(nom, true);
});
addEventListener('keyup', (e) => { const nom = tenues.get(e.code); if (nom) { tenues.delete(e.code); scene?.marcher(nom, false); } });
addEventListener('blur', lacher);
document.addEventListener('visibilitychange', () => { if (document.hidden) lacher(); });
canevas.addEventListener('focus', () => { if (canevas.matches(':focus-visible')) viserAuCentre(true); });
canevas.addEventListener('blur', () => viserAuCentre(false));
// un doigt posé sur l'image n'y ramène pas le foyer : il vient d'aller au texte que ce geste a ouvert
canevas.addEventListener('mousedown', (e) => { if (auDoigt) e.preventDefault(); });
canevas.addEventListener('pointermove', () => { if (!$('mire').hidden) viserAuCentre(false); });
// avoir regardé autour de soi une fois suffit : le mot d'accueil s'efface et laisse voir ce qu'il cachait
let prise = null, auDoigt = false;
canevas.addEventListener('pointerdown', (e) => { prise = [e.clientX, e.clientY]; auDoigt = e.pointerType === 'touch'; });
canevas.addEventListener('pointerup', (e) => { if (prise && Math.hypot(e.clientX - prise[0], e.clientY - prise[1]) > 40) congedier(); prise = null; });

// les quatre boutons : tenus, ils marchent ; pressés au clavier, ils font un pas
for (const b of $('pas').querySelectorAll('button')) {
  const nom = b.dataset.pas, fin = () => scene?.marcher(nom, false);
  b.addEventListener('pointerdown', (e) => { if (e.button) return; try { b.setPointerCapture(e.pointerId); } catch { /* pointeur déjà levé */ } viserAuCentre(false); scene?.marcher(nom, true); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, fin);
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  b.addEventListener('click', (e) => { if (e.detail) return; scene?.marcher(nom, true); setTimeout(fin, 330); });
}

/** Une coupure continue à une autre page : on y va, puis on revient au début. L'adresse ne change pas. */
function tourner() {
  const L = ouvertures(etat.objet), suite = ((etat.suite || 0) + 1) % L.length;
  etat = { ...etat, suite };
  for (const b of document.querySelectorAll('[data-suite]')) b.textContent = fiches.motSuite(etat.objet);
  decrire(); $('annonce').textContent = T.pageDite(L[suite].n, suite + 1, L.length);
  scene?.aller(etat, { marges: cadre(disposer()) });
}
app.addEventListener('click', (e) => { if (e.target.closest('[data-suite]')) tourner(); });
/** Une page, de près ; sur la table, celle du document cle. Ce n'est pas un arrêt : l'adresse ne change pas. */
function regarder(pres, cle = etat.vise) {
  if (pres && (!scene || listeSeule())) return;
  bulle.hidden = true;
  etat = { ...etat, pres };
  if (aTable(etat)) { const L = autres(); etat.vise = L.some((d) => d.cle === cle) ? cle : L[0]?.cle; }
  app.classList.toggle('pres', pres);
  const f = aTable(etat) ? '' : face(etat.objet), b = f && contenu.querySelector('.voir:not([data-suite])');
  if (b) b.textContent = pres ? T.voirEntier(f) : T.voirDePres(f);
  commander(); presenter();
  const m = disposer(); decrire();
  if (pres && !canevas.contains(document.activeElement) && !document.activeElement?.closest?.('.commandes')) canevas.focus({ preventScroll: true });
  scene?.aller(pourScene(), { marges: cadre(m) });
  if (pres && !regarder.dit) { regarder.dit = true; souffler(T.glisser); }
  if (pres && !f) $('annonce').textContent = fiches.dessin(pourScene());
}

// ---------------------------------------------------------------- garder un document sous les yeux

/** Le document que l'on lit passe à côté, et y reste ; le suivant vient prendre sa place. */
function garder() {
  const L = etat.objet.documents, i = L.findIndex((d) => d.cle === etat.vise);
  temoin = etat.vise;
  montrerDeux((L[i + 1] || L[i - 1]).cle);
}
/** À côté de celui que l'on garde, celui-ci, de près. */
function montrerDeux(cle) {
  const dit = T.table.garde(...[temoin, cle].map((x) => fiches.phrase(etat.objet.documents.find((d) => d.cle === x))));
  voulu = null;
  regarder(true, cle);
  if (garder.dit) $('annonce').textContent = dit; else { garder.dit = true; souffler(T.glisserDeux, dit); }
}
/** Il rejoint les autres. L'image redevient entière, sur ce que l'on regardait à côté de lui. */
function nePlusGarder() {
  const cle = temoin, { pres } = etat;
  temoin = null;
  regarder(pres, pres ? etat.vise : cle);
  $('annonce').textContent = T.table.plusGarde;
  canevas.focus({ preventScroll: true });
}
let plie = false; // dans une liste étroite, il ne reste de lui que sa date, le temps d'en lire un autre
/** La liste, seule, fait de même : il reste en vue, et les autres défilent à côté. */
function epingler(cle) {
  temoin = garde(etat) && temoin === cle ? null : cle; plie = false;
  ecrire(); disposer();
  const b = contenu.querySelector(`[data-garder="${CSS.escape(cle)}"]`), lui = etat.objet.documents.find((d) => d.cle === cle);
  (temoin ? contenu.querySelector('.deux') : b.closest('li')).scrollIntoView({ block: 'start' });
  b.focus({ preventScroll: true });
  $('annonce').textContent = temoin ? T.table.epingle(fiches.phrase(lui)) : T.table.plusGarde;
}
$('garder').addEventListener('click', garder);
$('rendre').addEventListener('click', nePlusGarder);
{
  // on le fait glisser comme l'autre, chacun de son côté
  const lui = $('temoin'); let tenu = null;
  lui.addEventListener('pointerdown', (e) => { if (e.button || tenu) return; tenu = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { lui.setPointerCapture(e.pointerId); } catch { /* pointeur déjà levé */ } lui.classList.add('tenu'); });
  lui.addEventListener('pointermove', (e) => { if (e.pointerId !== tenu?.id) return; scene?.glisserTemoin(e.clientX - tenu.x, e.clientY - tenu.y, true); tenu.x = e.clientX; tenu.y = e.clientY; });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) lui.addEventListener(t, (e) => { if (e.pointerId === tenu?.id) { tenu = null; lui.classList.remove('tenu'); } });
  lui.addEventListener('wheel', (e) => { if (e.ctrlKey) return; e.preventDefault(); const k = e.deltaMode === 1 ? 20 : 1; scene?.glisserTemoin(-e.deltaX * k, -e.deltaY * k); }, { passive: false });
}

// ---------------------------------------------------------------- mettre de côté

let remis = []; // ce que l'on vient de tout remettre en place, tant que l'on peut encore le reprendre
let emporte = false; // les boutons qui copient la table, dépliés dans la liste
/** Sur la table, passe à un document : on le désigne, ou on le regarde à son tour quand on en voyait déjà un de près. */
function choisir(cle) {
  if (etat.pres) { regarder(true, cle); return; }
  etat = { ...etat, vise: cle };
  const d = etat.objet.documents.find((x) => x.cle === cle);
  $('annonce').textContent = fiches.nommer(d).slice(0, 2).join('. ');
  scene?.designer(d);
}
/** Garde un document sur la table, ou l'en retire. */
function deposer(cle) {
  const la = decote.a(cle);
  if (!la && decote.plein) { souffler(T.table.pleine(PLACES)); return; }
  if (la) decote.retirer(cle); else decote.ajouter(cle);
  remis = [];
  rafraichir();
  souffler(la ? T.table.retire : T.table.mis(decote.nombre));
}
const LIGNES = '[data-decote]:not([data-decote=""])'; // les boutons « Retirer » de la liste
/** La table vient de changer : ce qui la montre et ce qui la compte suivent, et le foyer reste où il était, ou au plus près. */
function rafraichir() {
  const table = aTable(etat), actif = document.activeElement, dedans = contenu.contains(actif), ligne = [...contenu.querySelectorAll(LIGNES)].indexOf(actif), quoi = actif?.dataset?.table;
  if (table && !etat.objet.documents.some((d) => d.cle === etat.vise)) etat = { ...etat, vise: undefined, pres: false };
  if (table && !garde(etat)) temoin = null; // il a quitté la table, ou il y est seul
  if (table || etat.type === 'salle') {
    const haut = fiche.scrollTop;
    ecrire(); fiche.scrollTop = table && !etat.objet.documents.length ? 0 : haut; // une table que l'on vient de vider se lit depuis son titre
    if (dedans) {
      const L = contenu.querySelectorAll(LIGNES), suivant = ligne >= 0 ? L[Math.min(ligne, L.length - 1)] : contenu.querySelector(`[data-table="${quoi === 'vider' ? 'reprendre' : quoi}"]`);
      (suivant || $('titre-arret')).focus({ preventScroll: ligne < 0 });
    }
  } else { commander(); compter(); }
  signer();
  scene?.garnir(pourScene(), { marges: cadre(disposer()) });
}
app.addEventListener('click', (e) => { const b = e.target.closest('[data-decote]'); if (b) deposer(b.dataset.decote || (aTable(etat) ? etat.vise : etat.cle)); });

/** L'adresse qui montre une table à quelqu'un d'autre, et les deux documents que l'on y a côte à côte ; rien, si cette page n'en a pas. */
const lienDe = (table, deux) => reglages.page && `${new URL(reglages.page, document.baseURI).href}#${adresseDe(table, deux)}`;
/** Copie un texte. Si le navigateur, ou le cadre où la page est montrée, refuse le presse-papiers, le texte s'écrit sous les boutons, déjà choisi. */
async function copier(texte, b, dit) {
  try { await navigator.clipboard.writeText(texte); souffler(dit); } catch {
    let t = $('a-copier');
    if (!t) {
      const d = Object.assign(document.createElement('div'), { className: 'a-copier' });
      t = Object.assign(document.createElement('textarea'), { id: 'a-copier', readOnly: true, rows: 8 }); t.setAttribute('aria-label', T.table.aCopier);
      d.append(Object.assign(document.createElement('p'), { className: 'note', textContent: T.table.aCopier }), t); espacer(d); b.parentElement.after(d);
    }
    t.value = texte; t.focus(); t.select();
  }
}
const GESTES_TABLE = {
  ordre() { const t = etat.objet; if (t.venue) { t.parDate = !t.parDate; t.documents = ordonner(t.trouves, t.parDate); } else decote.trier(!t.parDate); rafraichir(); $('annonce').textContent = fiches.cartel({ ...etat, pres: false })[1]; },
  vider() { remis = decote.cles; decote.vider(); rafraichir(); souffler(T.table.rangee); },
  reprendre() { decote.ajouter(...remis); remis = []; rafraichir(); $('annonce').textContent = T.table.compteurDit(decote.nombre); },
  /** Ajoute à ma table ce que montre un lien, tant qu'il y a de la place, puis m'y ramène. */
  adopter() {
    const L = etat.objet.documents, n = decote.ajouter(...L.map((d) => d.cle));
    aDire = T.table.adoptes(n, L.filter((d) => !decote.a(d.cle)).length);
    changer('table');
  },
  emporter(b) { emporte = !emporte; b.setAttribute('aria-expanded', String(emporte)); $('emporter').hidden = !emporte; },
  copier(b) { copier(fiches.citations(etat.objet, lienDe(etat.objet)), b, T.table.copiee); },
  lien(b) { const deux = garde(etat) ? [temoin, etat.vise !== temoin && etat.vise] : []; copier(lienDe(etat.objet, deux), b, deux[1] ? T.table.lienDeux : T.table.lienCopie); },
};
app.addEventListener('click', (e) => { const b = e.target.closest('[data-table]'); if (b) GESTES_TABLE[b.dataset.table](b); });
contenu.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.matches('.voir:not([data-suite])')) regarder(!etat.pres);
  if (b?.dataset.garder) epingler(b.dataset.garder);
  if (b?.matches('.plier')) { plie = !plie; b.setAttribute('aria-expanded', String(!plie)); b.closest('.garde').classList.toggle('pliee', plie); }
  if (b?.dataset.reessayer) reessayer(b);
  if (b?.hasAttribute('data-relancer')) {
    const place = b.closest('[data-partie]');
    if (place.hasAttribute('aria-busy')) return;
    place.setAttribute('aria-busy', 'true');
    completerFiche();
  }
  if (b?.id === 'effacer') { parcours = []; memoire.ecrire(CLE, parcours); scene?.oublier(); ecrire(); $('titre-arret').focus({ preventScroll: true }); }
});

// Désigner un lien dans la fiche le désigne aussi dans le dessin.
const cibleDe = (el) => {
  if (el.closest?.('.voir:not([data-suite])')) return { type: 'une', objet: etat.objet };
  const a = el.closest?.('a[href^="#"],a[data-papier]');
  if (!a || !modele || a.closest('.fil')) return null;
  if (a.dataset.papier) { const o = etat.objet.donnees?.find((d) => d.f === a.dataset.papier); return o ? { type: 'papier', objet: o } : null; }
  const c = lire(a.hash);
  return c.type === 'salle' ? null : c;
};
for (const [entree, fin] of [['pointerover', 'pointerout'], ['focusin', 'focusout']]) {
  fiche.addEventListener(entree, (e) => { if (e.pointerType !== 'touch') { const c = cibleDe(e.target); if (c) scene?.survol(c); } });
  fiche.addEventListener(fin, (e) => { if (cibleDe(e.target) && !(e.relatedTarget && cibleDe(e.relatedTarget)?.objet === cibleDe(e.target).objet)) scene?.survol(null); });
}

// ---------------------------------------------------------------- le dessin

let designe = null;
/** Ce que le pointeur désigne dans le dessin est aussi désigné dans la fiche ouverte. */
function designer(c) {
  const quel = c?.type === 'papier' ? c.objet.f && `a[data-papier="${CSS.escape(c.objet.f)}"]` : ['coupure', 'numero', 'volume', 'depose'].includes(c?.type) && `a[href="#${CSS.escape(c.document?.cle || cleDe(c))}"]`, a = quel && ouverte() ? contenu.querySelector(quel) : null;
  if (a === designe) return;
  designe?.classList.remove('designe'); designe = a; a?.classList.add('designe');
}
function surSurvol(c, x, y) {
  designer(c);
  const dit = c && (!etat.pres || (c.type === 'depose' && c.document.cle !== etat.vise)) && fiches.bulle(c);
  if (!dit) { bulle.hidden = true; return; }
  const r = canevas.getBoundingClientRect(), droite = r.width - (debout.matches ? 0 : marges().d);
  bulle.replaceChildren(...['b', 'span'].map((e, i) => Object.assign(document.createElement(e), { textContent: dit[i] })));
  espacer(bulle);
  bulle.hidden = false;
  const l = bulle.offsetWidth, ht = bulle.offsetHeight, px = x - r.left, py = y - r.top;
  bulle.style.transform = `translate(${Math.round(Math.max(8, Math.min(droite - l - 8, px + 16)))}px, ${Math.round(py + 22 + ht > r.height - 8 ? py - ht - 14 : py + 22)}px)`;
}
function surChoix(c) {
  const o = c.objet;
  if (c.type === 'rien') souffler(T.sansRepere);
  else if (c.type === 'lumiere') changerHeure();
  else if (c.type === 'papier' && o.quoi === 'vide') { voulu = true; changer(`titre-${o.titre}`); }
  else if (c.type === 'papier') { const ou = o.coin?.id || LIEU.papiers[o.quoi]; passage = o.f || o.quoi; voulu = true; changer(modele.cles.has(ou) ? ou : `titre-${ou}`); }
  else if (c.type === 'une' && texte && !aTable(etat)) lireArticle();
  else if (c.type === 'une') regarder(!etat.pres);
  else if (c.type === 'depose') regarder(!(etat.pres && etat.vise === c.document.cle), c.document.cle);
  else if (c.type === 'ouvrir') changer((o.coupures.find((x) => !vu(x.f)) || o.coupures[0]).f);
  else changer(cleDe(c.type === 'tourner' ? { type: 'coupure', objet: o } : c));
}
/** De près, on a glissé d'un document de la table à un autre : la page suit, sans déplacer l'image. */
function surRegard(d) {
  etat = { ...etat, vise: d.cle };
  commander(); presenter(); decrire();
  $('annonce').textContent = fiches.nommer(d).slice(0, 2).join('. ');
}
/** Là où l'image se partage : la page y aligne ses deux moitiés, en même temps que le dessin. */
const surPartage = (x) => canevas.parentElement.style.setProperty('--partage', `${x}px`);
/** Un mot bref sous les boutons : ce qui vient de se passer. dit : ce qu'entend une personne qui ne voit pas l'image, si c'est autre chose. */
function souffler(texte, dit = '') {
  const a = $('astuce');
  a.textContent = texte; espacer(a); a.hidden = false; $('annonce').textContent = dit || a.textContent;
  clearTimeout(souffler.fin);
  souffler.fin = setTimeout(() => { a.hidden = true; }, 2600);
}

// le son : coupé tant qu'on ne le demande pas ; il n'est chargé qu'à ce moment-là
let sons = null, pasFaits = 0;
function surSon(nom, force, cote) {
  if (nom === 'pas' && accueil && ++pasFaits > 1) congedier();
  if (!sons?.actif) return;
  if (nom === 'pas') sons.pas(force); else sons.geste(nom, force, cote);
}
$('son').addEventListener('click', async () => {
  const b = $('son'), oui = b.getAttribute('aria-pressed') !== 'true';
  b.setAttribute('aria-pressed', String(oui));
  if (!oui) { sons?.couper(); return; }
  try {
    sons ||= (await import('./sons.js')).creerSons();
    sons.ambiance(ambiance());
    if (b.getAttribute('aria-pressed') === 'true' && !(await sons.activer())) throw new Error('le navigateur refuse le son');
  } catch (e) { console.warn(e); b.setAttribute('aria-pressed', 'false'); souffler(T.sonRate); }
});

// le jour ou le soir choisi pour la salle ; sans choix, elle suit le thème de la page
let heure = null;
const nuit = () => { const t = racine.dataset.theme; return heure ? heure === 'nuit' : t ? t === 'dark' : sombre.matches; };
const ambiance = () => (nuit() ? 'nuit' : 'jour');
let accorder = () => {};
function nommerHeure() { for (const b of document.querySelectorAll('[data-heure]')) b.textContent = nuit() ? T.boutons.jour : T.boutons.soir; }
function changerHeure() { heure = nuit() ? 'jour' : 'nuit'; accorder(); }
app.addEventListener('click', (e) => { if (e.target.closest('[data-heure]')) changerHeure(); });
// la même table, ouverte dans un autre onglet. Le clair ou le sombre choisi pour le site, c'est show.phtml qui le suit, dès le début
addEventListener('storage', (e) => { if (e.key === CLE_TABLE && modele) { decote.relire(); rafraichir(); } });

async function dessiner() {
  if (scene || dessiner.encours || listeSeule()) return;
  dessiner.encours = true;
  try {
    const { creerScene } = await import('./scene.js');
    let pour = ambiance();
    const place = () => { const r = canevas.parentElement.getBoundingClientRect(); return [r.width, r.height, devicePixelRatio]; };
    const s = await creerScene(canevas, modele, {
      ambiance: pour, reduit: reduit.matches, place: place().map((x) => x || 1), marges: cadre(marges()), surSurvol, surChoix, surLieu, surRegard, surPartage, surSon, mots: { ...T.coupureAttendue, carton: { ...T.carton, date: T.dateEntiere } }, molette: !reglages.embedded,
      progres: (recu, total) => { $('jauge').style.width = `${Math.round((recu / total) * 100)}%`; $('attente-compte').textContent = T.recu(recu, total); },
    });
    if (s.moteur.getContext().isContextLost()) throw new Error('Le dessin s’est interrompu avant de commencer.');
    s.marquerVus(parcours.map((cle) => modele.cles.get(cle)).filter(Boolean));
    const taille = () => { const p = place(); if (p[0] && p[1] && !listeSeule()) s.dimensionner(...p, cadre(disposer())); };
    taille();
    s.aller(etat, { saut: true, marges: cadre(marges()) });
    s.dessiner();
    scene = s;
    new ResizeObserver(taille).observe(canevas.parentElement);
    accorder = async () => {
      const a = ambiance();
      if (a === pour) return;
      const avant = pour; pour = a; nommerHeure(); canevas.setAttribute('aria-busy', 'true');
      let dit = false; const patience = setTimeout(() => { dit = true; souffler(T.lumiereChange); }, 400);
      try { await s.mettreAmbiance(a); sons?.ambiance(a); if (dit) $('astuce').hidden = true; } catch (e) { console.warn(e); if (pour === a) { pour = avant; heure = avant; nommerHeure(); souffler(T.lumiereRate); } }
      clearTimeout(patience); canevas.removeAttribute('aria-busy');
    };
    const suivre = () => { heure = null; accorder(); };
    sombre.addEventListener('change', suivre);
    new MutationObserver(suivre).observe(racine, { attributes: true, attributeFilter: ['data-theme'] });
    reduit.addEventListener('change', () => s.reduire(reduit.matches));
    accorder();
    app.dataset.dessin = 'pret';
    $('attente').hidden = true; $('son').hidden = $('heure').hidden = bas.hidden = false; nommerHeure();
    commander(); s.recadrer(cadre(disposer()), pourScene()); accueillirDeux();
    canevas.addEventListener('pointerdown', () => { $('astuce').hidden = true; });
    canevas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); absent(T.dessinCoupe); });
  } catch (e) {
    console.error(e);
    absent(T.dessinRate);
  }
  dessiner.encours = false;
}
/** Sans dessin, la liste prend toute la page. */
function absent(texte) {
  scene = null; sons?.couper();
  app.dataset.dessin = 'absent';
  if (etat?.pres) regarder(false);
  $('attente').hidden = $('son').hidden = $('heure').hidden = bas.hidden = true;
  $('avis').textContent = texte; $('avis').hidden = false;
  app.classList.add('liste');
  if (etat) { if (aTable(etat)) ecrire(); disposer(); } else $('bascule').hidden = $('volet').hidden = true;
}

// « Sans la 3D » : la liste prend toute la page
function basculer(liste, retenue = true) {
  if (liste && etat.pres) regarder(false);
  if (liste && $('son').getAttribute('aria-pressed') === 'true') $('son').click();
  app.classList.toggle('liste', liste);
  $('son').hidden = $('heure').hidden = liste || !scene;
  $('bascule').textContent = liste ? T.boutons.avec3d : T.boutons.sans3d;
  if (retenue) memoire.ecrire(CLE_LISTE, liste);
  if (aTable(etat)) ecrire(); // seule, la liste montre aussi les images, et le document que l'on garde
  const m = disposer();
  if (!liste) { if (scene) scene.aller(pourScene(), { saut: true, marges: cadre(m) }); else dessiner(); }
}
$('bascule').addEventListener('click', () => { if (!etat) return; basculer(!listeSeule()); if ($('bascule').hidden) canevas.focus({ preventScroll: true }); else $('bascule').focus(); });

// ---------------------------------------------------------------- départ

// Sans ces deux fichiers, on peut encore parcourir les titres et ouvrir les notices.
const complements = { resumes: `data/summaries.${reglages.lang}.json`, images: 'sources.json' };
const dictionnaire = (x) => x && typeof x === 'object' && !Array.isArray(x);
async function complement(nom) {
  const valide = (q) => dictionnaire(q) && (nom !== 'images' || (dictionnaire(q.clippings) && dictionnaire(q.covers)));
  return recevoirJson(complements[nom], undefined, valide).catch(() => null);
}
let sansResumes = false, sansSources = false;
const enCours = new Set();
async function reessayer(b) {
  const nom = b.dataset.reessayer;
  if (enCours.has(nom)) return;
  enCours.add(nom);
  b.setAttribute('aria-busy', 'true');
  b.textContent = T.chargementComplement;
  const donnees = await complement(nom);
  enCours.delete(nom);
  if (!donnees) {
    b.removeAttribute('aria-busy');
    b.textContent = T.reessayer[nom];
    $('annonce').textContent = T.indisponible[nom];
    return;
  }
  if (nom === 'images') { declarerSources(donnees); sansSources = false; scene?.reprendreImages(); }
  else { for (const c of modele.coupures) resumer(c, donnees[c.f]); sansResumes = false; }
  const actif = document.activeElement === b, haut = fiche.scrollTop;
  ecrire();
  fiche.scrollTop = haut;
  if (actif) $('titre-arret').focus({ preventScroll: true });
  $('annonce').textContent = T.repris[nom];
}

try {
  // une grande salle garde pour plus tard les résumés, les sommaires et l'adresse des images (parties.js)
  const omeka = reglages.images === 'omeka', si = (oui, f) => (oui ? recevoirJson(f) : undefined);
  const [coupures, numeros, piles, listes, resumes, sources] = await Promise.all([recevoirJson('data/clippings.json'), recevoirJson('data/issues.json'), si(LIEU.tas?.length, 'data/piles.json'), si(LIEU.coins?.some((x) => x.liste), 'data/coins.json'),
    LIEU.parties ? undefined : complement('resumes'), !LIEU.parties && omeka ? complement('images') : undefined]);
  sansResumes = !LIEU.parties && !resumes;
  sansSources = !LIEU.parties && omeka && !sources;
  // une porte qui ne mènerait à aucune autre salle n'est qu'un meuble : on ne s'y arrête pas
  modele = construire(reglages.rooms.length ? LIEU : { ...LIEU, coins: LIEU.coins?.filter((x) => !x.salles) }, M, { coupures, numeros, piles, listes, resumes: sansResumes ? {} : resumes });
  if (sources) declarerSources(sources); else if (LIEU.parties && omeka) declarerSources(...sourcesParTitre(modele));
  fiches = creerFiches(modele, T, M, { vu, sansSources: () => sansSources, sansResumes: () => sansResumes, parcours: () => parcours, suite: () => etat.suite || 0, doigt: () => doigt.matches, petit: () => debout.matches && doigt.matches, accueil: () => accueil, nuit, decote: (cle) => decote.a(cle), remis: () => remis.length, emporte: () => emporte, temoin: () => (listeSeule() && garde(etat) ? temoin : null), plie: () => plie });
  decote = creerDecote(modele, { lire: () => memoire.lire(CLE_TABLE, null), ecrire: (x) => memoire.ecrire(CLE_TABLE, x) }); decote.relire();
  const ancien = memoire.lire(CLE, []);
  if (Array.isArray(ancien)) parcours = [...new Set(ancien)].filter((cle) => ['coupure', 'numero'].includes(modele.cles.get(cle)?.type));
  montrer({ premier: true });
  if (reglages.list || memoire.lire(CLE_LISTE, false)) basculer(true, false); else dessiner();
} catch (e) {
  console.error(e);
  contenu.innerHTML = `<p>${T.listeRate}</p>`;
  absent(T.dessinAttend);
}
