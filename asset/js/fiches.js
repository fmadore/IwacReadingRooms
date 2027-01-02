// Ce que la page dit de chaque endroit : la fiche, le cartel posé sur l'image, la bulle du pointeur, et ce que montre le dessin, en mots.
// Des textes seulement : rien ici ne touche à la page. Les mots viennent de textes/ (T) et de rooms/<salle>/mots.*.js (M).
// Tout ce qui vient d'une notice passe par h() avant d'entrer dans du HTML ; un cartel, une bulle et une description restent du texte.

import { LIEU } from './lieu.js';
import { reglages, adresse, notice, recherche } from './adresses.js';
import { LANGUES, apostrophes, ecart, voisine, logoDe, emblemeDe, morceau, uneDe, pageDe, ouvertures, face, dePres, sansImage, memeSemaine } from './modele.js';
import { absente } from './images.js';
import { voisinesDePage } from './miseenpage.js';
import { PLACES, motsCommuns, adresseDe, nommes } from './decote.js';

/** Les données sont du texte : rien n'entre dans la page sans passer par ici. */
export const h = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const trait = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const CROIX = trait('M4 4l16 16M20 4 4 20');
const CHEVRON = trait('M5 9l7 7 7-7');
/** Un lien qui mène à la collection, hors de cette page. */
export const SORTIR = '<svg class="sortir" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8.5 7H17v8.5"/></svg>';

/** Au-delà, les numéros d'un périodique se rangent par année, et une année ne s'écrit qu'une fois ouverte. */
const PLIER = 40;

/** visite : ce que la page sait de la personne qui la lit, en fonctions : vu(cle), parcours(), suite(), doigt(), petit(), accueil(), nuit(), decote(cle), remis(), emporte(), temoin() : la clé du document que l'on garde sous les yeux, quand la liste est seule à le montrer ; plie() : s'il n'en reste que la date. */
export function creerFiches(modele, T, M, visite) {
  const { vu } = visite, maj = T.majuscule;
  const lang = (l) => { const c = LANGUES[l] || ''; return c && c !== reglages.lang ? ` lang="${c}"` : ''; };
  const francais = lang('Français'); // ce que les notices disent en français, quand la page est dans une autre langue
  const dehors = reglages.embedded ? ' target="_blank" rel="noopener"' : '';
  const sortir = (url, texte, classe = '') => `<a${classe && ` class="${classe}"`} href="${h(url)}"${dehors}>${texte}${SORTIR}${dehors && `<span class="visuel"> (${T.nouvelOnglet})</span>`}</a>`;
  const droits = (code) => `<a href="https://rightsstatements.org/page/${code}/1.0/?language=${reglages.lang}"${dehors}>${code}</a>`;

  // ---------------------------------------------------------------- morceaux de fiche

  const paysDe = (t) => (t.pays ? M.pays?.[t.pays] || t.pays : ''), nommerTitre = (t) => (t.pays ? `${t.nom} (${paysDe(t)})` : t.nom), duTitre = (P) => P.du || T.de(P.nom);
  /** Ce qui nomme un document dans une liste : le titre d'une coupure ; ce qu'annonce un numéro, ou son numéro. [texte, sa langue] */
  const titrer = (o) => (o.m ? [o.t, o.l] : o.une ? [o.une, 'Français'] : [T.nomNumero(o), '']);
  /** Une partie seulement des images de ce titre est publique : chaque lien dit alors s'il ne mène qu'à une notice. */
  const mele = (t) => (t.mele ??= t.coupures.some(sansImage) && !t.coupures.every(sansImage));

  const langue = (c) => (c.l === 'Français' ? '' : ` <span class="langue">${h(T.langue(c.l))}</span>`);
  const lienCoupure = (c) => `<a href="#${h(c.f)}"${vu(c.f) ? ' class="vu"' : ''}><span${lang(c.l)}>${h(c.t)}</span>${langue(c)}${sansImage(c) && mele(c.titre) ? ` <span class="langue">${T.noticeSeule}</span>` : ''}${vu(c.f) ? `<span class="visuel"> (${T.dejaOuverte})</span>` : ''}</a>`;
  const marque = (t) => `<p class="marque"><svg aria-hidden="true"><use href="#ia"/></svg><span>${t}</span></p>`;
  const motDecote = (cle) => (visite.decote(cle) ? T.boutons.retirer : T.boutons.decote), decoter = (cle) => `<button type="button" data-decote>${motDecote(cle)}</button>`;
  const plier = (titre, corps, plus = '') => `<details${plus}><summary>${titre}</summary><div class="note">${corps}</div></details>`;
  const puces = (l) => `<ul>${l.map((x) => `<li>${h(x)}</li>`).join('')}</ul>`;
  const absolue = (x) => new URL(notice(x), document.baseURI).href;
  const imprimee = (x) => `<p class="adresse">${h(absolue(x))}</p>`; // sur papier, un lien ne mène nulle part : la notice y est nommée par son adresse
  const mots = (l) => `<ul class="mots"${francais}>${l.map((x) => `<li>${h(x)}</li>`).join('')}</ul>`;

  /** Une petite règle : un trait par coupure, à sa place dans le volume ; plus pâle quand l'image n'est pas publique. */
  function regle(v) {
    const traits = (L, classe = '') => (L.length ? `<path${classe} d="${L.map((c) => `M${(1 + c.u * 98).toFixed(1)} 1V10`).join('')}"/>` : '');
    return `<svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">${traits(v.coupures.filter(sansImage), ' class="pale"')}${traits(v.coupures.filter((c) => !sansImage(c)))}</svg>`;
  }

  /** Les coupures d'un volume, date par date. Le temps qui passe entre deux dates prend de la place. */
  function chronologie(v) {
    let avant = null;
    return `<div class="chrono">${v.coupures.filter((c) => !c.k).map(({ date, memeJour }) => {
      const e = avant ? ecart(avant, date) : null;
      avant = date;
      return `${e > 3 ? `<p class="vide" style="--j:${e - 1}">${T.joursSans(e - 1)}</p>` : ''}<h3>${T.jourDuVolume(date)}</h3><ul>${memeJour.map((c) => `<li>${lienCoupure(c)}</li>`).join('')}</ul>`;
    }).join('')}</div>`;
  }
  /** Des numéros de journal, chacun avec ses coupures. entete : ce qui les distingue dans cette liste. */
  const exemplaires = (l, entete) => `<div class="chrono">${l.map((e) => `<h3>${h(entete(e))}</h3><ul>${e.coupures.map((c) => `<li>${lienCoupure(c)}</li>`).join('')}</ul>`).join('')}</div>`;
  const suite = (entrees, salle = '') => { const L = entrees.filter(Boolean); return L.length ? `<ul class="suite">${L.map(({ cle, quand, titre, l }) => `<li><a href="${h(salle)}#${h(cle)}"><span>${h(quand)}</span><b${l ? lang(l) : ''}>${h(titre)}</b></a></li>`).join('')}</ul>` : ''; };

  /** Une couverture en petit : vignette locale ou case de la planche du dessin. Les autres viennent de la collection quand on les approche. */
  const surPlanche = (x) => x.u >= 0 && LIEU.planche && !LIEU.planche.vide;
  const casier = (x) => `--c:${x.u % LIEU.planche.colonnes};--r:${Math.floor(x.u / LIEU.planche.colonnes)}`;
  const vignette = (x) => {
    const dossier = LIEU.planche.vignettes;
    if (!dossier || sansImage(x)) return `class="mini" style="${casier(x)}"`;
    const url = adresse(`${dossier}/${x.f}.webp`);
    return `class="mini separee" style="${casier(x)};--vignette:url(&quot;${h(url)}&quot;)"`;
  };
  const mini = (x) => {
    if (sansImage(x) && (!surPlanche(x) || LIEU.planche.vignettes)) return '<i class="mini hachuree" aria-hidden="true"></i>';
    if (surPlanche(x)) return `<i aria-hidden="true" ${vignette(x)}></i>`;
    return `<canvas class="mini hachuree" data-image="${h(uneDe(x))}" data-petite width="141" height="200" aria-hidden="true"></canvas>`;
  };
  const unes = (L) => `<ol class="unes">${L.map((x) => { const deja = vu(x.f) ? T.dejaOuvert : ''; return `<li><a href="#${h(x.f)}"${deja && ' class="vu"'}>${mini(x)}<b>${h(maj(T.numeroDit(x)))}</b>${x.n || deja ? `<span>${h([x.n && T.dateLongue(x.date), deja].filter(Boolean).join(', '))}</span>` : ''}${x.une ? `<small${francais}>${h(x.une)}</small>` : ''}</a></li>`; }).join('')}</ol>`;
  /** Une image de la collection, que la page dessine quand on l'approche : app.js, « peindre ». l, ht : sa taille sur le papier. */
  const indisponible = (nom) => `<p class="note">${h(T.indisponible[nom])}</p><p class="gestes"><button type="button" data-reessayer="${nom}">${h(T.reessayer[nom])}</button></p>`;
  const image = (f, l, ht, texte, plus = '') => (absente(f) ? `<p class="absente">${h(reglages.missing.join(' '))}</p>` : visite.sansSources?.() ? indisponible('images') : `<canvas data-image="${h(f)}" width="${Math.round(l * 30)}" height="${Math.round(ht * 30)}" role="img" aria-label="${h(texte)}"${plus}></canvas>`);
  /** Le logo d'un titre, tel que la collection le montre. Le nom est écrit juste à côté : l'image ne le répète pas. */
  const logo = (nom) => { const l = emblemeDe(nom); return l ? `<img class="logo" src="${h(adresse(l.f))}" width="${l.l}" height="${l.h}" alt="">` : ''; };

  /** Qui a conservé ce document, quand la notice le dit. */
  const gardien = (x) => (x.source ? `<dt>${T.gardien}</dt><dd>${h(x.source)}</dd>` : '');
  /** Qui a conservé ces numéros, et combien chacun, le plus gros fonds d'abord. */
  function gardiens(N) {
    const L = new Map();
    for (const { source } of N) if (source) L.set(source, (L.get(source) || 0) + 1);
    return L.size ? `<p>${T.gardiens(N.length, T.liste([...L].sort((a, b) => b[1] - a[1]).map(([nom, k]) => h(L.size > 1 ? `${nom} (${T.nombre(k)})` : nom))))}</p>` : '';
  }
  /** Ce que d'autres titres de la salle ont publié la même semaine (definition.semaine). */
  function semaine(x) {
    const L = LIEU.semaine ? memeSemaine(modele, x) : [];
    return L.length ? `<h3>${T.semaine}</h3>${suite(L.map(({ x: y, jours }) => { const [titre, l] = titrer(y); return { cle: y.f, quand: T.semaineQuand(T.table.delai(jours), paysDe(y.titre), y.titre.nom), titre, l }; }))}<p class="note">${T.semaineNote}</p>` : '';
  }

  // ---------------------------------------------------------------- ce qui s'écrit plus tard

  let plis = new Map(); // ce que la fiche garde replié : son nom → { a : contient-il ce lien ?, ecrire }
  /** Un pli ne s'écrit qu'une fois ouvert : une grande salle a sept mille documents. */
  const pli = (nom, titre, combien, a, ecrire) => { plis.set(nom, { a, ecrire }); return `<details data-pli="${h(nom)}"><summary><b>${h(titre)}</b><span class="n">${combien}</span></summary><div></div></details>`; };

  /** [4, 5, 6, 8] → « p. 4-6, 8 » */
  const pages = (l) => T.pagesCourt(l.reduce((g, p) => { const d = g.at(-1); if (d && p === d[1] + 1) d[1] = p; else g.push([p, p]); return g; }, []).map(([i, j]) => (i === j ? i : `${i}-${j}`)).join(', '));
  const criard = (t) => { const L = t.replace(/[^\p{L}]/gu, ''); return L.length > 6 && [...L].filter((c) => c !== c.toLowerCase()).length > 0.7 * L.length; }; // un titre tout en capitales, comme le magazine l'imprime
  const attendre = (texte, lignes) => `<p class="attendu" style="--lignes:${lignes}"><span class="visuel">${texte}</span></p>`;
  /** Ce qui n'est pas encore là quand la fiche d'une grande salle s'écrit (parties.js) : la place est gardée, puis remplie, sans toucher au reste. rate : cela n'a pas pu venir. */
  const relancer = (texte) => `<p class="note">${h(texte)}</p><p class="gestes"><button type="button" data-relancer>${h(T.relancer)}</button></p>`;
  const PARTIES = {
    resume(c, rate) {
      if (visite.sansResumes?.() && !M.sansResume?.[c.f]) return indisponible('resumes');
      if (c.r === undefined) return rate ? relancer(T.resumeRate) : attendre(T.resumeArrive, 9);
      return c.r ? `<div class="ia">${marque(T.resumeIA)}<p${c.rl ? ` lang="${c.rl}"` : ''}>${h(c.r)}</p>${c.rl ? `<p class="note">${T.resumeAutreLangue}</p>` : ''}</div>` : `<p class="note">${h(M.sansResume?.[c.f] || T.sansResume)}</p>`;
    },
    sommaire(x, rate) {
      if (!x.toc) return `<h3>${T.sommaireTitre}</h3>${rate ? relancer(T.sommaireRate) : attendre(T.sommaireArrive, 12)}`;
      if (!x.toc.length) return `<p class="note">${T.sansSommaire}</p>`;
      const resumes = x.toc.some((a) => a.r), langueDite = T.sommaireLangue(resumes);
      const titre = (a) => `<span${criard(a.t) ? ' class="capitales"' : ''}>${h(a.t)}<small>${h([a.p?.length && pages(a.p), a.b, a.a].filter(Boolean).join(' · '))}</small></span>`;
      return `<h3>${T.sommaire(x.toc.length)}</h3>
        ${marque(T.sommaireIA(resumes))}${langueDite || !resumes ? `<p class="note">${[langueDite, resumes ? '' : T.sommaireNotice].filter(Boolean).join(' ')}</p>` : ''}
        ${resumes ? `<div class="sommaire"${francais}>${x.toc.map((a) => `<details><summary>${titre(a)}</summary><div class="note"><p>${h(a.r)}</p></div></details>`).join('')}</div>` : `<ul class="sommaire"${francais}>${x.toc.map((a) => `<li>${titre(a)}</li>`).join('')}</ul>`}`;
    },
  };
  const partie = (quoi, o) => (LIEU.parties ? `<div data-partie="${quoi}"${(quoi === 'resume' ? o.r : o.toc) === undefined ? ' aria-busy="true"' : ''}>${PARTIES[quoi](o)}</div>` : PARTIES[quoi](o));

  // ---------------------------------------------------------------- les listes de la salle

  const titresDe = (range) => modele.titres.filter((t) => t.range === range);
  const ligne = (cle, nom, combien, plus = '', classe = '') => `<li${classe && ` class="${classe}"`}><a href="#${h(cle)}"><b>${h(nom)}</b><span class="n">${combien}</span>${plus && `<span class="an">${h(plus)}</span>`}</a></li>`;
  const rayon = (titre, lignes, note = '') => (lignes.length ? `<h3>${h(titre)}</h3><ul>${lignes.join('')}</ul>${note}` : '');

  /** Les années sans coupure entre deux rangs du tableau. Un trou dans la salle n'est pas toujours un trou dans la collection : on dit lequel des deux. */
  function lacune(t, avant, an, colonnes) {
    if (!avant || an - avant < 2) return '';
    const de = avant + 1, a = an - 1, ailleurs = LIEU.ailleurs?.[t.id]?.find((x) => x.de === de && x.a === a), url = ailleurs && recherche(t.journal, de, a);
    return `<tr class="lacune"${ailleurs && a > de ? ' data-papier="lacune"' : ''}><th scope="row">${de}${a > de ? `<span aria-hidden="true">–</span><span class="visuel"> ${T.entreAnnees} </span><wbr>${a}` : ''}</th><td colspan="${colonnes}">${ailleurs ? `${T.lacune(ailleurs.n, h(M.origineAilleurs))}${url ? ` ${sortir(url, T.lesVoir)}` : ''}` : T.lacuneVide}</td></tr>`;
  }
  function autresTitres(t) {
    const i = modele.titres.indexOf(t);
    return `<h3>${T.autresTitres}</h3>${suite([modele.titres[i - 1], modele.titres[i + 1]].filter(Boolean).map((x) => ({ cle: `titre-${x.id}`, quand: T.range(x.range, x.coupures.length), titre: x.nom })))}`;
  }
  /** La note où sont écrites quelques dates. On ne dit pas ce que ces jours ont en commun : c'est à voir en ouvrant les volumes. */
  function quelquesDates() {
    const jours = LIEU.dates.map(([a, m, j]) => modele.coupures.find((c) => c.date.a === a && c.date.m === m && c.date.j === j && !c.k)), { titre, html } = M.papiers.dates;
    return `<h3 data-papier="dates">${h(titre)}</h3><p>${html(T.liste(jours.map((c) => `<a href="#${h(c.f)}"${vu(c.f) ? ' class="vu"' : ''}>${T.dateLongue(c.date)}</a>`)))}</p>`;
  }
  function votreParcours() {
    const L = visite.parcours().toReversed().map((cle) => ({ cle, ...modele.cles.get(cle) }));
    if (!L.length) return '';
    return `<section class="parcours"><h3>${T.parcours(L.length)}</h3>
      ${suite(L.slice(0, 8).map(({ cle, type, objet: o }) => (type === 'numero'
    ? { cle, quand: !o.une ? T.dateLongue(o.date) : o.n ? `${T.dateLongue(o.date)}, ${T.nomNumero(o)}` : T.nomNumero(o), titre: titrer(o)[0], l: titrer(o)[1] }
    : { cle, quand: `${T.dateLongue(o.date)}, ${o.titre.nom}`, titre: o.t, l: o.l })))}
      <p><button type="button" id="effacer">${T.boutons.effacer}</button></p></section>`;
  }
  /** Combien de titres une pile mêle : une pile n'en a parfois qu'un. */
  const titresDans = (t) => new Set(t.exemplaires.map((e) => e.titre)).size;
  /** Les voisins d'une pile ou d'un périodique : tous, dans une petite salle ; dans une grande, celui d'avant et celui d'après. */
  const proches = (L, x) => { const i = L.indexOf(x); return L.length > 8 ? [L[i - 1], L[i + 1]].filter(Boolean) : L.filter((y) => y !== x); };
  /** Les années que couvrent les numéros d'un périodique, ou les coupures d'un titre. */
  function etendue(x) { const L = (x.numeros || x.coupures).flatMap(({ date: d }) => [d.a, d.fin?.a || d.a]); return [Math.min(...L), Math.max(...L)]; }
  /** La place d'un titre dans la presse de son pays. */
  const rang = (t) => (t.islamique ? 'islamique' : t.range === 'absent' ? 'absente' : t.range === 'vrac' ? 'petits' : t.public ? 'publique' : 'privee');

  /** Un coin d'où l'on ouvre des documents : c'est à ses mots de dire lesquels (mention). Un autre peut n'avoir rien de la collection. */
  /** Les autres salles : au bas de la liste, et derrière une porte. K : cette porte ; elle peut mener droit à un document d'une autre salle (vers, dans les mots de la salle). */
  const autresSalles = (K = {}) => (reglages.rooms.length ? `${reglages.rooms.filter((x) => K.vers?.[x.id]).map((x) => `<h3>${h(K.vers[x.id].dit)}</h3>${suite([K.vers[x.id]], x.url)}`).join('')}<h3>${T.autresSalles}</h3><ul class="suite">${reglages.rooms.map((x) => `<li><a href="${h(x.url)}"><b>${h(x.title)}</b></a></li>`).join('')}</ul>` : '');
  const enListe = modele.coins.filter((K) => !K.salles); // une porte ne garde rien : la liste a déjà ces liens
  const documentDe = (q) => { const x = modele.cles.get(q.cle); return ['coupure', 'numero'].includes(x?.type) ? x.objet : null; };
  const mene = (K) => (K.proches || []).some(documentDe);
  const ditesEn = (L) => L.map((q) => ({ l: documentDe(q)?.l, ...q })); // un titre garde sa langue dans la page de l'autre
  // Sur un présentoir, les légendes suivent les notices, y compris si une date se précise.
  function presentoir(K) {
    return `<h3 class="visuel">${h(K.titreProches)}</h3><ul class="unes presentoir">${K.proches.map((q) => {
      const x = documentDe(q);
      return `<li><a href="#${h(q.cle)}">${mini(x)}<div><b>${h(x.titre.nom)}</b><span>${h(paysDe(x.titre))}</span><span>${h(T.dateLongue(x.date))}</span><small${lang(x.l)}>${h(q.titre)}</small></div></a></li>`;
    }).join('')}</ul>`;
  }
  const ligneCoin = (K) => (COMPTES[K.liste] ? ligne(K.id, K.nom, COMPTES[K.liste](K.donnees), K.mention) : mene(K) ? ligne(K.id, K.nom, '', K.mention) : ligne(K.id, K.nom, T.aucuneCoupure, K.mention, 'absent'));
  /** Une salle d'un seul lieu : ce qui est relié, les piles, les numéros entiers, puis ce que la collection n'a pas. */
  function registre() {
    const { rayons } = M;
    return `${rayon(rayons.relie, titresDe('relie').map((t) => ligne(`titre-${t.id}`, t.nom, T.coupures(t.coupures.length), T.etendue(t.volumes.length, t.volumes[0].an, t.volumes.at(-1).an))))}
          ${rayon(rayons.vrac, modele.tas.map((t) => ligne(t.id, t.nom, T.numeros(t.exemplaires.length))), `<p class="note">${T.onYTrouve(T.liste(titresDe('vrac').map((t) => `<a href="#titre-${t.id}">${h(t.nom)}</a> (${t.exemplaires.length})`)))}</p>`)}
          ${rayon(rayons.entier, modele.periodiques.map((P) => ligne(P.id, P.nom, T.numeros(P.numeros.length), P.mention)))}
          ${rayon(rayons.absent, [...enListe.map(ligneCoin), ...titresDe('absent').map((t) => ligne(`titre-${t.id}`, t.nom, T.aucuneCoupure, T.deA(t.annees[0], t.annees.at(-1)), 'absent'))])}`;
  }
  /** Une salle de plusieurs pays : un pli par pays, dans l'ordre où la salle les donne, puis les piles et les coins. */
  function registreParPays() {
    const pays = new Map(), de = ({ pays: p }) => pays.get(p) || pays.set(p, { titres: [], entiers: [] }).get(p), somme = (L, quoi) => L.reduce((n, x) => n + x[quoi].length, 0);
    for (const t of modele.titres) de(t).titres.push(t);
    for (const P of modele.periodiques) de(P).entiers.push(P);
    const annees = (x) => { const [d, a] = etendue(x); return d === a ? String(d) : T.annees(d, a); };
    const ligneTitre = (t) => ligne(`titre-${t.id}`, t.nom, ...(t.range === 'absent' ? [T.aucuneCoupure, T.deA(t.annees[0], t.annees.at(-1)), 'absent'] : [T.coupures(t.coupures.length), t.range === 'relie' ? T.etendue(t.volumes.length, t.volumes[0].an, t.volumes.at(-1).an) : annees(t)]));
    const groupes = ({ titres, entiers }) => ['publique', 'privee', 'petits', 'islamique', 'absente'].map((quoi) => rayon(T.presse[quoi], [...(quoi === 'islamique' ? entiers.map((P) => ligne(P.id, P.nom, T.numeros(P.numeros.length), P.mention || annees(P))) : []), ...titres.filter((t) => rang(t) === quoi).map(ligneTitre)])).join('');
    const parPays = [...pays].map(([p, L]) => {
      const c = somme(L.titres, 'coupures'), k = somme(L.entiers, 'numeros'), cles = new Set([...L.titres.map((t) => `titre-${t.id}`), ...L.entiers.map((P) => P.id)]);
      return pli(`pays ${p}`, paysDe({ pays: p }), [c && T.coupures(c), k && T.complets(k)].filter(Boolean).join(', '), (cle) => cles.has(cle), () => groupes(L));
    });
    const piles = modele.tas.length ? pli('piles', M.rayons?.vrac || T.presse.piles, T.numeros(somme(modele.tas, 'exemplaires')), (cle) => modele.tas.some((t) => t.id === cle), () => `<ul>${modele.tas.map((t) => ligne(t.id, t.nom, T.numeros(t.exemplaires.length))).join('')}</ul>`) : '';
    return `<div>${parPays.join('')}${piles}</div>${enListe.length ? `<ul>${enListe.map(ligneCoin).join('')}</ul>` : ''}`;
  }
  const direDisque = (x) => [x.date ? T.dateLongue(x.date) : T.sansDate, x.minutes && T.dure(x.minutes)].filter(Boolean).join(', ');
  /** Ce que la collection a, et que le papier n'a pas : les listes d'un coin (data/coins.json), et ce qu'elles comptent. */
  const LISTES = {
    /** Des titres que l'on lit à l'écran, pays par pays : [journal, pays, articles, de, à]. */
    ecran(L) {
      const ligneEcran = ([journal, , k, de, a]) => {
        const url = recherche(journal, de, a), corps = `<b>${h(apostrophes(journal))}${url && SORTIR}</b><span class="n">${T.articles(k)}</span><span class="an">${de === a ? de : T.annees(de, a)}</span>`;
        return `<li>${url ? `<a href="${h(url)}"${dehors}>${corps}</a>` : `<p>${corps}</p>`}</li>`;
      };
      return `<div class="registre">${[...new Set(L.map((x) => x[1]))].map((p) => `<h3>${h(paysDe({ pays: p }))}</h3><ul>${L.filter((x) => x[1] === p).map(ligneEcran).join('')}</ul>`).join('')}</div>`;
    },
    /** Des enregistrements, chacun dans sa pochette (modele.js, « disque »). */
    dvd: (L) => `<ol class="unes">${L.map((x) => `<li><a href="${h(notice(x))}" data-papier="${h(x.f)}"${dehors}><i class="mini disque${surPlanche(x) ? '' : ' hachuree'}" aria-hidden="true"${surPlanche(x) ? ` style="${casier(x)}"` : ''}></i><b lang="${h(x.l)}">${h(x.titre)}</b><span>${direDisque(x)}${SORTIR}</span></a></li>`).join('')}</ol>`,
  };
  const COMPTES = { ecran: (L) => T.articles(L.reduce((n, x) => n + x[2], 0)), dvd: (L) => T.enregistrements(L.length) };

  /** Le nom d'un endroit : dans le fil, dans l'onglet du navigateur. */
  const NOMS = {
    salle: () => T.salle, titre: (t) => t.nom, tas: (t) => t.court || t.nom, volume: (v) => (v.trim ? `${T.trimestres[v.trim - 1]} ${v.an}` : String(v.an)), coin: (K) => K.nom, periodique: (P) => P.lieu || P.nom,
    coupure: (c) => (c.exemplaire ? `${c.titre.nom}, ${T.dateCourte(c.date)}` : T.dateCourte(c.date)), numero: (x) => maj(T.numeroDit(x)), table: (t) => (t.venue ? T.table.nomVenue : T.table.nom),
  };

  // ---------------------------------------------------------------- une fiche par endroit

  const titreArret = (texte, plus = '') => `<h2 id="titre-arret" tabindex="-1"${plus}>${texte}</h2>`;
  /** Au-dessus du nom d'un titre, dans une salle de plusieurs pays : d'où il vient. */
  const situer = (t, plus = '') => (t.pays ? `<p class="date">${h([paysDe(t), plus].filter(Boolean).join(', '))}</p>` : '');
  const lienTitre = (t) => `<a href="#titre-${h(t.id)}"><cite>${h(t.nom)}</cite></a>`;
  /** Un journal qui a changé de nom. */
  const parente = (t) => [t.etait && T.etait(lienTitre(t.etait.titre)), t.devient && T.devient(lienTitre(t.devient.titre), t.devient.an)].filter(Boolean).map((x) => `<p>${x}</p>`).join('');
  /** Le même nom, sous son autre forme : les numéros complets d'un titre dont on lit une coupure, ou l'inverse. */
  const jumeau = (x) => (x.numeros ? modele.titres : modele.periodiques).filter((y) => y.nom === x.nom && y.pays === x.pays).map((y) => ({ cle: y.numeros ? y.id : `titre-${y.id}`, quand: y.numeros ? T.complets(y.numeros.length) : T.coupures(y.coupures.length), titre: y.nom }));

  // Le même chemin depuis le seuil, en liste et dans le dessin. Une table venue par lien laisse la nôtre intacte.
  const depart = modele.coins.find((K) => K.depart);
  const piste = (K) => {
    if (!K) return depart && { cle: depart.id, texte: depart.depart };
    if (!K.comparaison) return null;
    // En liste aussi, les deux coupures choisies se lisent côte à côte dès le début.
    const documents = nommes(modele, [...K.comparaison, ...K.proches.map((q) => q.cle)]);
    return { cle: adresseDe({ documents }, K.comparaison), texte: K.comparer };
  };
  const invitation = (K) => {
    const lien = piste(K);
    return lien ? `<p class="gestes"><a class="lien" href="#${h(lien.cle)}">${h(lien.texte)}</a></p>` : '';
  };

  const VUES = {
    salle() {
      return `${titreArret(T.salle, ' class="visuel"')}
        <p class="chapo">${T.chapo(modele.coupures.length, modele.numeros.length, modele.periodiques.length)}</p>
        ${invitation()}
        ${M.seuil ? `<p>${h(M.seuil)}</p>` : ''}${modele.coupures.some(sansImage) ? `<p class="note">${T.chapoPale}</p>` : ''}
        <p class="heure"><button type="button" data-heure></button></p>
        ${modele.table.documents.length ? suite([{ cle: modele.table.id, quand: T.table.misDeCote(modele.table.documents.length), titre: T.table.nom }]) : ''}
        ${votreParcours()}
        <div class="registre">
          ${modele.titres.some((t) => t.pays) ? registreParPays() : registre()}
        </div>
        <div>
          ${plier(T.vraiSuppose, `<h4>${T.vrai}</h4>${puces(M.vrai)}<h4>${T.suppose}</h4>${puces(M.suppose)}<p>${h(M.reserve)}</p>`)}
          ${plier(T.manque, M.manque.map((x) => `<p>${h(x)}</p>`).join(''))}
        </div>
        ${autresSalles()}`;
    },

    titre(t) {
      const tete = `${situer(t, T.presse[rang(t)].toLowerCase())}${titreArret(h(t.nom))}`;
      if (t.range === 'absent') return `${tete}<p>${T.titreAbsent}</p><p class="note">${T.anneesLues(t.annees.join(', '))}</p>${autresTitres(t)}`;
      const pales = t.coupures.filter(sansImage).length, note = pales === t.coupures.length ? `<p class="note">${T.titreSansImage}</p>` : '';
      if (t.range === 'vrac') {
        return `${tete}<p>${T.titreVrac(t.exemplaires.length, t.coupures.length, t.exemplaires.every((e) => e.tas.isole))}</p>${parente(t)}${note}${suite(jumeau(t))}
          ${exemplaires(t.exemplaires, (e) => `${T.dateEntiere(e.date)}, ${e.tas.ou}`)}${autresTitres(t)}`;
      }
      const annees = [...new Set(t.volumes.map((v) => v.an))], mot = M.notes?.[t.id], entiere = t.unite === 'A', T4 = entiere ? [0] : [1, 2, 3, 4];
      return `${logo(t.journal)}${tete}
        <p>${T.titreRelie(t.volumes.length, t.coupures.length, annees[0], annees.at(-1))}</p>${parente(t)}${note}
        <table class="trimestres"><caption>${T.tableau(entiere, pales > 0)}</caption>
        <colgroup><col>${'<col>'.repeat(T4.length)}</colgroup>
        <thead><tr><th scope="col"><span class="visuel">${T.annee}</span></th>${(entiere ? [maj(T.anneeEntiere)] : T.trimestres).map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead>
        <tbody>${annees.map((an, i) => `${lacune(t, annees[i - 1], an, T4.length)}<tr><th scope="row">${an}</th>${T4.map((q) => {
          const v = t.volumes.find((x) => x.an === an && x.trim === q);
          return v ? `<td><a href="#${v.id}" aria-label="${h(`${T.periode(v)}, ${T.coupures(v.coupures.length)}`)}">${regle(v)}<span>${v.coupures.length}</span></a></td>` : `<td><span class="rien"><span aria-hidden="true">–</span><span class="visuel">${T.aucuneCoupure}</span></span></td>`;
        }).join('')}</tr>`).join('')}</tbody></table>
        ${mot ? plier(h(mot.titre), mot.html) : ''}${autresTitres(t)}`;
    },

    tas(t) {
      return `${titreArret(h(t.nom))}
        <p>${t.isole ? T.isole(h(t.ou), h(M.deLaPresse)) : T.enTas(t.exemplaires.length, titresDans(t), h(t.ordre), h(M.deLaPresse), t.dit ? h(t.dit) : '')}</p>
        ${exemplaires(t.exemplaires, (e) => `${e.titre.nom}, ${T.dateLongue(e.date)}`)}
        ${LIEU.dates && t.id === LIEU.papiers?.dates ? quelquesDates() : ''}
        ${suite(proches(modele.tas, t).map((x) => ({ cle: x.id, quand: T.numeros(x.exemplaires.length), titre: x.nom })))}`;
    },

    volume(v) {
      return `${titreArret(h(T.nomVolume(v)))}
        <p>${T.dansCeVolume(v.coupures.length)}</p>
        ${chronologie(v)}
        <div>${plier(T.pourquoiEnsemble, `<p>${T.pourquoiEnsembleTexte(!v.trim)}</p>`)}</div>
        ${v.avant || v.apres ? `<h3>${T.memeMeuble}</h3>${suite([v.avant && { cle: v.avant.id, quand: T.volumePrecedent, titre: T.nomVolume(v.avant) }, v.apres && { cle: v.apres.id, quand: T.volumeSuivant, titre: T.nomVolume(v.apres) }])}` : ''}`;
    },

    coupure(c) {
      const v = c.volume, e = c.exemplaire, jour = c.memeJour.filter((x) => x !== c), f = face(c), pays = paysDe(c.titre);
      // les coupures du même numéro ont leur propre liste : ici, ce qui vient avant et ce qui vient après
      const ailleurs = (sens) => { let x = voisine(c, sens); while (x && jour.includes(x)) x = voisine(x, sens); return x; }, pre = ailleurs(-1), sui = ailleurs(1);
      const quand = (x, sens) => {
        if (e) return T.sensDe(e.tas.sens[sens < 0 ? 0 : 1], `${x.titre.nom}, ${T.dateLongue(x.date)}`);
        if (x.volume !== v) return `${sens < 0 ? T.volumePrecedent : T.volumeSuivant}, ${T.nomVolume(x.volume)}`;
        const k = ecart(sens < 0 ? x.date : c.date, sens < 0 ? c.date : x.date);
        return k === null ? T.dateLongue(x.date) : k === 0 ? T.leMemeJour : (sens < 0 ? T.plusTot : T.plusTard)(k, T.dateCourte(x.date));
      };
      const voisins = [pre && { cle: pre.f, quand: quand(pre, -1), titre: pre.t, l: pre.l }, sui && { cle: sui.f, quand: quand(sui, 1), titre: sui.t, l: sui.l }];
      return `<p class="date">${T.dateEntiere(c.date)}</p>
        ${titreArret(h(c.t), ` class="manchette"${lang(c.l)}`)}
        <dl class="fait"><dt>${T.journal}</dt><dd>${h(c.titre.nom)}</dd>${pays ? `<dt>${T.pays}</dt><dd>${h(pays)}</dd>` : ''}${c.a.length ? `<dt>${T.signature}</dt><dd>${h(c.a.join(', '))}</dd>` : ''}<dt>${T.langueTitre}</dt><dd>${h(T.langue(c.l))}</dd>${c.p ? `<dt>${T.pageTitre(c.p.length)}</dt><dd>${T.liste(c.p.map(String))}</dd>` : ''}<dt>${T.rangement}</dt><dd>${e ? `<a href="#${e.tas.id}">${h(maj(e.tas.ou))}</a>` : `<a href="#${v.id}">${h(maj(T.periode(v)))}</a>, ${T.signetSur(c.rang + 1, v.coupures.length)}`}</dd>${gardien(c)}</dl>
        <p class="gestes">${sortir(notice(c), T.boutons.notice, 'lien')} <button type="button" class="voir">${T.voirDePres(f)}</button>${ouvertures(c).length > 1 ? ` <button type="button" class="voir" data-suite>${motSuite(c)}</button>` : ''} ${decoter(c.f)}</p>${imprimee(c)}
        ${sansImage(c) ? `<p class="gestes"><button type="button" id="lecture-fiche" hidden></button></p><p class="absente">${T.pasPublique}</p>` : ''}
        <p class="note dessin">${sansImage(c) ? T.tableFiche(Boolean(v)) : e ? T.tableVrac : T.tableVolume(Boolean(logoDe(c.titre.journal, c.date.a)) && c.p?.[0] === 1, Boolean(c.p), Boolean(c.supposee))}</p>
        ${c.m.map(([k, l, ht], i) => `<figure class="une">${image(morceau(c, k), l, ht, T.altCoupure(c.t))}<figcaption>${T.legende(c.p ? pageDe(c, k) : 0, i === c.m.length - 1)}</figcaption></figure>`).join('')}
        ${partie('resume', c)}
        ${jour.length ? `<h3>${e ? T.memeNumero : T.memeJour}</h3>${suite(jour.map((x) => ({ cle: x.f, quand: maj([x.p && (x.p[0] === 1 ? T.aLaUne : T.aLaPage(x.p[0])), T.langue(x.l)].filter(Boolean).join(', ')), titre: x.t, l: x.l })))}` : ''}
        ${pre || sui ? `<h3>${T.juste}</h3>${suite(voisins)}` : ''}
        ${semaine(c)}
        ${c.s.length ? `<h3>${T.motsCles}</h3>${mots(c.s)}` : `<p class="note">${T.sansMotCle(Boolean(e))}</p>`}
        ${c.g.length ? `<h3>${T.lieux}</h3>${mots(c.g)}` : ''}
        ${sansImage(c) ? '' : `<p class="note">${T.droitsCoupure(c.titre.droits, droits(c.titre.droits))}</p>`}`;
    },

    coin(K) {
      const expose = K.proches?.length && K.proches.every((q) => modele.cles.get(q.cle)?.type === 'numero');
      const tete = titreArret(h(K.nom)) + invitation(K);
      return `${expose ? `<div class="entete-unes">${tete}</div>${presentoir(K)}` : tete}${K.html || ''}
        ${LISTES[K.liste]?.(K.donnees) || ''}
        ${K.fiches ? `<h3>${h(K.titreFiches)}</h3>
        <dl class="fait fiches">${K.fiches.map(([t, a]) => `<dt>${h(t)}</dt><dd>${h(a)}</dd>`).join('')}</dl>` : ''}
        ${K.note ? `<p class="note">${h(K.note)}</p>` : ''}
        ${K.proches && !expose ? `<h3>${h(K.titreProches)}</h3>${suite(ditesEn(K.proches))}` : ''}${K.salles ? autresSalles(K) : ''}`;
    },

    periodique(P) {
      const N = P.numeros, [de, a] = etendue(P), annees = [...new Set(N.map((x) => x.date.a))], autres = [...jumeau(P), ...proches(modele.periodiques, P).map((x) => ({ cle: x.id, quand: [T.numeros(x.numeros.length), x.ou].filter(Boolean).join(', '), titre: x.nom }))];
      return `${logo(P.nom)}${situer(P)}${titreArret(`<span class="entier">${h(P.nom)},</span> <span class="entier">${a > de ? T.annees(de, a) : de}</span>`)}
        <p>${P.intro ? P.intro(N.length, T.dateCourte(N[0].date), T.dateLongue(N.at(-1).date)) : T.periodique(N.length, de, a)} ${T.numeroEntier}</p>
        ${gardiens(N)}
        ${N.length > PLIER ? `<h3>${T.parAnnee}</h3><div>${annees.map((an) => { const L = N.filter((x) => x.date.a === an); return pli(String(an), String(an), T.numeros(L.length), (cle) => L.some((x) => x.f === cle), () => unes(L)); }).join('')}</div>` : unes(N)}
        ${P.note ? `<p class="note">${h(P.note)}</p>` : ''}
        ${autres.length ? `<h3>${T.aussi}</h3>${suite(autres)}` : ''}`;
    },

    numero(x) {
      const P = x.titre, f = face(x), jour = T.jourSemaine(x.date), date = T.dateLongue(x.date);
      const voisin = (v, sens) => v && (v.une ? { cle: v.f, quand: T.numeroVoisin(sens, v.n, T.dateLongue(v.date)), titre: v.une, l: 'Français' } : { cle: v.f, quand: T.numeroVoisin(sens, '', v.n && T.dateLongue(v.date)), titre: maj(T.numeroDit(v)) });
      const apercu = surPlanche(x) ? ` ${vignette(x)}` : '';
      return `${situer(P)}${titreArret(`<span class="entier">${h(P.nom)},</span> <span class="entier">${h(T.numeroDit(x))}</span>`)}
        <p>${x.n || jour ? `${maj(jour ? `${jour} ${date}` : date)}. ` : ''}${T.pages(x.p)}.${x.l === 'Arabe' ? ` ${T.enArabe}` : ''}</p>
        ${sansImage(x) ? '' : `<figure class="une">${image(uneDe(x), P.l, x.h, T.altUne(f, duTitre(P), T.numeroDit(x), x.n ? date : '', x.une), apercu)}</figure>`}
        ${x.une ? `<p class="alaune"><span>${T.accroche(f)}</span> <b${francais}>${h(x.une)}</b></p>` : ''}
        ${x.source ? `<dl class="fait">${gardien(x)}</dl>` : ''}
        <p class="gestes">${sortir(notice(x), T.boutons.numero, 'lien')}${sansImage(x) ? '' : ` <button type="button" class="voir">${T.voirDePres(f)}</button>`} ${decoter(x.f)}</p>${imprimee(x)}
        ${sansImage(x) ? `<p class="absente">${T.couverturePasPublique}</p>` : ''}
        ${partie('sommaire', x)}
        ${x.avant || x.apres ? `<h3>${T.memePile}</h3>${suite([voisin(x.avant, -1), voisin(x.apres, 1)])}` : ''}
        ${semaine(x)}
        ${sansImage(x) ? '' : `<p class="note">${T.droitsNumero(f, x.couverture === undefined, Boolean(P.cachet), P.droits, droits(P.droits))}</p>`}`;
    },

    /** La table de lecture : la sienne, ou celle que donne un lien (t.venue), que l'on regarde sans la changer. */
    table(t) {
      const L = t.documents, C = motsCommuns(L), K = T.table, nom = NOMS.table(t), bouton = (quoi, mot) => ` <button type="button" data-table="${quoi}">${mot}</button>`;
      if (!L.length) return `${titreArret(nom)}<p>${K.vide}</p>${visite.remis() ? `<p class="gestes">${bouton('reprendre', T.boutons.reprendre)}</p>` : ''}<p class="note">${K.memoire(PLACES)}</p>`;
      const lui = L.length > 1 ? L.find((d) => d.cle === visite.temoin()) : null, autres = L.filter((d) => d !== lui);
      const garder = (cle, titre) => (L.length > 1 ? ` <button type="button" data-garder="${h(cle)}" aria-label="${h(K.garderDit(titre))}">${lui ? T.boutons.garderCelui[0] : T.boutons.garder}</button>` : '');
      // sur un écran étroit, il peut se réduire à sa date : les autres ont alors la place
      const rendre = (cle) => `<button type="button" class="plier" data-plier aria-expanded="${!visite.plie()}" aria-controls="garde-corps" aria-label="${h(K.montrerLui)}">${CHEVRON}</button><button type="button" data-garder="${h(cle)}" aria-label="${h(T.boutons.finir)}"><span>${T.boutons.finir}</span>${CROIX}</button>`;
      const entree = (d, i) => {
        const { cle, type, objet: o } = d, numero = type === 'numero', [titre, l] = titrer(o), delai = !lui && i && t.parDate ? ecart(L[i - 1].objet.date, o.date) : null, de = lui && d !== lui ? ecart(lui.objet.date, o.date) : null;
        const [cleOu, ou] = numero ? [o.titre.id, o.titre.ou || T.trouvePeriodique] : o.exemplaire ? [o.exemplaire.tas.id, o.exemplaire.tas.ou] : [o.volume.id, K.dansVolume(T.periode(o.volume))];
        const [f, large, haut] = sansImage(o) ? [] : numero ? [uneDe(o), o.titre.l, o.h] : [morceau(o, o.m[0][0]), o.m[0][1], o.m[0][2]];
        const dit = numero ? T.altUne(face(o), duTitre(o.titre), T.numeroDit(o), o.n ? T.dateLongue(o.date) : '', o.une) : T.altCoupure(o.t);
        const tenu = d === lui, date = `<p class="date">${de === null ? '' : `<span class="delai">${K.delai(de)}</span> `}${h((numero ? [o.n && maj([T.jourSemaine(o.date), T.dateLongue(o.date)].filter(Boolean).join(' ')), o.une && T.nomNumero(o)] : [T.dateEntiere(o.date), o.titre.nom]).filter(Boolean).join(', '))}</p>`;
        return `${delai === null ? '' : `<p class="vide" style="--j:${delai}">${K.delai(delai)}</p>`}
          ${tenu ? `<div class="garde-tete">${date}${rendre(cle)}</div><div id="garde-corps">` : date}
          <a href="#${h(cle)}"><b${lang(l)}>${h(titre)}</b></a>
          ${sansImage(o) ? `<p class="absente">${numero ? T.couverturePasPublique : T.pasPublique}</p>` : `<figure class="une">${image(f, large, haut, dit)}${!numero && o.m.length > 1 ? `<figcaption>${K.suite}</figcaption>` : ''}</figure>`}
          <p class="ou"><a href="#${h(cleOu)}">${h(K.trouve(ou))}</a>${tenu ? '' : garder(cle, titre)}${t.venue ? '' : ` <button type="button" data-decote="${h(cle)}" aria-label="${h(K.retirerDit(titre))}">${K.retirer}</button>`}</p>${imprimee(o)}${tenu ? '</div>' : ''}`;
      };
      const liste = `<ol class="decotes">${autres.map((d, i) => `<li>${entree(d, i)}</li>`).join('')}</ol>`;
      // les titres d'abord : ce qui emporte la table tient en un bouton, et ce qui la vide attend tout en bas, loin de lui. Sans lien à donner, il ne reste que la liste à copier
      const la = visite.emporte(), emporter = !reglages.page ? [bouton('copier', T.boutons.copier), '']
        : [` <button type="button" data-table="emporter" aria-expanded="${la}" aria-controls="emporter">${T.boutons.emporter}</button>`, `<p class="gestes" id="emporter"${la ? '' : ' hidden'}>${bouton('copier', T.boutons.copier)}${bouton('lien', T.boutons.copierLien)}</p>`];
      return `${titreArret(nom)}
        <p>${introTable(t)}</p>
        <p class="gestes">${t.venue ? bouton('adopter', T.boutons.adopter) : ''}${L.length > 1 ? bouton('ordre', motOrdre(t)) : ''}${emporter[0]}</p>${emporter[1]}
        ${lui ? `<div class="deux"><section class="garde${visite.plie() ? ' pliee' : ''}" tabindex="0" aria-label="${h(K.lui)}">${entree(lui, 0)}</section>${liste}</div>` : liste}
        ${C.length ? `<p class="note">${K.communs(`<span${francais}>${C.map(([mot, n]) => h(`${mot} (${n})`)).join(', ')}</span>`)}</p>` : ''}
        ${t.venue ? '' : `<p class="note">${K.memoire(PLACES)}${reglages.page ? ` ${K.lien}` : ''}</p>
        <p class="gestes">${bouton('vider', T.boutons.vider)}</p>`}`;
    },
  };

  /** Combien de documents, dans quel ordre, et de quelles années. */
  function introTable({ documents: L, venue, parDate }) { return venue ? T.table.introVenue(L.length) : T.table.intro(L.length, parDate, L[0].objet.date.a, L.at(-1).objet.date.a); }
  /** Ce que fait le bouton qui range la table : par date, ou dans l'ordre où les documents sont venus. */
  function motOrdre(t) { return t.parDate ? (t.venue ? T.boutons.parLien : T.boutons.parTrouvaille) : T.boutons.parDate; }
  /** Un document en deux lignes, pour qui ne sait pas d'où il vient : [titre, journal et date, langue du titre]. */
  const nommer = ({ type, objet: o }) => (type === 'numero' ? [T.nomNumero(o), [o.n && T.dateLongue(o.date), o.une].filter(Boolean).join('. ')]
    : [o.t, `${o.titre.nom}, ${T.dateLongue(o.date)}${o.l === 'Français' ? '' : `, ${T.enLangue(o.l)}`}`, LANGUES[o.l] || '']);
  /** D'où vient un document, et de quand : [journal ou numéro, date]. autre : pour le comparer à celui-ci, le temps qui les sépare. */
  function dater({ type, objet: o }, autre = null) {
    const j = autre ? ecart(autre.objet.date, o.date) : null;
    return [type === 'numero' ? T.nomNumero(o) : o.titre.nom, [type === 'numero' && !o.n ? '' : T.dateLongue(o.date), j === null ? '' : T.table.delai(j)].filter(Boolean).join(' · ')];
  }
  /** La table, en texte : la liste que l'on emporte, avec l'adresse de chaque notice. */
  function citations(t, lien) {
    const K = T.table, dateDe = (o) => T.dateLongue(o.date);
    const lignes = t.documents.map(({ type, objet: o }) => `${type === 'numero' ? K.citer(o.une, o.titre.nom, o.n ? T.numeroDit(o) : '', dateDe(o)) : K.citer(o.t, o.titre.nom, '', dateDe(o), o.p?.join(', '))}\n${absolue(o)}`);
    return [K.titreCopie(lignes.length), ...lignes, ...(lien ? [K.ligneLien(lien)] : [])].map(T.espacer).join('\n\n');
  }

  /** Où mène le bouton d'une coupure de plusieurs pages : à la suite, puis au début. */
  function motSuite(c) { const L = ouvertures(c), i = visite.suite() + 1, s = L[i]; return s ? T.suite(s.n, i + 1, L.length) : T.retour(L[0].n); }

  // ---------------------------------------------------------------- le cartel, quand la fiche est fermée : [titre, ce que c'est, ce que l'on peut faire, langue du titre]

  /** Un titre relié : ses volumes, et le nom qu'il avait avant ou a pris ensuite, parce que l'on voit les deux côte à côte sur les tablettes. */
  function carteRelie(t) {
    const [compte, invite] = T.cartels.relie(t.volumes.length, t.coupures.length, t.volumes[0].an, t.volumes.at(-1).an);
    return [nommerTitre(t), [compte, t.etait && T.etait(t.etait.titre.nom), t.devient && T.devient(t.devient.titre.nom, t.devient.an)].filter(Boolean).join(' '), invite];
  }
  const CARTELS = {
    salle() {
      if (!visite.accueil()) return null;
      const accueil = T.cartels.entree(modele.coupures.length, modele.numeros.length, visite.doigt(), visite.petit());
      if (M.entree) accueil[1] = M.entree;
      return accueil;
    },
    titre: (t) => (t.range === 'relie' ? carteRelie(t)
      : [nommerTitre(t), t.range === 'absent' ? T.cartels.absent(t.annees[0], t.annees.at(-1)) : T.cartels.vrac(t.exemplaires.length), '']),
    tas: (t) => (t.isole ? [t.nom, `${t.exemplaires[0].titre.nom}, ${T.dateLongue(t.exemplaires[0].date)}.`, T.cartels.isole] : [t.nom, ...T.cartels.tas(t.exemplaires.length, titresDans(t), M.deLaPresse)]),
    coin(K) { const [nom, quoi, geste] = K.cartel || [K.nom, K.mention || '', ''], ici = reglages.rooms.find((x) => K.vers?.[x.id]?.invite); return [nom, ici ? K.vers[ici.id].invite : quoi, geste]; },
    periodique: (P) => (P.cartel ? [P.cartel[0], P.cartel[1](P.numeros.length), P.cartel[2]] : [nommerTitre(P), T.periodique(P.numeros.length, ...etendue(P)), T.cartels.periodique(P.numeros.length, P.numeros.length > PLIER)]),
    volume: (v) => [T.nomVolume(v), T.cartels.volume(v.coupures.length, visite.doigt()), ''],
    coupure: (c) => [c.t, `${nommerTitre(c.titre)}, ${T.dateLongue(c.date)}${c.l === 'Français' ? '' : `, ${T.enLangue(c.l)}`}.`, T.cartels.approcher(sansImage(c) ? 'fiche' : 'coupure', visite.doigt()), LANGUES[c.l] || ''],
    numero: (x) => [T.nomNumero(x), T.cartels.numero(x.n ? T.dateLongue(x.date) : '', x.p, x.toc?.length), sansImage(x) ? T.couverturePasPublique : T.cartels.approcher(face(x), visite.doigt())],
    table(t, { pres, vise }) {
      const K = T.table, d = pres && t.documents.find((x) => x.cle === vise);
      if (d) { const [titre, quoi, langueTitre] = nommer(d); return [titre, `${quoi}.`.replace(/([?!…])\.$/, '$1'), '', langueTitre]; }
      return t.documents.length ? [t.venue ? K.nomVenue : K.nom, introTable(t), K.geste(visite.doigt())] : [K.nomVide, K.vide, ''];
    },
  };

  // ---------------------------------------------------------------- la bulle du pointeur : [quoi, et encore]

  const B = T.bulles;
  const BULLES = {
    titre: (o) => [nommerTitre(o), o.range === 'relie' ? B.relie(o.volumes.length, o.coupures.length) : B.hors],
    tas: (o) => [o.nom, o.isole ? o.exemplaires[0].titre.nom : B.tas(o.exemplaires.length, M.deLaPresse)],
    volume: (o) => [T.nomVolume(o), T.coupures(o.coupures.length)],
    coupure: (o) => [o.t, `${o.exemplaire ? `${o.titre.nom}, ` : ''}${T.dateLongue(o.date)}${o.l === 'Français' ? '' : `, ${T.enLangue(o.l)}`}`],
    coin: (o) => [o.nom, COMPTES[o.liste]?.(o.donnees) || ((mene(o) || o.salles) && o.mention) || B.hors],
    periodique: (o) => [nommerTitre(o), B.periodique(o.numeros.length, o.genre)],
    numero: (o) => [T.nomNumero(o), o.une || T.dateLongue(o.date)],
    une: (o) => [T.voirDePres(face(o)), o.une || o.t],
    table: (t) => [t.venue ? T.table.nomVenue : T.table.nom, t.documents.length ? T.table.misDeCote(t.documents.length) : T.table.rien],
    depose: (o, d) => nommer(d.document),
    ouvrir: () => B.ouvrir,
    lumiere: () => [B.interrupteur, visite.nuit() ? B.versJour : B.versNuit],
    papier: (o) => (o.quoi === 'disque' ? [o.titre, direDisque(o)] : o.quoi === 'vide' ? [T.nomVolume({ titre: modele.cles.get(`titre-${o.titre}`).objet, an: o.an, trim: o.trim }), B.vide] : M.papiers[o.quoi].bulle(o)), // vide : un volume dont la collection n'a rien
    tourner: (o, c) => [c.sens < 0 ? B.signetPrecedent : B.signetSuivant, T.dateLongue(o.date)],
  };

  // ---------------------------------------------------------------- ce que montre le dessin, en mots, pour qui ne le voit pas

  const phrase = (d) => nommer(d).slice(0, 2).join(', ');
  const D = { ...T.dessin, ...M.dessins }, papier = (quoi, id) => (LIEU.papiers?.[quoi] === id ? ` ${M.papiers[quoi].dessin}` : '');
  const DESSINS = {
    salle: () => M.dessin,
    titre: (o) => (o.range === 'relie' ? `${D.relie(o.nom)}${papier('lacune', o.id)}` : o.range === 'absent' ? D.absent(o.nom) : D.vrac(o.nom)),
    tas: (o) => (o.isole ? `${D.isole(o.nom, o.exemplaires[0].titre.nom, T.dateLongue(o.exemplaires[0].date))}${papier('dates', o.id)}` : D.tas(o.nom, o.exemplaires.length)),
    coin: (o) => o.dessin || `${o.nom}.`,
    periodique: (o) => o.dessin || D.periodique(o.nom, o.numeros.length),
    volume: (o) => D.volume(T.nomVolume(o), o.coupures.length),
    coupure(o) {
      const s = visite.suite(), ou = o.exemplaire ? D.journal(o.titre.nom, T.dateLongue(o.date), Boolean(s)) : D.volumeOuvert(T.nomVolume(o.volume), T.dateLongue(o.date));
      return sansImage(o) ? D.fiche(ou, o.p?.[0] || 0) : D.coupure(ou, ouvertures(o)[s].n, Boolean(s), voisinesDePage(o, s).length);
    },
    numero: (o) => D.numero(T.nomNumero(o), o.une, Boolean(o.avant), Boolean(o.apres), !sansImage(o)),
    table(t, { pres, vise, temoin }) {
      const d = pres && t.documents.find((x) => x.cle === vise), lui = t.documents.find((x) => x.cle === temoin), L = t.documents.filter((x) => x !== lui);
      return `${d ? `${phrase(d)}.` : L.length ? D.table(L.map(phrase)) : D.tableVide}${lui ? ` ${D.aCote(phrase(lui))}` : ''}`;
    },
  };
  /** Ce que l'on peut faire, là où l'on est. */
  const gestes = (e) => (e.type === 'table' ? (e.temoin ? (e.pres ? D.luiPres : D.lesAutres) : e.pres ? D.dePresTable : e.objet.documents.length ? D.aLaTable : '')
    : e.pres ? D.dePres : e.type === 'volume' || dePres(e) ? D.enMain(dePres(e) ? face(e.objet) : '') : D.debout);

  return {
    fiche(e) { plis = new Map(); return VUES[e.type](e.objet); },
    nom: (e) => NOMS[e.type](e.objet),
    /** Ce que contient un pli de la fiche, écrit au moment où on l'ouvre ; et le pli où se trouve un lien, pour y revenir. */
    pli: (nom) => plis.get(nom).ecrire(), pliDe: (cle) => [...plis].find(([, p]) => p.a(cle))?.[0],
    /** Ce qui remplit une place gardée, une fois arrivé. rate : cela n'a pas pu venir. */
    partie: (quoi, o, rate) => PARTIES[quoi](o, rate),
    piste: (e) => (e.type === 'salle' ? piste() : e.type === 'coin' && piste(e.objet)),
    cartel: (e) => CARTELS[e.type](e.objet, e),
    bulle: (c) => BULLES[c.type]?.(c.objet, c) || null,
    dessin: (e) => `${DESSINS[e.type](e.objet, e)} ${gestes(e)}`.trim(),
    /** Le titre de l'onglet du navigateur. */
    onglet: (e) => (e.type === 'coupure' ? e.objet.t : e.type === 'volume' ? T.nomVolume(e.objet) : e.type === 'numero' ? T.nomNumero(e.objet) : e.type === 'periodique' ? e.objet.nom : maj(NOMS[e.type](e.objet))),
    motSuite, motDecote, motOrdre, nommer, phrase, dater, citations,
    /** Le document que l'on garde sous les yeux, pour qui ne le voit pas, et comment le parcourir. */
    temoin: (d) => D.temoin(phrase(d)),
  };
}
