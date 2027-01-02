// La page que l'on voit autour de la salle, une fois que ses mots sont arrivés. Le HTML que donne le serveur (show.phtml) n'en a que le titre et le résumé :
// c'est assez pour un moteur de recherche, et pour qui n'a pas JavaScript.

import { reglages } from './adresses.js';
import { h, trait, CROIX, SORTIR } from './fiches.js';

const FLECHES = { precedent: 'M15 5l-7 7 7 7', suivant: 'M9 5l7 7-7 7' };
/** Le voisin d'avant, ou d'après : une flèche, là où la place manque pour des mots. */
export const fleche = (id) => trait(FLECHES[id]).replace('<svg', '<svg class="fleche"');
const PAS = [['tourneG', 'M20 12H4M10.5 5.5 4 12l6.5 6.5'], ['avant', 'M12 20V4M5.5 10.5 12 4l6.5 6.5'], ['tourneD', 'M4 12h16M13.5 5.5 20 12l-6.5 6.5'], ['arriere', 'M12 4v16M5.5 13.5 12 20l6.5-6.5']];
/** La marque officielle de l'Union européenne « AI GENERATED », comme dans le thème de la collection. */
const MARQUE_IA = '<symbol id="ia" viewBox="199 136 1401 283"><path fill="currentColor" opacity=".5" fill-rule="evenodd" d="M352.84,410.77h1093.16c85.55,0,145.54-59.94,145.54-133.2h0c0-73.27-59.99-133.21-145.54-133.21H352.84c-85.55,0-145.54,59.94-145.54,133.2h0c0,73.26,64.99,133.2,150.54,133.2"/><path fill="currentColor" d="M326.09,341c-.98,0-1.87-.4-2.66-1.19-.8-.79-1.19-1.68-1.19-2.66,0-.61.06-1.16.18-1.65l43.18-117.96c.37-1.35,1.13-2.54,2.3-3.58,1.16-1.04,2.79-1.56,4.87-1.56h27.19c2.08,0,3.7.52,4.87,1.56,1.16,1.04,1.93,2.24,2.3,3.58l42.99,117.96c.24.49.37,1.04.37,1.65,0,.98-.4,1.87-1.19,2.66-.8.8-1.75,1.19-2.85,1.19h-22.6c-1.84,0-3.22-.46-4.13-1.38-.92-.92-1.5-1.75-1.75-2.48l-7.17-18.74h-49.06l-6.98,18.74c-.25.74-.8,1.56-1.65,2.48-.86.92-2.33,1.38-4.41,1.38h-22.6ZM369.27,291.94h34.18l-17.27-48.51-16.9,48.51Z"/><path fill="currentColor" d="M469.58,341c-1.35,0-2.45-.43-3.31-1.29-.86-.86-1.29-1.96-1.29-3.31v-119.43c0-1.35.43-2.45,1.29-3.31s1.96-1.29,3.31-1.29h24.62c1.35,0,2.45.43,3.31,1.29.86.86,1.29,1.96,1.29,3.31v119.43c0,1.35-.43,2.45-1.29,3.31s-1.96,1.29-3.31,1.29h-24.62Z"/><path fill="currentColor" d="M639.25,325.87c-8.43,0-15.63-1.41-21.59-4.24-5.97-2.83-10.58-6.95-13.86-12.38-3.27-5.42-5.04-11.99-5.31-19.71-.09-3.86-.13-7.98-.13-12.38s.04-8.56.13-12.51c.27-7.53,2.04-13.94,5.31-19.24,3.27-5.29,7.94-9.35,13.99-12.17,6.05-2.83,13.2-4.24,21.46-4.24,6.64,0,12.46.85,17.49,2.56,5.02,1.7,9.24,3.92,12.65,6.66,3.41,2.74,6.01,5.72,7.8,8.95,1.79,3.23,2.74,6.32,2.83,9.28,0,.81-.27,1.5-.81,2.08-.54.58-1.26.87-2.15.87h-16.68c-.9,0-1.59-.18-2.08-.54-.49-.36-.92-.9-1.28-1.61-.63-1.61-1.64-3.25-3.03-4.91-1.39-1.66-3.25-3.07-5.58-4.24-2.33-1.16-5.38-1.75-9.15-1.75-5.65,0-10.11,1.48-13.39,4.44-3.27,2.96-5.04,7.8-5.31,14.53-.27,7.71-.27,15.56,0,23.54.27,7,2.08,12.02,5.45,15.07,3.36,3.05,7.87,4.57,13.52,4.57,3.68,0,6.97-.65,9.89-1.95,2.91-1.3,5.22-3.34,6.93-6.12,1.7-2.78,2.56-6.32,2.56-10.63v-3.36h-14.66c-.9,0-1.66-.34-2.29-1.01-.63-.67-.94-1.46-.94-2.35v-8.61c0-.99.31-1.79.94-2.42.63-.63,1.39-.94,2.29-.94h32.96c.99,0,1.79.31,2.42.94.63.63.94,1.44.94,2.42v14.66c0,7.71-1.68,14.31-5.04,19.78-3.36,5.47-8.16,9.66-14.39,12.58-6.23,2.92-13.52,4.37-21.86,4.37Z"/><path fill="currentColor" d="M710.73,324.52c-.99,0-1.79-.31-2.42-.94-.63-.63-.94-1.43-.94-2.42v-87.44c0-.99.31-1.79.94-2.42s1.43-.94,2.42-.94h60.94c.99,0,1.79.32,2.42.94.63.63.94,1.44.94,2.42v10.76c0,.9-.32,1.66-.94,2.29-.63.63-1.44.94-2.42.94h-43.59v21.12h40.63c.99,0,1.79.32,2.42.94.63.63.94,1.44.94,2.42v9.95c0,.9-.32,1.66-.94,2.29s-1.44.94-2.42.94h-40.63v21.79h44.66c.99,0,1.79.32,2.42.94.63.63.94,1.44.94,2.42v10.63c0,.99-.32,1.79-.94,2.42s-1.44.94-2.42.94h-62.02Z"/><path fill="currentColor" d="M805.88,324.52c-.99,0-1.79-.31-2.42-.94-.63-.63-.94-1.43-.94-2.42v-87.44c0-.99.31-1.79.94-2.42s1.43-.94,2.42-.94h12.24c1.34,0,2.33.32,2.96.94.63.63,1.03,1.12,1.21,1.48l35.92,56.1v-55.15c0-.99.31-1.79.94-2.42s1.39-.94,2.29-.94h13.72c.99,0,1.79.32,2.42.94.63.63.94,1.44.94,2.42v87.44c0,.9-.32,1.68-.94,2.35-.63.67-1.44,1.01-2.42,1.01h-12.38c-1.35,0-2.31-.34-2.89-1.01-.58-.67-1.01-1.14-1.28-1.41l-35.78-54.35v53.41c0,.99-.32,1.79-.94,2.42s-1.44.94-2.42.94h-13.59Z"/><path fill="currentColor" d="M912.19,324.52c-.99,0-1.79-.31-2.42-.94-.63-.63-.94-1.43-.94-2.42v-87.44c0-.99.31-1.79.94-2.42s1.43-.94,2.42-.94h60.94c.99,0,1.79.32,2.42.94.63.63.94,1.44.94,2.42v10.76c0,.9-.32,1.66-.94,2.29-.63.63-1.44.94-2.42.94h-43.59v21.12h40.63c.99,0,1.79.32,2.42.94.63.63.94,1.44.94,2.42v9.95c0,.9-.32,1.66-.94,2.29s-1.44.94-2.42.94h-40.63v21.79h44.66c.99,0,1.79.32,2.42.94.63.63.94,1.44.94,2.42v10.63c0,.99-.32,1.79-.94,2.42s-1.44.94-2.42.94h-62.02Z"/><path fill="currentColor" d="M1007.35,324.52c-.99,0-1.79-.31-2.42-.94-.63-.63-.94-1.43-.94-2.42v-87.44c0-.99.31-1.79.94-2.42s1.43-.94,2.42-.94h35.65c11.21,0,20.04,2.58,26.5,7.74,6.46,5.16,9.69,12.58,9.69,22.26,0,6.55-1.57,12.02-4.71,16.41-3.14,4.4-7.35,7.67-12.65,9.82l18.97,33.63c.27.54.4,1.03.4,1.48,0,.72-.27,1.37-.81,1.95-.54.58-1.21.88-2.02.88h-14.93c-1.61,0-2.82-.42-3.63-1.28-.81-.85-1.39-1.63-1.75-2.35l-16.41-30.8h-16.28v31.07c0,.99-.32,1.79-.94,2.42s-1.44.94-2.42.94h-14.66ZM1025.38,273h17.22c4.93,0,8.59-1.12,10.96-3.36,2.38-2.24,3.56-5.38,3.56-9.42s-1.17-7.22-3.5-9.55c-2.33-2.33-6.01-3.5-11.03-3.5h-17.22v25.83Z"/><path fill="currentColor" d="M1100.62,324.52c-.81,0-1.48-.29-2.02-.88-.54-.58-.81-1.23-.81-1.95,0-.45.04-.85.13-1.21l32.02-86.5c.27-.99.81-1.84,1.61-2.56.81-.72,1.93-1.08,3.36-1.08h17.22c1.43,0,2.56.36,3.36,1.08.81.72,1.35,1.57,1.61,2.56l32.02,86.5c.09.36.13.76.13,1.21,0,.72-.27,1.37-.81,1.95-.54.58-1.21.88-2.02.88h-13.99c-1.35,0-2.33-.31-2.96-.94-.63-.63-1.03-1.21-1.21-1.75l-5.78-15.07h-37.94l-5.78,15.07c-.18.54-.58,1.12-1.21,1.75-.63.63-1.61.94-2.96.94h-13.99ZM1129.54,289.41h27.85l-13.86-38.74-13.99,38.74Z"/><path fill="currentColor" d="M1225.64,324.52c-.99,0-1.79-.31-2.42-.94-.63-.63-.94-1.43-.94-2.42v-72.1h-24.48c-.9,0-1.66-.31-2.29-.94-.63-.63-.94-1.39-.94-2.29v-12.11c0-.99.31-1.79.94-2.42s1.39-.94,2.29-.94h70.49c.99,0,1.79.32,2.42.94.63.63.94,1.44.94,2.42v12.11c0,.9-.32,1.66-.94,2.29s-1.44.94-2.42.94h-24.35v72.1c0,.99-.32,1.79-.94,2.42s-1.44.94-2.42.94h-14.93Z"/><path fill="currentColor" d="M1298.32,324.52c-.99,0-1.79-.31-2.42-.94-.63-.63-.94-1.43-.94-2.42v-87.44c0-.99.31-1.79.94-2.42s1.43-.94,2.42-.94h60.94c.99,0,1.79.32,2.42.94.63.63.94,1.44.94,2.42v10.76c0,.9-.32,1.66-.94,2.29-.63.63-1.44.94-2.42.94h-43.59v21.12h40.63c.99,0,1.79.32,2.42.94.63.63.94,1.44.94,2.42v9.95c0,.9-.32,1.66-.94,2.29s-1.44.94-2.42.94h-40.63v21.79h44.66c.99,0,1.79.32,2.42.94.63.63.94,1.44.94,2.42v10.63c0,.99-.32,1.79-.94,2.42s-1.44.94-2.42.94h-62.02Z"/><path fill="currentColor" d="M1393.48,324.52c-.99,0-1.79-.31-2.42-.94-.63-.63-.94-1.43-.94-2.42v-87.44c0-.99.31-1.79.94-2.42s1.43-.94,2.42-.94h33.77c8.97,0,16.46,1.41,22.46,4.24,6.01,2.83,10.6,6.95,13.79,12.38,3.18,5.43,4.86,12.13,5.04,20.11.09,3.95.13,7.4.13,10.36s-.05,6.37-.13,10.22c-.27,8.34-1.93,15.25-4.98,20.72-3.05,5.47-7.53,9.53-13.45,12.17-5.92,2.65-13.32,3.97-22.2,3.97h-34.44ZM1411.51,307.17h15.74c4.48,0,8.16-.67,11.03-2.02,2.87-1.35,5-3.47,6.39-6.39,1.39-2.91,2.13-6.7,2.22-11.37.09-2.6.16-4.93.2-7,.04-2.06.04-4.12,0-6.19-.05-2.06-.11-4.35-.2-6.86-.18-6.73-1.91-11.68-5.18-14.87-3.27-3.18-8.32-4.78-15.13-4.78h-15.07v59.46Z"/></symbol>';

export const squelette = (T, M) => `
<header class="tete">
  ${reglages.embedded ? '' : `<a class="site" href="${h(reglages.home)}" aria-label="${T.noms.site}" title="${T.noms.site}">${trait('M20 12H4M10.5 5.5 4 12l6.5 6.5')}</a>`}
  <h1${reglages.embedded ? ' class="visuel"' : ''}><a href="#salle">${T.nomPage}</a></h1>
  <p class="lieu">${h(M.lieu)}</p>
  <p class="choix"><a id="tablee" href="#table" hidden><span><span class="long">${T.table.compteur[0]}</span><span class="court">${T.table.compteur[1]}</span><b id="tablee-n"></b></span></a><button type="button" id="heure" data-heure hidden></button><button type="button" id="son" aria-pressed="false" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path class="plein" d="M3.5 9.2v5.6h3.6l5 4V5.2l-5 4z"/><path class="coupe" d="m16 9.2 5.6 5.6m0-5.6-5.6 5.6"/><path class="onde" d="M15.6 9a4.3 4.3 0 0 1 0 6m2.7-8.7a8.1 8.1 0 0 1 0 11.4"/></svg><span class="mot">${T.boutons.son}</span></button><button type="button" id="volet" aria-controls="fiche" aria-expanded="false" hidden>${T.boutons.liste}</button><button type="button" id="bascule">${T.boutons.sans3d}</button>${reglages.embedded ? `<a id="agrandir" href="${h(reglages.page)}" target="_top">${T.boutons.agrandir}</a>` : ''}</p>
</header>
<div class="corps">
<p class="visuel" id="annonce" role="status"></p>
<p class="astuce" id="astuce" aria-hidden="true" hidden></p>
<section class="salle" aria-label="${T.noms.salle}">
  <div class="apercu"></div>
  <div class="part lui" id="lui" hidden>
    <div class="bandeau"><p><b id="lui-nom"></b> <span id="lui-date"></span></p><button type="button" id="rendre" aria-label="${T.boutons.finir}">${CROIX}</button></div>
    <div class="temoin" id="temoin" role="application" tabindex="0"></div>
  </div>
  <canvas id="dessin" role="application" tabindex="0" aria-label="${T.noms.dessin}"></canvas>
  <div class="part autre" id="autre" hidden><div class="bandeau"><p><b id="autre-nom"></b> <span id="autre-date"></span></p></div></div>
  <p class="attente" id="attente" role="status"><span>${T.attente}</span> <span id="attente-compte" aria-hidden="true"></span><span class="jauge" aria-hidden="true"><i id="jauge"></i></span></p>
  <i class="mire" id="mire" aria-hidden="true" hidden></i>
  <p class="bulle" id="bulle" aria-hidden="true" hidden></p>
  <div class="bas" id="bas" hidden>
    <div class="cartel" id="cartel">
      <h2 id="cartel-titre" tabindex="-1"></h2>
      <p id="cartel-texte"></p>
      <p id="cartel-note" hidden></p>
      <p id="cartel-geste"></p>
      <p class="actes"><button type="button" class="lien" id="lecture" hidden></button> <button type="button" id="comparer" hidden>${T.lecture.comparer}</button> <a class="lien" id="piste" hidden></a> <button type="button" id="lire"></button> <button type="button" id="decote-cartel" data-decote hidden></button> <button type="button" id="ordre" data-table="ordre" hidden></button> <button type="button" id="suite" data-suite hidden></button> <a class="lien" id="cartel-lien"${reglages.embedded ? ' target="_blank" rel="noopener"' : ''} hidden></a></p>
    </div>
    <div class="pas" id="pas" role="group" aria-label="${T.noms.deplacer}">${PAS.map(([nom, d]) => `<button type="button" data-pas="${nom}" aria-label="${T.noms[nom]}">${trait(d)}</button>`).join('')}</div>
    <div class="commandes" id="commandes" hidden>
      <span class="gauche"><button type="button" id="reculer"></button> <button type="button" id="lecture-pres" class="lien" hidden>${T.lecture.lire}</button> <button type="button" id="garder" hidden></button> <button type="button" id="suite-pres" data-suite hidden></button> <button type="button" id="ouvrir" hidden></button> <button type="button" id="decote" data-decote hidden></button></span>
      <span class="paire" id="paire"><button type="button" id="precedent"></button><button type="button" id="suivant"></button></span>
    </div>
  </div>
</section>
<section class="fiche" id="fiche" aria-label="${T.noms.fiche}">
  <div class="fiche-tete"><nav class="fil" id="fil" aria-label="${T.noms.ou}" hidden></nav><button type="button" id="fermer" aria-label="${T.noms.fermer}">${CROIX}</button></div>
  <p class="avis" id="avis" role="status" hidden></p>
  <div class="contenu" id="contenu"><p id="premier-mot">${T.arriveListe}</p></div>
  <footer class="pied">
    <details id="stockage"><summary>${T.lecture.cache}</summary><p class="note">${T.lecture.aide}</p><button type="button" id="vider-cache">${T.lecture.vider}</button> <span role="status" id="cache-etat"></span></details>
    <details class="clavier"><summary>${T.clavier}</summary><div class="note">${T.clavierTexte.map((x) => `<p>${x}</p>`).join('')}</div></details>
    <p>${T.pied(`<a href="${h(reglages.home)}"${reglages.embedded ? ' target="_blank" rel="noopener"' : ''}>${T.collection}</a>`, h(M.etat))}</p>
  </footer>
</section>
</div>
<dialog id="article" aria-labelledby="titre-article">
  <header><span>${T.lecture.origine}</span><button type="button" autofocus id="retour-article">← ${T.lecture.retour}</button></header>
  <article tabindex="0" aria-labelledby="titre-article" dir="auto">
    <p id="source-article"></p>
    <h2 id="titre-article"></h2>
    <p id="signature-article"></p>
    <div id="texte-article"></div>
  </article>
</dialog>
<svg width="0" height="0" style="position:absolute" aria-hidden="true">${MARQUE_IA}</svg>`;

/** Le lien du cartel : ce qu'il ouvre, et la flèche qui dit que l'on sort. */
export const versDehors = (T, texte) => `${texte}${SORTIR}${reglages.embedded ? `<span class="visuel"> (${T.nouvelOnglet})</span>` : ''}`;
