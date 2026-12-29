// La page autour de la salle : la fiche (tout ce que montre le dessin, en liste), le cartel, les commandes.
// La fiche fonctionne seule ; le dessin s'ajoute quand il est prêt. L'adresse (#…) dit où l'on est :
// un lien de la fiche, un clic dans le dessin et la marche changent la même adresse.
//
// Ce que dit chaque endroit est dans fiches.js. Ce fichier n'importe jamais three.js, même par un autre : la liste doit arriver sans l'attendre.

import { reglages, adresse, notice, recevoirJson } from './adresses.js';
import { LIEU, ouvrirLieu } from './lieu.js';
import { construire, voisine, espacer as espacerFrancais, dePres, face, ouvertures, LANGUES } from './modele.js';
import { declarerSources, lireImage, aPlusFin, telleQuelle } from './images.js';
import { squelette, versDehors } from './squelette.js';
import { creerFiches, h } from './fiches.js';

const app = document.getElementById('app'), racine = document.documentElement, TITRE = document.title;
const FR = reglages.lang === 'fr';

// ---------------------------------------------------------------- les mots, puis la page

const [{ default: T }, { default: definition }, { default: M }] = await Promise.all([
  FR ? import('./textes/fr.js') : import('./textes/en.js'), import(adresse('definition.js')), import(adresse(`mots.${reglages.lang}.js`)),
]).catch((e) => { app.classList.add('liste'); throw e; }); // la page dit alors, sans la salle, que la visite n'a pas pu commencer
ouvrirLieu(definition);
app.innerHTML = squelette(T, M);
app.style.setProperty('--planche', `url("${adresse('img/unes.webp')}")`); app.style.setProperty('--colonnes', LIEU.planche.colonnes); app.style.setProperty('--rangs', LIEU.planche.rangs);

const $ = (id) => document.getElementById(id);
const fiche = $('fiche'), contenu = $('contenu'), fil = $('fil'), canevas = $('dessin'), bulle = $('bulle'), bas = $('bas');
const reduit = matchMedia('(prefers-reduced-motion: reduce)'), sombre = matchMedia('(prefers-color-scheme: dark)');
const doigt = matchMedia('(pointer: coarse)'), debout = matchMedia('(max-aspect-ratio: 1/1)'); // écran plus haut que large

/** Les espaces insécables, dans la langue de la page, et celles du français dans ce que les notices disent en français. */
function espacer(noeud) {
  const w = document.createTreeWalker(noeud, NodeFilter.SHOW_TEXT);
  for (let t; (t = w.nextNode());) { const s = (FR || !t.parentElement.closest('[lang=fr]') || noeud.closest?.('[lang=fr]') ? T.espacer : espacerFrancais)(t.data); if (s !== t.data) t.data = s; }
}

let modele = null, fiches = null, scene = null, etat = null;
const enMain = (e) => e.type === 'volume' || e.type === 'coupure' || e.type === 'numero';

// ---------------------------------------------------------------- mémoire du parcours, dans ce navigateur seulement

const CLE = `iwac-reading-rooms-${reglages.room}-parcours`, CLE_LISTE = 'iwac-reading-rooms-liste';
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

function lire(ancre) {
  const cle = decodeURIComponent(ancre.replace(/^#/, '')), t = modele.cles.get(cle);
  return t ? { ...t, cle } : { type: 'salle', cle: 'salle' };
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
const rangement = (e) => (e.type === 'coupure' && e.objet.volume ? `titre-${e.objet.titre.id}` : parent(e));
/** Ce qui précède et ce qui suit un document : [avant, après], chacun { cle, mots : ce que dit le bouton, pile }. */
function cotes(e) {
  const o = e.objet, f = (l, quoi, pas) => l.map((x, i) => ({ cle: x ? x.f || x.id : '', mots: quoi === 'journal' && !pas ? ['', '', ''] : T.cote(quoi, i, pas), pile: quoi === 'journal' }));
  if (e.type === 'coupure') return f([voisine(o, -1), voisine(o, 1)], o.exemplaire ? 'journal' : 'signet', o.exemplaire?.tas.pas);
  return e.type === 'volume' || e.type === 'numero' ? f([o.avant, o.apres], e.type) : null;
}

const defilement = new Map();
/** Va quelque part. Dans un bloc, sans rien ajouter à l'historique : le bouton « Précédent » doit quitter la page, pas défaire la visite. */
const changer = (cle) => { if (!cle) return; if (location.hash === `#${cle}`) montrer(); else if (reglages.embedded) location.replace(`#${cle}`); else location.hash = cle; };
let accueil = true, accueilli = false; // l'entrée se présente ; dès que l'on marche, que l'on regarde autour ou que l'on ouvre un document, elle s'efface pour de bon
const congedier = () => { if (accueil) { accueil = false; accueilli = true; presenter(); } };
let passage = ''; // le papier que l'on vient de prendre dans la salle : la fiche s'ouvre à l'endroit qui en parle
let voulu = null; // la fiche ouverte ou fermée par choix ; sans choix, elle s'ouvre avec un volume, et laisse d'abord voir ce qui se regarde : une une, une vraie coupure
const dOffice = () => enMain(etat) && !dePres(etat);
const listeSeule = () => app.classList.contains('liste');
const ouverte = () => listeSeule() || (!etat.pres && (voulu ?? dOffice()));

/** Écrit la fiche, le cartel et les commandes de l'endroit où l'on est. */
function ecrire() {
  const { html } = fiches.fiche(etat), route = chemin(etat), c = cotes(etat);
  contenu.innerHTML = html; espacer(contenu); designe = null; nommerHeure();
  for (const t of contenu.querySelectorAll('canvas[data-image]')) veille.observe(t);
  app.dataset.arret = etat.type;
  app.classList.toggle('document', enMain(etat)); app.classList.toggle('pres', !!etat.pres);
  document.title = etat.type === 'salle' ? TITRE : `${fiches.onglet(etat)} – ${T.nomPage}`;
  if ($('agrandir')) $('agrandir').hash = etat.cle;
  fil.hidden = route.length < 2;
  fil.innerHTML = `<ol>${route.slice(0, -1).map((e) => `<li><a href="#${h(e.cle)}">${h(fiches.fiche(e).nom)}</a></li>`).join('')}</ol>`;
  espacer(fil);
  $('commandes').hidden = !enMain(etat);
  $('reculer').textContent = T.boutons.reposer;
  $('precedent').parentElement.hidden = !c?.some((x) => x.cle); // un document seul n'a pas de voisin
  if (c) for (const [i, id] of ['precedent', 'suivant'].entries()) {
    const b = $(id), { cle, mots: [avant, mot, apres], pile } = c[i], quoi = (t) => (t ? `<span class="quoi">${h(t)}</span>` : '');
    b.disabled = !cle; b.dataset.cle = cle; b.classList.toggle('pile', pile);
    b.innerHTML = `${quoi(avant)}<span class="sens">${h(mot)}</span>${quoi(apres)}`;
    b.setAttribute('aria-label', `${avant}${mot}${apres}`);
  }
  presenter();
  decrire();
}
let expliquee = null; // la première coupure ouverte : le cartel dit alors, une fois, ce qui est vrai sur la page et ce qui est supposé
function presenter() {
  const c = fiches.cartel(etat), titre = $('cartel-titre');
  $('cartel').hidden = !c;
  if (etat.type === 'coupure') expliquee ??= etat.cle;
  $('cartel-note').hidden = etat.cle !== expliquee;
  if (c) for (const [i, id] of ['cartel-titre', 'cartel-texte', 'cartel-geste'].entries()) $(id).textContent = c[i];
  const numero = etat.type === 'numero', lien = $('cartel-lien'), suivra = etat.type === 'coupure' && ouvertures(etat.objet).length > 1;
  for (const id of ['suite', 'suite-pres']) { $(id).hidden = !suivra; if (suivra) $(id).textContent = fiches.motSuite(etat.objet); }
  $('lire').textContent = numero ? T.boutons.sommaire : T.boutons.lire;
  lien.hidden = !numero && etat.type !== 'coupure'; if (!lien.hidden) { lien.href = notice(etat.objet); lien.innerHTML = versDehors(T, numero ? T.boutons.numero : T.boutons.notice); }
  const langue = etat.type === 'coupure' ? LANGUES[etat.objet.l] || '' : reglages.lang;
  if (langue === reglages.lang) titre.removeAttribute('lang'); else titre.lang = langue;
  espacer($('cartel'));
}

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
  return m;
}
/** Ce qui recouvre l'image, en pixels. */
function marges() {
  const o = ouverte() && !listeSeule(), b0 = o && debout.matches ? fiche.offsetHeight : 0, c = $('cartel').offsetWidth;
  let g = 0, b = enMain(etat) ? $('commandes').offsetHeight + 24 : 0;
  // la fiche repliée, le cartel reste sur l'image : le document se range à côté de lui, ou au-dessus
  if (enMain(etat) && !o && c) { if (c > canevas.clientWidth * 0.42) b = bas.offsetHeight + 6; else g = c + 12; }
  return { g, d: o && !debout.matches ? fiche.offsetWidth : 0, b0, b: b0 + b };
}
const cadre = ({ g, d, b }) => ({ g, d, b });
function ouvrir(oui) {
  if (etat.pres) regarder(false);
  voulu = oui === dOffice() ? null : oui;
  const m = disposer();
  scene?.recadrer(cadre(m));
  if (oui) $('titre-arret').focus({ preventScroll: true }); else canevas.focus({ preventScroll: true });
}

function montrer({ premier = false } = {}) {
  const avant = etat;
  if (avant) defilement.set(avant.cle, fiche.scrollTop);
  etat = lire(location.hash);
  accueilli ||= etat.type !== 'salle'; accueil = !accueilli;
  if (etat.type === 'coupure' || etat.type === 'numero') retenir(etat.cle);
  ecrire();
  const m = disposer();

  // En revenant sur ses pas, on retrouve le lien que l'on avait suivi. Sinon, on commence par le titre.
  const retour = avant && [...contenu.querySelectorAll('a[href^="#"]')].find((a) => a.hash === `#${avant.cle}`);
  const remonte = retour && chemin(etat).length < chemin(avant).length;
  fiche.scrollTop = remonte ? defilement.get(etat.cle) || 0 : 0;
  if (!premier) {
    const cible = ouverte() ? (remonte ? retour : $('titre-arret')) : $('cartel').hidden ? canevas : $('cartel-titre');
    cible.focus({ preventScroll: true });
    if (remonte && ouverte()) { const r = retour.getBoundingClientRect(), f = fiche.getBoundingClientRect(); if (r.top < f.top + 60 || r.bottom > f.bottom - 8) retour.scrollIntoView({ block: 'center' }); }
  }
  const dit = passage && contenu.querySelector(`[data-papier="${passage}"]`); passage = '';
  if (dit) { dit.tabIndex = -1; dit.focus({ preventScroll: true }); dit.scrollIntoView({ block: 'center' }); }
  bulle.hidden = $('astuce').hidden = true;
  scene?.aller(etat, { saut: premier, marges: cadre(m) });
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
const decrire = () => canevas.setAttribute('aria-label', fiches.dessin(etat));

// ---------------------------------------------------------------- les images de la fiche

/** Une image se dessine quand on l'approche : d'abord la petite, puis la fine. */
const veille = new IntersectionObserver((l) => { for (const { isIntersecting, target } of l) if (isIntersecting) { veille.unobserve(target); peindre(target); } }, { root: fiche, rootMargin: '300px' });
async function peindre(t) {
  const f = t.dataset.image, poser = (i) => { t.width = i.width; t.height = i.height; t.getContext('2d').drawImage(i, 0, 0); i.close(); t.dataset.la = ''; };
  try { poser(await lireImage(f)); } catch {
    // elle n'a pas pu être mise au net ici : on montre l'image telle quelle, quand elle peut l'être
    const src = telleQuelle(f);
    if (src && t.isConnected) t.replaceWith(Object.assign(new Image(), { src, alt: t.getAttribute('aria-label') }));
    return;
  }
  if (t.isConnected && aPlusFin(f)) try { poser(await lireImage(f, { fine: true })); } catch { /* la petite reste */ }
}

// ---------------------------------------------------------------- gestes

addEventListener('hashchange', () => { if (modele) montrer(); });
// un lien vers l'endroit où l'on est déjà y ramène quand même
app.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || !modele || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if (a.hash === (location.hash || '#salle')) { e.preventDefault(); montrer(); } else if (reglages.embedded) { e.preventDefault(); changer(a.hash.slice(1)); }
});
$('reculer').addEventListener('click', () => { if (etat.pres) regarder(false); else changer(rangement(etat)); });
for (const id of ['precedent', 'suivant']) $(id).addEventListener('click', (e) => changer(e.currentTarget.dataset.cle));
$('volet').addEventListener('click', () => ouvrir(!ouverte()));
$('fermer').addEventListener('click', () => ouvrir(false));
$('lire').addEventListener('click', () => ouvrir(true));

for (const [geste, entree] of [['pointerdown', 'pointeur'], ['keydown', 'clavier']]) addEventListener(geste, () => { app.dataset.entree = entree; }, { capture: true, passive: true });
const TOUCHES = { ArrowUp: 'avant', ArrowDown: 'arriere', ArrowLeft: 'tourneG', ArrowRight: 'tourneD', KeyW: 'avant', KeyS: 'arriere', KeyA: 'gauche', KeyD: 'droite' };
const tenues = new Map(); // touche enfoncée → commande
const lacher = () => { for (const nom of tenues.values()) scene?.marcher(nom, false); tenues.clear(); };
/** Au clavier, on prend ce qui est au centre de l'image : un point le montre. */
function viserAuCentre(oui) {
  if (!scene || (oui && enMain(etat))) oui = false;
  $('mire').hidden = !oui;
  scene?.viserAuCentre(oui);
  if (oui) { const [x, y] = scene.centre(), r = canevas.getBoundingClientRect(); $('mire').style.transform = `translate(${x - r.left}px, ${y - r.top}px)`; }
}
addEventListener('keydown', (e) => {
  if (!modele || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
  const el = e.target, dansFiche = el.closest?.('.fiche'), actif = el.closest?.('a, button, summary'), dansSalle = el.closest?.('.salle');
  if (e.key === 'Escape') {
    if (etat.pres) regarder(false); else if (enMain(etat)) changer(rangement(etat)); else if (ouverte() && !listeSeule()) ouvrir(false);
    return;
  }
  if (enMain(etat)) {
    if (dePres(etat) && e.key === 'Enter' && !actif) { e.preventDefault(); regarder(!etat.pres); return; }
    if (etat.pres && e.key.startsWith('Arrow')) { e.preventDefault(); scene.glisser(...{ ArrowUp: [0, 90], ArrowDown: [0, -90], ArrowLeft: [90, 0], ArrowRight: [-90, 0] }[e.key]); return; }
    if (e.shiftKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || (dansFiche && actif)) return;
    const { cle } = cotes(etat)[e.key === 'ArrowLeft' ? 0 : 1];
    if (cle) { e.preventDefault(); changer(cle); }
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
  decrire(); $('annonce').textContent = T.pageDite(L[suite].n);
  scene?.aller(etat, { marges: cadre(disposer()) });
}
app.addEventListener('click', (e) => { if (e.target.closest('[data-suite]')) tourner(); });
/** Une page, de près. Ce n'est pas un arrêt : l'adresse ne change pas. */
function regarder(pres) {
  if (pres && (!scene || listeSeule())) return;
  bulle.hidden = true;
  etat = { ...etat, pres };
  app.classList.toggle('pres', pres);
  const f = face(etat.objet), b = contenu.querySelector('.voir:not([data-suite])');
  $('reculer').textContent = pres ? T.entier(f) : T.boutons.reposer;
  if (b) b.textContent = pres ? T.voirEntier(f) : T.voirDePres(f);
  const m = disposer(); decrire();
  if (pres && !canevas.contains(document.activeElement)) canevas.focus({ preventScroll: true });
  scene?.aller(etat, { marges: cadre(m) });
  if (pres && !regarder.dit) { regarder.dit = true; souffler(T.glisser); }
}
contenu.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.matches('.voir:not([data-suite])')) regarder(!etat.pres);
  if (b?.id === 'effacer') { parcours = []; memoire.ecrire(CLE, parcours); scene?.oublier(); ecrire(); $('titre-arret').focus({ preventScroll: true }); }
});

// Désigner un lien dans la fiche le désigne aussi dans le dessin.
const cibleDe = (el) => {
  if (el.closest?.('.voir:not([data-suite])')) return { type: 'une', objet: etat.objet };
  const a = el.closest?.('a[href^="#"]');
  if (!a || !modele || a.closest('.fil')) return null;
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
  const a = c && (c.type === 'coupure' || c.type === 'numero' || c.type === 'volume') && ouverte() ? contenu.querySelector(`a[href="#${CSS.escape(cleDe(c))}"]`) : null;
  if (a === designe) return;
  designe?.classList.remove('designe'); designe = a; a?.classList.add('designe');
}
function surSurvol(c, x, y) {
  designer(c);
  const dit = c && !etat.pres && fiches.bulle(c);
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
  else if (c.type === 'papier') { const ou = LIEU.papiers[o.quoi]; passage = o.quoi; voulu = true; changer(modele.cles.has(ou) ? ou : `titre-${ou}`); }
  else if (c.type === 'une') regarder(!etat.pres);
  else if (c.type === 'ouvrir') changer((o.coupures.find((x) => !vu(x.f)) || o.coupures[0]).f);
  else changer(cleDe(c.type === 'tourner' ? { type: 'coupure', objet: o } : c));
}
/** Un mot bref en haut de l'image. */
function souffler(texte) {
  const a = $('astuce');
  a.textContent = texte; espacer(a); a.hidden = false;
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
// le thème du site garde sa préférence dans ce navigateur ; un autre onglet, ou la page autour du cadre, peut la changer (show.phtml la lit au départ)
addEventListener('storage', (e) => { if (e.key !== 'iwac-theme-preference') return; if (e.newValue === 'dark' || e.newValue === 'light') racine.dataset.theme = e.newValue; else delete racine.dataset.theme; });

async function dessiner() {
  if (scene || dessiner.encours || listeSeule()) return;
  dessiner.encours = true;
  try {
    const { creerScene } = await import('./scene.js');
    let pour = ambiance();
    const place = () => { const r = canevas.parentElement.getBoundingClientRect(); return [r.width, r.height, devicePixelRatio]; };
    const s = await creerScene(canevas, modele, {
      ambiance: pour, reduit: reduit.matches, place: place().map((x) => x || 1), marges: cadre(marges()), surSurvol, surChoix, surLieu, surSon, mots: T.coupureAttendue, molette: !reglages.embedded,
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
    s.recadrer(cadre(disposer()));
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
  if (etat) disposer(); else $('bascule').hidden = $('volet').hidden = true;
}

// « Sans la 3D » : la liste prend toute la page
function basculer(liste, retenue = true) {
  if (liste && etat.pres) regarder(false);
  if (liste && $('son').getAttribute('aria-pressed') === 'true') $('son').click();
  app.classList.toggle('liste', liste);
  $('son').hidden = $('heure').hidden = liste || !scene;
  $('bascule').textContent = liste ? T.boutons.avec3d : T.boutons.sans3d;
  if (retenue) memoire.ecrire(CLE_LISTE, liste);
  const m = disposer();
  if (!liste) { if (scene) scene.aller(etat, { saut: true, marges: cadre(m) }); else dessiner(); }
}
$('bascule').addEventListener('click', () => { if (!etat) return; basculer(!listeSeule()); if ($('bascule').hidden) canevas.focus({ preventScroll: true }); else $('bascule').focus(); });

// ---------------------------------------------------------------- départ

try {
  const [coupures, numeros, piles, resumes, sources] = await Promise.all([...['clippings', 'issues', 'piles', `summaries.${reglages.lang}`].map((f) => recevoirJson(`data/${f}.json`)), reglages.images === 'omeka' ? recevoirJson('sources.json') : null]);
  if (sources) declarerSources(sources);
  modele = construire(LIEU, M, { coupures, numeros, piles, resumes });
  fiches = creerFiches(modele, T, M, { vu, parcours: () => parcours, suite: () => etat.suite || 0, doigt: () => doigt.matches, petit: () => debout.matches && doigt.matches, accueil: () => accueil, nuit });
  parcours = memoire.lire(CLE, []).filter((cle) => modele.cles.has(cle));
  montrer({ premier: true });
  if (reglages.list || memoire.lire(CLE_LISTE, false)) basculer(true, false); else dessiner();
} catch (e) {
  console.error(e);
  contenu.innerHTML = `<p>${T.listeRate}</p>`;
  absent(T.dessinAttend);
}
