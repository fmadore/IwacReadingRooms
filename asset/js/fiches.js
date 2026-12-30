// Ce que la page dit de chaque endroit : la fiche, le cartel posé sur l'image, la bulle du pointeur, et ce que montre le dessin, en mots.
// Des textes seulement : rien ici ne touche à la page. Les mots viennent de textes/ (T) et de rooms/<salle>/mots.*.js (M).
// Tout ce qui vient d'une notice passe par h() avant d'entrer dans du HTML ; un cartel, une bulle et une description restent du texte.

import { LIEU } from './lieu.js';
import { reglages, adresse, notice, recherche } from './adresses.js';
import { LANGUES, ecart, voisine, logoDe, morceau, uneDe, pageDe, ouvertures, face, dePres } from './modele.js';
import { voisinesDePage } from './miseenpage.js';
import { PLACES, motsCommuns } from './decote.js';

/** Les données sont du texte : rien n'entre dans la page sans passer par ici. */
export const h = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const trait = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const CROIX = trait('M4 4l16 16M20 4 4 20');
const CHEVRON = trait('M5 9l7 7 7-7');
/** Un lien qui mène à la collection, hors de cette page. */
export const SORTIR = '<svg class="sortir" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8.5 7H17v8.5"/></svg>';

/** visite : ce que la page sait de la personne qui la lit, en fonctions : vu(cle), parcours(), suite(), doigt(), petit(), accueil(), nuit(), decote(cle), remis(), emporte(), temoin() : la clé du document que l'on garde sous les yeux, quand la liste est seule à le montrer ; plie() : s'il n'en reste que la date. */
export function creerFiches(modele, T, M, visite) {
  const { vu } = visite, maj = T.majuscule;
  const lang = (l) => { const c = LANGUES[l] || ''; return c && c !== reglages.lang ? ` lang="${c}"` : ''; };
  const francais = lang('Français'); // ce que les notices disent en français, quand la page est dans une autre langue
  const dehors = reglages.embedded ? ' target="_blank" rel="noopener"' : '';
  const sortir = (url, texte, classe = '') => `<a${classe && ` class="${classe}"`} href="${h(url)}"${dehors}>${texte}${SORTIR}${dehors && `<span class="visuel"> (${T.nouvelOnglet})</span>`}</a>`;
  const droits = (code) => `<a href="https://rightsstatements.org/page/${code}/1.0/?language=${reglages.lang}"${dehors}>${code}</a>`;

  // ---------------------------------------------------------------- morceaux de fiche

  const langue = (c) => (c.l === 'Français' ? '' : ` <span class="langue">${h(T.langue(c.l))}</span>`);
  const lienCoupure = (c) => `<a href="#${h(c.f)}"${vu(c.f) ? ' class="vu"' : ''}><span${lang(c.l)}>${h(c.t)}</span>${langue(c)}${vu(c.f) ? `<span class="visuel"> (${T.dejaOuverte})</span>` : ''}</a>`;
  const marque = (t) => `<p class="marque"><svg aria-hidden="true"><use href="#ia"/></svg><span>${t}</span></p>`;
  const motDecote = (cle) => (visite.decote(cle) ? T.boutons.retirer : T.boutons.decote), decoter = (cle) => `<button type="button" data-decote>${motDecote(cle)}</button>`;
  const plier = (titre, corps, plus = '') => `<details${plus}><summary>${titre}</summary><div class="note">${corps}</div></details>`;
  const puces = (l) => `<ul>${l.map((x) => `<li>${h(x)}</li>`).join('')}</ul>`;
  const absolue = (x) => new URL(notice(x), document.baseURI).href;
  const imprimee = (x) => `<p class="adresse">${h(absolue(x))}</p>`; // sur papier, un lien ne mène nulle part : la notice y est nommée par son adresse
  const mots = (l) => `<ul class="mots"${francais}>${l.map((x) => `<li>${h(x)}</li>`).join('')}</ul>`;

  /** Une petite règle : un trait par coupure, à sa place dans le trimestre. */
  const regle = (v) => `<svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><path d="${v.coupures.map((c) => `M${(1 + c.u * 98).toFixed(1)} 1V10`).join('')}"/></svg>`;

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
  const suite = (entrees) => `<ul class="suite">${entrees.filter(Boolean).map(({ cle, quand, titre, l }) => `<li><a href="#${h(cle)}"><span>${h(quand)}</span><b${l ? lang(l) : ''}>${h(titre)}</b></a></li>`).join('')}</ul>`;

  /** La une d'un numéro, en petit : découpée dans l'image que la salle utilise aussi. */
  const mini = (x) => `<i class="mini" aria-hidden="true" style="--c:${x.u % LIEU.planche.colonnes};--r:${Math.floor(x.u / LIEU.planche.colonnes)}"></i>`;
  /** Une image de la collection, que la page dessine quand on l'approche : app.js, « peindre ». l, ht : sa taille sur le papier. */
  const image = (f, l, ht, texte, plus = '') => `<canvas data-image="${h(f)}" width="${Math.round(l * 30)}" height="${Math.round(ht * 30)}" role="img" aria-label="${h(texte)}"${plus}></canvas>`;
  /** Le logo d'un titre, tel que la collection le montre. Le nom est écrit juste à côté : l'image ne le répète pas. */
  const logo = (nom) => { const l = LIEU.logos[nom]; return l ? `<img class="logo" src="${h(adresse(l.f))}" width="${l.l}" height="${l.h}" alt="">` : ''; };

  // ---------------------------------------------------------------- les listes de la salle

  const titresDe = (range) => modele.titres.filter((t) => t.range === range);
  const ligne = (cle, nom, combien, plus = '', classe = '') => `<li${classe && ` class="${classe}"`}><a href="#${h(cle)}"><b>${h(nom)}</b><span class="n">${combien}</span>${plus && `<span class="an">${h(plus)}</span>`}</a></li>`;
  const rayon = (titre, lignes, note = '') => (lignes.length ? `<h3>${h(titre)}</h3><ul>${lignes.join('')}</ul>${note}` : '');

  /** Les années sans coupure entre deux rangs du tableau. Un trou dans la salle n'est pas toujours un trou dans la collection : on dit lequel des deux. */
  function lacune(t, avant, an) {
    if (!avant || an - avant < 2) return '';
    const de = avant + 1, a = an - 1, ailleurs = LIEU.ailleurs[t.id]?.find((x) => x.de === de && x.a === a), url = ailleurs && recherche(t.journal, de, a);
    return `<tr class="lacune"${ailleurs && a > de ? ' data-papier="lacune"' : ''}><th scope="row">${de}${a > de ? `<span aria-hidden="true">–</span><span class="visuel"> ${T.entreAnnees} </span><wbr>${a}` : ''}</th><td colspan="4">${ailleurs ? `${T.lacune(ailleurs.n, h(M.origineAilleurs))}${url ? ` ${sortir(url, T.lesVoir)}` : ''}` : T.lacuneVide}</td></tr>`;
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
    ? { cle, quand: o.n ? `${T.dateLongue(o.date)}, ${T.nomNumero(o)}` : T.nomNumero(o), titre: o.une, l: 'Français' }
    : { cle, quand: `${T.dateLongue(o.date)}, ${o.titre.nom}`, titre: o.t, l: o.l })))}
      <p><button type="button" id="effacer">${T.boutons.effacer}</button></p></section>`;
  }

  // ---------------------------------------------------------------- une fiche par endroit : { nom : dans le fil, html }

  const titreArret = (texte, plus = '') => `<h2 id="titre-arret" tabindex="-1"${plus}>${texte}</h2>`;
  const VUES = {
    salle() {
      const relies = titresDe('relie'), prives = titresDe('vrac'), absents = titresDe('absent'), { rayons } = M;
      return {
        nom: T.salle,
        html: `${titreArret(T.salle, ' class="visuel"')}
        <p class="chapo">${T.chapo(modele.coupures.length, modele.numeros.length, modele.periodiques.length)}</p>
        <p class="heure"><button type="button" data-heure></button></p>
        ${modele.table.documents.length ? suite([{ cle: modele.table.id, quand: T.table.misDeCote(modele.table.documents.length), titre: T.table.nom }]) : ''}
        ${votreParcours()}
        <div class="registre">
          ${rayon(rayons.relie, relies.map((t) => ligne(`titre-${t.id}`, t.nom, T.coupures(t.coupures.length), T.etendue(t.volumes.length, t.volumes[0].an, t.volumes.at(-1).an))))}
          ${rayon(rayons.vrac, modele.tas.map((t) => ligne(t.id, t.nom, T.numeros(t.exemplaires.length))), `<p class="note">${T.onYTrouve(T.liste(prives.map((t) => `<a href="#titre-${t.id}">${h(t.nom)}</a> (${t.exemplaires.length})`)))}</p>`)}
          ${rayon(rayons.entier, modele.periodiques.map((P) => ligne(P.id, P.nom, T.numeros(P.numeros.length), P.mention)))}
          ${rayon(rayons.absent, [...modele.coins.map((K) => ligne(K.id, K.nom, T.aucuneCoupure, K.mention, 'absent')), ...absents.map((t) => ligne(`titre-${t.id}`, t.nom, T.aucuneCoupure, T.deA(t.annees[0], t.annees.at(-1)), 'absent'))])}
        </div>
        <div>
          ${plier(T.vraiSuppose, `<h4>${T.vrai}</h4>${puces(M.vrai)}<h4>${T.suppose}</h4>${puces(M.suppose)}<p>${h(M.reserve)}</p>`)}
          ${plier(T.manque, M.manque.map((x) => `<p>${h(x)}</p>`).join(''))}
        </div>
        ${reglages.rooms.length ? `<h3>${T.autresSalles}</h3><ul class="suite">${reglages.rooms.map((x) => `<li><a href="${h(x.url)}"><b>${h(x.title)}</b></a></li>`).join('')}</ul>` : ''}`,
      };
    },

    titre(t) {
      if (t.range === 'absent') return { nom: t.nom, html: `${titreArret(h(t.nom))}<p>${T.titreAbsent}</p><p class="note">${T.anneesLues(t.annees.join(', '))}</p>${autresTitres(t)}` };
      if (t.range === 'vrac') {
        return {
          nom: t.nom,
          html: `${titreArret(h(t.nom))}<p>${T.titreVrac(t.exemplaires.length, t.coupures.length, t.exemplaires.every((e) => e.tas.isole))}</p>
          ${exemplaires(t.exemplaires, (e) => `${T.dateEntiere(e.date)}, ${e.tas.ou}`)}${autresTitres(t)}`,
        };
      }
      const annees = [...new Set(t.volumes.map((v) => v.an))], note = M.notes[t.id];
      return {
        nom: t.nom,
        html: `${logo(t.nom)}${titreArret(h(t.nom))}
        <p>${T.titreRelie(t.volumes.length, t.coupures.length, annees[0], annees.at(-1))}</p>
        <table class="trimestres"><caption>${T.tableau}</caption>
        <colgroup><col><col><col><col><col></colgroup>
        <thead><tr><th scope="col"><span class="visuel">${T.annee}</span></th>${T.trimestres.map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead>
        <tbody>${annees.map((an, i) => `${lacune(t, annees[i - 1], an)}<tr><th scope="row">${an}</th>${[1, 2, 3, 4].map((q) => {
          const v = t.volumes.find((x) => x.an === an && x.trim === q);
          return v ? `<td><a href="#${v.id}" aria-label="${h(`${T.periode(v)}, ${T.coupures(v.coupures.length)}`)}">${regle(v)}<span>${v.coupures.length}</span></a></td>` : `<td><span class="rien"><span aria-hidden="true">–</span><span class="visuel">${T.aucuneCoupure}</span></span></td>`;
        }).join('')}</tr>`).join('')}</tbody></table>
        ${note ? plier(h(note.titre), note.html) : ''}${autresTitres(t)}`,
      };
    },

    tas(t) {
      return {
        nom: t.court,
        html: `${titreArret(h(t.nom))}
        <p>${t.isole ? T.isole(h(t.ou), h(M.deLaPresse)) : T.enTas(t.exemplaires.length, new Set(t.exemplaires.map((e) => e.titre)).size, h(t.ordre), h(M.deLaPresse))}</p>
        ${exemplaires(t.exemplaires, (e) => `${e.titre.nom}, ${T.dateLongue(e.date)}`)}
        ${t.id === LIEU.papiers.dates ? quelquesDates() : ''}
        ${suite(modele.tas.filter((x) => x !== t).map((x) => ({ cle: x.id, quand: T.numeros(x.exemplaires.length), titre: x.nom })))}`,
      };
    },

    volume(v) {
      return {
        nom: `${T.trimestres[v.trim - 1]} ${v.an}`,
        html: `${titreArret(h(T.nomVolume(v)))}
        <p>${T.dansCeVolume(v.coupures.length)}</p>
        ${chronologie(v)}
        <div>${plier(T.pourquoiEnsemble, `<p>${T.pourquoiEnsembleTexte}</p>`)}</div>
        ${v.avant || v.apres ? `<h3>${T.memeMeuble}</h3>${suite([v.avant && { cle: v.avant.id, quand: T.volumePrecedent, titre: T.nomVolume(v.avant) }, v.apres && { cle: v.apres.id, quand: T.volumeSuivant, titre: T.nomVolume(v.apres) }])}` : ''}`,
      };
    },

    coupure(c) {
      const v = c.volume, e = c.exemplaire, jour = c.memeJour.filter((x) => x !== c), f = face(c);
      // les coupures du même numéro ont leur propre liste : ici, ce qui vient avant et ce qui vient après
      const ailleurs = (sens) => { let x = voisine(c, sens); while (x && jour.includes(x)) x = voisine(x, sens); return x; }, pre = ailleurs(-1), sui = ailleurs(1);
      const quand = (x, sens) => {
        if (e) return T.sensDe(e.tas.sens[sens < 0 ? 0 : 1], `${x.titre.nom}, ${T.dateLongue(x.date)}`);
        if (x.volume !== v) return `${sens < 0 ? T.volumePrecedent : T.volumeSuivant}, ${T.nomVolume(x.volume)}`;
        const k = ecart(sens < 0 ? x.date : c.date, sens < 0 ? c.date : x.date);
        return k === null ? T.dateLongue(x.date) : k === 0 ? T.leMemeJour : (sens < 0 ? T.plusTot : T.plusTard)(k, T.dateCourte(x.date));
      };
      const voisins = [pre && { cle: pre.f, quand: quand(pre, -1), titre: pre.t, l: pre.l }, sui && { cle: sui.f, quand: quand(sui, 1), titre: sui.t, l: sui.l }];
      return {
        nom: e ? `${c.titre.nom}, ${T.dateCourte(c.date)}` : T.dateCourte(c.date),
        html: `<p class="date">${T.dateEntiere(c.date)}</p>
        ${titreArret(h(c.t), ` class="manchette"${lang(c.l)}`)}
        <dl class="fait"><dt>${T.journal}</dt><dd>${h(c.titre.nom)}</dd>${c.a.length ? `<dt>${T.signature}</dt><dd>${h(c.a.join(', '))}</dd>` : ''}<dt>${T.langueTitre}</dt><dd>${h(T.langue(c.l))}</dd>${c.p ? `<dt>${T.pageTitre(c.p.length)}</dt><dd>${T.liste(c.p.map(String))}</dd>` : ''}<dt>${T.rangement}</dt><dd>${e ? `<a href="#${e.tas.id}">${h(maj(e.tas.ou))}</a>` : `<a href="#${v.id}">${h(maj(T.periode(v)))}</a>, ${T.signetSur(c.rang + 1, v.coupures.length)}`}</dd></dl>
        <p class="gestes">${sortir(notice(c), T.boutons.notice, 'lien')} <button type="button" class="voir">${T.voirDePres(f)}</button>${ouvertures(c).length > 1 ? ` <button type="button" class="voir" data-suite>${motSuite(c)}</button>` : ''} ${decoter(c.f)}</p>${imprimee(c)}
        <p class="note dessin">${e ? T.tableVrac : T.tableVolume(Boolean(logoDe(c.titre.journal, c.date.a)) && c.p?.[0] === 1, Boolean(c.p))}</p>
        ${c.m.map(([k, l, ht], i) => `<figure class="une">${image(morceau(c, k), l, ht, T.altCoupure(c.t))}<figcaption>${T.legende(c.p ? pageDe(c, k) : 0, i === c.m.length - 1)}</figcaption></figure>`).join('')}
        ${c.r ? `<div class="ia">${marque(T.resumeIA)}<p${c.rl ? ` lang="${c.rl}"` : ''}>${h(c.r)}</p>${c.rl ? `<p class="note">${T.resumeAutreLangue}</p>` : ''}</div>` : `<p class="note">${h(M.sansResume[c.f] || T.sansResume)}</p>`}
        ${jour.length ? `<h3>${e ? T.memeNumero : T.memeJour}</h3>${suite(jour.map((x) => ({ cle: x.f, quand: maj([x.p && (x.p[0] === 1 ? T.aLaUne : T.aLaPage(x.p[0])), T.langue(x.l)].filter(Boolean).join(', ')), titre: x.t, l: x.l })))}` : ''}
        ${pre || sui ? `<h3>${T.juste}</h3>${suite(voisins)}` : ''}
        ${c.s.length ? `<h3>${T.motsCles}</h3>${mots(c.s)}` : `<p class="note">${T.sansMotCle(Boolean(e))}</p>`}
        ${c.g.length ? `<h3>${T.lieux}</h3>${mots(c.g)}` : ''}
        <p class="note">${T.droitsCoupure(c.titre.droits, droits(c.titre.droits))}</p>`,
      };
    },

    coin(K) {
      return {
        nom: K.nom,
        html: `${titreArret(h(K.nom))}${K.html}
        <h3>${h(K.titreFiches)}</h3>
        <dl class="fait fiches">${K.fiches.map(([t, a]) => `<dt>${h(t)}</dt><dd>${h(a)}</dd>`).join('')}</dl>
        <p class="note">${h(K.note)}</p>
        <h3>${h(K.titreProches)}</h3>${suite(K.proches)}`,
      };
    },

    periodique(P) {
      const N = P.numeros, an = [...new Set(N.flatMap((x) => [x.date.a, x.date.fin?.a || x.date.a]))];
      return {
        nom: P.lieu,
        html: `${logo(P.nom)}${titreArret(`<span class="entier">${h(P.nom)},</span> <span class="entier">${an.length > 1 ? T.annees(an[0], an.at(-1)) : an[0]}</span>`)}
        <p>${P.intro(N.length, T.dateCourte(N[0].date), T.dateLongue(N.at(-1).date))} ${T.numeroEntier}</p>
        <ol class="unes">${N.map((x) => { const deja = vu(x.f) ? T.dejaOuvert : ''; return `<li><a href="#${h(x.f)}"${deja && ' class="vu"'}>${mini(x)}<b>${h(maj(T.numeroDit(x)))}</b>${x.n || deja ? `<span>${h([x.n && T.dateLongue(x.date), deja].filter(Boolean).join(', '))}</span>` : ''}<small${francais}>${h(x.une)}</small></a></li>`; }).join('')}</ol>
        <p class="note">${h(P.note)}</p>
        ${modele.periodiques.length > 1 ? `<h3>${T.aussi}</h3>${suite(modele.periodiques.filter((x) => x !== P).map((x) => ({ cle: x.id, quand: `${T.numeros(x.numeros.length)}, ${x.ou}`, titre: x.nom })))}` : ''}`,
      };
    },

    numero(x) {
      const P = x.titre, f = face(x), jour = T.jourSemaine(x.date), date = T.dateLongue(x.date);
      /** [4, 5, 6, 8] → « p. 4-6, 8 » */
      const pages = (l) => T.pagesCourt(l.reduce((g, p) => { const d = g.at(-1); if (d && p === d[1] + 1) d[1] = p; else g.push([p, p]); return g; }, []).map(([i, j]) => (i === j ? i : `${i}-${j}`)).join(', '));
      const criard = (t) => { const L = t.replace(/[^\p{L}]/gu, ''); return L.length > 6 && [...L].filter((c) => c !== c.toLowerCase()).length > 0.7 * L.length; }; // un titre tout en capitales, comme le magazine l'imprime
      const voisin = (v, sens) => v && { cle: v.f, quand: T.numeroVoisin(sens, v.n, T.dateLongue(v.date)), titre: v.une, l: 'Français' };
      return {
        nom: maj(T.numeroDit(x)),
        html: `${titreArret(`<span class="entier">${h(P.nom)},</span> <span class="entier">${h(T.numeroDit(x))}</span>`)}
        <p>${x.n || jour ? `${maj(jour ? `${jour} ${date}` : date)}. ` : ''}${T.pages(x.p)}.</p>
        <figure class="une">${image(uneDe(x), P.l, P.h, T.altUne(f, P.du, T.numeroDit(x), x.n ? date : '', x.une), ` class="mini" style="--c:${x.u % LIEU.planche.colonnes};--r:${Math.floor(x.u / LIEU.planche.colonnes)}"`)}</figure>
        <p class="alaune"><span>${T.accroche(f)}</span> <b${francais}>${h(x.une)}</b></p>
        <p class="gestes">${sortir(notice(x), T.boutons.numero, 'lien')} <button type="button" class="voir">${T.voirDePres(f)}</button> ${decoter(x.f)}</p>${imprimee(x)}
        <h3>${T.sommaire(x.toc.length)}</h3>
        ${marque(T.sommaireIA)}${T.sommaireLangue && `<p class="note">${T.sommaireLangue}</p>`}
        <div class="sommaire"${francais}>${x.toc.map((a) => `<details><summary><span${criard(a.t) ? ' class="capitales"' : ''}>${h(a.t)}<small>${h([pages(a.p), a.b, a.a].filter(Boolean).join(' · '))}</small></span></summary><div class="note"><p>${h(a.r)}</p></div></details>`).join('')}</div>
        ${x.avant || x.apres ? `<h3>${T.memePile}</h3>${suite([voisin(x.avant, -1), voisin(x.apres, 1)])}` : ''}
        <p class="note">${T.droitsNumero(f, Boolean(P.cachet), P.droits, droits(P.droits))}</p>`,
      };
    },

    /** La table de lecture : la sienne, ou celle que donne un lien (t.venue), que l'on regarde sans la changer. */
    table(t) {
      const L = t.documents, C = motsCommuns(L), K = T.table, nom = t.venue ? K.nomVenue : K.nom, bouton = (quoi, mot) => ` <button type="button" data-table="${quoi}">${mot}</button>`;
      if (!L.length) return { nom, html: `${titreArret(nom)}<p>${K.vide}</p>${visite.remis() ? `<p class="gestes">${bouton('reprendre', T.boutons.reprendre)}</p>` : ''}<p class="note">${K.memoire(PLACES)}</p>` };
      const lui = L.length > 1 ? L.find((d) => d.cle === visite.temoin()) : null, autres = L.filter((d) => d !== lui);
      const garder = (cle, titre) => (L.length > 1 ? ` <button type="button" data-garder="${h(cle)}" aria-label="${h(K.garderDit(titre))}">${lui ? T.boutons.garderCelui[0] : T.boutons.garder}</button>` : '');
      // sur un écran étroit, il peut se réduire à sa date : les autres ont alors la place
      const rendre = (cle) => `<button type="button" class="plier" data-plier aria-expanded="${!visite.plie()}" aria-controls="garde-corps" aria-label="${h(K.montrerLui)}">${CHEVRON}</button><button type="button" data-garder="${h(cle)}" aria-label="${h(T.boutons.finir)}"><span>${T.boutons.finir}</span>${CROIX}</button>`;
      const entree = (d, i) => {
        const { cle, type, objet: o } = d, numero = type === 'numero', titre = numero ? o.une : o.t, l = numero ? 'Français' : o.l, delai = !lui && i && t.parDate ? ecart(L[i - 1].objet.date, o.date) : null, de = lui && d !== lui ? ecart(lui.objet.date, o.date) : null;
        const [cleOu, ou] = numero ? [o.titre.id, o.titre.ou] : o.exemplaire ? [o.exemplaire.tas.id, o.exemplaire.tas.ou] : [o.volume.id, K.dansVolume(T.periode(o.volume))];
        const [f, large, haut] = numero ? [uneDe(o), o.titre.l, o.titre.h] : [morceau(o, o.m[0][0]), o.m[0][1], o.m[0][2]];
        const dit = numero ? T.altUne(face(o), o.titre.du, T.numeroDit(o), o.n ? T.dateLongue(o.date) : '', o.une) : T.altCoupure(o.t);
        const tenu = d === lui, date = `<p class="date">${de === null ? '' : `<span class="delai">${K.delai(de)}</span> `}${h((numero ? [o.n && maj([T.jourSemaine(o.date), T.dateLongue(o.date)].filter(Boolean).join(' ')), T.nomNumero(o)] : [T.dateEntiere(o.date), o.titre.nom]).filter(Boolean).join(', '))}</p>`;
        return `${delai === null ? '' : `<p class="vide" style="--j:${delai}">${K.delai(delai)}</p>`}
          ${tenu ? `<div class="garde-tete">${date}${rendre(cle)}</div><div id="garde-corps">` : date}
          <a href="#${h(cle)}"><b${lang(l)}>${h(titre)}</b></a>
          <figure class="une">${image(f, large, haut, dit)}${!numero && o.m.length > 1 ? `<figcaption>${K.suite}</figcaption>` : ''}</figure>
          <p class="ou"><a href="#${h(cleOu)}">${h(K.trouve(ou))}</a>${tenu ? '' : garder(cle, titre)}${t.venue ? '' : ` <button type="button" data-decote="${h(cle)}" aria-label="${h(K.retirerDit(titre))}">${K.retirer}</button>`}</p>${imprimee(o)}${tenu ? '</div>' : ''}`;
      };
      const liste = `<ol class="decotes">${autres.map((d, i) => `<li>${entree(d, i)}</li>`).join('')}</ol>`;
      // les titres d'abord : ce qui emporte la table tient en un bouton, et ce qui la vide attend tout en bas, loin de lui. Sans lien à donner, il ne reste que la liste à copier
      const la = visite.emporte(), emporter = !reglages.page ? [bouton('copier', T.boutons.copier), '']
        : [` <button type="button" data-table="emporter" aria-expanded="${la}" aria-controls="emporter">${T.boutons.emporter}</button>`, `<p class="gestes" id="emporter"${la ? '' : ' hidden'}>${bouton('copier', T.boutons.copier)}${bouton('lien', T.boutons.copierLien)}</p>`];
      return {
        nom,
        html: `${titreArret(nom)}
        <p>${introTable(t)}</p>
        <p class="gestes">${t.venue ? bouton('adopter', T.boutons.adopter) : ''}${L.length > 1 ? bouton('ordre', motOrdre(t)) : ''}${emporter[0]}</p>${emporter[1]}
        ${lui ? `<div class="deux"><section class="garde${visite.plie() ? ' pliee' : ''}" tabindex="0" aria-label="${h(K.lui)}">${entree(lui, 0)}</section>${liste}</div>` : liste}
        ${C.length ? `<p class="note">${K.communs(`<span${francais}>${C.map(([mot, n]) => h(`${mot} (${n})`)).join(', ')}</span>`)}</p>` : ''}
        ${t.venue ? '' : `<p class="note">${K.memoire(PLACES)}${reglages.page ? ` ${K.lien}` : ''}</p>
        <p class="gestes">${bouton('vider', T.boutons.vider)}</p>`}`,
      };
    },
  };

  /** Combien de documents, dans quel ordre, et de quelles années. */
  function introTable({ documents: L, venue, parDate }) { return venue ? T.table.introVenue(L.length) : T.table.intro(L.length, parDate, L[0].objet.date.a, L.at(-1).objet.date.a); }
  /** Ce que fait le bouton qui range la table : par date, ou dans l'ordre où les documents sont venus. */
  function motOrdre(t) { return t.parDate ? (t.venue ? T.boutons.parLien : T.boutons.parTrouvaille) : T.boutons.parDate; }
  /** Un document en deux lignes, pour qui ne sait pas d'où il vient : [titre, journal et date, langue du titre]. */
  const nommer = ({ type, objet: o }) => (type === 'numero' ? [T.nomNumero(o), `${o.n ? `${T.dateLongue(o.date)}. ` : ''}${o.une}`]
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
  function motSuite(c) { const L = ouvertures(c), s = L[visite.suite() + 1]; return s ? T.suite(s.n) : T.retour(L[0].n); }

  // ---------------------------------------------------------------- le cartel, quand la fiche est fermée : [titre, ce que c'est, ce que l'on peut faire, langue du titre]

  const CARTELS = {
    salle: () => (visite.accueil() ? T.cartels.entree(modele.coupures.length, modele.numeros.length, visite.doigt(), visite.petit()) : null),
    titre: (t) => (t.range === 'relie' ? [t.nom, ...T.cartels.relie(t.volumes.length, t.coupures.length, t.volumes[0].an, t.volumes.at(-1).an)]
      : [t.nom, t.range === 'absent' ? T.cartels.absent(t.annees[0], t.annees.at(-1)) : T.cartels.vrac(t.exemplaires.length), '']),
    tas: (t) => (t.isole ? [t.nom, `${t.exemplaires[0].titre.nom}, ${T.dateLongue(t.exemplaires[0].date)}.`, T.cartels.isole] : [t.nom, ...T.cartels.tas(t.exemplaires.length, M.deLaPresse)]),
    coin: (K) => K.cartel,
    periodique: (P) => [P.cartel[0], P.cartel[1](P.numeros.length), P.cartel[2]],
    volume: (v) => [T.nomVolume(v), T.cartels.volume(v.coupures.length, visite.doigt()), ''],
    coupure: (c) => [c.t, `${c.titre.nom}, ${T.dateLongue(c.date)}${c.l === 'Français' ? '' : `, ${T.enLangue(c.l)}`}.`, T.cartels.approcher('coupure', visite.doigt()), LANGUES[c.l] || ''],
    numero: (x) => [T.nomNumero(x), T.cartels.numero(x.n ? T.dateLongue(x.date) : '', x.p, x.toc.length), T.cartels.approcher(face(x), visite.doigt())],
    table(t, { pres, vise }) {
      const K = T.table, d = pres && t.documents.find((x) => x.cle === vise);
      if (d) { const [titre, quoi, langueTitre] = nommer(d); return [titre, `${quoi}.`.replace(/([?!…])\.$/, '$1'), '', langueTitre]; }
      return t.documents.length ? [t.venue ? K.nomVenue : K.nom, introTable(t), K.geste(visite.doigt())] : [K.nomVide, K.vide, ''];
    },
  };

  // ---------------------------------------------------------------- la bulle du pointeur : [quoi, et encore]

  const B = T.bulles;
  const BULLES = {
    titre: (o) => [o.nom, o.range === 'relie' ? B.relie(o.volumes.length, o.coupures.length) : B.hors],
    tas: (o) => [o.nom, o.isole ? o.exemplaires[0].titre.nom : B.tas(o.exemplaires.length, M.deLaPresse)],
    volume: (o) => [T.nomVolume(o), T.coupures(o.coupures.length)],
    coupure: (o) => [o.t, `${o.exemplaire ? `${o.titre.nom}, ` : ''}${T.dateLongue(o.date)}${o.l === 'Français' ? '' : `, ${T.enLangue(o.l)}`}`],
    coin: (o) => [o.nom, B.hors],
    periodique: (o) => [o.nom, B.periodique(o.numeros.length, o.genre)],
    numero: (o) => [T.nomNumero(o), o.une],
    une: (o) => [T.voirDePres(face(o)), o.une || o.t],
    table: (t) => [t.venue ? T.table.nomVenue : T.table.nom, t.documents.length ? T.table.misDeCote(t.documents.length) : T.table.rien],
    depose: (o, d) => nommer(d.document),
    ouvrir: () => B.ouvrir,
    lumiere: () => [B.interrupteur, visite.nuit() ? B.versJour : B.versNuit],
    papier: (o) => M.papiers[o.quoi].bulle(o),
    tourner: (o, c) => [c.sens < 0 ? B.signetPrecedent : B.signetSuivant, T.dateLongue(o.date)],
  };

  // ---------------------------------------------------------------- ce que montre le dessin, en mots, pour qui ne le voit pas

  const phrase = (d) => nommer(d).slice(0, 2).join(', ');
  const D = T.dessin, papier = (quoi, id) => (LIEU.papiers[quoi] === id ? ` ${M.papiers[quoi].dessin}` : '');
  const DESSINS = {
    salle: () => M.dessin,
    titre: (o) => (o.range === 'relie' ? `${D.relie(o.nom)}${papier('lacune', o.id)}` : o.range === 'absent' ? D.absent(o.nom) : D.vrac(o.nom)),
    tas: (o) => (o.isole ? `${D.isole(o.nom, o.exemplaires[0].titre.nom, T.dateLongue(o.exemplaires[0].date))}${papier('dates', o.id)}` : D.tas(o.nom, o.exemplaires.length)),
    coin: (o) => o.dessin,
    periodique: (o) => o.dessin,
    volume: (o) => D.volume(T.nomVolume(o), o.coupures.length),
    coupure(o) {
      const s = visite.suite(), ou = o.exemplaire ? D.journal(o.titre.nom, T.dateLongue(o.date), Boolean(s)) : D.volumeOuvert(T.nomVolume(o.volume), T.dateLongue(o.date));
      return D.coupure(ou, ouvertures(o)[s].n, Boolean(s), voisinesDePage(o, s).length);
    },
    numero: (o) => D.numero(T.nomNumero(o), o.une, Boolean(o.avant), Boolean(o.apres)),
    table(t, { pres, vise, temoin }) {
      const d = pres && t.documents.find((x) => x.cle === vise), lui = t.documents.find((x) => x.cle === temoin), L = t.documents.filter((x) => x !== lui);
      return `${d ? `${phrase(d)}.` : L.length ? D.table(L.map(phrase)) : D.tableVide}${lui ? ` ${D.aCote(phrase(lui))}` : ''}`;
    },
  };
  /** Ce que l'on peut faire, là où l'on est. */
  const gestes = (e) => (e.type === 'table' ? (e.temoin ? (e.pres ? D.luiPres : D.lesAutres) : e.pres ? D.dePresTable : e.objet.documents.length ? D.aLaTable : '')
    : e.pres ? D.dePres : e.type === 'volume' || dePres(e) ? D.enMain(dePres(e) ? face(e.objet) : '') : D.debout);

  return {
    fiche: (e) => VUES[e.type](e.objet),
    cartel: (e) => CARTELS[e.type](e.objet, e),
    bulle: (c) => BULLES[c.type]?.(c.objet, c) || null,
    dessin: (e) => `${DESSINS[e.type](e.objet, e)} ${gestes(e)}`.trim(),
    /** Le titre de l'onglet du navigateur. */
    onglet: (e) => (e.type === 'coupure' ? e.objet.t : e.type === 'volume' ? T.nomVolume(e.objet) : e.type === 'numero' ? T.nomNumero(e.objet) : e.type === 'periodique' ? e.objet.nom : maj(VUES[e.type](e.objet).nom)),
    motSuite, motDecote, motOrdre, nommer, phrase, dater, citations,
    /** Le document que l'on garde sous les yeux, pour qui ne le voit pas, et comment le parcourir. */
    temoin: (d) => D.temoin(phrase(d)),
  };
}
